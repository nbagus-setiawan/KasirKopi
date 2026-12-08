<?php

namespace App\Services;

use App\Models\SubscriptionInvoice;
use App\Support\Money;
use App\Support\OutletTime;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Throwable;

class TelegramSubscriptionService
{
    public const REJECTION_REASONS = [
        '1' => 'Nominal transfer tidak sesuai tagihan',
        '2' => 'Dana belum masuk pada mutasi rekening',
        '3' => 'Foto bukti transfer tidak jelas atau terpotong',
        '4' => 'Rekening tujuan transfer tidak sesuai',
    ];

    public function isConfigured(): bool
    {
        return $this->botToken() !== '' && $this->adminChatId() !== '';
    }

    public function botToken(): string
    {
        return trim((string) config('kasirkopi.telegram.bot_token', ''));
    }

    public function adminChatId(): string
    {
        return trim((string) config('kasirkopi.telegram.admin_chat_id', ''));
    }

    /**
     * @return array<int, string>
     */
    public function adminIds(): array
    {
        return array_values(array_filter(array_map(
            static fn ($id): string => trim((string) $id),
            (array) config('kasirkopi.telegram.admin_ids', []),
        )));
    }

    public function webhookSecret(): string
    {
        return trim((string) config('kasirkopi.telegram.webhook_secret', ''));
    }

    public function verifyWebhookSecret(?string $providedSecret): bool
    {
        $expected = $this->webhookSecret();
        if ($expected === '' || $providedSecret === null || $providedSecret === '') {
            return false;
        }

        return hash_equals($expected, $providedSecret);
    }

    public function isAuthorizedAdmin(int|string|null $telegramUserId): bool
    {
        if ($telegramUserId === null || $telegramUserId === '') {
            return false;
        }

        return in_array((string) $telegramUserId, $this->adminIds(), true);
    }

    /**
     * Kirim notifikasi tagihan + foto bukti transfer ke Telegram Admin dengan tombol Konfirmasi dan Tolak.
     */
    public function notifyNewInvoice(SubscriptionInvoice $invoice): ?int
    {
        if (! $this->isConfigured()) {
            Log::info('[KasirKopi Telegram] Bot belum dikonfigurasi di .env — notifikasi dilewati.', [
                'invoice_number' => $invoice->invoice_number,
            ]);

            return null;
        }

        $caption = $this->buildInvoiceCaption($invoice);
        $replyMarkup = json_encode($this->mainActionKeyboard($invoice->id), JSON_UNESCAPED_UNICODE);

        try {
            $hasPhoto = $invoice->proof_image_path && Storage::disk('public')->exists($invoice->proof_image_path);

            if ($hasPhoto) {
                $photoContents = Storage::disk('public')->get($invoice->proof_image_path);
                $filename = basename($invoice->proof_image_path);

                $response = Http::timeout(15)
                    ->attach('photo', $photoContents, $filename)
                    ->post($this->apiUrl('sendPhoto'), [
                        'chat_id' => $this->adminChatId(),
                        'caption' => $caption,
                        'parse_mode' => 'HTML',
                        'reply_markup' => $replyMarkup,
                    ]);
            } else {
                $response = Http::timeout(15)->post($this->apiUrl('sendMessage'), [
                    'chat_id' => $this->adminChatId(),
                    'text' => $caption,
                    'parse_mode' => 'HTML',
                    'reply_markup' => $replyMarkup,
                ]);
            }

            if (! $response->successful() || ! $response->json('ok')) {
                Log::warning('[KasirKopi Telegram] Gagal mengirim notifikasi tagihan ke Telegram.', [
                    'invoice_number' => $invoice->invoice_number,
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);

                return null;
            }

            $messageId = $response->json('result.message_id');
            if ($messageId) {
                $invoice->update(['telegram_message_id' => (int) $messageId]);
            }

            return $messageId ? (int) $messageId : null;
        } catch (Throwable $e) {
            Log::warning('[KasirKopi Telegram] Kendala koneksi saat mengirim notifikasi.', [
                'invoice_number' => $invoice->invoice_number,
                'error' => $e->getMessage(),
            ]);

            return null;
        }
    }

    /**
     * Memproses update dari Webhook Telegram maupun perintah polling lokal.
     *
     * @param  array<string, mixed>  $update
     * @return array<string, mixed>
     */
    public function handleUpdate(array $update, SubscriptionService $subscriptionService): array
    {
        if (isset($update['callback_query']) && is_array($update['callback_query'])) {
            return $this->handleCallbackQuery($update['callback_query'], $subscriptionService);
        }

        if (isset($update['message']) && is_array($update['message'])) {
            return $this->handleMessage($update['message']);
        }

        return ['handled' => false, 'reason' => 'ignored_update'];
    }

    /**
     * @param  array<string, mixed>  $message
     * @return array<string, mixed>
     */
    private function handleMessage(array $message): array
    {
        $text = trim((string) ($message['text'] ?? ''));
        $chatId = (string) ($message['chat']['id'] ?? '');
        $fromId = (string) ($message['from']['id'] ?? '');

        if ($chatId !== '' && preg_match('/^\/(start|id)(@\w+)?$/i', $text)) {
            $reply = "<b>Info Akun Telegram Anda</b>\n\n"
                ."User ID: <code>".e($fromId)."</code>\n"
                ."Chat ID: <code>".e($chatId)."</code>\n\n"
                .'Masukkan nilai tersebut ke <code>TELEGRAM_ADMIN_CHAT_ID</code> dan <code>TELEGRAM_ADMIN_IDS</code> pada konfigurasi KasirKopi.';

            $this->postTelegram('sendMessage', [
                'chat_id' => $chatId,
                'text' => $reply,
                'parse_mode' => 'HTML',
            ]);

            return ['handled' => true, 'action' => 'id_info'];
        }

        return ['handled' => false, 'reason' => 'non_command_message'];
    }

    /**
     * @param  array<string, mixed>  $callback
     * @return array<string, mixed>
     */
    private function handleCallbackQuery(array $callback, SubscriptionService $subscriptionService): array
    {
        $callbackId = (string) ($callback['id'] ?? '');
        $data = trim((string) ($callback['data'] ?? ''));
        $from = is_array($callback['from'] ?? null) ? $callback['from'] : [];
        $fromId = (string) ($from['id'] ?? '');
        $reviewerName = $this->formatReviewerName($from);
        $message = is_array($callback['message'] ?? null) ? $callback['message'] : [];
        $chatId = (string) ($message['chat']['id'] ?? $this->adminChatId());
        $messageId = isset($message['message_id']) ? (int) $message['message_id'] : null;
        $hasPhoto = isset($message['photo']) && is_array($message['photo']) && $message['photo'] !== [];

        if (! $this->isAuthorizedAdmin($fromId)) {
            $this->answerCallbackQuery(
                $callbackId,
                'Akses ditolak. Akun Telegram Anda tidak terdaftar sebagai admin KasirKopi.',
                true,
            );

            return ['handled' => false, 'reason' => 'unauthorized_admin'];
        }

        $parts = explode(':', $data);
        $action = $parts[0] ?? '';

        if ($action === 'approve' && isset($parts[1])) {
            $invoice = SubscriptionInvoice::find($parts[1]);
            if (! $invoice) {
                $this->answerCallbackQuery($callbackId, 'Tagihan tidak ditemukan.', true);

                return ['handled' => false, 'reason' => 'invoice_not_found'];
            }

            $alreadyProcessed = false;
            $invoice = $subscriptionService->confirmInvoice($invoice, $fromId, $reviewerName, $alreadyProcessed);

            if ($alreadyProcessed) {
                $this->answerCallbackQuery($callbackId, 'Tagihan ini sudah diproses sebelumnya.', true);
            } else {
                $this->answerCallbackQuery($callbackId, 'Pembayaran dikonfirmasi. Paket aktif dan email aktivasi dikirim.', false);
            }

            if ($messageId) {
                $this->updateInvoiceMessage($chatId, $messageId, $hasPhoto, $this->buildInvoiceCaption($invoice), ['inline_keyboard' => []]);
            }

            return [
                'handled' => true,
                'action' => 'approve',
                'invoice_id' => $invoice->id,
                'already_processed' => $alreadyProcessed,
            ];
        }

        if ($action === 'reject_menu' && isset($parts[1])) {
            $invoice = SubscriptionInvoice::find($parts[1]);
            if (! $invoice) {
                $this->answerCallbackQuery($callbackId, 'Tagihan tidak ditemukan.', true);

                return ['handled' => false, 'reason' => 'invoice_not_found'];
            }

            if ($invoice->status !== SubscriptionInvoice::STATUS_WAITING) {
                $this->answerCallbackQuery($callbackId, 'Tagihan ini sudah diproses sebelumnya.', true);
                if ($messageId) {
                    $this->updateInvoiceMessage($chatId, $messageId, $hasPhoto, $this->buildInvoiceCaption($invoice), ['inline_keyboard' => []]);
                }

                return ['handled' => true, 'action' => 'already_processed'];
            }

            $this->answerCallbackQuery($callbackId, 'Pilih alasan penolakan pembayaran.', false);
            if ($messageId) {
                $this->postTelegram('editMessageReplyMarkup', [
                    'chat_id' => $chatId,
                    'message_id' => $messageId,
                    'reply_markup' => json_encode($this->rejectionReasonKeyboard($invoice->id), JSON_UNESCAPED_UNICODE),
                ]);
            }

            return ['handled' => true, 'action' => 'reject_menu', 'invoice_id' => $invoice->id];
        }

        if ($action === 'reject_cancel' && isset($parts[1])) {
            $invoice = SubscriptionInvoice::find($parts[1]);
            $this->answerCallbackQuery($callbackId, 'Penolakan dibatalkan.', false);

            if ($invoice && $messageId) {
                $markup = $invoice->status === SubscriptionInvoice::STATUS_WAITING
                    ? $this->mainActionKeyboard($invoice->id)
                    : ['inline_keyboard' => []];

                $this->postTelegram('editMessageReplyMarkup', [
                    'chat_id' => $chatId,
                    'message_id' => $messageId,
                    'reply_markup' => json_encode($markup, JSON_UNESCAPED_UNICODE),
                ]);
            }

            return ['handled' => true, 'action' => 'reject_cancel'];
        }

        if ($action === 'reject' && isset($parts[1], $parts[2])) {
            $reasonCode = $parts[1];
            $invoice = SubscriptionInvoice::find($parts[2]);

            if (! $invoice) {
                $this->answerCallbackQuery($callbackId, 'Tagihan tidak ditemukan.', true);

                return ['handled' => false, 'reason' => 'invoice_not_found'];
            }

            $reason = self::REJECTION_REASONS[$reasonCode] ?? 'Bukti pembayaran belum sesuai mutasi rekening';
            $alreadyProcessed = false;
            $invoice = $subscriptionService->rejectInvoice($invoice, $reason, $fromId, $reviewerName, $alreadyProcessed);

            if ($alreadyProcessed) {
                $this->answerCallbackQuery($callbackId, 'Tagihan ini sudah diproses sebelumnya.', true);
            } else {
                $this->answerCallbackQuery($callbackId, 'Pembayaran ditolak dan email pemberitahuan dikirim ke pembeli.', false);
            }

            if ($messageId) {
                $this->updateInvoiceMessage($chatId, $messageId, $hasPhoto, $this->buildInvoiceCaption($invoice), ['inline_keyboard' => []]);
            }

            return [
                'handled' => true,
                'action' => 'reject',
                'invoice_id' => $invoice->id,
                'reason' => $reason,
                'already_processed' => $alreadyProcessed,
            ];
        }

        $this->answerCallbackQuery($callbackId, 'Perintah tidak dikenali.', false);

        return ['handled' => false, 'reason' => 'unknown_callback'];
    }

    /**
     * Daftarkan webhook produksi ke Bot Telegram beserta secret token keamanan.
     *
     * @return array<string, mixed>
     */
    public function setWebhook(string $webhookUrl): array
    {
        $payload = [
            'url' => $webhookUrl,
            'allowed_updates' => ['message', 'callback_query'],
        ];

        $secret = $this->webhookSecret();
        if ($secret !== '') {
            $payload['secret_token'] = $secret;
        }

        return $this->postTelegram('setWebhook', $payload);
    }

    /**
     * Hapus webhook (dipakai sebelum menjalankan polling lokal).
     *
     * @return array<string, mixed>
     */
    public function deleteWebhook(): array
    {
        return $this->postTelegram('deleteWebhook', ['drop_pending_updates' => false]);
    }

    /**
     * Ambil update baru secara long-polling (untuk pengujian lokal tanpa ngrok/domain).
     *
     * @return array<int, array<string, mixed>>
     */
    public function getUpdates(int $offset = 0, int $timeout = 20): array
    {
        if ($this->botToken() === '') {
            return [];
        }

        try {
            $response = Http::timeout($timeout + 10)->get($this->apiUrl('getUpdates'), [
                'offset' => $offset,
                'timeout' => $timeout,
                'allowed_updates' => json_encode(['message', 'callback_query']),
            ]);

            if (! $response->successful() || ! $response->json('ok')) {
                return [];
            }

            $result = $response->json('result');

            return is_array($result) ? $result : [];
        } catch (Throwable) {
            return [];
        }
    }

    public function buildInvoiceCaption(SubscriptionInvoice $invoice): string
    {
        $channels = config('kasirkopi.payment_channels', []);
        $channelLabel = $channels[$invoice->payment_channel]['label'] ?? strtoupper($invoice->payment_channel);
        $packages = config('kasirkopi.packages', []);
        $planName = $packages[$invoice->plan]['name'] ?? ucfirst($invoice->plan);
        $cycleLabel = $packages[$invoice->plan]['cycles'][$invoice->billing_cycle]['label'] ?? $invoice->billing_cycle;
        $tz = $invoice->outlet?->timezone ?? config('kasirkopi.default_timezone', 'Asia/Jakarta');
        $shortTz = OutletTime::shortLabel($tz);
        $createdLabel = OutletTime::toOutlet($invoice->created_at, $tz)->format('d/m/Y H:i').' '.$shortTz;

        $lines = [
            '<b>TAGIHAN PAKET KASIRKOPI</b>',
            '',
            'No. Tagihan: <code>'.e($invoice->invoice_number).'</code>',
            'Kedai / Outlet: <b>'.e($invoice->outlet_name).'</b>',
            'Pembeli: '.e($invoice->owner_name),
            'Email: '.e($invoice->email),
        ];

        if ($invoice->buyer_phone) {
            $lines[] = 'WhatsApp: '.e($invoice->buyer_phone);
        }

        $lines[] = '';
        $lines[] = 'Paket: <b>'.e($planName).' ('.e($cycleLabel).')</b>';
        $lines[] = 'Tujuan Transfer: '.e($channelLabel);
        $lines[] = 'Nominal Persis: <b>'.e(Money::format($invoice->total_amount)).'</b>';
        $lines[] = 'Waktu Kirim: '.e($createdLabel);
        $lines[] = '';

        if ($invoice->status === SubscriptionInvoice::STATUS_CONFIRMED) {
            $confirmedTime = $invoice->confirmed_at
                ? OutletTime::toOutlet($invoice->confirmed_at, $tz)->format('d/m/Y H:i').' '.$shortTz
                : '-';
            $lines[] = 'Status: <b>DIKONFIRMASI</b>';
            $lines[] = 'Diproses oleh: '.e($invoice->reviewed_by_name ?: 'Admin').' ('.$confirmedTime.')';
            $lines[] = 'Paket aktif dan email aktivasi telah dikirim ke pembeli.';
        } elseif ($invoice->status === SubscriptionInvoice::STATUS_REJECTED) {
            $rejectedTime = $invoice->rejected_at
                ? OutletTime::toOutlet($invoice->rejected_at, $tz)->format('d/m/Y H:i').' '.$shortTz
                : '-';
            $lines[] = 'Status: <b>DITOLAK</b>';
            $lines[] = 'Alasan: '.e($invoice->rejection_reason ?: '-');
            $lines[] = 'Diproses oleh: '.e($invoice->reviewed_by_name ?: 'Admin').' ('.$rejectedTime.')';
        } else {
            $lines[] = 'Status: <b>MENUNGGU KONFIRMASI</b>';
            $lines[] = 'Cocokkan mutasi rekening lalu tekan tombol di bawah.';
        }

        return implode("\n", $lines);
    }

    /**
     * @return array<string, mixed>
     */
    private function mainActionKeyboard(string $invoiceId): array
    {
        return [
            'inline_keyboard' => [
                [
                    ['text' => 'Konfirmasi', 'callback_data' => 'approve:'.$invoiceId],
                    ['text' => 'Tolak', 'callback_data' => 'reject_menu:'.$invoiceId],
                ],
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function rejectionReasonKeyboard(string $invoiceId): array
    {
        $rows = [];
        foreach (self::REJECTION_REASONS as $code => $label) {
            $rows[] = [
                ['text' => $label, 'callback_data' => 'reject:'.$code.':'.$invoiceId],
            ];
        }
        $rows[] = [
            ['text' => 'Batal', 'callback_data' => 'reject_cancel:'.$invoiceId],
        ];

        return ['inline_keyboard' => $rows];
    }

    /**
     * @param  array<string, mixed>  $replyMarkup
     */
    private function updateInvoiceMessage(string $chatId, int $messageId, bool $hasPhoto, string $caption, array $replyMarkup): void
    {
        $method = $hasPhoto ? 'editMessageCaption' : 'editMessageText';
        $payload = [
            'chat_id' => $chatId,
            'message_id' => $messageId,
            'parse_mode' => 'HTML',
            'reply_markup' => json_encode($replyMarkup, JSON_UNESCAPED_UNICODE),
        ];

        if ($hasPhoto) {
            $payload['caption'] = $caption;
        } else {
            $payload['text'] = $caption;
        }

        $this->postTelegram($method, $payload);
    }

    private function answerCallbackQuery(string $callbackId, string $text, bool $showAlert): void
    {
        if ($callbackId === '') {
            return;
        }

        $this->postTelegram('answerCallbackQuery', [
            'callback_query_id' => $callbackId,
            'text' => $text,
            'show_alert' => $showAlert,
        ]);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function postTelegram(string $method, array $payload): array
    {
        if ($this->botToken() === '') {
            return ['ok' => false, 'description' => 'Bot token belum dikonfigurasi.'];
        }

        try {
            $response = Http::timeout(15)->post($this->apiUrl($method), $payload);

            return $response->json() ?? ['ok' => $response->successful()];
        } catch (Throwable $e) {
            Log::warning('[KasirKopi Telegram] Gagal memanggil '.$method, ['error' => $e->getMessage()]);

            return ['ok' => false, 'description' => $e->getMessage()];
        }
    }

    private function apiUrl(string $method): string
    {
        return 'https://api.telegram.org/bot'.$this->botToken().'/'.$method;
    }

    /**
     * @param  array<string, mixed>  $from
     */
    private function formatReviewerName(array $from): string
    {
        $name = trim(((string) ($from['first_name'] ?? '')).' '.((string) ($from['last_name'] ?? '')));
        $username = trim((string) ($from['username'] ?? ''));

        if ($name !== '' && $username !== '') {
            return $name.' (@'.$username.')';
        }

        return $name !== '' ? $name : ($username !== '' ? '@'.$username : 'Admin Telegram');
    }
}
