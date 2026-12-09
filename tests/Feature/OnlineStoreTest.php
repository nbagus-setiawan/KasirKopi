<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Menu;
use App\Models\OnlineOrder;
use App\Models\Outlet;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class OnlineStoreTest extends TestCase
{
    use RefreshDatabase;

    private function createOutletFixture(string $plan, string $slug): array
    {
        $outlet = Outlet::query()->create([
            'name' => 'Kedai '.strtoupper($slug),
            'slug' => $slug,
            'address' => 'Jl. Kopi '.$slug,
            'timezone' => 'Asia/Jakarta',
            'subscription_plan' => $plan,
            'online_store_enabled' => false,
            'delivery_fee_mode' => 'flat',
            'delivery_flat_fee' => 5000,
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
            'name' => 'Kopi',
            'sort_order' => 1,
        ]);

        $menu = Menu::query()->create([
            'outlet_id' => $outlet->id,
            'category_id' => $category->id,
            'name' => 'Es Kopi Susu',
            'price' => 20000,
            'is_active' => true,
            'track_stock' => true,
            'stock_qty' => 10,
            'low_stock_threshold' => 2,
        ]);

        return compact('outlet', 'owner', 'kasir', 'menu');
    }

    public function test_pemula_tidak_bisa_mengakses_toko_online_dan_kasir_tidak_bisa_ubah_pengaturan(): void
    {
        $pemula = $this->createOutletFixture('pemula', 'toko-pemula');
        $starter = $this->createOutletFixture('starter', 'toko-starter-role');

        // Pemula diblokir di halaman internal maupun publik
        $this->actingAs($pemula['owner'])
            ->get('/toko-online')
            ->assertRedirect(route('subscription.manage'));

        $this->get('/toko-pemula')->assertNotFound();

        // Kasir Starter boleh buka /toko-online (melihat pesanan antar), tapi DILARANG ubah pengaturan
        $this->actingAs($starter['kasir'])
            ->get('/toko-online')
            ->assertOk();

        $this->actingAs($starter['kasir'])
            ->patchJson('/toko-online/pengaturan', ['online_store_enabled' => true])
            ->assertForbidden();
    }

    public function test_alur_lengkap_pesan_online_proses_kasir_hingga_selesai_dan_isolasi_outlet(): void
    {
        $outletA = $this->createOutletFixture('starter', 'arsya-online');
        $outletB = $this->createOutletFixture('bisnis', 'kopi-tetangga');

        // 1. Owner Outlet A mengaktifkan toko online + mode ongkir tetap Rp6.000 + biaya order Rp1.000
        $this->actingAs($outletA['owner'])
            ->patch('/toko-online/pengaturan', [
                'slug' => 'arsya-online',
                'online_store_enabled' => true,
                'online_store_whatsapp' => '081234567890',
                'online_store_description' => 'Buka setiap hari 08.00 - 22.00 WIB',
                'delivery_fee_mode' => 'flat',
                'delivery_flat_fee' => 6000,
                'free_delivery_min_order' => 100000,
                'online_order_fee_type' => 'nominal',
                'online_order_fee_value' => 1000,
                'online_allow_cod' => true,
                'online_allow_transfer' => true,
                'online_allow_qris' => false,
            ])
            ->assertRedirect();

        // 2. Pelanggan publik membuka katalog /arsya-online dan mengirim pesanan COD 2x Es Kopi Susu (40.000 + 6.000 + 1.000 = 47.000)
        $this->get('/arsya-online')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Storefront/Show', false)
                ->where('outlet.online_store_enabled', true)
                ->has('menus', 1)
            );

        $this->post('/arsya-online/pesan', [
            'customer_name' => 'Budi Pelanggan',
            'customer_phone' => '082199998888',
            'delivery_address' => 'Jl. Melati No. 12, Dekat Masjid',
            'delivery_notes' => 'Es dikit ya',
            'payment_method' => OnlineOrder::PAYMENT_COD,
            'items' => [
                ['menu_id' => $outletA['menu']->id, 'qty' => 2],
            ],
        ])->assertRedirect();

        $order = OnlineOrder::query()->where('outlet_id', $outletA['outlet']->id)->firstOrFail();
        $this->assertSame(40000, $order->subtotal_amount);
        $this->assertSame(6000, $order->delivery_fee);
        $this->assertSame(1000, $order->order_fee);
        $this->assertSame(47000, $order->total_amount);
        $this->assertSame(OnlineOrder::STATUS_RECEIVED, $order->status);

        // 3. Pelanggan cek halaman status publik & endpoint polling JSON
        $this->get("/arsya-online/pesanan/{$order->order_code}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Storefront/OrderStatus', false)
                ->where('order.status', OnlineOrder::STATUS_RECEIVED)
            );

        $this->getJson("/arsya-online/pesanan/{$order->order_code}/cek")
            ->assertOk()
            ->assertJsonPath('order.order_code', $order->order_code);

        // 4. Isolasi multi-outlet: Owner Outlet B DILARANG mengubah status pesanan Outlet A
        $this->actingAs($outletB['owner'])
            ->post("/toko-online/pesanan/{$order->id}/status", ['status' => 'processing'])
            ->assertForbidden();

        // 5. Kasir Outlet A memproses -> mengantar -> menyelesaikan pesanan
        $this->actingAs($outletA['kasir'])
            ->post("/toko-online/pesanan/{$order->id}/status", ['status' => 'processing'])
            ->assertRedirect();
        $this->actingAs($outletA['kasir'])
            ->post("/toko-online/pesanan/{$order->id}/status", ['status' => 'delivering'])
            ->assertRedirect();
        $this->actingAs($outletA['kasir'])
            ->post("/toko-online/pesanan/{$order->id}/status", ['status' => 'completed'])
            ->assertRedirect();

        $order->refresh();
        $this->assertSame(OnlineOrder::STATUS_COMPLETED, $order->status);
        $this->assertNotNull($order->transaction_id);

        // Pastikan transaksi tercatat otomatis di pembukuan & stok berkurang dari 10 -> 8
        $tx = Transaction::query()->find($order->transaction_id);
        $this->assertNotNull($tx);
        $this->assertSame(47000, $tx->total_amount);
        $this->assertSame(Transaction::STATUS_COMPLETED, $tx->status);

        $outletA['menu']->refresh();
        $this->assertSame(8, $outletA['menu']->stock_qty);
    }

    public function test_mode_jarak_radius_otomatis_dan_edit_simpan_banyak_zona(): void
    {
        $outletA = $this->createOutletFixture('starter', 'kopi-radius');
        $outletB = $this->createOutletFixture('bisnis', 'kopi-lain');

        // 1. Atur koordinat asli outlet (-3.2100, 104.4300) dengan radius maks 5 km, tarif dasar Rp3.000 + Rp2.000/km
        $this->actingAs($outletA['owner'])
            ->patch('/toko-online/pengaturan', [
                'slug' => 'kopi-radius',
                'latitude' => -3.2100000,
                'longitude' => 104.4300000,
                'online_store_enabled' => true,
                'delivery_fee_mode' => 'distance',
                'delivery_flat_fee' => 5000,
                'delivery_max_radius_km' => 5.0,
                'delivery_base_fee' => 3000,
                'delivery_per_km_fee' => 2000,
                'online_order_fee_type' => 'none',
                'online_order_fee_value' => 0,
                'online_allow_cod' => true,
                'online_allow_transfer' => false,
                'online_allow_qris' => false,
            ])
            ->assertRedirect();

        // 2. Pesanan DI LUAR radius (> 5 km, sekitar ~15 km) wajib ditolak
        $this->post('/kopi-radius/pesan', [
            'customer_name' => 'Pelanggan Jauh',
            'customer_phone' => '081200001111',
            'delivery_address' => 'Desa Jauh Sekali No. 1',
            'customer_latitude' => -3.3200000,
            'customer_longitude' => 104.4300000,
            'payment_method' => OnlineOrder::PAYMENT_COD,
            'items' => [['menu_id' => $outletA['menu']->id, 'qty' => 1]],
        ])->assertSessionHasErrors('customer_latitude');

        // 3. Pesanan DI DALAM radius (~1,4 km) berhasil & ongkir otomatis dihitung dari jarak real
        $this->post('/kopi-radius/pesan', [
            'customer_name' => 'Pelanggan Dekat',
            'customer_phone' => '081200002222',
            'delivery_address' => 'Jl. Putak No. 5',
            'customer_latitude' => -3.2200000,
            'customer_longitude' => 104.4300000,
            'payment_method' => OnlineOrder::PAYMENT_COD,
            'items' => [['menu_id' => $outletA['menu']->id, 'qty' => 1]],
        ])->assertRedirect();

        $order = OnlineOrder::query()->where('outlet_id', $outletA['outlet']->id)->firstOrFail();
        $this->assertNotNull($order->delivery_distance_km);
        $this->assertLessThanOrEqual(5.0, $order->delivery_distance_km);
        $this->assertGreaterThanOrEqual(3000, $order->delivery_fee);

        // 4. Bulk simpan zona hasil deteksi otomatis + edit zona + proteksi lintas outlet
        $this->actingAs($outletA['owner'])
            ->post('/toko-online/zona/simpan-banyak', [
                'zones' => [
                    ['name' => 'Desa Putak', 'fee' => 4000, 'distance_km' => 1.2],
                    ['name' => 'Gelumbang', 'fee' => 8000, 'distance_km' => 3.5],
                ],
            ])
            ->assertRedirect();

        $zone = $outletA['outlet']->deliveryZones()->where('name', 'Desa Putak')->firstOrFail();
        $this->assertSame(4000, $zone->fee);

        // Edit zona oleh pemilik sendiri sukses
        $this->actingAs($outletA['owner'])
            ->patch("/toko-online/zona/{$zone->id}", [
                'name' => 'Desa Putak Barat',
                'fee' => 4500,
            ])
            ->assertRedirect();

        $zone->refresh();
        $this->assertSame('Desa Putak Barat', $zone->name);
        $this->assertSame(4500, $zone->fee);

        // Pemilik outlet lain dilarang mengedit zona Outlet A
        $this->actingAs($outletB['owner'])
            ->patch("/toko-online/zona/{$zone->id}", [
                'name' => 'Zona Bajakan',
                'fee' => 1000,
            ])
            ->assertForbidden();
    }

    public function test_owner_can_quick_toggle_online_store_status_and_cashier_is_forbidden(): void
    {
        $bundle = $this->createOutletFixture('starter', 'kopi-toggle');
        $bundle['outlet']->update(['online_store_enabled' => false]);

        // Kasir tidak diizinkan mengubah status buka/tutup toko online
        $this->actingAs($bundle['kasir'])
            ->patchJson('/toko-online/status', ['online_store_enabled' => true])
            ->assertForbidden();

        $this->assertFalse((bool) $bundle['outlet']->fresh()->online_store_enabled);

        // Owner dapat mengaktifkan toko online dalam 1 klik
        $this->actingAs($bundle['owner'])
            ->patch('/toko-online/status', ['online_store_enabled' => true])
            ->assertRedirect();

        $this->assertTrue((bool) $bundle['outlet']->fresh()->online_store_enabled);

        // Owner dapat menutup sementara toko online dalam 1 klik
        $this->actingAs($bundle['owner'])
            ->patch('/toko-online/status', ['online_store_enabled' => false])
            ->assertRedirect();

        $this->assertFalse((bool) $bundle['outlet']->fresh()->online_store_enabled);

        // Simpan lokasi kedai, lalu simpan pengaturan mode jarak tanpa mengirim koordinat ulang -> koordinat tetap terjaga
        $this->actingAs($bundle['owner'])
            ->patch('/toko-online/lokasi', [
                'latitude' => -3.2303328,
                'longitude' => 104.4880632,
                'delivery_max_radius_km' => 5,
            ])
            ->assertRedirect();

        $this->actingAs($bundle['owner'])
            ->patch('/toko-online/pengaturan', [
                'slug' => 'kopi-toggle',
                'online_store_enabled' => true,
                'delivery_fee_mode' => 'distance',
                'delivery_flat_fee' => 5000,
                'delivery_base_fee' => 3000,
                'delivery_per_km_fee' => 2000,
                'online_order_fee_type' => 'none',
                'online_order_fee_value' => 0,
                'online_allow_cod' => true,
                'online_allow_transfer' => true,
                'online_allow_qris' => true,
            ])
            ->assertRedirect();

        $fresh = $bundle['outlet']->fresh();
        $this->assertTrue((bool) $fresh->online_store_enabled);
        $this->assertSame('distance', $fresh->delivery_fee_mode);
        $this->assertNotNull($fresh->latitude);
        $this->assertNotNull($fresh->longitude);
    }
}
