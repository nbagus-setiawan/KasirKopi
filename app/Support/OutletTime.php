<?php

namespace App\Support;

use Carbon\Carbon;
use Carbon\CarbonInterface;

class OutletTime
{
    public static function normalizeTimezone(?string $timezone): string
    {
        $allowed = array_keys(config('kasirkopi.timezones', []));

        if ($timezone && in_array($timezone, $allowed, true)) {
            return $timezone;
        }

        return (string) config('kasirkopi.default_timezone', 'Asia/Jakarta');
    }

    public static function shortLabel(?string $timezone): string
    {
        $tz = self::normalizeTimezone($timezone);

        return config("kasirkopi.timezones.{$tz}.short", 'WIB');
    }

    public static function toOutlet(CarbonInterface $utcDateTime, ?string $timezone): Carbon
    {
        return Carbon::parse($utcDateTime)->setTimezone(self::normalizeTimezone($timezone));
    }

    /**
     * Mengembalikan rentang UTC [startUtc, endUtc] untuk 1 tanggal lokal outlet (format Y-m-d).
     *
     * @return array{0: Carbon, 1: Carbon}
     */
    public static function dayRangeUtc(string $localDate, ?string $timezone): array
    {
        $tz = self::normalizeTimezone($timezone);
        $startLocal = Carbon::createFromFormat('Y-m-d', $localDate, $tz)->startOfDay();
        $endLocal = $startLocal->copy()->endOfDay();

        return [$startLocal->utc(), $endLocal->utc()];
    }

    /**
     * Mengembalikan rentang UTC [startUtc, endUtc] untuk bulan berjalan pada zona waktu outlet.
     *
     * @return array{0: Carbon, 1: Carbon}
     */
    public static function currentMonthRangeUtc(?string $timezone): array
    {
        $tz = self::normalizeTimezone($timezone);
        $nowLocal = Carbon::now($tz);

        return [
            $nowLocal->copy()->startOfMonth()->utc(),
            $nowLocal->copy()->endOfMonth()->utc(),
        ];
    }
}
