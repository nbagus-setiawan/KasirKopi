<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Menu;
use App\Models\Outlet;
use App\Models\TransactionItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class HppAndProfitReportTest extends TestCase
{
    use RefreshDatabase;

    private function seedOutlet(string $slug = 'kopi-hpp', string $plan = 'bisnis', string $status = Outlet::STATUS_ACTIVE): array
    {
        $outlet = Outlet::query()->create([
            'name' => 'Outlet ' . strtoupper($slug),
            'slug' => $slug,
            'address' => 'Jl. Kopi Profit No. 7',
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
            'name' => 'Signature',
            'sort_order' => 1,
        ]);

        $menuA = Menu::query()->create([
            'outlet_id' => $outlet->id,
            'category_id' => $category->id,
            'name' => 'Kopi Susu Aren',
            'price' => 20000,
            'cost_price' => 8000,
            'is_active' => true,
        ]);

        $menuB = Menu::query()->create([
            'outlet_id' => $outlet->id,
            'category_id' => $category->id,
            'name' => 'Matcha Latte',
            'price' => 25000,
            'cost_price' => null,
            'is_active' => true,
        ]);

        return compact('outlet', 'owner', 'kasir', 'category', 'menuA', 'menuB');
    }

    public function test_non_bisnis_and_kasir_cannot_access_hpp_or_advanced_reports(): void
    {
        $pending = $this->seedOutlet('pending-hpp', 'starter', Outlet::STATUS_PENDING);
        $bisnis = $this->seedOutlet('bisnis-hpp', 'bisnis');

        $this->actingAs($pending['owner'])
            ->get('/hpp')
            ->assertRedirect(route('license.activation.show'));

        $this->actingAs($pending['owner'])
            ->get('/laporan/lengkap')
            ->assertRedirect(route('license.activation.show'));

        $this->actingAs($bisnis['kasir'])
            ->getJson('/hpp')
            ->assertForbidden();

        $this->actingAs($bisnis['kasir'])
            ->getJson('/laporan/lengkap')
            ->assertForbidden();
    }

    public function test_owner_can_update_hpp_and_profit_report_uses_historical_cost_snapshot(): void
    {
        ['owner' => $owner, 'kasir' => $kasir, 'menuA' => $menuA, 'menuB' => $menuB] = $this->seedOutlet();

        // Update HPP menuB menjadi Rp10.000
        $this->actingAs($owner)
            ->patch("/hpp/{$menuB->id}", ['cost_price' => 10000])
            ->assertRedirect();

        $menuB->refresh();
        $this->assertSame(10000, $menuB->cost_price);

        // Kasir membuat transaksi: 2x Kopi Susu Aren (jual 20k, modal 8k) + 1x Matcha (jual 25k, modal 10k)
        // Subtotal = 65.000, Total HPP = (2*8000) + 10000 = 26.000, Profit = 39.000 (60%)
        $this->actingAs($kasir)->post('/kasir/transaksi', [
            'order_type' => 'dine_in',
            'payment_method' => 'cash',
            'discount_type' => 'none',
            'discount_value' => 0,
            'cash_received' => 70000,
            'items' => [
                ['menu_id' => $menuA->id, 'qty' => 2],
                ['menu_id' => $menuB->id, 'qty' => 1],
            ],
        ])->assertRedirect();

        $this->assertDatabaseHas('transaction_items', [
            'menu_id' => $menuA->id,
            'cost_price_snapshot' => 8000,
        ]);

        // Owner mengubah HPP menuA menjadi 15.000 SETELAH transaksi terjadi (laporan lama tidak boleh ikut berubah!)
        $this->actingAs($owner)
            ->post('/hpp/simpan-massal', [
                'items' => [
                    ['menu_id' => $menuA->id, 'cost_price' => 15000],
                ],
            ])
            ->assertRedirect();

        $this->assertSame(15000, $menuA->fresh()->cost_price);

        // Pastikan snapshot tetap 8.000 dan laporan profit tetap 39.000!
        $this->assertSame(8000, TransactionItem::query()->where('menu_id', $menuA->id)->firstOrFail()->cost_price_snapshot);

        $this->actingAs($owner)
            ->get('/laporan/lengkap?period=today')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Owner/Reports/Advanced', false)
                ->where('report.summary.net_revenue', 65000)
                ->where('report.summary.total_hpp', 26000)
                ->where('report.summary.gross_profit', 39000)
                ->where('report.summary.margin_percent', 60)
                ->has('report.by_cashier', 1)
                ->has('report.by_menu', 2));
    }

    public function test_tenant_isolation_for_hpp_updates(): void
    {
        $outletA = $this->seedOutlet('hpp-a');
        $outletB = $this->seedOutlet('hpp-b');

        $this->actingAs($outletB['owner'])
            ->patchJson("/hpp/{$outletA['menuA']->id}", ['cost_price' => 1000])
            ->assertForbidden();

        $this->assertSame(8000, $outletA['menuA']->fresh()->cost_price);
    }
}
