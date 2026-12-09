<?php

namespace App\Http\Middleware;

use App\Models\CashierShift;
use App\Models\OnlineOrder;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $outlet = $user?->outlet;

        $lowStockCount = 0;
        if ($user?->isOwner() && $outlet) {
            $lowStockCount = $outlet->menus()
                ->where('track_stock', true)
                ->whereNotNull('low_stock_threshold')
                ->whereColumn('stock_qty', '<=', 'low_stock_threshold')
                ->count();
        }

        $hasOpenShift = false;
        $pendingOnlineOrdersCount = 0;
        if ($user && $outlet && $outlet->hasPlanAtLeast('starter')) {
            $hasOpenShift = CashierShift::query()
                ->where('outlet_id', $outlet->id)
                ->where('user_id', $user->id)
                ->where('status', CashierShift::STATUS_OPEN)
                ->exists();

            $pendingOnlineOrdersCount = OnlineOrder::query()
                ->where('outlet_id', $outlet->id)
                ->whereIn('status', [
                    OnlineOrder::STATUS_RECEIVED,
                    OnlineOrder::STATUS_PROCESSING,
                    OnlineOrder::STATUS_DELIVERING,
                ])
                ->count();
        }

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'is_active' => $user->is_active,
                ] : null,
                'outlet' => $outlet ? [
                    'id' => $outlet->id,
                    'name' => $outlet->name,
                    'slug' => $outlet->slug,
                    'address' => $outlet->address,
                    'timezone' => $outlet->timezone,
                    'timezone_short' => $outlet->timezoneShort(),
                    'qris_image_url' => $outlet->qrisImageUrl(),
                    'receipt_logo_url' => $outlet->receiptLogoUrl(),
                    'receipt_footer' => $outlet->receipt_footer,
                    'allow_discount' => (bool) ($outlet->allow_discount ?? true),
                    'max_discount_percent' => (int) ($outlet->max_discount_percent ?? 100),
                    'subscription_plan' => $outlet->subscription_plan,
                    'online_store_enabled' => (bool) ($outlet->online_store_enabled ?? false),
                ] : null,
                'low_stock_count' => $lowStockCount,
                'has_open_shift' => $hasOpenShift,
                'pending_online_orders_count' => $pendingOnlineOrdersCount,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
                'auth_alert' => fn () => $request->session()->get('auth_alert'),
            ],
            'timezones' => config('kasirkopi.timezones'),
        ];
    }
}
