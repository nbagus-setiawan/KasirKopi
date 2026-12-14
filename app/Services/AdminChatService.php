<?php

namespace App\Services;

use App\Models\AdminChatMessage;
use App\Models\AdminChatThread;
use App\Models\Outlet;
use App\Models\User;
use App\Support\OutletTime;
use Illuminate\Support\Facades\DB;

class AdminChatService
{
    public function listThreads(Outlet $outlet): array
    {
        $threads = AdminChatThread::query()
            ->where('outlet_id', $outlet->id)
            ->with(['messages' => fn ($q) => $q->orderByDesc('created_at')->limit(1)])
            ->withCount([
                'messages as unread_admin_count' => fn ($q) => $q
                    ->where('sender_type', AdminChatMessage::SENDER_ADMIN)
                    ->whereNull('read_at'),
            ])
            ->orderByDesc('last_message_at')
            ->orderByDesc('created_at')
            ->get();

        return $threads
            ->map(fn (AdminChatThread $thread) => $this->formatThreadSummary($thread, $outlet))
            ->values()
            ->all();
    }

    public function getThreadDetail(Outlet $outlet, AdminChatThread $thread): array
    {
        if ($thread->outlet_id !== $outlet->id) {
            abort(403, 'Akses ditolak.');
        }

        // Tandai balasan dari Admin sebagai sudah dibaca saat Owner membuka percakapan
        AdminChatMessage::query()
            ->where('thread_id', $thread->id)
            ->where('sender_type', AdminChatMessage::SENDER_ADMIN)
            ->whereNull('read_at')
            ->update(['read_at' => now('UTC')]);

        $thread->load('messages');

        return [
            'thread' => $this->formatThreadSummary($thread, $outlet),
            'messages' => $thread->messages
                ->map(fn (AdminChatMessage $msg) => $this->formatMessage($msg, $outlet))
                ->values()
                ->all(),
        ];
    }

    public function createThread(Outlet $outlet, User $owner, string $subject, string $body): AdminChatThread
    {
        $priority = $outlet->hasPlanAtLeast('bisnis')
            ? AdminChatThread::PRIORITY_HIGH
            : AdminChatThread::PRIORITY_NORMAL;

        return DB::transaction(function () use ($outlet, $owner, $subject, $body, $priority): AdminChatThread {
            $now = now('UTC');

            $thread = AdminChatThread::query()->create([
                'outlet_id' => $outlet->id,
                'owner_id' => $owner->id,
                'subject' => trim($subject),
                'priority' => $priority,
                'status' => AdminChatThread::STATUS_OPEN,
                'last_message_at' => $now,
            ]);

            AdminChatMessage::query()->create([
                'thread_id' => $thread->id,
                'sender_type' => AdminChatMessage::SENDER_OWNER,
                'sender_id' => $owner->id,
                'sender_name' => $owner->name,
                'body' => trim($body),
            ]);

            return $thread->fresh('messages');
        });
    }

    public function sendOwnerMessage(
        Outlet $outlet,
        User $owner,
        AdminChatThread $thread,
        string $body,
    ): AdminChatMessage {
        if ($thread->outlet_id !== $outlet->id) {
            abort(403, 'Akses ditolak.');
        }

        return DB::transaction(function () use ($owner, $thread, $body): AdminChatMessage {
            $now = now('UTC');

            $message = AdminChatMessage::query()->create([
                'thread_id' => $thread->id,
                'sender_type' => AdminChatMessage::SENDER_OWNER,
                'sender_id' => $owner->id,
                'sender_name' => $owner->name,
                'body' => trim($body),
            ]);

            $thread->forceFill([
                'status' => AdminChatThread::STATUS_OPEN,
                'last_message_at' => $now,
            ])->save();

            return $message;
        });
    }

    public function updateThreadStatus(Outlet $outlet, AdminChatThread $thread, string $status): AdminChatThread
    {
        if ($thread->outlet_id !== $outlet->id) {
            abort(403, 'Akses ditolak.');
        }

        $thread->forceFill(['status' => $status])->save();

        return $thread->fresh();
    }

    public function formatThreadSummary(AdminChatThread $thread, Outlet $outlet): array
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $lastTime = $thread->last_message_at ?: $thread->created_at;
        $lastLocal = OutletTime::toOutlet($lastTime, $tz);
        $latestMsg = $thread->messages->first();

        return [
            'id' => $thread->id,
            'subject' => $thread->subject,
            'priority' => $thread->priority,
            'is_priority' => $thread->priority === AdminChatThread::PRIORITY_HIGH,
            'status' => $thread->status,
            'last_message_preview' => $latestMsg ? mb_strimwidth($latestMsg->body, 0, 75, '...') : '',
            'last_message_at_label' => $lastLocal->format('d/m H:i') . ' ' . $outlet->timezoneShort(),
            'unread_admin_count' => (int) ($thread->unread_admin_count ?? 0),
        ];
    }

    public function formatMessage(AdminChatMessage $message, Outlet $outlet): array
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $localTime = OutletTime::toOutlet($message->created_at, $tz);

        return [
            'id' => $message->id,
            'sender_type' => $message->sender_type,
            'sender_name' => $message->sender_name,
            'body' => $message->body,
            'time_label' => $localTime->format('d/m H:i') . ' ' . $outlet->timezoneShort(),
            'is_read' => $message->read_at !== null,
        ];
    }
}
