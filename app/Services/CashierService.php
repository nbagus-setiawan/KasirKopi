<?php

namespace App\Services;

use App\Models\Outlet;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class CashierService
{
    /**
     * @return Collection<int, User>
     */
    public function listForOutlet(Outlet $outlet): Collection
    {
        return User::query()
            ->where('outlet_id', $outlet->id)
            ->where('role', User::ROLE_KASIR)
            ->latest('created_at')
            ->get();
    }

    /**
     * @param  array{name: string, email: string, password: string, pin: string}  $data
     */
    public function createForOutlet(Outlet $outlet, array $data): User
    {
        if (! $outlet->allowsCashiers()) {
            throw ValidationException::withMessages([
                'name' => 'Lisensi Bayar Sekali hanya untuk 1 Pemilik. Gunakan lisensi Langganan untuk menambah akun kasir.',
            ]);
        }

        $maxCashiers = $outlet->maxCashierLimit();
        $currentCount = $outlet->cashiers()->count();
        if ($currentCount >= $maxCashiers) {
            throw ValidationException::withMessages([
                'name' => "Batas maksimal {$maxCashiers} akun kasir untuk lisensi ini sudah tercapai.",
            ]);
        }

        return User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => trim($data['name']),
            'email' => mb_strtolower(trim($data['email'])),
            'password' => $data['password'],
            'pin' => $data['pin'],
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);
    }

    public function toggleActiveStatus(Outlet $outlet, User $cashier): User
    {
        $this->ensureBelongsToOutlet($outlet, $cashier);

        $cashier->forceFill([
            'is_active' => ! $cashier->is_active,
        ])->save();

        return $cashier;
    }

    public function resetCredentials(Outlet $outlet, User $cashier, ?string $password, ?string $pin): User
    {
        $this->ensureBelongsToOutlet($outlet, $cashier);

        $updates = [
            'failed_login_attempts' => 0,
            'locked_until' => null,
        ];

        if ($password !== null && $password !== '') {
            $updates['password'] = $password;
        }

        if ($pin !== null && $pin !== '') {
            $updates['pin'] = $pin;
        }

        $cashier->forceFill($updates)->save();

        return $cashier;
    }

    protected function ensureBelongsToOutlet(Outlet $outlet, User $cashier): void
    {
        if ($cashier->outlet_id !== $outlet->id || ! $cashier->isKasir()) {
            throw new AccessDeniedHttpException('Anda tidak memiliki izin mengubah akun kasir ini.');
        }
    }
}
