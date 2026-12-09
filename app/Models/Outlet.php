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
        'latitude',
        'longitude',
        'timezone',
        'qris_image_path',
        'receipt_logo_path',
        'receipt_footer',
        'allow_discount',
        'max_discount_percent',
        'subscription_plan',
        'subscription_expires_at',
        'online_store_enabled',
        'online_store_whatsapp',
        'online_store_description',
        'delivery_fee_mode',
        'delivery_flat_fee',
        'delivery_max_radius_km',
        'delivery_base_fee',
        'delivery_per_km_fee',
        'free_delivery_min_order',
        'online_order_fee_type',
        'online_order_fee_value',
        'online_allow_cod',
        'online_allow_transfer',
        'online_allow_qris',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'allow_discount' => 'boolean',
            'max_discount_percent' => 'integer',
            'subscription_expires_at' => 'datetime',
            'online_store_enabled' => 'boolean',
            'delivery_flat_fee' => 'integer',
            'delivery_max_radius_km' => 'float',
            'delivery_base_fee' => 'integer',
            'delivery_per_km_fee' => 'integer',
            'free_delivery_min_order' => 'integer',
            'online_order_fee_value' => 'integer',
            'online_allow_cod' => 'boolean',
            'online_allow_transfer' => 'boolean',
            'online_allow_qris' => 'boolean',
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

    public function deliveryZones(): HasMany
    {
        return $this->hasMany(DeliveryZone::class)->orderBy('sort_order')->orderBy('name');
    }

    public function onlineOrders(): HasMany
    {
        return $this->hasMany(OnlineOrder::class);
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

    public function timezoneShort(): string
    {
        $tzConfig = config('kasirkopi.timezones', []);

        return $tzConfig[$this->timezone]['short'] ?? 'WIB';
    }
}
