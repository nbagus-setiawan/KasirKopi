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
        'paket-langganan',
        'bantuan',
        'shift',
        'ekspor',
        'stok',
        'kasir-akun',
        'struk',
        'aktivasi-akun',
    ],

    'licenses' => [
        'offline_lifetime' => [
            'key' => 'offline_lifetime',
            'name' => 'Bayar Sekali (1 Pemilik)',
            'short_label' => 'Bayar Sekali',
            'normal_price' => 500000,
            'promo_price' => 249000,
            'discount_percent' => 50,
            'discount_amount' => 251000,
            'discount_label' => 'Diskon 50% · Hemat Rp251.000',
            'period_label' => 'Sekali bayar, aktif permanen',
            'max_cashiers' => 0,
            'duration_months' => null,
            'allows_cashiers' => false,
            'allows_admin_chat' => false,
        ],
        'online_subscription' => [
            'key' => 'online_subscription',
            'name' => 'Langganan (1 Pemilik + 10 Kasir)',
            'short_label' => 'Langganan',
            'normal_price' => 1000000,
            'promo_price' => 499000,
            'discount_percent' => 50,
            'discount_amount' => 501000,
            'discount_label' => 'Diskon 50% · Hemat Rp501.000',
            'period_label' => 'Per 2 bulan',
            'max_cashiers' => 10,
            'duration_months' => 2,
            'allows_cashiers' => true,
            'allows_admin_chat' => true,
        ],
    ],

    // Tujuan transfer resmi KasirKopi: dibaca dari .env lewat config, bukan env() langsung di kode
    'payment_channels' => [
        'dana' => [
            'key' => 'dana',
            'label' => 'DANA',
            'type' => 'E-Wallet',
            'logo' => '/images/payments/dana.svg',
            'number' => env('PAYMENT_DANA_NUMBER', '0812-3456-7890'),
            'account_name' => env('PAYMENT_DANA_NAME', 'KasirKopi Indonesia'),
        ],
        'seabank' => [
            'key' => 'seabank',
            'label' => 'SeaBank',
            'type' => 'Transfer Bank',
            'logo' => '/images/payments/seabank.svg',
            'number' => env('PAYMENT_SEABANK_NUMBER', '9012-3456-7890'),
            'account_name' => env('PAYMENT_SEABANK_NAME', 'KasirKopi Indonesia'),
        ],
        'bni' => [
            'key' => 'bni',
            'label' => 'BNI',
            'type' => 'Transfer Bank',
            'logo' => '/images/payments/bni.svg',
            'number' => env('PAYMENT_BNI_NUMBER', '1234-5678-90'),
            'account_name' => env('PAYMENT_BNI_NAME', 'KasirKopi Indonesia'),
        ],
    ],

    'invoice_expiry_hours' => 24,

    // Kontak & Email admin untuk aktivasi lisensi dan penerusan masukan Pusat Bantuan
    'support' => [
        'admin_email' => env('SUPPORT_ADMIN_EMAIL', env('MAIL_FROM_ADDRESS', 'admin@kasirkopi.id')),
        'admin_whatsapp' => env('SUPPORT_ADMIN_WHATSAPP', '6281234567890'),
    ],
];
