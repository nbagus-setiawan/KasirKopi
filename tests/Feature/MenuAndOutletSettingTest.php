<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Menu;
use App\Models\Outlet;
use App\Models\OutletPaymentAccount;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MenuAndOutletSettingTest extends TestCase
{
    use RefreshDatabase;

    private function createOutletWithUsers(): array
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
            'email' => 'owner@test.com',
            'password' => 'password123',
            'pin' => '123456',
            'role' => User::ROLE_OWNER,
            'is_active' => true,
        ]);

        $kasir = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Budi Kasir',
            'email' => 'kasir@test.com',
            'password' => 'password123',
            'pin' => '654321',
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);

        return [$outlet, $owner, $kasir];
    }

    public function test_owner_can_crud_categories_and_menus_and_block_non_empty_category_delete(): void
    {
        [$outlet, $owner] = $this->createOutletWithUsers();

        // Tambah kategori
        $this->actingAs($owner)->post('/kategori', [
            'category_name' => 'Es Kopi',
        ])->assertRedirect();

        $category = Category::query()->where('outlet_id', $outlet->id)->first();
        $this->assertNotNull($category);

        // Tambah menu
        $this->actingAs($owner)->post('/menu', [
            'category_id' => $category->id,
            'name' => 'Es Kopi Susu Aren',
            'price' => 18000,
            'is_active' => true,
        ])->assertRedirect();

        $menu = Menu::query()->where('outlet_id', $outlet->id)->first();
        $this->assertNotNull($menu);
        $this->assertSame(18000, $menu->price);

        // Hapus kategori yang masih berisi menu harus ditolak validasi
        $this->actingAs($owner)
            ->delete("/kategori/{$category->id}")
            ->assertSessionHasErrors('category');
        $this->assertDatabaseHas('categories', ['id' => $category->id]);

        // Toggle nonaktif & ubah harga menu
        $this->actingAs($owner)->patch("/menu/{$menu->id}/status")->assertRedirect();
        $menu->refresh();
        $this->assertFalse($menu->is_active);

        $this->actingAs($owner)->patch("/menu/{$menu->id}", [
            'category_id' => $category->id,
            'name' => 'Es Kopi Susu Aren Jumbo',
            'price' => 22000,
            'is_active' => true,
        ])->assertRedirect();

        $menu->refresh();
        $this->assertSame(22000, $menu->price);
        $this->assertTrue($menu->is_active);

        // Hapus menu lalu hapus kategori kosong
        $this->actingAs($owner)->delete("/menu/{$menu->id}")->assertRedirect();
        $this->actingAs($owner)->delete("/kategori/{$category->id}")->assertRedirect();
        $this->assertDatabaseMissing('categories', ['id' => $category->id]);
    }

    public function test_owner_can_update_outlet_profile_upload_qris_and_manage_transfer_accounts(): void
    {
        Storage::fake('public');
        [$outlet, $owner] = $this->createOutletWithUsers();

        // Update profil & zona waktu
        $this->actingAs($owner)->patch('/pengaturan/profil', [
            'name' => 'Kafe Putak Baru',
            'address' => 'Jl. Sudirman No. 99',
            'timezone' => 'Asia/Makassar',
            'receipt_footer' => 'Sampai jumpa lagi!',
        ])->assertRedirect();

        $outlet->refresh();
        $this->assertSame('Kafe Putak Baru', $outlet->name);
        $this->assertSame('Asia/Makassar', $outlet->timezone);

        // Upload & hapus gambar QRIS statis (valid PNG header)
        $fakePng = UploadedFile::fake()->createWithContent(
            'qris-outlet.png',
            base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')
        );

        $this->actingAs($owner)->post('/pengaturan/qris', [
            'qris_image' => $fakePng,
        ])->assertRedirect();

        $outlet->refresh();
        $this->assertNotNull($outlet->qris_image_path);
        Storage::disk('public')->assertExists($outlet->qris_image_path);

        $savedPath = $outlet->qris_image_path;
        $this->actingAs($owner)->delete('/pengaturan/qris')->assertRedirect();
        $outlet->refresh();
        $this->assertNull($outlet->qris_image_path);
        Storage::disk('public')->assertMissing($savedPath);

        // CRUD rekening transfer
        $this->actingAs($owner)->post('/pengaturan/rekening', [
            'provider_name' => 'BCA',
            'account_number' => '8291044219',
            'account_holder' => 'Andi Owner',
        ])->assertRedirect();

        $account = OutletPaymentAccount::query()->where('outlet_id', $outlet->id)->first();
        $this->assertNotNull($account);

        $this->actingAs($owner)->patch("/pengaturan/rekening/{$account->id}/status")->assertRedirect();
        $this->assertFalse($account->fresh()->is_active);

        $this->actingAs($owner)->delete("/pengaturan/rekening/{$account->id}")->assertRedirect();
        $this->assertDatabaseMissing('outlet_payment_accounts', ['id' => $account->id]);
    }

    public function test_kasir_cannot_access_menu_management_or_outlet_settings(): void
    {
        [, , $kasir] = $this->createOutletWithUsers();

        $this->actingAs($kasir)->get('/menu')->assertRedirect('/kasir');
        $this->actingAs($kasir)->post('/kategori', ['category_name' => 'Ilegal'])->assertRedirect('/kasir');
        $this->actingAs($kasir)->get('/pengaturan')->assertRedirect('/kasir');
        $this->actingAs($kasir)->patch('/pengaturan/profil', ['name' => 'Hack'])->assertRedirect('/kasir');
    }
}
