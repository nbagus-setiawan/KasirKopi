<?php

namespace App\Support;

class Money
{
    /**
     * Format nominal rupiah bulat ke format "Rp18.000" (tanpa spasi, titik pemisah ribuan).
     */
    public static function format(int $amount): string
    {
        $prefix = $amount < 0 ? '-Rp' : 'Rp';

        return $prefix.number_format(abs($amount), 0, ',', '.');
    }
}
