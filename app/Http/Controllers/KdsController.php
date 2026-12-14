<?php

namespace App\Http\Controllers;

use App\Models\Transaction;
use App\Services\KdsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class KdsController extends Controller
{
    public function __construct(
        private readonly KdsService $kdsService,
    ) {}

    public function index(Request $request): Response
    {
        $outlet = $request->user()->outlet;
        $categoryId = (string) $request->query('category_id', 'all');

        $board = $this->kdsService->getBoardData($outlet, $categoryId);
        $categories = $outlet->categories()->orderBy('sort_order')->orderBy('name')->get(['id', 'name']);

        return Inertia::render('Kds/Index', [
            'initialBoard' => $board,
            'categories' => $categories,
            'selectedCategoryId' => $categoryId,
        ]);
    }

    public function queue(Request $request): JsonResponse
    {
        $outlet = $request->user()->outlet;
        $categoryId = (string) $request->query('category_id', 'all');

        return response()->json($this->kdsService->getBoardData($outlet, $categoryId));
    }

    public function updateStatus(Request $request, Transaction $transaction): JsonResponse|RedirectResponse
    {
        $validated = $request->validate([
            'kitchen_status' => [
                'required',
                Rule::in([
                    Transaction::KITCHEN_QUEUED,
                    Transaction::KITCHEN_PREPARING,
                    Transaction::KITCHEN_READY,
                    Transaction::KITCHEN_SERVED,
                ]),
            ],
        ]);

        $outlet = $request->user()->outlet;
        $updated = $this->kdsService->updateStatus($outlet, $transaction, $validated['kitchen_status']);

        if ($request->wantsJson()) {
            $categoryId = (string) $request->input('category_id', 'all');

            return response()->json([
                'ok' => true,
                'kitchen_status' => $updated->kitchen_status,
                'board' => $this->kdsService->getBoardData($outlet, $categoryId),
            ]);
        }

        return back()->with('success', "Status pesanan {$updated->invoice_number} diperbarui.");
    }
}
