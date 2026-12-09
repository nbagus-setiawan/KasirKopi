<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Menu;
use App\Models\Outlet;
use App\Support\SimpleXlsxReader;
use App\Support\SimpleXlsxWriter;
use DOMDocument;
use DOMElement;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class MenuImportService
{
    public const MAX_IMPORT_ROWS = 500;

    public function __construct(
        private readonly SimpleXlsxReader $xlsxReader,
        private readonly SimpleXlsxWriter $xlsxWriter,
    ) {}

    /**
     * Menghasilkan file template contoh siap isi (XLSX, CSV, atau XML).
     *
     * @return array{content: string, filename: string, content_type: string}
     */
    public function generateTemplate(string $format): array
    {
        $fmt = strtolower($format);

        $headers = [
            'Kategori',
            'Nama Menu',
            'Harga Jual (Rp)',
            'Status Aktif',
            'Pantau Stok',
            'Sisa Stok',
            'Batas Stok Menipis',
        ];

        $sampleRows = [
            ['Kopi Susu', 'Kopi Susu Gula Aren', 22000, 'Aktif', 'Tidak', '-', '-'],
            ['Kopi Hitam', 'Es Americano', 18000, 'Aktif', 'Tidak', '-', '-'],
            ['Non-Kopi', 'Matcha Latte', 25000, 'Aktif', 'Ya', 20, 5],
            ['Pastry', 'Croissant Butter', 24000, 'Aktif', 'Ya', 12, 3],
        ];

        if ($fmt === 'csv') {
            $stream = fopen('php://temp', 'r+');
            fwrite($stream, "\xEF\xBB\xBF");
            fputcsv($stream, $headers);
            foreach ($sampleRows as $row) {
                fputcsv($stream, $row);
            }
            rewind($stream);
            $csv = stream_get_contents($stream) ?: '';
            fclose($stream);

            return [
                'content' => $csv,
                'filename' => 'template-impor-menu-kasirkopi.csv',
                'content_type' => 'text/csv; charset=UTF-8',
            ];
        }

        if ($fmt === 'xml') {
            $dom = new DOMDocument('1.0', 'UTF-8');
            $dom->formatOutput = true;

            $root = $dom->createElement('kasirkopi_export');
            $root->setAttribute('judul', 'Template Impor Menu KasirKopi');
            $dom->appendChild($root);

            $sheetNode = $dom->createElement('lembar');
            $sheetNode->setAttribute('nama', 'Katalog Menu');
            $root->appendChild($sheetNode);

            $tags = ['kategori', 'nama_menu', 'harga_jual_rp', 'status_aktif', 'pantau_stok', 'sisa_stok', 'batas_stok_menipis'];
            foreach ($sampleRows as $row) {
                $baris = $dom->createElement('baris');
                foreach ($row as $idx => $val) {
                    $el = $dom->createElement($tags[$idx]);
                    $el->appendChild($dom->createTextNode((string) $val));
                    $baris->appendChild($el);
                }
                $sheetNode->appendChild($baris);
            }

            return [
                'content' => $dom->saveXML() ?: '',
                'filename' => 'template-impor-menu-kasirkopi.xml',
                'content_type' => 'application/xml; charset=UTF-8',
            ];
        }

        $xlsx = $this->xlsxWriter->build([
            [
                'name' => 'Katalog Menu',
                'headers' => $headers,
                'rows' => $sampleRows,
            ],
        ]);

        return [
            'content' => $xlsx,
            'filename' => 'template-impor-menu-kasirkopi.xlsx',
            'content_type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ];
    }

    /**
     * Membaca dan memvalidasi file unggahan tanpa menyimpan perubahan dulu (Pratinjau).
     *
     * @return array<string, mixed>
     */
    public function previewFile(Outlet $outlet, UploadedFile $file): array
    {
        $ext = strtolower($file->getClientOriginalExtension());
        if (! in_array($ext, ['xlsx', 'csv', 'xml'], true)) {
            throw ValidationException::withMessages([
                'file' => 'Format file harus berupa .xlsx, .csv, atau .xml.',
            ]);
        }

        try {
            $rawRecords = match ($ext) {
                'xlsx' => $this->parseXlsxToRecords($file->getRealPath()),
                'xml' => $this->parseXmlToRecords($file->getRealPath()),
                default => $this->parseCsvToRecords($file->getRealPath()),
            };
        } catch (RuntimeException $e) {
            throw ValidationException::withMessages([
                'file' => $e->getMessage(),
            ]);
        }

        if (count($rawRecords) === 0) {
            throw ValidationException::withMessages([
                'file' => 'File tidak memiliki baris data menu. Pastikan menggunakan template atau header kolom yang sesuai.',
            ]);
        }

        if (count($rawRecords) > self::MAX_IMPORT_ROWS) {
            throw ValidationException::withMessages([
                'file' => 'Maksimal '.self::MAX_IMPORT_ROWS.' baris menu dalam satu kali impor. Bagi file menjadi beberapa bagian.',
            ]);
        }

        return $this->validateAndBuildPreview($outlet, $rawRecords, $file->getClientOriginalName(), strtoupper($ext));
    }

    /**
     * Menyimpan baris menu hasil pratinjau secara atomik ke outlet pengguna.
     *
     * @param  array<int, array<string, mixed>>  $rows
     * @return array{created: int, updated: int, skipped: int, categories_created: int}
     */
    public function commitImport(Outlet $outlet, array $rows, string $duplicateMode = 'update'): array
    {
        if (count($rows) === 0) {
            throw ValidationException::withMessages([
                'rows' => 'Tidak ada baris menu valid untuk diimpor.',
            ]);
        }

        if (count($rows) > self::MAX_IMPORT_ROWS) {
            throw ValidationException::withMessages([
                'rows' => 'Jumlah baris melebihi batas maksimal '.self::MAX_IMPORT_ROWS.' menu per impor.',
            ]);
        }

        return DB::transaction(function () use ($outlet, $rows, $duplicateMode): array {
            $existingCategories = Category::query()
                ->where('outlet_id', $outlet->id)
                ->get()
                ->keyBy(fn (Category $c) => mb_strtolower(trim($c->name)));

            $nextSortOrder = (int) (Category::query()->where('outlet_id', $outlet->id)->max('sort_order') ?? 0);

            $existingMenus = Menu::query()
                ->where('outlet_id', $outlet->id)
                ->get()
                ->keyBy(fn (Menu $m) => mb_strtolower(trim($m->name)));

            $created = 0;
            $updated = 0;
            $skipped = 0;
            $categoriesCreated = 0;

            foreach ($rows as $row) {
                $name = trim((string) ($row['name'] ?? ''));
                $categoryName = trim((string) ($row['category_name'] ?? ''));
                $price = (int) ($row['price'] ?? 0);

                if ($name === '' || $categoryName === '' || $price <= 0) {
                    $skipped++;
                    continue;
                }

                $catKey = mb_strtolower($categoryName);
                /** @var Category|null $category */
                $category = $existingCategories->get($catKey);

                if (! $category) {
                    $nextSortOrder++;
                    $category = Category::query()->create([
                        'outlet_id' => $outlet->id,
                        'name' => mb_substr($categoryName, 0, 80),
                        'sort_order' => $nextSortOrder,
                    ]);
                    $existingCategories->put($catKey, $category);
                    $categoriesCreated++;
                }

                $isActive = (bool) ($row['is_active'] ?? true);
                $trackStock = (bool) ($row['track_stock'] ?? false);
                $stockQty = $trackStock ? max(0, (int) ($row['stock_qty'] ?? 0)) : null;
                $lowThreshold = $trackStock ? max(0, (int) ($row['low_stock_threshold'] ?? 5)) : null;

                $menuKey = mb_strtolower($name);
                /** @var Menu|null $existingMenu */
                $existingMenu = $existingMenus->get($menuKey);

                if ($existingMenu) {
                    if ($duplicateMode === 'skip') {
                        $skipped++;
                        continue;
                    }

                    $existingMenu->update([
                        'category_id' => $category->id,
                        'name' => mb_substr($name, 0, 120),
                        'price' => $price,
                        'is_active' => $isActive,
                        'track_stock' => $trackStock,
                        'stock_qty' => $stockQty,
                        'low_stock_threshold' => $lowThreshold,
                    ]);
                    $updated++;
                } else {
                    $newMenu = Menu::query()->create([
                        'outlet_id' => $outlet->id,
                        'category_id' => $category->id,
                        'name' => mb_substr($name, 0, 120),
                        'price' => $price,
                        'is_active' => $isActive,
                        'track_stock' => $trackStock,
                        'stock_qty' => $stockQty,
                        'low_stock_threshold' => $lowThreshold,
                    ]);
                    $existingMenus->put($menuKey, $newMenu);
                    $created++;
                }
            }

            return [
                'created' => $created,
                'updated' => $updated,
                'skipped' => $skipped,
                'categories_created' => $categoriesCreated,
            ];
        });
    }

    /**
     * @return array<int, array<string, string>>
     */
    private function parseXlsxToRecords(string $path): array
    {
        $rows = $this->xlsxReader->readFirstSheet($path);

        return $this->mapMatrixToRecords($rows);
    }

    /**
     * @return array<int, array<string, string>>
     */
    private function parseCsvToRecords(string $path): array
    {
        $rawContent = @file_get_contents($path);
        if ($rawContent === false || trim($rawContent) === '') {
            return [];
        }

        // Hapus UTF-8 BOM jika ada
        $rawContent = preg_replace('/^\xEF\xBB\xBF/', '', $rawContent) ?? $rawContent;

        // Deteksi pemisah kolom otomatis (koma atau titik koma) dari baris pertama
        $firstLine = strtok($rawContent, "\r\n") ?: '';
        $delimiter = substr_count($firstLine, ';') > substr_count($firstLine, ',') ? ';' : ',';

        $stream = fopen('php://temp', 'r+');
        fwrite($stream, $rawContent);
        rewind($stream);

        $rows = [];
        while (($line = fgetcsv($stream, 0, $delimiter)) !== false) {
            $cleaned = array_map(static fn ($v) => trim((string) ($v ?? '')), $line);
            if (count(array_filter($cleaned, static fn ($v) => $v !== '')) > 0) {
                $rows[] = $cleaned;
            }
        }
        fclose($stream);

        return $this->mapMatrixToRecords($rows);
    }

    /**
     * @return array<int, array<string, string>>
     */
    private function parseXmlToRecords(string $path): array
    {
        $rawXml = @file_get_contents($path);
        if ($rawXml === false || trim($rawXml) === '') {
            return [];
        }

        $dom = new DOMDocument;
        if (! @$dom->loadXML($rawXml, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING)) {
            throw new RuntimeException('Format file XML tidak valid. Pastikan menggunakan struktur XML yang benar.');
        }

        // Dukung tag <baris> (hasil ekspor/template KasirKopi) maupun <menu> / <item> / <row>
        $candidateTags = ['baris', 'menu', 'item', 'row'];
        $nodes = null;

        foreach ($candidateTags as $tag) {
            $found = $dom->getElementsByTagName($tag);
            if ($found->length > 0) {
                $nodes = $found;
                break;
            }
        }

        if (! $nodes || $nodes->length === 0) {
            return [];
        }

        $records = [];
        $lineNumber = 1;

        /** @var DOMElement $node */
        foreach ($nodes as $node) {
            $record = ['_row_number' => (string) $lineNumber];
            $hasFields = false;

            foreach ($node->childNodes as $child) {
                if (! $child instanceof DOMElement) {
                    continue;
                }
                $canonical = $this->canonicalHeaderKey($child->localName);
                if ($canonical !== null) {
                    $record[$canonical] = trim($child->textContent);
                    $hasFields = true;
                }
            }

            if ($hasFields) {
                $records[] = $record;
                $lineNumber++;
            }
        }

        return $records;
    }

    /**
     * @param  array<int, array<int, string>>  $matrix
     * @return array<int, array<string, string>>
     */
    private function mapMatrixToRecords(array $matrix): array
    {
        if (count($matrix) < 2) {
            return [];
        }

        $headerRow = $matrix[0];
        $columnMap = [];
        foreach ($headerRow as $colIndex => $headerText) {
            $canonical = $this->canonicalHeaderKey($headerText);
            if ($canonical !== null && ! isset($columnMap[$canonical])) {
                $columnMap[$canonical] = $colIndex;
            }
        }

        if (! isset($columnMap['name']) || ! isset($columnMap['price'])) {
            throw new RuntimeException(
                'Header kolom wajib ("Nama Menu" dan "Harga Jual") tidak ditemukan di baris pertama. Unduh template untuk format yang benar.'
            );
        }

        $records = [];
        for ($i = 1; $i < count($matrix); $i++) {
            $row = $matrix[$i];
            $record = ['_row_number' => (string) ($i + 1)];

            foreach ($columnMap as $key => $colIdx) {
                $record[$key] = trim((string) ($row[$colIdx] ?? ''));
            }

            $records[] = $record;
        }

        return $records;
    }

    private function canonicalHeaderKey(string $rawHeader): ?string
    {
        $slug = Str::slug($rawHeader, '_');

        return match (true) {
            in_array($slug, ['kategori', 'category', 'nama_kategori', 'category_name'], true) => 'category_name',
            in_array($slug, ['nama_menu', 'nama', 'menu', 'name', 'produk', 'nama_produk'], true) => 'name',
            in_array($slug, ['harga_jual_rp', 'harga_jual', 'harga', 'price', 'harga_rp'], true) => 'price',
            in_array($slug, ['status_aktif', 'status', 'aktif', 'is_active'], true) => 'is_active',
            in_array($slug, ['pantau_stok', 'track_stock', 'kelola_stok', 'stok_aktif'], true) => 'track_stock',
            in_array($slug, ['sisa_stok', 'stok', 'stock', 'stock_qty', 'jumlah_stok'], true) => 'stock_qty',
            in_array($slug, ['batas_stok_menipis', 'batas_stok', 'stok_menipis', 'low_stock_threshold', 'minimal_stok'], true) => 'low_stock_threshold',
            default => null,
        };
    }

    /**
     * @param  array<int, array<string, string>>  $rawRecords
     * @return array<string, mixed>
     */
    private function validateAndBuildPreview(Outlet $outlet, array $rawRecords, string $fileName, string $fileFormat): array
    {
        $existingCategoryKeys = Category::query()
            ->where('outlet_id', $outlet->id)
            ->pluck('name')
            ->map(fn ($name) => mb_strtolower(trim((string) $name)))
            ->flip();

        $existingMenus = Menu::query()
            ->where('outlet_id', $outlet->id)
            ->get(['id', 'name', 'price'])
            ->keyBy(fn (Menu $m) => mb_strtolower(trim($m->name)));

        $seenNamesInFile = [];
        $newCategoriesMap = [];
        $previewRows = [];

        $validCount = 0;
        $newCount = 0;
        $existingCount = 0;
        $invalidCount = 0;

        foreach ($rawRecords as $idx => $raw) {
            $rowNumber = (int) ($raw['_row_number'] ?? ($idx + 2));
            $categoryName = trim((string) ($raw['category_name'] ?? ''));
            $name = trim((string) ($raw['name'] ?? ''));
            $rawPrice = trim((string) ($raw['price'] ?? ''));
            $price = $this->parseRupiahInteger($rawPrice);

            $isActive = $this->parseBoolean($raw['is_active'] ?? '', true);
            $trackStock = $this->parseBoolean($raw['track_stock'] ?? '', false);
            $stockQty = $trackStock ? max(0, $this->parseNonNegativeInt($raw['stock_qty'] ?? '', 0)) : null;
            $lowThreshold = $trackStock ? max(0, $this->parseNonNegativeInt($raw['low_stock_threshold'] ?? '', 5)) : null;

            $errors = [];

            if ($categoryName === '') {
                $errors[] = 'Kategori wajib diisi';
            } elseif (mb_strlen($categoryName) > 80) {
                $errors[] = 'Nama kategori maksimal 80 karakter';
            }

            if ($name === '') {
                $errors[] = 'Nama menu wajib diisi';
            } elseif (mb_strlen($name) > 120) {
                $errors[] = 'Nama menu maksimal 120 karakter';
            }

            if ($price === null || $price <= 0) {
                $errors[] = 'Harga jual harus berupa angka lebih dari Rp0';
            } elseif ($price > 100000000) {
                $errors[] = 'Harga jual melebihi batas wajar';
            }

            $nameKey = mb_strtolower($name);
            if ($name !== '' && isset($seenNamesInFile[$nameKey])) {
                $errors[] = 'Nama menu duplikat di dalam file (baris '.$seenNamesInFile[$nameKey].')';
            } elseif ($name !== '') {
                $seenNamesInFile[$nameKey] = $rowNumber;
            }

            $isValid = count($errors) === 0;
            $existingMenu = $isValid ? $existingMenus->get($nameKey) : null;

            if (! $isValid) {
                $action = 'invalid';
                $invalidCount++;
            } elseif ($existingMenu) {
                $action = 'update';
                $validCount++;
                $existingCount++;
            } else {
                $action = 'create';
                $validCount++;
                $newCount++;
            }

            $isNewCategory = false;
            if ($isValid) {
                $catKey = mb_strtolower($categoryName);
                if (! $existingCategoryKeys->has($catKey)) {
                    $isNewCategory = true;
                    $newCategoriesMap[$catKey] = $categoryName;
                }
            }

            $previewRows[] = [
                'row_number' => $rowNumber,
                'category_name' => $categoryName !== '' ? $categoryName : '-',
                'is_new_category' => $isNewCategory,
                'name' => $name !== '' ? $name : '-',
                'price' => $price ?? 0,
                'existing_price' => $existingMenu ? (int) $existingMenu->price : null,
                'is_active' => $isActive,
                'track_stock' => $trackStock,
                'stock_qty' => $stockQty,
                'low_stock_threshold' => $lowThreshold,
                'action' => $action,
                'errors' => $errors,
            ];
        }

        return [
            'file_name' => $fileName,
            'file_format' => $fileFormat,
            'summary' => [
                'total_rows' => count($previewRows),
                'valid_count' => $validCount,
                'new_count' => $newCount,
                'existing_count' => $existingCount,
                'invalid_count' => $invalidCount,
                'new_categories' => array_values($newCategoriesMap),
            ],
            'rows' => $previewRows,
        ];
    }

    private function parseRupiahInteger(string $raw): ?int
    {
        if ($raw === '' || $raw === '-') {
            return null;
        }

        // Hapus prefix Rp/IDR dan spasi
        $cleaned = preg_replace('/^(rp\.?|idr)\s*/i', '', trim($raw)) ?? '';

        // Jika format angka desimal 1-2 nol dari Excel (mis. 18000.0 atau 18000.00), bukan pemisah ribuan 3 digit (26.000)
        if (preg_match('/^\d+(\.0{1,2})?$/', $cleaned)) {
            return (int) round((float) $cleaned);
        }

        // Hapus pemisah ribuan titik atau koma (26.000, 1.250.000, atau 26,000)
        $digitsOnly = preg_replace('/[^\d]/', '', $cleaned) ?? '';
        if ($digitsOnly === '') {
            return null;
        }

        return (int) $digitsOnly;
    }

    private function parseNonNegativeInt(string $raw, int $default): int
    {
        $parsed = $this->parseRupiahInteger($raw);

        return $parsed !== null ? max(0, $parsed) : $default;
    }

    private function parseBoolean(string $raw, bool $default): bool
    {
        $val = mb_strtolower(trim($raw));
        if ($val === '' || $val === '-') {
            return $default;
        }

        if (in_array($val, ['ya', 'yes', 'aktif', 'active', '1', 'true', 'y'], true)) {
            return true;
        }

        if (in_array($val, ['tidak', 'no', 'nonaktif', 'inactive', '0', 'false', 'n'], true)) {
            return false;
        }

        return $default;
    }
}
