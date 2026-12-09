<?php

namespace App\Services;

use App\Models\Menu;
use App\Models\Outlet;
use App\Models\Transaction;
use App\Support\OutletTime;
use Carbon\Carbon;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class AdvancedReportService
{
    public function listMenusForHpp(
        Outlet $outlet,
        string $search = '',
        string $categoryId = 'all',
        string $filter = 'all',
        int $perPage = 15,
    ): LengthAwarePaginator {
        $query = Menu::query()
            ->where('outlet_id', $outlet->id)
            ->with('category:id,name');

        $trimmed = trim($search);
        if ($trimmed !== '') {
            $query->where('name', 'like', "%{$trimmed}%");
        }

        if ($categoryId !== '' && $categoryId !== 'all') {
            $query->where('category_id', $categoryId);
        }

        if ($filter === 'filled') {
            $query->whereNotNull('cost_price');
        } elseif ($filter === 'empty') {
            $query->whereNull('cost_price');
        } elseif ($filter === 'low_margin') {
            $query->whereNotNull('cost_price')
                ->whereRaw('price > 0 AND ((price - cost_price) * 100.0 / price) < 30');
        }

        return $query
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function hppSummary(Outlet $outlet): array
    {
        $menus = Menu::query()
            ->where('outlet_id', $outlet->id)
            ->get(['price', 'cost_price']);

        $totalMenus = $menus->count();
        $filledMenus = $menus->filter(fn (Menu $m) => $m->cost_price !== null);
        $filledCount = $filledMenus->count();
        $emptyCount = $totalMenus - $filledCount;

        $avgMarginPercent = 0.0;
        if ($filledCount > 0) {
            $marginSum = $filledMenus->sum(function (Menu $m) {
                if ($m->price <= 0) {
                    return 0.0;
                }

                return (($m->price - (int) $m->cost_price) / $m->price) * 100;
            });
            $avgMarginPercent = round($marginSum / $filledCount, 1);
        }

        $lowMarginCount = $filledMenus->filter(function (Menu $m) {
            return $m->price > 0 && ((($m->price - (int) $m->cost_price) / $m->price) * 100) < 30;
        })->count();

        return [
            'total_menus' => $totalMenus,
            'filled_count' => $filledCount,
            'empty_count' => $emptyCount,
            'avg_margin_percent' => $avgMarginPercent,
            'low_margin_count' => $lowMarginCount,
        ];
    }

    public function formatMenuHpp(Menu $menu): array
    {
        $price = (int) $menu->price;
        $cost = $menu->cost_price !== null ? (int) $menu->cost_price : null;
        $profitUnit = $cost !== null ? $price - $cost : null;
        $marginPercent = ($cost !== null && $price > 0)
            ? round((($price - $cost) / $price) * 100, 1)
            : null;

        return [
            'id' => $menu->id,
            'name' => $menu->name,
            'category_id' => $menu->category_id,
            'category_name' => $menu->category?->name ?? 'Tanpa Kategori',
            'price' => $price,
            'cost_price' => $cost,
            'profit_per_unit' => $profitUnit,
            'margin_percent' => $marginPercent,
            'is_active' => (bool) $menu->is_active,
        ];
    }

    public function updateMenuCostPrice(Outlet $outlet, Menu $menu, ?int $costPrice): Menu
    {
        if ($menu->outlet_id !== $outlet->id) {
            abort(403, 'Akses ditolak.');
        }

        $menu->update([
            'cost_price' => $costPrice !== null ? max(0, $costPrice) : null,
        ]);

        return $menu->fresh('category');
    }

    /**
     * @param  array<int, array{menu_id: string, cost_price: int|null}>  $items
     */
    public function bulkUpdateCostPrices(Outlet $outlet, array $items): int
    {
        $updatedCount = 0;

        DB::transaction(function () use ($outlet, $items, &$updatedCount) {
            $ids = collect($items)->pluck('menu_id')->unique()->values()->all();
            $menus = Menu::query()
                ->where('outlet_id', $outlet->id)
                ->whereIn('id', $ids)
                ->get()
                ->keyBy('id');

            foreach ($items as $row) {
                $menu = $menus->get($row['menu_id']);
                if (! $menu) {
                    continue;
                }
                $newCost = $row['cost_price'] !== null ? max(0, (int) $row['cost_price']) : null;
                if ($menu->cost_price !== $newCost) {
                    $menu->update(['cost_price' => $newCost]);
                    $updatedCount++;
                }
            }
        });

        return $updatedCount;
    }

    public function resolvePeriodRange(
        Outlet $outlet,
        string $period = 'this_month',
        ?string $customStart = null,
        ?string $customEnd = null,
    ): array {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $now = Carbon::now($tz);

        $allowed = ['today', 'yesterday', 'last_7_days', 'this_week', 'this_month', 'last_month', 'custom'];
        if (! in_array($period, $allowed, true)) {
            $period = 'this_month';
        }

        switch ($period) {
            case 'today':
                $startLocal = $now->copy()->startOfDay();
                $endLocal = $now->copy()->endOfDay();
                break;
            case 'yesterday':
                $startLocal = $now->copy()->subDay()->startOfDay();
                $endLocal = $now->copy()->subDay()->endOfDay();
                break;
            case 'last_7_days':
                $startLocal = $now->copy()->subDays(6)->startOfDay();
                $endLocal = $now->copy()->endOfDay();
                break;
            case 'this_week':
                $startLocal = $now->copy()->startOfWeek(Carbon::MONDAY)->startOfDay();
                $endLocal = $now->copy()->endOfWeek(Carbon::SUNDAY)->endOfDay();
                break;
            case 'last_month':
                $startLocal = $now->copy()->subMonthNoOverflow()->startOfMonth()->startOfDay();
                $endLocal = $now->copy()->subMonthNoOverflow()->endOfMonth()->endOfDay();
                break;
            case 'custom':
                try {
                    $startLocal = $customStart
                        ? Carbon::createFromFormat('Y-m-d', $customStart, $tz)->startOfDay()
                        : $now->copy()->startOfMonth()->startOfDay();
                    $endLocal = $customEnd
                        ? Carbon::createFromFormat('Y-m-d', $customEnd, $tz)->endOfDay()
                        : $now->copy()->endOfDay();
                    if ($endLocal->lt($startLocal)) {
                        [$startLocal, $endLocal] = [$endLocal->copy()->startOfDay(), $startLocal->copy()->endOfDay()];
                    }
                    if ($startLocal->diffInDays($endLocal) > 366) {
                        $startLocal = $endLocal->copy()->subDays(365)->startOfDay();
                    }
                } catch (\Throwable) {
                    $period = 'this_month';
                    $startLocal = $now->copy()->startOfMonth()->startOfDay();
                    $endLocal = $now->copy()->endOfMonth()->endOfDay();
                }
                break;
            case 'this_month':
            default:
                $startLocal = $now->copy()->startOfMonth()->startOfDay();
                $endLocal = $now->copy()->endOfMonth()->endOfDay();
                break;
        }

        $rangeLabel = $startLocal->toDateString() === $endLocal->toDateString()
            ? $startLocal->translatedFormat('d M Y')
            : $startLocal->translatedFormat('d M Y') . ' - ' . $endLocal->translatedFormat('d M Y');

        return [
            'period' => $period,
            'start_date' => $startLocal->toDateString(),
            'end_date' => $endLocal->toDateString(),
            'start_utc' => $startLocal->copy()->utc(),
            'end_utc' => $endLocal->copy()->utc(),
            'range_label' => $rangeLabel,
            'timezone_label' => OutletTime::shortLabel($outlet->timezone),
        ];
    }

    public function buildAdvancedReport(
        Outlet $outlet,
        string $period = 'this_month',
        ?string $customStart = null,
        ?string $customEnd = null,
        ?string $cashierId = null,
    ): array {
        $range = $this->resolvePeriodRange($outlet, $period, $customStart, $customEnd);
        $tz = OutletTime::normalizeTimezone($outlet->timezone);

        $query = Transaction::query()
            ->where('outlet_id', $outlet->id)
            ->where('status', Transaction::STATUS_COMPLETED)
            ->whereBetween('created_at', [$range['start_utc'], $range['end_utc']])
            ->with([
                'cashier:id,name,role',
                'items.menu:id,name,cost_price',
            ])
            ->orderBy('created_at');

        if ($cashierId && $cashierId !== 'all') {
            $query->where('cashier_id', $cashierId);
        }

        $transactions = $query->get();

        $grossSales = 0;
        $totalDiscount = 0;
        $totalPointsDiscount = 0;
        $netRevenue = 0;
        $totalHpp = 0;
        $totalItemsSold = 0;
        $itemsWithHppQty = 0;
        $itemsMissingHppQty = 0;

        $dailyMap = [];
        $cashierMap = [];
        $menuMap = [];
        $paymentMap = [
            Transaction::PAYMENT_CASH => ['method' => 'cash', 'label' => 'Tunai', 'count' => 0, 'total' => 0],
            Transaction::PAYMENT_QRIS => ['method' => 'qris', 'label' => 'QRIS', 'count' => 0, 'total' => 0],
            Transaction::PAYMENT_TRANSFER => ['method' => 'transfer', 'label' => 'Transfer', 'count' => 0, 'total' => 0],
            Transaction::PAYMENT_DEBT => ['method' => 'debt', 'label' => 'Kasbon Lunas', 'count' => 0, 'total' => 0],
        ];

        foreach ($transactions as $tx) {
            $txSubtotal = (int) $tx->subtotal_amount;
            $txDiscount = (int) $tx->discount_amount + (int) ($tx->voucher_discount_amount ?? 0);
            $txPointsDisc = (int) ($tx->points_discount_amount ?? 0);
            $txNet = (int) $tx->total_amount;

            $txHpp = 0;
            $txItemsQty = 0;

            foreach ($tx->items as $item) {
                $qty = (int) $item->qty;
                $unitPrice = (int) $item->price_snapshot;
                $lineRevenue = (int) $item->subtotal;
                $unitCost = $item->cost_price_snapshot !== null
                    ? (int) $item->cost_price_snapshot
                    : ($item->menu?->cost_price !== null ? (int) $item->menu->cost_price : null);

                $lineHpp = $unitCost !== null ? $unitCost * $qty : 0;
                $txHpp += $lineHpp;
                $txItemsQty += $qty;

                if ($unitCost !== null) {
                    $itemsWithHppQty += $qty;
                } else {
                    $itemsMissingHppQty += $qty;
                }

                $menuKey = $item->menu_id ?: ('snapshot:' . $item->menu_name_snapshot);
                if (! isset($menuMap[$menuKey])) {
                    $menuMap[$menuKey] = [
                        'menu_id' => $item->menu_id,
                        'name' => $item->menu_name_snapshot,
                        'qty' => 0,
                        'gross_revenue' => 0,
                        'total_hpp' => 0,
                        'has_hpp' => $unitCost !== null,
                        'avg_unit_price' => $unitPrice,
                        'avg_unit_cost' => $unitCost,
                    ];
                }

                $menuMap[$menuKey]['qty'] += $qty;
                $menuMap[$menuKey]['gross_revenue'] += $lineRevenue;
                $menuMap[$menuKey]['total_hpp'] += $lineHpp;
                if ($unitCost !== null) {
                    $menuMap[$menuKey]['has_hpp'] = true;
                }
            }

            $txProfit = $txNet - $txHpp;

            $grossSales += $txSubtotal;
            $totalDiscount += $txDiscount;
            $totalPointsDiscount += $txPointsDisc;
            $netRevenue += $txNet;
            $totalHpp += $txHpp;
            $totalItemsSold += $txItemsQty;

            // Tren harian berdasarkan zona waktu outlet
            $localDate = OutletTime::toOutlet($tx->created_at, $tz);
            $dayKey = $localDate->toDateString();
            if (! isset($dailyMap[$dayKey])) {
                $dailyMap[$dayKey] = [
                    'date' => $dayKey,
                    'label' => $localDate->translatedFormat('d M'),
                    'transactions_count' => 0,
                    'net_revenue' => 0,
                    'total_hpp' => 0,
                    'gross_profit' => 0,
                ];
            }
            $dailyMap[$dayKey]['transactions_count']++;
            $dailyMap[$dayKey]['net_revenue'] += $txNet;
            $dailyMap[$dayKey]['total_hpp'] += $txHpp;
            $dailyMap[$dayKey]['gross_profit'] += $txProfit;

            // Per kasir
            $cId = $tx->cashier_id ?? 'unknown';
            if (! isset($cashierMap[$cId])) {
                $cashierMap[$cId] = [
                    'cashier_id' => $cId,
                    'name' => $tx->cashier?->name ?? 'Akun Dihapus',
                    'role' => $tx->cashier?->role ?? 'kasir',
                    'transactions_count' => 0,
                    'items_sold' => 0,
                    'net_revenue' => 0,
                    'total_hpp' => 0,
                    'gross_profit' => 0,
                ];
            }
            $cashierMap[$cId]['transactions_count']++;
            $cashierMap[$cId]['items_sold'] += $txItemsQty;
            $cashierMap[$cId]['net_revenue'] += $txNet;
            $cashierMap[$cId]['total_hpp'] += $txHpp;
            $cashierMap[$cId]['gross_profit'] += $txProfit;

            // Per metode pembayaran
            if (isset($paymentMap[$tx->payment_method])) {
                $paymentMap[$tx->payment_method]['count']++;
                $paymentMap[$tx->payment_method]['total'] += $txNet;
            }
        }

        $grossProfit = $netRevenue - $totalHpp;
        $marginPercent = $netRevenue > 0 ? round(($grossProfit / $netRevenue) * 100, 1) : 0.0;
        $transactionsCount = $transactions->count();
        $avgBasket = $transactionsCount > 0 ? (int) round($netRevenue / $transactionsCount) : 0;

        $byCashier = collect($cashierMap)
            ->map(function (array $row) {
                $row['avg_ticket'] = $row['transactions_count'] > 0
                    ? (int) round($row['net_revenue'] / $row['transactions_count'])
                    : 0;
                $row['margin_percent'] = $row['net_revenue'] > 0
                    ? round(($row['gross_profit'] / $row['net_revenue']) * 100, 1)
                    : 0.0;

                return $row;
            })
            ->sortByDesc('net_revenue')
            ->values()
            ->all();

        $byMenu = collect($menuMap)
            ->map(function (array $row) {
                $profit = $row['gross_revenue'] - $row['total_hpp'];
                $margin = $row['gross_revenue'] > 0
                    ? round(($profit / $row['gross_revenue']) * 100, 1)
                    : 0.0;

                return [
                    'menu_id' => $row['menu_id'],
                    'name' => $row['name'],
                    'qty' => $row['qty'],
                    'gross_revenue' => $row['gross_revenue'],
                    'total_hpp' => $row['total_hpp'],
                    'estimated_profit' => $profit,
                    'margin_percent' => $margin,
                    'has_hpp' => $row['has_hpp'],
                ];
            })
            ->sortByDesc('estimated_profit')
            ->values()
            ->all();

        ksort($dailyMap);

        return [
            'range' => [
                'period' => $range['period'],
                'start_date' => $range['start_date'],
                'end_date' => $range['end_date'],
                'range_label' => $range['range_label'],
                'timezone_label' => $range['timezone_label'],
            ],
            'summary' => [
                'transactions_count' => $transactionsCount,
                'total_items_sold' => $totalItemsSold,
                'gross_sales' => $grossSales,
                'total_discount' => $totalDiscount,
                'total_points_discount' => $totalPointsDiscount,
                'net_revenue' => $netRevenue,
                'total_hpp' => $totalHpp,
                'gross_profit' => $grossProfit,
                'margin_percent' => $marginPercent,
                'avg_basket' => $avgBasket,
                'items_with_hpp_qty' => $itemsWithHppQty,
                'items_missing_hpp_qty' => $itemsMissingHppQty,
            ],
            'daily_trend' => array_values($dailyMap),
            'by_cashier' => $byCashier,
            'by_menu' => $byMenu,
            'by_payment_method' => array_values($paymentMap),
        ];
    }
}
