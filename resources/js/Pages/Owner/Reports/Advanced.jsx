import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    BarChart3,
    Calculator,
    Calendar,
    Coffee,
    Download,
    Percent,
    ReceiptText,
    TrendingUp,
    Users,
    Wallet,
} from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { formatRupiah } from '../../../utils/format';

const PERIOD_OPTIONS = [
    { key: 'today', label: 'Hari Ini' },
    { key: 'yesterday', label: 'Kemarin' },
    { key: 'last_7_days', label: '7 Hari Terakhir' },
    { key: 'this_week', label: 'Minggu Ini' },
    { key: 'this_month', label: 'Bulan Ini' },
    { key: 'last_month', label: 'Bulan Lalu' },
    { key: 'custom', label: 'Rentang Kustom' },
];

export default function AdvancedReportPage({ report, cashiers = [], filters }) {
    const [period, setPeriod] = useState(filters.period || 'this_month');
    const [startDate, setStartDate] = useState(filters.start_date || '');
    const [endDate, setEndDate] = useState(filters.end_date || '');
    const [cashierId, setCashierId] = useState(filters.cashier_id || 'all');
    const [activeTab, setActiveTab] = useState('trend');

    const { summary, range, daily_trend: dailyTrend, by_cashier: byCashier, by_menu: byMenu, by_payment_method: byPayment } = report;

    const applyFilter = (overrides = {}) => {
        const nextPeriod = overrides.period ?? period;
        const nextStart = overrides.start_date ?? startDate;
        const nextEnd = overrides.end_date ?? endDate;
        const nextCashier = overrides.cashier_id ?? cashierId;

        router.get(
            '/laporan/lengkap',
            {
                period: nextPeriod,
                start_date: nextPeriod === 'custom' ? nextStart : undefined,
                end_date: nextPeriod === 'custom' ? nextEnd : undefined,
                cashier_id: nextCashier !== 'all' ? nextCashier : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const maxDailyRevenue = Math.max(1, ...dailyTrend.map((d) => d.net_revenue));

    return (
        <AppLayout
            title="Laporan Lengkap & Profit"
            breadcrumbLabel="Laporan Lengkap & Profit"
            subtitle={`Periode ${range.range_label} (${range.timezone_label})`}
            headerActions={
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href="/hpp"
                        className="compact-control inline-flex h-[42px] items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3222] transition hover:border-[#8B5A2B] hover:bg-[#FAF4EC]"
                    >
                        <Calculator className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                        <span>Atur Harga Modal</span>
                    </Link>
                    <Link
                        href="/ekspor"
                        className="compact-control inline-flex h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-4 text-[13px] font-extrabold text-white shadow-xs transition hover:from-[#8B5A2B] hover:to-[#6F451E]"
                    >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        <span>Ekspor Data</span>
                    </Link>
                </div>
            }
        >
            <Head title="Laporan Lengkap & Profit" />

            <div className="space-y-5">
                {/* Bar Filter Periode & Kasir */}
                <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                    <div className="flex flex-wrap items-center gap-2">
                        {PERIOD_OPTIONS.map((opt) => (
                            <button
                                key={opt.key}
                                type="button"
                                onClick={() => {
                                    setPeriod(opt.key);
                                    if (opt.key !== 'custom') {
                                        applyFilter({ period: opt.key });
                                    }
                                }}
                                className={`compact-control h-[38px] rounded-xl px-3.5 text-[12.5px] font-bold transition ${
                                    period === opt.key
                                        ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                        : 'border border-[#E5D9CA] bg-[#FCF9F5] text-[#4A3222] hover:border-[#C7A27E]'
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#F2E8DD] pt-3 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                            <label className="mb-1 block text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                Filter Kasir
                            </label>
                            <select
                                value={cashierId}
                                onChange={(e) => {
                                    setCashierId(e.target.value);
                                    applyFilter({ cashier_id: e.target.value });
                                }}
                                className="h-[40px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-semibold text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                            >
                                <option value="all">Semua Kasir &amp; Pemilik</option>
                                {cashiers.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} ({c.role === 'owner' ? 'Pemilik' : 'Kasir'})
                                    </option>
                                ))}
                            </select>
                        </div>

                        {period === 'custom' && (
                            <>
                                <div>
                                    <label className="mb-1 block text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                        Tanggal Mulai
                                    </label>
                                    <input
                                        type="date"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                        className="h-[40px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-semibold text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                        Tanggal Akhir
                                    </label>
                                    <input
                                        type="date"
                                        value={endDate}
                                        onChange={(e) => setEndDate(e.target.value)}
                                        className="h-[40px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-semibold text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                    />
                                </div>
                                <div className="flex items-end">
                                    <button
                                        type="button"
                                        onClick={() => applyFilter({ period: 'custom' })}
                                        className="compact-control h-[40px] w-full rounded-xl bg-[#8B5A2B] px-4 text-[13px] font-extrabold text-white transition hover:bg-[#70461E]"
                                    >
                                        Terapkan Rentang
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* Peringatan bila masih ada item terjual tanpa HPP */}
                {summary.items_missing_hpp_qty > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F3D19C] bg-[#FFF8EB] px-4 py-3 text-[13px] text-[#92400E]">
                        <div className="flex items-center gap-2.5 font-semibold">
                            <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
                            <span>
                                Ada <strong className="tabular-nums">{summary.items_missing_hpp_qty} porsi</strong>{' '}
                                terjual yang belum memiliki harga modal (HPP). Lengkapi di halaman Harga Modal agar
                                profit bersih makin akurat.
                            </span>
                        </div>
                        <Link
                            href="/hpp?filter=empty"
                            className="compact-control rounded-lg bg-[#D97706] px-3 py-1.5 text-[12px] font-extrabold text-white hover:bg-[#B45309]"
                        >
                            Lengkapi HPP
                        </Link>
                    </div>
                )}

                {/* 4 Kartu KPI Utama Profit */}
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                            <Wallet className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            <span>Omzet Bersih</span>
                        </div>
                        <div className="mt-2 text-[24px] font-extrabold tracking-tight tabular-nums text-[#1A110B]">
                            {formatRupiah(summary.net_revenue)}
                        </div>
                        <div className="mt-1 text-[12px] font-semibold text-[#7A6250] tabular-nums">
                            {summary.transactions_count} transaksi · {summary.total_items_sold} item
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                            <Calculator className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
                            <span>Total Harga Modal (HPP)</span>
                        </div>
                        <div className="mt-2 text-[24px] font-extrabold tracking-tight tabular-nums text-[#92400E]">
                            {formatRupiah(summary.total_hpp)}
                        </div>
                        <div className="mt-1 text-[12px] font-semibold text-[#7A6250] tabular-nums">
                            Diskon &amp; Poin:{' '}
                            {formatRupiah(summary.total_discount + summary.total_points_discount)}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 shadow-2xs">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#15803D] uppercase">
                            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Estimasi Profit Bersih</span>
                        </div>
                        <div className="mt-2 text-[24px] font-extrabold tracking-tight tabular-nums text-[#15803D]">
                            {formatRupiah(summary.gross_profit)}
                        </div>
                        <div className="mt-1 text-[12px] font-semibold text-[#4E6B57] tabular-nums">
                            Omzet Bersih dikurangi Total HPP
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                            <Percent className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            <span>Margin &amp; Rata-rata Struk</span>
                        </div>
                        <div className="mt-2 text-[24px] font-extrabold tracking-tight tabular-nums text-[#8B5A2B]">
                            {summary.margin_percent}%
                        </div>
                        <div className="mt-1 text-[12px] font-semibold text-[#7A6250] tabular-nums">
                            Rata-rata: {formatRupiah(summary.avg_basket)} / transaksi
                        </div>
                    </div>
                </div>

                {/* Ringkasan Metode Pembayaran */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {byPayment.map((pm) => (
                        <div
                            key={pm.method}
                            className="flex items-center justify-between rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] px-4 py-3"
                        >
                            <div>
                                <div className="text-[11.5px] font-extrabold text-[#7A6250]">{pm.label}</div>
                                <div className="mt-0.5 text-[15px] font-extrabold tabular-nums text-[#1A110B]">
                                    {formatRupiah(pm.total)}
                                </div>
                            </div>
                            <span className="rounded-lg bg-white px-2.5 py-1 text-[11.5px] font-bold tabular-nums text-[#6F451E] shadow-2xs">
                                {pm.count}x
                            </span>
                        </div>
                    ))}
                </div>

                {/* Tab Analitik Lengkap */}
                <div className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                    <div className="flex flex-wrap items-center gap-1.5 border-b border-[#EFE6DC] bg-[#FCF9F5] p-3 sm:px-5">
                        {[
                            { key: 'trend', label: 'Tren Harian & Profit', icon: BarChart3 },
                            { key: 'menu', label: `Per Menu (${byMenu.length})`, icon: Coffee },
                            { key: 'cashier', label: `Per Kasir (${byCashier.length})`, icon: Users },
                        ].map((tab) => {
                            const Icon = tab.icon;
                            const active = activeTab === tab.key;
                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setActiveTab(tab.key)}
                                    className={`compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl px-4 text-[13px] font-bold transition ${
                                        active
                                            ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                            : 'text-[#5C4332] hover:bg-white'
                                    }`}
                                >
                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                    <span>{tab.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* TAB 1: Tren Harian */}
                    {activeTab === 'trend' && (
                        <div className="p-5">
                            {dailyTrend.length === 0 ? (
                                <div className="py-10 text-center text-[13.5px] font-semibold text-[#7A6250]">
                                    Belum ada transaksi lunas pada periode {range.range_label}.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {dailyTrend.map((day) => {
                                        const revWidth = Math.max(4, Math.round((day.net_revenue / maxDailyRevenue) * 100));
                                        const profitWidth =
                                            day.net_revenue > 0
                                                ? Math.max(0, Math.min(100, Math.round((day.gross_profit / day.net_revenue) * 100)))
                                                : 0;

                                        return (
                                            <div
                                                key={day.date}
                                                className="rounded-xl border border-[#F2E8DD] bg-[#FCF9F5] p-3.5"
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] tabular-nums">
                                                    <div className="flex items-center gap-2">
                                                        <Calendar className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                                        <span className="font-extrabold text-[#1A110B]">{day.label}</span>
                                                        <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-[#7A6250]">
                                                            {day.transactions_count} transaksi
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-wrap items-center gap-3 text-[12.5px]">
                                                        <span className="font-bold text-[#4A3222]">
                                                            Omzet {formatRupiah(day.net_revenue)}
                                                        </span>
                                                        <span className="font-semibold text-[#92400E]">
                                                            HPP {formatRupiah(day.total_hpp)}
                                                        </span>
                                                        <span className="font-extrabold text-[#15803D]">
                                                            Profit {formatRupiah(day.gross_profit)}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#EFE6DC]">
                                                    <div
                                                        className="flex h-full overflow-hidden rounded-full bg-[#D9A773]"
                                                        style={{ width: `${revWidth}%` }}
                                                    >
                                                        <div
                                                            className="h-full bg-[#15803D]"
                                                            style={{ width: `${profitWidth}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 2: Per Menu */}
                    {activeTab === 'menu' && (
                        <div>
                            {byMenu.length === 0 ? (
                                <div className="px-6 py-10 text-center text-[13.5px] font-semibold text-[#7A6250]">
                                    Belum ada data penjualan menu pada periode ini.
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-[13px]">
                                        <thead className="border-b border-[#EFE6DC] bg-[#FCF9F5] text-[11px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                            <tr>
                                                <th className="px-5 py-3">Nama Menu</th>
                                                <th className="px-4 py-3 text-right">Terjual</th>
                                                <th className="px-4 py-3 text-right">Penjualan</th>
                                                <th className="px-4 py-3 text-right">Total HPP</th>
                                                <th className="px-4 py-3 text-right">Est. Profit</th>
                                                <th className="px-5 py-3 text-right">Margin</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#F3EAE0] tabular-nums">
                                            {byMenu.map((item, idx) => (
                                                <tr key={`${item.menu_id || item.name}-${idx}`} className="hover:bg-[#FCF9F5]">
                                                    <td className="px-5 py-3">
                                                        <div className="font-extrabold text-[#1A110B]">{item.name}</div>
                                                        {!item.has_hpp && (
                                                            <span className="text-[11px] font-semibold text-[#D97706]">
                                                                HPP belum diisi
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-bold text-[#4A3222]">
                                                        {item.qty}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-bold text-[#1A110B]">
                                                        {formatRupiah(item.gross_revenue)}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-semibold text-[#92400E]">
                                                        {formatRupiah(item.total_hpp)}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-extrabold text-[#15803D]">
                                                        {formatRupiah(item.estimated_profit)}
                                                    </td>
                                                    <td className="px-5 py-3 text-right">
                                                        <span className="rounded-full bg-[#FAF1E6] px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#6F451E]">
                                                            {item.margin_percent}%
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 3: Per Kasir */}
                    {activeTab === 'cashier' && (
                        <div>
                            {byCashier.length === 0 ? (
                                <div className="px-6 py-10 text-center text-[13.5px] font-semibold text-[#7A6250]">
                                    Belum ada data penjualan per kasir pada periode ini.
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-[13px]">
                                        <thead className="border-b border-[#EFE6DC] bg-[#FCF9F5] text-[11px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                            <tr>
                                                <th className="px-5 py-3">Nama Petugas</th>
                                                <th className="px-4 py-3 text-right">Transaksi</th>
                                                <th className="px-4 py-3 text-right">Item</th>
                                                <th className="px-4 py-3 text-right">Omzet Bersih</th>
                                                <th className="px-4 py-3 text-right">Rata-rata Struk</th>
                                                <th className="px-5 py-3 text-right">Est. Profit</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#F3EAE0] tabular-nums">
                                            {byCashier.map((row) => (
                                                <tr key={row.cashier_id} className="hover:bg-[#FCF9F5]">
                                                    <td className="px-5 py-3">
                                                        <div className="font-extrabold text-[#1A110B]">{row.name}</div>
                                                        <div className="text-[11px] font-bold text-[#856D5B] uppercase">
                                                            {row.role === 'owner' ? 'Pemilik' : 'Kasir'}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-bold text-[#4A3222]">
                                                        {row.transactions_count}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-semibold text-[#7A6250]">
                                                        {row.items_sold}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-extrabold text-[#1A110B]">
                                                        {formatRupiah(row.net_revenue)}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-semibold text-[#6E5644]">
                                                        {formatRupiah(row.avg_ticket)}
                                                    </td>
                                                    <td className="px-5 py-3 text-right font-extrabold text-[#15803D]">
                                                        {formatRupiah(row.gross_profit)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
