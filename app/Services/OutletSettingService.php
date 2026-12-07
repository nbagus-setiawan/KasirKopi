<?php

namespace App\Services;

use App\Models\Outlet;
use App\Models\OutletPaymentAccount;
use App\Support\OutletTime;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class OutletSettingService
{
    /**
     * @param  array{name: string, address: string, timezone: string, receipt_footer?: ?string}  $data
     */
    public function updateProfile(Outlet $outlet, array $data): Outlet
    {
        $outlet->forceFill([
            'name' => trim($data['name']),
            'address' => trim($data['address']),
            'timezone' => OutletTime::normalizeTimezone($data['timezone']),
            'receipt_footer' => isset($data['receipt_footer']) && trim((string) $data['receipt_footer']) !== ''
                ? trim((string) $data['receipt_footer'])
                : null,
        ])->save();

        return $outlet;
    }

    public function uploadQrisImage(Outlet $outlet, UploadedFile $file): Outlet
    {
        $oldPath = $outlet->qris_image_path;
        $storedPath = $file->store('qris', 'public');

        $outlet->forceFill(['qris_image_path' => $storedPath])->save();

        if ($oldPath && Storage::disk('public')->exists($oldPath)) {
            Storage::disk('public')->delete($oldPath);
        }

        return $outlet;
    }

    public function deleteQrisImage(Outlet $outlet): Outlet
    {
        $oldPath = $outlet->qris_image_path;

        $outlet->forceFill(['qris_image_path' => null])->save();

        if ($oldPath && Storage::disk('public')->exists($oldPath)) {
            Storage::disk('public')->delete($oldPath);
        }

        return $outlet;
    }

    /**
     * @return Collection<int, OutletPaymentAccount>
     */
    public function listPaymentAccounts(Outlet $outlet): Collection
    {
        return OutletPaymentAccount::query()
            ->where('outlet_id', $outlet->id)
            ->orderByDesc('is_active')
            ->orderBy('provider_name')
            ->get();
    }

    /**
     * @param  array{provider_name: string, account_number: string, account_holder: string}  $data
     */
    public function createPaymentAccount(Outlet $outlet, array $data): OutletPaymentAccount
    {
        return OutletPaymentAccount::query()->create([
            'outlet_id' => $outlet->id,
            'provider_name' => trim($data['provider_name']),
            'account_number' => trim($data['account_number']),
            'account_holder' => trim($data['account_holder']),
            'is_active' => true,
        ]);
    }

    /**
     * @param  array{provider_name: string, account_number: string, account_holder: string}  $data
     */
    public function updatePaymentAccount(Outlet $outlet, OutletPaymentAccount $account, array $data): OutletPaymentAccount
    {
        $this->ensureAccountOwned($outlet, $account);

        $account->forceFill([
            'provider_name' => trim($data['provider_name']),
            'account_number' => trim($data['account_number']),
            'account_holder' => trim($data['account_holder']),
        ])->save();

        return $account;
    }

    public function togglePaymentAccount(Outlet $outlet, OutletPaymentAccount $account): OutletPaymentAccount
    {
        $this->ensureAccountOwned($outlet, $account);

        $account->forceFill(['is_active' => ! $account->is_active])->save();

        return $account;
    }

    public function deletePaymentAccount(Outlet $outlet, OutletPaymentAccount $account): void
    {
        $this->ensureAccountOwned($outlet, $account);

        $account->delete();
    }

    protected function ensureAccountOwned(Outlet $outlet, OutletPaymentAccount $account): void
    {
        if ($account->outlet_id !== $outlet->id) {
            throw new AccessDeniedHttpException('Anda tidak memiliki izin mengubah rekening ini.');
        }
    }
}
