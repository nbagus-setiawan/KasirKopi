<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TransactionItem extends Model
{
    use HasUuids;

    protected $fillable = [
        'transaction_id',
        'menu_id',
        'menu_name_snapshot',
        'price_snapshot',
        'cost_price_snapshot',
        'qty',
        'subtotal',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'price_snapshot' => 'integer',
            'cost_price_snapshot' => 'integer',
            'qty' => 'integer',
            'subtotal' => 'integer',
        ];
    }

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }

    public function menu(): BelongsTo
    {
        return $this->belongsTo(Menu::class);
    }
}
