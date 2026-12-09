<?php

namespace App\Http\Controllers;

use App\Models\SupportFeedback;
use App\Services\HelpCenterService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HelpCenterController extends Controller
{
    public function __construct(private readonly HelpCenterService $helpCenterService) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $outlet = $user->outlet;

        return Inertia::render('Help/Index', [
            'faqs' => $this->helpCenterService->getFaqItems(),
            'recentFeedbacks' => $this->helpCenterService->getRecentFeedbacks($outlet, $user),
        ]);
    }

    public function storeFeedback(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'category' => [
                'required',
                'in:'.implode(',', [
                    SupportFeedback::CATEGORY_QUESTION,
                    SupportFeedback::CATEGORY_ISSUE,
                    SupportFeedback::CATEGORY_FEATURE,
                    SupportFeedback::CATEGORY_SUBSCRIPTION,
                ]),
            ],
            'subject' => ['required', 'string', 'min:4', 'max:140'],
            'message' => ['required', 'string', 'min:10', 'max:2000'],
            'contact_phone' => ['nullable', 'string', 'max:30'],
        ], [
            'category.required' => 'Pilih kategori pesan terlebih dahulu.',
            'subject.required' => 'Judul pesan wajib diisi.',
            'subject.min' => 'Judul pesan minimal 4 karakter.',
            'subject.max' => 'Judul pesan maksimal 140 karakter.',
            'message.required' => 'Isi pesan atau masukan wajib diisi.',
            'message.min' => 'Jelaskan pesan minimal 10 karakter agar tim kami mudah membantu.',
            'message.max' => 'Pesan maksimal 2.000 karakter.',
            'contact_phone.max' => 'Nomor kontak maksimal 30 karakter.',
        ]);

        $user = $request->user();
        $this->helpCenterService->submitFeedback($user->outlet, $user, $validated);

        return redirect()
            ->route('help.index')
            ->with('success', 'Masukan Anda berhasil dikirim dan diteruskan ke tim KasirKopi. Terima kasih.');
    }
}
