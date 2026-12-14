<?php

namespace Tests\Feature;

use App\Models\OtpCode;
use App\Models\Outlet;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthAndCashierTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_register_via_three_step_payload_with_uuid_and_hashed_pin(): void
    {
        $response = $this->post('/daftar', [
            'owner_name' => 'Andi Pratama',
            'email' => 'andi@kafeputak.com',
            'outlet_name' => 'Outlet Putak',
            'outlet_address' => 'Jl. Raya Putak No. 18',
            'timezone' => 'Asia/Jakarta',
            'license_type' => Outlet::LICENSE_OFFLINE_LIFETIME,
            'device_id' => 'KK-TEST-1111-2222',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'pin' => '123456',
            'pin_confirmation' => '123456',
        ]);

        $response->assertRedirect(route('license.activation.show'));

        $user = User::query()->where('email', 'andi@kafeputak.com')->first();
        $this->assertNotNull($user);
        $this->assertSame(User::ROLE_OWNER, $user->role);
        $this->assertTrue(Hash::check('rahasia123', $user->password));
        $this->assertTrue(Hash::check('123456', $user->pin));
        $this->assertNotNull($user->outlet);
        $this->assertSame('outlet-putak', $user->outlet->slug);
        $this->assertSame(Outlet::LICENSE_OFFLINE_LIFETIME, $user->outlet->license_type);
        $this->assertSame(Outlet::STATUS_PENDING, $user->outlet->license_status);
        $this->assertSame('KK-TEST-1111-2222', $user->outlet->licensed_device_id);
    }

    public function test_progressive_wrong_password_lockout_after_five_attempts(): void
    {
        $outlet = Outlet::query()->create([
            'name' => 'Outlet Uji',
            'slug' => 'outlet-uji',
            'address' => 'Jl. Kopi 1',
            'timezone' => 'Asia/Jakarta',
        ]);

        $owner = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Owner Uji',
            'email' => 'owner@uji.com',
            'password' => 'benar1234',
            'pin' => '112233',
            'role' => User::ROLE_OWNER,
            'is_active' => true,
        ]);

        for ($attempt = 1; $attempt <= 5; $attempt++) {
            $res = $this->post('/masuk', [
                'email' => 'owner@uji.com',
                'password' => 'salah-terus',
            ]);

            $res->assertSessionHas('auth_alert.attempts', $attempt);
            $res->assertSessionHas('auth_alert.remaining_attempts', max(0, 5 - $attempt));
        }

        $owner->refresh();
        $this->assertTrue($owner->isLocked());
        $this->assertGreaterThan(200, $owner->lockRemainingSeconds());

        // Login dengan password benar saat masih terkunci tetap ditolak
        $lockedRes = $this->post('/masuk', [
            'email' => 'owner@uji.com',
            'password' => 'benar1234',
        ]);
        $lockedRes->assertSessionHas('auth_alert.attempts', 5);
        $this->assertGuest();
    }

    public function test_otp_password_reset_updates_password_and_unlocks_account(): void
    {
        $outlet = Outlet::query()->create([
            'name' => 'Outlet OTP',
            'slug' => 'outlet-otp',
            'address' => 'Jl. Kopi 2',
            'timezone' => 'Asia/Jakarta',
        ]);

        $owner = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Owner OTP',
            'email' => 'otp@uji.com',
            'password' => 'lama12345',
            'pin' => '654321',
            'role' => User::ROLE_OWNER,
            'failed_login_attempts' => 5,
            'locked_until' => now()->addMinutes(5),
            'is_active' => true,
        ]);

        OtpCode::query()->create([
            'user_id' => $owner->id,
            'purpose' => OtpCode::PURPOSE_PASSWORD_RESET,
            'code_hash' => Hash::make('482916'),
            'expires_at' => now()->addMinutes(10),
        ]);

        $res = $this->post('/reset-password', [
            'email' => 'otp@uji.com',
            'otp' => '482916',
            'password' => 'baru98765',
            'password_confirmation' => 'baru98765',
        ]);

        $res->assertRedirect('/masuk');
        $owner->refresh();
        $this->assertFalse($owner->isLocked());
        $this->assertSame(0, $owner->failed_login_attempts);
        $this->assertTrue(Hash::check('baru98765', $owner->password));
    }

    public function test_owner_can_manage_cashier_and_kasir_cannot_access_owner_routes(): void
    {
        $outlet = Outlet::query()->create([
            'name' => 'Outlet Role',
            'slug' => 'outlet-role',
            'address' => 'Jl. Kopi 3',
            'timezone' => 'Asia/Jakarta',
            'license_type' => Outlet::LICENSE_ONLINE_SUBSCRIPTION,
            'license_status' => Outlet::STATUS_ACTIVE,
            'max_cashiers' => 10,
            'activated_at' => now(),
        ]);

        $owner = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Pemilik',
            'email' => 'pemilik@role.com',
            'password' => 'owner1234',
            'pin' => '123456',
            'role' => User::ROLE_OWNER,
            'is_active' => true,
        ]);

        // Owner membuat akun kasir
        $this->actingAs($owner)->post('/kasir-akun', [
            'name' => 'Budi Kasir',
            'email' => 'budi@role.com',
            'password' => 'kasir1234',
            'pin' => '654321',
        ])->assertRedirect();

        $kasir = User::query()->where('email', 'budi@role.com')->first();
        $this->assertNotNull($kasir);
        $this->assertSame(User::ROLE_KASIR, $kasir->role);

        // Kasir dilarang mengakses dashboard & kelola akun kasir
        $this->actingAs($kasir)->get('/dashboard')->assertRedirect('/kasir');
        $this->actingAs($kasir)->get('/kasir-akun')->assertRedirect('/kasir');
        $this->actingAs($kasir)->get('/kasir')->assertOk();

        // Owner reset kredensial & menonaktifkan kasir
        $this->actingAs($owner)->patch("/kasir-akun/{$kasir->id}/reset-kredensial", [
            'password' => 'kasirbaru123',
            'pin' => '998877',
        ])->assertRedirect();

        $kasir->refresh();
        $this->assertTrue(Hash::check('kasirbaru123', $kasir->password));
        $this->assertTrue(Hash::check('998877', $kasir->pin));

        $this->actingAs($owner)->patch("/kasir-akun/{$kasir->id}/status")->assertRedirect();
        $kasir->refresh();
        $this->assertFalse($kasir->is_active);
    }
}
