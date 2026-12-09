<?php

namespace App\Services;

use App\Models\CashierShift;
use App\Models\Menu;
use App\Models\Outlet;
use App\Models\Transaction;
use App\Support\OutletTime;
use App\Support\SimpleXlsxWriter;
use Carbon\Carbon;
use DOMDocument;
use Illuminate\Support\Str;

class ExportService
{
    public const DATASET_TRANSACTIONS = 'transactions';

    public const DATASET_DAILY_REPORT = 'daily_report';

    public const DATASET_MENUS = 'menus';

    public const DATASET_SHIFTS = 'shifts';

    public const FORMAT_XLSX = 'xlsx';

    public const FORMAT_CSV = 'csv';

    public const FORMAT_XML = 'xml';

    public function __construct(
        private readonly ReportService $reportService,
        private readonly SimpleXlsxWriter $xlsxWriter,
    ) {}

    /**
     * Menghitung ringkasan jumlah data yang tersedia di outlet untuk pratinjau Pusat Ekspor.
     *
     * @return array<string, int>
     */
    public function getOutletDatasetCounts(Outlet $outlet): array
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        [$monthStartUtc, $monthEndUtc] = OutletTime::currentMonthRangeUtc($tz);

        return [
            'transactions_month' => Transaction::query()
                ->where('outlet_id', $outlet->id)
                ->whereBetween('transacted_at', [$monthStartUtc, $monthEndUtc])
                ->count(),
            'transactions_total' => Transaction::query()
                ->where('outlet_id', $outlet->id)
                ->count(),
            'menus_total' => Menu::query()
                ->where('outlet_id', $outlet->id)
                ->count(),
            'shifts_closed' => CashierShift::query()
                ->where('outlet_id', $outlet->id)
                ->where('status', CashierShift::STATUS_CLOSED)
                ->count(),
        ];
    }

    /**
     * Menghasilkan payload file siap unduh (content, filename, content_type) secara terisolasi per outlet.
     *
     * @param  array{
     *     dataset: string,
     *     format: string,
     *     period?: string|null,
     *     date_from?: string|null,
     *     date_to?: string|null,
     *     report_date?: string|null,
     *     status?: string|null
     * }  $options
     * @return array{content: string, filename: string, content_type: string}
     */
    public function generate(Outlet $outlet, array $options): array
    {
        $dataset = $options['dataset'];
        $format = strtolower($options['format']);
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $tzShort = $outlet->timezoneShort();

        $payload = match ($dataset) {
            self::DATASET_DAILY_REPORT => $this->buildDailyReportPayload($outlet, $options, $tz, $tzShort),
            self::DATASET_MENUS => $this->buildMenusPayload($outlet),
            self::DATASET_SHIFTS => $this->buildShiftsPayload($outlet, $options, $tz, $tzShort),
            default => $this->buildTransactionsPayload($outlet, $options, $tz, $tzShort),
        };

        $slug = Str::slug($outlet->name) ?: 'outlet';
        $filename = sprintf('kasirkopi-%s-%s-%s.%s', $payload['file_key'], $slug, $payload['date_tag'], $format);

        return match ($format) {
            self::FORMAT_CSV => [
                'content' => $this->renderCsv($payload['sheets'][0]['headers'], $payload['sheets'][0]['rows']),
                'filename' => $filename,
                'content_type' => 'text/csv; charset=UTF-8',
            ],
            self::FORMAT_XML => [
                'content' => $this->renderXml($outlet, $payload),
                'filename' => $filename,
                'content_type' => 'application/xml; charset=UTF-8',
            ],
            default => [
                'content' => $this->xlsxWriter->build($payload['sheets']),
                'filename' => $filename,
                'content_type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ],
        };
    }

    /**
     * @param  array<string, mixed>  $options
     * @return array{start_utc: Carbon, end_utc: Carbon, date_tag: string, period_label: string}
     */
    private function resolveDateRange(string $tz, array $options): array
    {
        $nowLocal = Carbon::now($tz);
        $period = (string) ($options['period'] ?? 'month');

        if ($period === 'today') {
            $date = $nowLocal->format('Y-m-d');
            [$startUtc, $endUtc] = OutletTime::dayRangeUtc($date, $tz);

            return [
                'start_utc' => $startUtc,
                'end_utc' => $endUtc,
                'date_tag' => $date,
                'period_label' => 'Hari Ini ('.$nowLocal->copy()->locale('id')->translatedFormat('d M Y').')',
            ];
        }

        if ($period === 'yesterday') {
            $yesterday = $nowLocal->copy()->subDay();
            $date = $yesterday->format('Y-m-d');
            [$startUtc, $endUtc] = OutletTime::dayRangeUtc($date, $tz);

            return [
                'start_utc' => $startUtc,
                'end_utc' => $endUtc,
                'date_tag' => $date,
                'period_label' => 'Kemarin ('.$yesterday->locale('id')->translatedFormat('d M Y').')',
            ];
        }

        if ($period === '7days') {
            $startLocal = $nowLocal->copy()->subDays(6)->startOfDay();
            $endLocal = $nowLocal->copy()->endOfDay();

            return [
                'start_utc' => $startLocal->copy()->utc(),
                'end_utc' => $endLocal->copy()->utc(),
                'date_tag' => $startLocal->format('Ymd').'-'.$endLocal->format('Ymd'),
                'period_label' => '7 Hari Terakhir ('.$startLocal->format('d/m/Y').' - '.$endLocal->format('d/m/Y').')',
            ];
        }

        if ($period === 'last_month') {
            $prevMonth = $nowLocal->copy()->subMonthNoOverflow();
            $startLocal = $prevMonth->copy()->startOfMonth()->startOfDay();
            $endLocal = $prevMonth->copy()->endOfMonth()->endOfDay();

            return [
                'start_utc' => $startLocal->copy()->utc(),
                'end_utc' => $endLocal->copy()->utc(),
                'date_tag' => $prevMonth->format('Y-m'),
                'period_label' => 'Bulan Lalu ('.$prevMonth->locale('id')->translatedFormat('F Y').')',
            ];
        }

        if ($period === 'custom' && ! empty($options['date_from']) && ! empty($options['date_to'])) {
            $from = Carbon::createFromFormat('Y-m-d', (string) $options['date_from'], $tz)->startOfDay();
            $to = Carbon::createFromFormat('Y-m-d', (string) $options['date_to'], $tz)->endOfDay();
            if ($from->greaterThan($to)) {
                [$from, $to] = [$to->copy()->startOfDay(), $from->copy()->endOfDay()];
            }

            return [
                'start_utc' => $from->copy()->utc(),
                'end_utc' => $to->copy()->utc(),
                'date_tag' => $from->format('Ymd').'-'.$to->format('Ymd'),
                'period_label' => $from->format('d/m/Y').' - '.$to->format('d/m/Y'),
            ];
        }

        if ($period === 'all') {
            return [
                'start_utc' => Carbon::create(2020, 1, 1, 0, 0, 0, 'UTC'),
                'end_utc' => $nowLocal->copy()->endOfDay()->utc(),
                'date_tag' => 'semua-'.$nowLocal->format('Ymd'),
                'period_label' => 'Semua Periode',
            ];
        }

        // Default: bulan ini
        $startLocal = $nowLocal->copy()->startOfMonth()->startOfDay();
        $endLocal = $nowLocal->copy()->endOfDay();

        return [
            'start_utc' => $startLocal->copy()->utc(),
            'end_utc' => $endLocal->copy()->utc(),
            'date_tag' => $nowLocal->format('Y-m'),
            'period_label' => 'Bulan Ini ('.$nowLocal->copy()->locale('id')->translatedFormat('F Y').')',
        ];
    }

    /**
     * @param  array<string, mixed>  $options
     * @return array<string, mixed>
     */
    private function buildTransactionsPayload(Outlet $outlet, array $options, string $tz, string $tzShort): array
    {
        $range = $this->resolveDateRange($tz, $options);
        $statusFilter = (string) ($options['status'] ?? 'all');

        $query = Transaction::query()
            ->with(['cashier:id,name', 'items'])
            ->where('outlet_id', $outlet->id)
            ->whereBetween('transacted_at', [$range['start_utc'], $range['end_utc']])
            ->orderByDesc('transacted_at');

        if (in_array($statusFilter, [Transaction::STATUS_COMPLETED, Transaction::STATUS_UNPAID, Transaction::STATUS_VOID], true)) {
            $query->where('status', $statusFilter);
        }

        $transactions = $query->get();

        $headers = [
            'No. Invoice',
            'Waktu Transaksi',
            'Kasir',
            'Tipe Pesanan',
            'Rincian Menu',
            'Subtotal (Rp)',
            'Diskon (Rp)',
            'Total Tagihan (Rp)',
            'Metode Bayar',
            'Pelanggan',
            'Status',
        ];

        $rows = [];
        foreach ($transactions as $tx) {
            $localTime = Carbon::parse($tx->transacted_at, 'UTC')->setTimezone($tz)->format('d/m/Y H:i').' '.$tzShort;
            $itemsSummary = $tx->items
                ->map(fn ($item) => "{$item->qty}x {$item->menu_name_snapshot}")
                ->implode(', ');

            $methodLabel = match ($tx->payment_method) {
                Transaction::PAYMENT_CASH => 'Tunai',
                Transaction::PAYMENT_QRIS => 'QRIS',
                Transaction::PAYMENT_TRANSFER => 'Transfer',
                Transaction::PAYMENT_DEBT => $tx->status === Transaction::STATUS_COMPLETED
                    ? 'Kasbon (Lunas - '.strtoupper((string) ($tx->debt_settled_method ?: 'tunai')).')'
                    : 'Kasbon',
                default => ucfirst((string) $tx->payment_method),
            };

            $statusLabel = match ($tx->status) {
                Transaction::STATUS_COMPLETED => 'Selesai',
                Transaction::STATUS_UNPAID => 'Belum Lunas',
                Transaction::STATUS_VOID => 'Void / Batal',
                default => ucfirst((string) $tx->status),
            };

            $rows[] = [
                $tx->invoice_number,
                $localTime,
                $tx->cashier?->name ?? '-',
                $tx->order_type === Transaction::ORDER_TAKE_AWAY ? 'Take Away' : 'Dine In',
                $itemsSummary,
                (int) $tx->subtotal_amount,
                (int) $tx->discount_amount,
                (int) $tx->total_amount,
                $methodLabel,
                $tx->customer_name ?: '-',
                $statusLabel,
            ];
        }

        return [
            'file_key' => 'transaksi',
            'title' => 'Ekspor Riwayat Transaksi',
            'date_tag' => $range['date_tag'],
            'period_label' => $range['period_label'],
            'record_count' => count($rows),
            'sheets' => [
                [
                    'name' => 'Transaksi',
                    'headers' => $headers,
                    'rows' => $rows,
                ],
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $options
     * @return array<string, mixed>
     */
    private function buildDailyReportPayload(Outlet $outlet, array $options, string $tz, string $tzShort): array
    {
        $reportDate = ! empty($options['report_date'])
            ? (string) $options['report_date']
            : Carbon::now($tz)->format('Y-m-d');

        $report = $this->reportService->dailyReport($outlet, $reportDate);
        $summary = $report['summary'];
        $methods = $report['payment_methods'];

        $summaryHeaders = ['Keterangan', 'Nilai', 'Catatan'];
        $summaryRows = [
            ['Outlet', $outlet->name, $outlet->address ?: '-'],
            ['Tanggal Laporan', $report['date_label'], "Zona waktu {$tzShort}"],
            ['Omzet Kotor (Sebelum Diskon)', (int) ($summary['gross_revenue'] ?? 0), 'Rupiah'],
            ['Total Diskon', (int) ($summary['total_discount'] ?? 0), 'Rupiah'],
            ['Omzet Bersih', (int) ($summary['total_revenue'] ?? 0), 'Rupiah'],
            ['Transaksi Selesai', (int) ($summary['completed_count'] ?? 0), 'Struk'],
            ['Rata-Rata per Struk', (int) ($summary['average_order'] ?? 0), 'Rupiah'],
            ['Pembayaran Tunai', (int) ($methods['cash']['amount'] ?? 0), ($methods['cash']['count'] ?? 0).' transaksi'],
            ['Pembayaran QRIS', (int) ($methods['qris']['amount'] ?? 0), ($methods['qris']['count'] ?? 0).' transaksi'],
            ['Pembayaran Transfer', (int) ($methods['transfer']['amount'] ?? 0), ($methods['transfer']['count'] ?? 0).' transaksi'],
            ['Pesanan Dine In', (int) ($summary['dine_in_count'] ?? 0), 'Struk'],
            ['Pesanan Take Away', (int) ($summary['take_away_count'] ?? 0), 'Struk'],
            ['Kasbon Belum Lunas', (int) ($summary['unpaid_due_total'] ?? 0), ($summary['unpaid_count'] ?? 0).' tagihan'],
            ['Transaksi Void', (int) ($summary['void_amount'] ?? 0), ($summary['void_count'] ?? 0).' struk batal'],
        ];

        $menuHeaders = ['Peringkat', 'Nama Menu', 'Terjual (Porsi)', 'Pendapatan (Rp)'];
        $menuRows = [];
        foreach (($report['top_menus'] ?? []) as $idx => $item) {
            $menuRows[] = [
                $idx + 1,
                $item['name'],
                (int) $item['total_qty'],
                (int) $item['total_revenue'],
            ];
        }

        return [
            'file_key' => 'laporan-harian',
            'title' => 'Laporan Harian Outlet',
            'date_tag' => $reportDate,
            'period_label' => $report['date_label'],
            'record_count' => count($summaryRows),
            'sheets' => [
                [
                    'name' => 'Ringkasan Harian',
                    'headers' => $summaryHeaders,
                    'rows' => $summaryRows,
                ],
                [
                    'name' => 'Menu Terlaris',
                    'headers' => $menuHeaders,
                    'rows' => $menuRows,
                ],
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function buildMenusPayload(Outlet $outlet): array
    {
        $menus = Menu::query()
            ->with('category:id,name')
            ->where('outlet_id', $outlet->id)
            ->orderBy('name')
            ->get();

        $headers = [
            'Kategori',
            'Nama Menu',
            'Harga Jual (Rp)',
            'Status Aktif',
            'Pantau Stok',
            'Sisa Stok',
            'Batas Stok Menipis',
        ];

        $rows = [];
        foreach ($menus as $menu) {
            $rows[] = [
                $menu->category?->name ?? 'Umum',
                $menu->name,
                (int) $menu->price,
                $menu->is_active ? 'Aktif' : 'Nonaktif',
                $menu->track_stock ? 'Ya' : 'Tidak',
                $menu->track_stock ? (int) ($menu->stock_qty ?? 0) : '-',
                $menu->track_stock ? (int) ($menu->low_stock_threshold ?? 0) : '-',
            ];
        }

        return [
            'file_key' => 'katalog-menu',
            'title' => 'Katalog Menu dan Stok',
            'date_tag' => Carbon::now(OutletTime::normalizeTimezone($outlet->timezone))->format('Y-m-d'),
            'period_label' => 'Data Katalog Aktif',
            'record_count' => count($rows),
            'sheets' => [
                [
                    'name' => 'Katalog Menu',
                    'headers' => $headers,
                    'rows' => $rows,
                ],
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $options
     * @return array<string, mixed>
     */
    private function buildShiftsPayload(Outlet $outlet, array $options, string $tz, string $tzShort): array
    {
        $range = $this->resolveDateRange($tz, $options);

        $shifts = CashierShift::query()
            ->with(['user:id,name', 'closer:id,name'])
            ->where('outlet_id', $outlet->id)
            ->where('status', CashierShift::STATUS_CLOSED)
            ->whereBetween('opened_at', [$range['start_utc'], $range['end_utc']])
            ->orderByDesc('closed_at')
            ->get();

        $headers = [
            'Waktu Buka',
            'Waktu Tutup',
            'Operator',
            'Ditutup Oleh',
            'Modal Awal (Rp)',
            'Tunai (Rp)',
            'QRIS (Rp)',
            'Transfer (Rp)',
            'Total Penjualan (Rp)',
            'Kas Seharusnya (Rp)',
            'Kas Fisik (Rp)',
            'Selisih Kas (Rp)',
            'Catatan Penutupan',
        ];

        $rows = [];
        foreach ($shifts as $shift) {
            $opened = Carbon::parse($shift->opened_at, 'UTC')->setTimezone($tz)->format('d/m/Y H:i').' '.$tzShort;
            $closed = $shift->closed_at
                ? Carbon::parse($shift->closed_at, 'UTC')->setTimezone($tz)->format('d/m/Y H:i').' '.$tzShort
                : '-';

            $rows[] = [
                $opened,
                $closed,
                $shift->user?->name ?? '-',
                $shift->closer?->name ?? '-',
                (int) $shift->opening_cash,
                (int) $shift->cash_sales,
                (int) $shift->qris_sales,
                (int) $shift->transfer_sales,
                (int) $shift->total_sales,
                (int) ($shift->expected_cash ?? 0),
                (int) ($shift->actual_cash ?? 0),
                (int) ($shift->cash_difference ?? 0),
                $shift->closing_notes ?: '-',
            ];
        }

        return [
            'file_key' => 'shift-kasir',
            'title' => 'Riwayat Shift Kasir',
            'date_tag' => $range['date_tag'],
            'period_label' => $range['period_label'],
            'record_count' => count($rows),
            'sheets' => [
                [
                    'name' => 'Riwayat Shift',
                    'headers' => $headers,
                    'rows' => $rows,
                ],
            ],
        ];
    }

    /**
     * @param  array<int, string>  $headers
     * @param  array<int, array<int, string|int|float|null>>  $rows
     */
    private function renderCsv(array $headers, array $rows): string
    {
        $stream = fopen('php://temp', 'r+');
        // UTF-8 BOM agar Microsoft Excel membaca karakter Bahasa Indonesia dengan benar
        fwrite($stream, "\xEF\xBB\xBF");
        fputcsv($stream, $headers);

        foreach ($rows as $row) {
            $safeRow = array_map(static function ($val) {
                if (is_int($val) || is_float($val)) {
                    return $val;
                }
                $text = (string) ($val ?? '');
                if ($text !== '' && in_array($text[0], ['=', '+', '-', '@'], true)) {
                    return "'".$text;
                }

                return $text;
            }, $row);
            fputcsv($stream, $safeRow);
        }

        rewind($stream);
        $csv = stream_get_contents($stream) ?: '';
        fclose($stream);

        return $csv;
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function renderXml(Outlet $outlet, array $payload): string
    {
        $dom = new DOMDocument('1.0', 'UTF-8');
        $dom->formatOutput = true;

        $root = $dom->createElement('kasirkopi_export');
        $root->setAttribute('outlet', $outlet->name);
        $root->setAttribute('judul', $payload['title']);
        $root->setAttribute('periode', $payload['period_label']);
        $root->setAttribute('zona_waktu', $outlet->timezoneShort());
        $dom->appendChild($root);

        foreach ($payload['sheets'] as $sheet) {
            $sheetNode = $dom->createElement('lembar');
            $sheetNode->setAttribute('nama', $sheet['name']);
            $root->appendChild($sheetNode);

            $headers = $sheet['headers'];
            $tagNames = array_map(static function (string $header, int $index): string {
                $slug = Str::slug($header, '_');
                if ($slug === '' || preg_match('/^[0-9]/', $slug)) {
                    return 'kolom_'.($index + 1);
                }

                return $slug;
            }, $headers, array_keys($headers));

            foreach ($sheet['rows'] as $row) {
                $itemNode = $dom->createElement('baris');
                foreach ($row as $colIndex => $val) {
                    $tag = $tagNames[$colIndex] ?? 'kolom_'.($colIndex + 1);
                    $fieldNode = $dom->createElement($tag);
                    $fieldNode->appendChild($dom->createTextNode((string) ($val ?? '')));
                    $itemNode->appendChild($fieldNode);
                }
                $sheetNode->appendChild($itemNode);
            }
        }

        return $dom->saveXML() ?: '';
    }
}
