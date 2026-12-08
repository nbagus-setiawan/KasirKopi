<?php

namespace App\Http\Controllers;

use App\Models\Menu;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Services\MenuService;
use App\Support\OutletTime;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(private readonly MenuService $menuService) {}

    public function index(Request $request): Response
    {
        $outlet = $request->user()->outlet;
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $nowLocal = Carbon::now($tz);
        $todayLocal = $nowLocal->format('Y-m-d');
        $yesterdayLocal = $nowLocal->copy()->subDay()->format('Y-m-d');

        [$startUtc, $endUtc] = OutletTime::dayRangeUtc($todayLocal, $tz);
        [$yestStartUtc, $yestEndUtc] = OutletTime::dayRangeUtc($yesterdayLocal, $tz);

        // Rentang 7 hari terakhir (6 hari lalu s.d. hari ini) dalam UTC
        $sevenDaysAgoLocal = $nowLocal->copy()->subDays(6)->format('Y-m-d');
        [$sevenStartUtc] = OutletTime::dayRangeUtc($sevenDaysAgoLocal, $tz);

        $todayTransactions = Transaction::query()
            ->where('outlet_id', $outlet->id)
            ->whereBetween('transacted_at', [$startUtc, $endUtc])
            ->with(['cashier:id,name', 'items:id,transaction_id,menu_name_snapshot,qty'])
            ->latest('transacted_at')
            ->get();

        $completed = $todayTransactions->where('status', Transaction::STATUS_COMPLETED);
        $voidCount = $todayTransactions->where('status', Transaction::STATUS_VOID)->count();

        $totalRevenue = (int) $completed->sum('total_amount');
        $completedCount = $completed->count();
        $totalItemsSold = (int) $completed->sum(fn (Transaction $tx) => $tx->items->sum('qty'));
        $avgTicket = $completedCount > 0 ? (int) round($totalRevenue / $completedCount) : 0;

        // Data pembanding kemarin
        $yesterdayStats = Transaction::query()
            ->where('outlet_id', $outlet->id)
            ->where('status', Transaction::STATUS_COMPLETED)
            ->whereBetween('transacted_at', [$yestStartUtc, $yestEndUtc])
            ->selectRaw('COALESCE(SUM(total_amount), 0) as total_revenue, COUNT(*) as total_count')
            ->first();

        $yesterdayRevenue = (int) ($yesterdayStats->total_revenue ?? 0);
        $yesterdayCount = (int) ($yesterdayStats->total_count ?? 0);

        $revenueDeltaPct = $this->calculateDeltaPct($totalRevenue, $yesterdayRevenue);
        $countDeltaPct = $this->calculateDeltaPct($completedCount, $yesterdayCount);

        $cashAmount = (int) $completed->where('payment_method', Transaction::PAYMENT_CASH)->sum('total_amount');
        $qrisAmount = (int) $completed->where('payment_method', Transaction::PAYMENT_QRIS)->sum('total_amount');
        $transferAmount = (int) $completed->where('payment_method', Transaction::PAYMENT_TRANSFER)->sum('total_amount');
        $nonCashAmount = $qrisAmount + $transferAmount;
        $nonCashPct = $totalRevenue > 0 ? (int) round(($nonCashAmount / $totalRevenue) * 100) : 0;

        $paymentBreakdown = [
            'cash' => [
                'amount' => $cashAmount,
                'count' => $completed->where('payment_method', Transaction::PAYMENT_CASH)->count(),
            ],
            'qris' => [
                'amount' => $qrisAmount,
                'count' => $completed->where('payment_method', Transaction::PAYMENT_QRIS)->count(),
            ],
            'transfer' => [
                'amount' => $transferAmount,
                'count' => $completed->where('payment_method', Transaction::PAYMENT_TRANSFER)->count(),
            ],
        ];

        // Tren 7 hari terakhir (1 query ringan)
        $last7Rows = Transaction::query()
            ->where('outlet_id', $outlet->id)
            ->where('status', Transaction::STATUS_COMPLETED)
            ->whereBetween('transacted_at', [$sevenStartUtc, $endUtc])
            ->get(['transacted_at', 'total_amount']);

        $dailyBuckets = [];
        for ($i = 6; $i >= 0; $i--) {
            $d = $nowLocal->copy()->subDays($i);
            $key = $d->format('Y-m-d');
            $dailyBuckets[$key] = [
                'date_key' => $key,
                'short_day' => $i === 0 ? 'Hari Ini' : $d->locale('id')->isoFormat('ddd'),
                'date_label' => $d->locale('id')->translatedFormat('d M'),
                'full_date' => $d->locale('id')->translatedFormat('l, d F Y'),
                'is_today' => $i === 0,
                'revenue' => 0,
                'count' => 0,
            ];
        }

        foreach ($last7Rows as $row) {
            $localKey = OutletTime::toOutlet($row->transacted_at, $tz)->format('Y-m-d');
            if (isset($dailyBuckets[$localKey])) {
                $dailyBuckets[$localKey]['revenue'] += (int) $row->total_amount;
                $dailyBuckets[$localKey]['count']++;
            }
        }

        $salesTrend7Days = array_values($dailyBuckets);
        $weekRevenueTotal = (int) array_sum(array_column($salesTrend7Days, 'revenue'));
        $weekTxTotal = (int) array_sum(array_column($salesTrend7Days, 'count'));

        // Distribusi per 2 jam hari ini (06:00 s.d. 24:00, plus 00-06 bila ada)
        $slotDefs = [
            0 => '00–06',
            1 => '06–08',
            2 => '08–10',
            3 => '10–12',
            4 => '12–14',
            5 => '14–16',
            6 => '16–18',
            7 => '18–20',
            8 => '20–22',
            9 => '22–24',
        ];
        $hourlyBuckets = [];
        foreach ($slotDefs as $idx => $label) {
            $hourlyBuckets[$idx] = [
                'label' => $label,
                'short_label' => $idx === 0 ? '00' : sprintf('%02d', 4 + ($idx * 2)),
                'revenue' => 0,
                'count' => 0,
            ];
        }

        foreach ($completed as $tx) {
            $hour = (int) OutletTime::toOutlet($tx->transacted_at, $tz)->format('G');
            $slotIndex = $hour < 6 ? 0 : (int) floor(($hour - 6) / 2) + 1;
            $slotIndex = min(9, max(0, $slotIndex));
            $hourlyBuckets[$slotIndex]['revenue'] += (int) $tx->total_amount;
            $hourlyBuckets[$slotIndex]['count']++;
        }

        // Sembunyikan slot 00-06 jika kosong agar grafik operasional kafe lebih rapi
        if ($hourlyBuckets[0]['count'] === 0) {
            unset($hourlyBuckets[0]);
        }
        $hourlySalesToday = array_values($hourlyBuckets);

        $peakSlot = collect($hourlySalesToday)->sortByDesc('revenue')->first();
        $peakHourLabel = ($peakSlot && $peakSlot['revenue'] > 0) ? $peakSlot['label'].' '.$outlet->timezoneShort() : null;

        // 5 Menu Terlaris Hari Ini
        $topMenus = TransactionItem::query()
            ->select(
                'menu_name_snapshot as name',
                DB::raw('SUM(qty) as total_qty'),
                DB::raw('SUM(subtotal) as total_revenue')
            )
            ->whereHas('transaction', function ($query) use ($outlet, $startUtc, $endUtc): void {
                $query->where('outlet_id', $outlet->id)
                    ->where('status', Transaction::STATUS_COMPLETED)
                    ->whereBetween('transacted_at', [$startUtc, $endUtc]);
            })
            ->groupBy('menu_name_snapshot')
            ->orderByDesc('total_qty')
            ->limit(5)
            ->get()
            ->map(fn ($row) => [
                'name' => $row->name,
                'total_qty' => (int) $row->total_qty,
                'total_revenue' => (int) $row->total_revenue,
            ]);

        $recentTransactions = $todayTransactions->take(5)->map(fn (Transaction $tx) => [
            'id' => $tx->id,
            'invoice_number' => $tx->invoice_number,
            'time_label' => OutletTime::toOutlet($tx->transacted_at, $tz)->format('H:i').' '.$outlet->timezoneShort(),
            'cashier_name' => $tx->cashier?->name ?? '-',
            'order_type' => $tx->order_type,
            'payment_method' => $tx->payment_method,
            'total_amount' => $tx->total_amount,
            'status' => $tx->status,
            'items_count' => (int) $tx->items->sum('qty'),
            'items_summary' => $tx->items->take(2)->map(fn ($i) => "{$i->qty}x {$i->menu_name_snapshot}")->implode(', ')
                .($tx->items->count() > 2 ? ' +'.($tx->items->count() - 2).' lainnya' : ''),
        ])->values();

        // Pengingat stok menipis hanya untuk menu yang diaktifkan pantau stoknya oleh Owner
        $lowStockMenus = $this->menuService->listLowStockMenus($outlet)->map(fn (Menu $m) => [
            'id' => $m->id,
            'name' => $m->name,
            'category_name' => $m->category?->name ?? '-',
            'stock_qty' => $m->stock_qty,
            'low_stock_threshold' => $m->low_stock_threshold,
            'is_out_of_stock' => $m->isOutOfStock(),
        ])->values();

        $hourNow = (int) $nowLocal->format('G');
        $greeting = match (true) {
            $hourNow >= 4 && $hourNow < 11 => 'Selamat Pagi',
            $hourNow >= 11 && $hourNow < 15 => 'Selamat Siang',
            $hourNow >= 15 && $hourNow < 18 => 'Selamat Sore',
            default => 'Selamat Malam',
        };

        return Inertia::render('Owner/Dashboard', [
            'greeting' => $greeting,
            'todayLabel' => $nowLocal->locale('id')->translatedFormat('l, d F Y'),
            'summary' => [
                'total_revenue' => $totalRevenue,
                'yesterday_revenue' => $yesterdayRevenue,
                'revenue_delta_pct' => $revenueDeltaPct,
                'completed_count' => $completedCount,
                'yesterday_count' => $yesterdayCount,
                'count_delta_pct' => $countDeltaPct,
                'avg_ticket' => $avgTicket,
                'total_items_sold' => $totalItemsSold,
                'non_cash_amount' => $nonCashAmount,
                'non_cash_pct' => $nonCashPct,
                'void_count' => $voidCount,
                'dine_in_count' => $completed->where('order_type', Transaction::ORDER_DINE_IN)->count(),
                'take_away_count' => $completed->where('order_type', Transaction::ORDER_TAKE_AWAY)->count(),
                'active_menus_count' => $outlet->menus()->where('is_active', true)->count(),
                'active_cashiers_count' => $outlet->cashiers()->where('is_active', true)->count(),
                'has_qris' => ! empty($outlet->qris_image_path),
                'has_logo' => ! empty($outlet->receipt_logo_path),
                'transfer_accounts_count' => $outlet->activePaymentAccounts()->count(),
                'week_revenue_total' => $weekRevenueTotal,
                'week_tx_total' => $weekTxTotal,
                'peak_hour_label' => $peakHourLabel,
                'subscription_expires_label' => $outlet->subscription_expires_at
                    ? OutletTime::toOutlet($outlet->subscription_expires_at, $tz)->locale('id')->translatedFormat('d M Y')
                    : null,
            ],
            'salesTrend7Days' => $salesTrend7Days,
            'hourlySalesToday' => $hourlySalesToday,
            'paymentBreakdown' => $paymentBreakdown,
            'topMenus' => $topMenus,
            'recentTransactions' => $recentTransactions,
            'lowStockMenus' => $lowStockMenus,
        ]);
    }

    private function calculateDeltaPct(int $current, int $previous): ?int
    {
        if ($previous === 0) {
            return $current > 0 ? 100 : null;
        }

        return (int) round((($current - $previous) / $previous) * 100);
    }
}
