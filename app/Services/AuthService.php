<?php

namespace App\Services;

use App\Models\OtpCode;
use App\Models\Outlet;
use App\Models\User;
use App\Support\OutletSlug;
use App\Support\OutletTime;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

class AuthService
{
    /**
     * Memverifikasi kredensial login web dengan pelacakan salah 1-5x dan penguncian 5 menit.
     *
     * @return array{
     *     status: 'ok'|'invalid_user'|'inactive'|'locked'|'wrong_password',
     *     user?: User,
     *     attempts?: int,
     *     remaining_attempts?: int,
     *     locked_seconds?: int
     * }
     */
    public function attemptWebLogin(string $email, string $password): array
    {
        $normalizedEmail = mb_strtolower(trim($email));
        $user = User::query()->where('email', $normalizedEmail)->first();

        if (! $user) {
            return ['status' => 'invalid_user'];
        }

        if ($user->isAdmin()) {
            return ['status' => 'invalid_user'];
        }

        if (! $user->is_active) {
            return ['status' => 'inactive'];
        }

        if ($user->isLocked()) {
            return [
                'status' => 'locked',
                'attempts' => (int) config('kasirkopi.auth.max_failed_attempts', 5),
                'remaining_attempts' => 0,
                'locked_seconds' => $user->lockRemainingSeconds(),
            ];
        }

        // Jika masa kunci sebelumnya sudah berakhir, reset hitungan percobaan gagal.
        if ($user->locked_until !== null && $user->locked_until->isPast()) {
            $user->forceFill([
                'failed_login_attempts' => 0,
                'locked_until' => null,
            ])->save();
        }

        if (! Hash::check($password, $user->password)) {
            $maxAttempts = (int) config('kasirkopi.auth.max_failed_attempts', 5);
            $lockMinutes = (int) config('kasirkopi.auth.lockout_minutes', 5);

            $attempts = $user->failed_login_attempts + 1;
            $lockedUntil = $attempts >= $maxAttempts ? now()->addMinutes($lockMinutes) : null;

            $user->forceFill([
                'failed_login_attempts' => $attempts,
                'locked_until' => $lockedUntil,
            ])->save();

            return [
                'status' => 'wrong_password',
                'attempts' => $attempts,
                'remaining_attempts' => max(0, $maxAttempts - $attempts),
                'locked_seconds' => $lockedUntil ? $lockMinutes * 60 : 0,
            ];
        }

        if ($user->failed_login_attempts > 0 || $user->locked_until !== null) {
            $user->forceFill([
                'failed_login_attempts' => 0,
                'locked_until' => null,
            ])->save();
        }

        return [
            'status' => 'ok',
            'user' => $user,
        ];
    }

    /**
     * Mendaftarkan akun Owner baru beserta outlet pertamanya (aliran 3 langkah).
     *
     * @param  array{
     *     owner_name: string,
     *     email: string,
     *     outlet_name: string,
     *     outlet_address: string,
     *     timezone?: string,
     *     password: string,
     *     pin: string
     * }  $data
     */
    public function registerOwner(array $data): User
    {
        return DB::transaction(function () use ($data): User {
            $outletName = trim($data['outlet_name']);
            $timezone = OutletTime::normalizeTimezone($data['timezone'] ?? null);

            $licenseType = ($data['license_type'] ?? Outlet::LICENSE_OFFLINE_LIFETIME) === Outlet::LICENSE_ONLINE_SUBSCRIPTION
                ? Outlet::LICENSE_ONLINE_SUBSCRIPTION
                : Outlet::LICENSE_OFFLINE_LIFETIME;

            $rawDeviceId = (string) ($data['device_id'] ?? '');
            $deviceId = preg_replace('/[^A-Za-z0-9_-]/', '', strtoupper(trim($rawDeviceId))) ?: '';
            $deviceId = mb_substr($deviceId, 0, 80) ?: null;

            $maxCashiers = $licenseType === Outlet::LICENSE_ONLINE_SUBSCRIPTION ? 10 : 0;

            $outlet = Outlet::query()->create([
                'name' => $outletName,
                'slug' => OutletSlug::generateUnique($outletName),
                'address' => trim($data['outlet_address']),
                'timezone' => $timezone,
                'receipt_footer' => "Terima kasih sudah berkunjung ke {$outletName}!",
                'subscription_plan' => 'bisnis',
                'license_type' => $licenseType,
                'license_status' => Outlet::STATUS_PENDING,
                'licensed_device_id' => $deviceId,
                'max_cashiers' => $maxCashiers,
            ]);

            return User::query()->create([
                'outlet_id' => $outlet->id,
                'name' => trim($data['owner_name']),
                'email' => mb_strtolower(trim($data['email'])),
                'password' => $data['password'],
                'pin' => $data['pin'],
                'role' => User::ROLE_OWNER,
                'is_active' => true,
            ]);
        });
    }

    /**
     * Membuat dan mengirim kode OTP 6 digit untuk pemulihan password ke email akun.
     */
    public function sendPasswordResetOtp(string $email): User
    {
        $normalizedEmail = mb_strtolower(trim($email));
        $user = User::query()
            ->where('email', $normalizedEmail)
            ->whereIn('role', [User::ROLE_OWNER, User::ROLE_KASIR])
            ->first();

        if (! $user) {
            throw ValidationException::withMessages([
                'email' => 'Alamat email tersebut tidak terdaftar pada akun KasirKopi.',
            ]);
        }

        $expiryMinutes = (int) config('kasirkopi.auth.otp_expiry_minutes', 10);
        $plainOtp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        DB::transaction(function () use ($user, $plainOtp, $expiryMinutes): void {
            OtpCode::query()
                ->where('user_id', $user->id)
                ->where('purpose', OtpCode::PURPOSE_PASSWORD_RESET)
                ->whereNull('used_at')
                ->update(['used_at' => now()]);

            OtpCode::query()->create([
                'user_id' => $user->id,
                'purpose' => OtpCode::PURPOSE_PASSWORD_RESET,
                'code_hash' => Hash::make($plainOtp),
                'expires_at' => now()->addMinutes($expiryMinutes),
            ]);
        });

        Mail::raw(
            "Halo {$user->name},\n\n"
            ."Kode OTP untuk mengatur ulang password akun KasirKopi Anda adalah: {$plainOtp}\n\n"
            ."Kode ini berlaku selama {$expiryMinutes} menit. Jangan bagikan kode ini kepada siapa pun.",
            function ($message) use ($user): void {
                $message->to($user->email)->subject('Kode OTP Reset Password - KasirKopi');
            }
        );

        return $user;
    }

    /**
     * Memverifikasi OTP 6 digit dan memperbarui password serta membuka kunci akun.
     */
    public function resetPasswordWithOtp(string $email, string $otpCode, string $newPassword): User
    {
        $normalizedEmail = mb_strtolower(trim($email));
        $user = User::query()
            ->where('email', $normalizedEmail)
            ->whereIn('role', [User::ROLE_OWNER, User::ROLE_KASIR])
            ->first();

        if (! $user) {
            throw ValidationException::withMessages([
                'email' => 'Alamat email tidak ditemukan.',
            ]);
        }

        $latestOtp = OtpCode::query()
            ->where('user_id', $user->id)
            ->where('purpose', OtpCode::PURPOSE_PASSWORD_RESET)
            ->whereNull('used_at')
            ->latest('created_at')
            ->first();

        if (! $latestOtp || ! $latestOtp->isValid() || ! Hash::check($otpCode, $latestOtp->code_hash)) {
            throw ValidationException::withMessages([
                'otp' => 'Kode OTP tidak sesuai atau sudah kedaluwarsa. Silakan minta kode baru.',
            ]);
        }

        DB::transaction(function () use ($user, $latestOtp, $newPassword): void {
            $latestOtp->forceFill(['used_at' => now()])->save();

            $user->forceFill([
                'password' => $newPassword,
                'failed_login_attempts' => 0,
                'locked_until' => null,
            ])->save();
        });

        return $user;
    }
}
