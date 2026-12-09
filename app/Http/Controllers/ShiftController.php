<?php

namespace App\Http\Controllers;

use App\Models\CashierShift;
use App\Services\ShiftService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ShiftController extends Controller
{
    public function __construct(private readonly ShiftService $shiftService) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $outlet = $user->outlet;

        $period = (string) $request->query('periode', 'month');
        if (! in_array($period, ['today', '7days', 'month', 'all'], true)) {
            $period = 'month';
        }

        $cashierFilter = $user->isOwner()
            ? (string) $request->query('kasir', 'all')
            : 'all';

        $perPage = (int) $request->query('per_halaman', 5);
        if (! in_array($perPage, [5, 10, 25], true)) {
            $perPage = 5;
        }

        $activeShiftModel = $this->shiftService->getActiveShiftForUser($outlet, $user);
        $activeShift = $activeShiftModel
            ? $this->shiftService->formatShift($activeShiftModel, $outlet)
            : null;

        $otherOpenShifts = $user->isOwner()
            ? $this->shiftService->getOtherOpenShifts($outlet, $user)
                ->map(fn (CashierShift $shift) => $this->shiftService->formatShift($shift, $outlet))
                ->values()
            : collect();

        $historyQuery = $this->shiftService->buildHistoryQuery($outlet, $user, [
            'period' => $period,
            'cashier_id' => $cashierFilter,
        ]);

        $summary = $this->shiftService->summarizeHistory($historyQuery);
        $paginator = $this->shiftService->paginateHistory($historyQuery, $perPage);

        $operators = $user->isOwner()
            ? $outlet->users()
                ->orderByRaw("CASE WHEN role = 'owner' THEN 0 ELSE 1 END")
                ->orderBy('name')
                ->get(['id', 'name', 'role'])
                ->map(fn ($u) => [
                    'id' => $u->id,
                    'name' => $u->name,
                    'role_label' => $u->isOwner() ? 'Pemilik' : 'Kasir',
                ])
                ->values()
            : collect();

        return Inertia::render('Shifts/Index', [
            'activeShift' => $activeShift,
            'otherOpenShifts' => $otherOpenShifts,
            'summary' => $summary,
            'history' => [
                'data' => $paginator->getCollection()
                    ->map(fn (CashierShift $shift) => $this->shiftService->formatShift($shift, $outlet))
                    ->values(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem() ?? 0,
                'to' => $paginator->lastItem() ?? 0,
            ],
            'operators' => $operators,
            'filters' => [
                'period' => $period,
                'cashier_id' => $cashierFilter,
                'per_page' => $paginator->perPage(),
            ],
        ]);
    }

    public function open(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'opening_cash' => ['required', 'integer', 'min:0', 'max:100000000'],
            'opening_notes' => ['nullable', 'string', 'max:255'],
        ], [
            'opening_cash.required' => 'Modal kas awal wajib diisi.',
            'opening_cash.integer' => 'Modal kas awal harus berupa angka bulat.',
            'opening_cash.min' => 'Modal kas awal minimal Rp0.',
            'opening_cash.max' => 'Modal kas awal melebihi batas wajar.',
            'opening_notes.max' => 'Catatan maksimal 255 karakter.',
        ]);

        $user = $request->user();
        $this->shiftService->openShift(
            $user->outlet,
            $user,
            (int) $validated['opening_cash'],
            $validated['opening_notes'] ?? null
        );

        return redirect()
            ->route('shifts.index')
            ->with('success', 'Shift kasir berhasil dibuka. Selamat bertugas.');
    }

    public function close(Request $request, CashierShift $shift): RedirectResponse
    {
        $validated = $request->validate([
            'actual_cash' => ['required', 'integer', 'min:0', 'max:1000000000'],
            'closing_notes' => ['nullable', 'string', 'max:500'],
        ], [
            'actual_cash.required' => 'Jumlah uang fisik di laci wajib diisi.',
            'actual_cash.integer' => 'Jumlah uang fisik harus berupa angka bulat.',
            'actual_cash.min' => 'Jumlah uang fisik minimal Rp0.',
            'closing_notes.max' => 'Catatan penutupan maksimal 500 karakter.',
        ]);

        $closedShift = $this->shiftService->closeShift(
            $shift,
            $request->user(),
            (int) $validated['actual_cash'],
            $validated['closing_notes'] ?? null
        );

        $diff = (int) ($closedShift->cash_difference ?? 0);
        if ($diff === 0) {
            $message = 'Shift berhasil ditutup. Kas di laci pas sesuai catatan.';
        } elseif ($diff > 0) {
            $message = 'Shift berhasil ditutup dengan selisih lebih Rp'.number_format($diff, 0, ',', '.').'.';
        } else {
            $message = 'Shift berhasil ditutup dengan selisih kurang Rp'.number_format(abs($diff), 0, ',', '.').'.';
        }

        return redirect()
            ->route('shifts.index')
            ->with('success', $message);
    }
}
