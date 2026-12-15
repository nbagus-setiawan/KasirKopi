<?php

namespace App\Services;

use App\Models\CashierShift;
use App\Models\Member;
use App\Models\MemberPointLedger;
use App\Models\Menu;
use App\Models\Outlet;
use App\Models\OutletPaymentAccount;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\User;
use App\Models\Voucher;
use App\Support\OutletTime;
use Carbon\Carbon;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class TransactionService
{
    /**
     * Menyimpan transaksi baru beserta snapshot item, validasi diskon, dan pengurangan stok opsional secara atomik.
     *
     * @param  array{
     *     order_type: string,
     *     payment_method: string,
     *     discount_type?: string|null,
     *     discount_value?: int|null,
     *     cash_received?: int|null,
     *     payment_account_id?: string|null,
     *     items: array<int, array{menu_id: string, qty: int, notes?: ?string}>
     * }  $data
     */
    public function createTransaction(Outlet $outlet, User $cashier, array $data): Transaction
    {
        $requestedItems = $data['items'] ?? [];
        if (count($requestedItems) === 0) {
            throw ValidationException::withMessages([
                'items' => 'Keranjang pesanan masih kosong.',
            ]);
        }

        return DB::transaction(function () use ($outlet, $cashier, $data, $requestedItems): Transaction {
            $menuIds = collect($requestedItems)->pluck('menu_id')->unique()->values();
            $menusById = Menu::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->whereIn('id', $menuIds)
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            // Agregasi total qty per menu untuk validasi stok bila ada menu yang sama dikirim terpisah
            $qtyPerMenu = [];
            foreach ($requestedItems as $row) {
                $qtyPerMenu[$row['menu_id']] = ($qtyPerMenu[$row['menu_id']] ?? 0) + max(1, (int) $row['qty']);
            }

            $preparedItems = [];
            $subtotalAmount = 0;

            foreach ($requestedItems as $row) {
                /** @var Menu|null $menu */
                $menu = $menusById->get($row['menu_id']);
                if (! $menu) {
                    throw ValidationException::withMessages([
                        'items' => 'Sebagian menu yang dipilih sudah tidak tersedia. Muat ulang halaman kasir.',
                    ]);
                }

                $qty = max(1, (int) $row['qty']);
                $lineSubtotal = $menu->price * $qty;
                $subtotalAmount += $lineSubtotal;

                $note = isset($row['notes']) ? trim((string) $row['notes']) : null;

                $preparedItems[] = [
                    'menu_id' => $menu->id,
                    'menu_name_snapshot' => $menu->name,
                    'price_snapshot' => $menu->price,
                    'cost_price_snapshot' => $menu->cost_price,
                    'qty' => $qty,
                    'subtotal' => $lineSubtotal,
                    'notes' => $note !== '' ? mb_substr($note, 0, 255) : null,
                ];
            }

            // Cek kecukupan stok HANYA untuk menu yang mengaktifkan pantau stok
            foreach ($qtyPerMenu as $menuId => $neededQty) {
                /** @var Menu $menu */
                $menu = $menusById->get($menuId);
                if ($menu->track_stock) {
                    $available = (int) ($menu->stock_qty ?? 0);
                    if ($available < $neededQty) {
                        throw ValidationException::withMessages([
                            'items' => "Stok {$menu->name} tersisa {$available}, tidak mencukupi untuk {$neededQty} pesanan.",
                        ]);
                    }
                }
            }

            // Hitung dan validasi diskon pada total tagihan
            $discountType = $data['discount_type'] ?? Transaction::DISCOUNT_NONE;
            $discountValue = max(0, (int) ($data['discount_value'] ?? 0));
            $discountAmount = 0;

            if ($discountType !== Transaction::DISCOUNT_NONE && $discountValue > 0) {
                if (! ($outlet->allow_discount ?? true)) {
                    throw ValidationException::withMessages([
                        'discount_value' => 'Penggunaan diskon sedang dinonaktifkan oleh pemilik outlet.',
                    ]);
                }

                if ($discountType === Transaction::DISCOUNT_PERCENT) {
                    $maxPct = (int) ($outlet->max_discount_percent ?? 100);
                    if ($discountValue > $maxPct || $discountValue > 100) {
                        throw ValidationException::withMessages([
                            'discount_value' => "Diskon persen maksimal adalah {$maxPct}%.",
                        ]);
                    }
                    $discountAmount = (int) round($subtotalAmount * ($discountValue / 100));
                } elseif ($discountType === Transaction::DISCOUNT_NOMINAL) {
                    if ($discountValue > $subtotalAmount) {
                        throw ValidationException::withMessages([
                            'discount_value' => 'Nominal diskon tidak boleh melebihi subtotal tagihan.',
                        ]);
                    }
                    $discountAmount = $discountValue;
                }
            } else {
                $discountType = Transaction::DISCOUNT_NONE;
                $discountValue = 0;
            }

            $afterDiscountAmount = max(0, $subtotalAmount - $discountAmount);

            // Integrasi Voucher & Promo (Khusus Paket Bisnis)
            /** @var Voucher|null $voucher */
            $voucher = null;
            $voucherCodeSnapshot = null;
            $voucherDiscountAmount = 0;

            $rawVoucherCode = trim((string) ($data['voucher_code'] ?? ''));
            if ($rawVoucherCode !== '' && $outlet->hasPlanAtLeast('bisnis')) {
                $voucherResult = app(VoucherService::class)->validateAndCalculate(
                    $outlet,
                    $rawVoucherCode,
                    $afterDiscountAmount,
                    true,
                );
                $voucher = $voucherResult['voucher'];
                $voucherCodeSnapshot = $voucher->code;
                $voucherDiscountAmount = $voucherResult['discount_amount'];
            }

            $afterPromoAmount = max(0, $afterDiscountAmount - $voucherDiscountAmount);

            // Integrasi Member & Poin (Khusus Paket Bisnis)
            /** @var Member|null $member */
            $member = null;
            $pointsRedeemed = 0;
            $pointsDiscountAmount = 0;
            $pointsEarned = 0;

            if (! empty($data['member_id']) && $outlet->hasPlanAtLeast('bisnis')) {
                $member = Member::query()
                    ->where('outlet_id', $outlet->id)
                    ->lockForUpdate()
                    ->find($data['member_id']);

                if (! $member) {
                    throw ValidationException::withMessages([
                        'member_id' => 'Data member tidak ditemukan di outlet Anda.',
                    ]);
                }

                $requestedRedeem = max(0, (int) ($data['points_redeemed'] ?? 0));
                if ($requestedRedeem > 0) {
                    if ($requestedRedeem > $member->points_balance) {
                        throw ValidationException::withMessages([
                            'points_redeemed' => "Saldo poin member hanya {$member->points_balance} poin.",
                        ]);
                    }

                    $redeemValue = max(1, (int) ($outlet->point_redeem_value ?? 500));
                    $pointsRedeemed = $requestedRedeem;
                    $pointsDiscountAmount = min($afterPromoAmount, $pointsRedeemed * $redeemValue);
                }
            }

            $totalAmount = max(0, $afterPromoAmount - $pointsDiscountAmount);

            $paymentMethod = $data['payment_method'];
            $cashReceived = null;
            $changeAmount = null;
            $paymentAccountInfo = null;
            $customerName = $member?->name;
            $customerPhone = $member?->phone;
            $paidAmount = $totalAmount;
            $dueAmount = 0;
            $debtDueDate = null;
            $debtNotes = null;
            $status = Transaction::STATUS_COMPLETED;

            if ($paymentMethod === Transaction::PAYMENT_CASH) {
                $cashReceived = (int) ($data['cash_received'] ?? 0);
                if ($cashReceived < $totalAmount) {
                    throw ValidationException::withMessages([
                        'cash_received' => 'Uang tunai yang diterima kurang dari total tagihan.',
                    ]);
                }
                $changeAmount = $cashReceived - $totalAmount;
            } elseif ($paymentMethod === Transaction::PAYMENT_QRIS) {
                $paymentAccountInfo = 'QRIS Statis Outlet';
            } elseif ($paymentMethod === Transaction::PAYMENT_TRANSFER) {
                $accountId = $data['payment_account_id'] ?? null;
                $account = $accountId
                    ? OutletPaymentAccount::query()
                        ->where('outlet_id', $outlet->id)
                        ->where('is_active', true)
                        ->find($accountId)
                    : null;

                if (! $account) {
                    throw ValidationException::withMessages([
                        'payment_account_id' => 'Pilih rekening bank atau e-wallet tujuan transfer terlebih dahulu.',
                    ]);
                }

                $paymentAccountInfo = $account->formattedSummary();
            } elseif ($paymentMethod === Transaction::PAYMENT_DEBT) {
                $customerName = trim((string) ($data['customer_name'] ?? '')) ?: ($member?->name ?? '');
                if ($customerName === '') {
                    throw ValidationException::withMessages([
                        'customer_name' => 'Nama pelanggan wajib diisi untuk pencatatan kasbon.',
                    ]);
                }

                $customerPhone = trim((string) ($data['customer_phone'] ?? '')) ?: ($member?->phone ?? null);
                $debtNotes = trim((string) ($data['debt_notes'] ?? '')) ?: null;
                $debtDueDate = ! empty($data['debt_due_date']) ? $data['debt_due_date'] : null;

                $paidAmount = max(0, (int) ($data['paid_amount'] ?? 0));
                if ($totalAmount > 0 && $paidAmount >= $totalAmount) {
                    throw ValidationException::withMessages([
                        'paid_amount' => 'Nominal DP sudah menutup seluruh tagihan. Gunakan metode Tunai, QRIS, atau Transfer.',
                    ]);
                }

                $dueAmount = max(0, $totalAmount - $paidAmount);
                $status = Transaction::STATUS_UNPAID;
            }

            if ($member && $status === Transaction::STATUS_COMPLETED && $afterPromoAmount > 0) {
                $earnAmount = max(1000, (int) ($outlet->points_earn_amount ?? 10000));
                $pointsEarned = intdiv($afterPromoAmount, $earnAmount);
            }

            $transactedAtUtc = now('UTC');
            $invoiceNumber = $this->generateInvoiceNumber($outlet, $transactedAtUtc);
            $activeShiftId = CashierShift::query()
                ->where('outlet_id', $outlet->id)
                ->where('user_id', $cashier->id)
                ->where('status', CashierShift::STATUS_OPEN)
                ->latest('opened_at')
                ->value('id');

            $transaction = Transaction::query()->create([
                'outlet_id' => $outlet->id,
                'cashier_id' => $cashier->id,
                'shift_id' => $activeShiftId,
                'member_id' => $member?->id,
                'voucher_id' => $voucher?->id,
                'invoice_number' => $invoiceNumber,
                'transacted_at' => $transactedAtUtc,
                'order_type' => $data['order_type'],
                'subtotal_amount' => $subtotalAmount,
                'discount_type' => $discountType,
                'discount_value' => $discountValue,
                'discount_amount' => $discountAmount,
                'voucher_code_snapshot' => $voucherCodeSnapshot,
                'voucher_discount_amount' => $voucherDiscountAmount,
                'points_earned' => $pointsEarned,
                'points_redeemed' => $pointsRedeemed,
                'points_discount_amount' => $pointsDiscountAmount,
                'total_amount' => $totalAmount,
                'payment_method' => $paymentMethod,
                'payment_account_info' => $paymentAccountInfo,
                'customer_name' => $customerName,
                'customer_phone' => $customerPhone,
                'cash_received' => $cashReceived,
                'change_amount' => $changeAmount,
                'paid_amount' => $paidAmount,
                'due_amount' => $dueAmount,
                'debt_due_date' => $debtDueDate,
                'debt_notes' => $debtNotes,
                'status' => $status,
            ]);

            foreach ($preparedItems as $itemData) {
                TransactionItem::query()->create([
                    'transaction_id' => $transaction->id,
                    ...$itemData,
                ]);
            }

            // Tambah hitungan pemakaian voucher secara atomik
            if ($voucher) {
                $voucher->increment('used_count');
            }

            // Kurangi stok secara atomik hanya untuk menu yang dipantau
            foreach ($qtyPerMenu as $menuId => $deductQty) {
                /** @var Menu $menu */
                $menu = $menusById->get($menuId);
                if ($menu->track_stock) {
                    $menu->decrement('stock_qty', $deductQty);
                }
            }

            // Catat mutasi poin & statistik member secara atomik
            if ($member) {
                $runningBalance = $member->points_balance;

                if ($pointsRedeemed > 0) {
                    $runningBalance = max(0, $runningBalance - $pointsRedeemed);
                    MemberPointLedger::query()->create([
                        'outlet_id' => $outlet->id,
                        'member_id' => $member->id,
                        'transaction_id' => $transaction->id,
                        'type' => MemberPointLedger::TYPE_REDEEM,
                        'points_change' => -$pointsRedeemed,
                        'points_balance_after' => $runningBalance,
                        'description' => "Tukar {$pointsRedeemed} poin pada transaksi {$invoiceNumber}",
                        'created_by' => $cashier->id,
                    ]);
                }

                if ($pointsEarned > 0) {
                    $runningBalance += $pointsEarned;
                    MemberPointLedger::query()->create([
                        'outlet_id' => $outlet->id,
                        'member_id' => $member->id,
                        'transaction_id' => $transaction->id,
                        'type' => MemberPointLedger::TYPE_EARN,
                        'points_change' => $pointsEarned,
                        'points_balance_after' => $runningBalance,
                        'description' => "Poin belanja dari transaksi {$invoiceNumber}",
                        'created_by' => $cashier->id,
                    ]);
                }

                $member->update([
                    'points_balance' => $runningBalance,
                    'total_spent' => $member->total_spent + ($status === Transaction::STATUS_COMPLETED ? $totalAmount : 0),
                    'visits_count' => $member->visits_count + 1,
                    'last_visit_at' => $transactedAtUtc,
                ]);
            }

            return $transaction->load(['items', 'cashier:id,name', 'member', 'outlet']);
        });
    }

    /**
     * Menghitung rentang waktu lokal & UTC untuk filter riwayat transaksi.
     *
     * @return array{
     *     period: string,
     *     start_utc: Carbon,
     *     end_utc: Carbon,
     *     start_date: string,
     *     end_date: string,
     *     range_label: string
     * }
     */
    public function resolveHistoryDateRange(
        Outlet $outlet,
        string $period = 'today',
        ?string $startDate = null,
        ?string $endDate = null,
    ): array {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $nowLocal = Carbon::now($tz);

        $allowedPeriods = ['today', 'yesterday', 'last_7_days', 'month', 'last_month', 'custom'];
        $normalizedPeriod = in_array($period, $allowedPeriods, true) ? $period : 'today';

        $parseLocalDate = static function (?string $value) use ($tz): ?Carbon {
            if (! $value || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
                return null;
            }
            try {
                $parsed = Carbon::createFromFormat('Y-m-d', $value, $tz);

                return $parsed && $parsed->format('Y-m-d') === $value ? $parsed : null;
            } catch (\Throwable) {
                return null;
            }
        };

        switch ($normalizedPeriod) {
            case 'yesterday':
                $startLocal = $nowLocal->copy()->subDay()->startOfDay();
                $endLocal = $startLocal->copy()->endOfDay();
                break;

            case 'last_7_days':
                $startLocal = $nowLocal->copy()->subDays(6)->startOfDay();
                $endLocal = $nowLocal->copy()->endOfDay();
                break;

            case 'month':
                $startLocal = $nowLocal->copy()->startOfMonth()->startOfDay();
                $endLocal = $nowLocal->copy()->endOfMonth()->endOfDay();
                break;

            case 'last_month':
                $prevMonth = $nowLocal->copy()->subMonthNoOverflow();
                $startLocal = $prevMonth->copy()->startOfMonth()->startOfDay();
                $endLocal = $prevMonth->copy()->endOfMonth()->endOfDay();
                break;

            case 'custom':
                $parsedStart = $parseLocalDate($startDate) ?? $nowLocal->copy();
                $parsedEnd = $parseLocalDate($endDate) ?? $parsedStart->copy();

                if ($parsedStart->gt($parsedEnd)) {
                    [$parsedStart, $parsedEnd] = [$parsedEnd, $parsedStart];
                }

                $startLocal = $parsedStart->startOfDay();
                $endLocal = $parsedEnd->endOfDay();
                break;

            default:
                $normalizedPeriod = 'today';
                $startLocal = $nowLocal->copy()->startOfDay();
                $endLocal = $startLocal->copy()->endOfDay();
                break;
        }

        $shortMonths = [
            1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr', 5 => 'Mei', 6 => 'Jun',
            7 => 'Jul', 8 => 'Agu', 9 => 'Sep', 10 => 'Okt', 11 => 'Nov', 12 => 'Des',
        ];
        $fmtShort = static fn (Carbon $dt): string => sprintf(
            '%d %s %d',
            $dt->day,
            $shortMonths[$dt->month],
            $dt->year,
        );

        $startDateStr = $startLocal->format('Y-m-d');
        $endDateStr = $endLocal->format('Y-m-d');

        if ($startDateStr === $endDateStr) {
            $rangeLabel = $fmtShort($startLocal);
        } elseif ($startLocal->year === $endLocal->year) {
            $rangeLabel = sprintf(
                '%d %s – %d %s %d',
                $startLocal->day,
                $shortMonths[$startLocal->month],
                $endLocal->day,
                $shortMonths[$endLocal->month],
                $endLocal->year,
            );
        } else {
            $rangeLabel = "{$fmtShort($startLocal)} – {$fmtShort($endLocal)}";
        }

        return [
            'period' => $normalizedPeriod,
            'start_utc' => $startLocal->copy()->utc(),
            'end_utc' => $endLocal->copy()->utc(),
            'start_date' => $startDateStr,
            'end_date' => $endDateStr,
            'range_label' => $rangeLabel,
        ];
    }

    /**
     * Membangun query dasar riwayat transaksi sesuai periode, peran, pencarian, metode, dan status.
     *
     * @return Builder<Transaction>
     */
    public function buildHistoryQuery(
        Outlet $outlet,
        User $viewer,
        string $period = 'today',
        ?string $search = null,
        ?string $startDate = null,
        ?string $endDate = null,
        ?string $method = null,
        ?string $status = null,
    ): Builder {
        $range = $this->resolveHistoryDateRange($outlet, $period, $startDate, $endDate);

        $query = Transaction::query()
            ->where('outlet_id', $outlet->id)
            ->whereBetween('transacted_at', [$range['start_utc'], $range['end_utc']]);

        if ($viewer->isKasir()) {
            $query->where('cashier_id', $viewer->id);
        }

        $trimmedSearch = trim((string) $search);
        if ($trimmedSearch !== '') {
            $query->where(function (Builder $sub) use ($trimmedSearch): void {
                $sub->where('invoice_number', 'like', "%{$trimmedSearch}%")
                    ->orWhere('customer_name', 'like', "%{$trimmedSearch}%");
            });
        }

        $allowedMethods = [
            Transaction::PAYMENT_CASH,
            Transaction::PAYMENT_QRIS,
            Transaction::PAYMENT_TRANSFER,
            Transaction::PAYMENT_DEBT,
        ];
        if ($method && in_array($method, $allowedMethods, true)) {
            $query->where('payment_method', $method);
        }

        $allowedStatuses = [
            Transaction::STATUS_COMPLETED,
            Transaction::STATUS_UNPAID,
            Transaction::STATUS_VOID,
        ];
        if ($status && in_array($status, $allowedStatuses, true)) {
            $query->where('status', $status);
        }

        return $query;
    }

    /**
     * Menghitung ringkasan KPI seluruh transaksi dalam periode & pencarian aktif (lintas halaman pagination).
     *
     * @return array{
     *     completed_count: int,
     *     unpaid_count: int,
     *     unpaid_due_total: int,
     *     void_count: int,
     *     total_revenue: int,
     *     cash_total: int,
     *     non_cash_total: int
     * }
     */
    public function summarizeHistory(
        Outlet $outlet,
        User $viewer,
        string $period = 'today',
        ?string $search = null,
        ?string $startDate = null,
        ?string $endDate = null,
    ): array {
        $rows = $this->buildHistoryQuery($outlet, $viewer, $period, $search, $startDate, $endDate)
            ->get(['status', 'payment_method', 'debt_settled_method', 'total_amount', 'due_amount']);

        $completedCount = 0;
        $unpaidCount = 0;
        $unpaidDueTotal = 0;
        $voidCount = 0;
        $totalRevenue = 0;
        $cashTotal = 0;
        $nonCashTotal = 0;

        foreach ($rows as $row) {
            if ($row->status === Transaction::STATUS_COMPLETED) {
                $completedCount++;
                $amount = (int) $row->total_amount;
                $totalRevenue += $amount;

                $effectiveMethod = $row->payment_method === Transaction::PAYMENT_DEBT
                    ? ($row->debt_settled_method ?: Transaction::PAYMENT_CASH)
                    : $row->payment_method;

                if ($effectiveMethod === Transaction::PAYMENT_CASH) {
                    $cashTotal += $amount;
                } else {
                    $nonCashTotal += $amount;
                }
            } elseif ($row->status === Transaction::STATUS_UNPAID) {
                $unpaidCount++;
                $unpaidDueTotal += (int) $row->due_amount;
            } elseif ($row->status === Transaction::STATUS_VOID) {
                $voidCount++;
            }
        }

        return [
            'completed_count' => $completedCount,
            'unpaid_count' => $unpaidCount,
            'unpaid_due_total' => $unpaidDueTotal,
            'void_count' => $voidCount,
            'total_revenue' => $totalRevenue,
            'cash_total' => $cashTotal,
            'non_cash_total' => $nonCashTotal,
        ];
    }

    /**
     * Mengambil daftar riwayat transaksi terpaginasi sesuai filter periode, metode, status, dan hak akses peran.
     */
    public function paginateHistory(
        Outlet $outlet,
        User $viewer,
        string $period = 'today',
        ?string $search = null,
        ?string $startDate = null,
        ?string $endDate = null,
        ?string $method = null,
        ?string $status = null,
        int $perPage = 5,
    ): LengthAwarePaginator {
        $normalizedPerPage = in_array($perPage, [5, 10, 25, 50], true) ? $perPage : 5;

        return $this->buildHistoryQuery(
            $outlet,
            $viewer,
            $period,
            $search,
            $startDate,
            $endDate,
            $method,
            $status,
        )
            ->with(['items', 'cashier:id,name', 'voider:id,name', 'settler:id,name', 'outlet'])
            ->latest('transacted_at')
            ->orderByDesc('invoice_number')
            ->paginate($normalizedPerPage)
            ->withQueryString();
    }

    /**
     * Mengambil daftar riwayat transaksi sesuai filter periode/rentang tanggal dan hak akses peran.
     *
     * @return Collection<int, Transaction>
     */
    public function listHistory(
        Outlet $outlet,
        User $viewer,
        string $period = 'today',
        ?string $search = null,
        ?string $startDate = null,
        ?string $endDate = null,
    ): Collection {
        return $this->buildHistoryQuery($outlet, $viewer, $period, $search, $startDate, $endDate)
            ->with(['items', 'cashier:id,name', 'voider:id,name', 'settler:id,name', 'outlet'])
            ->latest('transacted_at')
            ->orderByDesc('invoice_number')
            ->get();
    }

    /**
     * Melunasi transaksi kasbon/hutang pelanggan dengan metode pembayaran yang dipilih (Tunai / QRIS / Transfer).
     */
    public function settleDebtTransaction(
        Outlet $outlet,
        User $actor,
        Transaction $transaction,
        string $settlementMethod,
        ?string $paymentAccountId = null,
    ): Transaction {
        if ($transaction->outlet_id !== $outlet->id) {
            throw new AccessDeniedHttpException('Anda tidak memiliki izin mengelola transaksi ini.');
        }

        if ($actor->isKasir() && $transaction->cashier_id !== $actor->id) {
            throw new AccessDeniedHttpException('Anda hanya dapat melunasi transaksi kasbon Anda sendiri.');
        }

        if (! $transaction->isUnpaid()) {
            throw ValidationException::withMessages([
                'settle' => 'Transaksi ini tidak dalam status kasbon belum lunas.',
            ]);
        }

        if (! in_array($settlementMethod, [
            Transaction::PAYMENT_CASH,
            Transaction::PAYMENT_QRIS,
            Transaction::PAYMENT_TRANSFER,
        ], true)) {
            throw ValidationException::withMessages([
                'settlement_method' => 'Pilih metode pelunasan Tunai, QRIS, atau Transfer.',
            ]);
        }

        $paymentAccountInfo = $transaction->payment_account_info;
        if ($settlementMethod === Transaction::PAYMENT_QRIS) {
            $paymentAccountInfo = 'QRIS Statis Outlet';
        } elseif ($settlementMethod === Transaction::PAYMENT_TRANSFER) {
            $account = $paymentAccountId
                ? OutletPaymentAccount::query()
                    ->where('outlet_id', $outlet->id)
                    ->where('is_active', true)
                    ->find($paymentAccountId)
                : null;

            if (! $account) {
                throw ValidationException::withMessages([
                    'payment_account_id' => 'Pilih rekening bank atau e-wallet tujuan pelunasan transfer.',
                ]);
            }

            $paymentAccountInfo = $account->formattedSummary();
        }

        $transaction->forceFill([
            'status' => Transaction::STATUS_COMPLETED,
            'paid_amount' => $transaction->total_amount,
            'due_amount' => 0,
            'debt_settled_at' => now('UTC'),
            'debt_settled_by' => $actor->id,
            'debt_settled_method' => $settlementMethod,
            'payment_account_info' => $paymentAccountInfo,
        ])->save();

        return $transaction->fresh(['items', 'cashier:id,name', 'voider:id,name', 'settler:id,name', 'outlet']);
    }

    /**
     * Membatalkan (void) transaksi oleh Owner dengan verifikasi password dan mengembalikan stok yang dipantau.
     */
    public function voidTransaction(Outlet $outlet, User $owner, Transaction $transaction, string $password): Transaction
    {
        if (! $owner->isOwner() || $transaction->outlet_id !== $outlet->id) {
            throw new AccessDeniedHttpException('Hanya pemilik outlet yang dapat membatalkan transaksi.');
        }

        if ($transaction->isVoid()) {
            throw ValidationException::withMessages([
                'void' => 'Transaksi ini sudah dibatalkan sebelumnya.',
            ]);
        }

        if (! Hash::check($password, $owner->password)) {
            throw ValidationException::withMessages([
                'password' => 'Password yang Anda masukkan tidak sesuai.',
            ]);
        }

        return DB::transaction(function () use ($outlet, $owner, $transaction): Transaction {
            $wasCompleted = $transaction->status === Transaction::STATUS_COMPLETED;

            $transaction->forceFill([
                'status' => Transaction::STATUS_VOID,
                'due_amount' => 0,
                'voided_at' => now('UTC'),
                'voided_by' => $owner->id,
            ])->save();

            // Kembalikan stok untuk item yang menunya masih ada dan dipantau stoknya
            $transaction->loadMissing('items');
            foreach ($transaction->items as $item) {
                if (! $item->menu_id) {
                    continue;
                }
                $menu = Menu::query()->lockForUpdate()->find($item->menu_id);
                if ($menu && $menu->track_stock) {
                    $menu->increment('stock_qty', $item->qty);
                }
            }

            // Kembalikan/sesuaikan poin & statistik member bila transaksi terhubung ke member
            if ($transaction->member_id) {
                $member = Member::query()->lockForUpdate()->find($transaction->member_id);
                if ($member) {
                    $netPointAdjustment = (int) $transaction->points_redeemed - (int) $transaction->points_earned;
                    $nextBalance = max(0, $member->points_balance + $netPointAdjustment);

                    if ($netPointAdjustment !== 0) {
                        MemberPointLedger::query()->create([
                            'outlet_id' => $outlet->id,
                            'member_id' => $member->id,
                            'transaction_id' => $transaction->id,
                            'type' => MemberPointLedger::TYPE_VOID_REFUND,
                            'points_change' => $netPointAdjustment,
                            'points_balance_after' => $nextBalance,
                            'description' => "Penyesuaian pembatalan (void) transaksi {$transaction->invoice_number}",
                            'created_by' => $owner->id,
                        ]);
                    }

                    $member->update([
                        'points_balance' => $nextBalance,
                        'total_spent' => max(0, $member->total_spent - ($wasCompleted ? $transaction->total_amount : 0)),
                        'visits_count' => max(0, $member->visits_count - 1),
                    ]);
                }
            }

            // Kembalikan kuota voucher bila transaksi menggunakan voucher
            if ($transaction->voucher_id) {
                $voucher = Voucher::query()->lockForUpdate()->find($transaction->voucher_id);
                if ($voucher && $voucher->used_count > 0) {
                    $voucher->decrement('used_count');
                }
            }

            return $transaction->fresh(['items', 'cashier:id,name', 'member', 'voider:id,name', 'settler:id,name', 'outlet']);
        });
    }

    /**
     * Format data struk siap ditampilkan, dicetak 58 mm, atau dibagikan ke WhatsApp.
     *
     * @return array<string, mixed>
     */
    public function formatReceipt(Transaction $transaction): array
    {
        $transaction->loadMissing(['items', 'cashier:id,name', 'member', 'outlet', 'voider:id,name', 'settler:id,name']);
        $outlet = $transaction->outlet;
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $localTime = OutletTime::toOutlet($transaction->transacted_at, $tz);

        $subtotalAmount = $transaction->subtotal_amount > 0
            ? $transaction->subtotal_amount
            : ($transaction->total_amount + $transaction->discount_amount + $transaction->voucher_discount_amount + $transaction->points_discount_amount);

        $paidAmount = $transaction->status === Transaction::STATUS_COMPLETED && $transaction->paid_amount === 0
            ? $transaction->total_amount
            : (int) $transaction->paid_amount;

        return [
            'id' => $transaction->id,
            'invoice_number' => $transaction->invoice_number,
            'date_time_label' => $localTime->format('d/m/Y H:i').' '.$outlet->timezoneShort(),
            'time_short_label' => $localTime->format('H:i').' '.$outlet->timezoneShort(),
            'order_type' => $transaction->order_type,
            'payment_method' => $transaction->payment_method,
            'payment_account_info' => $transaction->payment_account_info,
            'customer_name' => $transaction->customer_name,
            'customer_phone' => $transaction->customer_phone,
            'member_name' => $transaction->member?->name,
            'member_phone' => $transaction->member?->phone,
            'member_points_balance' => $transaction->member?->points_balance,
            'points_earned' => (int) ($transaction->points_earned ?? 0),
            'points_redeemed' => (int) ($transaction->points_redeemed ?? 0),
            'points_discount_amount' => (int) ($transaction->points_discount_amount ?? 0),
            'voucher_code' => $transaction->voucher_code_snapshot,
            'voucher_discount_amount' => (int) ($transaction->voucher_discount_amount ?? 0),
            'subtotal_amount' => $subtotalAmount,
            'discount_type' => $transaction->discount_type ?? Transaction::DISCOUNT_NONE,
            'discount_value' => $transaction->discount_value ?? 0,
            'discount_amount' => $transaction->discount_amount ?? 0,
            'total_amount' => $transaction->total_amount,
            'cash_received' => $transaction->cash_received,
            'change_amount' => $transaction->change_amount,
            'paid_amount' => $paidAmount,
            'due_amount' => (int) $transaction->due_amount,
            'debt_due_date' => $transaction->debt_due_date?->format('Y-m-d'),
            'debt_due_date_label' => $transaction->debt_due_date?->format('d/m/Y'),
            'debt_notes' => $transaction->debt_notes,
            'debt_settled_by_name' => $transaction->settler?->name,
            'debt_settled_method' => $transaction->debt_settled_method,
            'debt_settled_at_label' => $transaction->debt_settled_at
                ? OutletTime::toOutlet($transaction->debt_settled_at, $tz)->format('d/m/Y H:i').' '.$outlet->timezoneShort()
                : null,
            'status' => $transaction->status,
            'cashier_name' => $transaction->cashier?->name ?? '-',
            'voided_by_name' => $transaction->voider?->name,
            'voided_at_label' => $transaction->voided_at
                ? OutletTime::toOutlet($transaction->voided_at, $tz)->format('d/m/Y H:i').' '.$outlet->timezoneShort()
                : null,
            'outlet' => [
                'name' => $outlet->name,
                'address' => $outlet->address,
                'receipt_logo_url' => $outlet->receiptLogoUrl(),
                'receipt_footer' => $outlet->receipt_footer,
            ],
            'items' => $transaction->items->map(fn (TransactionItem $item) => [
                'id' => $item->id,
                'name' => $item->menu_name_snapshot,
                'price' => $item->price_snapshot,
                'qty' => $item->qty,
                'subtotal' => $item->subtotal,
                'notes' => $item->notes,
            ])->values()->all(),
        ];
    }

    protected function generateInvoiceNumber(Outlet $outlet, Carbon $utcNow): string
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $localDate = $utcNow->copy()->setTimezone($tz)->format('Y-m-d');
        [$startUtc, $endUtc] = OutletTime::dayRangeUtc($localDate, $tz);

        $dateCompact = str_replace('-', '', $localDate);
        $outletCode = strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $outlet->slug) ?: 'KK', 0, 3));

        $todayCount = Transaction::query()
            ->where('outlet_id', $outlet->id)
            ->whereBetween('transacted_at', [$startUtc, $endUtc])
            ->count();

        $sequence = $todayCount + 1;

        for ($attempt = 0; $attempt < 10; $attempt++) {
            $seqPadded = str_pad((string) ($sequence + $attempt), 3, '0', STR_PAD_LEFT);
            $candidate = "INV-{$outletCode}-{$dateCompact}-{$seqPadded}";

            if (! Transaction::query()->where('invoice_number', $candidate)->exists()) {
                return $candidate;
            }
        }

        return "INV-{$outletCode}-{$dateCompact}-".strtoupper(Str::random(4));
    }
}
