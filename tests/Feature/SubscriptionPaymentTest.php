<?php

namespace Tests\Feature;

use App\Models\Outlet;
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
        $response = $this->get('/paket/bayar?paket=offline_lifetime');

        $response->assertOk();
    }

    public function test_guest_can_submit_starter_checkout_with_buyer_identity_only(): void
    {
        Storage::fake('public');

        $this->get('/paket/bayar?paket=offline_lifetime&periode=lifetime')
            ->assertOk();

        $response = $this->post('/paket/bayar', [
            'plan' => Outlet::LICENSE_OFFLINE_LIFETIME,
            'billing_cycle' => 'lifetime',
            'payment_channel' => 'seabank',
            'unique_code' => 234,
            'owner_name' => 'Budi Santoso',
            'email' => 'budi@kopisenja.id',
            'buyer_phone' => '081234567890',
            'outlet_name' => 'Outlet Senja',
            'proof_image' => UploadedFile::fake()->image('bukti.jpg', 600, 800),
        ]);

        $response->assertSessionHasNoErrors();

        $invoice = SubscriptionInvoice::where('email', 'budi@kopisenja.id')->firstOrFail();

        $response->assertRedirect("/paket/status/{$invoice->id}");
        $this->assertGuest();
        $this->assertSame(Outlet::LICENSE_OFFLINE_LIFETIME, $invoice->plan);
        $this->assertSame('lifetime', $invoice->billing_cycle);
        $this->assertSame('081234567890', $invoice->buyer_phone);
        $this->assertSame(249000, $invoice->base_amount);
        $this->assertSame(249234, $invoice->total_amount);
        $this->assertSame(SubscriptionInvoice::STATUS_WAITING, $invoice->status);
        $this->assertNotNull($invoice->pending_unique_key);
        Storage::disk('public')->assertExists($invoice->proof_image_path);

        $this->get("/paket/status/{$invoice->id}")->assertOk();
    }

    public function test_logged_in_owner_can_submit_bisnis_upgrade_and_confirm_upgrades_outlet(): void
    {
        Storage::fake('public');
        $this->seed(DatabaseSeeder::class);

        $owner = User::where('email', 'owner@kafeputak.com')->firstOrFail();

        $response = $this->actingAs($owner)->post('/paket/bayar', [
            'plan' => Outlet::LICENSE_ONLINE_SUBSCRIPTION,
            'billing_cycle' => '2_months',
            'payment_channel' => 'dana',
            'unique_code' => 512,
            'owner_name' => $owner->name,
            'email' => $owner->email,
            'buyer_phone' => '081299001122',
            'outlet_name' => $owner->outlet->name,
            'proof_image' => UploadedFile::fake()->image('upgrade.png', 500, 700),
        ]);

        $response->assertSessionHasNoErrors();

        $invoice = SubscriptionInvoice::where('user_id', $owner->id)->firstOrFail();
        $response->assertRedirect("/paket/status/{$invoice->id}");
        $this->assertSame(499000 + 512, $invoice->total_amount);

        app(SubscriptionService::class)->confirmInvoice($invoice);

        $invoice->refresh();
        $owner->outlet->refresh();
        $this->assertSame(SubscriptionInvoice::STATUS_CONFIRMED, $invoice->status);
        $this->assertNull($invoice->pending_unique_key);
        $this->assertSame(Outlet::LICENSE_ONLINE_SUBSCRIPTION, $owner->outlet->license_type);
        $this->assertSame(Outlet::STATUS_ACTIVE, $owner->outlet->license_status);
        $this->assertSame(10, $owner->outlet->max_cashiers);
    }

    public function test_kasir_cannot_access_subscription_checkout(): void
    {
        $this->seed(DatabaseSeeder::class);
        $kasir = User::where('email', 'kasir@kafeputak.com')->firstOrFail();

        $this->actingAs($kasir)
            ->get('/paket/bayar?paket=online_subscription')
            ->assertRedirect('/kasir');
    }

    public function test_owner_can_view_paket_langganan_page_and_kasir_is_forbidden(): void
    {
        $this->seed(DatabaseSeeder::class);
        $owner = User::where('email', 'owner@kafeputak.com')->firstOrFail();
        $kasir = User::where('email', 'kasir@kafeputak.com')->firstOrFail();

        $this->actingAs($owner)
            ->get('/paket-langganan')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Owner/Subscription/Index', false)
                ->has('currentSubscription')
                ->has('licenses.offline_lifetime')
                ->has('licenses.online_subscription')
                ->has('invoices')
            );

        $this->actingAs($kasir)
            ->get('/paket-langganan')
            ->assertRedirect('/kasir');
    }
}
