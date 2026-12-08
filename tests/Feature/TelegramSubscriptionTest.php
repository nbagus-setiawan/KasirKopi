<?php

namespace Tests\Feature;

use App\Mail\SubscriptionActivatedMail;
use App\Mail\SubscriptionRejectedMail;
use App\Models\Outlet;
use App\Models\SubscriptionInvoice;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class TelegramSubscriptionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'kasirkopi.telegram.bot_token' => '123456:TEST_BOT_TOKEN',
            'kasirkopi.telegram.admin_chat_id' => '999000111',
            'kasirkopi.telegram.admin_ids' => ['999000111'],
            'kasirkopi.telegram.webhook_secret' => 'rahasia-webhook-kasirkopi',
        ]);
    }

    public function test_kirim_bukti_pembayaran_otomatis_mengirim_foto_dan_tombol_ke_telegram_admin(): void
    {
        Storage::fake('public');
        Http::fake([
            'https://api.telegram.org/bot123456:TEST_BOT_TOKEN/sendPhoto' => Http::response([
                'ok' => true,
                'result' => ['message_id' => 7788],
            ]),
        ]);

        $response = $this->post('/paket/bayar', [
            'plan' => 'starter',
            'billing_cycle' => 'monthly',
            'payment_channel' => 'dana',
            'unique_code' => 234,
            'owner_name' => 'Raka Santoso',
            'email' => 'raka-tg@example.com',
            'buyer_phone' => '081299988877',
            'outlet_name' => 'Kopi Raka',
            'proof_image' => UploadedFile::fake()->image('bukti.png', 500, 700),
        ]);

        $invoice = SubscriptionInvoice::where('email', 'raka-tg@example.com')->first();
        $this->assertNotNull($invoice);
        $response->assertRedirect(route('subscription.status', $invoice));
        $this->assertSame(7788, $invoice->telegram_message_id);

        Http::assertSent(function ($request) {
            return str_contains($request->url(), '/sendPhoto')
                && str_contains($request->body(), 'Konfirmasi')
                && str_contains($request->body(), 'Tolak')
                && str_contains($request->body(), 'Kopi Raka');
        });
    }

    public function test_webhook_menolak_permintaan_tanpa_secret_token_valid(): void
    {
        $response = $this->postJson('/api/telegram/webhook', [
            'update_id' => 1,
        ]);

        $response->assertStatus(403);

        $wrongSecret = $this->postJson('/api/telegram/webhook', [
            'update_id' => 2,
        ], [
            'X-Telegram-Bot-Api-Secret-Token' => 'token-salah',
        ]);

        $wrongSecret->assertStatus(403);
    }

    public function test_webhook_menolak_klik_tombol_dari_akun_telegram_bukan_admin(): void
    {
        Mail::fake();
        Http::fake([
            'https://api.telegram.org/*' => Http::response(['ok' => true]),
        ]);

        [$invoice] = $this->createWaitingInvoiceWithOwner('nonadmin@example.com');

        $response = $this->postJson('/api/telegram/webhook', [
            'update_id' => 10,
            'callback_query' => [
                'id' => 'cb-unauthorized',
                'from' => ['id' => 555666777, 'first_name' => 'Orang Asing'],
                'data' => 'approve:'.$invoice->id,
                'message' => [
                    'message_id' => 99,
                    'chat' => ['id' => 999000111],
                ],
            ],
        ], [
            'X-Telegram-Bot-Api-Secret-Token' => 'rahasia-webhook-kasirkopi',
        ]);

        $response->assertOk()->assertJsonPath('result.reason', 'unauthorized_admin');
        $this->assertSame(SubscriptionInvoice::STATUS_WAITING, $invoice->fresh()->status);
        Mail::assertNothingSent();
    }

    public function test_admin_telegram_konfirmasi_pembayaran_aktif_sekali_dan_anti_tekan_ganda(): void
    {
        Mail::fake();
        Http::fake([
            'https://api.telegram.org/*' => Http::response(['ok' => true]),
        ]);

        [$invoice, $outlet] = $this->createWaitingInvoiceWithOwner('aktif-tg@example.com');

        $payload = [
            'update_id' => 20,
            'callback_query' => [
                'id' => 'cb-approve-1',
                'from' => ['id' => 999000111, 'first_name' => 'Nanda', 'username' => 'adminkopi'],
                'data' => 'approve:'.$invoice->id,
                'message' => [
                    'message_id' => 105,
                    'chat' => ['id' => 999000111],
                    'photo' => [['file_id' => 'abc']],
                ],
            ],
        ];

        $first = $this->postJson('/api/telegram/webhook', $payload, [
            'X-Telegram-Bot-Api-Secret-Token' => 'rahasia-webhook-kasirkopi',
        ]);

        $first->assertOk()
            ->assertJsonPath('result.action', 'approve')
            ->assertJsonPath('result.already_processed', false);

        $invoice->refresh();
        $outlet->refresh();

        $this->assertSame(SubscriptionInvoice::STATUS_CONFIRMED, $invoice->status);
        $this->assertNull($invoice->pending_unique_key);
        $this->assertSame('999000111', $invoice->reviewed_by_telegram_id);
        $this->assertSame('Nanda (@adminkopi)', $invoice->reviewed_by_name);
        $this->assertSame('starter', $outlet->subscription_plan);
        $this->assertNotNull($outlet->subscription_expires_at);

        $firstExpiry = $outlet->subscription_expires_at->toIso8601String();

        // Tekan tombol Konfirmasi kedua kalinya — tidak boleh mengaktifkan atau mengirim email dua kali
        $second = $this->postJson('/api/telegram/webhook', $payload, [
            'X-Telegram-Bot-Api-Secret-Token' => 'rahasia-webhook-kasirkopi',
        ]);

        $second->assertOk()->assertJsonPath('result.already_processed', true);
        $this->assertSame($firstExpiry, $outlet->fresh()->subscription_expires_at->toIso8601String());

        Mail::assertSent(SubscriptionActivatedMail::class, 1);
    }

    public function test_admin_telegram_menolak_pembayaran_dengan_alasan_dan_mengirim_email(): void
    {
        Mail::fake();
        Http::fake([
            'https://api.telegram.org/*' => Http::response(['ok' => true]),
        ]);

        [$invoice, $outlet] = $this->createWaitingInvoiceWithOwner('tolak-tg@example.com');

        // Langkah 1: klik Tolak -> munculkan menu alasan
        $menuResp = $this->postJson('/api/telegram/webhook', [
            'update_id' => 30,
            'callback_query' => [
                'id' => 'cb-reject-menu',
                'from' => ['id' => 999000111, 'first_name' => 'Admin'],
                'data' => 'reject_menu:'.$invoice->id,
                'message' => [
                    'message_id' => 201,
                    'chat' => ['id' => 999000111],
                    'photo' => [['file_id' => 'xyz']],
                ],
            ],
        ], [
            'X-Telegram-Bot-Api-Secret-Token' => 'rahasia-webhook-kasirkopi',
        ]);

        $menuResp->assertOk()->assertJsonPath('result.action', 'reject_menu');

        // Langkah 2: pilih alasan 1 (Nominal transfer tidak sesuai tagihan)
        $rejectResp = $this->postJson('/api/telegram/webhook', [
            'update_id' => 31,
            'callback_query' => [
                'id' => 'cb-reject-confirm',
                'from' => ['id' => 999000111, 'first_name' => 'Admin'],
                'data' => 'reject:1:'.$invoice->id,
                'message' => [
                    'message_id' => 201,
                    'chat' => ['id' => 999000111],
                    'photo' => [['file_id' => 'xyz']],
                ],
            ],
        ], [
            'X-Telegram-Bot-Api-Secret-Token' => 'rahasia-webhook-kasirkopi',
        ]);

        $rejectResp->assertOk()
            ->assertJsonPath('result.action', 'reject')
            ->assertJsonPath('result.already_processed', false);

        $invoice->refresh();
        $this->assertSame(SubscriptionInvoice::STATUS_REJECTED, $invoice->status);
        $this->assertNull($invoice->pending_unique_key);
        $this->assertSame('Nominal transfer tidak sesuai tagihan', $invoice->rejection_reason);
        $this->assertNotNull($invoice->rejected_at);
        $this->assertSame('pemula', $outlet->fresh()->subscription_plan);

        Mail::assertSent(SubscriptionRejectedMail::class, 1);
    }

    public function test_pembeli_baru_setelah_dikonfirmasi_mendapat_tautan_aktivasi_otomatis_dan_bisa_set_password_lalu_login(): void
    {
        Storage::fake('public');
        Mail::fake();
        Http::fake([
            'https://api.telegram.org/*' => Http::response([
                'ok' => true,
                'result' => ['message_id' => 5001],
            ]),
        ]);

        // 1. Pembeli baru (tanpa akun) mengirim bukti pembayaran
        $this->post('/paket/bayar', [
            'plan' => 'starter',
            'billing_cycle' => 'monthly',
            'payment_channel' => 'dana',
            'unique_code' => 412,
            'owner_name' => 'Dimas Pratama',
            'email' => 'dimas-baru@example.com',
            'buyer_phone' => '081233344455',
            'outlet_name' => 'Kopi Dimas',
            'proof_image' => UploadedFile::fake()->image('bukti.png', 500, 700),
        ])->assertRedirect();

        $invoice = SubscriptionInvoice::where('email', 'dimas-baru@example.com')->firstOrFail();
        $this->assertNull($invoice->user_id);

        // 2. Polling otomatis sebelum konfirmasi mengembalikan waiting_confirmation
        $this->getJson(route('subscription.status.check', $invoice))
            ->assertOk()
            ->assertJsonPath('status', SubscriptionInvoice::STATUS_WAITING)
            ->assertJsonPath('needs_account_setup', false);

        // 3. Admin menekan Konfirmasi via Telegram
        $this->postJson('/api/telegram/webhook', [
            'update_id' => 99,
            'callback_query' => [
                'id' => 'cb-new-buyer-approve',
                'from' => ['id' => 999000111, 'first_name' => 'Admin'],
                'data' => 'approve:'.$invoice->id,
                'message' => [
                    'message_id' => 5001,
                    'chat' => ['id' => 999000111],
                    'photo' => [['file_id' => 'file1']],
                ],
            ],
        ], [
            'X-Telegram-Bot-Api-Secret-Token' => 'rahasia-webhook-kasirkopi',
        ])->assertOk();

        // Email aktivasi dikirim beserta tautan aktivasi akun
        Mail::assertSent(SubscriptionActivatedMail::class, function (SubscriptionActivatedMail $mail) {
            return $mail->hasTo('dimas-baru@example.com') && ! empty($mail->activationUrl);
        });

        // 4. Polling otomatis langsung menerima status confirmed + activation_url
        $checkRes = $this->getJson(route('subscription.status.check', $invoice))
            ->assertOk()
            ->assertJsonPath('status', SubscriptionInvoice::STATUS_CONFIRMED)
            ->assertJsonPath('needs_account_setup', true);

        $activationUrl = $checkRes->json('activation_url');
        $this->assertNotEmpty($activationUrl);

        // 5. Pembeli membuka tautan aktivasi dan mengatur password + PIN
        $this->get($activationUrl)->assertOk();

        $this->post($activationUrl, [
            'outlet_address' => 'Jl. Kopi No. 9, Bandung',
            'timezone' => 'Asia/Jakarta',
            'password' => 'RahasiaKopi123',
            'password_confirmation' => 'RahasiaKopi123',
            'pin' => '654321',
            'pin_confirmation' => '654321',
        ])->assertRedirect(route('dashboard'));

        $this->assertAuthenticated();

        $createdUser = User::where('email', 'dimas-baru@example.com')->with('outlet')->first();
        $this->assertNotNull($createdUser);
        $this->assertSame(User::ROLE_OWNER, $createdUser->role);
        $this->assertSame('starter', $createdUser->outlet->subscription_plan);
        $this->assertNotNull($createdUser->outlet->subscription_expires_at);
        $this->assertSame($createdUser->id, $invoice->fresh()->user_id);
    }

    /**
     * @return array{0: SubscriptionInvoice, 1: Outlet}
     */
    private function createWaitingInvoiceWithOwner(string $email): array
    {
        $outlet = Outlet::create([
            'name' => 'Kopi Uji Telegram',
            'slug' => 'kopi-uji-tg-'.substr(md5($email), 0, 6),
            'timezone' => 'Asia/Jakarta',
            'subscription_plan' => 'pemula',
        ]);

        $owner = User::create([
            'outlet_id' => $outlet->id,
            'name' => 'Pemilik Uji',
            'email' => $email,
            'password' => Hash::make('Rahasia123!'),
            'pin' => Hash::make('123456'),
            'role' => User::ROLE_OWNER,
            'is_active' => true,
        ]);

        $invoice = SubscriptionInvoice::create([
            'invoice_number' => 'SUB-TEST-'.strtoupper(substr(md5($email.microtime()), 0, 6)),
            'outlet_id' => $outlet->id,
            'user_id' => $owner->id,
            'owner_name' => $owner->name,
            'email' => $owner->email,
            'buyer_phone' => '081234567890',
            'outlet_name' => $outlet->name,
            'plan' => 'starter',
            'billing_cycle' => 'semiannual',
            'payment_channel' => 'dana',
            'normal_amount' => 900000,
            'base_amount' => 810000,
            'unique_code' => 306,
            'total_amount' => 810306,
            'pending_unique_key' => 'dana:810306',
            'status' => SubscriptionInvoice::STATUS_WAITING,
            'expires_at' => now()->addHours(24),
        ]);

        return [$invoice, $outlet];
    }
}
