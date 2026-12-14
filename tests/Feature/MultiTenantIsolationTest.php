<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Menu;
use App\Models\Outlet;
use App\Models\OutletPaymentAccount;
use App\Models\SubscriptionInvoice;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MultiTenantIsolationTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Menyiapkan 2 outlet terpisah lengkap (Outlet A & Outlet B) beserta Owner, Kasir, Menu, Rekening, dan Transaksi.
     *
     * @return array<string, mixed>
     */
    private function seedTwoOutlets(): array
    {
        // --- OUTLET A ---
        $outletA = Outlet::query()->create([
            'name' => 'Arsya Coffee',
            'slug' => 'arsya-coffee',
            'address' => 'Jl. Kopi No. 1',
            'timezone' => 'Asia/Jakarta',
            'subscription_plan' => 'starter',
            'license_type' => Outlet::LICENSE_ONLINE_SUBSCRIPTION,
            'license_status' => Outlet::STATUS_ACTIVE,
            'max_cashiers' => 10,
            'activated_at' => now(),
        ]);

        $ownerA = User::query()->create([
            'outlet_id' => $outletA->id,
            'name' => 'Owner Arsya',
            'email' => 'owner.a@example.com',
            'password' => 'passwordA123',
            'pin' => '111111',
            'role' => User::ROLE_OWNER,
            'is_active' => true,
        ]);

        $kasirA1 = User::query()->create([
            'outlet_id' => $outletA->id,
            'name' => 'Kasir Arsya Satu',
            'email' => 'kasir.a1@example.com',
            'password' => 'kasirA123',
            'pin' => '111222',
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);

        $kasirA2 = User::query()->create([
            'outlet_id' => $outletA->id,
            'name' => 'Kasir Arsya Dua',
            'email' => 'kasir.a2@example.com',
            'password' => 'kasirA123',
            'pin' => '111333',
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);

        $catA = Category::query()->create([
            'outlet_id' => $outletA->id,
            'name' => 'Signature Arsya',
            'sort_order' => 1,
        ]);

        $menuA = Menu::query()->create([
            'outlet_id' => $outletA->id,
            'category_id' => $catA->id,
            'name' => 'Es Kopi Susu Arsya',
            'price' => 24000,
            'is_active' => true,
            'track_stock' => true,
            'stock_qty' => 25,
            'low_stock_threshold' => 5,
        ]);

        $accountA = OutletPaymentAccount::query()->create([
            'outlet_id' => $outletA->id,
            'provider_name' => 'BCA',
            'account_number' => '1110002223',
            'account_holder' => 'Owner Arsya',
            'is_active' => true,
        ]);

        $txACompleted = Transaction::query()->create([
            'outlet_id' => $outletA->id,
            'cashier_id' => $kasirA1->id,
            'invoice_number' => 'INV-ARS-001',
            'transacted_at' => now('UTC'),
            'order_type' => Transaction::ORDER_DINE_IN,
            'subtotal_amount' => 48000,
            'discount_amount' => 0,
            'total_amount' => 48000,
            'payment_method' => Transaction::PAYMENT_CASH,
            'cash_received' => 50000,
            'change_amount' => 2000,
            'status' => Transaction::STATUS_COMPLETED,
        ]);
        TransactionItem::query()->create([
            'transaction_id' => $txACompleted->id,
            'menu_id' => $menuA->id,
            'menu_name_snapshot' => $menuA->name,
            'price_snapshot' => 24000,
            'qty' => 2,
            'subtotal' => 48000,
        ]);

        $txADebt = Transaction::query()->create([
            'outlet_id' => $outletA->id,
            'cashier_id' => $kasirA1->id,
            'invoice_number' => 'INV-ARS-KASBON-002',
            'transacted_at' => now('UTC'),
            'order_type' => Transaction::ORDER_TAKE_AWAY,
            'subtotal_amount' => 24000,
            'discount_amount' => 0,
            'total_amount' => 24000,
            'payment_method' => Transaction::PAYMENT_DEBT,
            'customer_name' => 'Pelanggan Rahasia A',
            'paid_amount' => 4000,
            'due_amount' => 20000,
            'status' => Transaction::STATUS_UNPAID,
        ]);
        TransactionItem::query()->create([
            'transaction_id' => $txADebt->id,
            'menu_id' => $menuA->id,
            'menu_name_snapshot' => $menuA->name,
            'price_snapshot' => 24000,
            'qty' => 1,
            'subtotal' => 24000,
        ]);

        $invoiceA = SubscriptionInvoice::query()->create([
            'invoice_number' => 'SUB-ARS-0001',
            'outlet_id' => $outletA->id,
            'user_id' => $ownerA->id,
            'owner_name' => $ownerA->name,
            'email' => $ownerA->email,
            'buyer_phone' => '081111111111',
            'outlet_name' => $outletA->name,
            'outlet_address' => $outletA->address,
            'plan' => 'starter',
            'billing_cycle' => 'monthly',
            'payment_channel' => 'bni',
            'normal_amount' => 149000,
            'base_amount' => 135000,
            'unique_code' => 123,
            'total_amount' => 135123,
            'status' => SubscriptionInvoice::STATUS_CONFIRMED,
            'confirmed_at' => now('UTC'),
        ]);

        // --- OUTLET B ---
        $outletB = Outlet::query()->create([
            'name' => 'Kopi Senja',
            'slug' => 'kopi-senja',
            'address' => 'Jl. Senja No. 9',
            'timezone' => 'Asia/Jakarta',
            'subscription_plan' => 'starter',
            'license_type' => Outlet::LICENSE_ONLINE_SUBSCRIPTION,
            'license_status' => Outlet::STATUS_ACTIVE,
            'max_cashiers' => 10,
            'activated_at' => now(),
        ]);

        $ownerB = User::query()->create([
            'outlet_id' => $outletB->id,
            'name' => 'Owner Senja',
            'email' => 'owner.b@example.com',
            'password' => 'passwordB123',
            'pin' => '222222',
            'role' => User::ROLE_OWNER,
            'is_active' => true,
        ]);

        $kasirB = User::query()->create([
            'outlet_id' => $outletB->id,
            'name' => 'Kasir Senja',
            'email' => 'kasir.b@example.com',
            'password' => 'kasirB123',
            'pin' => '222333',
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);

        $catB = Category::query()->create([
            'outlet_id' => $outletB->id,
            'name' => 'Menu Senja',
            'sort_order' => 1,
        ]);

        $menuB = Menu::query()->create([
            'outlet_id' => $outletB->id,
            'category_id' => $catB->id,
            'name' => 'Latte Senja',
            'price' => 20000,
            'is_active' => true,
        ]);

        $accountB = OutletPaymentAccount::query()->create([
            'outlet_id' => $outletB->id,
            'provider_name' => 'Mandiri',
            'account_number' => '9998887776',
            'account_holder' => 'Owner Senja',
            'is_active' => true,
        ]);

        return compact(
            'outletA',
            'ownerA',
            'kasirA1',
            'kasirA2',
            'catA',
            'menuA',
            'accountA',
            'txACompleted',
            'txADebt',
            'invoiceA',
            'outletB',
            'ownerB',
            'kasirB',
            'catB',
            'menuB',
            'accountB',
        );
    }

    public function test_halaman_owner_outlet_b_tidak_pernah_menampilkan_data_outlet_a(): void
    {
        $f = $this->seedTwoOutlets();

        // Dashboard Owner B: omzet 0, tidak melihat menu/transaksi Outlet A
        $this->actingAs($f['ownerB'])
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('summary.total_revenue', 0)
                ->where('summary.completed_count', 0)
                ->has('recentTransactions', 0)
            )
            ->assertDontSee('INV-ARS-001')
            ->assertDontSee('Es Kopi Susu Arsya');

        // Laporan Harian Owner B: bersih 0
        $this->actingAs($f['ownerB'])
            ->get('/laporan')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('report.summary.total_revenue', 0)
                ->where('report.summary.completed_count', 0)
                ->has('report.top_menus', 0)
            );

        // Layar Kasir Owner B: hanya melihat Latte Senja, bukan Es Kopi Susu Arsya
        $this->actingAs($f['ownerB'])
            ->get('/kasir')
            ->assertOk()
            ->assertSee('Latte Senja')
            ->assertDontSee('Es Kopi Susu Arsya')
            ->assertDontSee('1110002223');

        // Menu & Kategori, Stok, Riwayat, Kasir, Pengaturan, Langganan Owner B
        $this->actingAs($f['ownerB'])
            ->get('/menu')
            ->assertOk()
            ->assertSee('Latte Senja')
            ->assertDontSee('Es Kopi Susu Arsya')
            ->assertDontSee('Signature Arsya');

        $this->actingAs($f['ownerB'])
            ->get('/stok')
            ->assertOk()
            ->assertSee('Latte Senja')
            ->assertDontSee('Es Kopi Susu Arsya');

        $this->actingAs($f['ownerB'])
            ->get('/riwayat')
            ->assertOk()
            ->assertDontSee('INV-ARS-001')
            ->assertDontSee('Pelanggan Rahasia A');

        $this->actingAs($f['ownerB'])
            ->get('/kasir-akun')
            ->assertOk()
            ->assertSee('Kasir Senja')
            ->assertDontSee('Kasir Arsya Satu');

        $this->actingAs($f['ownerB'])
            ->get('/pengaturan')
            ->assertOk()
            ->assertSee('9998887776')
            ->assertDontSee('1110002223');

        $this->actingAs($f['ownerB'])
            ->get('/paket-langganan')
            ->assertOk()
            ->assertDontSee('SUB-ARS-0001');
    }

    public function test_aksi_lintas_outlet_diblokir_di_seluruh_endpoint(): void
    {
        $f = $this->seedTwoOutlets();

        // 1. Buka struk, void, & lunasi kasbon milik Outlet A oleh Owner B -> 403
        $this->actingAs($f['ownerB'])
            ->get("/struk/{$f['txACompleted']->id}")
            ->assertForbidden();

        $this->actingAs($f['ownerB'])
            ->post("/riwayat/{$f['txACompleted']->id}/void", ['password' => 'passwordB123'])
            ->assertForbidden();

        $this->actingAs($f['ownerB'])
            ->post("/riwayat/{$f['txADebt']->id}/lunasi", ['settlement_method' => 'cash'])
            ->assertForbidden();

        // 2. Transaksi POS Outlet B memakai menu atau rekening milik Outlet A -> ditolak validasi
        $this->actingAs($f['ownerB'])
            ->post('/kasir/transaksi', [
                'order_type' => Transaction::ORDER_DINE_IN,
                'payment_method' => Transaction::PAYMENT_CASH,
                'cash_received' => 50000,
                'items' => [
                    ['menu_id' => $f['menuA']->id, 'qty' => 1],
                ],
            ])
            ->assertSessionHasErrors('items');

        $this->actingAs($f['ownerB'])
            ->post('/kasir/transaksi', [
                'order_type' => Transaction::ORDER_DINE_IN,
                'payment_method' => Transaction::PAYMENT_TRANSFER,
                'payment_account_id' => $f['accountA']->id,
                'items' => [
                    ['menu_id' => $f['menuB']->id, 'qty' => 1],
                ],
            ])
            ->assertSessionHasErrors('payment_account_id');

        // 3. Ubah / hapus kategori & menu & stok milik Outlet A oleh Owner B -> 403 / ditolak
        $this->actingAs($f['ownerB'])
            ->patch("/kategori/{$f['catA']->id}", ['category_name' => 'Dibajak'])
            ->assertForbidden();

        $this->actingAs($f['ownerB'])
            ->delete("/kategori/{$f['catA']->id}")
            ->assertForbidden();

        $this->actingAs($f['ownerB'])
            ->post('/menu', [
                'category_id' => $f['catA']->id,
                'name' => 'Menu Susupan',
                'price' => 15000,
                'is_active' => true,
            ])
            ->assertSessionHasErrors('category_id');

        $this->actingAs($f['ownerB'])
            ->patch("/menu/{$f['menuA']->id}", [
                'category_id' => $f['catB']->id,
                'name' => 'Menu Dibajak',
                'price' => 1000,
                'is_active' => false,
            ])
            ->assertForbidden();

        $this->actingAs($f['ownerB'])
            ->patch("/menu/{$f['menuA']->id}/status")
            ->assertForbidden();

        $this->actingAs($f['ownerB'])
            ->delete("/menu/{$f['menuA']->id}")
            ->assertForbidden();

        $this->actingAs($f['ownerB'])
            ->patch("/stok/{$f['menuA']->id}", [
                'track_stock' => true,
                'stock_qty' => 999,
                'low_stock_threshold' => 1,
            ])
            ->assertForbidden();

        $this->actingAs($f['ownerB'])
            ->post("/stok/{$f['menuA']->id}/tambah", ['added_qty' => 50])
            ->assertForbidden();

        // 4. Kelola kasir & rekening & invoice langganan milik Outlet A oleh Owner B -> 403
        $this->actingAs($f['ownerB'])
            ->patch("/kasir-akun/{$f['kasirA1']->id}/status")
            ->assertForbidden();

        $this->actingAs($f['ownerB'])
            ->patch("/kasir-akun/{$f['kasirA1']->id}/reset-kredensial", ['pin' => '999999'])
            ->assertForbidden();

        $this->actingAs($f['ownerB'])
            ->patch("/pengaturan/rekening/{$f['accountA']->id}/status")
            ->assertForbidden();

        $this->actingAs($f['ownerB'])
            ->delete("/pengaturan/rekening/{$f['accountA']->id}")
            ->assertForbidden();

        $this->actingAs($f['ownerB'])
            ->get("/paket/status/{$f['invoiceA']->id}")
            ->assertRedirect()
            ->assertDontSee('SUB-ARS-0001');

        $this->actingAs($f['ownerB'])
            ->get("/paket/status/{$f['invoiceA']->id}/cek")
            ->assertForbidden();

        // Pastikan seluruh data Outlet A tetap utuh 100%
        $this->assertSame(Transaction::STATUS_COMPLETED, $f['txACompleted']->fresh()->status);
        $this->assertSame(Transaction::STATUS_UNPAID, $f['txADebt']->fresh()->status);
        $this->assertSame('Es Kopi Susu Arsya', $f['menuA']->fresh()->name);
        $this->assertSame(25, $f['menuA']->fresh()->stock_qty);
        $this->assertTrue($f['kasirA1']->fresh()->is_active);
        $this->assertNotNull(OutletPaymentAccount::query()->find($f['accountA']->id));
    }

    public function test_isolasi_antar_kasir_dalam_outlet_sama_dan_pembatasan_hak_owner(): void
    {
        $f = $this->seedTwoOutlets();

        // Kasir A2 tidak melihat transaksi Kasir A1 di riwayat
        $this->actingAs($f['kasirA2'])
            ->get('/riwayat')
            ->assertOk()
            ->assertDontSee('INV-ARS-001')
            ->assertDontSee('INV-ARS-KASBON-002');

        // Kasir A2 dilarang membuka struk atau melunasi kasbon milik Kasir A1
        $this->actingAs($f['kasirA2'])
            ->get("/struk/{$f['txACompleted']->id}")
            ->assertForbidden();

        $this->actingAs($f['kasirA2'])
            ->post("/riwayat/{$f['txADebt']->id}/lunasi", ['settlement_method' => 'cash'])
            ->assertForbidden();

        // Kasir B (outlet lain) juga dilarang membuka struk/melunasi kasbon Outlet A
        $this->actingAs($f['kasirB'])
            ->get("/struk/{$f['txACompleted']->id}")
            ->assertForbidden();

        $this->actingAs($f['kasirB'])
            ->post("/riwayat/{$f['txADebt']->id}/lunasi", ['settlement_method' => 'cash'])
            ->assertForbidden();

        // Kasir A1 sendiri dan Owner A BOLEH melihat struk & melunasi kasbon milik Outlet A
        $this->actingAs($f['kasirA1'])
            ->get("/struk/{$f['txACompleted']->id}")
            ->assertOk();

        $this->actingAs($f['ownerA'])
            ->post("/riwayat/{$f['txADebt']->id}/lunasi", ['settlement_method' => 'qris'])
            ->assertRedirect();

        $this->assertSame(Transaction::STATUS_COMPLETED, $f['txADebt']->fresh()->status);

        // Kasir diblokir mengakses rute khusus Owner (diarahkan kembali ke /kasir)
        foreach (['/dashboard', '/menu', '/stok', '/laporan', '/kasir-akun', '/pengaturan', '/paket-langganan'] as $ownerPath) {
            $this->actingAs($f['kasirA1'])
                ->get($ownerPath)
                ->assertRedirect('/kasir');
        }
    }
}
