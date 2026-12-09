<?php

namespace App\Http\Controllers;

use App\Models\Voucher;
use App\Services\VoucherService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class VoucherController extends Controller
{
    public function __construct(
        private readonly VoucherService $voucherService,
    ) {}

    public function index(Request $request): Response
    {
        $outlet = $request->user()->outlet;
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');

        $paginator = $this->voucherService->listVouchers($outlet, $search, $status, 12);
        $summary = $this->voucherService->summary($outlet);

        return Inertia::render('Owner/Vouchers/Index', [
            'vouchers' => [
                'data' => collect($paginator->items())
                    ->map(fn (Voucher $v) => $this->voucherService->formatVoucher($v, $outlet))
                    ->values()
                    ->all(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem() ?? 0,
                'to' => $paginator->lastItem() ?? 0,
            ],
            'summary' => $summary,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateVoucherPayload($request);

        $voucher = $this->voucherService->createVoucher($request->user()->outlet, $validated);

        return redirect()
            ->route('vouchers.index')
            ->with('success', "Voucher {$voucher->code} berhasil dibuat.");
    }

    public function update(Request $request, Voucher $voucher): RedirectResponse
    {
        $validated = $this->validateVoucherPayload($request);

        $updated = $this->voucherService->updateVoucher($request->user()->outlet, $voucher, $validated);

        return redirect()
            ->route('vouchers.index')
            ->with('success', "Voucher {$updated->code} berhasil diperbarui.");
    }

    public function toggle(Request $request, Voucher $voucher): RedirectResponse
    {
        $updated = $this->voucherService->toggleStatus($request->user()->outlet, $voucher);

        return back()->with(
            'success',
            $updated->is_active
                ? "Voucher {$updated->code} diaktifkan."
                : "Voucher {$updated->code} dinonaktifkan.",
        );
    }

    public function destroy(Request $request, Voucher $voucher): RedirectResponse
    {
        $code = $voucher->code;
        $this->voucherService->deleteVoucher($request->user()->outlet, $voucher);

        return redirect()
            ->route('vouchers.index')
            ->with('success', "Voucher {$code} berhasil dihapus.");
    }

    /**
     * Endpoint cek kode voucher dari Layar Pembayaran Kasir (Owner & Kasir Paket Bisnis).
     */
    public function check(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'voucher_code' => ['required', 'string', 'max:32'],
            'subtotal_amount' => ['required', 'integer', 'min:0'],
        ], [
            'voucher_code.required' => 'Masukkan kode voucher terlebih dahulu.',
        ]);

        $outlet = $request->user()->outlet;
        $result = $this->voucherService->validateAndCalculate(
            $outlet,
            (string) $validated['voucher_code'],
            (int) $validated['subtotal_amount'],
        );

        return response()->json([
            'valid' => true,
            'voucher' => $this->voucherService->formatVoucher($result['voucher'], $outlet),
            'discount_amount' => $result['discount_amount'],
        ]);
    }

    private function validateVoucherPayload(Request $request): array
    {
        $discountType = (string) $request->input('discount_type', Voucher::TYPE_NOMINAL);

        return $request->validate([
            'code' => ['required', 'string', 'min:3', 'max:32'],
            'name' => ['required', 'string', 'max:120'],
            'discount_type' => ['required', Rule::in([Voucher::TYPE_NOMINAL, Voucher::TYPE_PERCENT])],
            'discount_value' => [
                'required',
                'integer',
                'min:1',
                $discountType === Voucher::TYPE_PERCENT ? 'max:100' : 'max:100000000',
            ],
            'min_order_amount' => ['nullable', 'integer', 'min:0', 'max:100000000'],
            'max_discount_amount' => ['nullable', 'integer', 'min:1', 'max:100000000'],
            'usage_limit' => ['nullable', 'integer', 'min:1', 'max:1000000'],
            'starts_at' => ['nullable', 'date_format:Y-m-d'],
            'ends_at' => ['nullable', 'date_format:Y-m-d'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'code.required' => 'Kode voucher wajib diisi.',
            'code.min' => 'Kode voucher minimal 3 karakter.',
            'name.required' => 'Nama promo wajib diisi.',
            'discount_value.required' => 'Nilai potongan wajib diisi.',
            'discount_value.max' => $discountType === Voucher::TYPE_PERCENT
                ? 'Potongan persen maksimal 100%.'
                : 'Nilai potongan terlalu besar.',
        ]);
    }
}
