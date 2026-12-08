<?php

namespace App\Console\Commands;

use App\Services\SubscriptionService;
use App\Services\TelegramSubscriptionService;
use Illuminate\Console\Command;

class TelegramPollCommand extends Command
{
    protected $signature = 'kasirkopi:telegram-poll {--once : Ambil antrean tombol saat ini lalu berhenti}';

    protected $description = 'Dengarkan klik tombol Konfirmasi/Tolak dari Bot Telegram Admin di lingkungan lokal (tanpa ngrok)';

    public function handle(
        TelegramSubscriptionService $telegramService,
        SubscriptionService $subscriptionService,
    ): int {
        if ($telegramService->botToken() === '') {
            $this->error('TELEGRAM_BOT_TOKEN belum diisi pada file .env.');

            return self::FAILURE;
        }

        $telegramService->deleteWebhook();
        $this->info('Bot Telegram KasirKopi aktif dalam mode polling lokal. Tekan Ctrl+C untuk berhenti.');
        $this->line('Kirim /id ke bot Anda di Telegram untuk melihat User ID & Chat ID.');

        $offset = 0;

        do {
            $updates = $telegramService->getUpdates($offset, $this->option('once') ? 1 : 20);

            foreach ($updates as $update) {
                $updateId = (int) ($update['update_id'] ?? 0);
                if ($updateId >= $offset) {
                    $offset = $updateId + 1;
                }

                $result = $telegramService->handleUpdate($update, $subscriptionService);
                $action = $result['action'] ?? $result['reason'] ?? 'diproses';
                $this->line('['.now()->format('H:i:s').'] Update #'.$updateId.' -> '.$action);
            }
        } while (! $this->option('once'));

        return self::SUCCESS;
    }
}
