import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    CheckCircle2,
    CircleAlert,
    Coffee,
    CreditCard,
    MonitorSmartphone,
    QrCode,
    ReceiptText,
    TrendingUp,
    Users,
    Wallet,
} from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import { formatOrderType, formatPaymentMethod, formatRupiah } from '../../utils/format';

export default function Dashboard({
    todayLabel,
    summary,
    paymentBreakdown,
    topMenus,
    recentTransactions,
    lowStockMenus = [],
}) {
    const { auth } = usePage().props;
    const outlet = auth?.outlet;

    const totalRevenue = summary?.total_revenue || 0;
    const cashPct = totalRevenue > 0 ? Math.round((paymentBreakdown.cash.amount / totalRevenue) * 100) : 0;
    const qrisPct = totalRevenue > 0 ? Math.round((paymentBreakdown.qris.amount / totalRevenue) * 100) : 0;
    const transferPct = totalRevenue > 0 ? Math.max(0, 100 - cashPct - qrisPct) : 0;

    return (
        <AppLayout
            title="Dashboard Owner"
            subtitle={`Ringkasan operasional ${outlet?.name || 'Outlet'} · ${todayLabel}`}
            headerActions={
                <Link
                    href="/kasir"
                    className="touch-target inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] px-4 py-2 text-[13.5px] font-bold text-white shadow-sm hover:from-[#8B5A2B] hover:to-[#6F451E]"
                >
                    <MonitorSmartphone className="h-4 w-4" aria-hidden="true" />
                    <span>Buka Layar Kasir</span>
                </Link>
            }
        >
            <Head title="Dashboard Owner" />

            <div className="space-y-5">
                {lowStockMenus.length > 0 && (
                    <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#FCD34D] bg-[#FFFBEB] p-4 sm:flex-row sm:items-center">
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
                            className="touch-target inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-xl bg-[#B45309] px-4 text-[13px] font-bold text-white hover:bg-[#92400E]"
                        >
                            Isi Ulang Stok
                        </Link>
                    </div>
                )}
                {/* 4 Kartu Ringkasan KPI */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl bg-gradient-to-br from-[#8B5A2B] to-[#68401B] p-5 text-white shadow-sm">
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-bold tracking-wide text-white/85 uppercase">
                                Omzet Hari Ini
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                                <TrendingUp className="h-[18px] w-[18px]" aria-hidden="true" />
                            </div>
                        </div>
                        <div className="mt-3 text-[26px] font-extrabold tracking-tight tabular-nums">
                            {formatRupiah(totalRevenue)}
                        </div>
                        <div className="mt-1.5 text-[12px] text-white/85">
                            Dari {summary.completed_count} transaksi selesai
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-bold tracking-wide text-[#7C6350] uppercase">
                                Transaksi Hari Ini
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5EBE0] text-[#8B5A2B]">
                                <ReceiptText className="h-[18px] w-[18px]" aria-hidden="true" />
                            </div>
                        </div>
                        <div className="mt-3 text-[26px] font-extrabold tabular-nums text-[#26170F]">
                            {summary.completed_count}
                        </div>
                        <div className="mt-1.5 text-[12px] text-[#7C6350]">
                            {summary.dine_in_count} Dine In · {summary.take_away_count} Take Away
                            {summary.void_count > 0 && (
                                <span className="font-bold text-[#B91C1C]"> · {summary.void_count} Void</span>
                            )}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-bold tracking-wide text-[#7C6350] uppercase">
                                Menu Aktif
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                                <Coffee className="h-[18px] w-[18px]" aria-hidden="true" />
                            </div>
                        </div>
                        <div className="mt-3 text-[26px] font-extrabold tabular-nums text-[#26170F]">
                            {summary.active_menus_count}
                        </div>
                        <Link
                            href="/menu"
                            className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-bold text-[#8B5A2B] hover:underline"
                        >
                            <span>Kelola daftar menu</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                    </div>

                    <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-bold tracking-wide text-[#7C6350] uppercase">
                                Akun Kasir Aktif
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D]">
                                <Users className="h-[18px] w-[18px]" aria-hidden="true" />
                            </div>
                        </div>
                        <div className="mt-3 text-[26px] font-extrabold tabular-nums text-[#26170F]">
                            {summary.active_cashiers_count}
                        </div>
                        <Link
                            href="/kasir-akun"
                            className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-bold text-[#8B5A2B] hover:underline"
                        >
                            <span>Atur akun kasir</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                    </div>
                </div>

                {/* Rincian Metode Bayar & Kesiapan Outlet */}
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                    <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs xl:col-span-2">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h2 className="text-[16px] font-extrabold text-[#26170F]">Rincian Metode Pembayaran</h2>
                                <p className="text-[12.5px] text-[#7C6350]">Komposisi pembayaran transaksi selesai hari ini</p>
                            </div>
                            <Link
                                href="/laporan"
                                className="text-[12.5px] font-bold text-[#8B5A2B] hover:underline"
                            >
                                Lihat Laporan Harian
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="rounded-xl border border-[#EFE5DA] bg-[#FAF6F1] p-4">
                                <div className="flex items-center justify-between text-[12px] font-bold text-[#7C6350]">
                                    <span className="inline-flex items-center gap-1.5">
                                        <Wallet className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                        Tunai
                                    </span>
                                    <span className="tabular-nums">{paymentBreakdown.cash.count} trx</span>
                                </div>
                                <div className="mt-2 text-[19px] font-extrabold tabular-nums text-[#26170F]">
                                    {formatRupiah(paymentBreakdown.cash.amount)}
                                </div>
                            </div>

                            <div className="rounded-xl border border-[#EFE5DA] bg-[#FAF6F1] p-4">
                                <div className="flex items-center justify-between text-[12px] font-bold text-[#7C6350]">
                                    <span className="inline-flex items-center gap-1.5">
                                        <QrCode className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                                        QRIS
                                    </span>
                                    <span className="tabular-nums">{paymentBreakdown.qris.count} trx</span>
                                </div>
                                <div className="mt-2 text-[19px] font-extrabold tabular-nums text-[#26170F]">
                                    {formatRupiah(paymentBreakdown.qris.amount)}
                                </div>
                            </div>

                            <div className="rounded-xl border border-[#EFE5DA] bg-[#FAF6F1] p-4">
                                <div className="flex items-center justify-between text-[12px] font-bold text-[#7C6350]">
                                    <span className="inline-flex items-center gap-1.5">
                                        <CreditCard className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                                        Transfer
                                    </span>
                                    <span className="tabular-nums">{paymentBreakdown.transfer.count} trx</span>
                                </div>
                                <div className="mt-2 text-[19px] font-extrabold tabular-nums text-[#26170F]">
                                    {formatRupiah(paymentBreakdown.transfer.amount)}
                                </div>
                            </div>
                        </div>

                        {totalRevenue > 0 && (
                            <div className="mt-4">
                                <div className="flex h-3 overflow-hidden rounded-full bg-[#EFE6DC]">
                                    <div style={{ width: `${cashPct}%` }} className="bg-[#8B5A2B]" />
                                    <div style={{ width: `${qrisPct}%` }} className="bg-[#2563EB]" />
                                    <div style={{ width: `${transferPct}%` }} className="bg-[#D97706]" />
                                </div>
                                <div className="mt-2 flex flex-wrap gap-4 text-[12px] font-semibold text-[#7C6350] tabular-nums">
                                    <span>Tunai {cashPct}%</span>
                                    <span>QRIS {qrisPct}%</span>
                                    <span>Transfer {transferPct}%</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Kesiapan Outlet */}
                    <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs">
                        <h2 className="text-[16px] font-extrabold text-[#26170F]">Kesiapan Outlet</h2>
                        <p className="mt-0.5 mb-4 text-[12.5px] text-[#7C6350]">Pastikan kelengkapan pembayaran sebelum buka kasir</p>

                        <ul className="space-y-2.5 text-[13px]">
                            <li className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF6F1] px-3.5 py-2.5">
                                <span className="font-semibold text-[#3D271A]">Menu Aktif ({summary.active_menus_count})</span>
                                {summary.active_menus_count > 0 ? (
                                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                                ) : (
                                    <CircleAlert className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
                                )}
                            </li>
                            <li className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF6F1] px-3.5 py-2.5">
                                <span className="font-semibold text-[#3D271A]">Gambar QRIS Statis</span>
                                {summary.has_qris ? (
                                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                                ) : (
                                    <Link href="/pengaturan" className="text-[12px] font-bold text-[#8B5A2B] underline">
                                        Unggah
                                    </Link>
                                )}
                            </li>
                            <li className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF6F1] px-3.5 py-2.5">
                                <span className="font-semibold text-[#3D271A]">
                                    Rekening Transfer ({summary.transfer_accounts_count})
                                </span>
                                {summary.transfer_accounts_count > 0 ? (
                                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                                ) : (
                                    <Link href="/pengaturan" className="text-[12px] font-bold text-[#8B5A2B] underline">
                                        Tambah
                                    </Link>
                                )}
                            </li>
                            <li className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF6F1] px-3.5 py-2.5">
                                <span className="font-semibold text-[#3D271A]">Akun Kasir ({summary.active_cashiers_count})</span>
                                {summary.active_cashiers_count > 0 ? (
                                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                                ) : (
                                    <Link href="/kasir-akun" className="text-[12px] font-bold text-[#8B5A2B] underline">
                                        Buat
                                    </Link>
                                )}
                            </li>
                        </ul>
                    </div>
                </div>

                {/* 5 Menu Terlaris & Transaksi Terbaru */}
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                    <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs">
                        <h2 className="text-[16px] font-extrabold text-[#26170F]">5 Menu Terlaris Hari Ini</h2>
                        <p className="mt-0.5 mb-4 text-[12.5px] text-[#7C6350]">Urutan berdasarkan jumlah porsi terjual</p>

                        {topMenus.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-[#DFD0BE] bg-[#FAF6F1] p-6 text-center text-[13px] text-[#7C6350]">
                                Belum ada transaksi selesai hari ini.
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {topMenus.map((item, idx) => (
                                    <div
                                        key={item.name}
                                        className="flex items-center gap-3 rounded-xl border border-[#EFE5DA] bg-[#FAF6F1] px-3 py-2.5"
                                    >
                                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#8B5A2B] text-[12px] font-extrabold text-white">
                                            {idx + 1}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="truncate text-[13.5px] font-bold text-[#26170F]">{item.name}</div>
                                            <div className="text-[11.5px] text-[#7C6350] tabular-nums">{item.total_qty} terjual</div>
                                        </div>
                                        <div className="shrink-0 text-[13.5px] font-extrabold tabular-nums text-[#8B5A2B]">
                                            {formatRupiah(item.total_revenue)}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs xl:col-span-2">
                        <div className="mb-4 flex items-center justify-between gap-2">
                            <div>
                                <h2 className="text-[16px] font-extrabold text-[#26170F]">Transaksi Terbaru Hari Ini</h2>
                                <p className="text-[12.5px] text-[#7C6350]">5 transaksi terakhir pada outlet Anda</p>
                            </div>
                            <Link href="/riwayat" className="text-[12.5px] font-bold text-[#8B5A2B] hover:underline">
                                Semua Riwayat
                            </Link>
                        </div>

                        {recentTransactions.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-[#DFD0BE] bg-[#FAF6F1] p-8 text-center">
                                <p className="text-[13.5px] font-semibold text-[#5C4332]">Belum ada transaksi dicatat hari ini.</p>
                                <p className="mt-1 text-[12.5px] text-[#856D5B]">
                                    Mulai terima pesanan pelanggan melalui Layar Kasir.
                                </p>
                            </div>
                        ) : (
                            <div
                                role="region"
                                aria-label="Tabel transaksi terbaru"
                                tabIndex={0}
                                className="overflow-x-auto"
                            >
                                <table className="w-full min-w-[580px] border-collapse text-left text-[13px]">
                                    <thead>
                                        <tr className="border-b border-[#EAE0D5] text-[11.5px] font-bold text-[#856D5B] uppercase">
                                            <th className="py-2.5 pr-3">Invoice</th>
                                            <th className="py-2.5 pr-3">Kasir & Tipe</th>
                                            <th className="py-2.5 pr-3">Metode</th>
                                            <th className="py-2.5 pr-3 text-right">Total</th>
                                            <th className="py-2.5 text-right">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#F2E9DF]">
                                        {recentTransactions.map((tx) => (
                                            <tr key={tx.id}>
                                                <td className="py-3 pr-3">
                                                    <div className="font-extrabold tabular-nums text-[#26170F]">
                                                        {tx.invoice_number}
                                                    </div>
                                                    <div className="text-[11.5px] text-[#856D5B]">{tx.time_label}</div>
                                                </td>
                                                <td className="py-3 pr-3">
                                                    <div className="font-semibold text-[#3D271A]">{tx.cashier_name}</div>
                                                    <div className="text-[11.5px] text-[#856D5B]">
                                                        {formatOrderType(tx.order_type)} · {tx.items_summary}
                                                    </div>
                                                </td>
                                                <td className="py-3 pr-3">
                                                    <span className="rounded-full bg-[#F4E8DC] px-2.5 py-1 text-[11.5px] font-bold text-[#7C4E23]">
                                                        {formatPaymentMethod(tx.payment_method)}
                                                    </span>
                                                </td>
                                                <td className="py-3 pr-3 text-right font-extrabold tabular-nums text-[#26170F]">
                                                    {formatRupiah(tx.total_amount)}
                                                </td>
                                                <td className="py-3 text-right">
                                                    <span
                                                        className={`rounded-full px-2.5 py-1 text-[11.5px] font-bold ${
                                                            tx.status === 'void'
                                                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                                                : 'bg-[#DCFCE7] text-[#15803D]'
                                                        }`}
                                                    >
                                                        {tx.status === 'void' ? 'Batal' : 'Selesai'}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
