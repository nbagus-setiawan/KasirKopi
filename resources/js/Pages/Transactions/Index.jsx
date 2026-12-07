import { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Ban, Printer, ReceiptText, Search, ShieldAlert, X } from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import { formatOrderType, formatPaymentMethod, formatRupiah } from '../../utils/format';
import { kasirSwal } from '../../utils/swal';

const PERIODS = [
    { key: 'today', label: 'Hari Ini' },
    { key: 'yesterday', label: 'Kemarin' },
    { key: 'month', label: 'Bulan Ini' },
];

export default function TransactionsIndex({ period = 'today', search = '', transactions = [], periodSummary }) {
    const { auth } = usePage().props;
    const isOwner = auth?.user?.role === 'owner';

    const [searchInput, setSearchInput] = useState(search);
    const [selectedTxId, setSelectedTxId] = useState(transactions[0]?.id || null);
    const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

    useEffect(() => {
        if (transactions.length === 0) {
            setSelectedTxId(null);
            return;
        }
        const stillExists = transactions.some((tx) => tx.id === selectedTxId);
        if (!stillExists) {
            setSelectedTxId(transactions[0].id);
        }
    }, [transactions]);

    const selectedTx = transactions.find((tx) => tx.id === selectedTxId) || null;

    const applyFilter = (nextPeriod, nextSearch = searchInput) => {
        router.get(
            '/riwayat',
            {
                periode: nextPeriod,
                ...(nextSearch.trim() ? { cari: nextSearch.trim() } : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        applyFilter(period, searchInput);
    };

    const handleVoidTransaction = (tx) => {
        if (!isOwner || tx.status === 'void') {
            return;
        }

        kasirSwal
            .fire({
                icon: 'warning',
                iconColor: '#DC2626',
                title: 'Batalkan Transaksi (Void)?',
                html: `<p style="margin-bottom:12px;">Transaksi <strong>${tx.invoice_number}</strong> sebesar <strong>${formatRupiah(tx.total_amount)}</strong> akan dibatalkan dan tidak dihitung dalam omzet.</p><p style="font-size:13px;color:#7C6350;">Masukkan password akun Owner untuk konfirmasi:</p>`,
                input: 'password',
                inputPlaceholder: 'Masukkan password Owner',
                inputAttributes: {
                    autocomplete: 'current-password',
                    autocapitalize: 'off',
                },
                showCancelButton: true,
                confirmButtonText: 'Ya, Batalkan Transaksi',
                cancelButtonText: 'Batal',
                customClass: {
                    confirmButton: 'kasirkopi-swal-danger',
                },
                preConfirm: (password) => {
                    if (!password || !password.trim()) {
                        kasirSwal.showValidationMessage('Password Owner wajib diisi.');
                        return false;
                    }
                    return password;
                },
            })
            .then((result) => {
                if (!result.isConfirmed) {
                    return;
                }

                router.post(
                    `/riwayat/${tx.id}/void`,
                    { password: result.value },
                    {
                        preserveScroll: true,
                        onError: (errors) => {
                            const msg = errors.password || errors.void || 'Pembatalan transaksi gagal.';
                            kasirSwal.fire({
                                icon: 'error',
                                iconColor: '#DC2626',
                                title: 'Gagal Membatalkan Transaksi',
                                text: msg,
                                confirmButtonText: 'Mengerti',
                            });
                        },
                    },
                );
            });
    };

    const selectTransaction = (tx) => {
        setSelectedTxId(tx.id);
        setMobileDetailOpen(true);
    };

    const renderDetailCard = (tx) => {
        if (!tx) {
            return (
                <div className="rounded-2xl border border-dashed border-[#DFD0BE] bg-white p-8 text-center">
                    <ReceiptText className="mx-auto h-10 w-10 text-[#B58253]" aria-hidden="true" />
                    <p className="mt-3 text-[14px] font-bold text-[#3D271A]">Pilih transaksi</p>
                    <p className="mt-1 text-[12.5px] text-[#7C6350]">
                        Klik salah satu transaksi di daftar untuk melihat rincian pesanan.
                    </p>
                </div>
            );
        }

        const isVoid = tx.status === 'void';

        return (
            <div className="flex flex-col rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs">
                <div className="flex items-start justify-between gap-2 border-b border-[#EFE5DA] pb-3.5">
                    <div className="min-w-0">
                        <div className="truncate text-[16px] font-extrabold tabular-nums text-[#26170F]">
                            {tx.invoice_number}
                        </div>
                        <div className="mt-0.5 text-[12px] font-medium text-[#7C6350]">
                            {tx.date_time_label} · {formatOrderType(tx.order_type)}
                        </div>
                        <div className="mt-0.5 text-[12px] font-medium text-[#7C6350]">
                            Kasir: <span className="font-bold text-[#3D271A]">{tx.cashier_name}</span>
                        </div>
                    </div>
                    <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-bold ${
                            isVoid ? 'bg-[#FEE2E2] text-[#B91C1C]' : 'bg-[#DCFCE7] text-[#15803D]'
                        }`}
                    >
                        {isVoid ? 'Batal (Void)' : 'Selesai'}
                    </span>
                </div>

                {/* Daftar Item */}
                <div className="my-4 space-y-2.5">
                    {tx.items.map((item) => (
                        <div key={item.id} className="flex items-start justify-between gap-3 text-[13.5px]">
                            <div className="min-w-0">
                                <div className="font-bold text-[#26170F]">
                                    {item.qty}x {item.name}
                                </div>
                                <div className="text-[11.5px] text-[#856D5B] tabular-nums">
                                    {formatRupiah(item.price)} / item
                                </div>
                                {item.notes && (
                                    <div className="mt-0.5 text-[11.5px] font-medium text-[#7C4E23]">
                                        Catatan: {item.notes}
                                    </div>
                                )}
                            </div>
                            <div className="shrink-0 font-extrabold tabular-nums text-[#26170F]">
                                {formatRupiah(item.subtotal)}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Ringkasan Pembayaran */}
                <div className="space-y-1.5 border-t border-dashed border-[#DFD0BE] pt-3.5 text-[13px] tabular-nums">
                    {tx.discount_amount > 0 && (
                        <>
                            <div className="flex justify-between text-[#5C4332]">
                                <span>Subtotal</span>
                                <span>{formatRupiah(tx.subtotal_amount)}</span>
                            </div>
                            <div className="flex justify-between font-semibold text-[#15803D]">
                                <span>
                                    {tx.discount_type === 'percent' ? `Diskon (${tx.discount_value}%)` : 'Diskon'}
                                </span>
                                <span>-{formatRupiah(tx.discount_amount)}</span>
                            </div>
                        </>
                    )}
                    <div className="flex justify-between text-[15.5px] font-extrabold text-[#26170F]">
                        <span>Total Tagihan</span>
                        <span className="text-[#8B5A2B]">{formatRupiah(tx.total_amount)}</span>
                    </div>
                    <div className="flex justify-between text-[#5C4332]">
                        <span>Metode Bayar</span>
                        <span className="font-bold">{formatPaymentMethod(tx.payment_method)}</span>
                    </div>
                    {tx.payment_method === 'cash' && (
                        <>
                            <div className="flex justify-between text-[#5C4332]">
                                <span>Uang Diterima</span>
                                <span>{formatRupiah(tx.cash_received)}</span>
                            </div>
                            <div className="flex justify-between font-bold text-[#15803D]">
                                <span>Kembalian</span>
                                <span>{formatRupiah(tx.change_amount)}</span>
                            </div>
                        </>
                    )}
                    {tx.payment_method === 'transfer' && tx.payment_account_info && (
                        <div className="rounded-lg bg-[#FAF6F1] px-2.5 py-2 text-[12px] text-[#5C4332]">
                            Tujuan: <span className="font-bold">{tx.payment_account_info}</span>
                        </div>
                    )}
                </div>

                {isVoid && (
                    <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-[12px] text-[#991B1B]">
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                            Dibatalkan oleh <strong>{tx.voided_by_name || 'Owner'}</strong>
                            {tx.voided_at_label ? ` pada ${tx.voided_at_label}` : ''}.
                        </span>
                    </div>
                )}

                {/* Tombol Aksi */}
                <div className="mt-5 flex flex-col gap-2.5 border-t border-[#EFE5DA] pt-4">
                    <Link
                        href={`/struk/${tx.id}`}
                        className="touch-target flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[13.5px] font-bold text-white shadow-sm hover:from-[#8B5A2B] hover:to-[#6F451E]"
                    >
                        <Printer className="h-4 w-4" aria-hidden="true" />
                        <span>Lihat / Cetak Struk 58 mm</span>
                    </Link>

                    {isOwner && !isVoid && (
                        <button
                            type="button"
                            onClick={() => handleVoidTransaction(tx)}
                            className="flex h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[13.5px] font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                        >
                            <Ban className="h-4 w-4" aria-hidden="true" />
                            <span>Batalkan Transaksi (Void)</span>
                        </button>
                    )}
                </div>
            </div>
        );
    };

    return (
        <AppLayout
            title="Riwayat Transaksi"
            subtitle={
                isOwner
                    ? 'Seluruh transaksi outlet beserta pembatalan (void) khusus Owner'
                    : 'Menampilkan riwayat transaksi yang Anda catat'
            }
            headerActions={
                <div className="flex items-center gap-1.5">
                    {PERIODS.map((p) => (
                        <button
                            key={p.key}
                            type="button"
                            onClick={() => applyFilter(p.key)}
                            className={`compact-control min-h-[38px] rounded-xl px-3 py-1.5 text-[12.5px] font-bold transition sm:px-4 sm:text-[13px] ${
                                period === p.key
                                    ? 'bg-[#8B5A2B] text-white shadow-xs'
                                    : 'border border-[#E5D6C5] bg-white text-[#543D2C] hover:bg-[#FAF4EC]'
                            }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            }
        >
            <Head title="Riwayat Transaksi" />

            <div className="space-y-4">
                {/* Ringkasan Periode & Cari Invoice */}
                <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#EAE0D5] bg-white p-4 shadow-xs sm:flex-row sm:items-center">
                    <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 sm:max-w-[380px]">
                        <div className="relative flex-1">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8D735F]"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Cari nomor invoice..."
                                className="h-[42px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] pr-3 pl-10 text-[13.5px] outline-none focus:border-[#8B5A2B] focus:bg-white"
                            />
                        </div>
                        <button
                            type="submit"
                            className="compact-control h-[42px] rounded-xl bg-[#F5EBE0] px-4 text-[13px] font-bold text-[#6F451E] hover:bg-[#EAE0D5]"
                        >
                            Cari
                        </button>
                    </form>

                    <div className="flex flex-wrap items-center gap-4 text-[13px] tabular-nums">
                        <div>
                            <span className="text-[#7C6350]">Selesai: </span>
                            <strong className="font-extrabold text-[#26170F]">
                                {periodSummary.completed_count} transaksi
                            </strong>
                            {periodSummary.void_count > 0 && (
                                <span className="ml-2 font-bold text-[#B91C1C]">
                                    ({periodSummary.void_count} batal)
                                </span>
                            )}
                        </div>
                        <div className="rounded-xl bg-[#FAF6F1] px-3 py-1.5">
                            <span className="text-[#7C6350]">Total Bersih: </span>
                            <strong className="font-extrabold text-[#8B5A2B]">
                                {formatRupiah(periodSummary.total_revenue)}
                            </strong>
                        </div>
                    </div>
                </div>

                {/* Daftar + Panel Detail */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <div className="rounded-2xl border border-[#EAE0D5] bg-white p-4 shadow-xs lg:col-span-7 xl:col-span-8">
                        {transactions.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-[#DFD0BE] bg-[#FAF6F1] p-10 text-center">
                                <ReceiptText className="mx-auto h-10 w-10 text-[#B58253]" aria-hidden="true" />
                                <p className="mt-3 text-[15px] font-bold text-[#26170F]">Belum ada riwayat transaksi</p>
                                <p className="mt-1 text-[13px] text-[#7C6350]">
                                    Tidak ditemukan transaksi pada periode yang dipilih.
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Daftar Kartu untuk HP */}
                                <div className="space-y-2.5 md:hidden">
                                    {transactions.map((tx) => {
                                        const isVoid = tx.status === 'void';
                                        return (
                                            <button
                                                key={tx.id}
                                                type="button"
                                                onClick={() => selectTransaction(tx)}
                                                className={`w-full rounded-xl border p-3.5 text-left transition ${
                                                    selectedTxId === tx.id
                                                        ? 'border-[#8B5A2B] bg-[#FFFDFB]'
                                                        : 'border-[#EAE0D5] bg-[#FAF6F1]'
                                                } ${isVoid ? 'opacity-70' : ''}`}
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div>
                                                        <div
                                                            className={`text-[14px] font-extrabold tabular-nums text-[#26170F] ${
                                                                isVoid ? 'line-through' : ''
                                                            }`}
                                                        >
                                                            {tx.invoice_number}
                                                        </div>
                                                        <div className="text-[11.5px] text-[#7C6350]">
                                                            {tx.date_time_label} · {tx.cashier_name}
                                                        </div>
                                                    </div>
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                                            isVoid
                                                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                                                : 'bg-[#DCFCE7] text-[#15803D]'
                                                        }`}
                                                    >
                                                        {isVoid ? 'Batal' : 'Selesai'}
                                                    </span>
                                                </div>
                                                <div className="mt-2 flex items-center justify-between">
                                                    <span className="rounded-full bg-[#F4E8DC] px-2.5 py-0.5 text-[11.5px] font-bold text-[#7C4E23]">
                                                        {formatPaymentMethod(tx.payment_method)}
                                                    </span>
                                                    <span className="text-[15px] font-extrabold tabular-nums text-[#8B5A2B]">
                                                        {formatRupiah(tx.total_amount)}
                                                    </span>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Tabel untuk Tablet & Desktop */}
                                <div
                                    role="region"
                                    aria-label="Tabel riwayat transaksi"
                                    tabIndex={0}
                                    className="hidden overflow-x-auto md:block"
                                >
                                    <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
                                        <thead>
                                            <tr className="border-b border-[#EAE0D5] text-[11.5px] font-bold text-[#856D5B] uppercase">
                                                <th className="py-2.5 pr-3">Invoice & Waktu</th>
                                                <th className="py-2.5 pr-3">Ringkasan Item</th>
                                                <th className="py-2.5 pr-3">Metode</th>
                                                <th className="py-2.5 pr-3 text-right">Total</th>
                                                <th className="py-2.5 text-right">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#F2E9DF]">
                                            {transactions.map((tx) => {
                                                const isVoid = tx.status === 'void';
                                                const isSelected = selectedTxId === tx.id;
                                                const itemPreview =
                                                    tx.items
                                                        .slice(0, 2)
                                                        .map((i) => `${i.qty}x ${i.name}`)
                                                        .join(', ') +
                                                    (tx.items.length > 2 ? ` +${tx.items.length - 2}` : '');

                                                return (
                                                    <tr
                                                        key={tx.id}
                                                        onClick={() => setSelectedTxId(tx.id)}
                                                        className={`cursor-pointer transition ${
                                                            isSelected ? 'bg-[#FAF4EC]' : 'hover:bg-[#FCF9F5]'
                                                        } ${isVoid ? 'opacity-65' : ''}`}
                                                    >
                                                        <td className="py-3 pr-3">
                                                            <div
                                                                className={`font-extrabold tabular-nums text-[#26170F] ${
                                                                    isVoid ? 'line-through' : ''
                                                                }`}
                                                            >
                                                                {tx.invoice_number}
                                                            </div>
                                                            <div className="text-[11.5px] text-[#856D5B]">
                                                                {tx.date_time_label} · {tx.cashier_name}
                                                            </div>
                                                        </td>
                                                        <td className="py-3 pr-3 text-[#3D271A]">{itemPreview}</td>
                                                        <td className="py-3 pr-3">
                                                            <span className="rounded-full bg-[#F4E8DC] px-2.5 py-0.5 text-[11.5px] font-bold text-[#7C4E23]">
                                                                {formatPaymentMethod(tx.payment_method)}
                                                            </span>
                                                        </td>
                                                        <td className="py-3 pr-3 text-right font-extrabold tabular-nums text-[#26170F]">
                                                            {formatRupiah(tx.total_amount)}
                                                        </td>
                                                        <td className="py-3 text-right">
                                                            <span
                                                                className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ${
                                                                    isVoid
                                                                        ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                                                        : 'bg-[#DCFCE7] text-[#15803D]'
                                                                }`}
                                                            >
                                                                {isVoid ? 'Batal' : 'Selesai'}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Panel Detail Desktop */}
                    <div className="hidden lg:col-span-5 lg:block xl:col-span-4">
                        <div className="sticky top-[84px]">{renderDetailCard(selectedTx)}</div>
                    </div>
                </div>
            </div>

            {/* Modal Detail untuk Layar HP / Tablet */}
            {mobileDetailOpen && selectedTx && (
                <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#26170F]/55 p-0 backdrop-blur-[1px] lg:hidden">
                    <div className="relative max-h-[88dvh] w-full max-w-[540px] overflow-y-auto rounded-t-3xl bg-[#F7F3EE] p-4">
                        <div className="mb-3 flex items-center justify-between px-1">
                            <span className="text-[14px] font-extrabold text-[#26170F]">Detail Transaksi</span>
                            <button
                                type="button"
                                onClick={() => setMobileDetailOpen(false)}
                                aria-label="Tutup detail transaksi"
                                className="compact-control flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#4A3222]"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>
                        {renderDetailCard(selectedTx)}
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
