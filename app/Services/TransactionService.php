<?php

namespace App\Services;

use App\Models\Menu;
use App\Models\Outlet;
use App\Models\OutletPaymentAccount;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\User;
use App\Support\OutletTime;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class TransactionService
{
    /**
     * Menyimpan transaksi baru beserta snapshot item dalam transaksi atomik.
     *
     * @param  array{
     *     order_type: string,
     *     payment_method: string,
     *     cash_received?: int|null,
     *     payment_account_id?: string|null,
     *     items: array<int, array{menu_id: string, qty: int, notes?: ?string}>
     * }  $data
     */
    public function createTransaction(Outlet $outlet, User $cashier, array $data): Transaction
    {
        $requestedItems = $data['items'] ?? [];
        if (count($requestedItems) === 0) {
            throw ValidationException::withMessages([
                'items' => 'Keranjang pesanan masih kosong.',
            ]);
        }

        $menuIds = collect($requestedItems)->pluck('menu_id')->unique()->values();
        $menusById = Menu::query()
            ->where('outlet_id', $outlet->id)
            ->where('is_active', true)
            ->whereIn('id', $menuIds)
            ->get()
            ->keyBy('id');

        $preparedItems = [];
        $totalAmount = 0;

        foreach ($requestedItems as $row) {
            /** @var Menu|null $menu */
            $menu = $menusById->get($row['menu_id']);
            if (! $menu) {
                throw ValidationException::withMessages([
                    'items' => 'Sebagian menu yang dipilih sudah tidak tersedia. Muat ulang halaman kasir.',
                ]);
            }

            $qty = max(1, (int) $row['qty']);
            $subtotal = $menu->price * $qty;
            $totalAmount += $subtotal;

            $note = isset($row['notes']) ? trim((string) $row['notes']) : null;

            $preparedItems[] = [
                'menu_id' => $menu->id,
                'menu_name_snapshot' => $menu->name,
                'price_snapshot' => $menu->price,
                'qty' => $qty,
                'subtotal' => $subtotal,
                'notes' => $note !== '' ? mb_substr($note, 0, 255) : null,
            ];
        }

        $paymentMethod = $data['payment_method'];
        $cashReceived = null;
        $changeAmount = null;
        $paymentAccountInfo = null;

        if ($paymentMethod === Transaction::PAYMENT_CASH) {
            $cashReceived = (int) ($data['cash_received'] ?? 0);
            if ($cashReceived < $totalAmount) {
                throw ValidationException::withMessages([
                    'cash_received' => 'Uang tunai yang diterima kurang dari total tagihan.',
                ]);
            }
            $changeAmount = $cashReceived - $totalAmount;
        } elseif ($paymentMethod === Transaction::PAYMENT_QRIS) {
            $paymentAccountInfo = 'QRIS Statis Outlet';
        } elseif ($paymentMethod === Transaction::PAYMENT_TRANSFER) {
            $accountId = $data['payment_account_id'] ?? null;
            $account = $accountId
                ? OutletPaymentAccount::query()
                    ->where('outlet_id', $outlet->id)
                    ->where('is_active', true)
                    ->find($accountId)
                : null;

            if (! $account) {
                throw ValidationException::withMessages([
                    'payment_account_id' => 'Pilih rekening bank atau e-wallet tujuan transfer terlebih dahulu.',
                ]);
            }

            $paymentAccountInfo = $account->formattedSummary();
        }

        return DB::transaction(function () use (
            $outlet,
            $cashier,
            $data,
            $totalAmount,
            $paymentMethod,
            $paymentAccountInfo,
            $cashReceived,
            $changeAmount,
            $preparedItems
        ): Transaction {
            $transactedAtUtc = now('UTC');
            $invoiceNumber = $this->generateInvoiceNumber($outlet, $transactedAtUtc);

            $transaction = Transaction::query()->create([
                'outlet_id' => $outlet->id,
                'cashier_id' => $cashier->id,
                'invoice_number' => $invoiceNumber,
                'transacted_at' => $transactedAtUtc,
                'order_type' => $data['order_type'],
                'discount_amount' => 0,
                'total_amount' => $totalAmount,
                'payment_method' => $paymentMethod,
                'payment_account_info' => $paymentAccountInfo,
                'cash_received' => $cashReceived,
                'change_amount' => $changeAmount,
                'status' => Transaction::STATUS_COMPLETED,
            ]);

            foreach ($preparedItems as $itemData) {
                TransactionItem::query()->create([
                    'transaction_id' => $transaction->id,
                    ...$itemData,
                ]);
            }

            return $transaction->load(['items', 'cashier:id,name', 'outlet']);
        });
    }

    /**
     * Mengambil daftar riwayat transaksi sesuai filter (today / yesterday / month) dan hak akses peran.
     *
     * @return Collection<int, Transaction>
     */
    public function listHistory(Outlet $outlet, User $viewer, string $period = 'today', ?string $search = null): Collection
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $nowLocal = Carbon::now($tz);

        [$startUtc, $endUtc] = match ($period) {
            'yesterday' => OutletTime::dayRangeUtc($nowLocal->copy()->subDay()->format('Y-m-d'), $tz),
            'month' => OutletTime::currentMonthRangeUtc($tz),
            default => OutletTime::dayRangeUtc($nowLocal->format('Y-m-d'), $tz),
        };

        $query = Transaction::query()
            ->where('outlet_id', $outlet->id)
            ->whereBetween('transacted_at', [$startUtc, $endUtc])
            ->with(['items', 'cashier:id,name', 'voider:id,name', 'outlet'])
            ->latest('transacted_at');

        if ($viewer->isKasir()) {
            $query->where('cashier_id', $viewer->id);
        }

        $trimmedSearch = trim((string) $search);
        if ($trimmedSearch !== '') {
            $query->where('invoice_number', 'like', "%{$trimmedSearch}%");
        }

        return $query->get();
    }

    /**
     * Membatalkan (void) transaksi oleh Owner dengan verifikasi password.
     */
    public function voidTransaction(Outlet $outlet, User $owner, Transaction $transaction, string $password): Transaction
    {
        if (! $owner->isOwner() || $transaction->outlet_id !== $outlet->id) {
            throw new AccessDeniedHttpException('Hanya pemilik outlet yang dapat membatalkan transaksi.');
        }

        if ($transaction->isVoid()) {
            throw ValidationException::withMessages([
                'void' => 'Transaksi ini sudah dibatalkan sebelumnya.',
            ]);
        }

        if (! Hash::check($password, $owner->password)) {
            throw ValidationException::withMessages([
                'password' => 'Password yang Anda masukkan tidak sesuai.',
            ]);
        }

        $transaction->forceFill([
            'status' => Transaction::STATUS_VOID,
            'voided_at' => now('UTC'),
            'voided_by' => $owner->id,
        ])->save();

        return $transaction->fresh(['items', 'cashier:id,name', 'voider:id,name', 'outlet']);
    }

    /**
     * Format data struk siap ditampilkan, dicetak 58 mm, atau dibagikan ke WhatsApp.
     *
     * @return array<string, mixed>
     */
    public function formatReceipt(Transaction $transaction): array
    {
        $transaction->loadMissing(['items', 'cashier:id,name', 'outlet', 'voider:id,name']);
        $outlet = $transaction->outlet;
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $localTime = OutletTime::toOutlet($transaction->transacted_at, $tz);

        return [
            'id' => $transaction->id,
            'invoice_number' => $transaction->invoice_number,
            'date_time_label' => $localTime->format('d/m/Y H:i').' '.$outlet->timezoneShort(),
            'time_short_label' => $localTime->format('H:i').' '.$outlet->timezoneShort(),
            'order_type' => $transaction->order_type,
            'payment_method' => $transaction->payment_method,
            'payment_account_info' => $transaction->payment_account_info,
            'total_amount' => $transaction->total_amount,
            'cash_received' => $transaction->cash_received,
            'change_amount' => $transaction->change_amount,
            'status' => $transaction->status,
            'cashier_name' => $transaction->cashier?->name ?? '-',
            'voided_by_name' => $transaction->voider?->name,
            'voided_at_label' => $transaction->voided_at
                ? OutletTime::toOutlet($transaction->voided_at, $tz)->format('d/m/Y H:i').' '.$outlet->timezoneShort()
                : null,
            'outlet' => [
                'name' => $outlet->name,
                'address' => $outlet->address,
                'receipt_footer' => $outlet->receipt_footer,
            ],
            'items' => $transaction->items->map(fn (TransactionItem $item) => [
                'id' => $item->id,
                'name' => $item->menu_name_snapshot,
                'price' => $item->price_snapshot,
                'qty' => $item->qty,
                'subtotal' => $item->subtotal,
                'notes' => $item->notes,
            ])->values()->all(),
        ];
    }

    protected function generateInvoiceNumber(Outlet $outlet, Carbon $utcNow): string
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $localDate = $utcNow->copy()->setTimezone($tz)->format('Y-m-d');
        [$startUtc, $endUtc] = OutletTime::dayRangeUtc($localDate, $tz);

        $dateCompact = str_replace('-', '', $localDate);
        $outletCode = strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $outlet->slug) ?: 'KK', 0, 3));

        $todayCount = Transaction::query()
            ->where('outlet_id', $outlet->id)
            ->whereBetween('transacted_at', [$startUtc, $endUtc])
            ->count();

        $sequence = $todayCount + 1;

        for ($attempt = 0; $attempt < 10; $attempt++) {
            $seqPadded = str_pad((string) ($sequence + $attempt), 3, '0', STR_PAD_LEFT);
            $candidate = "INV-{$outletCode}-{$dateCompact}-{$seqPadded}";

            if (! Transaction::query()->where('invoice_number', $candidate)->exists()) {
                return $candidate;
            }
        }

        return "INV-{$outletCode}-{$dateCompact}-".strtoupper(Str::random(4));
    }
}
