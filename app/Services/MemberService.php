<?php

namespace App\Services;

use App\Models\Member;
use App\Models\MemberPointLedger;
use App\Models\Outlet;
use App\Models\Transaction;
use App\Models\User;
use App\Support\OutletTime;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class MemberService
{
    public function normalizePhone(string $rawPhone): string
    {
        $digits = preg_replace('/\D+/', '', $rawPhone) ?: '';

        if (str_starts_with($digits, '62')) {
            $digits = '0'.substr($digits, 2);
        }

        if (strlen($digits) < 8 || strlen($digits) > 16) {
            throw ValidationException::withMessages([
                'phone' => 'Nomor HP member wajib berisi 8 hingga 16 digit angka.',
            ]);
        }

        return $digits;
    }

    public function listMembers(Outlet $outlet, ?string $search = null, int $perPage = 15): LengthAwarePaginator
    {
        $query = Member::query()
            ->where('outlet_id', $outlet->id)
            ->orderByDesc('last_visit_at')
            ->orderByDesc('created_at');

        $keyword = trim((string) $search);
        if ($keyword !== '') {
            $digits = preg_replace('/\D+/', '', $keyword) ?: '';
            $query->where(function ($q) use ($keyword, $digits): void {
                $q->where('name', 'like', "%{$keyword}%")
                    ->orWhere('phone', 'like', "%{$keyword}%");
                if ($digits !== '' && $digits !== $keyword) {
                    $q->orWhere('phone', 'like', "%{$digits}%");
                }
            });
        }

        return $query->paginate($perPage)->withQueryString();
    }

    /**
     * @return array{total_members: int, total_points: int, active_this_month: int}
     */
    public function summary(Outlet $outlet): array
    {
        $monthStartUtc = now($outlet->timezone ?: 'Asia/Jakarta')->startOfMonth()->utc();

        $totalMembers = Member::query()->where('outlet_id', $outlet->id)->count();
        $totalPoints = (int) Member::query()->where('outlet_id', $outlet->id)->sum('points_balance');
        $activeThisMonth = Member::query()
            ->where('outlet_id', $outlet->id)
            ->where('last_visit_at', '>=', $monthStartUtc)
            ->count();

        return [
            'total_members' => $totalMembers,
            'total_points' => $totalPoints,
            'active_this_month' => $activeThisMonth,
        ];
    }

    public function findByPhone(Outlet $outlet, string $rawPhone): ?Member
    {
        $digits = preg_replace('/\D+/', '', $rawPhone) ?: '';
        if (str_starts_with($digits, '62')) {
            $digits = '0'.substr($digits, 2);
        }
        if ($digits === '') {
            return null;
        }

        return Member::query()
            ->where('outlet_id', $outlet->id)
            ->where('phone', $digits)
            ->first();
    }

    public function createMember(Outlet $outlet, string $name, string $rawPhone): Member
    {
        $cleanName = trim($name);
        if ($cleanName === '') {
            throw ValidationException::withMessages([
                'name' => 'Nama member wajib diisi.',
            ]);
        }

        $phone = $this->normalizePhone($rawPhone);

        $exists = Member::query()
            ->where('outlet_id', $outlet->id)
            ->where('phone', $phone)
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'phone' => 'Nomor HP ini sudah terdaftar sebagai member di outlet Anda.',
            ]);
        }

        return Member::query()->create([
            'outlet_id' => $outlet->id,
            'name' => mb_substr($cleanName, 0, 120),
            'phone' => $phone,
            'points_balance' => 0,
            'total_spent' => 0,
            'visits_count' => 0,
        ]);
    }

    public function updateMember(Outlet $outlet, Member $member, string $name, string $rawPhone): Member
    {
        if ($member->outlet_id !== $outlet->id) {
            throw new AccessDeniedHttpException('Member ini bukan milik outlet Anda.');
        }

        $cleanName = trim($name);
        if ($cleanName === '') {
            throw ValidationException::withMessages([
                'name' => 'Nama member wajib diisi.',
            ]);
        }

        $phone = $this->normalizePhone($rawPhone);

        $duplicate = Member::query()
            ->where('outlet_id', $outlet->id)
            ->where('phone', $phone)
            ->where('id', '!=', $member->id)
            ->exists();

        if ($duplicate) {
            throw ValidationException::withMessages([
                'phone' => 'Nomor HP tersebut sudah digunakan member lain di outlet Anda.',
            ]);
        }

        $member->update([
            'name' => mb_substr($cleanName, 0, 120),
            'phone' => $phone,
        ]);

        return $member->fresh();
    }

    public function updatePointSettings(Outlet $outlet, int $earnAmount, int $redeemValue): Outlet
    {
        if ($earnAmount < 1000) {
            throw ValidationException::withMessages([
                'points_earn_amount' => 'Minimal nominal belanja per 1 poin adalah Rp1.000.',
            ]);
        }

        if ($redeemValue < 50) {
            throw ValidationException::withMessages([
                'point_redeem_value' => 'Minimal nilai tukar 1 poin adalah Rp50.',
            ]);
        }

        $outlet->update([
            'points_earn_amount' => $earnAmount,
            'point_redeem_value' => $redeemValue,
        ]);

        return $outlet->fresh();
    }

    public function adjustPoints(Outlet $outlet, User $owner, Member $member, int $delta, string $reason): Member
    {
        if (! $owner->isOwner() || $member->outlet_id !== $outlet->id) {
            throw new AccessDeniedHttpException('Hanya pemilik outlet yang dapat menyesuaikan poin member.');
        }

        if ($delta === 0) {
            throw ValidationException::withMessages([
                'points_change' => 'Jumlah penyesuaian poin tidak boleh 0.',
            ]);
        }

        $cleanReason = trim($reason);
        if ($cleanReason === '') {
            throw ValidationException::withMessages([
                'description' => 'Catatan alasan penyesuaian poin wajib diisi.',
            ]);
        }

        return DB::transaction(function () use ($outlet, $owner, $member, $delta, $cleanReason): Member {
            /** @var Member $locked */
            $locked = Member::query()->lockForUpdate()->findOrFail($member->id);
            $nextBalance = $locked->points_balance + $delta;

            if ($nextBalance < 0) {
                throw ValidationException::withMessages([
                    'points_change' => 'Saldo poin member tidak mencukupi untuk dikurangi sebesar itu.',
                ]);
            }

            $locked->update(['points_balance' => $nextBalance]);

            MemberPointLedger::query()->create([
                'outlet_id' => $outlet->id,
                'member_id' => $locked->id,
                'transaction_id' => null,
                'type' => MemberPointLedger::TYPE_ADJUST,
                'points_change' => $delta,
                'points_balance_after' => $nextBalance,
                'description' => mb_substr($cleanReason, 0, 255),
                'created_by' => $owner->id,
            ]);

            return $locked->fresh();
        });
    }

    /**
     * @return array<string, mixed>
     */
    public function getMemberHistory(Outlet $outlet, Member $member): array
    {
        if ($member->outlet_id !== $outlet->id) {
            throw new AccessDeniedHttpException('Member ini bukan milik outlet Anda.');
        }

        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $tzShort = $outlet->timezoneShort();

        $transactions = Transaction::query()
            ->where('outlet_id', $outlet->id)
            ->where('member_id', $member->id)
            ->with(['items:id,transaction_id,menu_name_snapshot,qty'])
            ->orderByDesc('transacted_at')
            ->limit(25)
            ->get()
            ->map(function (Transaction $trx) use ($tz, $tzShort): array {
                $local = OutletTime::toOutlet($trx->transacted_at, $tz);

                return [
                    'id' => $trx->id,
                    'invoice_number' => $trx->invoice_number,
                    'date_label' => $local->format('d/m/Y H:i').' '.$tzShort,
                    'total_amount' => (int) $trx->total_amount,
                    'payment_method' => $trx->payment_method,
                    'status' => $trx->status,
                    'points_earned' => (int) $trx->points_earned,
                    'points_redeemed' => (int) $trx->points_redeemed,
                    'points_discount_amount' => (int) $trx->points_discount_amount,
                    'items_summary' => $trx->items
                        ->map(fn ($i) => "{$i->qty}x {$i->menu_name_snapshot}")
                        ->implode(', '),
                ];
            })
            ->values()
            ->all();

        $ledgers = MemberPointLedger::query()
            ->where('outlet_id', $outlet->id)
            ->where('member_id', $member->id)
            ->with('creator:id,name')
            ->orderByDesc('created_at')
            ->limit(30)
            ->get()
            ->map(function (MemberPointLedger $row) use ($tz, $tzShort): array {
                $local = OutletTime::toOutlet($row->created_at, $tz);

                return [
                    'id' => $row->id,
                    'type' => $row->type,
                    'points_change' => (int) $row->points_change,
                    'points_balance_after' => (int) $row->points_balance_after,
                    'description' => $row->description,
                    'actor_name' => $row->creator?->name ?? 'Sistem',
                    'date_label' => $local->format('d/m/Y H:i').' '.$tzShort,
                ];
            })
            ->values()
            ->all();

        return [
            'member' => $this->formatMember($member, $outlet),
            'transactions' => $transactions,
            'ledgers' => $ledgers,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function formatMember(Member $member, Outlet $outlet): array
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $tzShort = $outlet->timezoneShort();

        return [
            'id' => $member->id,
            'name' => $member->name,
            'phone' => $member->phone,
            'points_balance' => (int) $member->points_balance,
            'points_value_rupiah' => (int) $member->points_balance * max(1, (int) ($outlet->point_redeem_value ?? 500)),
            'total_spent' => (int) $member->total_spent,
            'visits_count' => (int) $member->visits_count,
            'last_visit_label' => $member->last_visit_at
                ? OutletTime::toOutlet($member->last_visit_at, $tz)->format('d/m/Y H:i').' '.$tzShort
                : 'Belum pernah transaksi',
            'joined_label' => OutletTime::toOutlet($member->created_at, $tz)->format('d/m/Y'),
        ];
    }
}
