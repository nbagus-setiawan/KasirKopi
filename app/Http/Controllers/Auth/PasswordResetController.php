<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Services\AuthService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PasswordResetController extends Controller
{
    public function __construct(private readonly AuthService $authService) {}

    public function showForgot(Request $request): Response
    {
        return Inertia::render('Auth/ForgotPassword', [
            'prefilledEmail' => (string) $request->query('email', ''),
        ]);
    }

    public function sendOtp(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
        ], [
            'email.required' => 'Masukkan alamat email akun Anda.',
            'email.email' => 'Format alamat email tidak valid.',
        ]);

        $this->authService->sendPasswordResetOtp($validated['email']);

        return redirect()
            ->route('password.reset.form', ['email' => mb_strtolower(trim($validated['email']))])
            ->with('success', 'Kode OTP 6 digit telah dikirim ke alamat email Anda.');
    }

    public function showReset(Request $request): Response
    {
        return Inertia::render('Auth/ResetPassword', [
            'email' => (string) $request->query('email', ''),
        ]);
    }

    public function reset(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'otp' => ['required', 'digits:6'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ], [
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'otp.required' => 'Kode OTP 6 digit wajib diisi.',
            'otp.digits' => 'Kode OTP harus terdiri dari 6 angka.',
            'password.required' => 'Password baru wajib diisi.',
            'password.min' => 'Password baru minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi password baru tidak cocok.',
        ]);

        $this->authService->resetPasswordWithOtp(
            $validated['email'],
            $validated['otp'],
            $validated['password'],
        );

        return redirect()
            ->route('login')
            ->with('success', 'Password berhasil diperbarui. Silakan masuk menggunakan password baru.');
    }
}
