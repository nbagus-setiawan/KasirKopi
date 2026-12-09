<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class OnlineOrder extends Model
{
    use HasUuids;

    public const STATUS_RECEIVED = 'received';

    public const STATUS_PROCESSING = 'processing';

    public const STATUS_DELIVERING = 'delivering';

    public const STATUS_COMPLETED = 'completed';

    public const STATUS_CANCELLED = 'cancelled';

    public const PAYMENT_COD = 'cod';

    public const PAYMENT_TRANSFER = 'transfer';

    public const PAYMENT_QRIS = 'qris';

    protected $fillable = [
        'outlet_id',
        'transaction_id',
        'order_code',
        'status',
        'customer_name',
        'customer_phone',
        'delivery_address',
        'delivery_notes',
        'delivery_zone_name',
        'customer_latitude',
        'customer_longitude',
        'delivery_distance_km',
        'delivery_fee_mode',
        'subtotal_amount',
        'delivery_fee',
        'order_fee',
        'total_amount',
        'payment_method',
        'payment_account_info',
        'payment_proof_path',
        'payment_confirmed_at',
        'handled_by',
        'ordered_at',
        'completed_at',
        'cancelled_at',
        'cancel_reason',
    ];

    protected function casts(): array
    {
        return [
            'customer_latitude' => 'float',
            'customer_longitude' => 'float',
            'delivery_distance_km' => 'float',
            'subtotal_amount' => 'integer',
            'delivery_fee' => 'integer',
            'order_fee' => 'integer',
            'total_amount' => 'integer',
            'payment_confirmed_at' => 'datetime',
            'ordered_at' => 'datetime',
            'completed_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }

    public function handler(): BelongsTo
    {
        return $this->belongsTo(User::class, 'handled_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(OnlineOrderItem::class);
    }

    public function paymentProofUrl(): ?string
    {
        if (! $this->payment_proof_path) {
            return null;
        }

        return Storage::disk('public')->url($this->payment_proof_path);
    }

    public function statusLabel(): string
    {
        return match ($this->status) {
            self::STATUS_PROCESSING => 'Diproses',
            self::STATUS_DELIVERING => 'Diantar',
            self::STATUS_COMPLETED => 'Selesai',
            self::STATUS_CANCELLED => 'Dibatalkan',
            default => 'Diterima',
        };
    }

    public function paymentMethodLabel(): string
    {
        return match ($this->payment_method) {
            self::PAYMENT_TRANSFER => 'Transfer',
            self::PAYMENT_QRIS => 'QRIS',
            default => 'Bayar di Tempat (COD)',
        };
    }
}
