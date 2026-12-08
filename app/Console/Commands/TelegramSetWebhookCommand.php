<?php

namespace App\Console\Commands;

use App\Services\TelegramSubscriptionService;
use Illuminate\Console\Command;

class TelegramSetWebhookCommand extends Command
{
    protected $signature = 'kasirkopi:telegram-set-webhook {url? : URL HTTPS penuh menuju /api/telegram/webhook}';

    protected $description = 'Daftarkan URL webhook produksi dan secret token ke Bot Telegram Admin KasirKopi';

    public function handle(TelegramSubscriptionService $telegramService): int
    {
        if ($telegramService->botToken() === '') {
            $this->error('TELEGRAM_BOT_TOKEN belum diisi pada file .env.');

            return self::FAILURE;
        }

        if ($telegramService->webhookSecret() === '') {
            $this->error('TELEGRAM_WEBHOOK_SECRET belum diisi pada file .env. Isi token rahasia acak terlebih dahulu.');

            return self::FAILURE;
        }

        $url = trim((string) ($this->argument('url') ?: rtrim((string) config('app.url'), '/').'/api/telegram/webhook'));

        if (! str_starts_with($url, 'https://')) {
            $this->error('Telegram mewajibkan URL webhook berawalan https://. Untuk uji coba lokal gunakan: php artisan kasirkopi:telegram-poll');

            return self::FAILURE;
        }

        $response = $telegramService->setWebhook($url);

        if (! ($response['ok'] ?? false)) {
            $this->error('Gagal mendaftarkan webhook: '.($response['description'] ?? 'Respon tidak valid'));

            return self::FAILURE;
        }

        $this->info('Webhook Telegram berhasil didaftarkan ke: '.$url);

        return self::SUCCESS;
    }
}
