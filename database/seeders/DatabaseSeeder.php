<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Menu;
use App\Models\Outlet;
use App\Models\OutletPaymentAccount;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seeder uji coba awal yang aman dijalankan ulang (tidak menghapus data).
     */
    public function run(): void
    {
        User::query()->firstOrCreate(
            ['email' => 'admin@kasirkopi.id'],
            [
                'outlet_id' => null,
                'name' => 'Admin KasirKopi',
                'password' => 'admin12345',
                'pin' => '000000',
                'role' => User::ROLE_ADMIN,
                'is_active' => true,
            ]
        );

        $outlet = Outlet::query()->firstOrCreate(
            ['slug' => 'kafe-putak'],
            [
                'name' => 'Outlet Putak',
                'address' => 'Jl. Raya Putak No. 18, Bengkalis',
                'timezone' => 'Asia/Jakarta',
                'receipt_footer' => 'Terima kasih sudah berkunjung ke Outlet Putak!',
                'subscription_plan' => 'bisnis',
                'license_type' => Outlet::LICENSE_ONLINE_SUBSCRIPTION,
                'license_status' => Outlet::STATUS_ACTIVE,
                'licensed_device_id' => 'SEED-OUTLET-PUTAK-01',
                'max_cashiers' => 10,
                'activated_at' => now('UTC'),
                'license_expires_at' => now('UTC')->addMonths(2),
            ]
        );

        User::query()->firstOrCreate(
            ['email' => 'owner@kafeputak.com'],
            [
                'outlet_id' => $outlet->id,
                'name' => 'Andi Pratama',
                'password' => '   ',
                'pin' => '123456',
                'role' => User::ROLE_OWNER,
                'is_active' => true,
            ]
        );

        User::query()->firstOrCreate(
            ['email' => 'kasir@kafeputak.com'],
            [
                'outlet_id' => $outlet->id,
                'name' => 'Budi Santoso',
                'password' => 'password123',
                'pin' => '654321',
                'role' => User::ROLE_KASIR,
                'is_active' => true,
            ]
        );

        $accounts = [
            ['provider_name' => 'BCA', 'account_number' => '8291044219', 'account_holder' => 'Andi Pratama'],
            ['provider_name' => 'SeaBank', 'account_number' => '901288347710', 'account_holder' => 'Andi Pratama'],
            ['provider_name' => 'DANA', 'account_number' => '081277889900', 'account_holder' => 'Andi Pratama'],
        ];

        foreach ($accounts as $acc) {
            OutletPaymentAccount::query()->firstOrCreate(
                [
                    'outlet_id' => $outlet->id,
                    'provider_name' => $acc['provider_name'],
                    'account_number' => $acc['account_number'],
                ],
                [
                    'account_holder' => $acc['account_holder'],
                    'is_active' => true,
                ]
            );
        }

        $catalog = [
            'Es Kopi' => [
                ['name' => 'Es Kopi Susu Aren', 'price' => 18000],
                ['name' => 'Es Americano', 'price' => 15000],
                ['name' => 'Es Cafe Latte', 'price' => 22000],
            ],
            'Kopi Panas' => [
                ['name' => 'Cappuccino Panas', 'price' => 22000],
                ['name' => 'Americano Panas', 'price' => 15000],
                ['name' => 'V60 Manual Brew', 'price' => 25000],
            ],
            'Non-Kopi' => [
                ['name' => 'Matcha Latte Dingin', 'price' => 24000],
                ['name' => 'Coklat Klasik', 'price' => 20000],
            ],
            'Makanan' => [
                ['name' => 'Croissant Mentega', 'price' => 18000],
                ['name' => 'Roti Bakar Coklat Keju', 'price' => 16000],
                ['name' => 'Kentang Goreng Crispy', 'price' => 15000],
            ],
        ];

        $sortOrder = 1;
        foreach ($catalog as $categoryName => $menus) {
            $category = Category::query()->firstOrCreate(
                ['outlet_id' => $outlet->id, 'name' => $categoryName],
                ['sort_order' => $sortOrder]
            );
            $sortOrder++;

            foreach ($menus as $menuData) {
                Menu::query()->firstOrCreate(
                    [
                        'outlet_id' => $outlet->id,
                        'category_id' => $category->id,
                        'name' => $menuData['name'],
                    ],
                    [
                        'price' => $menuData['price'],
                        'is_active' => true,
                    ]
                );
            }
        }
    }
}
