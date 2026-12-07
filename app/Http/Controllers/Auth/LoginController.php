<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Services\AuthService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class LoginController extends Controller
{
    public function __construct(private readonly AuthService $authService) {}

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

        Auth::login($result['user'], (bool) ($validated['remember'] ?? false));
        $request->session()->regenerate();

        $targetRoute = $result['user']->isOwner() ? 'dashboard' : 'pos.index';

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
