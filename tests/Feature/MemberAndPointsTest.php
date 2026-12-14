<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Member;
use App\Models\MemberPointLedger;
use App\Models\Menu;
use App\Models\Outlet;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class MemberAndPointsTest extends TestCase
{
    use RefreshDatabase;

    private function seedBisnisOutlet(string $slug = 'kopi-bisnis', string $plan = 'bisnis', string $status = Outlet::STATUS_ACTIVE): array
    {
        $outlet = Outlet::query()->create([
            'name' => 'Outlet ' . strtoupper($slug),
            'slug' => $slug,
            'address' => 'Jl. Kopi Nusantara No. 1',
            'timezone' => 'Asia/Jakarta',
            'subscription_plan' => $plan,
            'subscription_expires_at' => $plan === 'pemula' ? null : now()->addMonth(),
            'license_type' => $plan === 'pemula' ? Outlet::LICENSE_OFFLINE_LIFETIME : Outlet::LICENSE_ONLINE_SUBSCRIPTION,
            'license_status' => $status,
            'max_cashiers' => $plan === 'pemula' ? 0 : 10,
            'activated_at' => $status === Outlet::STATUS_ACTIVE ? now() : null,
            'points_earn_amount' => 10000,
            'point_redeem_value' => 500,
        ]);

        $owner = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Pemilik ' . $slug,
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
            'name' => 'Es Kopi Susu Gula Aren',
            'price' => 25000,
            'is_active' => true,
        ]);

        return compact('outlet', 'owner', 'kasir', 'category', 'menu');
    }

    public function test_pemula_and_starter_outlets_are_blocked_from_member_feature(): void
    {
        $pending = $this->seedBisnisOutlet('pending-cafe', 'pemula', Outlet::STATUS_PENDING);

        $this->actingAs($pending['owner'])
            ->get('/member')
            ->assertRedirect(route('license.activation.show'));
    }

    public function test_bisnis_owner_and_kasir_can_register_and_lookup_member_by_phone(): void
    {
        ['outlet' => $outlet, 'owner' => $owner, 'kasir' => $kasir] = $this->seedBisnisOutlet();

        $this->actingAs($owner)
            ->get('/member')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Members/Index', false)
                ->has('members.data', 0));

        // Kasir mendaftarkan member cepat via JSON di layar POS
        $createRes = $this->actingAs($kasir)
            ->postJson('/member', [
                'name' => 'Siti Pelanggan',
                'phone' => '+62 812-3456-7890',
            ])
            ->assertCreated()
            ->assertJsonPath('member.name', 'Siti Pelanggan')
            ->assertJsonPath('member.phone', '081234567890');

        $memberId = $createRes->json('member.id');
        $this->assertDatabaseHas('members', [
            'id' => $memberId,
            'outlet_id' => $outlet->id,
            'phone' => '081234567890',
            'points_balance' => 0,
        ]);

        // Lookup by formatted phone
        $this->actingAs($kasir)
            ->getJson('/member/cari?phone=0812-3456-7890')
            ->assertOk()
            ->assertJsonPath('found', true)
            ->assertJsonPath('member.id', $memberId);
    }

    public function test_pos_checkout_earns_points_redeems_points_and_void_reverses_points(): void
    {
        ['outlet' => $outlet, 'owner' => $owner, 'kasir' => $kasir, 'menu' => $menu] = $this->seedBisnisOutlet();

        $member = Member::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Raka Kopi',
            'phone' => '081311112222',
            'points_balance' => 10,
            'total_spent' => 0,
            'visits_count' => 0,
        ]);

        // 2x 25.000 = 50.000; tukar 6 poin (6 * 500 = 3.000) -> total 47.000 -> dapat floor(47.000 / 10.000) = 4 poin
        // Saldo akhir: 10 - 6 + 4 = 8 poin
        $response = $this->actingAs($kasir)->post('/kasir/transaksi', [
            'order_type' => 'dine_in',
            'payment_method' => 'cash',
            'discount_type' => 'none',
            'discount_value' => 0,
            'member_id' => $member->id,
            'points_redeemed' => 6,
            'cash_received' => 50000,
            'items' => [
                ['menu_id' => $menu->id, 'qty' => 2],
            ],
        ]);

        $transaction = Transaction::query()->firstOrFail();
        $response->assertRedirect(route('receipt.show', $transaction->id));

        $this->assertSame($member->id, $transaction->member_id);
        $this->assertSame(6, $transaction->points_redeemed);
        $this->assertSame(3000, $transaction->points_discount_amount);
        $this->assertSame(47000, $transaction->total_amount);
        $this->assertSame(4, $transaction->points_earned);
        $this->assertSame(3000, $transaction->change_amount);

        $member->refresh();
        $this->assertSame(8, $member->points_balance);
        $this->assertSame(47000, $member->total_spent);
        $this->assertSame(1, $member->visits_count);

        $this->assertSame(2, MemberPointLedger::query()->where('member_id', $member->id)->count());

        // Cek struk menampilkan info member dan poin
        $this->actingAs($kasir)
            ->get(route('receipt.show', $transaction->id))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Pos/Receipt', false)
                ->where('receipt.member_name', 'Raka Kopi')
                ->where('receipt.points_redeemed', 6)
                ->where('receipt.points_discount_amount', 3000)
                ->where('receipt.points_earned', 4)
                ->where('receipt.member_points_balance', 8));

        // Void transaksi oleh Owner -> mengembalikan 6 poin terpakai dan menarik 4 poin yg didapat -> saldo kembali 10
        $this->actingAs($owner)
            ->post("/riwayat/{$transaction->id}/void", [
                'password' => 'password123',
            ])
            ->assertRedirect();

        $member->refresh();
        $this->assertSame(10, $member->points_balance);
        $this->assertSame(0, $member->total_spent);
        $this->assertSame(0, $member->visits_count);
        $this->assertDatabaseHas('member_point_ledgers', [
            'member_id' => $member->id,
            'transaction_id' => $transaction->id,
            'type' => MemberPointLedger::TYPE_VOID_REFUND,
            'points_change' => 2,
            'points_balance_after' => 10,
        ]);
    }

    public function test_kasir_cannot_manage_point_settings_or_adjust_points_and_tenant_isolation_holds(): void
    {
        $outletA = $this->seedBisnisOutlet('outlet-a');
        $outletB = $this->seedBisnisOutlet('outlet-b');

        $memberA = Member::query()->create([
            'outlet_id' => $outletA['outlet']->id,
            'name' => 'Member Outlet A',
            'phone' => '081900001111',
            'points_balance' => 15,
        ]);

        // Kasir dilarang ubah aturan poin, edit member, atau sesuaikan poin
        $this->actingAs($outletA['kasir'])
            ->patchJson('/member/pengaturan-poin', [
                'points_earn_amount' => 5000,
                'point_redeem_value' => 1000,
            ])
            ->assertForbidden();

        $this->actingAs($outletA['kasir'])
            ->postJson("/member/{$memberA->id}/poin", [
                'points_change' => 5,
                'description' => 'Coba tambah sendiri',
            ])
            ->assertForbidden();

        // Owner outlet A boleh ubah aturan poin dan sesuaikan poin
        $this->actingAs($outletA['owner'])
            ->patch('/member/pengaturan-poin', [
                'points_earn_amount' => 20000,
                'point_redeem_value' => 1000,
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('outlets', [
            'id' => $outletA['outlet']->id,
            'points_earn_amount' => 20000,
            'point_redeem_value' => 1000,
        ]);

        $this->actingAs($outletA['owner'])
            ->post("/member/{$memberA->id}/poin", [
                'points_change' => 5,
                'description' => 'Bonus ulang tahun',
            ])
            ->assertRedirect();

        $memberA->refresh();
        $this->assertSame(20, $memberA->points_balance);

        // Isolasi tenant: Outlet B tidak bisa melihat riwayat atau mengubah member Outlet A
        $this->actingAs($outletB['owner'])
            ->getJson("/member/{$memberA->id}/riwayat")
            ->assertForbidden();

        $this->actingAs($outletB['owner'])
            ->getJson('/member/cari?phone=081900001111')
            ->assertOk()
            ->assertJsonPath('found', false);
    }
}
