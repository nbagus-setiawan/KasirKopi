<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Menu;
use App\Models\Outlet;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\User;
use App\Services\ReportService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HistoryAndReportTest extends TestCase
{
    use RefreshDatabase;

    private function seedFixture(): array
    {
        $outlet = Outlet::query()->create([
            'name' => 'Kafe Putak',
            'slug' => 'kafe-putak',
            'address' => 'Jl. Raya Putak 18',
            'timezone' => 'Asia/Jakarta',
            'license_type' => Outlet::LICENSE_ONLINE_SUBSCRIPTION,
            'license_status' => Outlet::STATUS_ACTIVE,
            'max_cashiers' => 10,
            'activated_at' => now(),
        ]);

        $owner = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Andi Owner',
            'email' => 'owner@hist.com',
            'password' => 'ownerpass123',
            'pin' => '123456',
            'role' => User::ROLE_OWNER,
            'is_active' => true,
        ]);

        $kasirA = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Budi Kasir',
            'email' => 'budi@hist.com',
            'password' => 'kasirpass123',
            'pin' => '111111',
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);

        $kasirB = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Siti Kasir',
            'email' => 'siti@hist.com',
            'password' => 'kasirpass123',
            'pin' => '222222',
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);

        $cat = Category::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Kopi',
            'sort_order' => 1,
        ]);

        $menu = Menu::query()->create([
            'outlet_id' => $outlet->id,
            'category_id' => $cat->id,
            'name' => 'Es Kopi Susu Aren',
            'price' => 18000,
            'is_active' => true,
        ]);

        $txA = Transaction::query()->create([
            'outlet_id' => $outlet->id,
            'cashier_id' => $kasirA->id,
            'invoice_number' => 'INV-KAF-001',
            'transacted_at' => now('UTC'),
            'order_type' => Transaction::ORDER_DINE_IN,
            'total_amount' => 36000,
            'payment_method' => Transaction::PAYMENT_CASH,
            'cash_received' => 50000,
            'change_amount' => 14000,
            'status' => Transaction::STATUS_COMPLETED,
        ]);
        TransactionItem::query()->create([
            'transaction_id' => $txA->id,
            'menu_id' => $menu->id,
            'menu_name_snapshot' => 'Es Kopi Susu Aren',
            'price_snapshot' => 18000,
            'qty' => 2,
            'subtotal' => 36000,
        ]);

        $txB = Transaction::query()->create([
            'outlet_id' => $outlet->id,
            'cashier_id' => $kasirB->id,
            'invoice_number' => 'INV-KAF-002',
            'transacted_at' => now('UTC'),
            'order_type' => Transaction::ORDER_TAKE_AWAY,
            'total_amount' => 18000,
            'payment_method' => Transaction::PAYMENT_QRIS,
            'status' => Transaction::STATUS_COMPLETED,
        ]);
        TransactionItem::query()->create([
            'transaction_id' => $txB->id,
            'menu_id' => $menu->id,
            'menu_name_snapshot' => 'Es Kopi Susu Aren',
            'price_snapshot' => 18000,
            'qty' => 1,
            'subtotal' => 18000,
        ]);

        return compact('outlet', 'owner', 'kasirA', 'kasirB', 'txA', 'txB');
    }

    public function test_kasir_only_sees_own_transactions_and_cannot_void_or_view_reports(): void
    {
        $f = $this->seedFixture();

        $res = $this->actingAs($f['kasirA'])->get('/riwayat');
        $res->assertOk();
        $res->assertSee('INV-KAF-001');
        $res->assertDontSee('INV-KAF-002');

        // Kasir dilarang void dan dilarang akses laporan harian
        $this->actingAs($f['kasirA'])
            ->post("/riwayat/{$f['txA']->id}/void", ['password' => 'kasirpass123'])
            ->assertRedirect('/kasir');

        $this->actingAs($f['kasirA'])
            ->get('/laporan')
            ->assertRedirect('/kasir');

        $this->assertSame(Transaction::STATUS_COMPLETED, $f['txA']->fresh()->status);
    }

    public function test_owner_void_requires_valid_password_and_excludes_voided_transaction_from_daily_report(): void
    {
        $f = $this->seedFixture();

        // Owner melihat semua transaksi outlet
        $this->actingAs($f['owner'])->get('/riwayat')
            ->assertOk()
            ->assertSee('INV-KAF-001')
            ->assertSee('INV-KAF-002');

        // Password salah ditolak
        $this->actingAs($f['owner'])
            ->post("/riwayat/{$f['txB']->id}/void", ['password' => 'salah-nih'])
            ->assertSessionHasErrors('password');
        $this->assertSame(Transaction::STATUS_COMPLETED, $f['txB']->fresh()->status);

        // Password benar berhasil void
        $this->actingAs($f['owner'])
            ->post("/riwayat/{$f['txB']->id}/void", ['password' => 'ownerpass123'])
            ->assertRedirect();

        $f['txB']->refresh();
        $this->assertSame(Transaction::STATUS_VOID, $f['txB']->status);
        $this->assertSame($f['owner']->id, $f['txB']->voided_by);

        // Laporan harian tidak menghitung transaksi void (omzet hanya 36.000, bukan 54.000)
        $todayJakarta = now('Asia/Jakarta')->format('Y-m-d');
        $report = app(ReportService::class)->dailyReport($f['outlet'], $todayJakarta);

        $this->assertSame(36000, $report['summary']['total_revenue']);
        $this->assertSame(1, $report['summary']['completed_count']);
        $this->assertSame(1, $report['summary']['void_count']);
        $this->assertSame(36000, $report['payment_methods']['cash']['amount']);
        $this->assertSame(0, $report['payment_methods']['qris']['amount']);
        $this->assertSame(2, $report['top_menus'][0]['total_qty']);

        $this->actingAs($f['owner'])->get('/laporan')->assertOk();
    }

    public function test_dashboard_owner_mengembalikan_data_grafik_dan_kpi_lengkap(): void
    {
        $f = $this->seedFixture();

        $this->actingAs($f['owner'])
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Owner/Dashboard', false)
                ->has('greeting')
                ->has('salesTrend7Days', 7)
                ->has('hourlySalesToday')
                ->where('summary.total_revenue', 54000)
                ->where('summary.completed_count', 2)
                ->where('summary.avg_ticket', 27000)
                ->where('summary.total_items_sold', 3)
                ->where('summary.non_cash_amount', 18000)
                ->where('summary.non_cash_pct', 33)
            );
    }

    public function test_filter_riwayat_mendukung_7_hari_terakhir_bulan_lalu_dan_rentang_kustom(): void
    {
        $f = $this->seedFixture();
        $tz = 'Asia/Jakarta';
        $nowLocal = now($tz);

        // Transaksi 4 hari lalu (masuk 7 hari terakhir)
        $fourDaysAgoLocal = $nowLocal->copy()->subDays(4)->setTime(10, 0);
        Transaction::query()->create([
            'outlet_id' => $f['outlet']->id,
            'cashier_id' => $f['kasirA']->id,
            'invoice_number' => 'INV-KAF-4D',
            'transacted_at' => $fourDaysAgoLocal->copy()->utc(),
            'order_type' => Transaction::ORDER_DINE_IN,
            'total_amount' => 25000,
            'payment_method' => Transaction::PAYMENT_CASH,
            'cash_received' => 25000,
            'change_amount' => 0,
            'status' => Transaction::STATUS_COMPLETED,
        ]);

        // Transaksi bulan lalu (tanggal 15 bulan lalu)
        $lastMonthMidLocal = $nowLocal->copy()->subMonthNoOverflow()->setDay(15)->setTime(14, 0);
        Transaction::query()->create([
            'outlet_id' => $f['outlet']->id,
            'cashier_id' => $f['kasirA']->id,
            'invoice_number' => 'INV-KAF-LASTMONTH',
            'transacted_at' => $lastMonthMidLocal->copy()->utc(),
            'order_type' => Transaction::ORDER_TAKE_AWAY,
            'total_amount' => 42000,
            'payment_method' => Transaction::PAYMENT_QRIS,
            'status' => Transaction::STATUS_COMPLETED,
        ]);

        // 7 Hari Terakhir memuat hari ini + 4 hari lalu, tidak memuat bulan lalu
        $this->actingAs($f['owner'])
            ->get('/riwayat?periode=last_7_days')
            ->assertOk()
            ->assertSee('INV-KAF-001')
            ->assertSee('INV-KAF-4D')
            ->assertDontSee('INV-KAF-LASTMONTH');

        // Bulan Lalu hanya memuat transaksi bulan lalu
        $this->actingAs($f['owner'])
            ->get('/riwayat?periode=last_month')
            ->assertOk()
            ->assertSee('INV-KAF-LASTMONTH')
            ->assertDontSee('INV-KAF-001');

        // Kustom tepat di tanggal 4 hari lalu
        $targetDate = $fourDaysAgoLocal->format('Y-m-d');
        $this->actingAs($f['owner'])
            ->get("/riwayat?periode=custom&dari={$targetDate}&sampai={$targetDate}")
            ->assertOk()
            ->assertSee('INV-KAF-4D')
            ->assertDontSee('INV-KAF-001')
            ->assertDontSee('INV-KAF-LASTMONTH');
    }

    public function test_pagination_riwayat_dan_ringkasan_kpi_lintas_halaman(): void
    {
        $f = $this->seedFixture();

        // Tambah 5 transaksi lagi hari ini (total 7 transaksi hari ini)
        for ($i = 3; $i <= 7; $i++) {
            Transaction::query()->create([
                'outlet_id' => $f['outlet']->id,
                'cashier_id' => $f['kasirA']->id,
                'invoice_number' => sprintf('INV-KAF-%03d', $i),
                'transacted_at' => now('UTC')->addSeconds($i),
                'order_type' => Transaction::ORDER_DINE_IN,
                'total_amount' => 10000,
                'payment_method' => $i % 2 === 0 ? Transaction::PAYMENT_QRIS : Transaction::PAYMENT_CASH,
                'cash_received' => $i % 2 === 0 ? null : 10000,
                'change_amount' => 0,
                'status' => Transaction::STATUS_COMPLETED,
            ]);
        }

        // Default 5 per halaman: halaman 1 berisi 5 transaksi, KPI tetap menghitung seluruh 7 transaksi (54.000 + 50.000 = 104.000)
        $this->actingAs($f['owner'])
            ->get('/riwayat?periode=today')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Transactions/Index', false)
                ->has('transactions', 5)
                ->where('pagination.current_page', 1)
                ->where('pagination.last_page', 2)
                ->where('pagination.per_page', 5)
                ->where('pagination.total', 7)
                ->where('pagination.from', 1)
                ->where('pagination.to', 5)
                ->where('periodSummary.completed_count', 7)
                ->where('periodSummary.total_revenue', 104000)
                ->where('periodSummary.cash_total', 66000)
                ->where('periodSummary.non_cash_total', 38000)
            );

        // Halaman 2 memuat 2 transaksi sisanya
        $this->actingAs($f['owner'])
            ->get('/riwayat?periode=today&page=2')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('transactions', 2)
                ->where('pagination.current_page', 2)
                ->where('pagination.from', 6)
                ->where('pagination.to', 7)
            );

        // Filter metode=qris hanya memuat transaksi QRIS (txB + tx4 + tx6 = 3 transaksi)
        $this->actingAs($f['owner'])
            ->get('/riwayat?periode=today&metode=qris')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('method', 'qris')
                ->has('transactions', 3)
                ->where('pagination.total', 3)
                ->where('pagination.last_page', 1)
            );
    }
}
