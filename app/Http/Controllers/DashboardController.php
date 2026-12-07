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
        $todayLocal = Carbon::now($tz)->format('Y-m-d');
        [$startUtc, $endUtc] = OutletTime::dayRangeUtc($todayLocal, $tz);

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

        $paymentBreakdown = [
            'cash' => [
                'amount' => (int) $completed->where('payment_method', Transaction::PAYMENT_CASH)->sum('total_amount'),
                'count' => $completed->where('payment_method', Transaction::PAYMENT_CASH)->count(),
            ],
            'qris' => [
                'amount' => (int) $completed->where('payment_method', Transaction::PAYMENT_QRIS)->sum('total_amount'),
                'count' => $completed->where('payment_method', Transaction::PAYMENT_QRIS)->count(),
            ],
            'transfer' => [
                'amount' => (int) $completed->where('payment_method', Transaction::PAYMENT_TRANSFER)->sum('total_amount'),
                'count' => $completed->where('payment_method', Transaction::PAYMENT_TRANSFER)->count(),
            ],
        ];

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

        return Inertia::render('Owner/Dashboard', [
            'todayLabel' => Carbon::now($tz)->locale('id')->translatedFormat('l, d F Y'),
            'summary' => [
                'total_revenue' => $totalRevenue,
                'completed_count' => $completedCount,
                'void_count' => $voidCount,
                'dine_in_count' => $completed->where('order_type', Transaction::ORDER_DINE_IN)->count(),
                'take_away_count' => $completed->where('order_type', Transaction::ORDER_TAKE_AWAY)->count(),
                'active_menus_count' => $outlet->menus()->where('is_active', true)->count(),
                'active_cashiers_count' => $outlet->cashiers()->where('is_active', true)->count(),
                'has_qris' => ! empty($outlet->qris_image_path),
                'has_logo' => ! empty($outlet->receipt_logo_path),
                'transfer_accounts_count' => $outlet->activePaymentAccounts()->count(),
            ],
            'paymentBreakdown' => $paymentBreakdown,
            'topMenus' => $topMenus,
            'recentTransactions' => $recentTransactions,
            'lowStockMenus' => $lowStockMenus,
        ]);
    }
}
