<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class SubscriptionInvoice extends Model
{
    use HasUuids;

    public const STATUS_WAITING = 'waiting_confirmation';

    public const STATUS_CONFIRMED = 'confirmed';

    public const STATUS_REJECTED = 'rejected';

    public const STATUS_EXPIRED = 'expired';

    protected $fillable = [
        'invoice_number',
        'outlet_id',
        'user_id',
        'owner_name',
        'email',
        'buyer_phone',
        'outlet_name',
        'outlet_address',
        'plan',
        'billing_cycle',
        'payment_channel',
        'normal_amount',
        'base_amount',
        'unique_code',
        'total_amount',
        'pending_unique_key',
        'proof_image_path',
        'telegram_message_id',
        'status',
        'rejection_reason',
        'reviewed_by_telegram_id',
        'reviewed_by_name',
        'expires_at',
        'confirmed_at',
        'rejected_at',
    ];

    protected function casts(): array
    {
        return [
            'normal_amount' => 'integer',
            'base_amount' => 'integer',
            'unique_code' => 'integer',
            'total_amount' => 'integer',
            'telegram_message_id' => 'integer',
            'expires_at' => 'datetime',
            'confirmed_at' => 'datetime',
            'rejected_at' => 'datetime',
        ];
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function proofImageUrl(): ?string
    {
        if (! $this->proof_image_path) {
            return null;
        }

        return Storage::disk('public')->url($this->proof_image_path);
    }
}
