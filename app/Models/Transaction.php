<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Transaction extends Model
{
    use HasUuids;

    public const ORDER_DINE_IN = 'dine_in';
    public const ORDER_TAKE_AWAY = 'take_away';

    public const DISCOUNT_NONE = 'none';
    public const DISCOUNT_NOMINAL = 'nominal';
    public const DISCOUNT_PERCENT = 'percent';

    public const PAYMENT_CASH = 'cash';
    public const PAYMENT_QRIS = 'qris';
    public const PAYMENT_TRANSFER = 'transfer';
    public const PAYMENT_DEBT = 'debt';

    public const STATUS_COMPLETED = 'completed';
    public const STATUS_UNPAID = 'unpaid';
    public const STATUS_VOID = 'void';

    public const KITCHEN_QUEUED = 'queued';
    public const KITCHEN_PREPARING = 'preparing';
    public const KITCHEN_READY = 'ready';
    public const KITCHEN_SERVED = 'served';

    protected $fillable = [
        'outlet_id',
        'cashier_id',
        'shift_id',
        'member_id',
        'voucher_id',
        'invoice_number',
        'transacted_at',
        'order_type',
        'subtotal_amount',
        'discount_type',
        'discount_value',
        'discount_amount',
        'voucher_code_snapshot',
        'voucher_discount_amount',
        'points_earned',
        'points_redeemed',
        'points_discount_amount',
        'total_amount',
        'payment_method',
        'payment_account_info',
        'customer_name',
        'customer_phone',
        'cash_received',
        'change_amount',
        'paid_amount',
        'due_amount',
        'debt_due_date',
        'debt_notes',
        'debt_settled_at',
        'debt_settled_by',
        'debt_settled_method',
        'status',
        'kitchen_status',
        'kitchen_started_at',
        'kitchen_ready_at',
        'kitchen_served_at',
        'voided_at',
        'voided_by',
    ];

    protected function casts(): array
    {
        return [
            'transacted_at' => 'datetime',
            'kitchen_started_at' => 'datetime',
            'kitchen_ready_at' => 'datetime',
            'kitchen_served_at' => 'datetime',
            'voided_at' => 'datetime',
            'debt_due_date' => 'date',
            'debt_settled_at' => 'datetime',
            'subtotal_amount' => 'integer',
            'discount_value' => 'integer',
            'discount_amount' => 'integer',
            'voucher_discount_amount' => 'integer',
            'points_earned' => 'integer',
            'points_redeemed' => 'integer',
            'points_discount_amount' => 'integer',
            'total_amount' => 'integer',
            'cash_received' => 'integer',
            'change_amount' => 'integer',
            'paid_amount' => 'integer',
            'due_amount' => 'integer',
        ];
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function cashier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cashier_id');
    }

    public function shift(): BelongsTo
    {
        return $this->belongsTo(CashierShift::class, 'shift_id');
    }

    public function member(): BelongsTo
    {
        return $this->belongsTo(Member::class, 'member_id');
    }

    public function voucher(): BelongsTo
    {
        return $this->belongsTo(Voucher::class, 'voucher_id');
    }

    public function voider(): BelongsTo
    {
        return $this->belongsTo(User::class, 'voided_by');
    }

    public function settler(): BelongsTo
    {
        return $this->belongsTo(User::class, 'debt_settled_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(TransactionItem::class);
    }

    public function isVoid(): bool
    {
        return $this->status === self::STATUS_VOID;
    }

    public function isUnpaid(): bool
    {
        return $this->status === self::STATUS_UNPAID;
    }
}
