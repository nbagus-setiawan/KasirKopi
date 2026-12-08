import { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowDownRight,
    ArrowRight,
    ArrowUpRight,
    BarChart3,
    CheckCircle2,
    Clock,
    Coffee,
    CreditCard,
    ExternalLink,
    Flame,
    MonitorSmartphone,
    Plus,
    ReceiptText,
    Settings,
    ShoppingBag,
    Sparkles,
    TrendingUp,
    Users,
} from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import { HourlySalesBarChart, PaymentDonutChart, SalesAreaChart } from '../../Components/DashboardCharts';
import { formatOrderType, formatPaymentMethod, formatRupiah } from '../../utils/format';

const PLAN_LABELS = {
    pemula: 'Pemula',
    starter: 'Starter',
    bisnis: 'Bisnis',
};

function DeltaBadge({ pct }) {
    if (pct === null || pct === undefined) {
        return (
            <span className="inline-flex items-center rounded-full bg-[#F3ECE4] px-2.5 py-0.5 text-[11px] font-bold text-[#7A6453]">
                Hari pertama
            </span>
        );
    }

    if (pct > 0) {
        return (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-[#15803D]">
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                +{pct}%
            </span>
        );
    }

    if (pct < 0) {
        return (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-[#B91C1C]">
                <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                {pct}%
            </span>
        );
    }

    return (
        <span className="inline-flex items-center rounded-full bg-[#F3ECE4] px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#7A6453]">
            0% vs kemarin
        </span>
    );
}

function PaymentBadge({ method }) {
    const styles = {
        cash: 'bg-[#F5ECE2] text-[#7C4D25]',
        qris: 'bg-[#EFF6FF] text-[#1D4ED8]',
        transfer: 'bg-[#FEF3C7] text-[#B45309]',
    };

    return (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                styles[method] || 'bg-[#F3ECE4] text-[#5E4A3A]'
            }`}
        >
            {formatPaymentMethod(method)}
        </span>
    );
}

export default function Dashboard({
    greeting = 'Selamat Datang',
    todayLabel,
    summary,
    salesTrend7Days = [],
    hourlySalesToday = [],
    paymentBreakdown,
    topMenus = [],
    recentTransactions = [],
    lowStockMenus = [],
}) {
    const { auth } = usePage().props;
    const user = auth?.user;
    const outlet = auth?.outlet;
    const [chartTab, setChartTab] = useState('7days');

    const totalRevenue = summary?.total_revenue || 0;
    const planKey = String(outlet?.subscription_plan || 'pemula').toLowerCase();
    const planLabel = PLAN_LABELS[planKey] || 'Pemula';
    const firstName = (user?.name || 'Owner').split(' ')[0];

    const maxTopQty = Math.max(...topMenus.map((m) => m.total_qty || 0), 1);

    const readinessItems = [
        {
            key: 'menu',
            label: 'Daftar Menu Aktif',
            meta: `${summary.active_menus_count} menu`,
            done: summary.active_menus_count > 0,
            href: '/menu',
            action: 'Tambah Menu',
        },
        {
            key: 'qris',
            label: 'QRIS Statis Outlet',
            meta: summary.has_qris ? 'Siap dipakai' : 'Belum diunggah',
            done: summary.has_qris,
            href: '/pengaturan',
            action: 'Unggah QRIS',
        },
        {
            key: 'transfer',
            label: 'Rekening Transfer',
            meta: `${summary.transfer_accounts_count} rekening`,
            done: summary.transfer_accounts_count > 0,
            href: '/pengaturan',
            action: 'Atur Rekening',
        },
        {
            key: 'cashier',
            label: 'Akun Kasir',
            meta: `${summary.active_cashiers_count} aktif`,
            done: summary.active_cashiers_count > 0,
            href: '/kasir-akun',
            action: 'Buat Akun',
        },
    ];
    const completedSetup = readinessItems.filter((item) => item.done).length;
    const readinessPct = Math.round((completedSetup / readinessItems.length) * 100);

    return (
        <AppLayout
            title="Dashboard"
            subtitle={`${outlet?.name || 'Outlet Anda'} · ${todayLabel}`}
            headerActions={
                <Link
                    href="/kasir"
                    className="touch-target inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#7C4D25] px-4 py-2 text-[13.5px] font-bold text-white shadow-sm transition hover:bg-[#663E1C]"
                >
                    <MonitorSmartphone className="h-4 w-4" aria-hidden="true" />
                    <span>Buka Kasir</span>
                </Link>
            }
        >
            <Head title="Dashboard Owner" />

            <div className="space-y-6">
                {/* 1. BANNER SAMBUTAN & AKSI CEPAT */}
                <section className="relative overflow-hidden rounded-[22px] bg-[#1E140E] px-6 py-6 text-white shadow-[0_16px_40px_-18px_rgba(30,20,14,0.45)] sm:px-7 sm:py-7">
                    {/* Aksen cahaya hangat halus */}
                    <div
                        className="pointer-events-none absolute -top-20 -right-14 h-64 w-64 rounded-full bg-[#C68642]/22 blur-3xl"
                        aria-hidden="true"
                    />
                    <div
                        className="pointer-events-none absolute -bottom-24 left-1/3 h-52 w-52 rounded-full bg-[#8B5A2B]/18 blur-3xl"
                        aria-hidden="true"
                    />

                    <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[11.5px] font-bold text-[#F5D6B4]">
                                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Paket {planLabel}</span>
                                    {summary.subscription_expires_label && (
                                        <span className="text-white/70">· s.d. {summary.subscription_expires_label}</span>
                                    )}
                                </span>
                                {planKey === 'pemula' && (
                                    <Link
                                        href="/paket/bayar?paket=starter&periode=monthly"
                                        className="inline-flex items-center gap-1 rounded-full bg-[#D98A2B] px-3 py-1 text-[11.5px] font-extrabold text-[#1E140E] transition hover:bg-[#E89B3C]"
                                    >
                                        <span>Upgrade Starter</span>
                                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                                    </Link>
                                )}
                            </div>

                            <h2 className="mt-3 text-[22px] leading-tight font-extrabold tracking-tight text-white sm:text-[26px]">
                                {greeting}, {firstName}
                            </h2>
                            <p className="mt-1 text-[13.5px] text-white/72">
                                Pantau performa penjualan <strong className="font-semibold text-white">{outlet?.name}</strong> secara langsung — {todayLabel}.
                            </p>
                        </div>

                        {/* Bar Aksi Cepat */}
                        <div className="flex flex-wrap items-center gap-2.5">
                            <Link
                                href="/kasir"
                                className="inline-flex h-[44px] items-center gap-2 rounded-xl bg-[#D98A2B] px-4.5 text-[13.5px] font-extrabold text-[#1E140E] shadow-sm transition hover:bg-[#E7993A]"
                            >
                                <MonitorSmartphone className="h-4 w-4" aria-hidden="true" />
                                <span>Buka Layar Kasir</span>
                            </Link>
                            <Link
                                href="/menu"
                                className="inline-flex h-[44px] items-center gap-1.5 rounded-xl border border-white/16 bg-white/8 px-3.5 text-[13px] font-bold text-white transition hover:bg-white/14"
                            >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                <span>Menu</span>
                            </Link>
                            <Link
                                href="/laporan"
                                className="inline-flex h-[44px] items-center gap-1.5 rounded-xl border border-white/16 bg-white/8 px-3.5 text-[13px] font-bold text-white transition hover:bg-white/14"
                            >
                                <BarChart3 className="h-4 w-4" aria-hidden="true" />
                                <span>Laporan</span>
                            </Link>
                            <Link
                                href="/pengaturan"
                                className="inline-flex h-[44px] items-center justify-center rounded-xl border border-white/16 bg-white/8 px-3 text-white transition hover:bg-white/14"
                                aria-label="Pengaturan Outlet"
                                title="Pengaturan Outlet"
                            >
                                <Settings className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        </div>
                    </div>
                </section>

                {/* PENGINGAT STOK MENIPIS (HANYA TAMPIL JIKA ADA MENU MENIPIS) */}
                {lowStockMenus.length > 0 && (
                    <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#F6D28B] bg-[#FFFBEB] px-5 py-4 sm:flex-row sm:items-center">
                        <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-[14px] font-extrabold text-[#92400E]">
                                    Pengingat Stok Menipis ({lowStockMenus.length} menu)
                                </div>
                                <div className="mt-0.5 text-[12.5px] text-[#78350F]">
                                    {lowStockMenus
                                        .slice(0, 3)
                                        .map((m) => `${m.name} (sisa ${m.stock_qty})`)
                                        .join(', ')}
                                    {lowStockMenus.length > 3 ? ` dan ${lowStockMenus.length - 3} lainnya` : ''}.
                                </div>
                            </div>
                        </div>
                        <Link
                            href="/stok"
                            className="inline-flex h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#B45309] px-4 text-[13px] font-bold text-white transition hover:bg-[#92400E]"
                        >
                            <span>Isi Ulang Stok</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                    </div>
                )}

                {/* 2. EMPAT KARTU KPI BISNIS UTAMA */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {/* KPI 1: Omzet Hari Ini */}
                    <div className="group rounded-2xl border border-[#E5D8C8] bg-white p-5 shadow-[0_4px_20px_-8px_rgba(30,20,14,0.08)] transition hover:-translate-y-0.5 hover:border-[#C9B196]">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-bold tracking-wide text-[#7A6453] uppercase">
                                Omzet Hari Ini
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5ECE2] text-[#7C4D25]">
                                <TrendingUp className="h-[18px] w-[18px]" aria-hidden="true" />
                            </div>
                        </div>
                        <div className="mt-3 text-[26px] leading-none font-extrabold tracking-tight tabular-nums text-[#1D130D]">
                            {formatRupiah(totalRevenue)}
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <DeltaBadge pct={summary.revenue_delta_pct} />
                            <span className="text-[11.5px] font-medium tabular-nums text-[#8B7665]">
                                Kemarin {formatRupiah(summary.yesterday_revenue)}
                            </span>
                        </div>
                    </div>

                    {/* KPI 2: Transaksi Selesai */}
                    <div className="group rounded-2xl border border-[#E5D8C8] bg-white p-5 shadow-[0_4px_20px_-8px_rgba(30,20,14,0.08)] transition hover:-translate-y-0.5 hover:border-[#C9B196]">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-bold tracking-wide text-[#7A6453] uppercase">
                                Transaksi Selesai
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                                <ReceiptText className="h-[18px] w-[18px]" aria-hidden="true" />
                            </div>
                        </div>
                        <div className="mt-3 flex items-baseline gap-2">
                            <span className="text-[26px] leading-none font-extrabold tabular-nums text-[#1D130D]">
                                {summary.completed_count}
                            </span>
                            <span className="text-[12.5px] font-semibold text-[#8B7665]">struk</span>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <DeltaBadge pct={summary.count_delta_pct} />
                            <span className="text-[11.5px] font-medium tabular-nums text-[#8B7665]">
                                {summary.dine_in_count} Dine In · {summary.take_away_count} Take Away
                                {summary.void_count > 0 && (
                                    <span className="font-bold text-[#B91C1C]"> · {summary.void_count} Void</span>
                                )}
                            </span>
                        </div>
                    </div>

                    {/* KPI 3: Rata-Rata Per Struk */}
                    <div className="group rounded-2xl border border-[#E5D8C8] bg-white p-5 shadow-[0_4px_20px_-8px_rgba(30,20,14,0.08)] transition hover:-translate-y-0.5 hover:border-[#C9B196]">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-bold tracking-wide text-[#7A6453] uppercase">
                                Rata-Rata Struk
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D]">
                                <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
                            </div>
                        </div>
                        <div className="mt-3 text-[26px] leading-none font-extrabold tracking-tight tabular-nums text-[#1D130D]">
                            {formatRupiah(summary.avg_ticket)}
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2 text-[12px] text-[#7A6453]">
                            <span className="font-semibold tabular-nums text-[#3D271A]">
                                {summary.total_items_sold} item terjual
                            </span>
                            <span className="text-[11.5px] text-[#8B7665]">{summary.active_menus_count} menu aktif</span>
                        </div>
                    </div>

                    {/* KPI 4: Pembayaran Non-Tunai */}
                    <div className="group rounded-2xl border border-[#E5D8C8] bg-white p-5 shadow-[0_4px_20px_-8px_rgba(30,20,14,0.08)] transition hover:-translate-y-0.5 hover:border-[#C9B196]">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-bold tracking-wide text-[#7A6453] uppercase">
                                Non-Tunai (QRIS/Tf)
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                                <CreditCard className="h-[18px] w-[18px]" aria-hidden="true" />
                            </div>
                        </div>
                        <div className="mt-3 flex items-baseline gap-2">
                            <span className="text-[26px] leading-none font-extrabold tabular-nums text-[#1D130D]">
                                {summary.non_cash_pct}%
                            </span>
                            <span className="text-[12.5px] font-bold tabular-nums text-[#7C4D25]">
                                {formatRupiah(summary.non_cash_amount)}
                            </span>
                        </div>
                        <div className="mt-3">
                            <div className="h-2 overflow-hidden rounded-full bg-[#EFE7DE]">
                                <div
                                    className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#D97706] transition-all duration-500"
                                    style={{ width: `${summary.non_cash_pct}%` }}
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* 3. GRAFIK PENJUALAN INTERAKTIF & DONAT METODE BAYAR */}
                <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                    {/* Kiri (7 col): Grafik Tren 7 Hari & Per Jam */}
                    <div className="rounded-2xl border border-[#E5D8C8] bg-white p-5 shadow-[0_4px_20px_-8px_rgba(30,20,14,0.06)] sm:p-6 xl:col-span-7">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div>
                                <h3 className="text-[16.5px] font-extrabold tracking-tight text-[#1D130D]">
                                    {chartTab === '7days' ? 'Tren Omzet 7 Hari Terakhir' : 'Distribusi Penjualan Per Jam'}
                                </h3>
                                <p className="mt-0.5 text-[12.5px] text-[#7A6453]">
                                    {chartTab === '7days'
                                        ? `Total 7 hari: ${formatRupiah(summary.week_revenue_total)} dari ${summary.week_tx_total} transaksi`
                                        : summary.peak_hour_label
                                          ? `Jam paling ramai hari ini: ${summary.peak_hour_label}`
                                          : 'Arahkan kursor atau ketuk batang untuk melihat detail jam'}
                                </p>
                            </div>

                            {/* Segmented Pill Toggle */}
                            <div className="inline-flex self-start rounded-xl bg-[#F4EDE5] p-1 sm:self-auto">
                                <button
                                    type="button"
                                    onClick={() => setChartTab('7days')}
                                    className={`compact-control rounded-lg px-3 py-1.5 text-[12px] font-bold transition ${
                                        chartTab === '7days'
                                            ? 'bg-white text-[#1D130D] shadow-2xs'
                                            : 'text-[#7A6453] hover:text-[#1D130D]'
                                    }`}
                                >
                                    7 Hari
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setChartTab('hourly')}
                                    className={`compact-control rounded-lg px-3 py-1.5 text-[12px] font-bold transition ${
                                        chartTab === 'hourly'
                                            ? 'bg-white text-[#1D130D] shadow-2xs'
                                            : 'text-[#7A6453] hover:text-[#1D130D]'
                                    }`}
                                >
                                    Per Jam
                                </button>
                            </div>
                        </div>

                        <div className="mt-5">
                            {chartTab === '7days' ? (
                                <SalesAreaChart data={salesTrend7Days} />
                            ) : (
                                <HourlySalesBarChart data={hourlySalesToday} />
                            )}
                        </div>

                        {summary.week_revenue_total === 0 && (
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF6F0] px-4 py-2.5 text-[12.5px] text-[#6E5847]">
                                <span>Grafik otomatis terisi segera setelah transaksi pertama dicatat di kasir.</span>
                                <Link href="/kasir" className="font-bold text-[#7C4D25] hover:underline">
                                    Catat Transaksi &rarr;
                                </Link>
                            </div>
                        )}
                    </div>

                    {/* Kanan (5 col): Grafik Donat Metode Pembayaran */}
                    <div className="flex flex-col justify-between rounded-2xl border border-[#E5D8C8] bg-white p-5 shadow-[0_4px_20px_-8px_rgba(30,20,14,0.06)] sm:p-6 xl:col-span-5">
                        <div className="mb-5 flex items-start justify-between gap-2">
                            <div>
                                <h3 className="text-[16.5px] font-extrabold tracking-tight text-[#1D130D]">
                                    Komposisi Pembayaran
                                </h3>
                                <p className="mt-0.5 text-[12.5px] text-[#7A6453]">
                                    Rincian metode bayar hari ini
                                </p>
                            </div>
                            <Link
                                href="/laporan"
                                className="inline-flex items-center gap-1 rounded-lg bg-[#FAF6F0] px-2.5 py-1.5 text-[12px] font-bold text-[#7C4D25] transition hover:bg-[#F1E6D8]"
                            >
                                <span>Laporan</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                        </div>

                        <div className="my-auto">
                            <PaymentDonutChart breakdown={paymentBreakdown} totalRevenue={totalRevenue} />
                        </div>
                    </div>
                </section>

                {/* 4. TRANSAKSI TERBARU & MENU TERLARIS + KESIAPAN OUTLET */}
                <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                    {/* Kiri (7 col): Transaksi Terbaru Hari Ini */}
                    <div className="rounded-2xl border border-[#E5D8C8] bg-white p-5 shadow-[0_4px_20px_-8px_rgba(30,20,14,0.06)] sm:p-6 xl:col-span-7">
                        <div className="mb-4 flex items-center justify-between gap-2">
                            <div>
                                <h3 className="text-[16.5px] font-extrabold tracking-tight text-[#1D130D]">
                                    Transaksi Terbaru Hari Ini
                                </h3>
                                <p className="mt-0.5 text-[12.5px] text-[#7A6453]">
                                    Klik transaksi untuk melihat atau mencetak ulang struk 58 mm
                                </p>
                            </div>
                            <Link
                                href="/riwayat"
                                className="inline-flex items-center gap-1 rounded-lg bg-[#FAF6F0] px-2.5 py-1.5 text-[12px] font-bold text-[#7C4D25] transition hover:bg-[#F1E6D8]"
                            >
                                <span>Semua Riwayat</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                        </div>

                        {recentTransactions.length === 0 ? (
                            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD1C2] bg-[#FCF9F5] px-6 py-10 text-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3E9DD] text-[#7C4D25]">
                                    <ReceiptText className="h-6 w-6" aria-hidden="true" />
                                </div>
                                <div className="mt-3 text-[14.5px] font-extrabold text-[#1D130D]">
                                    Belum ada transaksi hari ini
                                </div>
                                <p className="mt-1 max-w-[320px] text-[12.5px] leading-relaxed text-[#7A6453]">
                                    Pesanan yang dicatat di Layar Kasir akan langsung muncul secara otomatis di sini.
                                </p>
                                <Link
                                    href="/kasir"
                                    className="mt-4 inline-flex h-[42px] items-center gap-2 rounded-xl bg-[#7C4D25] px-4.5 text-[13px] font-bold text-white transition hover:bg-[#663E1C]"
                                >
                                    <MonitorSmartphone className="h-4 w-4" aria-hidden="true" />
                                    <span>Mulai Transaksi Pertama</span>
                                </Link>
                            </div>
                        ) : (
                            <>
                                {/* Tampilan Kartu Rapi di HP */}
                                <div className="space-y-2.5 sm:hidden">
                                    {recentTransactions.map((tx) => (
                                        <Link
                                            key={tx.id}
                                            href={`/struk/${tx.id}`}
                                            className="block rounded-xl border border-[#EFE6DC] bg-[#FCFBF9] p-3.5 transition hover:border-[#C9B196]"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <div className="font-extrabold tabular-nums text-[#1D130D]">
                                                        {tx.invoice_number}
                                                    </div>
                                                    <div className="mt-0.5 text-[11.5px] text-[#8B7665]">
                                                        {tx.time_label} · {tx.cashier_name}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-[14px] font-extrabold tabular-nums text-[#1D130D]">
                                                        {formatRupiah(tx.total_amount)}
                                                    </div>
                                                    <span
                                                        className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                                                            tx.status === 'void'
                                                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                                                : 'bg-[#DCFCE7] text-[#15803D]'
                                                        }`}
                                                    >
                                                        {tx.status === 'void' ? 'Batal' : 'Selesai'}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#F3ECE4] pt-2 text-[12px]">
                                                <span className="truncate text-[#624E3E]">{tx.items_summary}</span>
                                                <PaymentBadge method={tx.payment_method} />
                                            </div>
                                        </Link>
                                    ))}
                                </div>

                                {/* Tampilan Tabel Elegan di Tablet & Desktop */}
                                <div className="hidden overflow-x-auto sm:block">
                                    <table className="w-full border-collapse text-left text-[13px]">
                                        <thead>
                                            <tr className="border-b border-[#EFE7DD] text-[11px] font-bold tracking-wider text-[#8B7665] uppercase">
                                                <th className="py-2.5 pr-3">Invoice</th>
                                                <th className="py-2.5 pr-3">Pesanan &amp; Kasir</th>
                                                <th className="py-2.5 pr-3">Metode</th>
                                                <th className="py-2.5 pr-3 text-right">Total</th>
                                                <th className="py-2.5 text-right">Struk</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#F4EDE5]">
                                            {recentTransactions.map((tx) => (
                                                <tr
                                                    key={tx.id}
                                                    className="group transition hover:bg-[#FAF6F0]"
                                                >
                                                    <td className="py-3 pr-3">
                                                        <div className="font-extrabold tabular-nums text-[#1D130D]">
                                                            {tx.invoice_number}
                                                        </div>
                                                        <div className="mt-0.5 flex items-center gap-1 text-[11.5px] text-[#8B7665]">
                                                            <Clock className="h-3 w-3" aria-hidden="true" />
                                                            <span className="tabular-nums">{tx.time_label}</span>
                                                        </div>
                                                    </td>
                                                    <td className="py-3 pr-3">
                                                        <div className="max-w-[230px] truncate font-semibold text-[#26170F]">
                                                            {tx.items_summary}
                                                        </div>
                                                        <div className="mt-0.5 text-[11.5px] text-[#8B7665]">
                                                            {tx.cashier_name} · {formatOrderType(tx.order_type)}
                                                        </div>
                                                    </td>
                                                    <td className="py-3 pr-3">
                                                        <PaymentBadge method={tx.payment_method} />
                                                    </td>
                                                    <td className="py-3 pr-3 text-right">
                                                        <div className="font-extrabold tabular-nums text-[#1D130D]">
                                                            {formatRupiah(tx.total_amount)}
                                                        </div>
                                                        <div
                                                            className={`text-[11px] font-bold ${
                                                                tx.status === 'void'
                                                                    ? 'text-[#B91C1C]'
                                                                    : 'text-[#15803D]'
                                                            }`}
                                                        >
                                                            {tx.status === 'void' ? 'Dibatalkan' : 'Selesai'}
                                                        </div>
                                                    </td>
                                                    <td className="py-3 text-right">
                                                        <Link
                                                            href={`/struk/${tx.id}`}
                                                            className="compact-control inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DACB] bg-white text-[#7C4D25] transition hover:border-[#7C4D25] hover:bg-[#7C4D25] hover:text-white"
                                                            title="Buka struk transaksi"
                                                            aria-label={`Buka struk ${tx.invoice_number}`}
                                                        >
                                                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </Link>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Kanan (5 col): Menu Terlaris + Kesiapan Outlet Pintar */}
                    <div className="space-y-5 xl:col-span-5">
                        {/* 5 Menu Terlaris dengan Bar Kontribusi */}
                        <div className="rounded-2xl border border-[#E5D8C8] bg-white p-5 shadow-[0_4px_20px_-8px_rgba(30,20,14,0.06)] sm:p-6">
                            <div className="mb-4 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#B45309]">
                                        <Flame className="h-4 w-4" aria-hidden="true" />
                                    </div>
                                    <div>
                                        <h3 className="text-[15.5px] font-extrabold text-[#1D130D]">
                                            Menu Terlaris Hari Ini
                                        </h3>
                                        <p className="text-[12px] text-[#7A6453]">Berdasarkan jumlah porsi terjual</p>
                                    </div>
                                </div>
                                <Link href="/menu" className="text-[12px] font-bold text-[#7C4D25] hover:underline">
                                    Menu
                                </Link>
                            </div>

                            {topMenus.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-[#E3D5C5] bg-[#FCF9F5] p-6 text-center text-[12.5px] text-[#7A6453]">
                                    Menu paling laris hari ini akan tampil otomatis setelah ada penjualan.
                                </div>
                            ) : (
                                <div className="space-y-3.5">
                                    {topMenus.map((item, idx) => {
                                        const barPct = Math.max(12, Math.round((item.total_qty / maxTopQty) * 100));
                                        return (
                                            <div key={item.name}>
                                                <div className="flex items-center justify-between gap-2 text-[13px]">
                                                    <div className="flex min-w-0 items-center gap-2.5">
                                                        <span
                                                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold ${
                                                                idx === 0
                                                                    ? 'bg-[#D98A2B] text-white'
                                                                    : 'bg-[#F3EAE0] text-[#6E4722]'
                                                            }`}
                                                        >
                                                            {idx + 1}
                                                        </span>
                                                        <span className="truncate font-bold text-[#1D130D]">
                                                            {item.name}
                                                        </span>
                                                    </div>
                                                    <div className="shrink-0 text-right tabular-nums">
                                                        <span className="font-extrabold text-[#1D130D]">
                                                            {formatRupiah(item.total_revenue)}
                                                        </span>
                                                        <span className="ml-1.5 text-[11.5px] font-semibold text-[#8B7665]">
                                                            ({item.total_qty}x)
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#F3ECE4]">
                                                    <div
                                                        className={`h-full rounded-full ${
                                                            idx === 0 ? 'bg-[#8B5A2B]' : 'bg-[#CFA57B]'
                                                        }`}
                                                        style={{ width: `${barPct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Kesiapan Outlet Pintar */}
                        <div className="rounded-2xl border border-[#E5D8C8] bg-white p-5 shadow-[0_4px_20px_-8px_rgba(30,20,14,0.06)] sm:p-6">
                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <h3 className="text-[15.5px] font-extrabold text-[#1D130D]">Kesiapan Outlet</h3>
                                    <p className="mt-0.5 text-[12px] text-[#7A6453]">
                                        {completedSetup === readinessItems.length
                                            ? 'Seluruh kelengkapan operasional sudah siap.'
                                            : `${completedSetup} dari ${readinessItems.length} kelengkapan siap pakai`}
                                    </p>
                                </div>
                                <span
                                    className={`rounded-full px-2.5 py-1 text-[11.5px] font-extrabold tabular-nums ${
                                        completedSetup === readinessItems.length
                                            ? 'bg-[#DCFCE7] text-[#15803D]'
                                            : 'bg-[#FEF3C7] text-[#B45309]'
                                    }`}
                                >
                                    {readinessPct}%
                                </span>
                            </div>

                            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#F2E9DF]">
                                <div
                                    className={`h-full rounded-full transition-all duration-500 ${
                                        completedSetup === readinessItems.length ? 'bg-[#15803D]' : 'bg-[#8B5A2B]'
                                    }`}
                                    style={{ width: `${readinessPct}%` }}
                                />
                            </div>

                            <ul className="mt-4 space-y-2">
                                {readinessItems.map((item) => (
                                    <li
                                        key={item.key}
                                        className="flex items-center justify-between gap-2 rounded-xl border border-[#F2EAE0] bg-[#FCFBF9] px-3.5 py-2.5 text-[12.5px]"
                                    >
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            {item.done ? (
                                                <CheckCircle2
                                                    className="h-4 w-4 shrink-0 text-[#15803D]"
                                                    aria-hidden="true"
                                                />
                                            ) : (
                                                <span
                                                    className="h-4 w-4 shrink-0 rounded-full border-2 border-[#D4B89B]"
                                                    aria-hidden="true"
                                                />
                                            )}
                                            <div className="min-w-0">
                                                <div className="truncate font-bold text-[#1D130D]">{item.label}</div>
                                                <div className="text-[11px] text-[#8B7665]">{item.meta}</div>
                                            </div>
                                        </div>

                                        {!item.done ? (
                                            <Link
                                                href={item.href}
                                                className="shrink-0 rounded-lg bg-[#F5ECE2] px-2.5 py-1 text-[11.5px] font-bold text-[#7C4D25] transition hover:bg-[#EBDEC9]"
                                            >
                                                {item.action}
                                            </Link>
                                        ) : (
                                            <span className="shrink-0 text-[11px] font-bold text-[#15803D]">Siap</span>
                                        )}
                                    </li>
                                ))}
                            </ul>

                            {/* Ringkasan Cepat Tim & Katalog */}
                            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#F2EAE0] pt-4">
                                <Link
                                    href="/menu"
                                    className="flex items-center gap-2.5 rounded-xl bg-[#FAF6F0] px-3 py-2.5 transition hover:bg-[#F2E9DD]"
                                >
                                    <Coffee className="h-4 w-4 text-[#7C4D25]" aria-hidden="true" />
                                    <div>
                                        <div className="text-[13px] font-extrabold tabular-nums text-[#1D130D]">
                                            {summary.active_menus_count}
                                        </div>
                                        <div className="text-[11px] text-[#7A6453]">Menu Aktif</div>
                                    </div>
                                </Link>
                                <Link
                                    href="/kasir-akun"
                                    className="flex items-center gap-2.5 rounded-xl bg-[#FAF6F0] px-3 py-2.5 transition hover:bg-[#F2E9DD]"
                                >
                                    <Users className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                                    <div>
                                        <div className="text-[13px] font-extrabold tabular-nums text-[#1D130D]">
                                            {summary.active_cashiers_count}
                                        </div>
                                        <div className="text-[11px] text-[#7A6453]">Akun Kasir</div>
                                    </div>
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
