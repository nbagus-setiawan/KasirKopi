<?php

namespace App\Http\Controllers;

use App\Models\Transaction;
use App\Services\TransactionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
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
        $requestedMethod = (string) $request->query('metode', 'all');
        $requestedStatus = (string) $request->query('status', 'all');
        $requestedPerPage = (int) $request->query('per_halaman', 5);

        $allowedMethods = [
            Transaction::PAYMENT_CASH,
            Transaction::PAYMENT_QRIS,
            Transaction::PAYMENT_TRANSFER,
            Transaction::PAYMENT_DEBT,
        ];
        $method = in_array($requestedMethod, $allowedMethods, true) ? $requestedMethod : 'all';

        $allowedStatuses = [
            Transaction::STATUS_COMPLETED,
            Transaction::STATUS_UNPAID,
            Transaction::STATUS_VOID,
        ];
        $status = in_array($requestedStatus, $allowedStatuses, true) ? $requestedStatus : 'all';

        $perPage = in_array($requestedPerPage, [5, 10, 25, 50], true) ? $requestedPerPage : 5;

        $user = $request->user();
        $outlet = $user->outlet;

        $range = $this->transactionService->resolveHistoryDateRange(
            $outlet,
            $requestedPeriod,
            is_string($requestedStart) ? $requestedStart : null,
            is_string($requestedEnd) ? $requestedEnd : null,
        );

        $periodSummary = $this->transactionService->summarizeHistory(
            $outlet,
            $user,
            $range['period'],
            $search,
            $range['start_date'],
            $range['end_date'],
        );

        $paginator = $this->transactionService->paginateHistory(
            $outlet,
            $user,
            $range['period'],
            $search,
            $range['start_date'],
            $range['end_date'],
            $method === 'all' ? null : $method,
            $status === 'all' ? null : $status,
            $perPage,
        );

        $formatted = collect($paginator->items())
            ->map(fn (Transaction $tx) => $this->transactionService->formatReceipt($tx))
            ->values()
            ->all();

        $paymentAccounts = $outlet->activePaymentAccounts()
            ->orderBy('provider_name')
            ->get(['id', 'provider_name', 'account_number', 'account_holder']);

        return Inertia::render('Transactions/Index', [
            'period' => $range['period'],
            'dateFrom' => $range['start_date'],
            'dateTo' => $range['end_date'],
            'periodRangeLabel' => $range['range_label'],
            'search' => $search,
            'method' => $method,
            'status' => $status,
            'transactions' => $formatted,
            'pagination' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem() ?? 0,
                'to' => $paginator->lastItem() ?? 0,
            ],
            'paymentAccounts' => $paymentAccounts,
            'periodSummary' => $periodSummary,
        ]);
    }

    public function settleDebt(Request $request, Transaction $transaction): RedirectResponse
    {
        $validated = $request->validate([
            'settlement_method' => [
                'required',
                Rule::in([Transaction::PAYMENT_CASH, Transaction::PAYMENT_QRIS, Transaction::PAYMENT_TRANSFER]),
            ],
            'payment_account_id' => ['nullable', 'uuid'],
        ], [
            'settlement_method.required' => 'Pilih metode pelunasan terlebih dahulu.',
        ]);

        $this->transactionService->settleDebtTransaction(
            $request->user()->outlet,
            $request->user(),
            $transaction,
            $validated['settlement_method'],
            $validated['payment_account_id'] ?? null,
        );

        return back()->with('success', "Kasbon {$transaction->invoice_number} berhasil ditandai lunas.");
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
