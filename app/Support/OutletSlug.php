<?php

namespace App\Support;

use App\Models\Outlet;
use Illuminate\Support\Str;

class OutletSlug
{
    public static function generateUnique(string $outletName, ?string $ignoreOutletId = null): string
    {
        $base = Str::slug($outletName) ?: 'outlet';
        $reserved = config('kasirkopi.reserved_slugs', []);

        if (in_array($base, $reserved, true)) {
            $base .= '-kafe';
        }

        $candidate = $base;
        $counter = 2;

        while (self::exists($candidate, $ignoreOutletId) || in_array($candidate, $reserved, true)) {
            $candidate = "{$base}-{$counter}";
            $counter++;
        }

        return $candidate;
    }

    protected static function exists(string $slug, ?string $ignoreOutletId): bool
    {
        return Outlet::query()
            ->where('slug', $slug)
            ->when($ignoreOutletId, fn ($q) => $q->where('id', '!=', $ignoreOutletId))
            ->exists();
    }
}
