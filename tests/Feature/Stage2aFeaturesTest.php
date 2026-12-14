<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Menu;
use App\Models\Outlet;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class Stage2aFeaturesTest extends TestCase
{
    use RefreshDatabase;

    private function createFixture(): array
    {
        $outlet = Outlet::query()->create([
            'name' => 'Kafe Putak',
            'slug' => 'kafe-putak',
            'address' => 'Jl. Raya Putak 18',
            'timezone' => 'Asia/Jakarta',
            'allow_discount' => true,
            'max_discount_percent' => 30,
            'license_type' => Outlet::LICENSE_ONLINE_SUBSCRIPTION,
            'license_status' => Outlet::STATUS_ACTIVE,
            'max_cashiers' => 10,
            'activated_at' => now(),
        ]);

        $owner = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Andi Owner',
            'email' => 'owner@2a.com',
            'password' => 'owner1234',
            'pin' => '123456',
            'role' => User::ROLE_OWNER,
            'is_active' => true,
        ]);

        $kasir = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Budi Kasir',
            'email' => 'kasir@2a.com',
            'password' => 'kasir1234',
            'pin' => '654321',
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);

        $category = Category::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Kopi',
            'sort_order' => 1,
        ]);

        $trackedMenu = Menu::query()->create([
            'outlet_id' => $outlet->id,
            'category_id' => $category->id,
            'name' => 'Croissant Mentega',
            'price' => 20000,
            'is_active' => true,
            'track_stock' => true,
            'stock_qty' => 5,
            'low_stock_threshold' => 3,
        ]);

        $untrackedMenu = Menu::query()->create([
            'outlet_id' => $outlet->id,
            'category_id' => $category->id,
            'name' => 'Es Kopi Susu',
            'price' => 18000,
            'is_active' => true,
            'track_stock' => false,
        ]);

        return compact('outlet', 'owner', 'kasir', 'trackedMenu', 'untrackedMenu');
    }

    public function test_nominal_and_percent_discounts_follow_owner_rules(): void
    {
        $f = $this->createFixture();

        // Diskon 10% pada subtotal 40.000 => potongan 4.000, total 36.000
        $this->actingAs($f['kasir'])->post('/kasir/transaksi', [
            'order_type' => 'dine_in',
            'payment_method' => 'cash',
            'discount_type' => 'percent',
            'discount_value' => 10,
            'cash_received' => 50000,
            'items' => [
                ['menu_id' => $f['trackedMenu']->id, 'qty' => 2],
            ],
        ])->assertRedirect();

        $tx = Transaction::query()->first();
        $this->assertNotNull($tx);
        $this->assertSame(40000, $tx->subtotal_amount);
        $this->assertSame('percent', $tx->discount_type);
        $this->assertSame(10, $tx->discount_value);
        $this->assertSame(4000, $tx->discount_amount);
        $this->assertSame(36000, $tx->total_amount);
        $this->assertSame(14000, $tx->change_amount);

        // Diskon 50% melebihi batas max_discount_percent (30%) harus ditolak
        $this->actingAs($f['kasir'])->post('/kasir/transaksi', [
            'order_type' => 'dine_in',
            'payment_method' => 'qris',
            'discount_type' => 'percent',
            'discount_value' => 50,
            'items' => [
                ['menu_id' => $f['untrackedMenu']->id, 'qty' => 1],
            ],
        ])->assertSessionHasErrors('discount_value');
    }

    public function test_optional_stock_deducts_on_sale_restores_on_void_and_untracked_sells_freely(): void
    {
        $f = $this->createFixture();

        // Pesan melebihi stok (6 > 5) ditolak
        $this->actingAs($f['kasir'])->post('/kasir/transaksi', [
            'order_type' => 'take_away',
            'payment_method' => 'qris',
            'items' => [
                ['menu_id' => $f['trackedMenu']->id, 'qty' => 6],
            ],
        ])->assertSessionHasErrors('items');

        // Pesan 3 tracked + 10 untracked berhasil => stok tracked sisa 2 (<= threshold 3)
        $this->actingAs($f['kasir'])->post('/kasir/transaksi', [
            'order_type' => 'take_away',
            'payment_method' => 'qris',
            'items' => [
                ['menu_id' => $f['trackedMenu']->id, 'qty' => 3],
                ['menu_id' => $f['untrackedMenu']->id, 'qty' => 10],
            ],
        ])->assertRedirect();

        $f['trackedMenu']->refresh();
        $this->assertSame(2, $f['trackedMenu']->stock_qty);
        $this->assertTrue($f['trackedMenu']->isLowStock());
        $this->assertNull($f['untrackedMenu']->fresh()->stock_qty);

        // Void transaksi oleh Owner mengembalikan stok 2 + 3 = 5
        $tx = Transaction::query()->first();
        $this->actingAs($f['owner'])->post("/riwayat/{$tx->id}/void", [
            'password' => 'owner1234',
        ])->assertRedirect();

        $this->assertSame(5, $f['trackedMenu']->fresh()->stock_qty);

        // Owner dapat restock & kelola halaman /stok; Kasir dilarang
        $this->actingAs($f['owner'])->post("/stok/{$f['trackedMenu']->id}/tambah", [
            'added_qty' => 10,
        ])->assertRedirect();
        $this->assertSame(15, $f['trackedMenu']->fresh()->stock_qty);

        $this->actingAs($f['kasir'])->get('/stok')->assertRedirect('/kasir');
    }

    public function test_owner_can_upload_and_delete_receipt_logo(): void
    {
        Storage::fake('public');
        $f = $this->createFixture();

        // File non-PNG (JPG) wajib ditolak
        $fakeJpg = UploadedFile::fake()->image('logo-kafe.jpg', 200, 200);
        $this->actingAs($f['owner'])->post('/pengaturan/logo', [
            'receipt_logo' => $fakeJpg,
        ])->assertSessionHasErrors('receipt_logo');

        $fakePng = UploadedFile::fake()->createWithContent(
            'logo-kafe.png',
            base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')
        );

        $this->actingAs($f['owner'])->post('/pengaturan/logo', [
            'receipt_logo' => $fakePng,
        ])->assertRedirect();

        $f['outlet']->refresh();
        $this->assertNotNull($f['outlet']->receipt_logo_path);
        Storage::disk('public')->assertExists($f['outlet']->receipt_logo_path);

        $path = $f['outlet']->receipt_logo_path;
        $this->actingAs($f['owner'])->delete('/pengaturan/logo')->assertRedirect();
        $this->assertNull($f['outlet']->fresh()->receipt_logo_path);
        Storage::disk('public')->assertMissing($path);
    }
}
