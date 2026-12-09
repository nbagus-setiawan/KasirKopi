<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureSubscriptionPlan
{
    private const PLAN_LABELS = [
        'pemula' => 'Pemula',
        'starter' => 'Starter',
        'bisnis' => 'Bisnis',
    ];

    /**
     * Memastikan outlet pengguna memiliki paket langganan minimal sesuai kebutuhan fitur.
     */
    public function handle(Request $request, Closure $next, string $requiredPlan): Response
    {
        $user = $request->user();
        $outlet = $user?->outlet;

        if (! $user || ! $outlet) {
            return redirect()->route('login');
        }

        if (! $outlet->hasPlanAtLeast($requiredPlan)) {
            $planLabel = self::PLAN_LABELS[strtolower($requiredPlan)] ?? ucfirst($requiredPlan);

            if ($request->expectsJson()) {
                return response()->json([
                    'message' => "Fitur ini membutuhkan Paket {$planLabel}. Silakan upgrade paket outlet Anda.",
                ], 403);
            }

            if ($user->isKasir()) {
                return redirect()
                    ->route('pos.index')
                    ->with('warning', "Fitur ini tersedia mulai Paket {$planLabel}. Hubungi pemilik outlet untuk upgrade paket.");
            }

            return redirect()
                ->route('subscription.manage')
                ->with('warning', "Fitur ini tersedia mulai Paket {$planLabel}. Silakan upgrade paket outlet Anda untuk menggunakannya.");
        }

        return $next($request);
    }
}
