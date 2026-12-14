<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Menu;
use App\Models\Outlet;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class KitchenDisplayTest extends TestCase
{
    use RefreshDatabase;

    private function seedOutlet(string $slug = 'kopi-kds', string $plan = 'bisnis', string $status = Outlet::STATUS_ACTIVE): array
    {
        $outlet = Outlet::query()->create([
            'name' => 'Outlet ' . strtoupper($slug),
            'slug' => $slug,
            'address' => 'Jl. Barista No. 5',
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
            'name' => 'Barista ' . $slug,
            'email' => "kasir-{$slug}@kasirkopi.test",
            'password' => 'password123',
            'pin' => '654321',
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);

        $coffeeCat = Category::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Minuman Kopi',
            'sort_order' => 1,
        ]);

        $foodCat = Category::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Makanan',
            'sort_order' => 2,
        ]);

        $latte = Menu::query()->create([
            'outlet_id' => $outlet->id,
            'category_id' => $coffeeCat->id,
            'name' => 'Caffe Latte',
            'price' => 24000,
            'is_active' => true,
        ]);

        $toast = Menu::query()->create([
            'outlet_id' => $outlet->id,
            'category_id' => $foodCat->id,
            'name' => 'Roti Bakar',
            'price' => 18000,
            'is_active' => true,
        ]);

        return compact('outlet', 'owner', 'kasir', 'coffeeCat', 'foodCat', 'latte', 'toast');
    }

    public function test_non_bisnis_outlets_are_blocked_from_kds(): void
    {
        $pending = $this->seedOutlet('pending-kds', 'starter', Outlet::STATUS_PENDING);

        $this->actingAs($pending['owner'])
            ->get('/kds')
            ->assertRedirect(route('license.activation.show'));
    }

    public function test_pos_order_appears_in_kds_and_barista_progresses_statuses(): void
    {
        ['kasir' => $kasir, 'coffeeCat' => $coffeeCat, 'latte' => $latte] = $this->seedOutlet();

        // Kasir buat transaksi dengan catatan khusus barista
        $this->actingAs($kasir)->post('/kasir/transaksi', [
            'order_type' => 'dine_in',
            'payment_method' => 'cash',
            'cash_received' => 30000,
            'items' => [
                ['menu_id' => $latte->id, 'qty' => 1, 'notes' => 'Less sugar, extra shot'],
            ],
        ])->assertRedirect();

        $tx = Transaction::query()->firstOrFail();
        $this->assertSame(Transaction::KITCHEN_QUEUED, $tx->kitchen_status);

        // Buka KDS & cek antrean masuk kolom queued
        $this->actingAs($kasir)
            ->get('/kds')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Kds/Index', false)
                ->where('initialBoard.counts.queued', 1)
                ->where('initialBoard.queued.0.items.0.notes', 'Less sugar, extra shot'));

        // Live polling JSON dengan filter kategori
        $this->actingAs($kasir)
            ->getJson("/kds/antrean?category_id={$coffeeCat->id}")
            ->assertOk()
            ->assertJsonPath('counts.queued', 1);

        // Barista: queued -> preparing -> ready -> served
        $this->actingAs($kasir)
            ->postJson("/kds/{$tx->id}/status", ['kitchen_status' => 'preparing'])
            ->assertOk()
            ->assertJsonPath('kitchen_status', 'preparing')
            ->assertJsonPath('board.counts.preparing', 1);

        $this->assertNotNull($tx->fresh()->kitchen_started_at);

        $this->actingAs($kasir)
            ->postJson("/kds/{$tx->id}/status", ['kitchen_status' => 'ready'])
            ->assertOk()
            ->assertJsonPath('board.counts.ready', 1);

        $this->assertNotNull($tx->fresh()->kitchen_ready_at);

        $this->actingAs($kasir)
            ->postJson("/kds/{$tx->id}/status", ['kitchen_status' => 'served'])
            ->assertOk()
            ->assertJsonPath('board.counts.served_today', 1);

        $this->assertNotNull($tx->fresh()->kitchen_served_at);
    }

    public function test_kds_enforces_tenant_isolation(): void
    {
        $outletA = $this->seedOutlet('kds-a');
        $outletB = $this->seedOutlet('kds-b');

        $this->actingAs($outletA['kasir'])->post('/kasir/transaksi', [
            'order_type' => 'take_away',
            'payment_method' => 'cash',
            'cash_received' => 30000,
            'items' => [
                ['menu_id' => $outletA['latte']->id, 'qty' => 1],
            ],
        ])->assertRedirect();

        $txA = Transaction::query()->where('outlet_id', $outletA['outlet']->id)->firstOrFail();

        // Outlet B tidak melihat antrean Outlet A dan tidak boleh ubah statusnya
        $this->actingAs($outletB['kasir'])
            ->getJson('/kds/antrean')
            ->assertOk()
            ->assertJsonPath('counts.queued', 0);

        $this->actingAs($outletB['kasir'])
            ->postJson("/kds/{$txA->id}/status", ['kitchen_status' => 'preparing'])
            ->assertForbidden();
    }
}
