<?php

namespace App\Services;

use App\Models\CashierShift;
use App\Models\Outlet;
use App\Models\Transaction;
use App\Models\User;
use App\Support\OutletTime;
use Carbon\Carbon;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class ShiftService
{
    public function getActiveShiftForUser(Outlet $outlet, User $user): ?CashierShift
    {
        return CashierShift::query()
            ->with(['user:id,name,role'])
            ->where('outlet_id', $outlet->id)
            ->where('user_id', $user->id)
            ->where('status', CashierShift::STATUS_OPEN)
            ->latest('opened_at')
            ->first();
    }

    /**
     * Daftar shift lain yang sedang berjalan di outlet (untuk dipantau pemilik outlet).
     *
     * @return Collection<int, CashierShift>
     */
    public function getOtherOpenShifts(Outlet $outlet, User $actor): Collection
    {
        return CashierShift::query()
            ->with(['user:id,name,role'])
            ->where('outlet_id', $outlet->id)
            ->where('status', CashierShift::STATUS_OPEN)
            ->where('user_id', '!=', $actor->id)
            ->orderByDesc('opened_at')
            ->get();
    }

    public function openShift(Outlet $outlet, User $actor, int $openingCash, ?string $openingNotes = null): CashierShift
    {
        if ($openingCash < 0) {
            throw ValidationException::withMessages([
                'opening_cash' => 'Modal awal tidak boleh bernilai negatif.',
            ]);
        }

        return DB::transaction(function () use ($outlet, $actor, $openingCash, $openingNotes): CashierShift {
            $existingOpen = CashierShift::query()
                ->where('outlet_id', $outlet->id)
                ->where('user_id', $actor->id)
                ->where('status', CashierShift::STATUS_OPEN)
                ->lockForUpdate()
                ->first();

            if ($existingOpen) {
                throw ValidationException::withMessages([
                    'opening_cash' => 'Anda masih memiliki shift aktif yang belum ditutup. Tutup shift berjalan terlebih dahulu.',
                ]);
            }

            $cleanNotes = $openingNotes !== null ? trim($openingNotes) : null;

            return CashierShift::query()->create([
                'outlet_id' => $outlet->id,
                'user_id' => $actor->id,
                'status' => CashierShift::STATUS_OPEN,
                'opened_at' => now('UTC'),
                'opening_cash' => $openingCash,
                'opening_notes' => $cleanNotes !== '' ? mb_substr((string) $cleanNotes, 0, 255) : null,
            ])->load(['user:id,name,role']);
        });
    }

    public function closeShift(CashierShift $shift, User $actor, int $actualCash, ?string $closingNotes = null): CashierShift
    {
        if ($shift->outlet_id !== $actor->outlet_id) {
            throw new AccessDeniedHttpException('Shift ini tidak terdaftar di outlet Anda.');
        }

        if ($actor->isKasir() && $shift->user_id !== $actor->id) {
            throw new AccessDeniedHttpException('Kasir hanya dapat menutup shift miliknya sendiri.');
        }

        if ($actualCash < 0) {
            throw ValidationException::withMessages([
                'actual_cash' => 'Jumlah uang fisik tidak boleh bernilai negatif.',
            ]);
        }

        return DB::transaction(function () use ($shift, $actor, $actualCash, $closingNotes): CashierShift {
            /** @var CashierShift|null $lockedShift */
            $lockedShift = CashierShift::query()
                ->where('id', $shift->id)
                ->where('outlet_id', $actor->outlet_id)
                ->lockForUpdate()
                ->first();

            if (! $lockedShift || ! $lockedShift->isOpen()) {
                throw ValidationException::withMessages([
                    'actual_cash' => 'Shift ini sudah ditutup sebelumnya.',
                ]);
            }

            $closedAtUtc = now('UTC');
            $metrics = $this->computeShiftMetrics($lockedShift, $closedAtUtc);
            $expectedCash = $metrics['expected_cash'];
            $difference = $actualCash - $expectedCash;
            $cleanNotes = $closingNotes !== null ? trim($closingNotes) : null;

            $lockedShift->update([
                'status' => CashierShift::STATUS_CLOSED,
                'closed_at' => $closedAtUtc,
                'closed_by' => $actor->id,
                'expected_cash' => $expectedCash,
                'actual_cash' => $actualCash,
                'cash_difference' => $difference,
                'total_transactions' => $metrics['total_transactions'],
                'total_sales' => $metrics['total_sales'],
                'cash_sales' => $metrics['cash_sales'],
                'qris_sales' => $metrics['qris_sales'],
                'transfer_sales' => $metrics['transfer_sales'],
                'debt_sales' => $metrics['debt_sales'],
                'void_count' => $metrics['void_count'],
                'closing_notes' => $cleanNotes !== '' ? mb_substr((string) $cleanNotes, 0, 500) : null,
            ]);

            return $lockedShift->fresh(['user:id,name,role', 'closer:id,name,role']);
        });
    }

    /**
     * Menghitung ringkasan transaksi & kas laci untuk sebuah shift secara real-time.
     *
     * @return array{
     *     total_transactions: int,
     *     total_sales: int,
     *     cash_sales: int,
     *     qris_sales: int,
     *     transfer_sales: int,
     *     debt_sales: int,
     *     debt_count: int,
     *     void_count: int,
     *     void_amount: int,
     *     expected_cash: int
     * }
     */
    public function computeShiftMetrics(CashierShift $shift, ?Carbon $asOfUtc = null): array
    {
        $endUtc = $asOfUtc ?? $shift->closed_at ?? now('UTC');

        $shiftTransactions = Transaction::query()
            ->where('outlet_id', $shift->outlet_id)
            ->where(function (Builder $query) use ($shift, $endUtc): void {
                $query->where('shift_id', $shift->id)
                    ->orWhere(function (Builder $fallback) use ($shift, $endUtc): void {
                        $fallback->whereNull('shift_id')
                            ->where('cashier_id', $shift->user_id)
                            ->whereBetween('transacted_at', [$shift->opened_at, $endUtc]);
                    });
            })
            ->get([
                'id',
                'total_amount',
                'paid_amount',
                'due_amount',
                'payment_method',
                'debt_settled_method',
                'status',
            ]);

        $completedCount = 0;
        $cashSales = 0;
        $qrisSales = 0;
        $transferSales = 0;
        $debtSales = 0;
        $debtCount = 0;
        $voidCount = 0;
        $voidAmount = 0;

        foreach ($shiftTransactions as $tx) {
            if ($tx->status === Transaction::STATUS_VOID) {
                $voidCount++;
                $voidAmount += (int) $tx->total_amount;
                continue;
            }

            if ($tx->payment_method === Transaction::PAYMENT_DEBT) {
                if ($tx->status === Transaction::STATUS_UNPAID) {
                    $debtCount++;
                    $debtSales += (int) $tx->due_amount;
                    if ((int) $tx->paid_amount > 0) {
                        $cashSales += (int) $tx->paid_amount;
                    }
                }
                continue;
            }

            if ($tx->status === Transaction::STATUS_COMPLETED) {
                $completedCount++;
                $amount = (int) $tx->total_amount;

                if ($tx->payment_method === Transaction::PAYMENT_CASH) {
                    $cashSales += $amount;
                } elseif ($tx->payment_method === Transaction::PAYMENT_QRIS) {
                    $qrisSales += $amount;
                } elseif ($tx->payment_method === Transaction::PAYMENT_TRANSFER) {
                    $transferSales += $amount;
                }
            }
        }

        // Pelunasan kasbon yang diterima operator shift ini selama jam shift berlangsung
        $settledDebts = Transaction::query()
            ->where('outlet_id', $shift->outlet_id)
            ->where('payment_method', Transaction::PAYMENT_DEBT)
            ->where('status', Transaction::STATUS_COMPLETED)
            ->where('debt_settled_by', $shift->user_id)
            ->whereBetween('debt_settled_at', [$shift->opened_at, $endUtc])
            ->get(['total_amount', 'debt_settled_method']);

        foreach ($settledDebts as $settled) {
            $completedCount++;
            $amount = (int) $settled->total_amount;
            $method = $settled->debt_settled_method ?: Transaction::PAYMENT_CASH;

            if ($method === Transaction::PAYMENT_QRIS) {
                $qrisSales += $amount;
            } elseif ($method === Transaction::PAYMENT_TRANSFER) {
                $transferSales += $amount;
            } else {
                $cashSales += $amount;
            }
        }

        $totalSales = $cashSales + $qrisSales + $transferSales;
        $expectedCash = (int) $shift->opening_cash + $cashSales;

        return [
            'total_transactions' => $completedCount,
            'total_sales' => $totalSales,
            'cash_sales' => $cashSales,
            'qris_sales' => $qrisSales,
            'transfer_sales' => $transferSales,
            'debt_sales' => $debtSales,
            'debt_count' => $debtCount,
            'void_count' => $voidCount,
            'void_amount' => $voidAmount,
            'expected_cash' => $expectedCash,
        ];
    }

    /**
     * @param  array{period?: string, cashier_id?: string}  $filters
     */
    public function buildHistoryQuery(Outlet $outlet, User $actor, array $filters = []): Builder
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $nowLocal = Carbon::now($tz);
        $period = (string) ($filters['period'] ?? 'month');

        $query = CashierShift::query()
            ->with(['user:id,name,role', 'closer:id,name,role'])
            ->where('outlet_id', $outlet->id)
            ->where('status', CashierShift::STATUS_CLOSED);

        if ($actor->isKasir()) {
            $query->where('user_id', $actor->id);
        } elseif (! empty($filters['cashier_id']) && $filters['cashier_id'] !== 'all') {
            $query->where('user_id', $filters['cashier_id']);
        }

        if ($period === 'today') {
            [$startUtc, $endUtc] = OutletTime::dayRangeUtc($nowLocal->format('Y-m-d'), $tz);
            $query->whereBetween('opened_at', [$startUtc, $endUtc]);
        } elseif ($period === '7days') {
            $startUtc = $nowLocal->copy()->subDays(6)->startOfDay()->setTimezone('UTC');
            $endUtc = $nowLocal->copy()->endOfDay()->setTimezone('UTC');
            $query->whereBetween('opened_at', [$startUtc, $endUtc]);
        } elseif ($period === 'month') {
            $startUtc = $nowLocal->copy()->startOfMonth()->startOfDay()->setTimezone('UTC');
            $endUtc = $nowLocal->copy()->endOfDay()->setTimezone('UTC');
            $query->whereBetween('opened_at', [$startUtc, $endUtc]);
        }

        return $query->orderByDesc('closed_at')->orderByDesc('opened_at');
    }

    /**
     * @return array{
     *     closed_count: int,
     *     total_sales: int,
     *     exact_count: int,
     *     short_count: int,
     *     over_count: int,
     *     net_difference: int
     * }
     */
    public function summarizeHistory(Builder $query): array
    {
        $rows = (clone $query)->get([
            'total_sales',
            'cash_difference',
        ]);

        $exactCount = 0;
        $shortCount = 0;
        $overCount = 0;

        foreach ($rows as $row) {
            $diff = (int) ($row->cash_difference ?? 0);
            if ($diff === 0) {
                $exactCount++;
            } elseif ($diff < 0) {
                $shortCount++;
            } else {
                $overCount++;
            }
        }

        return [
            'closed_count' => $rows->count(),
            'total_sales' => (int) $rows->sum('total_sales'),
            'exact_count' => $exactCount,
            'short_count' => $shortCount,
            'over_count' => $overCount,
            'net_difference' => (int) $rows->sum('cash_difference'),
        ];
    }

    public function paginateHistory(Builder $query, int $perPage = 5): LengthAwarePaginator
    {
        $allowed = [5, 10, 25];
        $safePerPage = in_array($perPage, $allowed, true) ? $perPage : 5;

        return $query->paginate($safePerPage)->withQueryString();
    }

    /**
     * Format data shift siap tampil di antarmuka dengan zona waktu outlet.
     *
     * @param  array<string, int>|null  $liveMetrics
     * @return array<string, mixed>
     */
    public function formatShift(CashierShift $shift, Outlet $outlet, ?array $liveMetrics = null): array
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $tzShort = $outlet->timezoneShort();

        $openedLocal = Carbon::parse($shift->opened_at, 'UTC')->setTimezone($tz);
        $closedLocal = $shift->closed_at
            ? Carbon::parse($shift->closed_at, 'UTC')->setTimezone($tz)
            : null;

        $durationMinutes = (int) $shift->opened_at->diffInMinutes($shift->closed_at ?? now('UTC'));
        $hours = intdiv($durationMinutes, 60);
        $minutes = $durationMinutes % 60;
        $durationLabel = $hours > 0
            ? ($minutes > 0 ? "{$hours} jam {$minutes} menit" : "{$hours} jam")
            : max(1, $minutes).' menit';

        $isOpen = $shift->isOpen();
        $metrics = $isOpen
            ? ($liveMetrics ?? $this->computeShiftMetrics($shift))
            : [
                'total_transactions' => (int) $shift->total_transactions,
                'total_sales' => (int) $shift->total_sales,
                'cash_sales' => (int) $shift->cash_sales,
                'qris_sales' => (int) $shift->qris_sales,
                'transfer_sales' => (int) $shift->transfer_sales,
                'debt_sales' => (int) $shift->debt_sales,
                'debt_count' => 0,
                'void_count' => (int) $shift->void_count,
                'void_amount' => 0,
                'expected_cash' => (int) ($shift->expected_cash ?? ($shift->opening_cash + $shift->cash_sales)),
            ];

        $cashDifference = $shift->cash_difference !== null ? (int) $shift->cash_difference : null;
        $diffStatus = null;
        if ($cashDifference !== null) {
            $diffStatus = $cashDifference === 0 ? 'exact' : ($cashDifference > 0 ? 'over' : 'short');
        }

        return [
            'id' => $shift->id,
            'status' => $shift->status,
            'user_id' => $shift->user_id,
            'user_name' => $shift->user?->name ?? 'Kasir',
            'user_role' => $shift->user?->role === User::ROLE_OWNER ? 'Pemilik Outlet' : 'Kasir',
            'closed_by_name' => $shift->closer?->name,
            'opened_at_label' => $openedLocal->format('d/m/Y H:i').' '.$tzShort,
            'opened_time_only' => $openedLocal->format('H:i').' '.$tzShort,
            'opened_date_label' => $openedLocal->copy()->locale('id')->translatedFormat('d M Y'),
            'closed_at_label' => $closedLocal ? $closedLocal->format('d/m/Y H:i').' '.$tzShort : null,
            'closed_time_only' => $closedLocal ? $closedLocal->format('H:i').' '.$tzShort : null,
            'duration_label' => $durationLabel,
            'opening_cash' => (int) $shift->opening_cash,
            'expected_cash' => (int) $metrics['expected_cash'],
            'actual_cash' => $shift->actual_cash !== null ? (int) $shift->actual_cash : null,
            'cash_difference' => $cashDifference,
            'difference_status' => $diffStatus,
            'total_transactions' => (int) $metrics['total_transactions'],
            'total_sales' => (int) $metrics['total_sales'],
            'cash_sales' => (int) $metrics['cash_sales'],
            'qris_sales' => (int) $metrics['qris_sales'],
            'transfer_sales' => (int) $metrics['transfer_sales'],
            'non_cash_sales' => (int) $metrics['qris_sales'] + (int) $metrics['transfer_sales'],
            'debt_sales' => (int) $metrics['debt_sales'],
            'debt_count' => (int) ($metrics['debt_count'] ?? 0),
            'void_count' => (int) $metrics['void_count'],
            'opening_notes' => $shift->opening_notes,
            'closing_notes' => $shift->closing_notes,
        ];
    }
}
