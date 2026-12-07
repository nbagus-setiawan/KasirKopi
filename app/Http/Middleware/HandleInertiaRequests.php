<?php

namespace App\Http\Middleware;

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
                    'receipt_footer' => $outlet->receipt_footer,
                    'subscription_plan' => $outlet->subscription_plan,
                ] : null,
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
