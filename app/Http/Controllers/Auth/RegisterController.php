<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Outlet;
use App\Services\AuthService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class RegisterController extends Controller
{
    public function __construct(private readonly AuthService $authService) {}

    public function show(Request $request): Response
    {
        $requestedLicense = (string) $request->query('lisensi', Outlet::LICENSE_OFFLINE_LIFETIME);
        if (! in_array($requestedLicense, [Outlet::LICENSE_OFFLINE_LIFETIME, Outlet::LICENSE_ONLINE_SUBSCRIPTION], true)) {
            $requestedLicense = Outlet::LICENSE_OFFLINE_LIFETIME;
        }

        return Inertia::render('Auth/Register', [
            'initialLicenseType' => $requestedLicense,
            'licenses' => array_values(config('kasirkopi.licenses', [])),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $allowedTimezones = array_keys(config('kasirkopi.timezones', []));

        $validated = $request->validate([
            'owner_name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'outlet_name' => ['required', 'string', 'max:120'],
            'outlet_address' => ['required', 'string', 'max:500'],
            'timezone' => ['required', 'string', Rule::in($allowedTimezones)],
            'license_type' => ['required', Rule::in([Outlet::LICENSE_OFFLINE_LIFETIME, Outlet::LICENSE_ONLINE_SUBSCRIPTION])],
            'device_id' => ['required', 'string', 'min:6', 'max:80'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'pin' => ['required', 'digits:6', 'confirmed'],
        ], [
            'owner_name.required' => 'Nama pemilik wajib diisi.',
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'email.unique' => 'Alamat email ini sudah digunakan akun lain.',
            'outlet_name.required' => 'Nama outlet wajib diisi.',
            'outlet_address.required' => 'Alamat outlet wajib diisi.',
            'timezone.in' => 'Pilih zona waktu yang tersedia (WIB, WITA, atau WIT).',
            'license_type.in' => 'Pilih jenis lisensi yang tersedia.',
            'device_id.required' => 'ID Perangkat wajib terdeteksi untuk pendaftaran lisensi.',
            'password.required' => 'Password wajib diisi.',
            'password.min' => 'Password minimal terdiri dari 8 karakter.',
            'password.confirmed' => 'Konfirmasi password tidak cocok.',
            'pin.required' => 'PIN 6 digit wajib diisi.',
            'pin.digits' => 'PIN harus terdiri dari tepat 6 angka.',
            'pin.confirmed' => 'Konfirmasi PIN tidak cocok.',
        ]);

        $user = $this->authService->registerOwner($validated);

        Auth::login($user);
        $request->session()->regenerate();

        return redirect()
            ->route('license.activation.show')
            ->with('success', 'Pendaftaran outlet berhasil. Silakan selesaikan aktivasi lisensi dari Admin.');
    }
}
