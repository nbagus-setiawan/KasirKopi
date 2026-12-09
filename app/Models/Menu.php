<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Menu extends Model
{
    use HasUuids;

    protected $fillable = [
        'outlet_id',
        'category_id',
        'name',
        'price',
        'cost_price',
        'is_active',
        'track_stock',
        'stock_qty',
        'low_stock_threshold',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'cost_price' => 'integer',
            'is_active' => 'boolean',
            'track_stock' => 'boolean',
            'stock_qty' => 'integer',
            'low_stock_threshold' => 'integer',
        ];
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function isLowStock(): bool
    {
        if (! $this->track_stock || $this->stock_qty === null || $this->low_stock_threshold === null) {
            return false;
        }

        return $this->stock_qty <= $this->low_stock_threshold;
    }

    public function isOutOfStock(): bool
    {
        return $this->track_stock && ($this->stock_qty ?? 0) <= 0;
    }
}
