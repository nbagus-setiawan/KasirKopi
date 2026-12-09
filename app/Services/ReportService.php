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
     * Transaksi berstatus void dan kasbon belum lunas otomatis tidak dihitung dalam omzet bersih maupun menu terlaris.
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
            ->get([
                'id',
                'transacted_at',
                'order_type',
                'subtotal_amount',
                'discount_amount',
                'total_amount',
                'due_amount',
                'payment_method',
                'debt_settled_method',
                'status',
            ]);

        $completed = $transactions->where('status', Transaction::STATUS_COMPLETED);
        $unpaid = $transactions->where('status', Transaction::STATUS_UNPAID);
        $voided = $transactions->where('status', Transaction::STATUS_VOID);

        $totalRevenue = (int) $completed->sum('total_amount');
        $totalDiscount = (int) $completed->sum('discount_amount');
        $grossRevenue = $totalRevenue + $totalDiscount;
        $completedCount = $completed->count();
        $unpaidCount = $unpaid->count();
        $unpaidDueTotal = (int) $unpaid->sum('due_amount');
        $voidCount = $voided->count();
        $voidAmount = (int) $voided->sum('total_amount');

        // Perbandingan dengan hari sebelumnya
        $dateCarbon = Carbon::createFromFormat('Y-m-d', $localDate, $tz)->locale('id');
        $prevDateStr = $dateCarbon->copy()->subDay()->format('Y-m-d');
        $nextDateStr = $dateCarbon->copy()->addDay()->format('Y-m-d');

        [$prevStartUtc, $prevEndUtc] = OutletTime::dayRangeUtc($prevDateStr, $tz);
        $prevDayRevenue = (int) Transaction::query()
            ->where('outlet_id', $outlet->id)
            ->where('status', Transaction::STATUS_COMPLETED)
            ->whereBetween('transacted_at', [$prevStartUtc, $prevEndUtc])
            ->sum('total_amount');

        $revenueDeltaPct = null;
        if ($prevDayRevenue > 0) {
            $revenueDeltaPct = (int) round((($totalRevenue - $prevDayRevenue) / $prevDayRevenue) * 100);
        } elseif ($totalRevenue > 0) {
            $revenueDeltaPct = 100;
        }

        // Metode efektif (termasuk pelunasan kasbon yang sudah lunas)
        $resolveEffectiveMethod = static function (Transaction $tx): string {
            if ($tx->payment_method === Transaction::PAYMENT_DEBT) {
                return $tx->debt_settled_method ?: Transaction::PAYMENT_CASH;
            }

            return (string) $tx->payment_method;
        };

        $buildMethodStat = function (string $method) use ($completed, $totalRevenue, $resolveEffectiveMethod): array {
            $subset = $completed->filter(fn (Transaction $tx) => $resolveEffectiveMethod($tx) === $method);
            $amount = (int) $subset->sum('total_amount');

            return [
                'amount' => $amount,
                'count' => $subset->count(),
                'percentage' => $totalRevenue > 0 ? round(($amount / $totalRevenue) * 100, 1) : 0.0,
            ];
        };

        // Penjualan per rentang 2 jam dalam zona waktu outlet (proporsional untuk grafik)
        $slotDefs = [
            ['start' => 6, 'end' => 8, 'label' => '06–08', 'short_label' => '06'],
            ['start' => 8, 'end' => 10, 'label' => '08–10', 'short_label' => '08'],
            ['start' => 10, 'end' => 12, 'label' => '10–12', 'short_label' => '10'],
            ['start' => 12, 'end' => 14, 'label' => '12–14', 'short_label' => '12'],
            ['start' => 14, 'end' => 16, 'label' => '14–16', 'short_label' => '14'],
            ['start' => 16, 'end' => 18, 'label' => '16–18', 'short_label' => '16'],
            ['start' => 18, 'end' => 20, 'label' => '18–20', 'short_label' => '18'],
            ['start' => 20, 'end' => 22, 'label' => '20–22', 'short_label' => '20'],
        ];

        $earlyBucket = ['start' => 0, 'end' => 6, 'label' => '00–06', 'short_label' => '00', 'revenue' => 0, 'count' => 0];
        $lateBucket = ['start' => 22, 'end' => 24, 'label' => '22–24', 'short_label' => '22', 'revenue' => 0, 'count' => 0];
        $slots = array_map(fn ($s) => array_merge($s, ['revenue' => 0, 'count' => 0]), $slotDefs);

        foreach ($completed as $tx) {
            $localHour = (int) Carbon::parse($tx->transacted_at, 'UTC')->setTimezone($tz)->format('G');
            if ($localHour < 6) {
                $earlyBucket['revenue'] += (int) $tx->total_amount;
                $earlyBucket['count']++;
            } elseif ($localHour >= 22) {
                $lateBucket['revenue'] += (int) $tx->total_amount;
                $lateBucket['count']++;
            } else {
                $idx = intdiv($localHour - 6, 2);
                if (isset($slots[$idx])) {
                    $slots[$idx]['revenue'] += (int) $tx->total_amount;
                    $slots[$idx]['count']++;
                }
            }
        }

        $hourlySales = [];
        if ($earlyBucket['count'] > 0) {
            $hourlySales[] = $earlyBucket;
        }
        foreach ($slots as $slot) {
            $hourlySales[] = $slot;
        }
        if ($lateBucket['count'] > 0) {
            $hourlySales[] = $lateBucket;
        }

        $peakHour = null;
        foreach ($hourlySales as $entry) {
            if ($entry['revenue'] > 0 && ($peakHour === null || $entry['revenue'] > $peakHour['revenue'])) {
                $peakHour = [
                    'label' => $entry['label'],
                    'revenue' => $entry['revenue'],
                    'count' => $entry['count'],
                ];
            }
        }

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

        return [
            'date' => $localDate,
            'prev_date' => $prevDateStr,
            'next_date' => $nextDateStr,
            'date_label' => $dateCarbon->translatedFormat('l, d F Y'),
            'summary' => [
                'gross_revenue' => $grossRevenue,
                'total_revenue' => $totalRevenue,
                'total_discount' => $totalDiscount,
                'prev_day_revenue' => $prevDayRevenue,
                'revenue_delta_pct' => $revenueDeltaPct,
                'completed_count' => $completedCount,
                'unpaid_count' => $unpaidCount,
                'unpaid_due_total' => $unpaidDueTotal,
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
            'hourly_sales' => $hourlySales,
            'peak_hour' => $peakHour,
            'top_menus' => $topMenus,
        ];
    }
}
