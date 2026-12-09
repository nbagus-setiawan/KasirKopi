<?php

namespace App\Services;

use App\Models\Outlet;
use App\Models\Voucher;
use App\Support\OutletTime;
use Carbon\Carbon;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Validation\ValidationException;

class VoucherService
{
    public function normalizeCode(string $rawCode): string
    {
        $clean = strtoupper(preg_replace('/[^A-Za-z0-9_-]/', '', trim($rawCode)) ?? '');

        return mb_substr($clean, 0, 32);
    }

    public function listVouchers(
        Outlet $outlet,
        string $search = '',
        string $status = 'all',
        int $perPage = 12,
    ): LengthAwarePaginator {
        $query = Voucher::query()->where('outlet_id', $outlet->id);

        $trimmed = trim($search);
        if ($trimmed !== '') {
            $query->where(function ($q) use ($trimmed) {
                $q->where('code', 'like', '%' . strtoupper($trimmed) . '%')
                    ->orWhere('name', 'like', "%{$trimmed}%");
            });
        }

        $now = Carbon::now('UTC');
        if ($status === 'active') {
            $query->where('is_active', true)
                ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>=', $now));
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        } elseif ($status === 'expired') {
            $query->whereNotNull('ends_at')->where('ends_at', '<', $now);
        }

        return $query
            ->orderByDesc('is_active')
            ->orderByDesc('created_at')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function summary(Outlet $outlet): array
    {
        $now = Carbon::now('UTC');
        $vouchers = Voucher::query()->where('outlet_id', $outlet->id)->get();

        $activeCount = $vouchers->filter(function (Voucher $v) use ($now) {
            if (! $v->is_active) {
                return false;
            }
            if ($v->ends_at && $v->ends_at->lt($now)) {
                return false;
            }
            if ($v->usage_limit !== null && $v->used_count >= $v->usage_limit) {
                return false;
            }

            return true;
        })->count();

        return [
            'total_vouchers' => $vouchers->count(),
            'active_vouchers' => $activeCount,
            'total_redemptions' => (int) $vouchers->sum('used_count'),
        ];
    }

    public function createVoucher(Outlet $outlet, array $data): Voucher
    {
        $code = $this->normalizeCode((string) ($data['code'] ?? ''));
        if (mb_strlen($code) < 3) {
            throw ValidationException::withMessages([
                'code' => 'Kode voucher minimal 3 karakter huruf atau angka.',
            ]);
        }

        $exists = Voucher::query()
            ->where('outlet_id', $outlet->id)
            ->where('code', $code)
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'code' => "Kode voucher {$code} sudah digunakan di outlet ini.",
            ]);
        }

        [$startsAtUtc, $endsAtUtc] = $this->parseDateRange($outlet, $data['starts_at'] ?? null, $data['ends_at'] ?? null);

        return Voucher::query()->create([
            'outlet_id' => $outlet->id,
            'code' => $code,
            'name' => trim((string) $data['name']),
            'discount_type' => $data['discount_type'],
            'discount_value' => (int) $data['discount_value'],
            'min_order_amount' => max(0, (int) ($data['min_order_amount'] ?? 0)),
            'max_discount_amount' => $data['discount_type'] === Voucher::TYPE_PERCENT && ! empty($data['max_discount_amount'])
                ? (int) $data['max_discount_amount']
                : null,
            'usage_limit' => isset($data['usage_limit']) && $data['usage_limit'] !== '' && $data['usage_limit'] !== null
                ? max(1, (int) $data['usage_limit'])
                : null,
            'used_count' => 0,
            'starts_at' => $startsAtUtc,
            'ends_at' => $endsAtUtc,
            'is_active' => (bool) ($data['is_active'] ?? true),
        ]);
    }

    public function updateVoucher(Outlet $outlet, Voucher $voucher, array $data): Voucher
    {
        if ($voucher->outlet_id !== $outlet->id) {
            abort(403, 'Akses ditolak.');
        }

        $code = $this->normalizeCode((string) ($data['code'] ?? ''));
        if (mb_strlen($code) < 3) {
            throw ValidationException::withMessages([
                'code' => 'Kode voucher minimal 3 karakter huruf atau angka.',
            ]);
        }

        $exists = Voucher::query()
            ->where('outlet_id', $outlet->id)
            ->where('code', $code)
            ->where('id', '!=', $voucher->id)
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'code' => "Kode voucher {$code} sudah digunakan oleh promo lain.",
            ]);
        }

        [$startsAtUtc, $endsAtUtc] = $this->parseDateRange($outlet, $data['starts_at'] ?? null, $data['ends_at'] ?? null);

        $voucher->update([
            'code' => $code,
            'name' => trim((string) $data['name']),
            'discount_type' => $data['discount_type'],
            'discount_value' => (int) $data['discount_value'],
            'min_order_amount' => max(0, (int) ($data['min_order_amount'] ?? 0)),
            'max_discount_amount' => $data['discount_type'] === Voucher::TYPE_PERCENT && ! empty($data['max_discount_amount'])
                ? (int) $data['max_discount_amount']
                : null,
            'usage_limit' => isset($data['usage_limit']) && $data['usage_limit'] !== '' && $data['usage_limit'] !== null
                ? max(1, (int) $data['usage_limit'])
                : null,
            'starts_at' => $startsAtUtc,
            'ends_at' => $endsAtUtc,
            'is_active' => (bool) ($data['is_active'] ?? $voucher->is_active),
        ]);

        return $voucher->fresh();
    }

    public function toggleStatus(Outlet $outlet, Voucher $voucher): Voucher
    {
        if ($voucher->outlet_id !== $outlet->id) {
            abort(403, 'Akses ditolak.');
        }

        $voucher->update(['is_active' => ! $voucher->is_active]);

        return $voucher->fresh();
    }

    public function deleteVoucher(Outlet $outlet, Voucher $voucher): void
    {
        if ($voucher->outlet_id !== $outlet->id) {
            abort(403, 'Akses ditolak.');
        }

        $voucher->delete();
    }

    /**
     * Validasi kode voucher terhadap subtotal dan hitung potongan Rupiah.
     *
     * @return array{voucher: Voucher, discount_amount: int}
     */
    public function validateAndCalculate(
        Outlet $outlet,
        string $rawCode,
        int $subtotalAmount,
        bool $lockRow = false,
    ): array {
        $code = $this->normalizeCode($rawCode);
        if ($code === '') {
            throw ValidationException::withMessages([
                'voucher_code' => 'Masukkan kode voucher terlebih dahulu.',
            ]);
        }

        $query = Voucher::query()
            ->where('outlet_id', $outlet->id)
            ->where('code', $code);

        if ($lockRow) {
            $query->lockForUpdate();
        }

        /** @var Voucher|null $voucher */
        $voucher = $query->first();

        if (! $voucher) {
            throw ValidationException::withMessages([
                'voucher_code' => "Kode voucher {$code} tidak ditemukan.",
            ]);
        }

        if (! $voucher->is_active) {
            throw ValidationException::withMessages([
                'voucher_code' => "Voucher {$voucher->code} sedang nonaktif.",
            ]);
        }

        $now = Carbon::now('UTC');
        if ($voucher->starts_at && $now->lt($voucher->starts_at)) {
            throw ValidationException::withMessages([
                'voucher_code' => "Voucher {$voucher->code} belum mulai berlaku.",
            ]);
        }

        if ($voucher->ends_at && $now->gt($voucher->ends_at)) {
            throw ValidationException::withMessages([
                'voucher_code' => "Masa berlaku voucher {$voucher->code} sudah berakhir.",
            ]);
        }

        if ($voucher->usage_limit !== null && $voucher->used_count >= $voucher->usage_limit) {
            throw ValidationException::withMessages([
                'voucher_code' => "Kuota pemakaian voucher {$voucher->code} sudah habis.",
            ]);
        }

        if ($subtotalAmount < $voucher->min_order_amount) {
            $minLabel = 'Rp' . number_format($voucher->min_order_amount, 0, ',', '.');
            throw ValidationException::withMessages([
                'voucher_code' => "Minimal belanja untuk voucher {$voucher->code} adalah {$minLabel}.",
            ]);
        }

        $discountAmount = 0;
        if ($voucher->discount_type === Voucher::TYPE_PERCENT) {
            $pct = min(100, max(1, $voucher->discount_value));
            $discountAmount = (int) round($subtotalAmount * ($pct / 100));
            if ($voucher->max_discount_amount !== null && $voucher->max_discount_amount > 0) {
                $discountAmount = min($discountAmount, $voucher->max_discount_amount);
            }
        } else {
            $discountAmount = $voucher->discount_value;
        }

        $discountAmount = max(0, min($subtotalAmount, $discountAmount));

        return [
            'voucher' => $voucher,
            'discount_amount' => $discountAmount,
        ];
    }

    public function formatVoucher(Voucher $voucher, Outlet $outlet): array
    {
        $now = Carbon::now('UTC');
        $tz = OutletTime::normalizeTimezone($outlet->timezone);

        $statusKey = 'active';
        $statusLabel = 'Aktif';

        if (! $voucher->is_active) {
            $statusKey = 'inactive';
            $statusLabel = 'Nonaktif';
        } elseif ($voucher->ends_at && $now->gt($voucher->ends_at)) {
            $statusKey = 'expired';
            $statusLabel = 'Kedaluwarsa';
        } elseif ($voucher->starts_at && $now->lt($voucher->starts_at)) {
            $statusKey = 'scheduled';
            $statusLabel = 'Terjadwal';
        } elseif ($voucher->usage_limit !== null && $voucher->used_count >= $voucher->usage_limit) {
            $statusKey = 'exhausted';
            $statusLabel = 'Kuota Habis';
        }

        return [
            'id' => $voucher->id,
            'code' => $voucher->code,
            'name' => $voucher->name,
            'discount_type' => $voucher->discount_type,
            'discount_value' => (int) $voucher->discount_value,
            'min_order_amount' => (int) $voucher->min_order_amount,
            'max_discount_amount' => $voucher->max_discount_amount !== null ? (int) $voucher->max_discount_amount : null,
            'usage_limit' => $voucher->usage_limit !== null ? (int) $voucher->usage_limit : null,
            'used_count' => (int) $voucher->used_count,
            'starts_at_date' => $voucher->starts_at ? OutletTime::toOutlet($voucher->starts_at, $tz)->toDateString() : '',
            'ends_at_date' => $voucher->ends_at ? OutletTime::toOutlet($voucher->ends_at, $tz)->toDateString() : '',
            'starts_at_label' => $voucher->starts_at ? OutletTime::toOutlet($voucher->starts_at, $tz)->translatedFormat('d M Y') : null,
            'ends_at_label' => $voucher->ends_at ? OutletTime::toOutlet($voucher->ends_at, $tz)->translatedFormat('d M Y') : null,
            'is_active' => (bool) $voucher->is_active,
            'status_key' => $statusKey,
            'status_label' => $statusLabel,
        ];
    }

    /**
     * @return array{0: Carbon|null, 1: Carbon|null}
     */
    private function parseDateRange(Outlet $outlet, mixed $startsRaw, mixed $endsRaw): array
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $startsAt = null;
        $endsAt = null;

        if (is_string($startsRaw) && trim($startsRaw) !== '') {
            $startsAt = Carbon::createFromFormat('Y-m-d', trim($startsRaw), $tz)->startOfDay()->utc();
        }
        if (is_string($endsRaw) && trim($endsRaw) !== '') {
            $endsAt = Carbon::createFromFormat('Y-m-d', trim($endsRaw), $tz)->endOfDay()->utc();
        }

        if ($startsAt && $endsAt && $endsAt->lt($startsAt)) {
            throw ValidationException::withMessages([
                'ends_at' => 'Tanggal berakhir voucher tidak boleh lebih awal dari tanggal mulai.',
            ]);
        }

        return [$startsAt, $endsAt];
    }
}
