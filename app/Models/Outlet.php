<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Outlet extends Model
{
    use HasUuids;

    protected $fillable = [
        'name',
        'slug',
        'address',
        'timezone',
        'qris_image_path',
        'receipt_logo_path',
        'receipt_footer',
        'allow_discount',
        'max_discount_percent',
        'points_earn_amount',
        'point_redeem_value',
        'subscription_plan',
        'subscription_expires_at',
    ];

    protected function casts(): array
    {
        return [
            'allow_discount' => 'boolean',
            'max_discount_percent' => 'integer',
            'points_earn_amount' => 'integer',
            'point_redeem_value' => 'integer',
            'subscription_expires_at' => 'datetime',
        ];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function cashiers(): HasMany
    {
        return $this->hasMany(User::class)->where('role', User::ROLE_KASIR);
    }

    public function paymentAccounts(): HasMany
    {
        return $this->hasMany(OutletPaymentAccount::class);
    }

    public function activePaymentAccounts(): HasMany
    {
        return $this->hasMany(OutletPaymentAccount::class)->where('is_active', true);
    }

    public function categories(): HasMany
    {
        return $this->hasMany(Category::class)->orderBy('sort_order')->orderBy('name');
    }

    public function menus(): HasMany
    {
        return $this->hasMany(Menu::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    public function shifts(): HasMany
    {
        return $this->hasMany(CashierShift::class);
    }

    public function members(): HasMany
    {
        return $this->hasMany(Member::class);
    }

    public function hasPlanAtLeast(string $requiredPlan): bool
    {
        $ranks = [
            'pemula' => 0,
            'starter' => 1,
            'bisnis' => 2,
        ];

        $current = $ranks[strtolower((string) ($this->subscription_plan ?: 'pemula'))] ?? 0;
        $needed = $ranks[strtolower($requiredPlan)] ?? 0;

        return $current >= $needed;
    }

    public function qrisImageUrl(): ?string
    {
        if (! $this->qris_image_path) {
            return null;
        }

        return Storage::disk('public')->url($this->qris_image_path);
    }

    public function receiptLogoUrl(): ?string
    {
        if (! $this->receipt_logo_path) {
            return null;
        }

        return Storage::disk('public')->url($this->receipt_logo_path);
    }

    public function vouchers(): HasMany
    {
        return $this->hasMany(Voucher::class);
    }

    public function timezoneShort(): string
    {
        $tzConfig = config('kasirkopi.timezones', []);

        return $tzConfig[$this->timezone]['short'] ?? 'WIB';
    }
}
