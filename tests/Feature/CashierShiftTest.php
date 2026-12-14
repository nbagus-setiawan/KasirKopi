<?php

namespace Tests\Feature;

use App\Models\CashierShift;
use App\Models\Category;
use App\Models\Menu;
use App\Models\Outlet;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CashierShiftTest extends TestCase
{
    use RefreshDatabase;

    private function createOutletWithUsers(string $plan = 'starter', string $slug = 'kopi-shift', string $status = Outlet::STATUS_ACTIVE): array
    {
        $outlet = Outlet::query()->create([
            'name' => 'Kopi '.strtoupper($slug),
            'slug' => $slug,
            'address' => 'Jl. Barista No. 10',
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

        $kasir1 = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Kasir Satu '.$slug,
            'email' => "kasir1.{$slug}@example.com",
            'password' => 'password123',
            'pin' => '111222',
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);

        $kasir2 = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Kasir Dua '.$slug,
            'email' => "kasir2.{$slug}@example.com",
            'password' => 'password123',
            'pin' => '333444',
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);

        $category = Category::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Kopi',
            'sort_order' => 1,
        ]);

        $menu = Menu::query()->create([
            'outlet_id' => $outlet->id,
            'category_id' => $category->id,
            'name' => 'Kopi Susu Gula Aren',
            'price' => 25000,
            'is_active' => true,
        ]);

        return compact('outlet', 'owner', 'kasir1', 'kasir2', 'category', 'menu');
    }

    public function test_paket_pemula_tidak_bisa_mengakses_shift_kasir(): void
    {
        $data = $this->createOutletWithUsers('pemula', 'outlet-pending', Outlet::STATUS_PENDING);

        $this->actingAs($data['owner'])
            ->get('/shift')
            ->assertRedirect(route('license.activation.show'));

        $this->actingAs($data['owner'])
            ->postJson('/shift/buka', ['opening_cash' => 150000])
            ->assertForbidden();
    }

    public function test_buka_transaksi_dan_tutup_shift_menghitung_kas_dan_selisih_akurat(): void
    {
        $data = $this->createOutletWithUsers('starter', 'outlet-starter');
        $kasir = $data['kasir1'];
        $menu = $data['menu'];

        // 1. Buka shift dengan modal awal Rp200.000
        $this->actingAs($kasir)
            ->post('/shift/buka', [
                'opening_cash' => 200000,
                'opening_notes' => 'Shift pagi laci siap',
            ])
            ->assertRedirect(route('shifts.index'));

        $shift = CashierShift::query()->where('user_id', $kasir->id)->first();
        $this->assertNotNull($shift);
        $this->assertSame(CashierShift::STATUS_OPEN, $shift->status);
        $this->assertSame(200000, $shift->opening_cash);

        // 2. Tidak boleh membuka shift ganda saat masih aktif
        $this->actingAs($kasir)
            ->post('/shift/buka', ['opening_cash' => 100000])
            ->assertSessionHasErrors('opening_cash');

        // 3. Buat 1 transaksi Tunai (Rp50.000) dan 1 transaksi QRIS (Rp25.000) selama shift berjalan
        $this->actingAs($kasir)
            ->post('/kasir/transaksi', [
                'order_type' => Transaction::ORDER_DINE_IN,
                'payment_method' => Transaction::PAYMENT_CASH,
                'cash_received' => 50000,
                'items' => [
                    ['menu_id' => $menu->id, 'qty' => 2],
                ],
            ])
            ->assertRedirect();

        $this->actingAs($kasir)
            ->post('/kasir/transaksi', [
                'order_type' => Transaction::ORDER_TAKE_AWAY,
                'payment_method' => Transaction::PAYMENT_QRIS,
                'items' => [
                    ['menu_id' => $menu->id, 'qty' => 1],
                ],
            ])
            ->assertRedirect();

        // Pastikan transaksi otomatis terhubung ke shift_id aktif
        $this->assertSame(
            2,
            Transaction::query()->where('shift_id', $shift->id)->count()
        );

        // 4. Halaman /shift menampilkan kas seharusnya = 200.000 + 50.000 = 250.000 (QRIS tidak masuk laci)
        $this->actingAs($kasir)
            ->get('/shift')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Shifts/Index', false)
                ->where('activeShift.opening_cash', 200000)
                ->where('activeShift.cash_sales', 50000)
                ->where('activeShift.qris_sales', 25000)
                ->where('activeShift.total_sales', 75000)
                ->where('activeShift.expected_cash', 250000)
                ->where('activeShift.total_transactions', 2)
            );

        // 5. Tutup shift dengan uang fisik Rp245.000 -> selisih -Rp5.000
        $this->actingAs($kasir)
            ->post("/shift/{$shift->id}/tutup", [
                'actual_cash' => 245000,
                'closing_notes' => 'Beli es batu darurat Rp5.000',
            ])
            ->assertRedirect(route('shifts.index'));

        $shift->refresh();
        $this->assertSame(CashierShift::STATUS_CLOSED, $shift->status);
        $this->assertSame(250000, $shift->expected_cash);
        $this->assertSame(245000, $shift->actual_cash);
        $this->assertSame(-5000, $shift->cash_difference);
        $this->assertSame(50000, $shift->cash_sales);
        $this->assertSame(25000, $shift->qris_sales);
        $this->assertSame(75000, $shift->total_sales);
        $this->assertSame(2, $shift->total_transactions);
        $this->assertSame($kasir->id, $shift->closed_by);
    }

    public function test_isolasi_shift_antar_outlet_dan_antar_kasir(): void
    {
        $outletA = $this->createOutletWithUsers('bisnis', 'shift-a');
        $outletB = $this->createOutletWithUsers('starter', 'shift-b');

        // Kasir 1 Outlet A buka shift
        $this->actingAs($outletA['kasir1'])
            ->post('/shift/buka', ['opening_cash' => 100000])
            ->assertRedirect();

        $shiftKasirA1 = CashierShift::query()->where('user_id', $outletA['kasir1']->id)->firstOrFail();

        // Kasir 2 Outlet A DILARANG menutup shift Kasir 1
        $this->actingAs($outletA['kasir2'])
            ->post("/shift/{$shiftKasirA1->id}/tutup", ['actual_cash' => 100000])
            ->assertForbidden();

        // Owner Outlet B DILARANG menutup shift milik Outlet A
        $this->actingAs($outletB['owner'])
            ->post("/shift/{$shiftKasirA1->id}/tutup", ['actual_cash' => 100000])
            ->assertForbidden();

        // Owner Outlet A BOLEH memantau dan menutup shift kasir di outletnya sendiri
        $this->actingAs($outletA['owner'])
            ->get('/shift')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Shifts/Index', false)
                ->has('otherOpenShifts', 1)
                ->where('otherOpenShifts.0.id', $shiftKasirA1->id)
            );

        $this->actingAs($outletA['owner'])
            ->post("/shift/{$shiftKasirA1->id}/tutup", [
                'actual_cash' => 100000,
                'closing_notes' => 'Ditutup pemilik outlet',
            ])
            ->assertRedirect(route('shifts.index'));

        $shiftKasirA1->refresh();
        $this->assertSame(CashierShift::STATUS_CLOSED, $shiftKasirA1->status);
        $this->assertSame($outletA['owner']->id, $shiftKasirA1->closed_by);

        // Kasir 2 Outlet A dan Owner Outlet B tidak boleh melihat riwayat shift Kasir 1 Outlet A
        $this->actingAs($outletA['kasir2'])
            ->get('/shift')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('history.total', 0)
            );

        $this->actingAs($outletB['owner'])
            ->get('/shift')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('history.total', 0)
            );
    }
}
