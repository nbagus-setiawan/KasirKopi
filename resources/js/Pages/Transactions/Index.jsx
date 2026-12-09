import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Ban,
    CheckCircle2,
    ChevronRight,
    Clock,
    CreditCard,
    Landmark,
    Printer,
    QrCode,
    ReceiptText,
    Search,
    ShieldAlert,
    User,
    UtensilsCrossed,
    Wallet,
    X,
} from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import { formatOrderType, formatPaymentMethod, formatRupiah } from '../../utils/format';
import { kasirSwal } from '../../utils/swal';

const PERIODS = [
    { key: 'today', label: 'Hari Ini' },
    { key: 'yesterday', label: 'Kemarin' },
    { key: 'month', label: 'Bulan Ini' },
];

const METHOD_FILTERS = [
    { key: 'all', label: 'Semua Metode' },
    { key: 'cash', label: 'Tunai' },
    { key: 'qris', label: 'QRIS' },
    { key: 'transfer', label: 'Transfer' },
];

const STATUS_FILTERS = [
    { key: 'all', label: 'Semua' },
    { key: 'completed', label: 'Selesai' },
    { key: 'void', label: 'Batal' },
];

function getMethodBadgeStyle(method) {
    if (method === 'qris') {
        return {
            icon: QrCode,
            classes: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE]',
        };
    }
    if (method === 'transfer') {
        return {
            icon: Landmark,
            classes: 'bg-[#F5F3FF] text-[#6D28D9] border-[#EDE9FE]',
        };
    }
    return {
        icon: Wallet,
        classes: 'bg-[#FAF1E6] text-[#7C4E23] border-[#EEDCC7]',
    };
}

export default function TransactionsIndex({ period = 'today', search = '', transactions = [], periodSummary }) {
    const { auth } = usePage().props;
    const isOwner = auth?.user?.role === 'owner';

    const [searchInput, setSearchInput] = useState(search);
    const [methodFilter, setMethodFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedTxId, setSelectedTxId] = useState(transactions[0]?.id || null);
    const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

    useEffect(() => {
        setSearchInput(search);
    }, [search]);

    const filteredTransactions = useMemo(() => {
        return transactions.filter((tx) => {
            const matchMethod = methodFilter === 'all' || tx.payment_method === methodFilter;
            const matchStatus = statusFilter === 'all' || tx.status === statusFilter;
            return matchMethod && matchStatus;
        });
    }, [transactions, methodFilter, statusFilter]);

    const paymentBreakdown = useMemo(() => {
        let cashTotal = 0;
        let nonCashTotal = 0;
        for (const tx of transactions) {
            if (tx.status === 'void') {
                continue;
            }
            if (tx.payment_method === 'cash') {
                cashTotal += tx.total_amount;
            } else {
                nonCashTotal += tx.total_amount;
            }
        }
        return { cashTotal, nonCashTotal };
    }, [transactions]);

    useEffect(() => {
        if (filteredTransactions.length === 0) {
            setSelectedTxId(null);
            return;
        }
        const stillExists = filteredTransactions.some((tx) => tx.id === selectedTxId);
        if (!stillExists) {
            setSelectedTxId(filteredTransactions[0].id);
        }
    }, [filteredTransactions, selectedTxId]);

    const selectedTx = filteredTransactions.find((tx) => tx.id === selectedTxId) || null;
    const avgPerTx =
        periodSummary?.completed_count > 0
            ? Math.round((periodSummary?.total_revenue || 0) / periodSummary.completed_count)
            : 0;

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

    const handleClearSearch = () => {
        setSearchInput('');
        if (search) {
            applyFilter(period, '');
        }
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
                html: `<p style="margin-bottom:12px;">Transaksi <strong>${tx.invoice_number}</strong> sebesar <strong>${formatRupiah(tx.total_amount)}</strong> akan dibatalkan dan tidak dihitung dalam omzet.</p><p style="font-size:13px;color:#7C6350;">Masukkan password akun Pemilik untuk konfirmasi:</p>`,
                input: 'password',
                inputPlaceholder: 'Masukkan password Pemilik',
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
                        kasirSwal.showValidationMessage('Password Pemilik wajib diisi.');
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

    const renderDetailCard = (tx, isMobileSheet = false) => {
        if (!tx) {
            return (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD0BE] bg-white px-6 py-12 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FAF4EB] text-[#B58253]">
                        <ReceiptText className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <p className="mt-3 text-[14.5px] font-extrabold text-[#2B1C14]">Belum ada transaksi dipilih</p>
                    <p className="mt-1 max-w-[240px] text-[12.5px] text-[#7A6250]">
                        Klik salah satu transaksi di daftar untuk melihat rincian pesanan dan struk.
                    </p>
                </div>
            );
        }

        const isVoid = tx.status === 'void';
        const totalQty = tx.items.reduce((sum, item) => sum + item.qty, 0);
        const methodStyle = getMethodBadgeStyle(tx.payment_method);
        const MethodIcon = methodStyle.icon;

        return (
            <div
                key={tx.id}
                className={`animate-pos-item flex flex-col overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs ${
                    isMobileSheet ? '' : 'lg:max-h-[calc(100dvh-106px)]'
                }`}
            >
                {/* Header Detail Transaksi (Tetap di Atas) */}
                <div className="shrink-0 border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4">
                    <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                            <div
                                className={`truncate text-[16px] font-extrabold tabular-nums text-[#1A110B] ${
                                    isVoid ? 'line-through opacity-70' : ''
                                }`}
                            >
                                {tx.invoice_number}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] font-medium text-[#7A6250]">
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                    <Clock className="h-3.5 w-3.5 text-[#9B826E]" aria-hidden="true" />
                                    {tx.date_time_label}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <UtensilsCrossed className="h-3.5 w-3.5 text-[#9B826E]" aria-hidden="true" />
                                    {formatOrderType(tx.order_type)}
                                </span>
                            </div>
                            <div className="mt-1 inline-flex items-center gap-1 text-[12px] text-[#7A6250]">
                                <User className="h-3.5 w-3.5 text-[#9B826E]" aria-hidden="true" />
                                <span>Kasir:</span>
                                <strong className="font-bold text-[#2B1C14]">{tx.cashier_name}</strong>
                            </div>
                        </div>

                        <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                                isVoid ? 'bg-[#FEE2E2] text-[#B91C1C]' : 'bg-[#DCFCE7] text-[#15803D]'
                            }`}
                        >
                            {isVoid ? 'Batal (Void)' : 'Selesai'}
                        </span>
                    </div>
                </div>

                {/* Daftar Item Pesanan (Dapat Digulir Rapi Bila Banyak Item) */}
                <div className="sidebar-scroll flex-1 overflow-y-auto px-5 py-3.5">
                    <div className="mb-2.5 flex items-center justify-between">
                        <span className="text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                            Rincian Pesanan
                        </span>
                        <span className="rounded-full bg-[#F5ECE1] px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-[#6F451E]">
                            {totalQty} item
                        </span>
                    </div>

                    <div className="divide-y divide-[#F3EAE0]">
                        {tx.items.map((item) => (
                            <div key={item.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                                <div className="min-w-0">
                                    <div className="text-[13px] font-bold text-[#1A110B]">
                                        <span className="mr-1 inline-block rounded bg-[#FAF1E6] px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums text-[#8B5A2B]">
                                            {item.qty}x
                                        </span>
                                        <span>{item.name}</span>
                                    </div>
                                    <div className="mt-0.5 text-[11.5px] text-[#856D5B] tabular-nums">
                                        {formatRupiah(item.price)} / item
                                    </div>
                                    {item.notes && (
                                        <div className="mt-0.5 inline-block rounded-md bg-[#FAF4EC] px-2 py-0.5 text-[11px] font-medium text-[#7C4E23]">
                                            Catatan: {item.notes}
                                        </div>
                                    )}
                                </div>
                                <div className="shrink-0 text-[13px] font-extrabold tabular-nums text-[#1A110B]">
                                    {formatRupiah(item.subtotal)}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Ringkasan Pembayaran & Tombol Aksi (Selalu Terlihat Utuh di Bawah) */}
                <div className="shrink-0 border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4">
                    <div className="space-y-1.5 text-[12.5px] tabular-nums">
                        {tx.discount_amount > 0 && (
                            <>
                                <div className="flex justify-between text-[#6E5644]">
                                    <span>Subtotal</span>
                                    <span>{formatRupiah(tx.subtotal_amount)}</span>
                                </div>
                                <div className="flex justify-between font-bold text-[#15803D]">
                                    <span>
                                        {tx.discount_type === 'percent' ? `Diskon (${tx.discount_value}%)` : 'Diskon'}
                                    </span>
                                    <span>-{formatRupiah(tx.discount_amount)}</span>
                                </div>
                            </>
                        )}

                        <div className="flex items-baseline justify-between pt-0.5">
                            <span className="text-[13.5px] font-extrabold text-[#1A110B]">Total Tagihan</span>
                            <span className="text-[18px] font-extrabold text-[#8B5A2B]">
                                {formatRupiah(tx.total_amount)}
                            </span>
                        </div>

                        <div className="flex items-center justify-between pt-1 text-[#6E5644]">
                            <span>Metode Bayar</span>
                            <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${methodStyle.classes}`}
                            >
                                <MethodIcon className="h-3 w-3" aria-hidden="true" />
                                <span>{formatPaymentMethod(tx.payment_method)}</span>
                            </span>
                        </div>

                        {tx.payment_method === 'cash' && (
                            <div className="flex items-center justify-between text-[#6E5644]">
                                <span>Tunai {formatRupiah(tx.cash_received)}</span>
                                <span className="font-extrabold text-[#15803D]">
                                    Kembali {formatRupiah(tx.change_amount)}
                                </span>
                            </div>
                        )}

                        {tx.payment_method === 'transfer' && tx.payment_account_info && (
                            <div className="rounded-lg border border-[#E8DDD0] bg-white px-2.5 py-1.5 text-[11.5px] text-[#5C4433]">
                                Tujuan: <strong className="font-bold text-[#1A110B]">{tx.payment_account_info}</strong>
                            </div>
                        )}
                    </div>

                    {isVoid && (
                        <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-[11.5px] text-[#991B1B]">
                            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>
                                Dibatalkan oleh <strong>{tx.voided_by_name || 'Pemilik'}</strong>
                                {tx.voided_at_label ? ` pada ${tx.voided_at_label}` : ''}.
                            </span>
                        </div>
                    )}

                    <div className="mt-4 flex flex-col gap-2">
                        <Link
                            href={`/struk/${tx.id}`}
                            className="touch-target flex h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] text-[13px] font-extrabold text-white shadow-sm transition-all duration-200 hover:from-[#8B5A2B] hover:to-[#6F451E] active:scale-[0.99]"
                        >
                            <Printer className="h-4 w-4" aria-hidden="true" />
                            <span>Lihat / Cetak Struk 58 mm</span>
                        </Link>

                        {isOwner && !isVoid && (
                            <button
                                type="button"
                                onClick={() => handleVoidTransaction(tx)}
                                className="flex h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#FECACA] bg-white text-[12.5px] font-bold text-[#B91C1C] transition hover:bg-[#FEF2F2]"
                            >
                                <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Batalkan Transaksi (Void)</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    return (
        <AppLayout
            title="Riwayat Transaksi"
            breadcrumbLabel="Riwayat Transaksi"
            subtitle={
                isOwner
                    ? 'Pantau seluruh transaksi outlet, cetak ulang struk, dan kelola pembatalan'
                    : 'Daftar transaksi yang Anda catat pada periode terpilih'
            }
            headerActions={
                <div className="inline-flex rounded-xl border border-[#E5D9CA] bg-[#EFE7DD] p-1">
                    {PERIODS.map((p) => (
                        <button
                            key={p.key}
                            type="button"
                            onClick={() => applyFilter(p.key)}
                            className={`compact-control h-[34px] rounded-lg px-3.5 text-[12.5px] font-bold transition-all duration-200 ${
                                period === p.key
                                    ? 'bg-[#8B5A2B] text-white shadow-xs'
                                    : 'text-[#543D2C] hover:bg-white/70'
                            }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            }
        >
            <Head title="Riwayat Transaksi" />

            <div className="space-y-5">
                {/* Strip 4 Kartu Ringkasan Periode */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Omzet Bersih</span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                <Wallet className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2 text-[20px] font-extrabold tracking-tight tabular-nums text-[#1A110B] sm:text-[22px]">
                            {formatRupiah(periodSummary?.total_revenue || 0)}
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-medium text-[#856D5B] tabular-nums">
                            {avgPerTx > 0 ? `Rata-rata ${formatRupiah(avgPerTx)} / struk` : 'Belum ada omzet'}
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
                            {periodSummary?.completed_count || 0}
                            <span className="ml-1 text-[13px] font-bold text-[#7A6250]">transaksi</span>
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-medium text-[#856D5B]">
                            Tercatat sah pada periode ini
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Tunai vs Non-Tunai</span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                                <CreditCard className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2 space-y-0.5 text-[12.5px] font-bold tabular-nums">
                            <div className="flex items-center justify-between text-[#1A110B]">
                                <span className="font-medium text-[#7A6250]">Tunai</span>
                                <span>{formatRupiah(paymentBreakdown.cashTotal)}</span>
                            </div>
                            <div className="flex items-center justify-between text-[#1D4ED8]">
                                <span className="font-medium text-[#7A6250]">QRIS / Transfer</span>
                                <span>{formatRupiah(paymentBreakdown.nonCashTotal)}</span>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Dibatalkan (Void)</span>
                            <span
                                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                                    (periodSummary?.void_count || 0) > 0
                                        ? 'bg-[#FEF2F2] text-[#DC2626]'
                                        : 'bg-[#F5EFE8] text-[#8D735F]'
                                }`}
                            >
                                <Ban className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div
                            className={`mt-2 text-[20px] font-extrabold tracking-tight tabular-nums sm:text-[22px] ${
                                (periodSummary?.void_count || 0) > 0 ? 'text-[#B91C1C]' : 'text-[#1A110B]'
                            }`}
                        >
                            {periodSummary?.void_count || 0}
                            <span className="ml-1 text-[13px] font-bold text-[#7A6250]">transaksi</span>
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-medium text-[#856D5B]">
                            Tidak dihitung ke omzet
                        </div>
                    </div>
                </div>

                {/* Toolbar Pencarian & Filter Cepat */}
                <div className="rounded-2xl border border-[#E5D9CA] bg-white p-3.5 shadow-2xs sm:p-4">
                    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                        <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 xl:max-w-[380px]">
                            <div className="relative flex-1">
                                <Search
                                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8D735F]"
                                    aria-hidden="true"
                                />
                                <input
                                    type="text"
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    placeholder="Cari nomor invoice..."
                                    className="h-[42px] w-full rounded-xl border border-[#E2D4C4] bg-[#FCF9F5] pr-9 pl-10 text-[13.5px] text-[#1A110B] placeholder-[#9A8472] transition outline-none focus:border-[#8B5A2B] focus:bg-white focus:ring-2 focus:ring-[#8B5A2B]/12"
                                />
                                {searchInput && (
                                    <button
                                        type="button"
                                        onClick={handleClearSearch}
                                        aria-label="Hapus pencarian"
                                        className="compact-control absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#8D735F] hover:bg-[#EFE6DC] hover:text-[#1A110B]"
                                    >
                                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                                    </button>
                                )}
                            </div>
                            <button
                                type="submit"
                                className="compact-control h-[42px] rounded-xl bg-[#8B5A2B] px-4 text-[13px] font-extrabold text-white shadow-2xs transition hover:bg-[#70461E]"
                            >
                                Cari
                            </button>
                        </form>

                        {/* Filter Metode Pembayaran & Status */}
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                                {METHOD_FILTERS.map((m) => (
                                    <button
                                        key={m.key}
                                        type="button"
                                        onClick={() => setMethodFilter(m.key)}
                                        className={`compact-control h-[34px] rounded-full px-3 text-[12px] font-bold transition-all ${
                                            methodFilter === m.key
                                                ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                                : 'border border-[#E5D9CA] bg-[#FCF9F5] text-[#4A3425] hover:bg-[#F5ECE1]'
                                        }`}
                                    >
                                        {m.label}
                                    </button>
                                ))}
                            </div>

                            <span className="hidden h-5 w-px bg-[#E5D9CA] sm:inline-block" aria-hidden="true" />

                            <div className="inline-flex rounded-full border border-[#E5D9CA] bg-[#FCF9F5] p-0.5">
                                {STATUS_FILTERS.map((s) => (
                                    <button
                                        key={s.key}
                                        type="button"
                                        onClick={() => setStatusFilter(s.key)}
                                        className={`compact-control h-[28px] rounded-full px-2.5 text-[11.5px] font-bold transition-all ${
                                            statusFilter === s.key
                                                ? 'bg-[#2B1C14] text-white'
                                                : 'text-[#6E5644] hover:text-[#1A110B]'
                                        }`}
                                    >
                                        {s.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Daftar Transaksi + Panel Detail Sticky (items-start: Zero Dead Space!) */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
                    {/* Kolom Kiri: Daftar Transaksi */}
                    <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs lg:col-span-7 xl:col-span-8">
                        <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-3.5">
                            <h2 className="text-[14.5px] font-extrabold text-[#1A110B]">Daftar Transaksi</h2>
                            <span className="rounded-full bg-[#F4ECE2] px-2.5 py-0.5 text-[11.5px] font-bold tabular-nums text-[#6F451E]">
                                {filteredTransactions.length} transaksi
                            </span>
                        </div>

                        {filteredTransactions.length === 0 ? (
                            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FAF4EB] text-[#B58253]">
                                    <ReceiptText className="h-6 w-6" aria-hidden="true" />
                                </div>
                                <p className="mt-3 text-[15px] font-extrabold text-[#1A110B]">
                                    Tidak ada transaksi ditemukan
                                </p>
                                <p className="mt-1 max-w-[320px] text-[12.5px] text-[#7A6250]">
                                    Coba ubah periode, metode pembayaran, atau hapus kata kunci pencarian.
                                </p>
                                {(methodFilter !== 'all' || statusFilter !== 'all' || search) && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMethodFilter('all');
                                            setStatusFilter('all');
                                            handleClearSearch();
                                        }}
                                        className="compact-control mt-4 h-[38px] rounded-xl border border-[#DFD1C2] bg-[#FAF6F0] px-4 text-[12.5px] font-bold text-[#4A3425] hover:bg-[#F2E9DD]"
                                    >
                                        Reset Semua Filter
                                    </button>
                                )}
                            </div>
                        ) : (
                            <>
                                {/* Daftar Kartu untuk HP */}
                                <div className="space-y-2.5 p-3.5 md:hidden">
                                    {filteredTransactions.map((tx) => {
                                        const isVoid = tx.status === 'void';
                                        const isSelected = selectedTxId === tx.id;
                                        const methodStyle = getMethodBadgeStyle(tx.payment_method);
                                        const MethodIcon = methodStyle.icon;
                                        return (
                                            <button
                                                key={tx.id}
                                                type="button"
                                                onClick={() => selectTransaction(tx)}
                                                className={`w-full rounded-xl border p-3.5 text-left transition-all active:scale-[0.99] ${
                                                    isSelected
                                                        ? 'border-[#8B5A2B] bg-[#FFFBF6] ring-1 ring-[#8B5A2B]/20'
                                                        : 'border-[#EAE0D5] bg-[#FCF9F5] hover:border-[#C7A27E]'
                                                } ${isVoid ? 'opacity-70' : ''}`}
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <div
                                                            className={`truncate text-[14px] font-extrabold tabular-nums text-[#1A110B] ${
                                                                isVoid ? 'line-through' : ''
                                                            }`}
                                                        >
                                                            {tx.invoice_number}
                                                        </div>
                                                        <div className="mt-0.5 text-[11.5px] text-[#7A6250]">
                                                            {tx.date_time_label} · {tx.cashier_name}
                                                        </div>
                                                    </div>
                                                    <span
                                                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${
                                                            isVoid
                                                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                                                : 'bg-[#DCFCE7] text-[#15803D]'
                                                        }`}
                                                    >
                                                        {isVoid ? 'Batal' : 'Selesai'}
                                                    </span>
                                                </div>
                                                <div className="mt-2.5 flex items-center justify-between gap-2">
                                                    <span
                                                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${methodStyle.classes}`}
                                                    >
                                                        <MethodIcon className="h-3 w-3" aria-hidden="true" />
                                                        <span>{formatPaymentMethod(tx.payment_method)}</span>
                                                    </span>
                                                    <span className="text-[15px] font-extrabold tabular-nums text-[#8B5A2B]">
                                                        {formatRupiah(tx.total_amount)}
                                                    </span>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Tabel Rapi untuk Tablet & Desktop */}
                                <div
                                    role="region"
                                    aria-label="Tabel riwayat transaksi"
                                    tabIndex={0}
                                    className="hidden overflow-x-auto md:block"
                                >
                                    <table className="w-full min-w-[580px] border-collapse text-left text-[13px]">
                                        <thead>
                                            <tr className="border-b border-[#EFE6DC] bg-white text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                                <th className="py-3 pr-3 pl-5">Invoice & Waktu</th>
                                                <th className="py-3 pr-3">Ringkasan Pesanan</th>
                                                <th className="py-3 pr-3">Metode</th>
                                                <th className="py-3 pr-3 text-right">Total</th>
                                                <th className="py-3 pr-5 text-right">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#F3EAE0]">
                                            {filteredTransactions.map((tx) => {
                                                const isVoid = tx.status === 'void';
                                                const isSelected = selectedTxId === tx.id;
                                                const methodStyle = getMethodBadgeStyle(tx.payment_method);
                                                const MethodIcon = methodStyle.icon;
                                                const itemPreview =
                                                    tx.items
                                                        .slice(0, 2)
                                                        .map((i) => `${i.qty}x ${i.name}`)
                                                        .join(', ') +
                                                    (tx.items.length > 2 ? ` +${tx.items.length - 2} menu` : '');

                                                return (
                                                    <tr
                                                        key={tx.id}
                                                        onClick={() => setSelectedTxId(tx.id)}
                                                        className={`cursor-pointer transition-colors duration-150 ${
                                                            isSelected
                                                                ? 'bg-[#FAF2E8] shadow-[inset_4px_0_0_0_#8B5A2B]'
                                                                : 'hover:bg-[#FCF9F5]'
                                                        } ${isVoid ? 'opacity-65' : ''}`}
                                                    >
                                                        <td className="py-3.5 pr-3 pl-5">
                                                            <div
                                                                className={`font-extrabold tabular-nums text-[#1A110B] ${
                                                                    isVoid ? 'line-through' : ''
                                                                }`}
                                                            >
                                                                {tx.invoice_number}
                                                            </div>
                                                            <div className="mt-0.5 text-[11.5px] text-[#7A6250] tabular-nums">
                                                                {tx.date_time_label} · {tx.cashier_name}
                                                            </div>
                                                        </td>
                                                        <td className="max-w-[240px] py-3.5 pr-3">
                                                            <div className="truncate font-medium text-[#3D271A]">
                                                                {itemPreview}
                                                            </div>
                                                            <div className="mt-0.5 text-[11px] text-[#856D5B]">
                                                                {formatOrderType(tx.order_type)}
                                                            </div>
                                                        </td>
                                                        <td className="py-3.5 pr-3">
                                                            <span
                                                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${methodStyle.classes}`}
                                                            >
                                                                <MethodIcon className="h-3 w-3" aria-hidden="true" />
                                                                <span>{formatPaymentMethod(tx.payment_method)}</span>
                                                            </span>
                                                        </td>
                                                        <td className="py-3.5 pr-3 text-right font-extrabold tabular-nums text-[#1A110B]">
                                                            {formatRupiah(tx.total_amount)}
                                                        </td>
                                                        <td className="py-3.5 pr-5 text-right">
                                                            <div className="inline-flex items-center gap-1.5">
                                                                <span
                                                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                                                                        isVoid
                                                                            ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                                                            : 'bg-[#DCFCE7] text-[#15803D]'
                                                                    }`}
                                                                >
                                                                    {isVoid ? 'Batal' : 'Selesai'}
                                                                </span>
                                                                <ChevronRight
                                                                    className={`h-4 w-4 transition-transform ${
                                                                        isSelected
                                                                            ? 'translate-x-0.5 text-[#8B5A2B]'
                                                                            : 'text-[#C8B8A8]'
                                                                    }`}
                                                                    aria-hidden="true"
                                                                />
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}
                    </section>

                    {/* Kolom Kanan: Panel Detail Sticky (Desktop) */}
                    <aside className="hidden lg:sticky lg:top-[84px] lg:col-span-5 lg:block xl:col-span-4">
                        {renderDetailCard(selectedTx, false)}
                    </aside>
                </div>
            </div>

            {/* Laci Detail Slide-Up untuk Layar HP / Tablet */}
            {mobileDetailOpen && selectedTx && (
                <div
                    className="animate-pos-fade fixed inset-0 z-50 flex items-end justify-center bg-[#1A110B]/50 p-0 backdrop-blur-[2px] lg:hidden"
                    onClick={() => setMobileDetailOpen(false)}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Detail Transaksi"
                >
                    <div
                        className="animate-pos-sheet relative flex max-h-[90dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-3xl bg-[#F7F3EE] p-4 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="mb-2 flex justify-center">
                            <span className="h-1 w-10 rounded-full bg-[#D8C8B6]" aria-hidden="true" />
                        </div>
                        <div className="mb-3 flex items-center justify-between px-1">
                            <span className="text-[14.5px] font-extrabold text-[#1A110B]">Detail Transaksi</span>
                            <button
                                type="button"
                                onClick={() => setMobileDetailOpen(false)}
                                aria-label="Tutup detail transaksi"
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#4A3222] shadow-2xs"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>
                        <div className="overflow-y-auto">{renderDetailCard(selectedTx, true)}</div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
