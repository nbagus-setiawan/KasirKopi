<?php

use App\Http\Controllers\Admin\AdminLicenseController;
use App\Http\Controllers\AdminChatController;
use App\Http\Controllers\AdvancedReportController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\CashierAccountController;
use App\Http\Controllers\CostPriceController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ExportController;
use App\Http\Controllers\HelpCenterController;
use App\Http\Controllers\KdsController;
use App\Http\Controllers\LicenseActivationController;
use App\Http\Controllers\MemberController;
use App\Http\Controllers\MenuImportController;
use App\Http\Controllers\MenuManagementController;
use App\Http\Controllers\OutletSettingController;
use App\Http\Controllers\PosController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\ShiftController;
use App\Http\Controllers\StockController;
use App\Http\Controllers\SubscriptionPaymentController;
use App\Http\Controllers\TransactionHistoryController;
use App\Http\Controllers\VoucherController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Landing');
})->name('home');

// Link aktivasi lisensi dari Admin (dapat dibuka langsung)
Route::get('/aktivasi-lisensi/verifikasi/{token}', [LicenseActivationController::class, 'verifyLink'])
    ->name('license.activation.verify-link');

// Pembayaran & Perpanjangan Lisensi Outlet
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

    // Halaman Menunggu Aktivasi & Verifikasi Kode (2 Halaman Terpisah)
    Route::get('/aktivasi-lisensi', [LicenseActivationController::class, 'show'])->name('license.activation.show');
    Route::get('/aktivasi-lisensi/verifikasi', [LicenseActivationController::class, 'showVerify'])->name('license.activation.verify-page');
    Route::post('/aktivasi-lisensi/kirim-permintaan', [LicenseActivationController::class, 'sendRequest'])->name('license.activation.send-request');
    Route::post('/aktivasi-lisensi/verifikasi-kode', [LicenseActivationController::class, 'verifyCode'])->name('license.activation.verify-code');

    // Panel Admin: Verifikasi & Penerbitan Kode Aktivasi Lisensi
    Route::middleware('role:admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/lisensi', [AdminLicenseController::class, 'index'])->name('licenses.index');
        Route::post('/lisensi/{outlet}/terbitkan', [AdminLicenseController::class, 'issue'])->name('licenses.issue');
    });

    // Akses bersama Owner & Kasir (wajib lisensi aktif)
    Route::middleware(['role:owner,kasir', 'plan:active'])->group(function () {
        Route::get('/kasir', [PosController::class, 'index'])->name('pos.index');
        Route::get('/kasir/pembayaran', [PosController::class, 'checkout'])->name('pos.checkout');
        Route::post('/kasir/transaksi', [PosController::class, 'store'])->name('pos.store');
        Route::get('/struk/{transaction}', [PosController::class, 'receipt'])->name('receipt.show');
        Route::get('/riwayat', [TransactionHistoryController::class, 'index'])->name('transactions.index');
        Route::post('/riwayat/{transaction}/lunasi', [TransactionHistoryController::class, 'settleDebt'])->name('transactions.settle');

        // Pusat Bantuan: FAQ & Kirim Masukan
        Route::get('/bantuan', [HelpCenterController::class, 'index'])->name('help.index');
        Route::post('/bantuan/masukan', [HelpCenterController::class, 'storeFeedback'])->name('help.feedback.store');

        // Shift Kasir
        Route::get('/shift', [ShiftController::class, 'index'])->name('shifts.index');
        Route::post('/shift/buka', [ShiftController::class, 'open'])->name('shifts.open');
        Route::post('/shift/{shift}/tutup', [ShiftController::class, 'close'])->name('shifts.close');

        // Member/Poin, Cek Voucher POS, Kitchen Display (KDS)
        Route::get('/member', [MemberController::class, 'index'])->name('members.index');
        Route::get('/member/cari', [MemberController::class, 'lookup'])->name('members.lookup');
        Route::post('/member', [MemberController::class, 'store'])->name('members.store');
        Route::get('/member/{member}/riwayat', [MemberController::class, 'history'])->name('members.history');

        Route::post('/voucher/cek', [VoucherController::class, 'check'])->name('vouchers.check');

        Route::get('/kds', [KdsController::class, 'index'])->name('kds.index');
        Route::get('/kds/antrean', [KdsController::class, 'queue'])->name('kds.queue');
        Route::post('/kds/{transaction}/status', [KdsController::class, 'updateStatus'])->name('kds.status');
    });

    // Khusus Owner
    Route::middleware('role:owner')->group(function () {
        // Info Lisensi & Langganan Outlet (tetap dapat diakses meski expired)
        Route::get('/paket-langganan', [SubscriptionPaymentController::class, 'manage'])->name('subscription.manage');

        Route::middleware('plan:active')->group(function () {
            Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
            Route::post('/riwayat/{transaction}/void', [TransactionHistoryController::class, 'void'])->name('transactions.void');
            Route::get('/laporan', [ReportController::class, 'daily'])->name('reports.index');

            // Ekspor Data & Impor Menu
            Route::get('/ekspor', [ExportController::class, 'index'])->name('exports.index');
            Route::get('/ekspor/unduh', [ExportController::class, 'download'])->name('exports.download');

            Route::get('/menu/impor', [MenuImportController::class, 'index'])->name('menus.import.index');
            Route::get('/menu/impor/template/{format}', [MenuImportController::class, 'downloadTemplate'])->name('menus.import.template');
            Route::post('/menu/impor/pratinjau', [MenuImportController::class, 'preview'])->name('menus.import.preview');
            Route::post('/menu/impor/simpan', [MenuImportController::class, 'store'])->name('menus.import.store');

            // Member/Poin, Harga Modal (HPP), Laporan Lengkap/Profit, Voucher & Promo
            Route::patch('/member/pengaturan-poin', [MemberController::class, 'updateSettings'])->name('members.settings.update');
            Route::patch('/member/{member}', [MemberController::class, 'update'])->name('members.update');
            Route::post('/member/{member}/poin', [MemberController::class, 'adjustPoints'])->name('members.points.adjust');

            Route::get('/hpp', [CostPriceController::class, 'index'])->name('hpp.index');
            Route::patch('/hpp/{menu}', [CostPriceController::class, 'update'])->name('hpp.update');
            Route::post('/hpp/simpan-massal', [CostPriceController::class, 'bulkUpdate'])->name('hpp.bulk');

            Route::get('/laporan/lengkap', [AdvancedReportController::class, 'index'])->name('reports.advanced');

            Route::get('/voucher', [VoucherController::class, 'index'])->name('vouchers.index');
            Route::post('/voucher', [VoucherController::class, 'store'])->name('vouchers.store');
            Route::patch('/voucher/{voucher}', [VoucherController::class, 'update'])->name('vouchers.update');
            Route::patch('/voucher/{voucher}/status', [VoucherController::class, 'toggle'])->name('vouchers.toggle');
            Route::delete('/voucher/{voucher}', [VoucherController::class, 'destroy'])->name('vouchers.destroy');

            // Chat Admin (khusus Lisensi Langganan)
            Route::middleware('plan:admin_chat')->group(function () {
                Route::get('/chat-admin', [AdminChatController::class, 'index'])->name('chat.index');
                Route::post('/chat-admin', [AdminChatController::class, 'storeThread'])->name('chat.threads.store');
                Route::get('/chat-admin/{thread}/pesan', [AdminChatController::class, 'messages'])->name('chat.messages.index');
                Route::post('/chat-admin/{thread}/pesan', [AdminChatController::class, 'sendMessage'])->name('chat.messages.store');
                Route::patch('/chat-admin/{thread}/status', [AdminChatController::class, 'updateStatus'])->name('chat.threads.status');
            });

            // Kelola Akun Kasir (khusus Lisensi Langganan, maks 10 kasir)
            Route::middleware('plan:cashiers')->group(function () {
                Route::get('/kasir-akun', [CashierAccountController::class, 'index'])->name('cashiers.index');
                Route::post('/kasir-akun', [CashierAccountController::class, 'store'])->name('cashiers.store');
                Route::patch('/kasir-akun/{cashier}/status', [CashierAccountController::class, 'toggleStatus'])->name('cashiers.toggle');
                Route::patch('/kasir-akun/{cashier}/reset-kredensial', [CashierAccountController::class, 'resetCredentials'])->name('cashiers.reset');
            });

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
});
