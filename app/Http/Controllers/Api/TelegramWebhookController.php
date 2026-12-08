<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\SubscriptionService;
use App\Services\TelegramSubscriptionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TelegramWebhookController extends Controller
{
    public function __construct(
        private readonly TelegramSubscriptionService $telegramService,
        private readonly SubscriptionService $subscriptionService,
    ) {}

    public function handle(Request $request): JsonResponse
    {
        $secretHeader = $request->header('X-Telegram-Bot-Api-Secret-Token');

        if (! $this->telegramService->verifyWebhookSecret($secretHeader)) {
            return response()->json(['ok' => false, 'message' => 'Akses ditolak.'], 403);
        }

        $result = $this->telegramService->handleUpdate($request->all(), $this->subscriptionService);

        return response()->json([
            'ok' => true,
            'result' => $result,
        ]);
    }
}
