<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Menu;
use App\Models\Outlet;
use App\Models\User;
use App\Support\SimpleXlsxWriter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class MenuImportTest extends TestCase
{
    use RefreshDatabase;

    private function createOutletAndUsers(string $plan, string $slug, string $status = Outlet::STATUS_ACTIVE): array
    {
        $outlet = Outlet::query()->create([
            'name' => 'Kafe '.strtoupper($slug),
            'slug' => $slug,
            'address' => 'Jl. Espresso '.$slug,
            'timezone' => 'Asia/Jakarta',
            'subscription_plan' => $plan,
            'license_type' => $plan === 'pemula' ? Outlet::LICENSE_OFFLINE_LIFETIME : Outlet::LICENSE_ONLINE_SUBSCRIPTION,
            'license_status' => $status,
            'max_cashiers' => $plan === 'pemula' ? 0 : 10,
            'activated_at' => $status === Outlet::STATUS_ACTIVE ? now() : null,
        ]);

        $owner = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Owner '.$slug,
            'email' => "owner.{$slug}@example.com",
            'password' => 'password123',
            'pin' => '123456',
            'role' => User::ROLE_OWNER,
            'is_active' => true,
        ]);

        $kasir = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Kasir '.$slug,
            'email' => "kasir.{$slug}@example.com",
            'password' => 'password123',
            'pin' => '654321',
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);

        return compact('outlet', 'owner', 'kasir');
    }

    public function test_pemula_dan_kasir_tidak_bisa_mengakses_impor_menu(): void
    {
        $pending = $this->createOutletAndUsers('pemula', 'imp-pending', Outlet::STATUS_PENDING);
        $starter = $this->createOutletAndUsers('starter', 'imp-starter-role');

        $this->actingAs($pending['owner'])
            ->get('/menu/impor')
            ->assertRedirect(route('license.activation.show'));

        $this->actingAs($pending['owner'])
            ->getJson('/menu/impor/template/xlsx')
            ->assertForbidden();

        $this->actingAs($starter['kasir'])
            ->get('/menu/impor')
            ->assertRedirect(route('pos.index'));

        $this->actingAs($starter['kasir'])
            ->postJson('/menu/impor/simpan', [])
            ->assertForbidden();
    }

    public function test_unduh_template_dan_impor_xlsx_csv_xml_dengan_validasi_dan_isolasi(): void
    {
        $outletA = $this->createOutletAndUsers('starter', 'imp-a');
        $outletB = $this->createOutletAndUsers('bisnis', 'imp-b');

        // Seed 1 menu eksisting di Outlet A untuk menguji mode update vs skip
        $catKopi = Category::query()->create([
            'outlet_id' => $outletA['outlet']->id,
            'name' => 'Kopi',
            'sort_order' => 1,
        ]);
        Menu::query()->create([
            'outlet_id' => $outletA['outlet']->id,
            'category_id' => $catKopi->id,
            'name' => 'Americano',
            'price' => 15000,
            'is_active' => true,
        ]);

        // 1. Halaman Impor Menu terbuka normal
        $this->actingAs($outletA['owner'])
            ->get('/menu/impor')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Owner/Menus/Import', false)
                ->where('existingMenuCount', 1)
            );

        // 2. Unduh template XLSX, CSV, XML sukses
        $xlsxTemplate = $this->actingAs($outletA['owner'])
            ->get('/menu/impor/template/xlsx')
            ->assertOk()
            ->getContent();
        $this->assertStringStartsWith("PK\x03\x04", (string) $xlsxTemplate);

        $this->actingAs($outletA['owner'])->get('/menu/impor/template/csv')->assertOk();
        $this->actingAs($outletA['owner'])->get('/menu/impor/template/xml')->assertOk();

        // 3. Pratinjau file XLSX (1 menu update, 1 menu baru + kategori baru, 1 baris invalid harga 0)
        $writer = new SimpleXlsxWriter;
        $xlsxBytes = $writer->build([
            [
                'name' => 'Katalog Menu',
                'headers' => ['Kategori', 'Nama Menu', 'Harga Jual (Rp)', 'Status Aktif', 'Pantau Stok', 'Sisa Stok', 'Batas Stok Menipis'],
                'rows' => [
                    ['Kopi', 'Americano', 18000, 'Aktif', 'Tidak', '-', '-'],
                    ['Pastry', 'Croissant Almond', 28000, 'Aktif', 'Ya', 10, 3],
                    ['Kopi', 'Menu Harga Nol', 0, 'Aktif', 'Tidak', '-', '-'],
                ],
            ],
        ]);
        $xlsxFile = UploadedFile::fake()->createWithContent('menu-import.xlsx', $xlsxBytes);

        $previewRes = $this->actingAs($outletA['owner'])
            ->post('/menu/impor/pratinjau', ['file' => $xlsxFile], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $this->assertSame(3, $previewRes['summary']['total_rows']);
        $this->assertSame(2, $previewRes['summary']['valid_count']);
        $this->assertSame(1, $previewRes['summary']['new_count']);
        $this->assertSame(1, $previewRes['summary']['existing_count']);
        $this->assertSame(1, $previewRes['summary']['invalid_count']);
        $this->assertContains('Pastry', $previewRes['summary']['new_categories']);

        // 4. Simpan baris valid (mode update) -> Americano naik jadi 18000, Croissant Almond & kategori Pastry tercipta
        $validRows = array_values(array_filter(
            $previewRes['rows'],
            static fn (array $r) => $r['action'] !== 'invalid'
        ));

        $this->actingAs($outletA['owner'])
            ->post('/menu/impor/simpan', [
                'duplicate_mode' => 'update',
                'rows' => $validRows,
            ])
            ->assertRedirect(route('menus.index'));

        $this->assertSame(2, Menu::query()->where('outlet_id', $outletA['outlet']->id)->count());
        $this->assertSame(0, Menu::query()->where('outlet_id', $outletB['outlet']->id)->count());
        $this->assertSame(
            18000,
            Menu::query()->where('outlet_id', $outletA['outlet']->id)->where('name', 'Americano')->value('price')
        );
        $croissant = Menu::query()->where('outlet_id', $outletA['outlet']->id)->where('name', 'Croissant Almond')->firstOrFail();
        $this->assertTrue($croissant->track_stock);
        $this->assertSame(10, $croissant->stock_qty);
        $this->assertSame(3, $croissant->low_stock_threshold);

        // 5. Uji pratinjau CSV dengan delimiter titik koma & prefix Rp
        $csvText = "Kategori;Nama Menu;Harga Jual (Rp)\nNon-Kopi;Matcha Latte;Rp26.000\n";
        $csvFile = UploadedFile::fake()->createWithContent('menu.csv', $csvText);

        $csvPreview = $this->actingAs($outletA['owner'])
            ->post('/menu/impor/pratinjau', ['file' => $csvFile], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $this->assertSame(1, $csvPreview['summary']['new_count']);
        $this->assertSame(26000, $csvPreview['rows'][0]['price']);

        // 6. Uji pratinjau XML
        $xmlText = '<?xml version="1.0" encoding="UTF-8"?><kasirkopi_export><lembar nama="Menu"><baris><kategori>Teh</kategori><nama_menu>Lychee Tea</nama_menu><harga_jual_rp>20000</harga_jual_rp></baris></lembar></kasirkopi_export>';
        $xmlFile = UploadedFile::fake()->createWithContent('menu.xml', $xmlText);

        $xmlPreview = $this->actingAs($outletA['owner'])
            ->post('/menu/impor/pratinjau', ['file' => $xmlFile], ['Accept' => 'application/json'])
            ->assertOk()
            ->json();

        $this->assertSame(1, $xmlPreview['summary']['new_count']);
        $this->assertSame('Lychee Tea', $xmlPreview['rows'][0]['name']);
        $this->assertSame(20000, $xmlPreview['rows'][0]['price']);
    }
}
