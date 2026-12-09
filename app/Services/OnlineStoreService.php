<?php

namespace App\Services;

use App\Models\CashierShift;
use App\Models\DeliveryZone;
use App\Models\Menu;
use App\Models\OnlineOrder;
use App\Models\OnlineOrderItem;
use App\Models\Outlet;
use App\Models\OutletPaymentAccount;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\User;
use App\Support\OutletTime;
use Carbon\Carbon;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class OnlineStoreService
{
    public const DELIVERY_FLAT = 'flat';

    public const DELIVERY_ZONE = 'zone';

    public const DELIVERY_MANUAL = 'manual';

    /**
     * Memperbarui pengaturan toko online, slug link, ongkir, biaya order, dan metode pembayaran.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateSettings(Outlet $outlet, array $data): Outlet
    {
        $rawSlug = trim((string) ($data['slug'] ?? $outlet->slug));
        $normalizedSlug = Str::slug($rawSlug);

        if ($normalizedSlug === '' || strlen($normalizedSlug) < 3) {
            throw ValidationException::withMessages([
                'slug' => 'Alamat link outlet minimal 3 karakter huruf atau angka.',
            ]);
        }

        $reserved = config('kasirkopi.reserved_slugs', []);
        if (in_array($normalizedSlug, $reserved, true)) {
            throw ValidationException::withMessages([
                'slug' => 'Alamat link tersebut tidak dapat digunakan. Pilih nama alamat lain.',
            ]);
        }

        $slugUsed = Outlet::query()
            ->where('slug', $normalizedSlug)
            ->where('id', '!=', $outlet->id)
            ->exists();

        if ($slugUsed) {
            throw ValidationException::withMessages([
                'slug' => 'Alamat link ini sudah digunakan outlet lain. Pilih nama alamat yang unik.',
            ]);
        }

        $allowCod = (bool) ($data['online_allow_cod'] ?? true);
        $allowTransfer = (bool) ($data['online_allow_transfer'] ?? true);
        $allowQris = (bool) ($data['online_allow_qris'] ?? true);

        if (! $allowCod && ! $allowTransfer && ! $allowQris) {
            throw ValidationException::withMessages([
                'online_allow_cod' => 'Aktifkan minimal satu metode pembayaran untuk pesanan online.',
            ]);
        }

        $orderFeeType = (string) ($data['online_order_fee_type'] ?? 'none');
        $orderFeeValue = max(0, (int) ($data['online_order_fee_value'] ?? 0));
        if ($orderFeeType === 'percent' && $orderFeeValue > 50) {
            throw ValidationException::withMessages([
                'online_order_fee_value' => 'Biaya order dalam persen maksimal 50%.',
            ]);
        }
        if ($orderFeeType === 'none') {
            $orderFeeValue = 0;
        }

        $freeMin = isset($data['free_delivery_min_order']) && $data['free_delivery_min_order'] !== '' && $data['free_delivery_min_order'] !== null
            ? max(0, (int) $data['free_delivery_min_order'])
            : null;
        if ($freeMin === 0) {
            $freeMin = null;
        }

        $outlet->update([
            'slug' => $normalizedSlug,
            'online_store_enabled' => (bool) ($data['online_store_enabled'] ?? false),
            'online_store_whatsapp' => trim((string) ($data['online_store_whatsapp'] ?? '')) ?: null,
            'online_store_description' => trim((string) ($data['online_store_description'] ?? '')) ?: null,
            'delivery_fee_mode' => (string) ($data['delivery_fee_mode'] ?? self::DELIVERY_FLAT),
            'delivery_flat_fee' => max(0, (int) ($data['delivery_flat_fee'] ?? 0)),
            'free_delivery_min_order' => $freeMin,
            'online_order_fee_type' => $orderFeeType,
            'online_order_fee_value' => $orderFeeValue,
            'online_allow_cod' => $allowCod,
            'online_allow_transfer' => $allowTransfer,
            'online_allow_qris' => $allowQris,
        ]);

        return $outlet->fresh();
    }

    public function createZone(Outlet $outlet, string $name, int $fee): DeliveryZone
    {
        $cleanName = trim($name);
        if ($cleanName === '') {
            throw ValidationException::withMessages([
                'name' => 'Nama zona atau area pengantaran wajib diisi.',
            ]);
        }

        $nextOrder = (int) ($outlet->deliveryZones()->max('sort_order') ?? 0) + 1;

        return DeliveryZone::query()->create([
            'outlet_id' => $outlet->id,
            'name' => mb_substr($cleanName, 0, 100),
            'fee' => max(0, $fee),
            'is_active' => true,
            'sort_order' => $nextOrder,
        ]);
    }

    public function deleteZone(Outlet $outlet, DeliveryZone $zone): void
    {
        if ($zone->outlet_id !== $outlet->id) {
            throw new AccessDeniedHttpException('Zona pengantaran ini bukan milik outlet Anda.');
        }

        $zone->delete();
    }

    /**
     * Membuat pesanan online baru dari pelanggan di halaman toko publik outlet.
     *
     * @param  array<string, mixed>  $data
     */
    public function placePublicOrder(Outlet $outlet, array $data, ?UploadedFile $proofFile = null): OnlineOrder
    {
        if (! $outlet->hasPlanAtLeast('starter') || ! $outlet->online_store_enabled) {
            throw ValidationException::withMessages([
                'items' => 'Toko online kedai ini sedang tidak menerima pesanan.',
            ]);
        }

        $requestedItems = $data['items'] ?? [];
        if (! is_array($requestedItems) || count($requestedItems) === 0) {
            throw ValidationException::withMessages([
                'items' => 'Pilih minimal satu menu sebelum mengirim pesanan.',
            ]);
        }

        $paymentMethod = (string) ($data['payment_method'] ?? OnlineOrder::PAYMENT_COD);
        if ($paymentMethod === OnlineOrder::PAYMENT_COD && ! $outlet->online_allow_cod) {
            throw ValidationException::withMessages(['payment_method' => 'Pembayaran COD tidak tersedia di outlet ini.']);
        }
        if ($paymentMethod === OnlineOrder::PAYMENT_TRANSFER && ! $outlet->online_allow_transfer) {
            throw ValidationException::withMessages(['payment_method' => 'Pembayaran Transfer tidak tersedia di outlet ini.']);
        }
        if ($paymentMethod === OnlineOrder::PAYMENT_QRIS && ! $outlet->online_allow_qris) {
            throw ValidationException::withMessages(['payment_method' => 'Pembayaran QRIS tidak tersedia di outlet ini.']);
        }

        $paymentAccountInfo = null;
        if ($paymentMethod === OnlineOrder::PAYMENT_TRANSFER) {
            $accountId = $data['payment_account_id'] ?? null;
            $account = $accountId
                ? OutletPaymentAccount::query()
                    ->where('outlet_id', $outlet->id)
                    ->where('is_active', true)
                    ->find($accountId)
                : $outlet->activePaymentAccounts()->first();

            if (! $account) {
                throw ValidationException::withMessages([
                    'payment_account_id' => 'Rekening transfer tujuan tidak tersedia.',
                ]);
            }
            $paymentAccountInfo = $account->formattedSummary();
        } elseif ($paymentMethod === OnlineOrder::PAYMENT_QRIS) {
            $paymentAccountInfo = 'QRIS Statis '.$outlet->name;
        }

        if (in_array($paymentMethod, [OnlineOrder::PAYMENT_TRANSFER, OnlineOrder::PAYMENT_QRIS], true) && ! $proofFile) {
            throw ValidationException::withMessages([
                'payment_proof' => 'Unggah bukti transfer atau pembayaran QRIS terlebih dahulu.',
            ]);
        }

        return DB::transaction(function () use ($outlet, $data, $requestedItems, $paymentMethod, $paymentAccountInfo, $proofFile): OnlineOrder {
            $menuIds = collect($requestedItems)->pluck('menu_id')->unique()->values();
            $menusById = Menu::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->whereIn('id', $menuIds)
                ->get()
                ->keyBy('id');

            $qtyPerMenu = [];
            foreach ($requestedItems as $row) {
                $qtyPerMenu[$row['menu_id']] = ($qtyPerMenu[$row['menu_id']] ?? 0) + max(1, (int) ($row['qty'] ?? 1));
            }

            $preparedItems = [];
            $subtotalAmount = 0;

            foreach ($requestedItems as $row) {
                /** @var Menu|null $menu */
                $menu = $menusById->get($row['menu_id'] ?? '');
                if (! $menu) {
                    throw ValidationException::withMessages([
                        'items' => 'Sebagian menu yang dipilih sedang tidak tersedia. Muat ulang halaman lalu coba lagi.',
                    ]);
                }

                $qty = max(1, (int) ($row['qty'] ?? 1));
                $lineSubtotal = $menu->price * $qty;
                $subtotalAmount += $lineSubtotal;
                $note = trim((string) ($row['notes'] ?? ''));

                $preparedItems[] = [
                    'menu_id' => $menu->id,
                    'menu_name_snapshot' => $menu->name,
                    'price_snapshot' => $menu->price,
                    'qty' => $qty,
                    'subtotal' => $lineSubtotal,
                    'notes' => $note !== '' ? mb_substr($note, 0, 255) : null,
                ];
            }

            foreach ($qtyPerMenu as $menuId => $neededQty) {
                /** @var Menu $menu */
                $menu = $menusById->get($menuId);
                if ($menu->track_stock && (int) ($menu->stock_qty ?? 0) < $neededQty) {
                    throw ValidationException::withMessages([
                        'items' => "Stok {$menu->name} tersisa ".(int) ($menu->stock_qty ?? 0).", tidak cukup untuk {$neededQty} pesanan.",
                    ]);
                }
            }

            // Hitung ongkos kirim sesuai pengaturan outlet
            $deliveryMode = $outlet->delivery_fee_mode ?: self::DELIVERY_FLAT;
            $deliveryFee = 0;
            $deliveryZoneName = null;

            if ($deliveryMode === self::DELIVERY_ZONE) {
                $zoneId = $data['delivery_zone_id'] ?? null;
                $zone = $zoneId
                    ? DeliveryZone::query()
                        ->where('outlet_id', $outlet->id)
                        ->where('is_active', true)
                        ->find($zoneId)
                    : null;

                if (! $zone) {
                    throw ValidationException::withMessages([
                        'delivery_zone_id' => 'Pilih area atau zona pengantaran terlebih dahulu.',
                    ]);
                }

                $deliveryZoneName = $zone->name;
                $deliveryFee = (int) $zone->fee;
            } elseif ($deliveryMode === self::DELIVERY_FLAT) {
                $deliveryFee = (int) ($outlet->delivery_flat_fee ?? 0);
            } else {
                // Mode manual: ongkir dikonfirmasi lewat WhatsApp
                $deliveryFee = 0;
            }

            // Gratis ongkir di atas minimal belanja (berlaku untuk flat & zone)
            if (
                $deliveryMode !== self::DELIVERY_MANUAL
                && $outlet->free_delivery_min_order
                && $subtotalAmount >= (int) $outlet->free_delivery_min_order
            ) {
                $deliveryFee = 0;
            }

            // Hitung biaya order online (bukan pajak)
            $orderFee = 0;
            if ($outlet->online_order_fee_type === 'nominal') {
                $orderFee = (int) ($outlet->online_order_fee_value ?? 0);
            } elseif ($outlet->online_order_fee_type === 'percent') {
                $orderFee = (int) round($subtotalAmount * (((int) ($outlet->online_order_fee_value ?? 0)) / 100));
            }

            $totalAmount = $subtotalAmount + $deliveryFee + $orderFee;

            $proofPath = null;
            if ($proofFile) {
                $proofPath = $proofFile->store('online-order-proofs', 'public');
            }

            $orderedAtUtc = now('UTC');
            $orderCode = $this->generateOrderCode($outlet, $orderedAtUtc);

            $order = OnlineOrder::query()->create([
                'outlet_id' => $outlet->id,
                'order_code' => $orderCode,
                'status' => OnlineOrder::STATUS_RECEIVED,
                'customer_name' => mb_substr(trim((string) $data['customer_name']), 0, 120),
                'customer_phone' => mb_substr(trim((string) $data['customer_phone']), 0, 30),
                'delivery_address' => trim((string) $data['delivery_address']),
                'delivery_notes' => trim((string) ($data['delivery_notes'] ?? '')) ?: null,
                'delivery_zone_name' => $deliveryZoneName,
                'delivery_fee_mode' => $deliveryMode,
                'subtotal_amount' => $subtotalAmount,
                'delivery_fee' => $deliveryFee,
                'order_fee' => $orderFee,
                'total_amount' => $totalAmount,
                'payment_method' => $paymentMethod,
                'payment_account_info' => $paymentAccountInfo,
                'payment_proof_path' => $proofPath,
                'ordered_at' => $orderedAtUtc,
            ]);

            foreach ($preparedItems as $itemData) {
                OnlineOrderItem::query()->create([
                    'online_order_id' => $order->id,
                    ...$itemData,
                ]);
            }

            return $order->load(['items', 'outlet']);
        });
    }

    /**
     * Memperbarui status pesanan antar (diterima -> diproses -> diantar -> selesai / dibatalkan).
     * Saat status menjadi "selesai", transaksi otomatis dicatat ke pembukuan outlet & stok dipantau dikurangi.
     */
    public function updateOrderStatus(
        OnlineOrder $order,
        User $actor,
        string $nextStatus,
        ?string $cancelReason = null,
        ?int $manualDeliveryFee = null
    ): OnlineOrder {
        if ($order->outlet_id !== $actor->outlet_id) {
            throw new AccessDeniedHttpException('Pesanan ini tidak terdaftar di outlet Anda.');
        }

        return DB::transaction(function () use ($order, $actor, $nextStatus, $cancelReason, $manualDeliveryFee): OnlineOrder {
            /** @var OnlineOrder $locked */
            $locked = OnlineOrder::query()
                ->with(['items', 'outlet'])
                ->where('id', $order->id)
                ->where('outlet_id', $actor->outlet_id)
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($locked->status, [OnlineOrder::STATUS_COMPLETED, OnlineOrder::STATUS_CANCELLED], true)) {
                throw ValidationException::withMessages([
                    'status' => 'Pesanan ini sudah selesai atau dibatalkan sehingga tidak dapat diubah lagi.',
                ]);
            }

            $updates = [
                'status' => $nextStatus,
                'handled_by' => $actor->id,
            ];

            // Izinkan penyesuaian ongkir manual sebelum pesanan selesai
            if ($manualDeliveryFee !== null && $locked->delivery_fee_mode === self::DELIVERY_MANUAL) {
                $safeFee = max(0, $manualDeliveryFee);
                $updates['delivery_fee'] = $safeFee;
                $updates['total_amount'] = (int) $locked->subtotal_amount + $safeFee + (int) $locked->order_fee;
            }

            if ($nextStatus === OnlineOrder::STATUS_PROCESSING && ! $locked->payment_confirmed_at && $locked->payment_method !== OnlineOrder::PAYMENT_COD) {
                $updates['payment_confirmed_at'] = now('UTC');
            }

            if ($nextStatus === OnlineOrder::STATUS_CANCELLED) {
                $updates['cancelled_at'] = now('UTC');
                $updates['cancel_reason'] = trim((string) ($cancelReason ?? '')) ?: 'Dibatalkan oleh outlet';
            }

            if ($nextStatus === OnlineOrder::STATUS_COMPLETED) {
                $completedAtUtc = now('UTC');
                $updates['completed_at'] = $completedAtUtc;
                if (! $locked->payment_confirmed_at) {
                    $updates['payment_confirmed_at'] = $completedAtUtc;
                }

                // Catat ke tabel transactions secara atomik jika belum pernah tercatat
                if (! $locked->transaction_id) {
                    $finalTotal = (int) ($updates['total_amount'] ?? $locked->total_amount);
                    $txPaymentMethod = match ($locked->payment_method) {
                        OnlineOrder::PAYMENT_QRIS => Transaction::PAYMENT_QRIS,
                        OnlineOrder::PAYMENT_TRANSFER => Transaction::PAYMENT_TRANSFER,
                        default => Transaction::PAYMENT_CASH,
                    };

                    $activeShiftId = CashierShift::query()
                        ->where('outlet_id', $locked->outlet_id)
                        ->where('user_id', $actor->id)
                        ->where('status', CashierShift::STATUS_OPEN)
                        ->latest('opened_at')
                        ->value('id');

                    $invoiceNo = $this->generateOnlineInvoiceNumber($locked->outlet, $completedAtUtc);

                    $transaction = Transaction::query()->create([
                        'outlet_id' => $locked->outlet_id,
                        'cashier_id' => $actor->id,
                        'shift_id' => $activeShiftId,
                        'invoice_number' => $invoiceNo,
                        'transacted_at' => $completedAtUtc,
                        'order_type' => Transaction::ORDER_TAKE_AWAY,
                        'subtotal_amount' => $finalTotal,
                        'discount_type' => Transaction::DISCOUNT_NONE,
                        'discount_value' => 0,
                        'discount_amount' => 0,
                        'total_amount' => $finalTotal,
                        'payment_method' => $txPaymentMethod,
                        'payment_account_info' => $locked->payment_account_info ?: 'Pesanan Antar Online',
                        'customer_name' => $locked->customer_name,
                        'customer_phone' => $locked->customer_phone,
                        'cash_received' => $txPaymentMethod === Transaction::PAYMENT_CASH ? $finalTotal : null,
                        'change_amount' => $txPaymentMethod === Transaction::PAYMENT_CASH ? 0 : null,
                        'paid_amount' => $finalTotal,
                        'due_amount' => 0,
                        'status' => Transaction::STATUS_COMPLETED,
                    ]);

                    foreach ($locked->items as $item) {
                        TransactionItem::query()->create([
                            'transaction_id' => $transaction->id,
                            'menu_id' => $item->menu_id,
                            'menu_name_snapshot' => $item->menu_name_snapshot,
                            'price_snapshot' => $item->price_snapshot,
                            'qty' => $item->qty,
                            'subtotal' => $item->subtotal,
                            'notes' => $item->notes,
                        ]);

                        if ($item->menu_id) {
                            $menu = Menu::query()
                                ->where('outlet_id', $locked->outlet_id)
                                ->where('id', $item->menu_id)
                                ->lockForUpdate()
                                ->first();

                            if ($menu && $menu->track_stock) {
                                $nextStock = max(0, (int) ($menu->stock_qty ?? 0) - (int) $item->qty);
                                $menu->update(['stock_qty' => $nextStock]);
                            }
                        }
                    }

                    $updates['transaction_id'] = $transaction->id;
                }
            }

            $locked->update($updates);

            return $locked->fresh(['items', 'handler:id,name', 'outlet']);
        });
    }

    /**
     * Format pesanan online siap tampil di UI.
     *
     * @return array<string, mixed>
     */
    public function formatOrder(OnlineOrder $order, Outlet $outlet): array
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $tzShort = $outlet->timezoneShort();
        $orderedLocal = Carbon::parse($order->ordered_at, 'UTC')->setTimezone($tz);

        $digitsPhone = preg_replace('/\D/', '', (string) $order->customer_phone) ?: '';
        if (str_starts_with($digitsPhone, '0')) {
            $digitsPhone = '62'.substr($digitsPhone, 1);
        }

        return [
            'id' => $order->id,
            'order_code' => $order->order_code,
            'status' => $order->status,
            'status_label' => $order->statusLabel(),
            'customer_name' => $order->customer_name,
            'customer_phone' => $order->customer_phone,
            'customer_wa_url' => $digitsPhone !== '' ? "https://wa.me/{$digitsPhone}" : null,
            'delivery_address' => $order->delivery_address,
            'delivery_notes' => $order->delivery_notes,
            'delivery_zone_name' => $order->delivery_zone_name,
            'delivery_fee_mode' => $order->delivery_fee_mode,
            'subtotal_amount' => (int) $order->subtotal_amount,
            'delivery_fee' => (int) $order->delivery_fee,
            'order_fee' => (int) $order->order_fee,
            'total_amount' => (int) $order->total_amount,
            'payment_method' => $order->payment_method,
            'payment_method_label' => $order->paymentMethodLabel(),
            'payment_account_info' => $order->payment_account_info,
            'payment_proof_url' => $order->paymentProofUrl(),
            'handled_by_name' => $order->handler?->name,
            'ordered_at_label' => $orderedLocal->format('d/m/Y H:i').' '.$tzShort,
            'ordered_time_only' => $orderedLocal->format('H:i').' '.$tzShort,
            'cancel_reason' => $order->cancel_reason,
            'transaction_id' => $order->transaction_id,
            'items' => $order->items->map(fn (OnlineOrderItem $item) => [
                'id' => $item->id,
                'name' => $item->menu_name_snapshot,
                'price' => (int) $item->price_snapshot,
                'qty' => (int) $item->qty,
                'subtotal' => (int) $item->subtotal,
                'notes' => $item->notes,
            ])->values()->all(),
        ];
    }

    private function generateOrderCode(Outlet $outlet, Carbon $utcTime): string
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $datePart = $utcTime->copy()->setTimezone($tz)->format('Ymd');

        for ($i = 0; $i < 15; $i++) {
            $suffix = str_pad((string) random_int(1, 9999), 4, '0', STR_PAD_LEFT);
            $code = "ORD-{$datePart}-{$suffix}";
            if (! OnlineOrder::query()->where('order_code', $code)->exists()) {
                return $code;
            }
        }

        return 'ORD-'.$datePart.'-'.strtoupper(Str::random(5));
    }

    private function generateOnlineInvoiceNumber(Outlet $outlet, Carbon $utcTime): string
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $datePart = $utcTime->copy()->setTimezone($tz)->format('Ymd');
        $prefix = strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $outlet->name) ?: 'KSR', 0, 3));

        for ($i = 0; $i < 15; $i++) {
            $suffix = str_pad((string) random_int(1, 9999), 4, '0', STR_PAD_LEFT);
            $invoice = "INV-{$prefix}-{$datePart}-O{$suffix}";
            if (! Transaction::query()->where('invoice_number', $invoice)->exists()) {
                return $invoice;
            }
        }

        return "INV-{$prefix}-{$datePart}-".strtoupper(Str::random(5));
    }
}
