<?php

namespace App\Http\Controllers;

use App\Models\Member;
use App\Services\MemberService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MemberController extends Controller
{
    public function __construct(private readonly MemberService $memberService) {}

    public function index(Request $request): Response
    {
        $outlet = $request->user()->outlet;
        $search = trim((string) $request->query('search', ''));

        $paginator = $this->memberService->listMembers($outlet, $search, 15);
        $members = $paginator->through(fn (Member $m) => $this->memberService->formatMember($m, $outlet));

        return Inertia::render('Members/Index', [
            'members' => $members,
            'summary' => $this->memberService->summary($outlet),
            'filters' => [
                'search' => $search,
            ],
            'pointRules' => [
                'points_earn_amount' => (int) ($outlet->points_earn_amount ?? 10000),
                'point_redeem_value' => (int) ($outlet->point_redeem_value ?? 500),
            ],
        ]);
    }

    public function lookup(Request $request): JsonResponse
    {
        $outlet = $request->user()->outlet;
        $phone = trim((string) $request->query('phone', ''));
        $member = $this->memberService->findByPhone($outlet, $phone);

        return response()->json([
            'found' => $member !== null,
            'member' => $member ? $this->memberService->formatMember($member, $outlet) : null,
        ]);
    }

    public function store(Request $request): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:30'],
        ], [
            'name.required' => 'Nama member wajib diisi.',
            'phone.required' => 'Nomor HP member wajib diisi.',
        ]);

        $outlet = $request->user()->outlet;
        $member = $this->memberService->createMember($outlet, $validated['name'], $validated['phone']);

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Member baru berhasil didaftarkan.',
                'member' => $this->memberService->formatMember($member, $outlet),
            ], 201);
        }

        return redirect()
            ->route('members.index')
            ->with('success', "Member {$member->name} berhasil ditambahkan.");
    }

    public function update(Request $request, Member $member): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:30'],
        ], [
            'name.required' => 'Nama member wajib diisi.',
            'phone.required' => 'Nomor HP member wajib diisi.',
        ]);

        $updated = $this->memberService->updateMember(
            $request->user()->outlet,
            $member,
            $validated['name'],
            $validated['phone'],
        );

        return redirect()
            ->route('members.index')
            ->with('success', "Data member {$updated->name} berhasil diperbarui.");
    }

    public function history(Request $request, Member $member): JsonResponse
    {
        $data = $this->memberService->getMemberHistory($request->user()->outlet, $member);

        return response()->json($data);
    }

    public function adjustPoints(Request $request, Member $member): RedirectResponse
    {
        $validated = $request->validate([
            'points_change' => ['required', 'integer', 'not_in:0', 'between:-100000,100000'],
            'description' => ['required', 'string', 'max:255'],
        ], [
            'points_change.required' => 'Jumlah penyesuaian poin wajib diisi.',
            'points_change.not_in' => 'Jumlah penyesuaian poin tidak boleh 0.',
            'description.required' => 'Alasan penyesuaian poin wajib diisi.',
        ]);

        $updated = $this->memberService->adjustPoints(
            $request->user()->outlet,
            $request->user(),
            $member,
            (int) $validated['points_change'],
            $validated['description'],
        );

        return redirect()
            ->route('members.index')
            ->with('success', "Saldo poin {$updated->name} kini {$updated->points_balance} poin.");
    }

    public function updateSettings(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'points_earn_amount' => ['required', 'integer', 'min:1000', 'max:1000000'],
            'point_redeem_value' => ['required', 'integer', 'min:50', 'max:100000'],
        ], [
            'points_earn_amount.min' => 'Minimal nominal belanja per 1 poin adalah Rp1.000.',
            'point_redeem_value.min' => 'Minimal nilai tukar 1 poin adalah Rp50.',
        ]);

        $this->memberService->updatePointSettings(
            $request->user()->outlet,
            (int) $validated['points_earn_amount'],
            (int) $validated['point_redeem_value'],
        );

        return redirect()
            ->route('members.index')
            ->with('success', 'Aturan kumpul dan tukar poin berhasil diperbarui.');
    }
}
