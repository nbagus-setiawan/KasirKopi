<?php

namespace App\Services;

use App\Mail\SubscriptionActivatedMail;
use App\Mail\SubscriptionRejectedMail;
use App\Models\Outlet;
use App\Models\SubscriptionInvoice;
use App\Models\User;
use App\Support\Money;
use App\Support\OutletSlug;
use App\Support\OutletTime;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\ValidationException;
use Throwable;

class SubscriptionService
{
    /**
     * Ambil konfigurasi harga lisensi (Bayar Sekali / Langganan 2 Bulan).
     *
     * @return array{plan: string, plan_name: string, cycle: string, cycle_label: string, months: int, normal_price: int, promo_price: int, discount_label: string}
     */
    public function resolvePricing(string $plan, string $cycle = '2_months'): array
    {
        $licenses = config('kasirkopi.licenses', []);

        if ($plan === 'offline_lifetime') {
            $meta = $licenses['offline_lifetime'];

            return [
                'plan' => 'offline_lifetime',
                'plan_name' => $meta['name'],
                'cycle' => 'lifetime',
                'cycle_label' => $meta['period_label'],
                'months' => 0,
                'normal_price' => (int) $meta['normal_price'],
                'promo_price' => (int) $meta['promo_price'],
                'discount_label' => (string) $meta['discount_label'],
            ];
        }

        $meta = $licenses['online_subscription'];

        return [
            'plan' => 'online_subscription',
            'plan_name' => $meta['name'],
            'cycle' => '2_months',
            'cycle_label' => $meta['period_label'],
            'months' => (int) ($meta['duration_months'] ?? 2),
            'normal_price' => (int) $meta['normal_price'],
            'promo_price' => (int) $meta['promo_price'],
            'discount_label' => (string) $meta['discount_label'],
        ];
    }

    /**
     * Siapkan kandidat kode unik 3 digit (001-999) yang belum dipakai pada tujuan transfer dan nominal yang sama.
     */
    public function suggestUniqueCode(string $channelKey, int $baseAmount): int
    {
        for ($i = 0; $i < 25; $i++) {
            $candidate = random_int(101, 989);
            $pendingKey = "{$channelKey}:".($baseAmount + $candidate);

            if (! SubscriptionInvoice::query()->where('pending_unique_key', $pendingKey)->exists()) {
                return $candidate;
            }
        }

        return random_int(1, 999);
    }

    /**
     * Simpan pengajuan pembayaran/upgrade paket Starter atau Bisnis berdasarkan data identitas pembeli.
     *
     * @param  array<string, mixed>  $data
     */
    public function submitPaymentProof(?User $authenticatedOwner, array $data, UploadedFile $proofFile): SubscriptionInvoice
    {
        $pricing = $this->resolvePricing($data['plan'], $data['billing_cycle']);
        $channelKey = (string) $data['payment_channel'];
        $channels = config('kasirkopi.payment_channels', []);

        if (! isset($channels[$channelKey])) {
            throw ValidationException::withMessages([
                'payment_channel' => 'Pilih tujuan transfer DANA, SeaBank, atau BNI.',
            ]);
        }

        $proofPath = $proofFile->store('payment-proofs', 'public');
        $expiryHours = (int) config('kasirkopi.invoice_expiry_hours', 24);
        $preferredCode = isset($data['unique_code']) ? (int) $data['unique_code'] : null;

        $normalizedEmail = mb_strtolower(trim((string) ($authenticatedOwner?->email ?? $data['email'])));
        $buyerName = trim((string) ($data['owner_name'] ?? $authenticatedOwner?->name ?? 'Pemilik Outlet'));
        $buyerPhone = trim((string) ($data['buyer_phone'] ?? ''));
        $outletName = trim((string) ($data['outlet_name'] ?? $authenticatedOwner?->outlet?->name ?? 'Outlet'));

        $invoice = DB::transaction(function () use (
            $authenticatedOwner,
            $normalizedEmail,
            $buyerName,
            $buyerPhone,
            $outletName,
            $pricing,
            $channelKey,
            $proofPath,
            $expiryHours,
            $preferredCode
        ) {
            // Kosongkan kunci kode unik pada tagihan menunggu yang sudah melewati 24 jam
            SubscriptionInvoice::query()
                ->where('status', SubscriptionInvoice::STATUS_WAITING)
                ->where('expires_at', '<', now())
                ->update([
                    'status' => SubscriptionInvoice::STATUS_EXPIRED,
                    'pending_unique_key' => null,
                ]);

            // Tautkan otomatis ke akun Owner jika sudah login atau email cocok dengan akun Owner yang ada
            $linkedOwner = $authenticatedOwner
                ?? User::query()
                    ->where('email', $normalizedEmail)
                    ->where('role', User::ROLE_OWNER)
                    ->first();

            $linkedOutlet = $linkedOwner?->outlet;
            $attempts = 0;

            while ($attempts < 25) {
                $attempts++;

                $uniqueCode = ($attempts === 1 && $preferredCode && $preferredCode >= 1 && $preferredCode <= 999)
                    ? $preferredCode
                    : random_int(1, 999);

                $totalAmount = $pricing['promo_price'] + $uniqueCode;
                $pendingKey = "{$channelKey}:{$totalAmount}";

                if (SubscriptionInvoice::query()->where('pending_unique_key', $pendingKey)->exists()) {
                    continue;
                }

                $invoiceNumber = sprintf(
                    'SUB-%s-%04d',
                    now()->format('Ymd'),
                    SubscriptionInvoice::whereDate('created_at', today())->count() + random_int(1, 99)
                );

                try {
                    return SubscriptionInvoice::create([
                        'invoice_number' => $invoiceNumber,
                        'outlet_id' => $linkedOutlet?->id,
                        'user_id' => $linkedOwner?->id,
                        'owner_name' => $buyerName,
                        'email' => $normalizedEmail,
                        'buyer_phone' => $buyerPhone !== '' ? $buyerPhone : null,
                        'outlet_name' => $outletName,
                        'outlet_address' => $linkedOutlet?->address,
                        'plan' => $pricing['plan'],
                        'billing_cycle' => $pricing['cycle'],
                        'payment_channel' => $channelKey,
                        'normal_amount' => $pricing['normal_price'],
                        'base_amount' => $pricing['promo_price'],
                        'unique_code' => $uniqueCode,
                        'total_amount' => $totalAmount,
                        'pending_unique_key' => $pendingKey,
                        'proof_image_path' => $proofPath,
                        'status' => SubscriptionInvoice::STATUS_WAITING,
                        'expires_at' => now()->addHours($expiryHours),
                    ]);
                } catch (QueryException) {
                    continue;
                }
            }

            throw ValidationException::withMessages([
                'payment_channel' => 'Gagal menyiapkan tagihan pembayaran. Silakan kirim ulang.',
            ]);
        });

        Log::info('[KasirKopi Mail] Bukti pembayaran diterima — Menunggu konfirmasi admin', [
            'invoice_number' => $invoice->invoice_number,
            'buyer_name' => $invoice->owner_name,
            'email' => $invoice->email,
            'buyer_phone' => $invoice->buyer_phone,
            'outlet' => $invoice->outlet_name,
            'plan' => $pricing['plan_name'],
            'cycle' => $pricing['cycle_label'],
            'channel' => $channels[$channelKey]['label'],
            'total_amount' => Money::format($invoice->total_amount),
            'next_email_notice' => 'Setelah dikonfirmasi admin, aktivasi lisensi akan dikirim ke '.$invoice->email,
        ]);

        return $invoice->fresh();
    }

    /**
     * Konfirmasi pembayaran oleh Admin.
     * Dilindungi lockForUpdate agar tekan ganda tidak mengaktifkan paket dua kali.
     */
    public function confirmInvoice(
        SubscriptionInvoice $invoice,
        ?string $reviewerId = null,
        ?string $reviewerName = null,
        ?bool &$alreadyProcessed = null,
    ): SubscriptionInvoice {
        $alreadyProcessed = false;
        $expiresAtLabel = null;
        $pricing = $this->resolvePricing($invoice->plan, $invoice->billing_cycle);

        $updated = DB::transaction(function () use ($invoice, $reviewerName, $pricing, &$alreadyProcessed, &$expiresAtLabel) {
            /** @var SubscriptionInvoice $locked */
            $locked = SubscriptionInvoice::query()
                ->with('outlet')
                ->whereKey($invoice->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status !== SubscriptionInvoice::STATUS_WAITING) {
                $alreadyProcessed = true;

                return $locked;
            }

            // Jika pembeli sempat mendaftar dengan email sama sebelum dikonfirmasi, kaitkan otomatis
            $targetUser = $locked->user;
            $targetOutlet = $locked->outlet;
            if (! $targetUser) {
                $existingOwner = User::query()
                    ->where('email', mb_strtolower(trim($locked->email)))
                    ->where('role', User::ROLE_OWNER)
                    ->with('outlet')
                    ->first();

                if ($existingOwner && $existingOwner->outlet) {
                    $targetUser = $existingOwner;
                    $targetOutlet = $existingOwner->outlet;
                }
            }

            $locked->update([
                'user_id' => $targetUser?->id ?? $locked->user_id,
                'outlet_id' => $targetOutlet?->id ?? $locked->outlet_id,
                'status' => SubscriptionInvoice::STATUS_CONFIRMED,
                'pending_unique_key' => null,
                'confirmed_at' => now(),
                'reviewed_by_name' => $reviewerName,
            ]);

            if ($targetOutlet) {
                $baseDate = ($targetOutlet->license_expires_at && $targetOutlet->license_expires_at->isFuture())
                    ? $targetOutlet->license_expires_at->copy()
                    : now();
                $newExpiry = $baseDate->addMonths(max(2, $pricing['months']));

                $targetOutlet->update([
                    'subscription_plan' => 'bisnis',
                    'subscription_expires_at' => $newExpiry,
                    'license_type' => Outlet::LICENSE_ONLINE_SUBSCRIPTION,
                    'license_status' => Outlet::STATUS_ACTIVE,
                    'max_cashiers' => 10,
                    'activated_at' => $targetOutlet->activated_at ?? now('UTC'),
                    'license_expires_at' => $newExpiry,
                ]);

                $tz = $targetOutlet->timezone ?: config('kasirkopi.default_timezone', 'Asia/Jakarta');
                $expiresAtLabel = OutletTime::toOutlet($newExpiry, $tz)->format('d/m/Y H:i').' '.OutletTime::shortLabel($tz);
            }

            return $locked->fresh(['outlet', 'user']);
        });

        if (! $alreadyProcessed) {
            $activationUrl = $this->buildActivationUrl($updated);

            try {
                Mail::to($updated->email)->send(new SubscriptionActivatedMail(
                    invoice: $updated,
                    planName: $pricing['plan_name'],
                    cycleLabel: $pricing['cycle_label'],
                    expiresAtLabel: $expiresAtLabel,
                    activationUrl: $activationUrl,
                ));
            } catch (Throwable $e) {
                Log::warning('[KasirKopi Mail] Gagal mengirim email aktivasi paket.', [
                    'invoice_number' => $updated->invoice_number,
                    'email' => $updated->email,
                    'error' => $e->getMessage(),
                ]);
            }

            Log::info('[KasirKopi Mail] Aktivasi paket berhasil — Silakan login di sini', [
                'email' => $updated->email,
                'invoice_number' => $updated->invoice_number,
                'outlet' => $updated->outlet_name,
                'plan' => $updated->plan,
                'reviewed_by' => $reviewerName,
                'action_url' => $activationUrl ?: url('/masuk'),
                'message' => $activationUrl
                    ? 'Pembayaran paket '.$pricing['plan_name'].' dikonfirmasi. Buat password dan masuk di sini: '.$activationUrl
                    : 'Pembayaran paket '.$pricing['plan_name'].' Anda telah dikonfirmasi. Silakan login di sini: '.url('/masuk'),
            ]);
        }

        return $updated;
    }

    /**
     * Mengecek apakah pembeli pada tagihan yang sudah dikonfirmasi perlu membuat password/PIN akun baru.
     */
    public function needsAccountSetup(SubscriptionInvoice $invoice): bool
    {
        if ($invoice->status !== SubscriptionInvoice::STATUS_CONFIRMED) {
            return false;
        }

        if ($invoice->user_id !== null) {
            return false;
        }

        return ! User::query()
            ->where('email', mb_strtolower(trim($invoice->email)))
            ->exists();
    }

    /**
     * Membuat tautan aktivasi akun bertanda tangan aman (berlaku 7 hari) bagi pembeli baru.
     */
    public function buildActivationUrl(SubscriptionInvoice $invoice): ?string
    {
        if (! $this->needsAccountSetup($invoice)) {
            return null;
        }

        return URL::temporarySignedRoute(
            'subscription.activate',
            now()->addDays(7),
            ['invoice' => $invoice->id],
        );
    }

    /**
     * Membuat akun Owner + Outlet berpaket aktif dari tagihan yang sudah dikonfirmasi admin.
     */
    public function activateAccountFromInvoice(
        SubscriptionInvoice $invoice,
        string $password,
        string $pin,
        ?string $outletAddress = null,
        ?string $timezone = null,
    ): User {
        $pricing = $this->resolvePricing($invoice->plan, $invoice->billing_cycle);

        return DB::transaction(function () use ($invoice, $password, $pin, $outletAddress, $timezone, $pricing): User {
            /** @var SubscriptionInvoice $locked */
            $locked = SubscriptionInvoice::query()
                ->whereKey($invoice->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status !== SubscriptionInvoice::STATUS_CONFIRMED) {
                throw ValidationException::withMessages([
                    'password' => 'Tagihan ini belum dikonfirmasi sehingga akun belum dapat diaktifkan.',
                ]);
            }

            if ($locked->user_id !== null) {
                throw ValidationException::withMessages([
                    'password' => 'Akun untuk tagihan ini sudah diaktifkan sebelumnya. Silakan masuk di halaman login.',
                ]);
            }

            $normalizedEmail = mb_strtolower(trim($locked->email));
            if (User::query()->where('email', $normalizedEmail)->exists()) {
                throw ValidationException::withMessages([
                    'password' => 'Email ini sudah memiliki akun terdaftar. Silakan masuk di halaman login.',
                ]);
            }

            $outletName = trim($locked->outlet_name);
            $resolvedTz = OutletTime::normalizeTimezone($timezone);
            $startAt = $locked->confirmed_at ? $locked->confirmed_at->copy() : now();

            $outlet = Outlet::query()->create([
                'name' => $outletName,
                'slug' => OutletSlug::generateUnique($outletName),
                'address' => trim((string) ($outletAddress ?: $locked->outlet_address ?: '')),
                'timezone' => $resolvedTz,
                'receipt_footer' => "Terima kasih sudah berkunjung ke {$outletName}!",
                'subscription_plan' => $locked->plan,
                'subscription_expires_at' => $startAt->addMonths($pricing['months']),
            ]);

            $user = User::query()->create([
                'outlet_id' => $outlet->id,
                'name' => trim($locked->owner_name),
                'email' => $normalizedEmail,
                'password' => $password,
                'pin' => $pin,
                'role' => User::ROLE_OWNER,
                'is_active' => true,
            ]);

            $locked->update([
                'outlet_id' => $outlet->id,
                'user_id' => $user->id,
            ]);

            return $user;
        });
    }

    /**
     * Penolakan pembayaran oleh Admin beserta alasan.
     * Dilindungi lockForUpdate agar tidak diproses dua kali.
     */
    public function rejectInvoice(
        SubscriptionInvoice $invoice,
        string $reason,
        ?string $reviewerId = null,
        ?string $reviewerName = null,
        ?bool &$alreadyProcessed = null,
    ): SubscriptionInvoice {
        $alreadyProcessed = false;
        $cleanReason = trim($reason) !== '' ? trim($reason) : 'Bukti transfer belum sesuai mutasi rekening.';
        $pricing = $this->resolvePricing($invoice->plan, $invoice->billing_cycle);

        $updated = DB::transaction(function () use ($invoice, $cleanReason, $reviewerName, &$alreadyProcessed) {
            /** @var SubscriptionInvoice $locked */
            $locked = SubscriptionInvoice::query()
                ->with('outlet')
                ->whereKey($invoice->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status !== SubscriptionInvoice::STATUS_WAITING) {
                $alreadyProcessed = true;

                return $locked;
            }

            $locked->update([
                'status' => SubscriptionInvoice::STATUS_REJECTED,
                'pending_unique_key' => null,
                'rejection_reason' => $cleanReason,
                'reviewed_by_name' => $reviewerName,
                'rejected_at' => now(),
            ]);

            return $locked->fresh(['outlet']);
        });

        if (! $alreadyProcessed) {
            try {
                Mail::to($updated->email)->send(new SubscriptionRejectedMail(
                    invoice: $updated,
                    planName: $pricing['plan_name'],
                    cycleLabel: $pricing['cycle_label'],
                    reason: $cleanReason,
                ));
            } catch (Throwable $e) {
                Log::warning('[KasirKopi Mail] Gagal mengirim email penolakan pembayaran.', [
                    'invoice_number' => $updated->invoice_number,
                    'email' => $updated->email,
                    'error' => $e->getMessage(),
                ]);
            }

            Log::info('[KasirKopi Mail] Pembayaran ditolak — Email alasan dikirim', [
                'email' => $updated->email,
                'invoice_number' => $updated->invoice_number,
                'outlet' => $updated->outlet_name,
                'reason' => $cleanReason,
                'reviewed_by' => $reviewerName,
            ]);
        }

        return $updated;
    }
}
