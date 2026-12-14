<?php

namespace Tests\Feature;

use App\Models\CashierShift;
use App\Models\Category;
use App\Models\Menu;
use App\Models\Outlet;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\User;
use DOMDocument;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ExportDataTest extends TestCase
{
    use RefreshDatabase;

    private function seedOutletWithData(string $plan, string $slug, string $menuName, string $invoiceNumber, string $status = Outlet::STATUS_ACTIVE): array
    {
        $outlet = Outlet::query()->create([
            'name' => 'Outlet '.strtoupper($slug),
            'slug' => $slug,
            'address' => 'Jl. Kopi '.$slug,
            'timezone' => 'Asia/Jakarta',
            'subscription_plan' => $plan,
            'license_type' => $plan === 'pemula' ? Outlet::LICENSE_OFFLINE_LIFETIME : Outlet::LICENSE_ONLINE_SUBSCRIPTION,
            'license_status' => $status,
            'max_cashiers' => $plan === 'pemula' ? 0 : 10,
            'activated_at' => $status === Outlet::STATUS_ACTIVE ? now() : null,
        ]);

        $owner = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Owner '.$slug,
            'email' => "owner.{$slug}@example.com",
            'password' => 'password123',
            'pin' => '123456',
            'role' => User::ROLE_OWNER,
            'is_active' => true,
        ]);

        $kasir = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Kasir '.$slug,
            'email' => "kasir.{$slug}@example.com",
            'password' => 'password123',
            'pin' => '654321',
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);

        $category = Category::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Signature',
            'sort_order' => 1,
        ]);

        $menu = Menu::query()->create([
            'outlet_id' => $outlet->id,
            'category_id' => $category->id,
            'name' => $menuName,
            'price' => 24000,
            'is_active' => true,
            'track_stock' => true,
            'stock_qty' => 15,
            'low_stock_threshold' => 5,
        ]);

        $tx = Transaction::query()->create([
            'outlet_id' => $outlet->id,
            'cashier_id' => $owner->id,
            'invoice_number' => $invoiceNumber,
            'transacted_at' => now('UTC'),
            'order_type' => Transaction::ORDER_DINE_IN,
            'subtotal_amount' => 48000,
            'discount_type' => Transaction::DISCOUNT_NONE,
            'discount_value' => 0,
            'discount_amount' => 0,
            'total_amount' => 48000,
            'payment_method' => Transaction::PAYMENT_CASH,
            'cash_received' => 50000,
            'change_amount' => 2000,
            'paid_amount' => 48000,
            'due_amount' => 0,
            'status' => Transaction::STATUS_COMPLETED,
        ]);

        TransactionItem::query()->create([
            'transaction_id' => $tx->id,
            'menu_id' => $menu->id,
            'menu_name_snapshot' => $menuName,
            'price_snapshot' => 24000,
            'qty' => 2,
            'subtotal' => 48000,
        ]);

        CashierShift::query()->create([
            'outlet_id' => $outlet->id,
            'user_id' => $owner->id,
            'closed_by' => $owner->id,
            'status' => CashierShift::STATUS_CLOSED,
            'opened_at' => now('UTC')->subHours(2),
            'closed_at' => now('UTC')->subMinutes(10),
            'opening_cash' => 100000,
            'expected_cash' => 148000,
            'actual_cash' => 148000,
            'cash_difference' => 0,
            'total_transactions' => 1,
            'total_sales' => 48000,
            'cash_sales' => 48000,
            'qris_sales' => 0,
            'transfer_sales' => 0,
            'debt_sales' => 0,
            'void_count' => 0,
            'closing_notes' => 'Kas pas '.$slug,
        ]);

        return compact('outlet', 'owner', 'kasir', 'menu', 'tx');
    }

    public function test_pemula_dan_kasir_tidak_bisa_mengakses_ekspor_data(): void
    {
        $pending = $this->seedOutletWithData('pemula', 'exp-pending', 'Latte Pending', 'INV-PML-001', Outlet::STATUS_PENDING);
        $starter = $this->seedOutletWithData('starter', 'exp-starter-role', 'Latte Starter', 'INV-STR-001');

        // Owner belum aktivasi diarahkan ke aktivasi lisensi
        $this->actingAs($pending['owner'])
            ->get('/ekspor')
            ->assertRedirect(route('license.activation.show'));

        $this->actingAs($pending['owner'])
            ->getJson('/ekspor/unduh?dataset=transactions&format=csv')
            ->assertForbidden();

        // Kasir Starter tetap dilarang mengakses ekspor data (khusus Owner)
        $this->actingAs($starter['kasir'])
            ->get('/ekspor')
            ->assertRedirect(route('pos.index'));

        $this->actingAs($starter['kasir'])
            ->getJson('/ekspor/unduh?dataset=menus&format=xlsx')
            ->assertForbidden();
    }

    public function test_owner_starter_bisa_ekspor_xlsx_csv_xml_dan_terisolasi_antar_outlet(): void
    {
        $outletA = $this->seedOutletWithData('starter', 'exp-a', 'Es Kopi Susu Alpha', 'INV-ALPHA-001');
        $this->seedOutletWithData('bisnis', 'exp-b', 'Matcha Rahasia Beta', 'INV-BETA-999');

        // 1. Halaman Pusat Ekspor terbuka normal
        $this->actingAs($outletA['owner'])
            ->get('/ekspor')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Owner/Export/Index', false)
                ->where('counts.menus_total', 1)
                ->where('counts.transactions_total', 1)
                ->where('counts.shifts_closed', 1)
            );

        // 2. Ekspor CSV Transaksi -> mengandung INV-ALPHA-001, TIDAK boleh mengandung INV-BETA-999
        $csvRes = $this->actingAs($outletA['owner'])
            ->get('/ekspor/unduh?dataset=transactions&format=csv&period=all');
        $csvRes->assertOk();
        $this->assertStringContainsString('text/csv', (string) $csvRes->headers->get('Content-Type'));
        $csvContent = (string) $csvRes->getContent();
        $this->assertStringStartsWith("\xEF\xBB\xBF", $csvContent);
        $this->assertStringContainsString('INV-ALPHA-001', $csvContent);
        $this->assertStringNotContainsString('INV-BETA-999', $csvContent);

        // 3. Ekspor XML Katalog Menu -> XML valid & terisolasi
        $xmlRes = $this->actingAs($outletA['owner'])
            ->get('/ekspor/unduh?dataset=menus&format=xml');
        $xmlRes->assertOk();
        $this->assertStringContainsString('application/xml', (string) $xmlRes->headers->get('Content-Type'));
        $xmlContent = (string) $xmlRes->getContent();
        $dom = new DOMDocument;
        $this->assertTrue($dom->loadXML($xmlContent));
        $this->assertStringContainsString('Es Kopi Susu Alpha', $xmlContent);
        $this->assertStringNotContainsString('Matcha Rahasia Beta', $xmlContent);

        // 4. Ekspor XLSX Laporan Harian & Shift -> PKZIP signature valid
        $xlsxRes = $this->actingAs($outletA['owner'])
            ->get('/ekspor/unduh?dataset=daily_report&format=xlsx&report_date='.now('Asia/Jakarta')->format('Y-m-d'));
        $xlsxRes->assertOk();
        $this->assertStringContainsString(
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            (string) $xlsxRes->headers->get('Content-Type')
        );
        $xlsxBytes = (string) $xlsxRes->getContent();
        $this->assertStringStartsWith("PK\x03\x04", $xlsxBytes);
        $this->assertGreaterThan(500, strlen($xlsxBytes));

        // 5. Ekspor Shift Kasir CSV -> terisolasi
        $shiftCsv = $this->actingAs($outletA['owner'])
            ->get('/ekspor/unduh?dataset=shifts&format=csv&period=all')
            ->assertOk()
            ->getContent();
        $this->assertStringContainsString('Kas pas exp-a', (string) $shiftCsv);
        $this->assertStringNotContainsString('Kas pas exp-b', (string) $shiftCsv);
    }
}
