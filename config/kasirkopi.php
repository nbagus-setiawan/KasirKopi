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
        'toko-online',
        'pesanan-antar',
        'struk',
        'aktivasi-akun',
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
            'cycles' => [
                'monthly' => [
                    'label' => '1 Bulan (Bulan Pertama)',
                    'months' => 1,
                    'normal_price' => 150000,
                    'promo_price' => 135000,
                    'discount_label' => 'Diskon 10% bulan pertama',
                ],
                'semiannual' => [
                    'label' => '6 Bulan',
                    'months' => 6,
                    'normal_price' => 900000,
                    'promo_price' => 810000,
                    'discount_label' => 'Hemat 10% (Rp90.000)',
                ],
                'annual' => [
                    'label' => '12 Bulan',
                    'months' => 12,
                    'normal_price' => 1800000,
                    'promo_price' => 1440000,
                    'discount_label' => 'Hemat 20% (Rp360.000)',
                ],
            ],
        ],
        'bisnis' => [
            'name' => 'Bisnis',
            'price' => 250000,
            'first_month_price' => 212500,
            'max_cashiers' => 10,
            'cycles' => [
                'monthly' => [
                    'label' => '1 Bulan (Bulan Pertama)',
                    'months' => 1,
                    'normal_price' => 250000,
                    'promo_price' => 212500,
                    'discount_label' => 'Diskon 15% bulan pertama',
                ],
                'semiannual' => [
                    'label' => '6 Bulan',
                    'months' => 6,
                    'normal_price' => 1500000,
                    'promo_price' => 1350000,
                    'discount_label' => 'Hemat 10% (Rp150.000)',
                ],
                'annual' => [
                    'label' => '12 Bulan',
                    'months' => 12,
                    'normal_price' => 3000000,
                    'promo_price' => 2400000,
                    'discount_label' => 'Hemat 20% (Rp600.000)',
                ],
            ],
        ],
    ],

    // Tujuan transfer resmi KasirKopi (Bagian 15 PRD): dibaca dari .env lewat config, bukan env() langsung di kode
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

    // Integrasi Bot Telegram Admin untuk konfirmasi pembayaran paket (Bagian 15 PRD)
    'telegram' => [
        'bot_token' => env('TELEGRAM_BOT_TOKEN', ''),
        'admin_chat_id' => env('TELEGRAM_ADMIN_CHAT_ID', ''),
        'admin_ids' => array_values(array_filter(array_map(
            static fn (string $id): string => trim($id),
            explode(',', (string) env('TELEGRAM_ADMIN_IDS', (string) env('TELEGRAM_ADMIN_CHAT_ID', ''))),
        ))),
        'webhook_secret' => env('TELEGRAM_WEBHOOK_SECRET', ''),
    ],

    // Email admin tujuan penerusan masukan dari Pusat Bantuan (Bagian 15 PRD)
    'support' => [
        'admin_email' => env('SUPPORT_ADMIN_EMAIL', env('MAIL_FROM_ADDRESS', 'admin@kasirkopi.id')),
    ],
];
