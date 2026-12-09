import { useMemo, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Calendar,
    CheckCircle2,
    Clock,
    Coffee,
    Download,
    FileCode2,
    FileSpreadsheet,
    FileText,
    ReceiptText,
    ShieldCheck,
} from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { kasirToast } from '../../../utils/swal';

const PERIOD_OPTIONS = [
    { key: 'today', label: 'Hari Ini' },
    { key: 'yesterday', label: 'Kemarin' },
    { key: '7days', label: '7 Hari Terakhir' },
    { key: 'month', label: 'Bulan Ini' },
    { key: 'last_month', label: 'Bulan Lalu' },
    { key: 'custom', label: 'Rentang Tanggal' },
    { key: 'all', label: 'Semua Periode' },
];

const STATUS_OPTIONS = [
    { key: 'all', label: 'Semua Status' },
    { key: 'completed', label: 'Selesai' },
    { key: 'unpaid', label: 'Kasbon Belum Lunas' },
    { key: 'void', label: 'Void / Batal' },
];

const FORMAT_OPTIONS = [
    {
        key: 'xlsx',
        title: 'Microsoft Excel (.xlsx)',
        badge: 'Direkomendasikan',
        description: 'Format rapi dengan judul kolom berwarna, angka siap dijumlahkan, dan mendukung multi-lembar.',
        icon: FileSpreadsheet,
    },
    {
        key: 'csv',
        title: 'Spreadsheet CSV (.csv)',
        badge: 'Ringan',
        description: 'Cocok untuk Google Sheets, Excel, maupun olah data cepat dengan karakter Indonesia rapi.',
        icon: FileText,
    },
    {
        key: 'xml',
        title: 'Data Terstruktur (.xml)',
        badge: 'Arsip Sistem',
        description: 'Format dokumen berstruktur untuk keperluan arsip pembukuan dan pertukaran data.',
        icon: FileCode2,
    },
];

export default function ExportIndex({
    counts = {
        transactions_month: 0,
        transactions_total: 0,
        menus_total: 0,
        shifts_closed: 0,
    },
    defaults = {
        today_date: '',
        month_start: '',
    },
}) {
    const { auth } = usePage().props;
    const outlet = auth?.outlet;

    const [dataset, setDataset] = useState('transactions');
    const [format, setFormat] = useState('xlsx');
    const [period, setPeriod] = useState('month');
    const [dateFrom, setDateFrom] = useState(defaults.month_start || defaults.today_date);
    const [dateTo, setDateTo] = useState(defaults.today_date);
    const [reportDate, setReportDate] = useState(defaults.today_date);
    const [status, setStatus] = useState('all');

    const datasets = useMemo(
        () => [
            {
                key: 'transactions',
                title: 'Transaksi Penjualan',
                description: 'Daftar lengkap struk, item terjual, diskon, metode pembayaran, kasir, dan status.',
                meta: `${counts.transactions_month} transaksi bulan ini · ${counts.transactions_total} total`,
                icon: ReceiptText,
                needsPeriod: true,
            },
            {
                key: 'daily_report',
                title: 'Laporan Harian',
                description: 'Rekap omzet bersih, metode bayar, kasbon, void, dan daftar menu terlaris pada 1 tanggal.',
                meta: '2 lembar di Excel (Ringkasan & Menu Terlaris)',
                icon: BarChart3,
                needsSingleDate: true,
            },
            {
                key: 'menus',
                title: 'Katalog Menu & Stok',
                description: 'Seluruh daftar kategori, nama menu, harga jual, status aktif, dan sisa stok saat ini.',
                meta: `${counts.menus_total} menu terdaftar di outlet`,
                icon: Coffee,
                needsNoDate: true,
            },
            {
                key: 'shifts',
                title: 'Riwayat Shift Kasir',
                description: 'Rekap buka/tutup shift, modal awal, kas seharusnya, uang fisik di laci, dan selisih kas.',
                meta: `${counts.shifts_closed} shift selesai tercatat`,
                icon: Clock,
                needsPeriod: true,
            },
        ],
        [counts],
    );

    const activeDataset = datasets.find((item) => item.key === dataset) || datasets[0];
    const activeFormat = FORMAT_OPTIONS.find((item) => item.key === format) || FORMAT_OPTIONS[0];

    const downloadUrl = useMemo(() => {
        const params = new URLSearchParams({
            dataset,
            format,
        });

        if (activeDataset.needsPeriod) {
            params.set('period', period);
            if (period === 'custom') {
                if (dateFrom) params.set('date_from', dateFrom);
                if (dateTo) params.set('date_to', dateTo);
            }
            if (dataset === 'transactions') {
                params.set('status', status);
            }
        } else if (activeDataset.needsSingleDate && reportDate) {
            params.set('report_date', reportDate);
        }

        return `/ekspor/unduh?${params.toString()}`;
    }, [dataset, format, period, dateFrom, dateTo, reportDate, status, activeDataset]);

    const periodSummaryText = useMemo(() => {
        if (activeDataset.needsNoDate) {
            return 'Seluruh katalog aktif outlet saat ini';
        }
        if (activeDataset.needsSingleDate) {
            return `Tanggal ${reportDate || defaults.today_date}`;
        }
        if (period === 'custom') {
            return `${dateFrom} s.d. ${dateTo}`;
        }
        return PERIOD_OPTIONS.find((p) => p.key === period)?.label || 'Bulan Ini';
    }, [activeDataset, period, dateFrom, dateTo, reportDate, defaults.today_date]);

    const handleTriggerDownload = () => {
        kasirToast.fire({
            icon: 'success',
            iconColor: '#15803D',
            title: `Mengunduh ${activeDataset.title} (${format.toUpperCase()})...`,
        });
        window.location.href = downloadUrl;
    };

    return (
        <AppLayout
            title="Ekspor Data"
            breadcrumbLabel="Ekspor Data"
            subtitle="Unduh data penjualan, laporan harian, katalog menu, dan riwayat shift ke Excel (.xlsx), CSV, atau XML"
            headerActions={
                <Link
                    href="/laporan"
                    className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-3.5 text-[12.5px] font-bold text-[#4A3222] shadow-2xs transition hover:border-[#C7A27E] hover:bg-[#FAF1E6]"
                >
                    <BarChart3 className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                    <span>Laporan Harian</span>
                </Link>
            }
        >
            <Head title="Ekspor Data" />

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                {/* KOLOM KIRI (8/12): PILIH JENIS DATA, PERIODE, DAN FORMAT */}
                <div className="space-y-5 xl:col-span-8">
                    {/* Langkah 1: Pilih Data */}
                    <section className="rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs">
                        <div className="mb-4 flex items-center justify-between gap-2">
                            <div>
                                <span className="text-[11px] font-extrabold tracking-wider text-[#8B5A2B] uppercase">
                                    Langkah 1
                                </span>
                                <h2 className="mt-0.5 text-[15.5px] font-extrabold text-[#1A110B]">
                                    Pilih Jenis Data yang Ingin Diekspor
                                </h2>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {datasets.map((item) => {
                                const Icon = item.icon;
                                const selected = dataset === item.key;

                                return (
                                    <button
                                        key={item.key}
                                        type="button"
                                        onClick={() => setDataset(item.key)}
                                        className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                                            selected
                                                ? 'border-[#8B5A2B] bg-[#FAF1E6] ring-1 ring-[#8B5A2B]'
                                                : 'border-[#E8DDD0] bg-[#FCF9F5] hover:border-[#C7A27E] hover:bg-white'
                                        }`}
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-2">
                                                <span
                                                    className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                                                        selected
                                                            ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white'
                                                            : 'border-[#EEDCC7] bg-white text-[#8B5A2B]'
                                                    }`}
                                                >
                                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                                </span>
                                                {selected && (
                                                    <CheckCircle2
                                                        className="h-4 w-4 shrink-0 text-[#8B5A2B]"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                            </div>
                                            <div className="mt-3 text-[14px] font-extrabold text-[#1A110B]">
                                                {item.title}
                                            </div>
                                            <p className="mt-1 text-[12px] leading-relaxed text-[#6E5644]">
                                                {item.description}
                                            </p>
                                        </div>

                                        <div className="mt-3 border-t border-[#E8DDD0] pt-2.5 text-[11.5px] font-bold text-[#7C4E23] tabular-nums">
                                            {item.meta}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    {/* Langkah 2: Atur Rentang Waktu & Filter */}
                    <section className="rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs">
                        <div className="mb-4">
                            <span className="text-[11px] font-extrabold tracking-wider text-[#8B5A2B] uppercase">
                                Langkah 2
                            </span>
                            <h2 className="mt-0.5 text-[15.5px] font-extrabold text-[#1A110B]">
                                Atur Periode &amp; Saringan Data
                            </h2>
                        </div>

                        {activeDataset.needsNoDate && (
                            <div className="flex items-center gap-3 rounded-xl border border-[#EEDCC7] bg-[#FAF6F0] px-4 py-3 text-[13px] font-medium text-[#5C4433]">
                                <Coffee className="h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                                <span>
                                    Ekspor katalog menu akan langsung mengunduh seluruh daftar kategori, menu, harga,
                                    dan sisa stok terbaru di outlet Anda.
                                </span>
                            </div>
                        )}

                        {activeDataset.needsSingleDate && (
                            <div className="max-w-[320px]">
                                <label
                                    htmlFor="export_report_date"
                                    className="block text-[12.5px] font-bold text-[#3C2B20]"
                                >
                                    Tanggal Laporan Harian
                                </label>
                                <div className="relative mt-1.5">
                                    <Calendar
                                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8B5A2B]"
                                        aria-hidden="true"
                                    />
                                    <input
                                        id="export_report_date"
                                        type="date"
                                        max={defaults.today_date}
                                        value={reportDate}
                                        onChange={(e) => setReportDate(e.target.value)}
                                        className="h-[44px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-3.5 pl-10 text-[13.5px] font-bold text-[#1A110B] tabular-nums focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                    />
                                </div>
                            </div>
                        )}

                        {activeDataset.needsPeriod && (
                            <div className="space-y-4">
                                <div>
                                    <div className="mb-2 text-[12.5px] font-bold text-[#3C2B20]">Periode Waktu</div>
                                    <div className="flex flex-wrap gap-2">
                                        {PERIOD_OPTIONS.map((opt) => {
                                            const active = period === opt.key;
                                            return (
                                                <button
                                                    key={opt.key}
                                                    type="button"
                                                    onClick={() => setPeriod(opt.key)}
                                                    className={`compact-control rounded-xl border px-3.5 py-2 text-[12.5px] font-bold transition ${
                                                        active
                                                            ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white shadow-2xs'
                                                            : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#4A3222] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                                                    }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {period === 'custom' && (
                                    <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-3.5 sm:grid-cols-2">
                                        <div>
                                            <label
                                                htmlFor="export_date_from"
                                                className="block text-[12px] font-bold text-[#5C4433]"
                                            >
                                                Dari Tanggal
                                            </label>
                                            <input
                                                id="export_date_from"
                                                type="date"
                                                max={defaults.today_date}
                                                value={dateFrom}
                                                onChange={(e) => setDateFrom(e.target.value)}
                                                className="mt-1 h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-white px-3 text-[13px] font-bold text-[#1A110B] tabular-nums focus:border-[#8B5A2B] focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="export_date_to"
                                                className="block text-[12px] font-bold text-[#5C4433]"
                                            >
                                                Sampai Tanggal
                                            </label>
                                            <input
                                                id="export_date_to"
                                                type="date"
                                                max={defaults.today_date}
                                                value={dateTo}
                                                onChange={(e) => setDateTo(e.target.value)}
                                                className="mt-1 h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-white px-3 text-[13px] font-bold text-[#1A110B] tabular-nums focus:border-[#8B5A2B] focus:outline-none"
                                            />
                                        </div>
                                    </div>
                                )}

                                {dataset === 'transactions' && (
                                    <div>
                                        <div className="mb-2 text-[12.5px] font-bold text-[#3C2B20]">
                                            Status Transaksi
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            {STATUS_OPTIONS.map((opt) => {
                                                const active = status === opt.key;
                                                return (
                                                    <button
                                                        key={opt.key}
                                                        type="button"
                                                        onClick={() => setStatus(opt.key)}
                                                        className={`compact-control rounded-xl border px-3 py-1.5 text-[12px] font-bold transition ${
                                                            active
                                                                ? 'border-[#8B5A2B] bg-[#FAF1E6] text-[#8B5A2B]'
                                                                : 'border-[#E5D9CA] bg-white text-[#5C4433] hover:bg-[#FAF6F0]'
                                                        }`}
                                                    >
                                                        {opt.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </section>

                    {/* Langkah 3: Pilih Format File */}
                    <section className="rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs">
                        <div className="mb-4">
                            <span className="text-[11px] font-extrabold tracking-wider text-[#8B5A2B] uppercase">
                                Langkah 3
                            </span>
                            <h2 className="mt-0.5 text-[15.5px] font-extrabold text-[#1A110B]">
                                Pilih Format File Unduhan
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                            {FORMAT_OPTIONS.map((opt) => {
                                const Icon = opt.icon;
                                const selected = format === opt.key;

                                return (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        onClick={() => setFormat(opt.key)}
                                        className={`flex flex-col rounded-xl border p-4 text-left transition ${
                                            selected
                                                ? 'border-[#8B5A2B] bg-[#FAF1E6] ring-1 ring-[#8B5A2B]'
                                                : 'border-[#E8DDD0] bg-[#FCF9F5] hover:border-[#C7A27E] hover:bg-white'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span
                                                className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                                                    selected
                                                        ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white'
                                                        : 'border-[#EEDCC7] bg-white text-[#8B5A2B]'
                                                }`}
                                            >
                                                <Icon className="h-4 w-4" aria-hidden="true" />
                                            </span>
                                            <span
                                                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                                    selected
                                                        ? 'bg-[#8B5A2B] text-white'
                                                        : 'border border-[#E5D7C6] bg-white text-[#7C4E23]'
                                                }`}
                                            >
                                                {opt.badge}
                                            </span>
                                        </div>

                                        <div className="mt-3 text-[13.5px] font-extrabold text-[#1A110B]">
                                            {opt.title}
                                        </div>
                                        <p className="mt-1 text-[11.5px] leading-relaxed text-[#6E5644]">
                                            {opt.description}
                                        </p>
                                    </button>
                                );
                            })}
                        </div>
                    </section>
                </div>

                {/* KOLOM KANAN (4/12): RINGKASAN & TOMBOL UNDUH */}
                <div className="xl:col-span-4">
                    <div className="sticky top-[84px] rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs">
                        <div className="flex items-center gap-2.5 border-b border-[#EFE6DC] pb-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                <Download className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <div>
                                <h3 className="text-[15px] font-extrabold text-[#1A110B]">Ringkasan Ekspor</h3>
                                <p className="text-[12px] font-medium text-[#7A6250]">
                                    Siap diunduh ke perangkat Anda
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 space-y-3 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-4 text-[12.5px]">
                            <div className="flex items-start justify-between gap-3">
                                <span className="font-medium text-[#7A6250]">Outlet</span>
                                <span className="text-right font-extrabold text-[#1A110B]">
                                    {outlet?.name || '-'}
                                </span>
                            </div>
                            <div className="flex items-start justify-between gap-3">
                                <span className="font-medium text-[#7A6250]">Jenis Data</span>
                                <span className="text-right font-bold text-[#1A110B]">{activeDataset.title}</span>
                            </div>
                            <div className="flex items-start justify-between gap-3">
                                <span className="font-medium text-[#7A6250]">Periode</span>
                                <span className="text-right font-bold text-[#1A110B] tabular-nums">
                                    {periodSummaryText}
                                </span>
                            </div>
                            {dataset === 'transactions' && (
                                <div className="flex items-start justify-between gap-3">
                                    <span className="font-medium text-[#7A6250]">Status</span>
                                    <span className="text-right font-bold text-[#1A110B]">
                                        {STATUS_OPTIONS.find((s) => s.key === status)?.label}
                                    </span>
                                </div>
                            )}
                            <div className="flex items-start justify-between gap-3">
                                <span className="font-medium text-[#7A6250]">Format File</span>
                                <span className="rounded-md bg-[#FAF1E6] px-2 py-0.5 text-[11.5px] font-extrabold text-[#8B5A2B]">
                                    {activeFormat.title}
                                </span>
                            </div>
                            <div className="flex items-start justify-between gap-3">
                                <span className="font-medium text-[#7A6250]">Zona Waktu</span>
                                <span className="font-bold text-[#1A110B]">{outlet?.timezone_short || 'WIB'}</span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleTriggerDownload}
                            className="touch-target mt-5 inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#8B5A2B] px-5 text-[13.5px] font-extrabold text-white shadow-sm transition hover:bg-[#734821]"
                        >
                            <Download className="h-4 w-4" aria-hidden="true" />
                            <span>Unduh File {format.toUpperCase()} Sekarang</span>
                        </button>

                        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#EEDCC7] bg-[#FAF6F0] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[#6E5644]">
                            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                            <span>
                                File hanya memuat data milik outlet <strong>{outlet?.name}</strong> dengan seluruh
                                waktu disesuaikan ke zona waktu <strong>{outlet?.timezone_short || 'WIB'}</strong>.
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
