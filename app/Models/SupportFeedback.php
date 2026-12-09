<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SupportFeedback extends Model
{
    use HasUuids;

    protected $table = 'support_feedbacks';

    public const CATEGORY_QUESTION = 'pertanyaan';

    public const CATEGORY_ISSUE = 'kendala';

    public const CATEGORY_FEATURE = 'saran_fitur';

    public const CATEGORY_SUBSCRIPTION = 'langganan';

    protected $fillable = [
        'outlet_id',
        'user_id',
        'category',
        'subject',
        'message',
        'contact_phone',
        'status',
        'emailed_to',
        'emailed_at',
    ];

    protected function casts(): array
    {
        return [
            'emailed_at' => 'datetime',
        ];
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function categoryLabel(): string
    {
        return match ($this->category) {
            self::CATEGORY_ISSUE => 'Kendala Penggunaan',
            self::CATEGORY_FEATURE => 'Saran Fitur',
            self::CATEGORY_SUBSCRIPTION => 'Paket & Langganan',
            default => 'Pertanyaan Umum',
        };
    }
}
