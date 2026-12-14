<?php

namespace App\Http\Controllers;

use App\Models\Transaction;
use App\Services\TransactionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class PosController extends Controller
{
    public function __construct(private readonly TransactionService $transactionService) {}

    public function index(Request $request): Response
    {
        $outlet = $request->user()->outlet;

        $categories = $outlet->categories()->get(['id', 'name']);
        $menus = $outlet->menus()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'category_id', 'name', 'price', 'track_stock', 'stock_qty', 'low_stock_threshold']);

        $paymentAccounts = $outlet->activePaymentAccounts()
            ->orderBy('provider_name')
            ->get(['id', 'provider_name', 'account_number', 'account_holder']);

        return Inertia::render('Pos/Index', [
            'categories' => $categories,
            'menus' => $menus,
            'paymentAccounts' => $paymentAccounts,
        ]);
    }

    public function checkout(Request $request): Response
    {
        $outlet = $request->user()->outlet;

        $paymentAccounts = $outlet->activePaymentAccounts()
            ->orderBy('provider_name')
            ->get(['id', 'provider_name', 'account_number', 'account_holder']);

        $members = $outlet->members()
            ->orderBy('name')
            ->get(['id', 'name', 'phone', 'points_balance']);

        return Inertia::render('Pos/Checkout', [
            'paymentAccounts' => $paymentAccounts,
            'members' => $members,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'order_type' => ['required', Rule::in([Transaction::ORDER_DINE_IN, Transaction::ORDER_TAKE_AWAY])],
            'payment_method' => [
                'required',
                Rule::in([
                    Transaction::PAYMENT_CASH,
                    Transaction::PAYMENT_QRIS,
                    Transaction::PAYMENT_TRANSFER,
                    Transaction::PAYMENT_DEBT,
                ]),
            ],
            'discount_type' => [
                'nullable',
                Rule::in([Transaction::DISCOUNT_NONE, Transaction::DISCOUNT_NOMINAL, Transaction::DISCOUNT_PERCENT]),
            ],
            'discount_value' => ['nullable', 'integer', 'min:0'],
            'member_id' => ['nullable', 'uuid'],
            'points_redeemed' => ['nullable', 'integer', 'min:0'],
            'voucher_code' => ['nullable', 'string', 'max:32'],
            'cash_received' => ['nullable', 'integer', 'min:0'],
            'payment_account_id' => ['nullable', 'uuid'],
            'customer_name' => ['nullable', 'string', 'max:120'],
            'customer_phone' => ['nullable', 'string', 'max:30'],
            'paid_amount' => ['nullable', 'integer', 'min:0'],
            'debt_due_date' => ['nullable', 'date_format:Y-m-d'],
            'debt_notes' => ['nullable', 'string', 'max:255'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.menu_id' => ['required', 'uuid'],
            'items.*.qty' => ['required', 'integer', 'min:1', 'max:999'],
            'items.*.notes' => ['nullable', 'string', 'max:255'],
        ], [
            'order_type.required' => 'Pilih tipe pesanan terlebih dahulu.',
            'payment_method.required' => 'Pilih metode pembayaran terlebih dahulu.',
            'items.required' => 'Tambahkan minimal satu menu ke keranjang.',
            'items.min' => 'Tambahkan minimal satu menu ke keranjang.',
            'debt_due_date.date_format' => 'Format tanggal jatuh tempo tidak valid.',
        ]);

        $transaction = $this->transactionService->createTransaction(
            $request->user()->outlet,
            $request->user(),
            $validated,
        );

        $flashMessage = $transaction->isUnpaid()
            ? 'Kasbon pelanggan berhasil dicatat.'
            : 'Pembayaran berhasil dicatat.';

        return redirect()
            ->route('receipt.show', $transaction->id)
            ->with('success', $flashMessage);
    }

    public function receipt(Request $request, Transaction $transaction): Response
    {
        $user = $request->user();

        if ($transaction->outlet_id !== $user->outlet_id) {
            throw new AccessDeniedHttpException('Anda tidak memiliki izin melihat struk ini.');
        }

        if ($user->isKasir() && $transaction->cashier_id !== $user->id) {
            throw new AccessDeniedHttpException('Anda hanya dapat melihat struk transaksi Anda sendiri.');
        }

        return Inertia::render('Pos/Receipt', [
            'receipt' => $this->transactionService->formatReceipt($transaction),
        ]);
    }
}
