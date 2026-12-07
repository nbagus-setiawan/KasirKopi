import { Head, router } from '@inertiajs/react';
import { Award, Calendar, CreditCard, Lock, QrCode, TrendingUp, Wallet } from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { formatRupiah } from '../../../utils/format';
import { showLockedFeatureAlert } from '../../../utils/swal';

export default function DailyReport({ report, todayDate, yesterdayDate }) {
    const { summary, payment_methods: methods, top_menus: topMenus } = report;
    const maxQty = topMenus.length > 0 ? Math.max(...topMenus.map((m) => m.total_qty), 1) : 1;

    const navigateDate = (nextDate) => {
        if (!nextDate) {
            return;
        }
        router.get('/laporan', { tanggal: nextDate }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout
            title="Laporan Harian"
            subtitle={`Rekapitulasi penjualan bersih · ${report.date_label}`}
            headerActions={
                <button
                    type="button"
                    onClick={() =>
                        showLockedFeatureAlert({
                            featureName: 'Ekspor Data (CSV, XML, XLSX)',
                            requiredPlan: 'Starter',
                        })
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E3D4C3] bg-[#F6EFE7] px-3.5 py-2 text-[13px] font-bold text-[#7C6350] hover:bg-[#EFE4D6]"
                >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Ekspor Data</span>
                    <span className="sm:hidden">Ekspor</span>
                </button>
            }
        >
            <Head title="Laporan Harian" />

            <div className="space-y-5">
                {/* Bar Pemilih Tanggal */}
                <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#EAE0D5] bg-white p-4 shadow-xs sm:flex-row sm:items-center">
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => navigateDate(todayDate)}
                            className={`compact-control min-h-[40px] rounded-xl px-4 text-[13px] font-bold transition ${
                                report.date === todayDate
                                    ? 'bg-[#8B5A2B] text-white'
                                    : 'border border-[#E5D6C5] bg-[#FAF6F1] text-[#4A3222] hover:bg-[#EFE4D6]'
                            }`}
                        >
                            Hari Ini
                        </button>
                        <button
                            type="button"
                            onClick={() => navigateDate(yesterdayDate)}
                            className={`compact-control min-h-[40px] rounded-xl px-4 text-[13px] font-bold transition ${
                                report.date === yesterdayDate
                                    ? 'bg-[#8B5A2B] text-white'
                                    : 'border border-[#E5D6C5] bg-[#FAF6F1] text-[#4A3222] hover:bg-[#EFE4D6]'
                            }`}
                        >
                            Kemarin
                        </button>
                    </div>

                    <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                        <label htmlFor="report_date" className="text-[12.5px] font-bold text-[#5C4332]">
                            Pilih Tanggal:
                        </label>
                        <input
                            id="report_date"
                            type="date"
                            value={report.date}
                            max={todayDate}
                            onChange={(e) => navigateDate(e.target.value)}
                            className="h-[40px] rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3 text-[13.5px] font-bold tabular-nums text-[#26170F] outline-none focus:border-[#8B5A2B] focus:bg-white"
                        />
                    </div>
                </div>

                {/* 4 Kartu Omzet & Rincian Metode Bayar */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl bg-gradient-to-br from-[#8B5A2B] to-[#68401B] p-5 text-white shadow-sm">
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-bold tracking-wide text-white/85 uppercase">
                                Total Omzet Bersih
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                                <TrendingUp className="h-[18px] w-[18px]" aria-hidden="true" />
                            </div>
                        </div>
                        <div className="mt-3 text-[26px] font-extrabold tabular-nums">
                            {formatRupiah(summary.total_revenue)}
                        </div>
                        <div className="mt-1.5 text-[12px] text-white/90">
                            {summary.completed_count} transaksi selesai
                            {summary.void_count > 0 && ` · ${summary.void_count} batal tidak dihitung`}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs">
                        <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#7C6350] uppercase">
                                <Wallet className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                Tunai
                            </span>
                            <span className="rounded-full bg-[#F4E8DC] px-2.5 py-0.5 text-[11.5px] font-bold tabular-nums text-[#7C4E23]">
                                {methods.cash.count} trx
                            </span>
                        </div>
                        <div className="mt-3 text-[24px] font-extrabold tabular-nums text-[#26170F]">
                            {formatRupiah(methods.cash.amount)}
                        </div>
                        <div className="mt-1.5 text-[12px] text-[#7C6350] tabular-nums">
                            {methods.cash.percentage}% dari total omzet
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs">
                        <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#7C6350] uppercase">
                                <QrCode className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                                QRIS
                            </span>
                            <span className="rounded-full bg-[#DBEAFE] px-2.5 py-0.5 text-[11.5px] font-bold tabular-nums text-[#1D4ED8]">
                                {methods.qris.count} trx
                            </span>
                        </div>
                        <div className="mt-3 text-[24px] font-extrabold tabular-nums text-[#26170F]">
                            {formatRupiah(methods.qris.amount)}
                        </div>
                        <div className="mt-1.5 text-[12px] text-[#7C6350] tabular-nums">
                            {methods.qris.percentage}% dari total omzet
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs">
                        <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#7C6350] uppercase">
                                <CreditCard className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                                Transfer
                            </span>
                            <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11.5px] font-bold tabular-nums text-[#B45309]">
                                {methods.transfer.count} trx
                            </span>
                        </div>
                        <div className="mt-3 text-[24px] font-extrabold tabular-nums text-[#26170F]">
                            {formatRupiah(methods.transfer.amount)}
                        </div>
                        <div className="mt-1.5 text-[12px] text-[#7C6350] tabular-nums">
                            {methods.transfer.percentage}% dari total omzet
                        </div>
                    </div>
                </div>

                {/* Ringkasan Operasional Singkat */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border border-[#EAE0D5] bg-white px-4 py-3">
                        <div className="text-[11.5px] font-bold text-[#856D5B] uppercase">Rata-rata Transaksi</div>
                        <div className="mt-1 text-[17px] font-extrabold tabular-nums text-[#26170F]">
                            {formatRupiah(summary.average_order_value)}
                        </div>
                    </div>
                    <div className="rounded-xl border border-[#EAE0D5] bg-white px-4 py-3">
                        <div className="text-[11.5px] font-bold text-[#856D5B] uppercase">Total Porsi Terjual</div>
                        <div className="mt-1 text-[17px] font-extrabold tabular-nums text-[#26170F]">
                            {summary.total_items_sold} item
                        </div>
                    </div>
                    <div className="rounded-xl border border-[#EAE0D5] bg-white px-4 py-3">
                        <div className="text-[11.5px] font-bold text-[#856D5B] uppercase">Dine In / Take Away</div>
                        <div className="mt-1 text-[17px] font-extrabold tabular-nums text-[#26170F]">
                            {summary.dine_in_count} / {summary.take_away_count}
                        </div>
                    </div>
                    <div className="rounded-xl border border-[#EAE0D5] bg-white px-4 py-3">
                        <div className="text-[11.5px] font-bold text-[#856D5B] uppercase">Transaksi Batal (Void)</div>
                        <div className="mt-1 text-[17px] font-extrabold tabular-nums text-[#B91C1C]">
                            {summary.void_count} ({formatRupiah(summary.void_amount)})
                        </div>
                    </div>
                </div>

                {/* 5 Menu Terlaris */}
                <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5EBE0] text-[#8B5A2B]">
                                <Award className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <div>
                                <h2 className="text-[16px] font-extrabold text-[#26170F]">5 Menu Terlaris</h2>
                                <p className="text-[12.5px] text-[#7C6350]">
                                    Diurutkan berdasarkan jumlah porsi terjual pada transaksi selesai
                                </p>
                            </div>
                        </div>
                        <span className="rounded-full bg-[#F4E8DC] px-3 py-1 text-[12px] font-bold tabular-nums text-[#7C4E23]">
                            Total {summary.total_items_sold} porsi
                        </span>
                    </div>

                    {topMenus.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#DFD0BE] bg-[#FAF6F1] p-8 text-center text-[13.5px] text-[#7C6350]">
                            Belum ada penjualan selesai pada tanggal {report.date_label}.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {topMenus.map((item, idx) => {
                                const widthPct = Math.max(8, Math.round((item.total_qty / maxQty) * 100));
                                return (
                                    <div
                                        key={item.name}
                                        className="rounded-xl border border-[#EFE5DA] bg-[#FAF6F1] p-3.5"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#8B5A2B] text-[12.5px] font-extrabold text-white">
                                                    #{idx + 1}
                                                </span>
                                                <span className="truncate text-[14.5px] font-extrabold text-[#26170F]">
                                                    {item.name}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-4 text-[13.5px] tabular-nums">
                                                <span className="font-bold text-[#5C4332]">
                                                    {item.total_qty} terjual
                                                </span>
                                                <span className="min-w-[95px] text-right font-extrabold text-[#8B5A2B]">
                                                    {formatRupiah(item.total_revenue)}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-[#E8DDD0]">
                                            <div
                                                style={{ width: `${widthPct}%` }}
                                                className="h-full rounded-full bg-gradient-to-r from-[#9C6735] to-[#7B4D22]"
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
