<?php

use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\CashierAccountController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\PosController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function (Request $request) {
    if ($request->user()) {
        return redirect()->route($request->user()->isOwner() ? 'dashboard' : 'pos.index');
    }

    return redirect()->route('login');
})->name('home');

Route::middleware('guest')->group(function () {
    Route::get('/masuk', [LoginController::class, 'show'])->name('login');
    Route::post('/masuk', [LoginController::class, 'store'])->name('login.store');

    Route::get('/daftar', [RegisterController::class, 'show'])->name('register');
    Route::post('/daftar', [RegisterController::class, 'store'])->name('register.store');

    Route::get('/lupa-password', [PasswordResetController::class, 'showForgot'])->name('password.forgot');
    Route::post('/lupa-password', [PasswordResetController::class, 'sendOtp'])->name('password.otp.send');

    Route::get('/reset-password', [PasswordResetController::class, 'showReset'])->name('password.reset.form');
    Route::post('/reset-password', [PasswordResetController::class, 'reset'])->name('password.reset.store');
});

Route::middleware('auth')->group(function () {
    Route::post('/keluar', [LoginController::class, 'destroy'])->name('logout');

    // Akses bersama Owner & Kasir
    Route::middleware('role:owner,kasir')->group(function () {
        Route::get('/kasir', [PosController::class, 'index'])->name('pos.index');
        Route::get('/riwayat', fn () => Inertia::render('ComingStage', [
            'title' => 'Riwayat Transaksi',
            'subtitle' => 'Daftar transaksi dan pembatalan (void) akan diaktifkan pada Tahap E.',
            'stageLabel' => 'Tahap E · Struk & Riwayat',
        ]))->name('transactions.index');
    });

    // Khusus Owner
    Route::middleware('role:owner')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

        Route::get('/kasir-akun', [CashierAccountController::class, 'index'])->name('cashiers.index');
        Route::post('/kasir-akun', [CashierAccountController::class, 'store'])->name('cashiers.store');
        Route::patch('/kasir-akun/{cashier}/status', [CashierAccountController::class, 'toggleStatus'])->name('cashiers.toggle');
        Route::patch('/kasir-akun/{cashier}/reset-kredensial', [CashierAccountController::class, 'resetCredentials'])->name('cashiers.reset');

        Route::get('/menu', fn () => Inertia::render('ComingStage', [
            'title' => 'Menu & Kategori',
            'subtitle' => 'Pengelolaan kategori dan daftar menu akan diaktifkan pada Tahap C.',
            'stageLabel' => 'Tahap C · Menu & Pengaturan',
        ]))->name('menus.index');

        Route::get('/pengaturan', fn () => Inertia::render('ComingStage', [
            'title' => 'Pengaturan Outlet',
            'subtitle' => 'Profil outlet, QRIS statis, dan rekening transfer akan diaktifkan pada Tahap C.',
            'stageLabel' => 'Tahap C · Menu & Pengaturan',
        ]))->name('settings.index');

        Route::get('/laporan', fn () => Inertia::render('ComingStage', [
            'title' => 'Laporan Harian',
            'subtitle' => 'Ringkasan laporan omzet harian dan 5 menu terlaris akan diaktifkan pada Tahap F.',
            'stageLabel' => 'Tahap F · Laporan Harian',
        ]))->name('reports.index');
    });
});
