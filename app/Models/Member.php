<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Member extends Model
{
    use HasUuids;

    protected $fillable = [
        'outlet_id',
        'name',
        'phone',
        'points_balance',
        'total_spent',
        'visits_count',
        'last_visit_at',
    ];

    protected function casts(): array
    {
        return [
            'points_balance' => 'integer',
            'total_spent' => 'integer',
            'visits_count' => 'integer',
            'last_visit_at' => 'datetime',
        ];
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    public function pointLedgers(): HasMany
    {
        return $this->hasMany(MemberPointLedger::class)->orderByDesc('created_at');
    }
}
