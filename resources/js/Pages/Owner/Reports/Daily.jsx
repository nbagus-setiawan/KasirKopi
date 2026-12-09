import { useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowDownRight,
    ArrowRight,
    ArrowUpRight,
    Award,
    Ban,
    BarChart3,
    Calendar,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    CreditCard,
    Landmark,
    Lock,
    QrCode,
    ReceiptText,
    ShoppingBag,
    TrendingUp,
    UtensilsCrossed,
    Wallet,
} from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { formatRupiah } from '../../../utils/format';
import { showLockedFeatureAlert } from '../../../utils/swal';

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
    const {
        summary,
        payment_methods: methods,
        top_menus: topMenus = [],
        hourly_sales: hourlySales = [],
        peak_hour: peakHour = null,
    } = report;

    const [hoveredHour, setHoveredHour] = useState(null);

    const navigateDate = (nextDate) => {
        if (!nextDate) {
            return;
        }
        router.get('/laporan', { tanggal: nextDate }, { preserveState: true, replace: true });
    };

    const canGoNext = report.date < todayDate;
    const maxMenuQty = topMenus.length > 0 ? Math.max(...topMenus.map((m) => m.total_qty), 1) : 1;

    // Skala grafik batang per jam
    const maxHourlyRevenue = useMemo(() => {
        const rawMax = Math.max(...hourlySales.map((h) => h.revenue), 0);
        if (rawMax <= 0) {
            return 100000;
        }
        const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
        return Math.ceil(rawMax / (magnitude / 2)) * (magnitude / 2);
    }, [hourlySales]);

    const activeTooltipHour = useMemo(() => {
        if (hoveredHour !== null) {
            return hourlySales.find((h) => h.hour === hoveredHour) || null;
        }
        return peakHour;
    }, [hoveredHour, hourlySales, peakHour]);

    // Data komposisi metode pembayaran untuk SVG Donut
    const paymentSlices = useMemo(() => {
        const items = [
            {
                key: 'cash',
                label: 'Tunai',
                icon: Wallet,
                color: '#8B5A2B',
                bgSoft: 'bg-[#FAF1E6] text-[#7C4E23]',
                amount: methods?.cash?.amount || 0,
                count: methods?.cash?.count || 0,
                pct: methods?.cash?.percentage || 0,
            },
            {
                key: 'qris',
                label: 'QRIS',
                icon: QrCode,
                color: '#2563EB',
                bgSoft: 'bg-[#EFF6FF] text-[#1D4ED8]',
                amount: methods?.qris?.amount || 0,
                count: methods?.qris?.count || 0,
                pct: methods?.qris?.percentage || 0,
            },
            {
                key: 'transfer',
                label: 'Transfer',
                icon: Landmark,
                color: '#D97706',
                bgSoft: 'bg-[#FFF8EB] text-[#B45309]',
                amount: methods?.transfer?.amount || 0,
                count: methods?.transfer?.count || 0,
                pct: methods?.transfer?.percentage || 0,
            },
        ];

        const radius = 48;
        const circumference = 2 * Math.PI * radius;
        let offset = 0;

        return items.map((item) => {
            const dash = (Math.max(0, item.pct) / 100) * circumference;
            const seg = {
                ...item,
                radius,
                circumference,
                dash,
                offset,
            };
            offset += dash;
            return seg;
        });
    }, [methods]);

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
            subtitle={`Rekapitulasi penjualan bersih · ${report.date_label}`}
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

                    <button
                        type="button"
                        onClick={() =>
                            showLockedFeatureAlert({
                                featureName: 'Ekspor Data (CSV, XML, XLSX)',
                                requiredPlan: 'Starter',
                            })
                        }
                        className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-3.5 text-[12.5px] font-bold text-[#6E5644] shadow-2xs transition hover:bg-[#FAF6F0]"
                    >
                        <Lock className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                        <span className="hidden sm:inline">Ekspor Data</span>
                        <span className="sm:hidden">Ekspor</span>
                    </button>
                </div>
            }
        >
            <Head title="Laporan Harian" />

            <div className="space-y-5">
                {/* Bar Navigasi Tanggal Cepat & Presisi */}
                <div className="flex flex-col gap-3 rounded-2xl border border-[#E5D9CA] bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:px-4">
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center rounded-xl border border-[#E5D9CA] bg-[#FCF9F5] p-0.5">
                            <button
                                type="button"
                                onClick={() => navigateDate(report.prev_date)}
                                aria-label="Hari sebelumnya"
                                className="compact-control flex h-[36px] w-[36px] items-center justify-center rounded-lg text-[#5C4433] transition hover:bg-white hover:text-[#1A110B]"
                            >
                                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                            </button>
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
                            <button
                                type="button"
                                disabled={!canGoNext}
                                onClick={() => navigateDate(report.next_date)}
                                aria-label="Hari berikutnya"
                                className="compact-control flex h-[36px] w-[36px] items-center justify-center rounded-lg text-[#5C4433] transition hover:bg-white hover:text-[#1A110B] disabled:cursor-not-allowed disabled:opacity-35"
                            >
                                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <span className="hidden text-[13px] font-bold text-[#4A3425] lg:inline">
                            {report.date_label}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="relative flex items-center">
                            <Calendar
                                className="pointer-events-none absolute left-3 h-4 w-4 text-[#8B5A2B]"
                                aria-hidden="true"
                            />
                            <input
                                id="report_date"
                                type="date"
                                aria-label="Pilih tanggal laporan"
                                value={report.date}
                                max={todayDate}
                                onChange={(e) => navigateDate(e.target.value)}
                                className="h-[40px] rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-3 pl-9 text-[13px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                            />
                        </div>
                    </div>
                </div>

                {/* 4 Kartu KPI Utama Putih Bersih (Seragam & Terukur) */}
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

                {/* Baris Analitik Utama (7 : 5): Grafik Penjualan per Jam + Komposisi Pembayaran */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {/* Kolom Kiri (7 col): Grafik Penjualan per Jam Interaktif */}
                    <section className="flex flex-col rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs lg:col-span-7">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                        <BarChart3 className="h-4 w-4" aria-hidden="true" />
                                    </span>
                                    <div>
                                        <h2 className="text-[15px] font-extrabold text-[#1A110B]">
                                            Grafik Penjualan per Jam
                                        </h2>
                                        <p className="text-[12px] text-[#7A6250]">
                                            Distribusi omzet sepanjang hari pada zona waktu outlet
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {activeTooltipHour && activeTooltipHour.revenue > 0 ? (
                                <div className="rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] px-3 py-1.5 text-right tabular-nums">
                                    <div className="flex items-center justify-end gap-1 text-[10.5px] font-extrabold tracking-wider text-[#8B5A2B] uppercase">
                                        <Clock className="h-3 w-3" aria-hidden="true" />
                                        <span>
                                            {hoveredHour !== null ? `Jam ${activeTooltipHour.label}` : `Puncak ${activeTooltipHour.label}`}
                                        </span>
                                    </div>
                                    <div className="text-[14px] font-extrabold text-[#1A110B]">
                                        {formatRupiah(activeTooltipHour.revenue)}
                                        <span className="ml-1.5 text-[11px] font-semibold text-[#7A6250]">
                                            ({activeTooltipHour.count} trx)
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <span className="rounded-full bg-[#F5EFE8] px-3 py-1 text-[11.5px] font-bold text-[#856D5B]">
                                    Belum ada penjualan
                                </span>
                            )}
                        </div>

                        {/* Area Grafik Batang */}
                        <div className="mt-5 flex flex-1 flex-col justify-end">
                            <div className="flex gap-2.5">
                                {/* Sumbu Y */}
                                <div className="hidden h-[196px] w-[52px] shrink-0 flex-col justify-between pb-6 text-right text-[10.5px] font-semibold text-[#9A8472] tabular-nums sm:flex">
                                    <span>{formatCompactRp(maxHourlyRevenue)}</span>
                                    <span>{formatCompactRp(maxHourlyRevenue / 2)}</span>
                                    <span>Rp0</span>
                                </div>

                                {/* Batang per Jam */}
                                <div className="relative flex-1">
                                    {/* Garis Kisi Horisontal */}
                                    <div
                                        className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between"
                                        aria-hidden="true"
                                    >
                                        <div className="border-t border-dashed border-[#EFE6DC]" />
                                        <div className="border-t border-dashed border-[#EFE6DC]" />
                                        <div className="border-t border-[#E5D9CA]" />
                                    </div>

                                    <div className="relative flex h-[196px] items-end gap-1 pt-2 sm:gap-1.5">
                                        {hourlySales.map((slot, idx) => {
                                            const pct =
                                                slot.revenue > 0
                                                    ? Math.max(8, Math.round((slot.revenue / maxHourlyRevenue) * 100))
                                                    : 0;
                                            const isPeak = peakHour && peakHour.hour === slot.hour;
                                            const isHovered = hoveredHour === slot.hour;
                                            const showLabel = idx % 2 === 0 || isPeak || hourlySales.length <= 12;

                                            return (
                                                <button
                                                    key={slot.hour}
                                                    type="button"
                                                    onMouseEnter={() => setHoveredHour(slot.hour)}
                                                    onMouseLeave={() => setHoveredHour(null)}
                                                    onFocus={() => setHoveredHour(slot.hour)}
                                                    onBlur={() => setHoveredHour(null)}
                                                    aria-label={`Jam ${slot.label}: ${formatRupiah(slot.revenue)} (${slot.count} transaksi)`}
                                                    className="compact-control group flex h-full flex-1 flex-col items-center justify-end focus:outline-none"
                                                >
                                                    <div className="flex h-[164px] w-full items-end justify-center px-[1px]">
                                                        <div
                                                            style={{ height: pct > 0 ? `${pct}%` : '4px' }}
                                                            className={`w-full max-w-[26px] rounded-t-lg transition-all duration-300 ${
                                                                slot.revenue === 0
                                                                    ? 'bg-[#EFE6DC]/75 group-hover:bg-[#E2D4C4]'
                                                                    : isHovered
                                                                      ? 'bg-[#6F451E] shadow-sm'
                                                                      : isPeak
                                                                        ? 'bg-gradient-to-t from-[#7D4F25] to-[#B57B46]'
                                                                        : 'bg-[#C59567] group-hover:bg-[#8B5A2B]'
                                                            }`}
                                                        />
                                                    </div>
                                                    <span
                                                        className={`mt-2 h-4 text-[10px] font-bold tabular-nums ${
                                                            isHovered || isPeak
                                                                ? 'text-[#6F451E]'
                                                                : showLabel
                                                                  ? 'text-[#8D735F]'
                                                                  : 'text-transparent sm:text-[#B5A08E]'
                                                        }`}
                                                    >
                                                        {String(slot.hour).padStart(2, '0')}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Kolom Kanan (5 col): Komposisi Metode Pembayaran & Tipe Pesanan */}
                    <section className="flex flex-col justify-between rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs lg:col-span-5">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <div>
                                    <h2 className="text-[15px] font-extrabold text-[#1A110B]">Komposisi Pembayaran</h2>
                                    <p className="text-[12px] text-[#7A6250]">Proporsi transaksi lunas berdasarkan metode</p>
                                </div>
                            </div>

                            {/* Donut Chart + Legenda */}
                            <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
                                <div className="relative flex h-[126px] w-[126px] shrink-0 items-center justify-center">
                                    <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
                                        <circle
                                            cx="60"
                                            cy="60"
                                            r="48"
                                            fill="none"
                                            stroke="#F3EAE0"
                                            strokeWidth="14"
                                        />
                                        {summary.total_revenue > 0 &&
                                            paymentSlices.map(
                                                (seg) =>
                                                    seg.dash > 0 && (
                                                        <circle
                                                            key={seg.key}
                                                            cx="60"
                                                            cy="60"
                                                            r={seg.radius}
                                                            fill="none"
                                                            stroke={seg.color}
                                                            strokeWidth="14"
                                                            strokeDasharray={`${seg.dash} ${seg.circumference - seg.dash}`}
                                                            strokeDashoffset={-seg.offset}
                                                            strokeLinecap="butt"
                                                        />
                                                    ),
                                            )}
                                    </svg>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center tabular-nums">
                                        <span className="text-[18px] font-extrabold text-[#1A110B]">
                                            {summary.completed_count}
                                        </span>
                                        <span className="text-[10px] font-bold tracking-wider text-[#856D5B] uppercase">
                                            Transaksi
                                        </span>
                                    </div>
                                </div>

                                <div className="w-full flex-1 space-y-2.5">
                                    {paymentSlices.map((seg) => {
                                        const Icon = seg.icon;
                                        return (
                                            <div
                                                key={seg.key}
                                                className="flex items-center justify-between gap-2 rounded-xl border border-[#F2E9DF] bg-[#FCF9F5] px-3 py-2"
                                            >
                                                <div className="flex min-w-0 items-center gap-2">
                                                    <span
                                                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                                                        style={{ backgroundColor: seg.color }}
                                                    />
                                                    <Icon className="h-3.5 w-3.5 shrink-0 text-[#6E5644]" aria-hidden="true" />
                                                    <div className="min-w-0">
                                                        <div className="text-[12.5px] font-extrabold text-[#1A110B]">
                                                            {seg.label}
                                                        </div>
                                                        <div className="text-[11px] font-semibold text-[#856D5B] tabular-nums">
                                                            {seg.count} trx · {seg.pct}%
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="shrink-0 text-[13px] font-extrabold tabular-nums text-[#1A110B]">
                                                    {formatRupiah(seg.amount)}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Bar Perbandingan Tipe Pesanan */}
                        <div className="mt-5 border-t border-[#EFE6DC] pt-4">
                            <div className="mb-2 flex items-center justify-between text-[12px] font-bold">
                                <span className="inline-flex items-center gap-1.5 text-[#3D271A]">
                                    <UtensilsCrossed className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                    <span>Dine In ({summary.dine_in_count})</span>
                                </span>
                                <span className="tabular-nums text-[#7A6250]">
                                    Take Away ({summary.take_away_count})
                                </span>
                            </div>
                            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#EFE6DC]">
                                {totalOrderTypes > 0 ? (
                                    <>
                                        <div
                                            className="h-full bg-[#8B5A2B] transition-all"
                                            style={{ width: `${dineInPct}%` }}
                                        />
                                        <div
                                            className="h-full bg-[#D6A678] transition-all"
                                            style={{ width: `${takeAwayPct}%` }}
                                        />
                                    </>
                                ) : null}
                            </div>
                            <div className="mt-1.5 flex justify-between text-[11px] font-semibold text-[#856D5B] tabular-nums">
                                <span>{dineInPct}% makan di tempat</span>
                                <span>{takeAwayPct}% bawa pulang</span>
                            </div>
                        </div>
                    </section>
                </div>

                {/* Baris Bawah Seimbang (7 : 5): 5 Menu Terlaris + Ringkasan Keuangan Tutup Kasir */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
                    {/* Kolom Kiri (7 col): 5 Menu Terlaris Ringkas & Tajam */}
                    <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs lg:col-span-7">
                        <div className="flex items-center justify-between gap-3 border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4">
                            <div className="flex items-center gap-2.5">
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                    <Award className="h-4.5 w-4.5" aria-hidden="true" />
                                </span>
                                <div>
                                    <h2 className="text-[15px] font-extrabold text-[#1A110B]">5 Menu Terlaris</h2>
                                    <p className="text-[12px] text-[#7A6250]">
                                        Diurutkan berdasarkan porsi terjual pada transaksi selesai
                                    </p>
                                </div>
                            </div>
                            <span className="rounded-full bg-[#F4ECE2] px-3 py-1 text-[11.5px] font-extrabold tabular-nums text-[#6F451E]">
                                {summary.total_items_sold} porsi
                            </span>
                        </div>

                        {topMenus.length === 0 ? (
                            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FAF4EB] text-[#B58253]">
                                    <Award className="h-5 w-5" aria-hidden="true" />
                                </div>
                                <p className="mt-3 text-[14.5px] font-extrabold text-[#1A110B]">
                                    Belum ada penjualan pada tanggal ini
                                </p>
                                <p className="mt-1 max-w-[300px] text-[12.5px] text-[#7A6250]">
                                    Daftar menu terlaris akan tampil otomatis begitu transaksi selesai dicatat.
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-[#F3EAE0] px-5 py-2">
                                {topMenus.map((item, idx) => {
                                    const widthPct = Math.max(8, Math.round((item.total_qty / maxMenuQty) * 100));
                                    const revenueShare =
                                        summary.total_revenue > 0
                                            ? Math.round((item.total_revenue / summary.total_revenue) * 100)
                                            : 0;

                                    return (
                                        <div key={item.name} className="py-3.5">
                                            <div className="flex items-center justify-between gap-3">
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <span
                                                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[12px] font-extrabold tabular-nums ${rankBadgeStyle(idx)}`}
                                                    >
                                                        {idx + 1}
                                                    </span>
                                                    <div className="min-w-0">
                                                        <div className="truncate text-[14px] font-extrabold text-[#1A110B]">
                                                            {item.name}
                                                        </div>
                                                        <div className="text-[11.5px] font-semibold text-[#856D5B] tabular-nums">
                                                            {item.total_qty} porsi · {revenueShare}% dari omzet
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="shrink-0 text-right tabular-nums">
                                                    <div className="text-[14.5px] font-extrabold text-[#1A110B]">
                                                        {formatRupiah(item.total_revenue)}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#F3EAE0]">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-300 ${
                                                        idx === 0
                                                            ? 'bg-gradient-to-r from-[#8B5A2B] to-[#B57B46]'
                                                            : 'bg-[#C59567]'
                                                    }`}
                                                    style={{ width: `${widthPct}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* Kolom Kanan (5 col): Ringkasan Keuangan Tutup Kasir */}
                    <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs lg:col-span-5">
                        <div className="border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4">
                            <h2 className="text-[15px] font-extrabold text-[#1A110B]">Ringkasan Keuangan Harian</h2>
                            <p className="text-[12px] text-[#7A6250]">
                                Rincian bersih untuk pengecekan kas dan tutup hari
                            </p>
                        </div>

                        <div className="space-y-3 p-5 text-[13px] tabular-nums">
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
                                    <span className="font-extrabold text-[#1D4ED8]">{formatRupiah(nonCashTotal)}</span>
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

                            <div className="pt-2">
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
