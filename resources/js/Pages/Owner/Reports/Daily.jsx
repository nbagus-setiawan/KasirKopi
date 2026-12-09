import { useEffect, useRef, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowDownRight,
    ArrowRight,
    ArrowUpRight,
    Award,
    Ban,
    BarChart3,
    Calendar,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Clock,
    CreditCard,
    Download,
    FileCode2,
    FileSpreadsheet,
    FileText,
    Lock,
    ReceiptText,
    ShoppingBag,
    TrendingUp,
    UtensilsCrossed,
} from 'lucide-react';
import { HourlySalesBarChart, PaymentDonutChart } from '../../../Components/DashboardCharts';
import AppLayout from '../../../Layouts/AppLayout';
import { formatRupiah } from '../../../utils/format';
import { kasirToast, showLockedFeatureAlert } from '../../../utils/swal';

function formatCompactRp(value) {
    const num = Number(value) || 0;
    if (num >= 1000000) {
        const m = num / 1000000;
        return `Rp${Number.isInteger(m) ? m : m.toFixed(1).replace('.', ',')}jt`;
    }
    if (num >= 1000) {
        return `Rp${Math.round(num / 1000)}rb`;
    }
    return `Rp${num}`;
}

export default function DailyReport({ report, todayDate, yesterdayDate }) {
    const { auth } = usePage().props;
    const currentPlan = String(auth?.outlet?.subscription_plan || 'pemula').toLowerCase();
    const hasStarterAccess = currentPlan === 'starter' || currentPlan === 'bisnis';
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const exportMenuRef = useRef(null);

    useEffect(() => {
        if (!exportMenuOpen) {
            return undefined;
        }
        const handleClickOutside = (event) => {
            if (exportMenuRef.current && !exportMenuRef.current.contains(event.target)) {
                setExportMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [exportMenuOpen]);

    const {
        summary,
        payment_methods: methods,
        top_menus: topMenus = [],
        hourly_sales: hourlySales = [],
        peak_hour: peakHour = null,
    } = report;

    const handleDownloadReport = (format) => {
        setExportMenuOpen(false);
        kasirToast.fire({
            icon: 'success',
            iconColor: '#15803D',
            title: `Mengunduh laporan harian (${format.toUpperCase()})...`,
        });
        const params = new URLSearchParams({
            dataset: 'daily_report',
            format,
            report_date: report.date,
        });
        window.location.href = `/ekspor/unduh?${params.toString()}`;
    };

    const handleExportButtonClick = () => {
        if (hasStarterAccess) {
            setExportMenuOpen((prev) => !prev);
            return;
        }

        showLockedFeatureAlert({
            featureName: 'Ekspor Data (CSV, XML, XLSX)',
            requiredPlan: 'Starter',
            currentPlan,
            onViewPackages: () => router.visit('/paket-langganan'),
        });
    };

    const navigateDate = (nextDate) => {
        if (!nextDate) {
            return;
        }
        router.get('/laporan', { tanggal: nextDate }, { preserveState: true, replace: true });
    };

    const canGoNext = report.date < todayDate;
    const nonCashTotal = (methods?.qris?.amount || 0) + (methods?.transfer?.amount || 0);
    const totalOrderTypes = (summary.dine_in_count || 0) + (summary.take_away_count || 0);
    const dineInPct = totalOrderTypes > 0 ? Math.round(((summary.dine_in_count || 0) / totalOrderTypes) * 100) : 0;
    const takeAwayPct = totalOrderTypes > 0 ? 100 - dineInPct : 0;

    const historyDateUrl = `/riwayat?periode=custom&dari=${encodeURIComponent(report.date)}&sampai=${encodeURIComponent(report.date)}`;

    const rankBadgeStyle = (idx) => {
        if (idx === 0) return 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]';
        if (idx === 1) return 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]';
        if (idx === 2) return 'bg-[#FAF1E6] text-[#8B5A2B] border-[#EEDCC7]';
        return 'bg-[#FCF9F5] text-[#7A6250] border-[#EFE6DC]';
    };

    return (
        <AppLayout
            title="Laporan Harian"
            breadcrumbLabel="Laporan Harian"
            subtitle="Rekapitulasi penjualan bersih, jam ramai, komposisi pembayaran, dan menu terlaris"
            headerActions={
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href={historyDateUrl}
                        className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-3.5 text-[12.5px] font-bold text-[#4A3222] shadow-2xs transition hover:border-[#C7A27E] hover:bg-[#FAF1E6]"
                    >
                        <ReceiptText className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                        <span className="hidden sm:inline">Riwayat Tanggal Ini</span>
                        <span className="sm:hidden">Riwayat</span>
                    </Link>

                    <div className="relative" ref={exportMenuRef}>
                        <button
                            type="button"
                            onClick={handleExportButtonClick}
                            className={`compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-3.5 text-[12.5px] font-bold shadow-2xs transition ${
                                hasStarterAccess
                                    ? 'text-[#4A3222] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                                    : 'text-[#6E5644] hover:bg-[#FAF6F0]'
                            }`}
                        >
                            {hasStarterAccess ? (
                                <Download className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                            ) : (
                                <Lock className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            )}
                            <span className="hidden sm:inline">Ekspor Data</span>
                            <span className="sm:hidden">Ekspor</span>
                            {hasStarterAccess && (
                                <ChevronDown className="h-3.5 w-3.5 text-[#8B7564]" aria-hidden="true" />
                            )}
                        </button>

                        {hasStarterAccess && exportMenuOpen && (
                            <div className="absolute right-0 z-30 mt-2 w-[230px] overflow-hidden rounded-xl border border-[#E5D9CA] bg-white p-1.5 shadow-xl">
                                <button
                                    type="button"
                                    onClick={() => handleDownloadReport('xlsx')}
                                    className="compact-control flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[12.5px] font-bold text-[#1A110B] transition hover:bg-[#FAF1E6]"
                                >
                                    <FileSpreadsheet className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                                    <span>Unduh Excel (.xlsx)</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDownloadReport('csv')}
                                    className="compact-control flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[12.5px] font-bold text-[#1A110B] transition hover:bg-[#FAF1E6]"
                                >
                                    <FileText className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                    <span>Unduh CSV (.csv)</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDownloadReport('xml')}
                                    className="compact-control flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[12.5px] font-bold text-[#1A110B] transition hover:bg-[#FAF1E6]"
                                >
                                    <FileCode2 className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                                    <span>Unduh XML (.xml)</span>
                                </button>
                                <div className="my-1 border-t border-[#EFE6DC]" />
                                <Link
                                    href="/ekspor"
                                    onClick={() => setExportMenuOpen(false)}
                                    className="compact-control flex w-full items-center justify-between rounded-lg px-3 py-2 text-[12px] font-extrabold text-[#8B5A2B] transition hover:bg-[#FAF1E6]"
                                >
                                    <span>Buka Pusat Ekspor</span>
                                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            }
        >
            <Head title="Laporan Harian" />

            <div className="space-y-5">
                {/* Bar Navigasi Tanggal Intuitif: Panah Mengapit Tanggal Aktif + Preset Cepat */}
                <div className="flex flex-col gap-3 rounded-2xl border border-[#E5D9CA] bg-white p-3.5 shadow-2xs md:flex-row md:items-center md:justify-between md:px-4">
                    {/* Navigasi Tanggal Aktif: <- Rabu, 09 Desember 2026 -> */}
                    <div className="inline-flex items-center justify-between gap-1 rounded-xl border border-[#E5D9CA] bg-[#FCF9F5] p-1 md:justify-start">
                        <button
                            type="button"
                            onClick={() => navigateDate(report.prev_date)}
                            aria-label="Hari sebelumnya"
                            className="compact-control flex h-[36px] w-[36px] items-center justify-center rounded-lg text-[#5C4433] transition hover:bg-white hover:text-[#1A110B] hover:shadow-2xs"
                        >
                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        </button>

                        <div className="flex items-center gap-2 px-3 text-[13.5px] font-extrabold text-[#1A110B]">
                            <Calendar className="h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                            <span>{report.date_label}</span>
                        </div>

                        <button
                            type="button"
                            disabled={!canGoNext}
                            onClick={() => navigateDate(report.next_date)}
                            aria-label="Hari berikutnya"
                            className="compact-control flex h-[36px] w-[36px] items-center justify-center rounded-lg text-[#5C4433] transition hover:bg-white hover:text-[#1A110B] hover:shadow-2xs disabled:cursor-not-allowed disabled:opacity-35"
                        >
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                    </div>

                    {/* Tombol Cepat & Pemilih Tanggal Kalender */}
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-xl border border-[#E5D9CA] bg-[#FCF9F5] p-0.5">
                            <button
                                type="button"
                                onClick={() => navigateDate(todayDate)}
                                className={`compact-control h-[36px] rounded-lg px-3.5 text-[12.5px] font-bold transition ${
                                    report.date === todayDate
                                        ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                        : 'text-[#4A3425] hover:bg-white'
                                }`}
                            >
                                Hari Ini
                            </button>
                            <button
                                type="button"
                                onClick={() => navigateDate(yesterdayDate)}
                                className={`compact-control h-[36px] rounded-lg px-3.5 text-[12.5px] font-bold transition ${
                                    report.date === yesterdayDate
                                        ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                        : 'text-[#4A3425] hover:bg-white'
                                }`}
                            >
                                Kemarin
                            </button>
                        </div>

                        <input
                            id="report_date"
                            type="date"
                            aria-label="Pilih tanggal kalender"
                            value={report.date}
                            max={todayDate}
                            onChange={(e) => navigateDate(e.target.value)}
                            className="h-[40px] rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                        />
                    </div>
                </div>

                {/* 4 Kartu KPI Utama Putih Bersih */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Omzet Bersih</span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                <TrendingUp className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2 text-[20px] font-extrabold tracking-tight tabular-nums text-[#1A110B] sm:text-[22px]">
                            {formatRupiah(summary.total_revenue)}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11.5px] tabular-nums">
                            {summary.revenue_delta_pct !== null && summary.revenue_delta_pct !== undefined ? (
                                <span
                                    className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold ${
                                        summary.revenue_delta_pct >= 0
                                            ? 'bg-[#DCFCE7] text-[#15803D]'
                                            : 'bg-[#FEE2E2] text-[#B91C1C]'
                                    }`}
                                >
                                    {summary.revenue_delta_pct >= 0 ? (
                                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                                    ) : (
                                        <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
                                    )}
                                    {summary.revenue_delta_pct >= 0 ? '+' : ''}
                                    {summary.revenue_delta_pct}%
                                </span>
                            ) : null}
                            <span className="font-medium text-[#856D5B]">
                                vs hari lalu ({formatCompactRp(summary.prev_day_revenue || 0)})
                            </span>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Transaksi Selesai</span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D]">
                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2 text-[20px] font-extrabold tracking-tight tabular-nums text-[#1A110B] sm:text-[22px]">
                            {summary.completed_count}
                            <span className="ml-1 text-[13px] font-bold text-[#7A6250]">struk</span>
                        </div>
                        <div className="mt-1 text-[11.5px] font-medium text-[#856D5B] tabular-nums">
                            Rata-rata {formatRupiah(summary.average_order_value)} / struk
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Total Porsi Terjual</span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2 text-[20px] font-extrabold tracking-tight tabular-nums text-[#1A110B] sm:text-[22px]">
                            {summary.total_items_sold}
                            <span className="ml-1 text-[13px] font-bold text-[#7A6250]">porsi</span>
                        </div>
                        <div className="mt-1 text-[11.5px] font-medium text-[#856D5B] tabular-nums">
                            Dine In {summary.dine_in_count} · Take Away {summary.take_away_count}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Batal &amp; Kasbon</span>
                            <span
                                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                                    summary.void_count > 0
                                        ? 'bg-[#FEF2F2] text-[#B91C1C]'
                                        : (summary.unpaid_count || 0) > 0
                                          ? 'bg-[#FFF8EB] text-[#B45309]'
                                          : 'bg-[#F5EFE8] text-[#8D735F]'
                                }`}
                            >
                                <Ban className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div
                            className={`mt-2 text-[20px] font-extrabold tracking-tight tabular-nums sm:text-[22px] ${
                                (summary.unpaid_count || 0) > 0
                                    ? 'text-[#B45309]'
                                    : summary.void_count > 0
                                      ? 'text-[#B91C1C]'
                                      : 'text-[#1A110B]'
                            }`}
                        >
                            {(summary.unpaid_count || 0) > 0
                                ? formatRupiah(summary.unpaid_due_total || 0)
                                : `${summary.void_count} batal`}
                        </div>
                        <div className="mt-1 text-[11.5px] font-medium text-[#856D5B] tabular-nums">
                            {(summary.unpaid_count || 0) > 0
                                ? `${summary.unpaid_count} kasbon · ${summary.void_count} batal`
                                : summary.void_count > 0
                                  ? `Nilai void ${formatRupiah(summary.void_amount)}`
                                  : 'Tidak ada void atau kasbon'}
                        </div>
                    </div>
                </div>

                {/* Baris Analitik Utama (7 : 5): Grafik Per 2 Jam + Donut Pembayaran Interaktif */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
                    {/* Kolom Kiri (7 col): Grafik Penjualan per 2 Jam (Seragam dengan Dashboard) */}
                    <section className="flex flex-col justify-between rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs lg:col-span-7">
                        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                    <BarChart3 className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <div>
                                    <h2 className="text-[15px] font-extrabold text-[#1A110B]">
                                        Pola Jam Ramai Penjualan
                                    </h2>
                                    <p className="text-[12px] text-[#7A6250]">
                                        Arahkan kursor atau ketuk batang untuk melihat detail omzet per rentang jam
                                    </p>
                                </div>
                            </div>

                            {peakHour ? (
                                <div className="rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] px-3 py-1.5 text-right tabular-nums">
                                    <div className="flex items-center justify-end gap-1 text-[10.5px] font-extrabold tracking-wider text-[#8B5A2B] uppercase">
                                        <Clock className="h-3 w-3" aria-hidden="true" />
                                        <span>Puncak {peakHour.label}</span>
                                    </div>
                                    <div className="text-[13.5px] font-extrabold text-[#1A110B]">
                                        {formatRupiah(peakHour.revenue)}
                                        <span className="ml-1.5 text-[11px] font-semibold text-[#7A6250]">
                                            ({peakHour.count} trx)
                                        </span>
                                    </div>
                                </div>
                            ) : null}
                        </div>

                        <HourlySalesBarChart data={hourlySales} />
                    </section>

                    {/* Kolom Kanan (5 col): Donut Komposisi Pembayaran Interaktif + Pill Tipe Pesanan */}
                    <section className="flex flex-col justify-between rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs lg:col-span-5">
                        <div>
                            <div className="mb-4 flex items-center gap-2.5">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <div>
                                    <h2 className="text-[15px] font-extrabold text-[#1A110B]">Komposisi Pembayaran</h2>
                                    <p className="text-[12px] text-[#7A6250]">
                                        Proporsi transaksi lunas berdasarkan metode bayar
                                    </p>
                                </div>
                            </div>

                            <PaymentDonutChart breakdown={methods} totalRevenue={summary.total_revenue} />
                        </div>

                        {/* Ringkasan Tipe Pesanan Ringkas (Tanpa Garis Coklat Tebal) */}
                        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#EFE6DC] pt-4 text-[12px] tabular-nums">
                            <div className="flex items-center justify-between rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] px-3 py-2">
                                <span className="inline-flex items-center gap-1.5 font-bold text-[#4A3425]">
                                    <UtensilsCrossed className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                    <span>Dine In</span>
                                </span>
                                <span className="font-extrabold text-[#1A110B]">
                                    {summary.dine_in_count}{' '}
                                    <span className="text-[11px] font-semibold text-[#856D5B]">({dineInPct}%)</span>
                                </span>
                            </div>

                            <div className="flex items-center justify-between rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] px-3 py-2">
                                <span className="inline-flex items-center gap-1.5 font-bold text-[#4A3425]">
                                    <ShoppingBag className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                    <span>Take Away</span>
                                </span>
                                <span className="font-extrabold text-[#1A110B]">
                                    {summary.take_away_count}{' '}
                                    <span className="text-[11px] font-semibold text-[#856D5B]">({takeAwayPct}%)</span>
                                </span>
                            </div>
                        </div>
                    </section>
                </div>

                {/* Baris Bawah Seimbang (7 : 5): Tabel Ringkas 5 Menu Terlaris + Ringkasan Keuangan Harian */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
                    {/* Kolom Kiri (7 col): Tabel Ringkas 5 Menu Terlaris */}
                    <section className="flex flex-col overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs lg:col-span-7">
                        <div className="flex items-center justify-between gap-3 border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4">
                            <div className="flex items-center gap-2.5">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                    <Award className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <div>
                                    <h2 className="text-[15px] font-extrabold text-[#1A110B]">5 Menu Terlaris</h2>
                                    <p className="text-[12px] text-[#7A6250]">
                                        Peringkat produk dengan porsi terjual tertinggi hari ini
                                    </p>
                                </div>
                            </div>
                            <span className="rounded-full bg-[#F4ECE2] px-3 py-1 text-[11.5px] font-extrabold tabular-nums text-[#6F451E]">
                                {summary.total_items_sold} porsi
                            </span>
                        </div>

                        {topMenus.length === 0 ? (
                            <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
                                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FAF4EB] text-[#B58253]">
                                    <Award className="h-5 w-5" aria-hidden="true" />
                                </div>
                                <p className="mt-3 text-[14.5px] font-extrabold text-[#1A110B]">
                                    Belum ada penjualan pada tanggal ini
                                </p>
                                <p className="mt-1 max-w-[300px] text-[12.5px] text-[#7A6250]">
                                    Peringkat 5 menu terlaris akan tampil otomatis begitu transaksi selesai dicatat.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[440px] border-collapse text-left text-[13px]">
                                    <thead>
                                        <tr className="border-b border-[#EFE6DC] bg-white text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                            <th className="w-[54px] py-3 pl-5">#</th>
                                            <th className="py-3 pr-3">Menu</th>
                                            <th className="py-3 pr-3 text-right">Terjual</th>
                                            <th className="py-3 pr-3 text-right">Kontribusi</th>
                                            <th className="py-3 pr-5 text-right">Omzet</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#F3EAE0] tabular-nums">
                                        {topMenus.map((item, idx) => {
                                            const revenueShare =
                                                summary.total_revenue > 0
                                                    ? Math.round((item.total_revenue / summary.total_revenue) * 100)
                                                    : 0;

                                            return (
                                                <tr key={item.name} className="transition-colors hover:bg-[#FCF9F5]">
                                                    <td className="py-3.5 pl-5">
                                                        <span
                                                            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border text-[12px] font-extrabold ${rankBadgeStyle(idx)}`}
                                                        >
                                                            {idx + 1}
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 pr-3 font-extrabold text-[#1A110B]">
                                                        {item.name}
                                                    </td>
                                                    <td className="py-3.5 pr-3 text-right font-bold text-[#4A3425]">
                                                        {item.total_qty} porsi
                                                    </td>
                                                    <td className="py-3.5 pr-3 text-right">
                                                        <span className="inline-block rounded-full bg-[#FAF1E6] px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#8B5A2B]">
                                                            {revenueShare}%
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 pr-5 text-right font-extrabold text-[#1A110B]">
                                                        {formatRupiah(item.total_revenue)}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    {/* Kolom Kanan (5 col): Ringkasan Keuangan Harian (Tutup Kasir) */}
                    <section className="flex flex-col overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs lg:col-span-5">
                        <div className="border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4">
                            <h2 className="text-[15px] font-extrabold text-[#1A110B]">Ringkasan Keuangan Harian</h2>
                            <p className="text-[12px] text-[#7A6250]">
                                Rincian bersih untuk pengecekan kas dan tutup hari
                            </p>
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-5 text-[13px] tabular-nums">
                            <div className="space-y-3">
                                <div className="flex items-center justify-between text-[#5C4433]">
                                    <span>Penjualan Kotor</span>
                                    <span className="font-bold text-[#1A110B]">
                                        {formatRupiah(summary.gross_revenue ?? summary.total_revenue)}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between text-[#5C4433]">
                                    <span>Total Diskon Diberikan</span>
                                    <span
                                        className={`font-bold ${
                                            summary.total_discount > 0 ? 'text-[#15803D]' : 'text-[#856D5B]'
                                        }`}
                                    >
                                        {summary.total_discount > 0 ? `-${formatRupiah(summary.total_discount)}` : 'Rp0'}
                                    </span>
                                </div>

                                <div className="flex items-baseline justify-between border-y border-dashed border-[#DFD0BE] py-3">
                                    <span className="text-[14px] font-extrabold text-[#1A110B]">Omzet Bersih</span>
                                    <span className="text-[20px] font-extrabold text-[#8B5A2B]">
                                        {formatRupiah(summary.total_revenue)}
                                    </span>
                                </div>

                                <div className="space-y-2 pt-0.5">
                                    <div className="flex items-center justify-between text-[#5C4433]">
                                        <span>Kas Masuk Tunai (Laci Kasir)</span>
                                        <span className="font-extrabold text-[#1A110B]">
                                            {formatRupiah(methods?.cash?.amount || 0)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[#5C4433]">
                                        <span>Dana Non-Tunai (QRIS &amp; Transfer)</span>
                                        <span className="font-extrabold text-[#1D4ED8]">
                                            {formatRupiah(nonCashTotal)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[#5C4433]">
                                        <span>Piutang Kasbon Belum Lunas</span>
                                        <span
                                            className={`font-extrabold ${
                                                (summary.unpaid_due_total || 0) > 0 ? 'text-[#B45309]' : 'text-[#856D5B]'
                                            }`}
                                        >
                                            {formatRupiah(summary.unpaid_due_total || 0)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[#5C4433]">
                                        <span>Transaksi Dibatalkan (Void)</span>
                                        <span
                                            className={`font-extrabold ${
                                                summary.void_count > 0 ? 'text-[#B91C1C]' : 'text-[#856D5B]'
                                            }`}
                                        >
                                            {summary.void_count} trx ({formatRupiah(summary.void_amount)})
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-4 pt-3">
                                <Link
                                    href={historyDateUrl}
                                    className="flex h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] text-[13px] font-extrabold text-[#6F451E] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6]"
                                >
                                    <span>Audit Transaksi Tanggal Ini</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
