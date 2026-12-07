<?php

return [
    'default_timezone' => 'Asia/Jakarta',

    'timezones' => [
        'Asia/Jakarta' => [
            'label' => 'WIB (Waktu Indonesia Barat)',
            'short' => 'WIB',
        ],
        'Asia/Makassar' => [
            'label' => 'WITA (Waktu Indonesia Tengah)',
            'short' => 'WITA',
        ],
        'Asia/Jayapura' => [
            'label' => 'WIT (Waktu Indonesia Timur)',
            'short' => 'WIT',
        ],
    ],

    'auth' => [
        'max_failed_attempts' => 5,
        'lockout_minutes' => 5,
        'otp_expiry_minutes' => 10,
    ],

    'reserved_slugs' => [
        'admin',
        'api',
        'login',
        'masuk',
        'daftar',
        'register',
        'logout',
        'keluar',
        'dashboard',
        'app',
        'mail',
        'www',
        'kasir',
        'riwayat',
        'laporan',
        'menu',
        'kategori',
        'pengaturan',
        'akun-kasir',
        'lupa-password',
        'reset-password',
        'paket',
        'bantuan',
    ],

    'packages' => [
        'pemula' => [
            'name' => 'Pemula',
            'price' => 0,
            'max_cashiers' => 0,
        ],
        'starter' => [
            'name' => 'Starter',
            'price' => 150000,
            'first_month_price' => 135000,
            'max_cashiers' => 2,
        ],
        'bisnis' => [
            'name' => 'Bisnis',
            'price' => 250000,
            'first_month_price' => 212500,
            'max_cashiers' => 10,
        ],
    ],
];
