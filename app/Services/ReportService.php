<?php

namespace App\Services;

use App\Models\Outlet;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Support\OutletTime;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class ReportService
{
    /**
     * Menghitung ringkasan laporan harian untuk tanggal lokal outlet (format Y-m-d).
     * Transaksi berstatus void otomatis tidak dihitung dalam omzet maupun menu terlaris.
     *
     * @return array<string, mixed>
     */
    public function dailyReport(Outlet $outlet, string $localDate): array
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        [$startUtc, $endUtc] = OutletTime::dayRangeUtc($localDate, $tz);

        $transactions = Transaction::query()
            ->where('outlet_id', $outlet->id)
            ->whereBetween('transacted_at', [$startUtc, $endUtc])
            ->get(['id', 'order_type', 'discount_amount', 'total_amount', 'payment_method', 'status']);

        $completed = $transactions->where('status', Transaction::STATUS_COMPLETED);
        $voided = $transactions->where('status', Transaction::STATUS_VOID);

        $totalRevenue = (int) $completed->sum('total_amount');
        $totalDiscount = (int) $completed->sum('discount_amount');
        $completedCount = $completed->count();
        $voidCount = $voided->count();
        $voidAmount = (int) $voided->sum('total_amount');

        $buildMethodStat = function (string $method) use ($completed, $totalRevenue): array {
            $subset = $completed->where('payment_method', $method);
            $amount = (int) $subset->sum('total_amount');

            return [
                'amount' => $amount,
                'count' => $subset->count(),
                'percentage' => $totalRevenue > 0 ? round(($amount / $totalRevenue) * 100, 1) : 0.0,
            ];
        };

        $topMenus = TransactionItem::query()
            ->select(
                'menu_name_snapshot as name',
                DB::raw('SUM(qty) as total_qty'),
                DB::raw('SUM(subtotal) as total_revenue')
            )
            ->whereHas('transaction', function ($q) use ($outlet, $startUtc, $endUtc): void {
                $q->where('outlet_id', $outlet->id)
                    ->where('status', Transaction::STATUS_COMPLETED)
                    ->whereBetween('transacted_at', [$startUtc, $endUtc]);
            })
            ->groupBy('menu_name_snapshot')
            ->orderByDesc('total_qty')
            ->orderByDesc('total_revenue')
            ->limit(5)
            ->get()
            ->map(fn ($row) => [
                'name' => $row->name,
                'total_qty' => (int) $row->total_qty,
                'total_revenue' => (int) $row->total_revenue,
            ])
            ->values()
            ->all();

        $totalItemsSold = (int) TransactionItem::query()
            ->whereHas('transaction', function ($q) use ($outlet, $startUtc, $endUtc): void {
                $q->where('outlet_id', $outlet->id)
                    ->where('status', Transaction::STATUS_COMPLETED)
                    ->whereBetween('transacted_at', [$startUtc, $endUtc]);
            })
            ->sum('qty');

        $dateCarbon = Carbon::createFromFormat('Y-m-d', $localDate, $tz)->locale('id');

        return [
            'date' => $localDate,
            'date_label' => $dateCarbon->translatedFormat('l, d F Y'),
            'summary' => [
                'total_revenue' => $totalRevenue,
                'total_discount' => $totalDiscount,
                'completed_count' => $completedCount,
                'void_count' => $voidCount,
                'void_amount' => $voidAmount,
                'total_items_sold' => $totalItemsSold,
                'average_order_value' => $completedCount > 0 ? (int) round($totalRevenue / $completedCount) : 0,
                'dine_in_count' => $completed->where('order_type', Transaction::ORDER_DINE_IN)->count(),
                'take_away_count' => $completed->where('order_type', Transaction::ORDER_TAKE_AWAY)->count(),
            ],
            'payment_methods' => [
                'cash' => $buildMethodStat(Transaction::PAYMENT_CASH),
                'qris' => $buildMethodStat(Transaction::PAYMENT_QRIS),
                'transfer' => $buildMethodStat(Transaction::PAYMENT_TRANSFER),
            ],
            'top_menus' => $topMenus,
        ];
    }
}
