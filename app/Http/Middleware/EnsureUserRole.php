<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserRole
{
    /**
     * Memastikan hanya peran tertentu (mis. owner / kasir) yang dapat mengakses rute.
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return redirect()->route('login');
        }

        if (! $user->is_active) {
            auth()->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')->with('error', 'Akun Anda sedang dinonaktifkan. Hubungi pemilik outlet.');
        }

        if (! in_array($user->role, $roles, true)) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => 'Anda tidak memiliki izin untuk mengakses halaman atau tindakan ini.',
                ], 403);
            }

            return redirect()
                ->route($user->isKasir() ? 'pos.index' : 'dashboard')
                ->with('warning', 'Akses terbatas. Fitur ini hanya tersedia untuk pemilik outlet.');
        }

        return $next($request);
    }
}
