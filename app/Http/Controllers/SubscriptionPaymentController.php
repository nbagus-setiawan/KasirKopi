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

        $validated = $request->validate([
            'plan' => ['required', Rule::in(['starter', 'bisnis'])],
            'billing_cycle' => ['required', Rule::in(['monthly', 'semiannual', 'annual'])],
            'payment_channel' => ['required', Rule::in($allowedChannels)],
            'unique_code' => ['nullable', 'integer', 'min:1', 'max:999'],
            'owner_name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:150'],
            'buyer_phone' => ['required', 'string', 'min:9', 'max:25'],
            'outlet_name' => ['required', 'string', 'max:120'],
            'proof_image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ], [
            'plan.in' => 'Pilih paket Starter atau Bisnis.',
            'billing_cycle.in' => 'Pilih periode langganan yang tersedia.',
            'payment_channel.in' => 'Pilih tujuan transfer DANA, SeaBank, atau BNI.',
            'owner_name.required' => 'Nama lengkap pembeli wajib diisi.',
            'email.required' => 'Alamat email aktif wajib diisi untuk menerima notifikasi aktivasi.',
            'email.email' => 'Format alamat email belum valid.',
            'buyer_phone.required' => 'Nomor WhatsApp aktif wajib diisi.',
            'buyer_phone.min' => 'Masukkan nomor WhatsApp yang valid.',
            'outlet_name.required' => 'Nama kedai atau kafe wajib diisi.',
            'proof_image.required' => 'Unggah foto bukti transfer terlebih dahulu.',
            'proof_image.uploaded' => 'Foto bukti transfer gagal diunggah karena ukurannya terlalu besar. Gunakan gambar berukuran maksimal 2 MB lalu coba lagi.',
            'proof_image.image' => 'Bukti pembayaran harus berupa gambar (JPG, PNG, atau WebP).',
            'proof_image.mimes' => 'Format gambar bukti transfer harus JPG, PNG, atau WebP.',
            'proof_image.max' => 'Ukuran gambar bukti transfer maksimal 2 MB.',
        ]);

        $invoice = $this->subscriptionService->submitPaymentProof(
            $user,
            $validated,
            $request->file('proof_image'),
        );

        // Simpan ID tagihan ke sesi agar pembeli dapat langsung membuka halaman status tagihannya
        $submittedIds = $request->session()->get('submitted_subscription_invoices', []);
        $submittedIds[] = $invoice->id;
        $request->session()->put('submitted_subscription_invoices', array_slice(array_unique($submittedIds), -10));

        return redirect()
            ->route('subscription.status', $invoice)
            ->with('success', 'Bukti pembayaran berhasil dikirim dan sedang menunggu konfirmasi.');
    }

    public function showStatus(Request $request, SubscriptionInvoice $invoice): Response|RedirectResponse
    {
        if (! $this->canAccessInvoice($request, $invoice)) {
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
        $activationUrl = $this->subscriptionService->buildActivationUrl($invoice);

        return Inertia::render('Subscription/Status', [
            'invoice' => [
                'id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'owner_name' => $invoice->owner_name,
                'email' => $invoice->email,
                'buyer_phone' => $invoice->buyer_phone,
                'outlet_name' => $invoice->outlet_name,
                'plan' => $invoice->plan,
                'billing_cycle' => $invoice->billing_cycle,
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
                'channel_logo' => $channelMeta['logo'] ?? null,
                'channel_number' => $channelMeta['number'],
                'channel_account_name' => $channelMeta['account_name'],
                'created_at_label' => OutletTime::toOutlet($invoice->created_at, $tz)->format('d/m/Y H:i').' '.$shortTz,
                'confirmed_at_label' => $invoice->confirmed_at
                    ? OutletTime::toOutlet($invoice->confirmed_at, $tz)->format('d/m/Y H:i').' '.$shortTz
                    : null,
                'expires_at_label' => $invoice->expires_at
                    ? OutletTime::toOutlet($invoice->expires_at, $tz)->format('d/m/Y H:i').' '.$shortTz
                    : null,
                'needs_account_setup' => $activationUrl !== null,
                'activation_url' => $activationUrl,
                'check_url' => route('subscription.status.check', $invoice),
            ],
        ]);
    }

    public function checkStatus(Request $request, SubscriptionInvoice $invoice): \Illuminate\Http\JsonResponse
    {
        if (! $this->canAccessInvoice($request, $invoice)) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        $invoice->refresh();
        $tz = $invoice->outlet?->timezone ?? config('kasirkopi.default_timezone', 'Asia/Jakarta');
        $shortTz = OutletTime::shortLabel($tz);
        $activationUrl = $this->subscriptionService->buildActivationUrl($invoice);

        return response()->json([
            'status' => $invoice->status,
            'rejection_reason' => $invoice->rejection_reason,
            'needs_account_setup' => $activationUrl !== null,
            'activation_url' => $activationUrl,
            'confirmed_at_label' => $invoice->confirmed_at
                ? OutletTime::toOutlet($invoice->confirmed_at, $tz)->format('d/m/Y H:i').' '.$shortTz
                : null,
        ]);
    }

    public function showActivation(Request $request, SubscriptionInvoice $invoice): Response|RedirectResponse
    {
        if ($invoice->status !== SubscriptionInvoice::STATUS_CONFIRMED) {
            return redirect()
                ->route('home')
                ->with('info', 'Pembayaran untuk tagihan ini belum dikonfirmasi.');
        }

        if (! $this->subscriptionService->needsAccountSetup($invoice)) {
            return redirect()
                ->route('login')
                ->with('success', 'Akun Anda sudah aktif. Silakan masuk dengan email dan kata sandi Anda.');
        }

        $pricing = $this->subscriptionService->resolvePricing($invoice->plan, $invoice->billing_cycle);

        return Inertia::render('Subscription/Activate', [
            'invoice' => [
                'id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'owner_name' => $invoice->owner_name,
                'email' => $invoice->email,
                'buyer_phone' => $invoice->buyer_phone,
                'outlet_name' => $invoice->outlet_name,
                'plan_name' => $pricing['plan_name'],
                'cycle_label' => $pricing['cycle_label'],
            ],
            'submitUrl' => $request->fullUrl(),
            'timezones' => config('kasirkopi.timezones', []),
        ]);
    }

    public function completeActivation(Request $request, SubscriptionInvoice $invoice): RedirectResponse
    {
        if ($invoice->status !== SubscriptionInvoice::STATUS_CONFIRMED) {
            return redirect()->route('home');
        }

        if (! $this->subscriptionService->needsAccountSetup($invoice)) {
            return redirect()
                ->route('login')
                ->with('success', 'Akun Anda sudah aktif. Silakan masuk dengan email dan kata sandi Anda.');
        }

        $validated = $request->validate([
            'outlet_address' => ['nullable', 'string', 'max:500'],
            'timezone' => ['nullable', 'string', 'in:Asia/Jakarta,Asia/Makassar,Asia/Jayapura'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'pin' => ['required', 'digits:6', 'confirmed'],
        ], [
            'password.required' => 'Kata sandi wajib diisi.',
            'password.min' => 'Kata sandi minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
            'pin.required' => 'PIN 6 digit wajib diisi.',
            'pin.digits' => 'PIN harus terdiri dari 6 digit angka.',
            'pin.confirmed' => 'Konfirmasi PIN 6 digit tidak cocok.',
        ]);

        $user = $this->subscriptionService->activateAccountFromInvoice(
            invoice: $invoice,
            password: $validated['password'],
            pin: $validated['pin'],
            outletAddress: $validated['outlet_address'] ?? null,
            timezone: $validated['timezone'] ?? null,
        );

        \Illuminate\Support\Facades\Auth::login($user);
        $request->session()->regenerate();

        $pricing = $this->subscriptionService->resolvePricing($invoice->plan, $invoice->billing_cycle);

        return redirect()
            ->route('dashboard')
            ->with('success', 'Selamat datang! Akun dan paket KasirKopi '.$pricing['plan_name'].' Anda sudah aktif.');
    }

    public function manage(Request $request): Response
    {
        $user = $request->user();
        $outlet = $user->outlet;
        $planKey = strtolower((string) ($outlet->subscription_plan ?: 'pemula'));
        $packages = config('kasirkopi.packages', []);
        $planMeta = $packages[$planKey] ?? ['name' => ucfirst($planKey), 'max_cashiers' => 0];
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $shortTz = OutletTime::shortLabel($tz);
        $channels = config('kasirkopi.payment_channels', []);

        $invoices = SubscriptionInvoice::query()
            ->where(function ($query) use ($outlet, $user): void {
                $query->where('outlet_id', $outlet->id)
                    ->orWhere('user_id', $user->id)
                    ->orWhere('email', $user->email);
            })
            ->latest()
            ->limit(15)
            ->get()
            ->map(function (SubscriptionInvoice $inv) use ($tz, $shortTz, $channels) {
                $pricing = $this->subscriptionService->resolvePricing($inv->plan, $inv->billing_cycle);

                return [
                    'id' => $inv->id,
                    'invoice_number' => $inv->invoice_number,
                    'plan' => $inv->plan,
                    'plan_name' => $pricing['plan_name'],
                    'cycle_label' => $pricing['cycle_label'],
                    'total_amount' => $inv->total_amount,
                    'status' => $inv->status,
                    'channel_label' => $channels[$inv->payment_channel]['label'] ?? strtoupper($inv->payment_channel),
                    'created_at_label' => OutletTime::toOutlet($inv->created_at, $tz)->format('d/m/Y H:i').' '.$shortTz,
                    'status_url' => route('subscription.status', $inv),
                ];
            })
            ->values();

        return Inertia::render('Owner/Subscription/Index', [
            'currentSubscription' => [
                'plan' => $planKey,
                'plan_name' => $planMeta['name'] ?? ucfirst($planKey),
                'max_cashiers' => (int) ($planMeta['max_cashiers'] ?? 0),
                'active_cashiers_count' => $outlet->cashiers()->where('is_active', true)->count(),
                'expires_at_label' => $outlet->subscription_expires_at
                    ? OutletTime::toOutlet($outlet->subscription_expires_at, $tz)->locale('id')->translatedFormat('d F Y')
                    : null,
            ],
            'paidPackages' => [
                'starter' => $packages['starter'] ?? [],
                'bisnis' => $packages['bisnis'] ?? [],
            ],
            'invoices' => $invoices,
        ]);
    }

    private function canAccessInvoice(Request $request, SubscriptionInvoice $invoice): bool
    {
        $user = $request->user();
        $sessionInvoices = $request->session()->get('submitted_subscription_invoices', []);

        return in_array($invoice->id, $sessionInvoices, true)
            || ($user && ($invoice->user_id === $user->id || ($user->outlet_id && $invoice->outlet_id === $user->outlet_id) || $invoice->email === $user->email));
    }
}
