import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    Banknote,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    CreditCard,
    Eye,
    History,
    MonitorSmartphone,
    PlayCircle,
    ReceiptText,
    StopCircle,
    TrendingDown,
    TrendingUp,
    UserCheck,
    Users,
    Wallet,
    X,
} from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import { formatRupiah } from '../../utils/format';

const OPENING_PRESETS = [0, 100000, 200000, 300000, 500000];

const PERIOD_OPTIONS = [
    { key: 'today', label: 'Hari Ini' },
    { key: '7days', label: '7 Hari' },
    { key: 'month', label: 'Bulan Ini' },
    { key: 'all', label: 'Semua' },
];

const PER_PAGE_OPTIONS = [5, 10, 25];

function formatThousands(rawDigits) {
    if (rawDigits === '' || rawDigits === null || rawDigits === undefined) {
        return '';
    }
    const num = Number(rawDigits);
    if (!Number.isFinite(num)) {
        return '';
    }
    return new Intl.NumberFormat('id-ID').format(num);
}

function formatSignedRupiah(value) {
    const num = Number(value) || 0;
    if (num === 0) {
        return 'Rp0';
    }
    const prefix = num > 0 ? '+' : '-';
    return `${prefix}${formatRupiah(Math.abs(num))}`;
}

function buildPageItems(currentPage, lastPage) {
    if (lastPage <= 7) {
        return Array.from({ length: lastPage }, (_, i) => i + 1);
    }

    const pages = [1];
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(lastPage - 1, currentPage + 1);

    if (start > 2) {
        pages.push('ellipsis-left');
    }
    for (let p = start; p <= end; p += 1) {
        pages.push(p);
    }
    if (end < lastPage - 1) {
        pages.push('ellipsis-right');
    }
    pages.push(lastPage);

    return pages;
}

function DifferenceBadge({ difference }) {
    const diff = Number(difference) || 0;

    if (diff === 0) {
        return (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D] tabular-nums">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                <span>Pas</span>
            </span>
        );
    }

    if (diff > 0) {
        return (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#BAE6FD] bg-[#F0F9FF] px-2.5 py-0.5 text-[11px] font-bold text-[#0369A1] tabular-nums">
                <TrendingUp className="h-3 w-3" aria-hidden="true" />
                <span>Lebih {formatRupiah(diff)}</span>
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-bold text-[#B91C1C] tabular-nums">
            <TrendingDown className="h-3 w-3" aria-hidden="true" />
            <span>Kurang {formatRupiah(Math.abs(diff))}</span>
        </span>
    );
}

export default function ShiftsIndex({
    activeShift = null,
    otherOpenShifts = [],
    summary = {
        closed_count: 0,
        total_sales: 0,
        exact_count: 0,
        short_count: 0,
        over_count: 0,
        net_difference: 0,
    },
    history = { data: [], current_page: 1, last_page: 1, per_page: 5, total: 0, from: 0, to: 0 },
    operators = [],
    filters = { period: 'month', cashier_id: 'all', per_page: 5 },
}) {
    const { auth } = usePage().props;
    const isOwner = auth?.user?.role === 'owner';

    const [openModalVisible, setOpenModalVisible] = useState(false);
    const [closingShiftTarget, setClosingShiftTarget] = useState(null);
    const [detailShift, setDetailShift] = useState(null);

    const openForm = useForm({
        opening_cash: '200000',
        opening_notes: '',
    });

    const closeForm = useForm({
        actual_cash: '',
        closing_notes: '',
    });

    // Tutup modal dengan tombol Escape
    useEffect(() => {
        if (!openModalVisible && !closingShiftTarget && !detailShift) {
            return undefined;
        }
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                setOpenModalVisible(false);
                setClosingShiftTarget(null);
                setDetailShift(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [openModalVisible, closingShiftTarget, detailShift]);

    const applyFilter = (nextParams = {}) => {
        const merged = {
            periode: nextParams.period ?? filters.period ?? 'month',
            per_halaman: nextParams.per_page ?? filters.per_page ?? 5,
            page: nextParams.page ?? 1,
        };

        if (isOwner) {
            merged.kasir = nextParams.cashier_id ?? filters.cashier_id ?? 'all';
        }

        router.get('/shift', merged, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleOpenModalTrigger = () => {
        openForm.setData({
            opening_cash: '200000',
            opening_notes: '',
        });
        openForm.clearErrors();
        setOpenModalVisible(true);
    };

    const handleSubmitOpenShift = (e) => {
        e.preventDefault();
        openForm.transform((data) => ({
            opening_cash: data.opening_cash === '' ? 0 : Number(data.opening_cash),
            opening_notes: data.opening_notes,
        }));
        openForm.post('/shift/buka', {
            preserveScroll: true,
            onSuccess: () => {
                setOpenModalVisible(false);
                openForm.reset();
            },
        });
    };

    const handleCloseModalTrigger = (shiftObj) => {
        setClosingShiftTarget(shiftObj);
        closeForm.setData({
            actual_cash: '',
            closing_notes: '',
        });
        closeForm.clearErrors();
    };

    const handleSubmitCloseShift = (e) => {
        e.preventDefault();
        if (!closingShiftTarget) {
            return;
        }
        closeForm.transform((data) => ({
            actual_cash: data.actual_cash === '' ? 0 : Number(data.actual_cash),
            closing_notes: data.closing_notes,
        }));
        closeForm.post(`/shift/${closingShiftTarget.id}/tutup`, {
            preserveScroll: true,
            onSuccess: () => {
                setClosingShiftTarget(null);
                closeForm.reset();
            },
        });
    };

    const liveClosePreview = useMemo(() => {
        if (!closingShiftTarget) {
            return null;
        }
        const expected = Number(closingShiftTarget.expected_cash) || 0;
        const hasInput = closeForm.data.actual_cash !== '';
        const actual = hasInput ? Number(closeForm.data.actual_cash) || 0 : 0;
        const diff = actual - expected;

        return { expected, actual, diff, hasInput };
    }, [closingShiftTarget, closeForm.data.actual_cash]);

    const pageItems = useMemo(
        () => buildPageItems(history.current_page || 1, history.last_page || 1),
        [history.current_page, history.last_page],
    );

    const exactPct =
        summary.closed_count > 0 ? Math.round((summary.exact_count / summary.closed_count) * 100) : 0;

    return (
        <AppLayout
            title="Shift Kasir"
            breadcrumbLabel="Shift Kasir"
            subtitle="Buka shift dengan modal awal, pantau arus kas berjalan, dan hitung selisih laci saat tutup shift"
            headerActions={
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href="/kasir"
                        className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-3.5 text-[12.5px] font-bold text-[#4A3222] shadow-2xs transition hover:border-[#C7A27E] hover:bg-[#FAF1E6]"
                    >
                        <MonitorSmartphone className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                        <span className="hidden sm:inline">Layar Kasir</span>
                        <span className="sm:hidden">Kasir</span>
                    </Link>

                    {activeShift ? (
                        <button
                            type="button"
                            onClick={() => handleCloseModalTrigger(activeShift)}
                            className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-bold text-white shadow-sm transition hover:bg-[#734821]"
                        >
                            <StopCircle className="h-4 w-4" aria-hidden="true" />
                            <span>Tutup Shift</span>
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handleOpenModalTrigger}
                            className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-bold text-white shadow-sm transition hover:bg-[#734821]"
                        >
                            <PlayCircle className="h-4 w-4" aria-hidden="true" />
                            <span>Buka Shift Baru</span>
                        </button>
                    )}
                </div>
            }
        >
            <Head title="Shift Kasir" />

            <div className="space-y-5">
                {/* 1. KARTU STATUS SHIFT AKTIF PENGGUNA */}
                {activeShift ? (
                    <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                        {/* Strip Status Atas */}
                        <div className="flex flex-col gap-3 border-b border-[#EFE6DC] bg-[#FCF8F2] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]">
                                    <Clock className="h-5 w-5" aria-hidden="true" />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-[16px] font-extrabold text-[#1A110B]">
                                            Shift Anda Sedang Berjalan
                                        </h2>
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-extrabold text-[#15803D]">
                                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#16A34A]" />
                                            <span>Aktif</span>
                                        </span>
                                    </div>
                                    <p className="mt-0.5 text-[12.5px] font-medium text-[#6E5644]">
                                        Dibuka oleh <strong className="font-bold text-[#2D1D13]">{activeShift.user_name}</strong>{' '}
                                        pada <span className="tabular-nums">{activeShift.opened_at_label}</span> · Durasi{' '}
                                        <span className="font-bold text-[#4A3222]">{activeShift.duration_label}</span>
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => handleCloseModalTrigger(activeShift)}
                                className="touch-target inline-flex h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#8B5A2B] px-4 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#734821]"
                            >
                                <StopCircle className="h-4 w-4" aria-hidden="true" />
                                <span>Tutup Shift &amp; Hitung Kas</span>
                            </button>
                        </div>

                        {/* 4 Metrik Arus Kas Shift Berjalan */}
                        <div className="grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2 xl:grid-cols-4">
                            <div className="rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                        Modal Kas Awal
                                    </span>
                                    <Wallet className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                </div>
                                <div className="mt-2 text-[22px] font-extrabold text-[#1A110B] tabular-nums">
                                    {formatRupiah(activeShift.opening_cash)}
                                </div>
                                <div className="mt-1 text-[11.5px] font-medium text-[#7A6250]">
                                    Uang modal laci saat buka
                                </div>
                            </div>

                            <div className="rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                        Penerimaan Tunai
                                    </span>
                                    <Banknote className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                                </div>
                                <div className="mt-2 text-[22px] font-extrabold text-[#1A110B] tabular-nums">
                                    {formatRupiah(activeShift.cash_sales)}
                                </div>
                                <div className="mt-1 text-[11.5px] font-medium text-[#7A6250]">
                                    Masuk ke laci kasir
                                </div>
                            </div>

                            <div className="rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                        Non-Tunai (QRIS &amp; TF)
                                    </span>
                                    <CreditCard className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                                </div>
                                <div className="mt-2 text-[22px] font-extrabold text-[#1A110B] tabular-nums">
                                    {formatRupiah(activeShift.non_cash_sales)}
                                </div>
                                <div className="mt-1 text-[11.5px] font-medium text-[#7A6250] tabular-nums">
                                    QRIS {formatRupiah(activeShift.qris_sales)} · TF {formatRupiah(activeShift.transfer_sales)}
                                </div>
                            </div>

                            <div className="rounded-xl border border-[#D8BE9F] bg-[#FAF1E6] p-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-extrabold tracking-wider text-[#7C4E23] uppercase">
                                        Kas Seharusnya di Laci
                                    </span>
                                    <CheckCircle2 className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                </div>
                                <div className="mt-2 text-[22px] font-extrabold text-[#1A110B] tabular-nums">
                                    {formatRupiah(activeShift.expected_cash)}
                                </div>
                                <div className="mt-1 text-[11.5px] font-semibold text-[#7C4E23]">
                                    Modal Awal + Penerimaan Tunai
                                </div>
                            </div>
                        </div>

                        {/* Bar Ringkasan Aktivitas Shift */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-3 text-[12px]">
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 font-semibold text-[#5C4433]">
                                <span className="inline-flex items-center gap-1.5 tabular-nums">
                                    <ReceiptText className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                    Total Penjualan:{' '}
                                    <strong className="font-extrabold text-[#1A110B]">
                                        {formatRupiah(activeShift.total_sales)}
                                    </strong>{' '}
                                    ({activeShift.total_transactions} struk)
                                </span>
                                {activeShift.debt_sales > 0 && (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-bold text-[#92400E] tabular-nums">
                                        Kasbon Belum Lunas: {formatRupiah(activeShift.debt_sales)}
                                    </span>
                                )}
                                {activeShift.void_count > 0 && (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-bold text-[#B91C1C] tabular-nums">
                                        Void: {activeShift.void_count} struk
                                    </span>
                                )}
                            </div>

                            {activeShift.opening_notes && (
                                <div className="max-w-full truncate text-[12px] font-medium text-[#7A6250]">
                                    Catatan buka: <span className="text-[#3C2B20]">{activeShift.opening_notes}</span>
                                </div>
                            )}
                        </div>
                    </section>
                ) : (
                    <section className="rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs sm:p-6">
                        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                            <div className="flex items-start gap-3.5">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#EEDCC7] bg-[#FAF1E6] text-[#8B5A2B]">
                                    <Wallet className="h-6 w-6" aria-hidden="true" />
                                </div>
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-[16.5px] font-extrabold text-[#1A110B]">
                                            Belum Ada Shift Aktif
                                        </h2>
                                        <span className="rounded-full border border-[#E5D9CA] bg-[#FAF6F0] px-2.5 py-0.5 text-[11px] font-bold text-[#7A6250]">
                                            Siap Dibuka
                                        </span>
                                    </div>
                                    <p className="mt-1 max-w-[620px] text-[13px] leading-relaxed text-[#6E5644]">
                                        Buka shift sebelum melayani pelanggan dengan mencatat modal awal di laci. Di akhir
                                        jam kerja, sistem menghitung kas yang seharusnya ada dan langsung mendeteksi jika
                                        ada selisih.
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleOpenModalTrigger}
                                className="touch-target inline-flex h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#8B5A2B] px-5 text-[13.5px] font-bold text-white shadow-sm transition hover:bg-[#734821]"
                            >
                                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                                <span>Buka Shift Sekarang</span>
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>
                    </section>
                )}

                {/* 2. SHIFT KASIR LAIN YANG SEDANG BERJALAN (KHUSUS OWNER) */}
                {isOwner && otherOpenShifts.length > 0 && (
                    <section className="rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs">
                        <div className="mb-3.5 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <Users className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                <h3 className="text-[14.5px] font-extrabold text-[#1A110B]">
                                    Shift Kasir Lain yang Sedang Berjalan ({otherOpenShifts.length})
                                </h3>
                            </div>
                            <span className="text-[12px] font-medium text-[#7A6250]">
                                Pemilik dapat menutup shift kasir bila diperlukan
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            {otherOpenShifts.map((shift) => (
                                <div
                                    key={shift.id}
                                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-4 sm:flex-row sm:items-center"
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="truncate text-[14px] font-extrabold text-[#1A110B]">
                                                {shift.user_name}
                                            </span>
                                            <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-[10.5px] font-bold text-[#15803D]">
                                                <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                                                <span>Aktif</span>
                                            </span>
                                        </div>
                                        <div className="mt-1 text-[12px] text-[#6E5644] tabular-nums">
                                            Mulai {shift.opened_at_label} · {shift.total_transactions} transaksi
                                        </div>
                                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-semibold text-[#3C2B20] tabular-nums">
                                            <span>Modal: {formatRupiah(shift.opening_cash)}</span>
                                            <span>·</span>
                                            <span className="text-[#8B5A2B]">
                                                Kas Laci: {formatRupiah(shift.expected_cash)}
                                            </span>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => handleCloseModalTrigger(shift)}
                                        className="compact-control inline-flex h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#DECBB6] bg-white px-3.5 text-[12.5px] font-bold text-[#7C4E23] transition hover:bg-[#8B5A2B] hover:text-white"
                                    >
                                        <StopCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Tutup Shift</span>
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* 3. RINGKASAN 4 KPI RIWAYAT SHIFT (SERAGAM PUTIH BERSIH) */}
                <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                Shift Selesai
                            </span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EEDCC7] bg-[#FAF1E6] text-[#8B5A2B]">
                                <History className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2.5 text-[24px] font-extrabold text-[#1A110B] tabular-nums">
                            {summary.closed_count}
                        </div>
                        <div className="mt-1 text-[12px] font-medium text-[#7A6250]">
                            Sesuai filter periode aktif
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                Total Penjualan Shift
                            </span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCFCE7] bg-[#F0FDF4] text-[#15803D]">
                                <Banknote className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2.5 text-[24px] font-extrabold text-[#1A110B] tabular-nums">
                            {formatRupiah(summary.total_sales)}
                        </div>
                        <div className="mt-1 text-[12px] font-medium text-[#7A6250]">
                            Tunai, QRIS, dan Transfer
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                Shift Kas Pas
                            </span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DBEAFE] bg-[#EFF6FF] text-[#1D4ED8]">
                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2.5 flex items-baseline gap-2">
                            <span className="text-[24px] font-extrabold text-[#1A110B] tabular-nums">
                                {summary.exact_count}
                            </span>
                            <span className="text-[12.5px] font-bold text-[#15803D] tabular-nums">
                                ({exactPct}%)
                            </span>
                        </div>
                        <div className="mt-1 text-[12px] font-medium text-[#7A6250] tabular-nums">
                            Kurang: {summary.short_count} · Lebih: {summary.over_count}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                Akumulasi Selisih Kas
                            </span>
                            <span
                                className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                                    summary.net_difference < 0
                                        ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                                        : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                                }`}
                            >
                                {summary.net_difference < 0 ? (
                                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                                ) : (
                                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                                )}
                            </span>
                        </div>
                        <div
                            className={`mt-2.5 text-[24px] font-extrabold tabular-nums ${
                                summary.net_difference < 0
                                    ? 'text-[#B91C1C]'
                                    : summary.net_difference > 0
                                      ? 'text-[#0369A1]'
                                      : 'text-[#15803D]'
                            }`}
                        >
                            {formatSignedRupiah(summary.net_difference)}
                        </div>
                        <div className="mt-1 text-[12px] font-medium text-[#7A6250]">
                            {summary.net_difference === 0
                                ? 'Semua kas laci seimbang'
                                : summary.net_difference > 0
                                  ? 'Total fisik melebihi catatan'
                                  : 'Total fisik kurang dari catatan'}
                        </div>
                    </div>
                </section>

                {/* 4. RIWAYAT SHIFT SELESAI + FILTER + PAGINASI */}
                <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                    {/* Bar Filter */}
                    <div className="flex flex-col gap-3 border-b border-[#EFE6DC] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h3 className="text-[15.5px] font-extrabold text-[#1A110B]">
                                Riwayat Penutupan Shift
                            </h3>
                            <p className="mt-0.5 text-[12.5px] text-[#7A6250]">
                                {isOwner
                                    ? 'Rekap seluruh shift kasir yang sudah ditutup beserta selisih kas laci'
                                    : 'Riwayat shift pribadi Anda yang telah ditutup'}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            {/* Tab Periode */}
                            <div className="inline-flex rounded-xl border border-[#E5D9CA] bg-[#FAF6F0] p-1">
                                {PERIOD_OPTIONS.map((opt) => {
                                    const active = filters.period === opt.key;
                                    return (
                                        <button
                                            key={opt.key}
                                            type="button"
                                            onClick={() => applyFilter({ period: opt.key, page: 1 })}
                                            className={`compact-control rounded-lg px-3 py-1.5 text-[12px] font-bold transition ${
                                                active
                                                    ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                                    : 'text-[#5C4433] hover:text-[#1A110B]'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Filter Kasir (Khusus Owner) */}
                            {isOwner && operators.length > 1 && (
                                <select
                                    value={filters.cashier_id || 'all'}
                                    onChange={(e) => applyFilter({ cashier_id: e.target.value, page: 1 })}
                                    aria-label="Filter operator shift"
                                    className="compact-control h-[38px] rounded-xl border border-[#DFD1C2] bg-white px-3 text-[12.5px] font-bold text-[#3C2B20] focus:border-[#8B5A2B] focus:outline-none"
                                >
                                    <option value="all">Semua Operator</option>
                                    {operators.map((op) => (
                                        <option key={op.id} value={op.id}>
                                            {op.name} ({op.role_label})
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>
                    </div>

                    {/* Tabel Desktop / Kartu HP */}
                    {history.data.length === 0 ? (
                        <div className="px-5 py-12 text-center">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#EEDCC7] bg-[#FAF1E6] text-[#8B5A2B]">
                                <History className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <h4 className="mt-3 text-[14.5px] font-extrabold text-[#1A110B]">
                                Belum ada riwayat shift selesai
                            </h4>
                            <p className="mx-auto mt-1 max-w-[400px] text-[12.5px] text-[#7A6250]">
                                Riwayat akan tercatat otomatis setiap kali kasir atau pemilik menyelesaikan penutupan
                                shift pada periode ini.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Tampilan Tabel untuk Tablet & Desktop */}
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="border-b border-[#EFE6DC] bg-[#FCF9F5] text-[11px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                            <th className="px-5 py-3">Waktu &amp; Durasi</th>
                                            <th className="px-4 py-3">Operator</th>
                                            <th className="px-4 py-3 text-right">Modal Awal</th>
                                            <th className="px-4 py-3 text-right">Penjualan</th>
                                            <th className="px-4 py-3 text-right">Kas Seharusnya</th>
                                            <th className="px-4 py-3 text-right">Kas Fisik</th>
                                            <th className="px-4 py-3 text-center">Selisih</th>
                                            <th className="px-5 py-3 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#F3ECE3] text-[13px]">
                                        {history.data.map((row) => (
                                            <tr
                                                key={row.id}
                                                className="transition hover:bg-[#FCF9F5]"
                                            >
                                                <td className="px-5 py-3.5">
                                                    <div className="font-bold text-[#1A110B] tabular-nums">
                                                        {row.opened_date_label}
                                                    </div>
                                                    <div className="mt-0.5 text-[11.5px] font-medium text-[#7A6250] tabular-nums">
                                                        {row.opened_time_only} – {row.closed_time_only} · {row.duration_label}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <div className="font-bold text-[#1A110B]">{row.user_name}</div>
                                                    <div className="mt-0.5 text-[11.5px] font-medium text-[#7A6250]">
                                                        {row.total_transactions} transaksi
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5 text-right font-semibold text-[#4A3222] tabular-nums">
                                                    {formatRupiah(row.opening_cash)}
                                                </td>
                                                <td className="px-4 py-3.5 text-right font-bold text-[#1A110B] tabular-nums">
                                                    {formatRupiah(row.total_sales)}
                                                </td>
                                                <td className="px-4 py-3.5 text-right font-semibold text-[#4A3222] tabular-nums">
                                                    {formatRupiah(row.expected_cash)}
                                                </td>
                                                <td className="px-4 py-3.5 text-right font-extrabold text-[#1A110B] tabular-nums">
                                                    {formatRupiah(row.actual_cash)}
                                                </td>
                                                <td className="px-4 py-3.5 text-center">
                                                    <DifferenceBadge difference={row.cash_difference} />
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => setDetailShift(row)}
                                                        className="compact-control inline-flex h-[34px] items-center gap-1.5 rounded-lg border border-[#E5D9CA] bg-white px-3 text-[12px] font-bold text-[#4A3222] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6] hover:text-[#8B5A2B]"
                                                    >
                                                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                        <span>Detail</span>
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Tampilan Kartu Adaptif untuk HP */}
                            <div className="divide-y divide-[#F0E7DC] md:hidden">
                                {history.data.map((row) => (
                                    <div key={row.id} className="space-y-2.5 p-4">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="text-[13.5px] font-extrabold text-[#1A110B]">
                                                    {row.user_name}
                                                </div>
                                                <div className="mt-0.5 text-[11.5px] font-medium text-[#7A6250] tabular-nums">
                                                    {row.opened_date_label} · {row.opened_time_only} – {row.closed_time_only}
                                                </div>
                                            </div>
                                            <DifferenceBadge difference={row.cash_difference} />
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-3 text-[12px] tabular-nums">
                                            <div>
                                                <div className="text-[10.5px] font-bold text-[#7A6250] uppercase">
                                                    Kas Seharusnya
                                                </div>
                                                <div className="mt-0.5 font-bold text-[#1A110B]">
                                                    {formatRupiah(row.expected_cash)}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-[10.5px] font-bold text-[#7A6250] uppercase">
                                                    Kas Fisik
                                                </div>
                                                <div className="mt-0.5 font-extrabold text-[#1A110B]">
                                                    {formatRupiah(row.actual_cash)}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between pt-0.5 text-[12px]">
                                            <span className="font-semibold text-[#6E5644] tabular-nums">
                                                Penjualan: <strong className="text-[#1A110B]">{formatRupiah(row.total_sales)}</strong>
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setDetailShift(row)}
                                                className="compact-control inline-flex h-[34px] items-center gap-1 rounded-lg border border-[#E5D9CA] bg-white px-3 text-[12px] font-bold text-[#8B5A2B]"
                                            >
                                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                <span>Lihat Detail</span>
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Footer Paginasi */}
                            <div className="flex flex-col gap-3 border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex flex-wrap items-center gap-3 text-[12.5px] font-medium text-[#6E5644] tabular-nums">
                                    <span>
                                        Menampilkan{' '}
                                        <strong className="font-extrabold text-[#1A110B]">
                                            {history.from}–{history.to}
                                        </strong>{' '}
                                        dari <strong className="font-extrabold text-[#1A110B]">{history.total}</strong>{' '}
                                        shift
                                    </span>

                                    <div className="inline-flex items-center gap-1.5">
                                        <span>Baris:</span>
                                        <select
                                            value={filters.per_page || 5}
                                            onChange={(e) =>
                                                applyFilter({ per_page: Number(e.target.value), page: 1 })
                                            }
                                            aria-label="Jumlah baris per halaman"
                                            className="compact-control h-[32px] rounded-lg border border-[#DFD1C2] bg-white px-2 text-[12px] font-bold text-[#3C2B20]"
                                        >
                                            {PER_PAGE_OPTIONS.map((n) => (
                                                <option key={n} value={n}>
                                                    {n}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {history.last_page > 1 && (
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            disabled={history.current_page <= 1}
                                            onClick={() => applyFilter({ page: history.current_page - 1 })}
                                            aria-label="Halaman sebelumnya"
                                            className="compact-control flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[#DFD1C2] bg-white text-[#4A3222] transition hover:bg-[#FAF1E6] disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                        </button>

                                        {pageItems.map((item) =>
                                            typeof item === 'string' ? (
                                                <span
                                                    key={item}
                                                    className="px-1.5 text-[12px] font-bold text-[#8E7663]"
                                                >
                                                    ...
                                                </span>
                                            ) : (
                                                <button
                                                    key={item}
                                                    type="button"
                                                    onClick={() => applyFilter({ page: item })}
                                                    className={`compact-control flex h-[34px] min-w-[34px] items-center justify-center rounded-lg px-2 text-[12.5px] font-bold tabular-nums transition ${
                                                        item === history.current_page
                                                            ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                                            : 'border border-[#DFD1C2] bg-white text-[#4A3222] hover:bg-[#FAF1E6]'
                                                    }`}
                                                >
                                                    {item}
                                                </button>
                                            ),
                                        )}

                                        <button
                                            type="button"
                                            disabled={history.current_page >= history.last_page}
                                            onClick={() => applyFilter({ page: history.current_page + 1 })}
                                            aria-label="Halaman berikutnya"
                                            className="compact-control flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[#DFD1C2] bg-white text-[#4A3222] transition hover:bg-[#FAF1E6] disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </section>
            </div>

            {/* MODAL 1: BUKA SHIFT BARU */}
            {openModalVisible && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A110B]/45 p-4 backdrop-blur-[2px]"
                    onClick={() => setOpenModalVisible(false)}
                >
                    <div
                        className="w-full max-w-[480px] overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FCF8F2] px-5 py-4">
                            <div className="flex items-center gap-2.5">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8B5A2B] text-white">
                                    <PlayCircle className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <div>
                                    <h3 className="text-[15.5px] font-extrabold text-[#1A110B]">Buka Shift Kasir</h3>
                                    <p className="text-[12px] font-medium text-[#7A6250]">
                                        Catat jumlah uang modal awal di laci kasir
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setOpenModalVisible(false)}
                                aria-label="Tutup jendela"
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] transition hover:bg-[#EFE6DC] hover:text-[#1A110B]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitOpenShift} className="space-y-4 p-5">
                            <div>
                                <label
                                    htmlFor="opening_cash"
                                    className="block text-[12.5px] font-bold text-[#3C2B20]"
                                >
                                    Modal Kas Awal (Laci)
                                </label>
                                <div className="relative mt-1.5">
                                    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[14px] font-extrabold text-[#8B5A2B]">
                                        Rp
                                    </span>
                                    <input
                                        id="opening_cash"
                                        type="text"
                                        inputMode="numeric"
                                        value={formatThousands(openForm.data.opening_cash)}
                                        onChange={(e) => {
                                            const digits = e.target.value.replace(/\D/g, '').slice(0, 9);
                                            openForm.setData('opening_cash', digits);
                                        }}
                                        placeholder="0"
                                        className="h-[46px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-4 pl-10 text-[16px] font-extrabold text-[#1A110B] tabular-nums focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                    />
                                </div>
                                {openForm.errors.opening_cash && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">
                                        {openForm.errors.opening_cash}
                                    </p>
                                )}

                                {/* Preset Modal Cepat */}
                                <div className="mt-2.5 flex flex-wrap gap-1.5">
                                    {OPENING_PRESETS.map((amount) => {
                                        const selected = Number(openForm.data.opening_cash || 0) === amount;
                                        return (
                                            <button
                                                key={amount}
                                                type="button"
                                                onClick={() => openForm.setData('opening_cash', String(amount))}
                                                className={`compact-control rounded-lg border px-2.5 py-1 text-[11.5px] font-bold tabular-nums transition ${
                                                    selected
                                                        ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white'
                                                        : 'border-[#E5D9CA] bg-[#FAF6F0] text-[#5C4433] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                                                }`}
                                            >
                                                {formatRupiah(amount)}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="opening_notes"
                                    className="block text-[12.5px] font-bold text-[#3C2B20]"
                                >
                                    Catatan Buka Shift <span className="font-medium text-[#8E7663]">(Opsional)</span>
                                </label>
                                <textarea
                                    id="opening_notes"
                                    rows={2}
                                    maxLength={255}
                                    value={openForm.data.opening_notes}
                                    onChange={(e) => openForm.setData('opening_notes', e.target.value)}
                                    placeholder="Contoh: Shift pagi, pecahan kecil Rp2.000 & Rp5.000 cukup"
                                    className="mt-1.5 w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3.5 py-2.5 text-[13px] font-medium text-[#1A110B] placeholder:text-[#A38E7C] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                />
                                {openForm.errors.opening_notes && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">
                                        {openForm.errors.opening_notes}
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-2.5 border-t border-[#EFE6DC] pt-4">
                                <button
                                    type="button"
                                    onClick={() => setOpenModalVisible(false)}
                                    className="touch-target h-[42px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#5C4433] transition hover:bg-[#FAF6F0]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={openForm.processing}
                                    className="touch-target inline-flex h-[42px] items-center gap-2 rounded-xl bg-[#8B5A2B] px-5 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#734821] disabled:opacity-50"
                                >
                                    <PlayCircle className="h-4 w-4" aria-hidden="true" />
                                    <span>{openForm.processing ? 'Membuka...' : 'Mulai Shift Sekarang'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 2: TUTUP SHIFT & HITUNG SELISIH KAS */}
            {closingShiftTarget && liveClosePreview && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A110B]/45 p-4 backdrop-blur-[2px]"
                    onClick={() => setClosingShiftTarget(null)}
                >
                    <div
                        className="max-h-[92vh] w-full max-w-[540px] overflow-y-auto rounded-2xl border border-[#E5D9CA] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FCF8F2] px-5 py-4">
                            <div className="flex items-center gap-2.5">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8B5A2B] text-white">
                                    <StopCircle className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <div>
                                    <h3 className="text-[15.5px] font-extrabold text-[#1A110B]">
                                        Tutup Shift &amp; Hitung Kas
                                    </h3>
                                    <p className="text-[12px] font-medium text-[#7A6250]">
                                        Operator: {closingShiftTarget.user_name} · Mulai {closingShiftTarget.opened_time_only}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setClosingShiftTarget(null)}
                                aria-label="Tutup jendela"
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] transition hover:bg-[#EFE6DC] hover:text-[#1A110B]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitCloseShift} className="space-y-4 p-5">
                            {/* Ringkasan Kas Seharusnya */}
                            <div className="rounded-xl border border-[#EEDCC7] bg-[#FAF6F0] p-4">
                                <div className="space-y-1.5 text-[12.5px] tabular-nums">
                                    <div className="flex items-center justify-between text-[#5C4433]">
                                        <span>Modal Kas Awal</span>
                                        <span className="font-bold text-[#1A110B]">
                                            {formatRupiah(closingShiftTarget.opening_cash)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[#5C4433]">
                                        <span>Penerimaan Tunai Shift</span>
                                        <span className="font-bold text-[#15803D]">
                                            +{formatRupiah(closingShiftTarget.cash_sales)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between border-t border-[#E5D7C6] pt-2 text-[13.5px]">
                                        <span className="font-extrabold text-[#3C2B20]">Kas Seharusnya di Laci</span>
                                        <span className="text-[16px] font-extrabold text-[#8B5A2B]">
                                            {formatRupiah(closingShiftTarget.expected_cash)}
                                        </span>
                                    </div>
                                </div>
                                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-dashed border-[#E2D2BE] pt-2 text-[11.5px] font-semibold text-[#7A6250] tabular-nums">
                                    <span>QRIS: {formatRupiah(closingShiftTarget.qris_sales)}</span>
                                    <span>Transfer: {formatRupiah(closingShiftTarget.transfer_sales)}</span>
                                    <span>Transaksi: {closingShiftTarget.total_transactions}</span>
                                </div>
                            </div>

                            {/* Input Uang Fisik di Laci */}
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <label
                                        htmlFor="actual_cash"
                                        className="text-[12.5px] font-bold text-[#3C2B20]"
                                    >
                                        Hitung Uang Fisik di Laci
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            closeForm.setData(
                                                'actual_cash',
                                                String(closingShiftTarget.expected_cash),
                                            )
                                        }
                                        className="compact-control text-[11.5px] font-extrabold text-[#8B5A2B] hover:underline"
                                    >
                                        Samakan (Pas)
                                    </button>
                                </div>

                                <div className="relative mt-1.5">
                                    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[14px] font-extrabold text-[#8B5A2B]">
                                        Rp
                                    </span>
                                    <input
                                        id="actual_cash"
                                        type="text"
                                        inputMode="numeric"
                                        autoFocus
                                        value={formatThousands(closeForm.data.actual_cash)}
                                        onChange={(e) => {
                                            const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                                            closeForm.setData('actual_cash', digits);
                                        }}
                                        placeholder="Masukkan total uang tunai fisik..."
                                        className="h-[46px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-4 pl-10 text-[16px] font-extrabold text-[#1A110B] tabular-nums focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                    />
                                </div>
                                {closeForm.errors.actual_cash && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">
                                        {closeForm.errors.actual_cash}
                                    </p>
                                )}
                            </div>

                            {/* Pratinjau Selisih Kas Live */}
                            {liveClosePreview.hasInput && (
                                <div
                                    className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                                        liveClosePreview.diff === 0
                                            ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                                            : liveClosePreview.diff > 0
                                              ? 'border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1]'
                                              : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                                    }`}
                                >
                                    <div className="flex items-center gap-2 text-[12.5px] font-bold">
                                        {liveClosePreview.diff === 0 ? (
                                            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        ) : liveClosePreview.diff > 0 ? (
                                            <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        ) : (
                                            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        )}
                                        <span>
                                            {liveClosePreview.diff === 0
                                                ? 'Kas Laci Pas'
                                                : liveClosePreview.diff > 0
                                                  ? 'Selisih Lebih'
                                                  : 'Selisih Kurang'}
                                        </span>
                                    </div>
                                    <span className="text-[15px] font-extrabold tabular-nums">
                                        {formatSignedRupiah(liveClosePreview.diff)}
                                    </span>
                                </div>
                            )}

                            {/* Catatan Penutupan */}
                            <div>
                                <label
                                    htmlFor="closing_notes"
                                    className="block text-[12.5px] font-bold text-[#3C2B20]"
                                >
                                    Catatan Penutupan{' '}
                                    <span className="font-medium text-[#8E7663]">
                                        {liveClosePreview.hasInput && liveClosePreview.diff !== 0
                                            ? '(Disarankan isi penyebab selisih)'
                                            : '(Opsional)'}
                                    </span>
                                </label>
                                <textarea
                                    id="closing_notes"
                                    rows={2}
                                    maxLength={500}
                                    value={closeForm.data.closing_notes}
                                    onChange={(e) => closeForm.setData('closing_notes', e.target.value)}
                                    placeholder="Contoh: Uang laci sudah disetor ke pemilik / penjelasan selisih kas"
                                    className="mt-1.5 w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3.5 py-2.5 text-[13px] font-medium text-[#1A110B] placeholder:text-[#A38E7C] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                />
                                {closeForm.errors.closing_notes && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">
                                        {closeForm.errors.closing_notes}
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-2.5 border-t border-[#EFE6DC] pt-4">
                                <button
                                    type="button"
                                    onClick={() => setClosingShiftTarget(null)}
                                    className="touch-target h-[42px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#5C4433] transition hover:bg-[#FAF6F0]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={closeForm.processing || closeForm.data.actual_cash === ''}
                                    className="touch-target inline-flex h-[42px] items-center gap-2 rounded-xl bg-[#8B5A2B] px-5 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#734821] disabled:cursor-not-allowed disabled:opacity-45"
                                >
                                    <StopCircle className="h-4 w-4" aria-hidden="true" />
                                    <span>{closeForm.processing ? 'Menyimpan...' : 'Konfirmasi Tutup Shift'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 3: DETAIL REKONSILIASI SHIFT */}
            {detailShift && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A110B]/45 p-4 backdrop-blur-[2px]"
                    onClick={() => setDetailShift(null)}
                >
                    <div
                        className="max-h-[90vh] w-full max-w-[540px] overflow-y-auto rounded-2xl border border-[#E5D9CA] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FCF8F2] px-5 py-4">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-[15.5px] font-extrabold text-[#1A110B]">
                                        Detail Penutupan Shift
                                    </h3>
                                    <DifferenceBadge difference={detailShift.cash_difference} />
                                </div>
                                <p className="mt-0.5 text-[12px] font-medium text-[#7A6250] tabular-nums">
                                    {detailShift.user_name} ({detailShift.user_role}) · Durasi {detailShift.duration_label}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDetailShift(null)}
                                aria-label="Tutup detail"
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] transition hover:bg-[#EFE6DC] hover:text-[#1A110B]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <div className="space-y-4 p-5 text-[13px]">
                            {/* Waktu Shift */}
                            <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-3.5 sm:grid-cols-2">
                                <div>
                                    <div className="text-[11px] font-bold text-[#7A6250] uppercase">Waktu Buka</div>
                                    <div className="mt-0.5 font-bold text-[#1A110B] tabular-nums">
                                        {detailShift.opened_at_label}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-[11px] font-bold text-[#7A6250] uppercase">Waktu Tutup</div>
                                    <div className="mt-0.5 font-bold text-[#1A110B] tabular-nums">
                                        {detailShift.closed_at_label}
                                    </div>
                                </div>
                            </div>

                            {/* Rincian Penjualan */}
                            <div className="rounded-xl border border-[#EFE6DC] p-4">
                                <div className="mb-2.5 text-[11.5px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                    Rincian Penjualan Shift ({detailShift.total_transactions} Struk)
                                </div>
                                <div className="space-y-2 tabular-nums">
                                    <div className="flex items-center justify-between text-[#4A3222]">
                                        <span>Tunai</span>
                                        <span className="font-bold text-[#1A110B]">
                                            {formatRupiah(detailShift.cash_sales)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[#4A3222]">
                                        <span>QRIS</span>
                                        <span className="font-bold text-[#1A110B]">
                                            {formatRupiah(detailShift.qris_sales)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[#4A3222]">
                                        <span>Transfer Bank / E-Wallet</span>
                                        <span className="font-bold text-[#1A110B]">
                                            {formatRupiah(detailShift.transfer_sales)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between border-t border-[#EFE6DC] pt-2 font-extrabold text-[#1A110B]">
                                        <span>Total Penerimaan Bersih</span>
                                        <span>{formatRupiah(detailShift.total_sales)}</span>
                                    </div>
                                    {(detailShift.debt_sales > 0 || detailShift.void_count > 0) && (
                                        <div className="flex flex-wrap gap-3 pt-1 text-[11.5px] font-semibold text-[#7A6250]">
                                            {detailShift.debt_sales > 0 && (
                                                <span>Kasbon Belum Lunas: {formatRupiah(detailShift.debt_sales)}</span>
                                            )}
                                            {detailShift.void_count > 0 && (
                                                <span>Void: {detailShift.void_count} transaksi</span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Rekonsiliasi Kas Laci */}
                            <div className="rounded-xl border border-[#EEDCC7] bg-[#FAF6F0] p-4">
                                <div className="mb-2.5 text-[11.5px] font-extrabold tracking-wider text-[#7C4E23] uppercase">
                                    Rekonsiliasi Laci Kasir
                                </div>
                                <div className="space-y-2 tabular-nums">
                                    <div className="flex items-center justify-between text-[#4A3222]">
                                        <span>Modal Awal Laci</span>
                                        <span className="font-bold text-[#1A110B]">
                                            {formatRupiah(detailShift.opening_cash)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[#4A3222]">
                                        <span>Penerimaan Tunai</span>
                                        <span className="font-bold text-[#15803D]">
                                            +{formatRupiah(detailShift.cash_sales)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[#4A3222]">
                                        <span>Kas Seharusnya di Laci</span>
                                        <span className="font-extrabold text-[#1A110B]">
                                            {formatRupiah(detailShift.expected_cash)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[#4A3222]">
                                        <span>Uang Fisik Dihitung</span>
                                        <span className="font-extrabold text-[#1A110B]">
                                            {formatRupiah(detailShift.actual_cash)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between border-t border-[#E2D2BE] pt-2 text-[14px] font-extrabold">
                                        <span className="text-[#3C2B20]">Selisih Kas</span>
                                        <span
                                            className={
                                                detailShift.cash_difference < 0
                                                    ? 'text-[#B91C1C]'
                                                    : detailShift.cash_difference > 0
                                                      ? 'text-[#0369A1]'
                                                      : 'text-[#15803D]'
                                            }
                                        >
                                            {formatSignedRupiah(detailShift.cash_difference)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Catatan & Ditutup Oleh */}
                            {(detailShift.opening_notes || detailShift.closing_notes || detailShift.closed_by_name) && (
                                <div className="space-y-1.5 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-3.5 text-[12px] text-[#5C4433]">
                                    {detailShift.closed_by_name && (
                                        <div>
                                            Ditutup oleh:{' '}
                                            <strong className="font-bold text-[#1A110B]">
                                                {detailShift.closed_by_name}
                                            </strong>
                                        </div>
                                    )}
                                    {detailShift.opening_notes && (
                                        <div>
                                            Catatan buka:{' '}
                                            <span className="text-[#1A110B]">{detailShift.opening_notes}</span>
                                        </div>
                                    )}
                                    {detailShift.closing_notes && (
                                        <div>
                                            Catatan tutup:{' '}
                                            <span className="text-[#1A110B]">{detailShift.closing_notes}</span>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="flex justify-end pt-1">
                                <button
                                    type="button"
                                    onClick={() => setDetailShift(null)}
                                    className="touch-target h-[40px] rounded-xl bg-[#8B5A2B] px-5 text-[13px] font-bold text-white transition hover:bg-[#734821]"
                                >
                                    Tutup
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
