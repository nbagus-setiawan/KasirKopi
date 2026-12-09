<?php

namespace App\Http\Controllers;

use App\Models\Transaction;
use App\Services\TransactionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TransactionHistoryController extends Controller
{
    public function __construct(private readonly TransactionService $transactionService) {}

    public function index(Request $request): Response
    {
        $requestedPeriod = (string) $request->query('periode', 'today');
        $requestedStart = $request->query('dari');
        $requestedEnd = $request->query('sampai');
        $search = (string) $request->query('cari', '');

        $user = $request->user();
        $outlet = $user->outlet;

        $range = $this->transactionService->resolveHistoryDateRange(
            $outlet,
            $requestedPeriod,
            is_string($requestedStart) ? $requestedStart : null,
            is_string($requestedEnd) ? $requestedEnd : null,
        );

        $transactions = $this->transactionService->listHistory(
            $outlet,
            $user,
            $range['period'],
            $search,
            $range['start_date'],
            $range['end_date'],
        );

        $completedOnly = $transactions->where('status', Transaction::STATUS_COMPLETED);
        $formatted = $transactions
            ->map(fn (Transaction $tx) => $this->transactionService->formatReceipt($tx))
            ->values()
            ->all();

        return Inertia::render('Transactions/Index', [
            'period' => $range['period'],
            'dateFrom' => $range['start_date'],
            'dateTo' => $range['end_date'],
            'periodRangeLabel' => $range['range_label'],
            'search' => $search,
            'transactions' => $formatted,
            'periodSummary' => [
                'completed_count' => $completedOnly->count(),
                'void_count' => $transactions->where('status', Transaction::STATUS_VOID)->count(),
                'total_revenue' => (int) $completedOnly->sum('total_amount'),
            ],
        ]);
    }

    public function void(Request $request, Transaction $transaction): RedirectResponse
    {
        $validated = $request->validate([
            'password' => ['required', 'string'],
        ], [
            'password.required' => 'Masukkan password akun Owner untuk konfirmasi pembatalan.',
        ]);

        $this->transactionService->voidTransaction(
            $request->user()->outlet,
            $request->user(),
            $transaction,
            $validated['password'],
        );

        return back()->with('success', "Transaksi {$transaction->invoice_number} berhasil dibatalkan.");
    }
}
