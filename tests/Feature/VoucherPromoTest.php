<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Menu;
use App\Models\Outlet;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Voucher;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class VoucherPromoTest extends TestCase
{
    use RefreshDatabase;

    private function seedOutlet(string $slug = 'kopi-promo', string $plan = 'bisnis', string $status = Outlet::STATUS_ACTIVE): array
    {
        $outlet = Outlet::query()->create([
            'name' => 'Outlet ' . strtoupper($slug),
            'slug' => $slug,
            'address' => 'Jl. Promo Kopi No. 3',
            'timezone' => 'Asia/Jakarta',
            'subscription_plan' => $plan,
            'subscription_expires_at' => $plan === 'pemula' ? null : now()->addMonth(),
            'license_type' => $plan === 'pemula' ? Outlet::LICENSE_OFFLINE_LIFETIME : Outlet::LICENSE_ONLINE_SUBSCRIPTION,
            'license_status' => $status,
            'max_cashiers' => $plan === 'pemula' ? 0 : 10,
            'activated_at' => $status === Outlet::STATUS_ACTIVE ? now() : null,
        ]);

        $owner = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Owner ' . $slug,
            'email' => "owner-{$slug}@kasirkopi.test",
            'password' => 'password123',
            'pin' => '123456',
            'role' => User::ROLE_OWNER,
            'is_active' => true,
        ]);

        $kasir = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Kasir ' . $slug,
            'email' => "kasir-{$slug}@kasirkopi.test",
            'password' => 'password123',
            'pin' => '654321',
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
            'name' => 'Es Latte',
            'price' => 30000,
            'is_active' => true,
        ]);

        return compact('outlet', 'owner', 'kasir', 'category', 'menu');
    }

    public function test_non_bisnis_blocked_and_kasir_cannot_manage_vouchers(): void
    {
        $pending = $this->seedOutlet('pending-v', 'starter', Outlet::STATUS_PENDING);
        $bisnis = $this->seedOutlet('bisnis-v', 'bisnis');

        $this->actingAs($pending['owner'])
            ->get('/voucher')
            ->assertRedirect(route('license.activation.show'));

        $this->actingAs($bisnis['kasir'])
            ->getJson('/voucher')
            ->assertForbidden();

        $this->actingAs($bisnis['kasir'])
            ->postJson('/voucher', [
                'code' => 'TEST10',
                'name' => 'Test',
                'discount_type' => 'percent',
                'discount_value' => 10,
            ])
            ->assertForbidden();
    }

    public function test_owner_creates_voucher_kasir_applies_at_pos_and_void_refunds_quota(): void
    {
        ['outlet' => $outlet, 'owner' => $owner, 'kasir' => $kasir, 'menu' => $menu] = $this->seedOutlet();

        // Owner buat voucher 20% maks Rp10.000, min belanja Rp50.000, kuota 1x
        $this->actingAs($owner)
            ->post('/voucher', [
                'code' => 'ngopi20',
                'name' => 'Promo Ngopi 20%',
                'discount_type' => 'percent',
                'discount_value' => 20,
                'min_order_amount' => 50000,
                'max_discount_amount' => 10000,
                'usage_limit' => 1,
            ])
            ->assertRedirect(route('vouchers.index'));

        $voucher = Voucher::query()->where('outlet_id', $outlet->id)->where('code', 'NGOPI20')->firstOrFail();

        // Kasir cek kode dengan subtotal kurang dari minimal -> ditolak 422
        $this->actingAs($kasir)
            ->postJson('/voucher/cek', [
                'voucher_code' => 'NGOPI20',
                'subtotal_amount' => 30000,
            ])
            ->assertStatus(422);

        // Kasir cek kode dengan subtotal Rp60.000 -> 20% = 12.000, dibatasi max_discount 10.000
        $this->actingAs($kasir)
            ->postJson('/voucher/cek', [
                'voucher_code' => 'NGOPI20',
                'subtotal_amount' => 60000,
            ])
            ->assertOk()
            ->assertJsonPath('valid', true)
            ->assertJsonPath('discount_amount', 10000);

        // Kasir selesaikan transaksi pakai voucher NGOPI20 -> 2x 30.000 = 60.000 - 10.000 = 50.000
        $this->actingAs($kasir)->post('/kasir/transaksi', [
            'order_type' => 'take_away',
            'payment_method' => 'cash',
            'discount_type' => 'none',
            'discount_value' => 0,
            'voucher_code' => 'NGOPI20',
            'cash_received' => 50000,
            'items' => [
                ['menu_id' => $menu->id, 'qty' => 2],
            ],
        ])->assertRedirect();

        $tx = Transaction::query()->firstOrFail();
        $this->assertSame($voucher->id, $tx->voucher_id);
        $this->assertSame('NGOPI20', $tx->voucher_code_snapshot);
        $this->assertSame(10000, $tx->voucher_discount_amount);
        $this->assertSame(50000, $tx->total_amount);
        $this->assertSame(1, $voucher->fresh()->used_count);

        // Cek struk memuat kode & potongan voucher
        $this->actingAs($kasir)
            ->get(route('receipt.show', $tx->id))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Pos/Receipt', false)
                ->where('receipt.voucher_code', 'NGOPI20')
                ->where('receipt.voucher_discount_amount', 10000));

        // Kuota habis -> transaksi kedua dengan voucher yang sama ditolak
        $this->actingAs($kasir)
            ->postJson('/voucher/cek', [
                'voucher_code' => 'NGOPI20',
                'subtotal_amount' => 60000,
            ])
            ->assertStatus(422);

        // Owner void transaksi pertama -> kuota voucher kembali ke 0
        $this->actingAs($owner)
            ->post("/riwayat/{$tx->id}/void", ['password' => 'password123'])
            ->assertRedirect();

        $this->assertSame(0, $voucher->fresh()->used_count);
    }

    public function test_voucher_tenant_isolation(): void
    {
        $outletA = $this->seedOutlet('voucher-a');
        $outletB = $this->seedOutlet('voucher-b');

        $voucherA = Voucher::query()->create([
            'outlet_id' => $outletA['outlet']->id,
            'code' => 'RAHASIA10',
            'name' => 'Promo Outlet A',
            'discount_type' => 'nominal',
            'discount_value' => 10000,
            'min_order_amount' => 0,
            'is_active' => true,
        ]);

        // Outlet B tidak bisa pakai atau hapus voucher Outlet A
        $this->actingAs($outletB['kasir'])
            ->postJson('/voucher/cek', [
                'voucher_code' => 'RAHASIA10',
                'subtotal_amount' => 50000,
            ])
            ->assertStatus(422);

        $this->actingAs($outletB['owner'])
            ->deleteJson("/voucher/{$voucherA->id}")
            ->assertForbidden();
    }
}
