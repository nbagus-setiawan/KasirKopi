<?php

namespace Tests\Feature;

use App\Models\SubscriptionInvoice;
use App\Models\User;
use App\Services\SubscriptionService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SubscriptionPaymentTest extends TestCase
{
    use RefreshDatabase;

    public function test_pemula_checkout_redirects_to_login_for_guest(): void
    {
        $response = $this->get('/paket/bayar?paket=pemula');

        $response->assertRedirect('/masuk');
    }

    public function test_guest_can_open_starter_checkout_and_submit_payment_proof_without_auto_login(): void
    {
        Storage::fake('public');

        $this->get('/paket/bayar?paket=starter&periode=semiannual')
            ->assertOk();

        $response = $this->post('/paket/bayar', [
            'plan' => 'starter',
            'billing_cycle' => 'semiannual',
            'payment_channel' => 'seabank',
            'unique_code' => 234,
            'owner_name' => 'Budi Santoso',
            'email' => 'budi@kopisenja.id',
            'outlet_name' => 'Kopi Senja',
            'outlet_address' => 'Jl. Braga No. 10, Bandung',
            'timezone' => 'Asia/Jakarta',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'pin' => '123456',
            'pin_confirmation' => '123456',
            'proof_image' => UploadedFile::fake()->image('bukti.jpg', 600, 800),
        ]);

        $response->assertSessionHasNoErrors();

        $invoice = SubscriptionInvoice::where('email', 'budi@kopisenja.id')->firstOrFail();

        $response->assertRedirect("/paket/status/{$invoice->id}");
        $this->assertGuest(); // Belum auto-login; menunggu konfirmasi admin & email notifikasi login
        $this->assertSame('starter', $invoice->plan);
        $this->assertSame('semiannual', $invoice->billing_cycle);
        $this->assertSame(810000, $invoice->base_amount);
        $this->assertSame(810234, $invoice->total_amount);
        $this->assertSame(SubscriptionInvoice::STATUS_WAITING, $invoice->status);
        $this->assertNotNull($invoice->pending_unique_key);
        Storage::disk('public')->assertExists($invoice->proof_image_path);

        // Halaman status tagihan dapat dilihat oleh sesi pengirim
        $this->get("/paket/status/{$invoice->id}")->assertOk();
    }

    public function test_logged_in_owner_can_submit_bisnis_upgrade_and_confirm_upgrades_outlet(): void
    {
        Storage::fake('public');
        $this->seed(DatabaseSeeder::class);

        $owner = User::where('email', 'owner@kafeputak.com')->firstOrFail();

        $response = $this->actingAs($owner)->post('/paket/bayar', [
            'plan' => 'bisnis',
            'billing_cycle' => 'monthly',
            'payment_channel' => 'dana',
            'unique_code' => 512,
            'proof_image' => UploadedFile::fake()->image('upgrade.png', 500, 700),
        ]);

        $response->assertSessionHasNoErrors();

        $invoice = SubscriptionInvoice::where('user_id', $owner->id)->firstOrFail();
        $response->assertRedirect("/paket/status/{$invoice->id}");
        $this->assertSame(212500 + 512, $invoice->total_amount);

        // Konfirmasi oleh admin mengaktifkan paket outlet & mengosongkan kunci kode unik
        app(SubscriptionService::class)->confirmInvoice($invoice);

        $invoice->refresh();
        $owner->outlet->refresh();
        $this->assertSame(SubscriptionInvoice::STATUS_CONFIRMED, $invoice->status);
        $this->assertNull($invoice->pending_unique_key);
        $this->assertSame('bisnis', $owner->outlet->subscription_plan);
    }

    public function test_kasir_cannot_access_subscription_checkout(): void
    {
        $this->seed(DatabaseSeeder::class);
        $kasir = User::where('email', 'kasir@kafeputak.com')->firstOrFail();

        $this->actingAs($kasir)
            ->get('/paket/bayar?paket=starter')
            ->assertRedirect('/kasir');
    }
}
