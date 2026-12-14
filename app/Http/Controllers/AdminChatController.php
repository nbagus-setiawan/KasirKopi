<?php

namespace App\Http\Controllers;

use App\Models\AdminChatThread;
use App\Services\AdminChatService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AdminChatController extends Controller
{
    public function __construct(
        private readonly AdminChatService $chatService,
    ) {}

    public function index(Request $request): Response
    {
        $outlet = $request->user()->outlet;
        $threads = $this->chatService->listThreads($outlet);
        $selectedId = (string) $request->query('thread', $threads[0]['id'] ?? '');

        $activeDetail = null;
        if ($selectedId !== '') {
            $thread = AdminChatThread::query()
                ->where('outlet_id', $outlet->id)
                ->find($selectedId);
            if ($thread) {
                $activeDetail = $this->chatService->getThreadDetail($outlet, $thread);
            }
        }

        return Inertia::render('Owner/Chat/Index', [
            'threads' => $threads,
            'activeDetail' => $activeDetail,
            'isPriorityPlan' => $outlet->hasPlanAtLeast('bisnis'),
        ]);
    }

    public function storeThread(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'subject' => ['required', 'string', 'min:3', 'max:150'],
            'body' => ['required', 'string', 'min:2', 'max:2000'],
        ], [
            'subject.required' => 'Judul topik percakapan wajib diisi.',
            'subject.min' => 'Judul topik minimal 3 karakter.',
            'body.required' => 'Tulis pesan pertama Anda terlebih dahulu.',
        ]);

        $thread = $this->chatService->createThread(
            $request->user()->outlet,
            $request->user(),
            $validated['subject'],
            $validated['body'],
        );

        return redirect()
            ->route('chat.index', ['thread' => $thread->id])
            ->with('success', 'Percakapan baru berhasil dikirim ke Admin KasirKopi.');
    }

    public function messages(Request $request, AdminChatThread $thread): JsonResponse
    {
        $outlet = $request->user()->outlet;
        $detail = $this->chatService->getThreadDetail($outlet, $thread);

        return response()->json([
            ...$detail,
            'threads' => $this->chatService->listThreads($outlet),
        ]);
    }

    public function sendMessage(Request $request, AdminChatThread $thread): JsonResponse|RedirectResponse
    {
        $validated = $request->validate([
            'body' => ['required', 'string', 'min:1', 'max:2000'],
        ], [
            'body.required' => 'Tulis pesan terlebih dahulu sebelum mengirim.',
        ]);

        $outlet = $request->user()->outlet;
        $this->chatService->sendOwnerMessage(
            $outlet,
            $request->user(),
            $thread,
            $validated['body'],
        );

        if ($request->wantsJson()) {
            return response()->json([
                ...$this->chatService->getThreadDetail($outlet, $thread->fresh()),
                'threads' => $this->chatService->listThreads($outlet),
            ]);
        }

        return redirect()->route('chat.index', ['thread' => $thread->id]);
    }

    public function updateStatus(Request $request, AdminChatThread $thread): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in([AdminChatThread::STATUS_OPEN, AdminChatThread::STATUS_RESOLVED])],
        ]);

        $updated = $this->chatService->updateThreadStatus(
            $request->user()->outlet,
            $thread,
            $validated['status'],
        );

        return redirect()
            ->route('chat.index', ['thread' => $updated->id])
            ->with(
                'success',
                $updated->status === AdminChatThread::STATUS_RESOLVED
                    ? 'Percakapan ditandai selesai.'
                    : 'Percakapan dibuka kembali.',
            );
    }
}
