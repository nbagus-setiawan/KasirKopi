<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Outlet;
use App\Models\User;
use App\Services\LicenseActivationService;
use App\Support\OutletTime;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class AdminLicenseController extends Controller
{
    public function __construct(
        private readonly LicenseActivationService $licenseService,
    ) {}

    public function index(Request $request): Response
    {
        $licensesConfig = config('kasirkopi.licenses', []);
        $channelsConfig = config('kasirkopi.payment_channels', []);

        $outlets = Outlet::query()
            ->with(['users' => fn ($query) => $query->where('role', User::ROLE_OWNER)])
            ->orderByRaw("CASE WHEN license_status = 'pending_activation' AND activation_requested_at IS NOT NULL THEN 0 WHEN license_status = 'pending_activation' THEN 1 ELSE 2 END")
            ->orderByDesc('activation_requested_at')
            ->orderByDesc('created_at')
            ->get()
            ->map(function (Outlet $outlet) use ($licensesConfig, $channelsConfig): array {
                $owner = $outlet->users->first();
                $licenseInfo = $licensesConfig[$outlet->license_type] ?? null;
                $channelInfo = $outlet->activation_payment_channel
                    ? ($channelsConfig[$outlet->activation_payment_channel] ?? null)
                    : null;

                return [
                    'id' => $outlet->id,
                    'outlet_name' => $outlet->name,
                    'owner_name' => $owner?->name ?? '-',
                    'owner_email' => $owner?->email ?? '-',
                    'device_id' => $outlet->licensed_device_id ?: '-',
                    'license_type' => $outlet->license_type,
                    'license_label' => $licenseInfo['name'] ?? $outlet->license_type,
                    'license_status' => $outlet->license_status,
                    'max_cashiers' => $outlet->maxCashierLimit(),
                    'requested_at_label' => $outlet->activation_requested_at
                        ? OutletTime::toOutlet($outlet->activation_requested_at, $outlet->timezone)->translatedFormat('d M Y, H:i')
                        : null,
                    'request_note' => $outlet->activation_request_note,
                    'payment_channel_label' => $channelInfo['label'] ?? null,
                    'proof_url' => $outlet->activation_proof_path
                        ? Storage::url($outlet->activation_proof_path)
                        : null,
                    'activated_at_label' => $outlet->activated_at
                        ? OutletTime::toOutlet($outlet->activated_at, $outlet->timezone)->translatedFormat('d M Y, H:i')
                        : null,
                    'expires_at_label' => $outlet->license_expires_at
                        ? OutletTime::toOutlet($outlet->license_expires_at, $outlet->timezone)->translatedFormat('d M Y')
                        : 'Permanen',
                    'has_pending_code' => $outlet->activation_code_hash !== null
                        && $outlet->activation_code_expires_at !== null
                        && $outlet->activation_code_expires_at->isFuture(),
                ];
            })
            ->values()
            ->all();

        return Inertia::render('Admin/Licenses/Index', [
            'outlets' => $outlets,
            'issuedActivation' => $request->session()->get('issued_activation'),
        ]);
    }

    public function issue(Outlet $outlet): RedirectResponse
    {
        $issued = $this->licenseService->issueActivationForOutlet($outlet);
        $owner = $outlet->users()->where('role', User::ROLE_OWNER)->first();

        return back()->with('issued_activation', [
            'outlet_id' => $outlet->id,
            'outlet_name' => $outlet->name,
            'owner_name' => $owner?->name ?? '-',
            'device_id' => $outlet->licensed_device_id ?: '-',
            'code' => $issued['code'],
            'verification_url' => $issued['activation_url'],
        ]);
    }
}
