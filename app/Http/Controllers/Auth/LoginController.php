<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Services\AuthService;
use App\Services\LicenseActivationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class LoginController extends Controller
{
    public function __construct(
        private readonly AuthService $authService,
        private readonly LicenseActivationService $licenseService,
    ) {}

    public function show(): Response
    {
        return Inertia::render('Auth/Login');
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'remember' => ['nullable', 'boolean'],
            'device_id' => ['nullable', 'string', 'max:80'],
        ], [
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'password.required' => 'Password wajib diisi.',
        ]);

        $result = $this->authService->attemptWebLogin($validated['email'], $validated['password']);

        if ($result['status'] === 'invalid_user') {
            return back()
                ->withInput($request->only('email', 'remember'))
                ->withErrors(['email' => 'Email atau password tidak sesuai.']);
        }

        if ($result['status'] === 'inactive') {
            return back()
                ->withInput($request->only('email', 'remember'))
                ->with('error', 'Akun Anda sedang dinonaktifkan. Hubungi pemilik outlet.');
        }

        if ($result['status'] === 'locked' || $result['status'] === 'wrong_password') {
            return back()
                ->withInput($request->only('email', 'remember'))
                ->with('auth_alert', [
                    'attempts' => $result['attempts'],
                    'remaining_attempts' => $result['remaining_attempts'],
                    'locked_seconds' => $result['locked_seconds'],
                    'email' => mb_strtolower(trim($validated['email'])),
                ]);
        }

        $user = $result['user'];
        $outlet = $user->outlet;

        // Validasi penguncian ID Perangkat untuk lisensi Bayar Sekali (1 Pemilik)
        if ($outlet && $outlet->hasActiveLicense() && ! $this->licenseService->matchesRegisteredDevice($outlet, $validated['device_id'] ?? null)) {
            return back()
                ->withInput($request->only('email', 'remember'))
                ->withErrors([
                    'email' => 'Lisensi Bayar Sekali hanya berlaku pada perangkat yang sudah diaktivasi. Hubungi Admin jika ingin memindahkan perangkat.',
                ]);
        }

        Auth::login($user, (bool) ($validated['remember'] ?? false));
        $request->session()->regenerate();

        if ($outlet && ! $outlet->hasActiveLicense()) {
            if ($user->isOwner()) {
                return redirect()->route('license.activation.show');
            }

            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return back()->with('warning', 'Lisensi outlet sedang menunggu aktivasi atau perpanjangan oleh pemilik.');
        }

        $targetRoute = $user->isAdmin()
            ? 'admin.licenses.index'
            : ($user->isOwner() ? 'dashboard' : 'pos.index');

        return redirect()->intended(route($targetRoute));
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login')->with('success', 'Anda telah keluar dari akun.');
    }
}
