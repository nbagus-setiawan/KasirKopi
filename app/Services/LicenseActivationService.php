<?php

namespace App\Services;

use App\Models\Outlet;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LicenseActivationService
{
    public function normalizeDeviceId(?string $raw): string
    {
        $clean = preg_replace('/[^A-Za-z0-9_-]/', '', strtoupper(trim((string) $raw))) ?? '';

        return mb_substr($clean, 0, 80);
    }

    /**
     * Terbitkan kode verifikasi 8 karakter dan link aktivasi unik dari Admin untuk outlet.
     *
     * @return array{code: string, token: string, activation_url: string, expires_at_iso: string}
     */
    public function issueActivationForOutlet(Outlet $outlet, int $validDays = 7): array
    {
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $code = '';
        for ($i = 0; $i < 8; $i++) {
            $code .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }

        $token = Str::random(64);
        $expiresAt = now('UTC')->addDays(max(1, $validDays));

        $outlet->forceFill([
            'activation_code_hash' => Hash::make($code),
            'activation_code_expires_at' => $expiresAt,
            'activation_token' => $token,
        ])->save();

        $activationUrl = route('license.activation.verify-link', ['token' => $token]);

        $owner = $outlet->users()->where('role', 'owner')->first();

        Log::info('[KasirKopi Aktivasi Lisensi] Kode & link aktivasi diterbitkan oleh Admin.', [
            'outlet_id' => $outlet->id,
            'outlet_name' => $outlet->name,
            'owner_name' => $owner?->name ?? '-',
            'owner_email' => $owner?->email ?? '-',
            'license_type' => $outlet->license_type,
            'device_id' => $outlet->licensed_device_id,
            'activation_code' => $code,
            'activation_url' => $activationUrl,
            'expires_at_utc' => $expiresAt->toIso8601String(),
        ]);

        return [
            'code' => $code,
            'token' => $token,
            'activation_url' => $activationUrl,
            'expires_at_iso' => $expiresAt->toIso8601String(),
        ];
    }

    public function activateByCode(Outlet $outlet, string $rawCode, ?string $deviceId = null): Outlet
    {
        $normalizedCode = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', trim($rawCode)) ?? '');
        if ($normalizedCode === '') {
            throw ValidationException::withMessages([
                'activation_code' => 'Masukkan kode verifikasi dari Admin terlebih dahulu.',
            ]);
        }

        if (! $outlet->activation_code_hash) {
            throw ValidationException::withMessages([
                'activation_code' => 'Kode aktivasi belum diterbitkan oleh Admin. Hubungi Admin untuk mendapatkan kode verifikasi.',
            ]);
        }

        if ($outlet->activation_code_expires_at && $outlet->activation_code_expires_at->isPast()) {
            throw ValidationException::withMessages([
                'activation_code' => 'Kode verifikasi sudah kedaluwarsa. Minta Admin menerbitkan kode baru.',
            ]);
        }

        if (! Hash::check($normalizedCode, $outlet->activation_code_hash)) {
            throw ValidationException::withMessages([
                'activation_code' => 'Kode verifikasi tidak cocok. Periksa kembali kode dari Admin.',
            ]);
        }

        $cleanDeviceId = $this->normalizeDeviceId($deviceId);
        if ($outlet->isLifetimeOwner() && $outlet->licensed_device_id && $cleanDeviceId !== '' && $outlet->licensed_device_id !== $cleanDeviceId) {
            throw ValidationException::withMessages([
                'activation_code' => 'ID Perangkat saat ini tidak cocok dengan perangkat yang didaftarkan.',
            ]);
        }

        return $this->markOutletActive($outlet, $cleanDeviceId ?: $outlet->licensed_device_id);
    }

    public function activateByToken(string $token, ?string $deviceId = null): Outlet
    {
        $outlet = Outlet::query()->where('activation_token', trim($token))->first();

        if (! $outlet) {
            throw ValidationException::withMessages([
                'activation_token' => 'Link aktivasi tidak valid atau sudah pernah digunakan.',
            ]);
        }

        if ($outlet->activation_code_expires_at && $outlet->activation_code_expires_at->isPast()) {
            throw ValidationException::withMessages([
                'activation_token' => 'Link aktivasi sudah kedaluwarsa. Hubungi Admin untuk link baru.',
            ]);
        }

        $cleanDeviceId = $this->normalizeDeviceId($deviceId);

        return $this->markOutletActive($outlet, $cleanDeviceId ?: $outlet->licensed_device_id);
    }

    public function markOutletActive(Outlet $outlet, ?string $deviceId = null): Outlet
    {
        $now = now('UTC');
        $cleanDeviceId = $this->normalizeDeviceId($deviceId) ?: $outlet->licensed_device_id;

        if ($outlet->isSubscriptionTeam()) {
            $baseTime = $outlet->license_expires_at && $outlet->license_expires_at->isFuture()
                ? $outlet->license_expires_at->copy()
                : $now->copy();
            $expiresAt = $baseTime->addMonths(2);

            $outlet->forceFill([
                'license_status' => Outlet::STATUS_ACTIVE,
                'subscription_plan' => 'bisnis',
                'max_cashiers' => 10,
                'licensed_device_id' => $cleanDeviceId,
                'activated_at' => $outlet->activated_at ?? $now,
                'license_expires_at' => $expiresAt,
                'subscription_expires_at' => $expiresAt,
                'activation_code_hash' => null,
                'activation_code_expires_at' => null,
                'activation_token' => null,
            ])->save();
        } else {
            $outlet->forceFill([
                'license_type' => Outlet::LICENSE_OFFLINE_LIFETIME,
                'license_status' => Outlet::STATUS_ACTIVE,
                'subscription_plan' => 'bisnis',
                'max_cashiers' => 0,
                'licensed_device_id' => $cleanDeviceId,
                'activated_at' => $outlet->activated_at ?? $now,
                'license_expires_at' => null,
                'subscription_expires_at' => null,
                'activation_code_hash' => null,
                'activation_code_expires_at' => null,
                'activation_token' => null,
            ])->save();
        }

        return $outlet->fresh();
    }

    public function matchesRegisteredDevice(Outlet $outlet, ?string $deviceId): bool
    {
        if (! $outlet->isLifetimeOwner()) {
            return true;
        }

        if (! $outlet->licensed_device_id) {
            return true;
        }

        $clean = $this->normalizeDeviceId($deviceId);
        if ($clean === '') {
            return true;
        }

        return $outlet->licensed_device_id === $clean;
    }
}
