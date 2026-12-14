<?php

namespace Tests\Feature;

use App\Models\Outlet;
use App\Models\User;
use App\Services\LicenseActivationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DeviceLicenseActivationTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_creates_pending_outlet_and_activates_lifetime_license_via_code_with_device_lock(): void
    {
        $deviceId = 'KK-DEV1-2222-3333';

        $this->post('/daftar', [
            'owner_name' => 'Rizky Pratama',
            'email' => 'rizky@kopinusantara.id',
            'outlet_name' => 'Outlet Nusantara',
            'outlet_address' => 'Jl. Merdeka No. 12',
            'timezone' => 'Asia/Jakarta',
            'license_type' => Outlet::LICENSE_OFFLINE_LIFETIME,
            'device_id' => $deviceId,
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'pin' => '123456',
            'pin_confirmation' => '123456',
        ])->assertRedirect(route('license.activation.show'));

        $owner = User::query()->where('email', 'rizky@kopinusantara.id')->firstOrFail();
        $outlet = $owner->outlet;

        $this->assertSame(Outlet::STATUS_PENDING, $outlet->license_status);
        $this->assertSame(Outlet::LICENSE_OFFLINE_LIFETIME, $outlet->license_type);
        $this->assertSame($deviceId, $outlet->licensed_device_id);
        $this->assertSame(0, $outlet->max_cashiers);

        // Sebelum aktivasi, akses dashboard & kasir diarahkan ke /aktivasi-lisensi
        $this->actingAs($owner)->get('/dashboard')->assertRedirect(route('license.activation.show'));
        $this->actingAs($owner)->get('/kasir')->assertRedirect(route('license.activation.show'));

        // Admin menerbitkan kode verifikasi & tautan aktivasi
        $issued = app(LicenseActivationService::class)->issueActivationForOutlet($outlet);
        $this->assertSame(8, strlen($issued['code']));

        // Kode salah ditolak
        $this->actingAs($owner)->post('/aktivasi-lisensi/verifikasi-kode', [
            'activation_code' => 'SALAH999',
            'device_id' => $deviceId,
        ])->assertSessionHasErrors('activation_code');

        // Kode benar mengaktifkan lisensi permanen
        $this->actingAs($owner)->post('/aktivasi-lisensi/verifikasi-kode', [
            'activation_code' => $issued['code'],
            'device_id' => $deviceId,
        ])->assertRedirect(route('dashboard'));

        $outlet->refresh();
        $this->assertSame(Outlet::STATUS_ACTIVE, $outlet->license_status);
        $this->assertNull($outlet->license_expires_at);
        $this->assertTrue($outlet->hasActiveLicense());

        // Semua fitur POS/Laporan/KDS/Member/HPP/Voucher terbuka untuk Bayar Sekali
        $this->actingAs($owner)->get('/dashboard')->assertOk();
        $this->actingAs($owner)->get('/kasir')->assertOk();
        $this->actingAs($owner)->get('/member')->assertOk();
        $this->actingAs($owner)->get('/hpp')->assertOk();
        $this->actingAs($owner)->get('/voucher')->assertOk();
        $this->actingAs($owner)->get('/kds')->assertOk();

        // Namun Kelola Kasir & Chat Admin terkunci pada lisensi Bayar Sekali (1 Pemilik)
        $this->actingAs($owner)->get('/kasir-akun')->assertRedirect(route('subscription.manage'));
        $this->actingAs($owner)->postJson('/kasir-akun', [
            'name' => 'Kasir Baru',
            'email' => 'kasir@kopinusantara.id',
            'password' => 'rahasia123',
            'pin' => '654321',
        ])->assertForbidden();
        $this->actingAs($owner)->get('/chat-admin')->assertRedirect(route('subscription.manage'));

        // Login dari perangkat berbeda harus ditolak pada lisensi Bayar Sekali
        $this->post('/keluar');
        $this->post('/masuk', [
            'email' => 'rizky@kopinusantara.id',
            'password' => 'rahasia123',
            'device_id' => 'KK-LAIN-9999-8888',
        ])->assertSessionHasErrors('email');
        $this->assertGuest();

        // Login dari perangkat terdaftar berhasil
        $this->post('/masuk', [
            'email' => 'rizky@kopinusantara.id',
            'password' => 'rahasia123',
            'device_id' => $deviceId,
        ])->assertRedirect(route('dashboard'));
        $this->assertAuthenticatedAs($owner);
    }

    public function test_subscription_license_activates_via_link_and_allows_up_to_10_cashiers_and_admin_chat(): void
    {
        $this->post('/daftar', [
            'owner_name' => 'Sinta Dewi',
            'email' => 'sinta@outletbarista.id',
            'outlet_name' => 'Outlet Barista',
            'outlet_address' => 'Jl. Sudirman No. 88',
            'timezone' => 'Asia/Jakarta',
            'license_type' => Outlet::LICENSE_ONLINE_SUBSCRIPTION,
            'device_id' => 'KK-SUBS-1010-2020',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'pin' => '123456',
            'pin_confirmation' => '123456',
        ])->assertRedirect(route('license.activation.show'));

        $owner = User::query()->where('email', 'sinta@outletbarista.id')->firstOrFail();
        $outlet = $owner->outlet;

        // Uji perintah artisan penerbit aktivasi
        $this->artisan('kasirkopi:terbitkan-aktivasi', [
            'identifier' => 'sinta@outletbarista.id',
        ])->assertSuccessful();

        $outlet->refresh();
        $this->assertNotNull($outlet->activation_token);

        // Aktivasi via tautan token
        $this->actingAs($owner)
            ->get(route('license.activation.verify-link', ['token' => $outlet->activation_token]))
            ->assertRedirect(route('dashboard'));

        $outlet->refresh();
        $this->assertSame(Outlet::STATUS_ACTIVE, $outlet->license_status);
        $this->assertNotNull($outlet->license_expires_at);
        $this->assertSame(10, $outlet->max_cashiers);

        // Chat Admin & Kelola Kasir terbuka
        $this->actingAs($owner)->get('/chat-admin')->assertOk();
        $this->actingAs($owner)->get('/kasir-akun')->assertOk();

        // Dapat membuat hingga 10 akun kasir, kasir ke-11 ditolak
        for ($i = 1; $i <= 10; $i++) {
            $this->actingAs($owner)->post('/kasir-akun', [
                'name' => "Kasir {$i}",
                'email' => "kasir{$i}@outletbarista.id",
                'password' => 'rahasia123',
                'pin' => str_pad((string) $i, 6, '0', STR_PAD_LEFT),
            ])->assertRedirect();
        }

        $this->actingAs($owner)->post('/kasir-akun', [
            'name' => 'Kasir 11',
            'email' => 'kasir11@outletbarista.id',
            'password' => 'rahasia123',
            'pin' => '999999',
        ])->assertSessionHasErrors();
    }

    public function test_owner_can_send_activation_request_and_admin_can_issue_from_admin_panel(): void
    {
        $this->post('/daftar', [
            'owner_name' => 'Bagus Setiawan',
            'email' => 'bagus@outletbaru.id',
            'outlet_name' => 'Outlet Baru',
            'outlet_address' => 'Jl. Kopi 99',
            'timezone' => 'Asia/Jakarta',
            'license_type' => Outlet::LICENSE_OFFLINE_LIFETIME,
            'device_id' => 'KK-REQ1-2222-3333',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'pin' => '123456',
            'pin_confirmation' => '123456',
        ])->assertRedirect(route('license.activation.show'));

        $owner = User::query()->where('email', 'bagus@outletbaru.id')->firstOrFail();
        $outlet = $owner->outlet;

        // Owner mengirim permintaan aktivasi internal beserta metode & bukti transfer -> diarahkan ke halaman verifikasi terpisah
        \Illuminate\Support\Facades\Storage::fake('public');

        $this->actingAs($owner)->post('/aktivasi-lisensi/kirim-permintaan', [
            'payment_channel' => 'seabank',
            'proof_image' => \Illuminate\Http\UploadedFile::fake()->image('bukti.jpg', 600, 800),
            'note' => 'Sudah transfer via DANA',
        ])->assertRedirect(route('license.activation.verify-page'));

        $this->actingAs($owner)->get('/aktivasi-lisensi/verifikasi')->assertOk();

        $outlet->refresh();
        $this->assertNotNull($outlet->activation_requested_at);
        $this->assertSame('seabank', $outlet->activation_payment_channel);
        $this->assertNotNull($outlet->activation_proof_path);
        \Illuminate\Support\Facades\Storage::disk('public')->assertExists($outlet->activation_proof_path);
        $this->assertSame('Sudah transfer via DANA', $outlet->activation_request_note);

        // Non-admin dilarang masuk panel admin
        $this->actingAs($owner)->get('/admin/lisensi')->assertRedirect();

        // Admin masuk & menerbitkan kode + link
        $admin = User::query()->create([
            'outlet_id' => null,
            'name' => 'Admin KasirKopi',
            'email' => 'admin@kasirkopi.id',
            'password' => 'admin12345',
            'pin' => '000000',
            'role' => User::ROLE_ADMIN,
            'is_active' => true,
        ]);

        $this->post('/keluar');

        $this->post('/masuk', [
            'email' => 'admin@kasirkopi.id',
            'password' => 'admin12345',
        ])->assertRedirect(route('admin.licenses.index'));

        $this->actingAs($admin)->get('/admin/lisensi')->assertOk();
        $res = $this->actingAs($admin)->post("/admin/lisensi/{$outlet->id}/terbitkan");
        $res->assertRedirect();
        $res->assertSessionHas('issued_activation.code');
        $res->assertSessionHas('issued_activation.verification_url');
    }
}
