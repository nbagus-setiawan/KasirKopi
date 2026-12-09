<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OnlineOrderItem extends Model
{
    use HasUuids;

    protected $fillable = [
        'online_order_id',
        'menu_id',
        'menu_name_snapshot',
        'price_snapshot',
        'qty',
        'subtotal',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'price_snapshot' => 'integer',
            'qty' => 'integer',
            'subtotal' => 'integer',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(OnlineOrder::class, 'online_order_id');
    }

    public function menu(): BelongsTo
    {
        return $this->belongsTo(Menu::class);
    }
}
