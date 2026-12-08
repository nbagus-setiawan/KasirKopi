<?php

namespace App\Http\Controllers;

use App\Models\OutletPaymentAccount;
use App\Services\OutletSettingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class OutletSettingController extends Controller
{
    public function __construct(private readonly OutletSettingService $settingService) {}

    public function index(Request $request): Response
    {
        $outlet = $request->user()->outlet;
        $accounts = $this->settingService->listPaymentAccounts($outlet)->map(fn (OutletPaymentAccount $acc) => [
            'id' => $acc->id,
            'provider_name' => $acc->provider_name,
            'account_number' => $acc->account_number,
            'account_holder' => $acc->account_holder,
            'is_active' => $acc->is_active,
        ]);

        return Inertia::render('Owner/Settings/Index', [
            'paymentAccounts' => $accounts,
        ]);
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        $allowedTimezones = array_keys(config('kasirkopi.timezones', []));

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'address' => ['required', 'string', 'max:500'],
            'timezone' => ['required', 'string', Rule::in($allowedTimezones)],
            'receipt_footer' => ['nullable', 'string', 'max:255'],
            'allow_discount' => ['nullable', 'boolean'],
            'max_discount_percent' => ['nullable', 'integer', 'min:0', 'max:100'],
        ], [
            'name.required' => 'Nama outlet wajib diisi.',
            'address.required' => 'Alamat outlet wajib diisi.',
            'timezone.in' => 'Pilih zona waktu yang tersedia.',
            'receipt_footer.max' => 'Teks ucapan struk maksimal 255 karakter.',
            'max_discount_percent.min' => 'Batas diskon minimal 0%.',
            'max_discount_percent.max' => 'Batas diskon maksimal 100%.',
        ]);

        $this->settingService->updateProfile($request->user()->outlet, $validated);

        return back()->with('success', 'Profil outlet dan aturan diskon berhasil diperbarui.');
    }

    public function uploadQris(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'qris_image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ], [
            'qris_image.required' => 'Pilih file gambar QRIS terlebih dahulu.',
            'qris_image.uploaded' => 'Gambar QRIS gagal diunggah karena ukurannya terlalu besar. Pastikan ukuran maksimal 2 MB.',
            'qris_image.image' => 'File yang diunggah harus berupa gambar.',
            'qris_image.mimes' => 'Format gambar QRIS yang didukung: JPG, PNG, atau WebP.',
            'qris_image.max' => 'Ukuran gambar QRIS maksimal 2 MB.',
        ]);

        $this->settingService->uploadQrisImage($request->user()->outlet, $validated['qris_image']);

        return back()->with('success', 'Gambar QRIS statis outlet berhasil diperbarui.');
    }

    public function destroyQris(Request $request): RedirectResponse
    {
        $this->settingService->deleteQrisImage($request->user()->outlet);

        return back()->with('success', 'Gambar QRIS statis outlet berhasil dihapus.');
    }

    public function uploadLogo(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'receipt_logo' => ['required', 'image', 'mimes:png', 'max:5120'],
        ], [
            'receipt_logo.required' => 'Pilih file logo struk berformat PNG terlebih dahulu.',
            'receipt_logo.uploaded' => 'Logo struk gagal diunggah. Pastikan file berformat PNG dengan ukuran maksimal 5 MB.',
            'receipt_logo.image' => 'File logo yang diunggah harus berupa gambar PNG.',
            'receipt_logo.mimes' => 'Logo struk wajib menggunakan format PNG (.png).',
            'receipt_logo.max' => 'Ukuran logo struk maksimal 5 MB.',
        ]);

        $this->settingService->uploadReceiptLogo($request->user()->outlet, $validated['receipt_logo']);

        return back()->with('success', 'Logo struk outlet berhasil diperbarui.');
    }

    public function destroyLogo(Request $request): RedirectResponse
    {
        $this->settingService->deleteReceiptLogo($request->user()->outlet);

        return back()->with('success', 'Logo struk outlet berhasil dihapus.');
    }

    public function storePaymentAccount(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'provider_name' => ['required', 'string', 'max:80'],
            'account_number' => ['required', 'string', 'max:60'],
            'account_holder' => ['required', 'string', 'max:120'],
        ], [
            'provider_name.required' => 'Nama bank atau e-wallet wajib diisi.',
            'account_number.required' => 'Nomor rekening atau nomor HP tujuan wajib diisi.',
            'account_holder.required' => 'Nama pemilik rekening wajib diisi.',
        ]);

        $this->settingService->createPaymentAccount($request->user()->outlet, $validated);

        return back()->with('success', 'Rekening tujuan transfer berhasil ditambahkan.');
    }

    public function updatePaymentAccount(Request $request, OutletPaymentAccount $account): RedirectResponse
    {
        $validated = $request->validate([
            'provider_name' => ['required', 'string', 'max:80'],
            'account_number' => ['required', 'string', 'max:60'],
            'account_holder' => ['required', 'string', 'max:120'],
        ], [
            'provider_name.required' => 'Nama bank atau e-wallet wajib diisi.',
            'account_number.required' => 'Nomor rekening atau nomor HP tujuan wajib diisi.',
            'account_holder.required' => 'Nama pemilik rekening wajib diisi.',
        ]);

        $this->settingService->updatePaymentAccount($request->user()->outlet, $account, $validated);

        return back()->with('success', 'Detail rekening tujuan berhasil diperbarui.');
    }

    public function togglePaymentAccount(Request $request, OutletPaymentAccount $account): RedirectResponse
    {
        $updated = $this->settingService->togglePaymentAccount($request->user()->outlet, $account);

        $label = $updated->is_active ? 'diaktifkan' : 'dinonaktifkan';

        return back()->with('success', "Rekening {$updated->provider_name} berhasil {$label}.");
    }

    public function destroyPaymentAccount(Request $request, OutletPaymentAccount $account): RedirectResponse
    {
        $provider = $account->provider_name;
        $this->settingService->deletePaymentAccount($request->user()->outlet, $account);

        return back()->with('success', "Rekening {$provider} berhasil dihapus.");
    }
}
