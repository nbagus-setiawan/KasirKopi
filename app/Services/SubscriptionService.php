<?php

namespace App\Services;

use App\Models\SubscriptionInvoice;
use App\Models\User;
use App\Support\Money;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class SubscriptionService
{
    /**
     * Ambil konfigurasi harga paket & periode berbayar (Starter / Bisnis).
     *
     * @return array{plan: string, plan_name: string, cycle: string, cycle_label: string, normal_price: int, promo_price: int, discount_label: string}
     */
    public function resolvePricing(string $plan, string $cycle): array
    {
        $packages = config('kasirkopi.packages', []);

        if (! in_array($plan, ['starter', 'bisnis'], true) || ! isset($packages[$plan])) {
            $plan = 'starter';
        }

        $cycles = $packages[$plan]['cycles'] ?? [];
        if (! isset($cycles[$cycle])) {
            $cycle = 'monthly';
        }

        $meta = $cycles[$cycle];

        return [
            'plan' => $plan,
            'plan_name' => $packages[$plan]['name'],
            'cycle' => $cycle,
            'cycle_label' => $meta['label'],
            'normal_price' => (int) $meta['normal_price'],
            'promo_price' => (int) $meta['promo_price'],
            'discount_label' => (string) ($meta['discount_label'] ?? ''),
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
                'payment_channel' => 'Gagal menyiapkan kode unik pembayaran. Silakan kirim ulang.',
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
            'next_email_notice' => 'Setelah dikonfirmasi admin, email aktivasi berisi tautan "Silakan login di sini" ('.url('/masuk').') akan dikirim ke '.$invoice->email,
        ]);

        return $invoice;
    }

    /**
     * Konfirmasi pembayaran oleh Admin (dipakai webhook Telegram & aplikasi Admin Android Tahap 3).
     * Mengaktifkan paket outlet, melepas kunci kode unik, dan mencatat email aktivasi berisi tautan login.
     */
    public function confirmInvoice(SubscriptionInvoice $invoice): SubscriptionInvoice
    {
        return DB::transaction(function () use ($invoice) {
            if ($invoice->status === SubscriptionInvoice::STATUS_CONFIRMED) {
                return $invoice;
            }

            $invoice->update([
                'status' => SubscriptionInvoice::STATUS_CONFIRMED,
                'pending_unique_key' => null,
                'confirmed_at' => now(),
            ]);

            if ($invoice->outlet) {
                $invoice->outlet->update([
                    'subscription_plan' => $invoice->plan,
                ]);
            }

            Log::info('[KasirKopi Mail] Aktivasi paket berhasil — Silakan login di sini', [
                'email' => $invoice->email,
                'invoice_number' => $invoice->invoice_number,
                'outlet' => $invoice->outlet_name,
                'plan' => $invoice->plan,
                'login_url' => url('/masuk'),
                'message' => 'Pembayaran paket '.$invoice->plan.' Anda telah dikonfirmasi. Silakan login di sini: '.url('/masuk'),
            ]);

            return $invoice->fresh();
        });
    }
}
