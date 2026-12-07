<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OutletPaymentAccount extends Model
{
    use HasUuids;

    protected $fillable = [
        'outlet_id',
        'provider_name',
        'account_number',
        'account_holder',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function formattedSummary(): string
    {
        return "{$this->provider_name} - {$this->account_number} (a.n. {$this->account_holder})";
    }
}
