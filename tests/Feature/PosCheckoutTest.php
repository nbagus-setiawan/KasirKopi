<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Menu;
use App\Models\Outlet;
use App\Models\OutletPaymentAccount;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PosCheckoutTest extends TestCase
{
    use RefreshDatabase;

    private function seedPosFixture(): array
    {
        $outlet = Outlet::query()->create([
            'name' => 'Kafe Putak',
            'slug' => 'kafe-putak',
            'address' => 'Jl. Raya Putak 18',
            'timezone' => 'Asia/Jakarta',
            'receipt_footer' => 'Terima kasih!',
            'license_type' => Outlet::LICENSE_ONLINE_SUBSCRIPTION,
            'license_status' => Outlet::STATUS_ACTIVE,
            'max_cashiers' => 10,
            'activated_at' => now(),
        ]);

        $owner = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Andi Owner',
            'email' => 'owner@pos.com',
            'password' => 'password123',
            'pin' => '123456',
            'role' => User::ROLE_OWNER,
            'is_active' => true,
        ]);

        $kasir = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Budi Kasir',
            'email' => 'kasir@pos.com',
            'password' => 'password123',
            'pin' => '654321',
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);

        $category = Category::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Es Kopi',
            'sort_order' => 1,
        ]);

        $menu1 = Menu::query()->create([
            'outlet_id' => $outlet->id,
            'category_id' => $category->id,
            'name' => 'Es Kopi Susu Aren',
            'price' => 18000,
            'is_active' => true,
        ]);

        $menu2 = Menu::query()->create([
            'outlet_id' => $outlet->id,
            'category_id' => $category->id,
            'name' => 'Cappuccino Panas',
            'price' => 22000,
            'is_active' => true,
        ]);

        $account = OutletPaymentAccount::query()->create([
            'outlet_id' => $outlet->id,
            'provider_name' => 'BCA',
            'account_number' => '8291044219',
            'account_holder' => 'Andi Owner',
            'is_active' => true,
        ]);

        return compact('outlet', 'owner', 'kasir', 'menu1', 'menu2', 'account');
    }

    public function test_kasir_can_checkout_cash_and_snapshot_is_preserved_when_menu_price_changes(): void
    {
        $f = $this->seedPosFixture();

        // 2x 18.000 + 1x 22.000 = 58.000; tunai 100.000 => kembalian 42.000
        $response = $this->actingAs($f['kasir'])->post('/kasir/transaksi', [
            'order_type' => 'dine_in',
            'payment_method' => 'cash',
            'cash_received' => 100000,
            'items' => [
                ['menu_id' => $f['menu1']->id, 'qty' => 2, 'notes' => 'Less sugar'],
                ['menu_id' => $f['menu2']->id, 'qty' => 1, 'notes' => null],
            ],
        ]);

        $transaction = Transaction::query()->with('items')->first();
        $this->assertNotNull($transaction);
        $response->assertRedirect(route('receipt.show', $transaction->id));

        $this->assertSame(58000, $transaction->total_amount);
        $this->assertSame(100000, $transaction->cash_received);
        $this->assertSame(42000, $transaction->change_amount);
        $this->assertSame(Transaction::STATUS_COMPLETED, $transaction->status);
        $this->assertCount(2, $transaction->items);

        // Ubah nama & harga menu setelah transaksi
        $f['menu1']->update(['name' => 'Es Kopi Baru', 'price' => 30000]);

        $snapshotItem = $transaction->items->firstWhere('menu_id', $f['menu1']->id);
        $this->assertSame('Es Kopi Susu Aren', $snapshotItem->menu_name_snapshot);
        $this->assertSame(18000, $snapshotItem->price_snapshot);
        $this->assertSame('Less sugar', $snapshotItem->notes);

        // Struk dapat dibuka oleh kasir yang membuatnya
        $this->actingAs($f['kasir'])->get(route('receipt.show', $transaction->id))->assertOk();
    }

    public function test_cash_checkout_rejects_insufficient_cash_received(): void
    {
        $f = $this->seedPosFixture();

        $this->actingAs($f['kasir'])->post('/kasir/transaksi', [
            'order_type' => 'take_away',
            'payment_method' => 'cash',
            'cash_received' => 10000,
            'items' => [
                ['menu_id' => $f['menu1']->id, 'qty' => 1],
            ],
        ])->assertSessionHasErrors('cash_received');

        $this->assertDatabaseCount('transactions', 0);
    }

    public function test_qris_and_transfer_checkouts_save_payment_method_and_account_snapshot(): void
    {
        $f = $this->seedPosFixture();

        // QRIS
        $this->actingAs($f['kasir'])->post('/kasir/transaksi', [
            'order_type' => 'take_away',
            'payment_method' => 'qris',
            'items' => [
                ['menu_id' => $f['menu1']->id, 'qty' => 1],
            ],
        ])->assertRedirect();

        // Transfer
        $this->actingAs($f['kasir'])->post('/kasir/transaksi', [
            'order_type' => 'dine_in',
            'payment_method' => 'transfer',
            'payment_account_id' => $f['account']->id,
            'items' => [
                ['menu_id' => $f['menu2']->id, 'qty' => 2],
            ],
        ])->assertRedirect();

        $transferTx = Transaction::query()->where('payment_method', 'transfer')->first();
        $this->assertNotNull($transferTx);
        $this->assertSame(44000, $transferTx->total_amount);
        $this->assertStringContainsString('BCA', $transferTx->payment_account_info);
        $this->assertStringContainsString('8291044219', $transferTx->payment_account_info);
    }

    public function test_dedicated_checkout_page_accessible_for_owner_and_kasir(): void
    {
        $f = $this->seedPosFixture();

        $this->actingAs($f['owner'])
            ->get('/kasir/pembayaran')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Pos/Checkout', false)
                ->has('paymentAccounts', 1)
                ->where('paymentAccounts.0.provider_name', 'BCA')
            );

        $this->actingAs($f['kasir'])
            ->get('/kasir/pembayaran')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Pos/Checkout', false));
    }

    public function test_kasbon_checkout_records_unpaid_debt_and_can_be_settled(): void
    {
        $f = $this->seedPosFixture();

        // Kasbon tanpa nama pelanggan ditolak
        $this->actingAs($f['kasir'])->post('/kasir/transaksi', [
            'order_type' => 'dine_in',
            'payment_method' => 'debt',
            'items' => [
                ['menu_id' => $f['menu1']->id, 'qty' => 2], // 36.000
            ],
        ])->assertSessionHasErrors('customer_name');

        // Kasbon dengan DP Rp10.000 -> sisa hutang Rp26.000, status unpaid
        $this->actingAs($f['kasir'])->post('/kasir/transaksi', [
            'order_type' => 'dine_in',
            'payment_method' => 'debt',
            'customer_name' => 'Budi Santoso',
            'customer_phone' => '081234567890',
            'paid_amount' => 10000,
            'debt_due_date' => now('Asia/Jakarta')->addDays(3)->format('Y-m-d'),
            'debt_notes' => 'Bayar akhir minggu',
            'items' => [
                ['menu_id' => $f['menu1']->id, 'qty' => 2],
            ],
        ])->assertRedirect();

        $debtTx = Transaction::query()->where('payment_method', Transaction::PAYMENT_DEBT)->first();
        $this->assertNotNull($debtTx);
        $this->assertSame(Transaction::STATUS_UNPAID, $debtTx->status);
        $this->assertSame('Budi Santoso', $debtTx->customer_name);
        $this->assertSame(10000, $debtTx->paid_amount);
        $this->assertSame(26000, $debtTx->due_amount);

        // Pelunasan kasbon lewat Transfer
        $this->actingAs($f['owner'])->post("/riwayat/{$debtTx->id}/lunasi", [
            'settlement_method' => 'transfer',
            'payment_account_id' => $f['account']->id,
        ])->assertRedirect();

        $debtTx->refresh();
        $this->assertSame(Transaction::STATUS_COMPLETED, $debtTx->status);
        $this->assertSame(36000, $debtTx->paid_amount);
        $this->assertSame(0, $debtTx->due_amount);
        $this->assertSame(Transaction::PAYMENT_TRANSFER, $debtTx->debt_settled_method);
        $this->assertSame($f['owner']->id, $debtTx->debt_settled_by);
        $this->assertStringContainsString('BCA', $debtTx->payment_account_info);
    }
}
