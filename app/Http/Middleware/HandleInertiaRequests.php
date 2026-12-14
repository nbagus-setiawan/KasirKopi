<?php

namespace App\Http\Middleware;

use App\Models\CashierShift;
use App\Support\OutletTime;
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
        if ($user && $outlet && $outlet->hasActiveLicense()) {
            $hasOpenShift = CashierShift::query()
                ->where('outlet_id', $outlet->id)
                ->where('user_id', $user->id)
                ->where('status', CashierShift::STATUS_OPEN)
                ->exists();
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
                    'points_earn_amount' => (int) ($outlet->points_earn_amount ?? 10000),
                    'point_redeem_value' => (int) ($outlet->point_redeem_value ?? 500),
                    'subscription_plan' => $outlet->hasActiveLicense() ? 'bisnis' : ($outlet->subscription_plan ?: 'pemula'),
                    'license_type' => $outlet->license_type ?: 'offline_lifetime',
                    'license_status' => $outlet->license_status ?: 'active',
                    'has_active_license' => $outlet->hasActiveLicense(),
                    'licensed_device_id' => $outlet->licensed_device_id,
                    'max_cashiers' => $outlet->maxCashierLimit(),
                    'allows_cashiers' => $outlet->allowsCashiers(),
                    'allows_admin_chat' => $outlet->allowsAdminChat(),
                    'license_expires_at_label' => $outlet->license_expires_at
                        ? OutletTime::toOutlet($outlet->license_expires_at, $outlet->timezone)->translatedFormat('d M Y')
                        : null,
                ] : null,
                'low_stock_count' => $lowStockCount,
                'has_open_shift' => $hasOpenShift,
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
