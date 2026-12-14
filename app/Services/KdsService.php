<?php

namespace App\Services;

use App\Models\Outlet;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Support\OutletTime;
use Carbon\Carbon;
use Illuminate\Validation\ValidationException;

class KdsService
{
    public function getBoardData(Outlet $outlet, ?string $categoryId = null): array
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $todayLocal = Carbon::now($tz)->toDateString();
        [$startUtc, $endUtc] = OutletTime::dayRangeUtc($todayLocal, $tz);

        $transactions = Transaction::query()
            ->where('outlet_id', $outlet->id)
            ->where('status', '!=', Transaction::STATUS_VOID)
            ->whereBetween('transacted_at', [$startUtc, $endUtc])
            ->with([
                'cashier:id,name',
                'member:id,name',
                'items.menu:id,category_id',
                'items.menu.category:id,name',
            ])
            ->orderBy('transacted_at')
            ->get();

        $nowUtc = Carbon::now('UTC');
        $filterCategory = $categoryId && $categoryId !== 'all' ? $categoryId : null;

        $queued = [];
        $preparing = [];
        $ready = [];
        $served = [];

        foreach ($transactions as $tx) {
            $items = $tx->items->map(function (TransactionItem $item) {
                return [
                    'id' => $item->id,
                    'name' => $item->menu_name_snapshot,
                    'qty' => (int) $item->qty,
                    'notes' => $item->notes,
                    'category_id' => $item->menu?->category_id,
                    'category_name' => $item->menu?->category?->name ?? 'Menu',
                ];
            });

            if ($filterCategory) {
                $filtered = $items->filter(fn (array $it) => $it['category_id'] === $filterCategory)->values();
                if ($filtered->isEmpty()) {
                    continue;
                }
                $items = $filtered;
            }

            $localTime = OutletTime::toOutlet($tx->transacted_at, $tz);
            $elapsedMinutes = max(0, (int) $tx->transacted_at->diffInMinutes($nowUtc));
            $kitchenStatus = $tx->kitchen_status ?: Transaction::KITCHEN_QUEUED;

            $card = [
                'id' => $tx->id,
                'invoice_number' => $tx->invoice_number,
                'short_code' => '#' . substr($tx->invoice_number, -3),
                'order_type' => $tx->order_type,
                'customer_name' => $tx->member?->name ?: $tx->customer_name,
                'cashier_name' => $tx->cashier?->name ?? '-',
                'kitchen_status' => $kitchenStatus,
                'time_label' => $localTime->format('H:i') . ' ' . $outlet->timezoneShort(),
                'transacted_at_iso' => $tx->transacted_at->toIso8601String(),
                'elapsed_minutes' => $elapsedMinutes,
                'is_urgent' => in_array($kitchenStatus, [Transaction::KITCHEN_QUEUED, Transaction::KITCHEN_PREPARING], true)
                    && $elapsedMinutes >= 10,
                'total_qty' => (int) $items->sum('qty'),
                'items' => $items->values()->all(),
            ];

            switch ($kitchenStatus) {
                case Transaction::KITCHEN_PREPARING:
                    $preparing[] = $card;
                    break;
                case Transaction::KITCHEN_READY:
                    $ready[] = $card;
                    break;
                case Transaction::KITCHEN_SERVED:
                    $served[] = $card;
                    break;
                case Transaction::KITCHEN_QUEUED:
                default:
                    $queued[] = $card;
                    break;
            }
        }

        // Untuk selesai hari ini, tampilkan 12 terbaru terlebih dahulu agar mudah dibatalkan bila salah tekan
        $recentServed = array_slice(array_reverse($served), 0, 12);

        return [
            'queued' => $queued,
            'preparing' => $preparing,
            'ready' => $ready,
            'served' => $recentServed,
            'counts' => [
                'queued' => count($queued),
                'preparing' => count($preparing),
                'ready' => count($ready),
                'served_today' => count($served),
            ],
            'updated_at_label' => Carbon::now($tz)->format('H:i:s') . ' ' . $outlet->timezoneShort(),
        ];
    }

    public function updateStatus(Outlet $outlet, Transaction $transaction, string $nextStatus): Transaction
    {
        if ($transaction->outlet_id !== $outlet->id) {
            abort(403, 'Akses ditolak.');
        }

        if ($transaction->isVoid()) {
            throw ValidationException::withMessages([
                'kitchen_status' => 'Transaksi yang sudah dibatalkan tidak dapat diperbarui status dapurnya.',
            ]);
        }

        $now = now('UTC');
        $updates = ['kitchen_status' => $nextStatus];

        if ($nextStatus === Transaction::KITCHEN_PREPARING && ! $transaction->kitchen_started_at) {
            $updates['kitchen_started_at'] = $now;
        } elseif ($nextStatus === Transaction::KITCHEN_READY) {
            if (! $transaction->kitchen_started_at) {
                $updates['kitchen_started_at'] = $now;
            }
            $updates['kitchen_ready_at'] = $now;
        } elseif ($nextStatus === Transaction::KITCHEN_SERVED) {
            if (! $transaction->kitchen_started_at) {
                $updates['kitchen_started_at'] = $now;
            }
            if (! $transaction->kitchen_ready_at) {
                $updates['kitchen_ready_at'] = $now;
            }
            $updates['kitchen_served_at'] = $now;
        } elseif ($nextStatus === Transaction::KITCHEN_QUEUED) {
            $updates['kitchen_started_at'] = null;
            $updates['kitchen_ready_at'] = null;
            $updates['kitchen_served_at'] = null;
        }

        $transaction->forceFill($updates)->save();

        return $transaction->fresh();
    }
}
