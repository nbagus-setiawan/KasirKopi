<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureSubscriptionPlan
{
    /**
     * Memastikan outlet memiliki lisensi aktif dan memenuhi hak fitur (seperti kasir/chat admin).
     */
    public function handle(Request $request, Closure $next, string $requirement = 'active'): Response
    {
        $user = $request->user();
        $outlet = $user?->outlet;

        if (! $user || ! $outlet) {
            return redirect()->route('login');
        }

        if (! $outlet->hasActiveLicense()) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => 'Lisensi outlet belum aktif atau masa berlakunya sudah berakhir.',
                ], 403);
            }

            if ($user->isKasir()) {
                return redirect()
                    ->route('login')
                    ->with('warning', 'Lisensi outlet sedang menunggu aktivasi atau perpanjangan oleh pemilik.');
            }

            return redirect()
                ->route('license.activation.show')
                ->with('warning', 'Aktivasi lisensi outlet diperlukan sebelum menggunakan fitur ini.');
        }

        if (! $outlet->hasPlanAtLeast($requirement)) {
            $msg = 'Fitur ini hanya tersedia pada lisensi Langganan (1 Pemilik + 10 Kasir).';

            if ($request->expectsJson()) {
                return response()->json(['message' => $msg], 403);
            }

            return redirect()
                ->route('subscription.manage')
                ->with('warning', $msg);
        }

        return $next($request);
    }
}
