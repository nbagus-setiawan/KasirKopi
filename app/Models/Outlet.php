<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Outlet extends Model
{
    use HasUuids;

    public const LICENSE_OFFLINE_LIFETIME = 'offline_lifetime';
    public const LICENSE_ONLINE_SUBSCRIPTION = 'online_subscription';

    public const STATUS_PENDING = 'pending_activation';
    public const STATUS_ACTIVE = 'active';
    public const STATUS_EXPIRED = 'expired';
    public const STATUS_SUSPENDED = 'suspended';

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
        'license_type',
        'license_status',
        'licensed_device_id',
        'pending_device_id',
        'activation_code_hash',
        'activation_code_expires_at',
        'activation_token',
        'activated_at',
        'activation_requested_at',
        'activation_request_note',
        'activation_payment_channel',
        'activation_proof_path',
        'license_expires_at',
        'max_cashiers',
    ];

    protected function casts(): array
    {
        return [
            'allow_discount' => 'boolean',
            'max_discount_percent' => 'integer',
            'points_earn_amount' => 'integer',
            'point_redeem_value' => 'integer',
            'subscription_expires_at' => 'datetime',
            'activation_code_expires_at' => 'datetime',
            'activated_at' => 'datetime',
            'activation_requested_at' => 'datetime',
            'license_expires_at' => 'datetime',
            'max_cashiers' => 'integer',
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

    public function isLifetimeOwner(): bool
    {
        return ($this->license_type ?: self::LICENSE_OFFLINE_LIFETIME) === self::LICENSE_OFFLINE_LIFETIME;
    }

    public function isSubscriptionTeam(): bool
    {
        return $this->license_type === self::LICENSE_ONLINE_SUBSCRIPTION;
    }

    public function hasActiveLicense(): bool
    {
        if ($this->license_status !== self::STATUS_ACTIVE) {
            return false;
        }

        if ($this->isSubscriptionTeam() && $this->license_expires_at && $this->license_expires_at->isPast()) {
            return false;
        }

        return true;
    }

    public function maxCashierLimit(): int
    {
        if (! $this->isSubscriptionTeam()) {
            return 0;
        }

        return (int) ($this->max_cashiers > 0 ? $this->max_cashiers : 10);
    }

    public function allowsCashiers(): bool
    {
        return $this->hasActiveLicense() && $this->isSubscriptionTeam() && $this->maxCashierLimit() > 0;
    }

    public function allowsAdminChat(): bool
    {
        return $this->hasActiveLicense() && $this->isSubscriptionTeam();
    }

    public function hasPlanAtLeast(string $requiredPlan): bool
    {
        if (! $this->hasActiveLicense()) {
            return false;
        }

        if (strtolower($requiredPlan) === 'admin_chat') {
            return $this->allowsAdminChat();
        }

        if (strtolower($requiredPlan) === 'cashiers') {
            return $this->allowsCashiers();
        }

        return true;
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
