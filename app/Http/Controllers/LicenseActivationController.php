<?php

namespace App\Http\Controllers;

use App\Models\Outlet;
use App\Services\LicenseActivationService;
use App\Support\OutletTime;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class LicenseActivationController extends Controller
{
    public function __construct(
        private readonly LicenseActivationService $licenseService,
    ) {}

    public function show(Request $request): Response|RedirectResponse
    {
        $user = $request->user();
        $outlet = $user?->outlet;

        if (! $user || ! $outlet) {
            return redirect()->route('login');
        }

        if ($user->isKasir()) {
            if ($outlet->hasActiveLicense()) {
                return redirect()->route('pos.index');
            }

            return redirect()
                ->route('login')
                ->with('warning', 'Lisensi outlet sedang menunggu aktivasi oleh pemilik.');
        }

        if ($outlet->hasActiveLicense()) {
            return redirect()->route('dashboard');
        }

        $licenses = config('kasirkopi.licenses', []);
        $licenseInfo = $licenses[$outlet->license_type] ?? $licenses[Outlet::LICENSE_OFFLINE_LIFETIME];
        $channels = array_values(config('kasirkopi.payment_channels', []));

        return Inertia::render('Auth/LicenseActivation', [
            'outletInfo' => $this->buildOutletPayload($user, $outlet),
            'licenseInfo' => $licenseInfo,
            'paymentChannels' => $channels,
        ]);
    }

    public function showVerify(Request $request): Response|RedirectResponse
    {
        $user = $request->user();
        $outlet = $user?->outlet;

        if (! $user || ! $outlet) {
            return redirect()->route('login');
        }

        if ($user->isKasir()) {
            return $outlet->hasActiveLicense()
                ? redirect()->route('pos.index')
                : redirect()->route('login')->with('warning', 'Lisensi outlet sedang menunggu aktivasi oleh pemilik.');
        }

        if ($outlet->hasActiveLicense()) {
            return redirect()->route('dashboard');
        }

        $licenses = config('kasirkopi.licenses', []);
        $licenseInfo = $licenses[$outlet->license_type] ?? $licenses[Outlet::LICENSE_OFFLINE_LIFETIME];

        return Inertia::render('Auth/LicenseVerification', [
            'outletInfo' => $this->buildOutletPayload($user, $outlet),
            'licenseInfo' => $licenseInfo,
        ]);
    }

    public function sendRequest(Request $request): RedirectResponse
    {
        $user = $request->user();
        $outlet = $user?->outlet;

        if (! $user || ! $outlet || ! $user->isOwner()) {
            return redirect()->route('login');
        }

        $allowedChannels = array_keys(config('kasirkopi.payment_channels', []));
        $proofRule = $outlet->activation_proof_path ? 'nullable' : 'required';

        $validated = $request->validate([
            'payment_channel' => ['required', Rule::in($allowedChannels)],
            'proof_image' => [$proofRule, 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'note' => ['nullable', 'string', 'max:255'],
        ], [
            'payment_channel.required' => 'Pilih metode pembayaran terlebih dahulu.',
            'payment_channel.in' => 'Pilih metode pembayaran yang tersedia.',
            'proof_image.required' => 'Unggah foto bukti transfer terlebih dahulu.',
            'proof_image.image' => 'Bukti transfer harus berupa gambar (JPG, PNG, atau WebP).',
            'proof_image.mimes' => 'Format gambar bukti transfer harus JPG, PNG, atau WebP.',
            'proof_image.max' => 'Ukuran gambar bukti transfer maksimal 2 MB.',
        ]);

        $proofPath = $outlet->activation_proof_path;
        if ($request->hasFile('proof_image')) {
            if ($proofPath && Storage::disk('public')->exists($proofPath)) {
                Storage::disk('public')->delete($proofPath);
            }
            $proofPath = $request->file('proof_image')->store('license-proofs', 'public');
        }

        $outlet->update([
            'activation_requested_at' => now('UTC'),
            'activation_payment_channel' => $validated['payment_channel'],
            'activation_proof_path' => $proofPath,
            'activation_request_note' => isset($validated['note']) && trim($validated['note']) !== ''
                ? trim($validated['note'])
                : null,
        ]);

        return redirect()
            ->route('license.activation.verify-page')
            ->with('success', 'Data & bukti transfer berhasil dikirim. Pengecekan dilakukan manual dan kode aktivasi akan dikirim ke email Anda.');
    }

    /**
     * @return array<string, mixed>
     */
    private function buildOutletPayload($user, Outlet $outlet): array
    {
        return [
            'name' => $outlet->name,
            'owner_name' => $user->name,
            'email' => $user->email,
            'license_type' => $outlet->license_type,
            'license_status' => $outlet->license_status,
            'licensed_device_id' => $outlet->licensed_device_id,
            'activation_requested_at_label' => $outlet->activation_requested_at
                ? OutletTime::toOutlet($outlet->activation_requested_at, $outlet->timezone)->translatedFormat('d M Y, H:i')
                : null,
            'activation_request_note' => $outlet->activation_request_note,
            'activation_payment_channel' => $outlet->activation_payment_channel,
            'activation_proof_url' => $outlet->activation_proof_path
                ? Storage::url($outlet->activation_proof_path)
                : null,
            'license_expires_at_label' => $outlet->license_expires_at
                ? OutletTime::toOutlet($outlet->license_expires_at, $outlet->timezone)->translatedFormat('d M Y')
                : null,
        ];
    }

    public function verifyCode(Request $request): RedirectResponse
    {
        $user = $request->user();
        $outlet = $user?->outlet;

        if (! $user || ! $outlet || ! $user->isOwner()) {
            return redirect()->route('login');
        }

        $validated = $request->validate([
            'activation_code' => ['required', 'string', 'min:4', 'max:20'],
            'device_id' => ['nullable', 'string', 'max:80'],
        ], [
            'activation_code.required' => 'Masukkan kode verifikasi dari Admin terlebih dahulu.',
        ]);

        $this->licenseService->activateByCode(
            $outlet,
            $validated['activation_code'],
            $validated['device_id'] ?? null,
        );

        return redirect()
            ->route('dashboard')
            ->with('success', 'Lisensi outlet berhasil diaktivasi. Selamat menggunakan KasirKopi!');
    }

    public function verifyLink(Request $request, string $token): RedirectResponse
    {
        $deviceId = $request->query('device_id');
        $this->licenseService->activateByToken($token, is_string($deviceId) ? $deviceId : null);

        if ($request->user()) {
            $targetRoute = $request->user()->isAdmin() ? 'admin.licenses.index' : 'dashboard';

            return redirect()
                ->route($targetRoute)
                ->with('success', 'Lisensi outlet berhasil diaktivasi melalui link verifikasi.');
        }

        return redirect()
            ->route('login')
            ->with('success', 'Lisensi outlet berhasil diaktivasi. Silakan masuk dengan akun pemilik Anda.');
    }
}
