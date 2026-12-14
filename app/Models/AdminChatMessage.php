<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AdminChatMessage extends Model
{
    use HasUuids;

    public const SENDER_OWNER = 'owner';
    public const SENDER_ADMIN = 'admin';

    protected $fillable = [
        'thread_id',
        'sender_type',
        'sender_id',
        'sender_name',
        'body',
        'read_at',
    ];

    protected function casts(): array
    {
        return [
            'read_at' => 'datetime',
        ];
    }

    public function thread(): BelongsTo
    {
        return $this->belongsTo(AdminChatThread::class, 'thread_id');
    }
}
