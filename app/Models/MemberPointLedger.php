<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MemberPointLedger extends Model
{
    use HasUuids;

    public const TYPE_EARN = 'earn';
    public const TYPE_REDEEM = 'redeem';
    public const TYPE_ADJUST = 'adjust';
    public const TYPE_VOID_REFUND = 'void_refund';

    protected $fillable = [
        'outlet_id',
        'member_id',
        'transaction_id',
        'type',
        'points_change',
        'points_balance_after',
        'description',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'points_change' => 'integer',
            'points_balance_after' => 'integer',
        ];
    }

    public function member(): BelongsTo
    {
        return $this->belongsTo(Member::class);
    }

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
