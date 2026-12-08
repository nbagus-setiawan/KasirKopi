<?php

namespace App\Http\Controllers;

use App\Models\SubscriptionInvoice;
use App\Services\SubscriptionService;
use App\Support\OutletTime;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SubscriptionPaymentController extends Controller
{
    public function __construct(private readonly SubscriptionService $subscriptionService) {}

    public function showCheckout(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if ($user && $user->isKasir()) {
            return redirect()
                ->route('pos.index')
                ->with('warning', 'Hubungi owner untuk upgrade paket.');
        }

        $requestedPlan = strtolower((string) $request->query('paket', 'starter'));
        $requestedCycle = strtolower((string) $request->query('periode', 'monthly'));

        if ($requestedPlan === 'pemula') {
            return redirect()->route($user ? 'dashboard' : 'login');
        }

        $pricing = $this->subscriptionService->resolvePricing($requestedPlan, $requestedCycle);
        $channels = array_values(config('kasirkopi.payment_channels', []));
        $defaultChannel = $channels[0]['key'] ?? 'dana';
        $suggestedUniqueCode = $this->subscriptionService->suggestUniqueCode($defaultChannel, $pricing['promo_price']);

        $packagesConfig = config('kasirkopi.packages', []);

        return Inertia::render('Subscription/Checkout', [
            'initialPlan' => $pricing['plan'],
            'initialCycle' => $pricing['cycle'],
            'suggestedUniqueCode' => $suggestedUniqueCode,
            'channels' => $channels,
            'paidPackages' => [
                'starter' => $packagesConfig['starter'],
                'bisnis' => $packagesConfig['bisnis'],
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();

        if ($user && $user->isKasir()) {
            return redirect()
                ->route('pos.index')
                ->with('warning', 'Hubungi owner untuk upgrade paket.');
        }

        $allowedChannels = array_keys(config('kasirkopi.payment_channels', []));
        $allowedTimezones = array_keys(config('kasirkopi.timezones', []));

        $rules = [
            'plan' => ['required', Rule::in(['starter', 'bisnis'])],
            'billing_cycle' => ['required', Rule::in(['monthly', 'semiannual', 'annual'])],
            'payment_channel' => ['required', Rule::in($allowedChannels)],
            'unique_code' => ['nullable', 'integer', 'min:1', 'max:999'],
            'proof_image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ];

        if (! $user) {
            $rules = array_merge($rules, [
                'owner_name' => ['required', 'string', 'max:120'],
                'email' => ['required', 'email', 'max:150', 'unique:users,email'],
                'outlet_name' => ['required', 'string', 'max:120'],
                'outlet_address' => ['required', 'string', 'max:500'],
                'timezone' => ['required', 'string', Rule::in($allowedTimezones)],
                'password' => ['required', 'string', 'min:8', 'confirmed'],
                'pin' => ['required', 'digits:6', 'confirmed'],
            ]);
        }

        $validated = $request->validate($rules, [
            'plan.in' => 'Pilih paket Starter atau Bisnis.',
            'billing_cycle.in' => 'Pilih periode pembayaran yang tersedia.',
            'payment_channel.in' => 'Pilih tujuan transfer DANA, SeaBank, atau BNI.',
            'proof_image.required' => 'Unggah foto bukti transfer terlebih dahulu.',
            'proof_image.image' => 'Bukti pembayaran harus berupa file gambar.',
            'proof_image.mimes' => 'Format gambar bukti transfer harus JPG, PNG, atau WebP.',
            'proof_image.max' => 'Ukuran gambar bukti transfer maksimal 2 MB.',
            'owner_name.required' => 'Nama pemilik wajib diisi.',
            'email.required' => 'Alamat email aktif wajib diisi untuk menerima notifikasi aktivasi.',
            'email.email' => 'Format alamat email tidak valid.',
            'email.unique' => 'Email ini sudah terdaftar. Silakan masuk terlebih dahulu untuk melakukan upgrade paket.',
            'outlet_name.required' => 'Nama kafe atau outlet wajib diisi.',
            'outlet_address.required' => 'Alamat outlet wajib diisi.',
            'password.required' => 'Password akun wajib diisi.',
            'password.min' => 'Password minimal terdiri dari 8 karakter.',
            'password.confirmed' => 'Konfirmasi password belum cocok.',
            'pin.required' => 'PIN 6 digit wajib diisi.',
            'pin.digits' => 'PIN harus terdiri dari tepat 6 angka.',
            'pin.confirmed' => 'Konfirmasi PIN 6 digit belum cocok.',
        ]);

        $invoice = $this->subscriptionService->submitPaymentProof(
            $user,
            $validated,
            $request->file('proof_image'),
        );

        // Simpan ID tagihan yang baru dibuat ke sesi agar tamu dapat melihat halaman status tagihannya sendiri
        $submittedIds = $request->session()->get('submitted_subscription_invoices', []);
        $submittedIds[] = $invoice->id;
        $request->session()->put('submitted_subscription_invoices', array_slice(array_unique($submittedIds), -10));

        return redirect()
            ->route('subscription.status', $invoice)
            ->with('success', 'Bukti pembayaran berhasil dikirim dan sedang menunggu konfirmasi.');
    }

    public function showStatus(Request $request, SubscriptionInvoice $invoice): Response|RedirectResponse
    {
        $user = $request->user();
        $sessionInvoices = $request->session()->get('submitted_subscription_invoices', []);

        $canView = in_array($invoice->id, $sessionInvoices, true)
            || ($user && $invoice->user_id === $user->id);

        if (! $canView) {
            return redirect()->route('home');
        }

        $channels = config('kasirkopi.payment_channels', []);
        $channelMeta = $channels[$invoice->payment_channel] ?? [
            'label' => strtoupper($invoice->payment_channel),
            'number' => '-',
            'account_name' => 'KasirKopi Indonesia',
        ];
        $pricing = $this->subscriptionService->resolvePricing($invoice->plan, $invoice->billing_cycle);
        $tz = $invoice->outlet?->timezone ?? config('kasirkopi.default_timezone', 'Asia/Jakarta');

        $shortTz = OutletTime::shortLabel($tz);

        return Inertia::render('Subscription/Status', [
            'invoice' => [
                'id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'owner_name' => $invoice->owner_name,
                'email' => $invoice->email,
                'outlet_name' => $invoice->outlet_name,
                'plan' => $invoice->plan,
                'plan_name' => $pricing['plan_name'],
                'cycle_label' => $pricing['cycle_label'],
                'normal_amount' => $invoice->normal_amount,
                'base_amount' => $invoice->base_amount,
                'unique_code' => $invoice->unique_code,
                'total_amount' => $invoice->total_amount,
                'status' => $invoice->status,
                'rejection_reason' => $invoice->rejection_reason,
                'proof_image_url' => $invoice->proofImageUrl(),
                'channel_label' => $channelMeta['label'],
                'channel_number' => $channelMeta['number'],
                'channel_account_name' => $channelMeta['account_name'],
                'created_at_label' => OutletTime::toOutlet($invoice->created_at, $tz)->format('d/m/Y H:i').' '.$shortTz,
                'expires_at_label' => $invoice->expires_at
                    ? OutletTime::toOutlet($invoice->expires_at, $tz)->format('d/m/Y H:i').' '.$shortTz
                    : null,
            ],
        ]);
    }
}
