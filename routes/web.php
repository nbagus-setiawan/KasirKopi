<?php

use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\CashierAccountController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ExportController;
use App\Http\Controllers\HelpCenterController;
use App\Http\Controllers\MenuImportController;
use App\Http\Controllers\MenuManagementController;
use App\Http\Controllers\OnlineStoreController;
use App\Http\Controllers\OutletSettingController;
use App\Http\Controllers\PosController;
use App\Http\Controllers\PublicStorefrontController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\ShiftController;
use App\Http\Controllers\StockController;
use App\Http\Controllers\SubscriptionPaymentController;
use App\Http\Controllers\TransactionHistoryController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Landing');
})->name('home');

// Pembayaran & Upgrade Paket Starter / Bisnis (dapat diakses pengunjung baru maupun Owner yang sudah login)
Route::get('/paket/bayar', [SubscriptionPaymentController::class, 'showCheckout'])->name('subscription.checkout');
Route::post('/paket/bayar', [SubscriptionPaymentController::class, 'store'])->name('subscription.store');
Route::get('/paket/status/{invoice}', [SubscriptionPaymentController::class, 'showStatus'])->name('subscription.status');
Route::get('/paket/status/{invoice}/cek', [SubscriptionPaymentController::class, 'checkStatus'])->name('subscription.status.check');
Route::get('/aktivasi-akun/{invoice}', [SubscriptionPaymentController::class, 'showActivation'])
    ->middleware('signed')
    ->name('subscription.activate');
Route::post('/aktivasi-akun/{invoice}', [SubscriptionPaymentController::class, 'completeActivation'])
    ->middleware('signed')
    ->name('subscription.activate.store');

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
        Route::get('/kasir/pembayaran', [PosController::class, 'checkout'])->name('pos.checkout');
        Route::post('/kasir/transaksi', [PosController::class, 'store'])->name('pos.store');
        Route::get('/struk/{transaction}', [PosController::class, 'receipt'])->name('receipt.show');
        Route::get('/riwayat', [TransactionHistoryController::class, 'index'])->name('transactions.index');
        Route::post('/riwayat/{transaction}/lunasi', [TransactionHistoryController::class, 'settleDebt'])->name('transactions.settle');

        // Pusat Bantuan: FAQ & Kirim Masukan (Semua Paket)
        Route::get('/bantuan', [HelpCenterController::class, 'index'])->name('help.index');
        Route::post('/bantuan/masukan', [HelpCenterController::class, 'storeFeedback'])->name('help.feedback.store');

        // Shift Kasir & Pesanan Antar Online (Paket Starter & Bisnis)
        Route::middleware('plan:starter')->group(function () {
            Route::get('/shift', [ShiftController::class, 'index'])->name('shifts.index');
            Route::post('/shift/buka', [ShiftController::class, 'open'])->name('shifts.open');
            Route::post('/shift/{shift}/tutup', [ShiftController::class, 'close'])->name('shifts.close');

            Route::get('/toko-online', [OnlineStoreController::class, 'index'])->name('online-store.index');
            Route::post('/toko-online/pesanan/{order}/status', [OnlineStoreController::class, 'updateOrderStatus'])->name('online-store.orders.status');
        });
    });

    // Khusus Owner
    Route::middleware('role:owner')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
        Route::post('/riwayat/{transaction}/void', [TransactionHistoryController::class, 'void'])->name('transactions.void');
        Route::get('/laporan', [ReportController::class, 'daily'])->name('reports.index');

        // Fitur Paket Starter & Bisnis: Ekspor Data, Impor Menu, & Pengaturan Toko Online
        Route::middleware('plan:starter')->group(function () {
            Route::get('/ekspor', [ExportController::class, 'index'])->name('exports.index');
            Route::get('/ekspor/unduh', [ExportController::class, 'download'])->name('exports.download');

            Route::get('/menu/impor', [MenuImportController::class, 'index'])->name('menus.import.index');
            Route::get('/menu/impor/template/{format}', [MenuImportController::class, 'downloadTemplate'])->name('menus.import.template');
            Route::post('/menu/impor/pratinjau', [MenuImportController::class, 'preview'])->name('menus.import.preview');
            Route::post('/menu/impor/simpan', [MenuImportController::class, 'store'])->name('menus.import.store');

            Route::patch('/toko-online/status', [OnlineStoreController::class, 'toggleStatus'])->name('online-store.status.toggle');
            Route::patch('/toko-online/pengaturan', [OnlineStoreController::class, 'updateSettings'])->name('online-store.settings.update');
            Route::patch('/toko-online/lokasi', [OnlineStoreController::class, 'updateLocation'])->name('online-store.location.update');
            Route::post('/toko-online/zona', [OnlineStoreController::class, 'storeZone'])->name('online-store.zones.store');
            Route::patch('/toko-online/zona/{zone}', [OnlineStoreController::class, 'updateZone'])->name('online-store.zones.update');
            Route::post('/toko-online/zona/deteksi', [OnlineStoreController::class, 'discoverZones'])->name('online-store.zones.discover');
            Route::post('/toko-online/zona/simpan-banyak', [OnlineStoreController::class, 'bulkStoreZones'])->name('online-store.zones.bulk-store');
            Route::delete('/toko-online/zona/{zone}', [OnlineStoreController::class, 'destroyZone'])->name('online-store.zones.destroy');
            Route::get('/toko-online/cari-lokasi', [OnlineStoreController::class, 'geocode'])->name('online-store.geocode');
            Route::get('/toko-online/alamat-koordinat', [OnlineStoreController::class, 'reverseGeocode'])->name('online-store.reverse-geocode');
        });

        // Kelola Akun Kasir
        Route::get('/kasir-akun', [CashierAccountController::class, 'index'])->name('cashiers.index');
        Route::post('/kasir-akun', [CashierAccountController::class, 'store'])->name('cashiers.store');
        Route::patch('/kasir-akun/{cashier}/status', [CashierAccountController::class, 'toggleStatus'])->name('cashiers.toggle');
        Route::patch('/kasir-akun/{cashier}/reset-kredensial', [CashierAccountController::class, 'resetCredentials'])->name('cashiers.reset');

        // Paket & Langganan Outlet
        Route::get('/paket-langganan', [SubscriptionPaymentController::class, 'manage'])->name('subscription.manage');

        // Kelola Menu & Kategori
        Route::get('/menu', [MenuManagementController::class, 'index'])->name('menus.index');
        Route::post('/kategori', [MenuManagementController::class, 'storeCategory'])->name('categories.store');
        Route::patch('/kategori/{category}', [MenuManagementController::class, 'updateCategory'])->name('categories.update');
        Route::delete('/kategori/{category}', [MenuManagementController::class, 'destroyCategory'])->name('categories.destroy');
        Route::post('/menu', [MenuManagementController::class, 'storeMenu'])->name('menus.store');
        Route::patch('/menu/{menu}', [MenuManagementController::class, 'updateMenu'])->name('menus.update');
        Route::patch('/menu/{menu}/status', [MenuManagementController::class, 'toggleMenu'])->name('menus.toggle');
        Route::delete('/menu/{menu}', [MenuManagementController::class, 'destroyMenu'])->name('menus.destroy');

        // Kelola Stok Produk (Opsional)
        Route::get('/stok', [StockController::class, 'index'])->name('stock.index');
        Route::patch('/stok/{menu}', [StockController::class, 'update'])->name('stock.update');
        Route::post('/stok/{menu}/tambah', [StockController::class, 'restock'])->name('stock.restock');

        // Pengaturan Outlet
        Route::get('/pengaturan', [OutletSettingController::class, 'index'])->name('settings.index');
        Route::patch('/pengaturan/profil', [OutletSettingController::class, 'updateProfile'])->name('settings.profile.update');
        Route::post('/pengaturan/qris', [OutletSettingController::class, 'uploadQris'])->name('settings.qris.upload');
        Route::delete('/pengaturan/qris', [OutletSettingController::class, 'destroyQris'])->name('settings.qris.destroy');
        Route::post('/pengaturan/logo', [OutletSettingController::class, 'uploadLogo'])->name('settings.logo.upload');
        Route::delete('/pengaturan/logo', [OutletSettingController::class, 'destroyLogo'])->name('settings.logo.destroy');
        Route::post('/pengaturan/rekening', [OutletSettingController::class, 'storePaymentAccount'])->name('settings.accounts.store');
        Route::patch('/pengaturan/rekening/{account}', [OutletSettingController::class, 'updatePaymentAccount'])->name('settings.accounts.update');
        Route::patch('/pengaturan/rekening/{account}/status', [OutletSettingController::class, 'togglePaymentAccount'])->name('settings.accounts.toggle');
        Route::delete('/pengaturan/rekening/{account}', [OutletSettingController::class, 'destroyPaymentAccount'])->name('settings.accounts.destroy');
    });
});

// Halaman Toko Online Publik per Outlet (Bagian 9 & 14 PRD — diletakkan paling bawah agar tidak bentrok dengan rute sistem)
Route::get('/{outletSlug}', [PublicStorefrontController::class, 'show'])
    ->where('outletSlug', '[a-z0-9-]+')
    ->name('storefront.show');
Route::get('/{outletSlug}/cari-lokasi', [PublicStorefrontController::class, 'geocode'])
    ->where('outletSlug', '[a-z0-9-]+')
    ->name('storefront.geocode');
Route::get('/{outletSlug}/alamat-koordinat', [PublicStorefrontController::class, 'reverseGeocode'])
    ->where('outletSlug', '[a-z0-9-]+')
    ->name('storefront.reverse-geocode');
Route::post('/{outletSlug}/pesan', [PublicStorefrontController::class, 'storeOrder'])
    ->where('outletSlug', '[a-z0-9-]+')
    ->name('storefront.order');
Route::get('/{outletSlug}/pesanan/{orderCode}', [PublicStorefrontController::class, 'showOrderStatus'])
    ->where('outletSlug', '[a-z0-9-]+')
    ->name('storefront.order.status');
Route::get('/{outletSlug}/pesanan/{orderCode}/cek', [PublicStorefrontController::class, 'checkOrderStatus'])
    ->where('outletSlug', '[a-z0-9-]+')
    ->name('storefront.order.status.check');
