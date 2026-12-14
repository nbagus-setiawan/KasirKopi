<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\CashierService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CashierAccountController extends Controller
{
    public function __construct(private readonly CashierService $cashierService) {}

    public function index(Request $request): Response
    {
        $outlet = $request->user()->outlet;
        $cashiers = $this->cashierService->listForOutlet($outlet)->map(fn (User $c) => [
            'id' => $c->id,
            'name' => $c->name,
            'email' => $c->email,
            'is_active' => $c->is_active,
            'is_locked' => $c->isLocked(),
            'created_at' => $c->created_at?->toIso8601String(),
        ]);

        $licenseKey = $outlet->license_type ?: 'offline_lifetime';
        $licenses = config('kasirkopi.licenses', []);
        $licenseMeta = $licenses[$licenseKey] ?? ['name' => 'Bayar Sekali (1 Pemilik)', 'max_cashiers' => 0];

        return Inertia::render('Owner/Cashiers/Index', [
            'cashiers' => $cashiers,
            'planInfo' => [
                'key' => $licenseKey,
                'name' => $licenseMeta['name'] ?? 'Lisensi Outlet',
                'max_cashiers' => $outlet->maxCashierLimit(),
                'active_count' => $cashiers->where('is_active', true)->count(),
                'total_count' => $cashiers->count(),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'pin' => ['required', 'digits:6'],
        ], [
            'name.required' => 'Nama kasir wajib diisi.',
            'email.required' => 'Alamat email kasir wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'email.unique' => 'Alamat email tersebut sudah terdaftar pada akun lain.',
            'password.required' => 'Password kasir wajib diisi.',
            'password.min' => 'Password kasir minimal 8 karakter.',
            'pin.required' => 'PIN 6 digit kasir wajib diisi.',
            'pin.digits' => 'PIN harus terdiri dari tepat 6 angka.',
        ]);

        $this->cashierService->createForOutlet($request->user()->outlet, $validated);

        return back()->with('success', 'Akun kasir baru berhasil ditambahkan.');
    }

    public function toggleStatus(Request $request, User $cashier): RedirectResponse
    {
        $updated = $this->cashierService->toggleActiveStatus($request->user()->outlet, $cashier);

        $message = $updated->is_active
            ? "Akun kasir {$updated->name} berhasil diaktifkan kembali."
            : "Akun kasir {$updated->name} berhasil dinonaktifkan.";

        return back()->with('success', $message);
    }

    public function resetCredentials(Request $request, User $cashier): RedirectResponse
    {
        $validated = $request->validate([
            'password' => ['nullable', 'string', 'min:8'],
            'pin' => ['nullable', 'digits:6'],
        ], [
            'password.min' => 'Password baru minimal 8 karakter.',
            'pin.digits' => 'PIN baru harus terdiri dari tepat 6 angka.',
        ]);

        if (empty($validated['password']) && empty($validated['pin'])) {
            return back()->withErrors([
                'reset' => 'Isi minimal salah satu: password baru atau PIN 6 digit baru.',
            ]);
        }

        $this->cashierService->resetCredentials(
            $request->user()->outlet,
            $cashier,
            $validated['password'] ?? null,
            $validated['pin'] ?? null,
        );

        return back()->with('success', "Kredensial akun kasir {$cashier->name} berhasil diperbarui.");
    }
}
