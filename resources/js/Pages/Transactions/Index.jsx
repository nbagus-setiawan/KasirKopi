import { useEffect, useMemo, useRef, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Ban,
    BookOpen,
    Calendar,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Clock,
    CreditCard,
    Eye,
    Landmark,
    MessageCircle,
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
import { kasirSwal, kasirToast } from '../../utils/swal';

const PER_PAGE_OPTIONS = [5, 10, 25, 50];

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

const PERIODS = [
    { key: 'today', label: 'Hari Ini', desc: 'Transaksi sepanjang hari ini' },
    { key: 'yesterday', label: 'Kemarin', desc: 'Transaksi 1 hari sebelumnya' },
    { key: 'last_7_days', label: '7 Hari Terakhir', desc: '7 hari kalender terakhir' },
    { key: 'month', label: 'Bulan Ini', desc: 'Dari awal hingga akhir bulan ini' },
    { key: 'last_month', label: 'Bulan Lalu', desc: 'Seluruh transaksi bulan sebelumnya' },
    { key: 'custom', label: 'Kustom', desc: 'Pilih rentang tanggal sendiri' },
];

const METHOD_FILTERS = [
    { key: 'all', label: 'Semua Metode' },
    { key: 'cash', label: 'Tunai' },
    { key: 'qris', label: 'QRIS' },
    { key: 'transfer', label: 'Transfer' },
    { key: 'debt', label: 'Kasbon' },
];

const STATUS_FILTERS = [
    { key: 'all', label: 'Semua' },
    { key: 'completed', label: 'Selesai' },
    { key: 'unpaid', label: 'Belum Lunas' },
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
    if (method === 'debt') {
        return {
            icon: BookOpen,
            classes: 'bg-[#FFF8EB] text-[#B45309] border-[#F3D19C]',
        };
    }
    return {
        icon: Wallet,
        classes: 'bg-[#FAF1E6] text-[#7C4E23] border-[#EEDCC7]',
    };
}

function normalizeWaPhone(rawPhone) {
    const digits = String(rawPhone || '').replace(/\D/g, '');
    if (!digits) {
        return '';
    }
    if (digits.startsWith('0')) {
        return `62${digits.slice(1)}`;
    }
    return digits;
}

export default function TransactionsIndex({
    period = 'today',
    dateFrom = '',
    dateTo = '',
    periodRangeLabel = '',
    search = '',
    method = 'all',
    status = 'all',
    transactions = [],
    pagination = {
        current_page: 1,
        last_page: 1,
        per_page: 5,
        total: 0,
        from: 0,
        to: 0,
    },
    paymentAccounts = [],
    periodSummary,
}) {
    const { auth } = usePage().props;
    const isOwner = auth?.user?.role === 'owner';

    const [searchInput, setSearchInput] = useState(search);
    const [activeDrawerTxId, setActiveDrawerTxId] = useState(null);

    const [settlingMode, setSettlingMode] = useState(false);
    const [settleMethod, setSettleMethod] = useState('cash');
    const [settleAccountId, setSettleAccountId] = useState(paymentAccounts[0]?.id || '');
    const [settlingSubmitting, setSettlingSubmitting] = useState(false);

    const periodPickerRef = useRef(null);
    const [periodMenuOpen, setPeriodMenuOpen] = useState(false);
    const [customExpanded, setCustomExpanded] = useState(period === 'custom');
    const [customFrom, setCustomFrom] = useState(dateFrom);
    const [customTo, setCustomTo] = useState(dateTo);

    useEffect(() => {
        setSettlingMode(false);
        setSettleMethod('cash');
        setSettleAccountId(paymentAccounts[0]?.id || '');
    }, [activeDrawerTxId, paymentAccounts]);

    useEffect(() => {
        setSearchInput(search);
    }, [search]);

    useEffect(() => {
        setCustomFrom(dateFrom);
        setCustomTo(dateTo);
        if (period === 'custom') {
            setCustomExpanded(true);
        }
    }, [dateFrom, dateTo, period]);

    useEffect(() => {
        if (!periodMenuOpen) {
            return undefined;
        }
        const handleClickOutside = (e) => {
            if (periodPickerRef.current && !periodPickerRef.current.contains(e.target)) {
                setPeriodMenuOpen(false);
            }
        };
        const handleKey = (e) => {
            if (e.key === 'Escape') {
                setPeriodMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        window.addEventListener('keydown', handleKey);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.removeEventListener('keydown', handleKey);
        };
    }, [periodMenuOpen]);

    useEffect(() => {
        if (!activeDrawerTxId) {
            return undefined;
        }
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                setActiveDrawerTxId(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [activeDrawerTxId]);

    const activeDrawerTx = useMemo(
        () => transactions.find((tx) => tx.id === activeDrawerTxId) || null,
        [transactions, activeDrawerTxId],
    );

    const activePeriodObj = PERIODS.find((p) => p.key === period) || PERIODS[0];

    const avgPerTx =
        periodSummary?.completed_count > 0
            ? Math.round((periodSummary?.total_revenue || 0) / periodSummary.completed_count)
            : 0;

    const currentPage = pagination?.current_page || 1;
    const lastPage = pagination?.last_page || 1;
    const perPage = pagination?.per_page || 5;
    const totalRows = pagination?.total ?? transactions.length;
    const fromRow = pagination?.from ?? (transactions.length > 0 ? 1 : 0);
    const toRow = pagination?.to ?? transactions.length;
    const pageItems = useMemo(() => buildPageItems(currentPage, lastPage), [currentPage, lastPage]);

    const applyFilter = (overrides = {}) => {
        const nextPeriod = overrides.period ?? period;
        const nextSearch = overrides.search !== undefined ? overrides.search : searchInput;
        const nextFrom = overrides.dateFrom ?? dateFrom;
        const nextTo = overrides.dateTo ?? dateTo;
        const nextMethod = overrides.method ?? method;
        const nextStatus = overrides.status ?? status;
        const nextPerPage = overrides.perPage ?? perPage;
        const nextPage = overrides.page ?? 1;

        const params = {
            periode: nextPeriod,
        };

        if (nextPeriod === 'custom') {
            if (nextFrom) params.dari = nextFrom;
            if (nextTo) params.sampai = nextTo;
        }

        if (nextSearch.trim()) {
            params.cari = nextSearch.trim();
        }

        if (nextMethod && nextMethod !== 'all') {
            params.metode = nextMethod;
        }

        if (nextStatus && nextStatus !== 'all') {
            params.status = nextStatus;
        }

        if (nextPerPage && nextPerPage !== 5) {
            params.per_halaman = nextPerPage;
        }

        if (nextPage > 1) {
            params.page = nextPage;
        }

        router.get('/riwayat', params, {
            preserveState: true,
            preserveScroll: Boolean(overrides.preserveScroll),
            replace: true,
        });
    };

    const handleSelectPresetPeriod = (key) => {
        if (key === 'custom') {
            setCustomExpanded(true);
            return;
        }
        setCustomExpanded(false);
        setPeriodMenuOpen(false);
        applyFilter({ period: key, page: 1 });
    };

    const handleApplyCustomRange = (e) => {
        e.preventDefault();
        if (!customFrom || !customTo) {
            return;
        }
        setPeriodMenuOpen(false);
        applyFilter({ period: 'custom', dateFrom: customFrom, dateTo: customTo, page: 1 });
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        applyFilter({ search: searchInput, page: 1 });
    };

    const handleClearSearch = () => {
        setSearchInput('');
        if (search) {
            applyFilter({ search: '', page: 1 });
        }
    };

    const handleChangeMethod = (nextMethod) => {
        applyFilter({ method: nextMethod, page: 1, preserveScroll: true });
    };

    const handleChangeStatus = (nextStatus) => {
        applyFilter({ status: nextStatus, page: 1, preserveScroll: true });
    };

    const handleChangePerPage = (nextPerPage) => {
        applyFilter({ perPage: nextPerPage, page: 1, preserveScroll: true });
    };

    const handleChangePage = (nextPage) => {
        if (nextPage < 1 || nextPage > lastPage || nextPage === currentPage) {
            return;
        }
        setActiveDrawerTxId(null);
        applyFilter({ page: nextPage, preserveScroll: true });
    };

    const handleSettleDebt = (tx) => {
        if (settlingSubmitting || tx.status !== 'unpaid') {
            return;
        }
        if (settleMethod === 'transfer' && !settleAccountId) {
            kasirToast.fire({
                icon: 'warning',
                iconColor: '#D97706',
                title: 'Pilih rekening tujuan transfer terlebih dahulu.',
            });
            return;
        }

        setSettlingSubmitting(true);
        router.post(
            `/riwayat/${tx.id}/lunasi`,
            {
                settlement_method: settleMethod,
                payment_account_id: settleMethod === 'transfer' ? settleAccountId : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSettlingMode(false);
                },
                onError: (errors) => {
                    const msg = Object.values(errors)[0] || 'Gagal melunasi kasbon.';
                    kasirToast.fire({ icon: 'error', iconColor: '#DC2626', title: msg });
                },
                onFinish: () => setSettlingSubmitting(false),
            },
        );
    };

    const handleSendDebtReminder = (tx) => {
        const waPhone = normalizeWaPhone(tx.customer_phone);
        if (!waPhone) {
            return;
        }
        const outletName = auth?.outlet?.name || 'KasirKopi';
        const text = [
            `Halo ${tx.customer_name || 'Pelanggan'},`,
            `Mengingatkan tagihan kasbon di *${outletName}* (${tx.invoice_number}) sebesar *${formatRupiah(tx.due_amount)}*${
                tx.debt_due_date_label ? ` dengan jatuh tempo ${tx.debt_due_date_label}` : ''
            }.`,
            'Terima kasih.',
        ].join('\n');
        window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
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
                <div ref={periodPickerRef} className="relative">
                    <button
                        type="button"
                        onClick={() => setPeriodMenuOpen((prev) => !prev)}
                        aria-expanded={periodMenuOpen}
                        className={`compact-control inline-flex h-[42px] items-center gap-2.5 rounded-xl border bg-white px-3.5 text-left shadow-2xs transition-all ${
                            periodMenuOpen
                                ? 'border-[#8B5A2B] ring-2 ring-[#8B5A2B]/15'
                                : 'border-[#DFD1C2] hover:border-[#B99C82] hover:bg-[#FCF9F5]'
                        }`}
                    >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FAF1E6] text-[#8B5A2B]">
                            <Calendar className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                            <span className="block text-[12.5px] leading-tight font-extrabold text-[#1A110B]">
                                {activePeriodObj.label}
                            </span>
                            {periodRangeLabel && (
                                <span className="block text-[11px] leading-tight font-semibold text-[#7A6250] tabular-nums">
                                    {periodRangeLabel}
                                </span>
                            )}
                        </span>
                        <ChevronDown
                            className={`ml-1 h-4 w-4 shrink-0 text-[#7A6250] transition-transform duration-200 ${
                                periodMenuOpen ? 'rotate-180 text-[#8B5A2B]' : ''
                            }`}
                            aria-hidden="true"
                        />
                    </button>

                    {periodMenuOpen && (
                        <div className="animate-pos-modal absolute left-0 z-40 mt-2 w-[310px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#E2D6C7] bg-white shadow-xl sm:right-0 sm:left-auto">
                            <div className="border-b border-[#EFE6DC] bg-[#FCF9F5] px-4 py-3">
                                <div className="text-[12.5px] font-extrabold text-[#1A110B]">Pilih Periode Riwayat</div>
                                <div className="text-[11px] text-[#7A6250]">
                                    Menampilkan transaksi sesuai zona waktu outlet
                                </div>
                            </div>

                            <div className="space-y-1 p-2">
                                {PERIODS.map((item) => {
                                    const isSelected =
                                        item.key === 'custom'
                                            ? period === 'custom' || customExpanded
                                            : period === item.key && !customExpanded;

                                    return (
                                        <button
                                            key={item.key}
                                            type="button"
                                            onClick={() => handleSelectPresetPeriod(item.key)}
                                            className={`compact-control flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition ${
                                                isSelected
                                                    ? 'bg-[#FAF1E6] text-[#6F451E]'
                                                    : 'text-[#2B1C14] hover:bg-[#FCF9F5]'
                                            }`}
                                        >
                                            <div className="min-w-0">
                                                <div className="text-[13px] font-bold">{item.label}</div>
                                                <div className="text-[11px] text-[#7A6250]">{item.desc}</div>
                                            </div>
                                            {isSelected && (
                                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#8B5A2B] text-white">
                                                    <Check className="h-3 w-3" aria-hidden="true" />
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            {customExpanded && (
                                <form
                                    onSubmit={handleApplyCustomRange}
                                    className="animate-pos-item border-t border-[#EFE6DC] bg-[#FCF9F5] p-3.5"
                                >
                                    <div className="grid grid-cols-2 gap-2.5">
                                        <div>
                                            <label
                                                htmlFor="custom_date_from"
                                                className="mb-1 block text-[11px] font-bold text-[#5C4433]"
                                            >
                                                Dari Tanggal
                                            </label>
                                            <input
                                                id="custom_date_from"
                                                type="date"
                                                required
                                                value={customFrom}
                                                onChange={(e) => setCustomFrom(e.target.value)}
                                                className="h-[38px] w-full rounded-lg border border-[#D9C8B6] bg-white px-2 text-[12px] font-semibold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B]"
                                            />
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="custom_date_to"
                                                className="mb-1 block text-[11px] font-bold text-[#5C4433]"
                                            >
                                                Sampai Tanggal
                                            </label>
                                            <input
                                                id="custom_date_to"
                                                type="date"
                                                required
                                                value={customTo}
                                                onChange={(e) => setCustomTo(e.target.value)}
                                                className="h-[38px] w-full rounded-lg border border-[#D9C8B6] bg-white px-2 text-[12px] font-semibold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B]"
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={!customFrom || !customTo}
                                        className="compact-control mt-3 flex h-[38px] w-full items-center justify-center rounded-xl bg-[#8B5A2B] text-[12.5px] font-extrabold text-white shadow-2xs transition hover:bg-[#70461E] disabled:opacity-50"
                                    >
                                        Terapkan Rentang Tanggal
                                    </button>
                                </form>
                            )}
                        </div>
                    )}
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
                                <span>{formatRupiah(periodSummary?.cash_total || 0)}</span>
                            </div>
                            <div className="flex items-center justify-between text-[#1D4ED8]">
                                <span className="font-medium text-[#7A6250]">QRIS / Transfer</span>
                                <span>{formatRupiah(periodSummary?.non_cash_total || 0)}</span>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Piutang Kasbon</span>
                            <span
                                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                                    (periodSummary?.unpaid_count || 0) > 0
                                        ? 'bg-[#FFF8EB] text-[#B45309]'
                                        : 'bg-[#F5EFE8] text-[#8D735F]'
                                }`}
                            >
                                <BookOpen className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div
                            className={`mt-2 text-[20px] font-extrabold tracking-tight tabular-nums sm:text-[22px] ${
                                (periodSummary?.unpaid_count || 0) > 0 ? 'text-[#B45309]' : 'text-[#1A110B]'
                            }`}
                        >
                            {formatRupiah(periodSummary?.unpaid_due_total || 0)}
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-medium text-[#856D5B] tabular-nums">
                            {periodSummary?.unpaid_count || 0} belum lunas · {periodSummary?.void_count || 0} batal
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
                                    placeholder="Cari nomor invoice atau nama pelanggan..."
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
                                        onClick={() => handleChangeMethod(m.key)}
                                        className={`compact-control h-[34px] rounded-full px-3 text-[12px] font-bold transition-all ${
                                            method === m.key
                                                ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                                : 'border border-[#E5D9CA] bg-[#FCF9F5] text-[#4A3425] hover:bg-[#F5ECE1]'
                                        }`}
                                    >
                                        {m.label}
                                    </button>
                                ))}
                            </div>

                            <span className="hidden h-5 w-px bg-[#E5D9CA] sm:inline-block" aria-hidden="true" />

                            <div className="inline-flex rounded-full border border-[#E5D9CA] bg-[#F5EFE8] p-0.5">
                                {STATUS_FILTERS.map((s) => (
                                    <button
                                        key={s.key}
                                        type="button"
                                        onClick={() => handleChangeStatus(s.key)}
                                        className={`compact-control h-[28px] rounded-full px-3 text-[11.5px] font-bold transition-all ${
                                            status === s.key
                                                ? 'bg-[#8B5A2B] text-white shadow-2xs'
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

                {/* Tabel Riwayat Transaksi Lebar Penuh (100%) */}
                <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-3.5">
                        <div>
                            <h2 className="text-[15px] font-extrabold text-[#1A110B]">Daftar Transaksi</h2>
                            <p className="text-[12px] text-[#7A6250]">
                                Klik salah satu baris untuk melihat rincian lengkap pesanan
                            </p>
                        </div>
                        <span className="rounded-full bg-[#F4ECE2] px-3 py-1 text-[12px] font-bold tabular-nums text-[#6F451E]">
                            {totalRows} transaksi
                        </span>
                    </div>

                    {transactions.length === 0 ? (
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
                            {(method !== 'all' || status !== 'all' || search) && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchInput('');
                                        applyFilter({ search: '', method: 'all', status: 'all', page: 1 });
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
                                {transactions.map((tx) => {
                                    const isVoid = tx.status === 'void';
                                    const isUnpaid = tx.status === 'unpaid';
                                    const methodStyle = getMethodBadgeStyle(tx.payment_method);
                                    const MethodIcon = methodStyle.icon;
                                    const totalQty = tx.items.reduce((sum, i) => sum + i.qty, 0);

                                    return (
                                        <div
                                            key={tx.id}
                                            onClick={() => setActiveDrawerTxId(tx.id)}
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    setActiveDrawerTxId(tx.id);
                                                }
                                            }}
                                            className={`cursor-pointer rounded-xl border border-[#EAE0D5] bg-[#FCF9F5] p-3.5 transition-all hover:border-[#C7A27E] active:scale-[0.99] ${
                                                isVoid ? 'opacity-70' : ''
                                            }`}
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
                                                    {tx.customer_name && (
                                                        <div className="mt-0.5 text-[12px] font-bold text-[#92400E]">
                                                            Pelanggan: {tx.customer_name}
                                                        </div>
                                                    )}
                                                    <div className="mt-0.5 text-[11.5px] text-[#7A6250] tabular-nums">
                                                        {tx.date_time_label} · {tx.cashier_name} · {totalQty} item
                                                    </div>
                                                </div>
                                                <span
                                                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${
                                                        isVoid
                                                            ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                                            : isUnpaid
                                                              ? 'bg-[#FEF3C7] text-[#B45309]'
                                                              : 'bg-[#DCFCE7] text-[#15803D]'
                                                    }`}
                                                >
                                                    {isVoid ? 'Batal' : isUnpaid ? 'Belum Lunas' : 'Selesai'}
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
                                                    {formatRupiah(isUnpaid ? tx.due_amount : tx.total_amount)}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Tabel Lapang 100% untuk Tablet & Desktop */}
                            <div
                                role="region"
                                aria-label="Tabel riwayat transaksi"
                                tabIndex={0}
                                className="hidden overflow-x-auto md:block"
                            >
                                <table className="w-full min-w-[780px] border-collapse text-left text-[13px]">
                                    <thead>
                                        <tr className="border-b border-[#EFE6DC] bg-white text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                            <th className="py-3 pr-3 pl-5">Invoice &amp; Waktu</th>
                                            <th className="py-3 pr-3">Kasir &amp; Pelanggan</th>
                                            <th className="py-3 pr-3">Ringkasan Pesanan</th>
                                            <th className="py-3 pr-3">Metode</th>
                                            <th className="py-3 pr-3 text-right">Total</th>
                                            <th className="py-3 pr-3 text-center">Status</th>
                                            <th className="py-3 pr-5 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#F3EAE0]">
                                        {transactions.map((tx) => {
                                            const isVoid = tx.status === 'void';
                                            const isUnpaid = tx.status === 'unpaid';
                                            const isActive = activeDrawerTxId === tx.id;
                                            const methodStyle = getMethodBadgeStyle(tx.payment_method);
                                            const MethodIcon = methodStyle.icon;
                                            const totalQty = tx.items.reduce((sum, i) => sum + i.qty, 0);
                                            const itemPreview =
                                                tx.items
                                                    .slice(0, 2)
                                                    .map((i) => `${i.qty}x ${i.name}`)
                                                    .join(', ') +
                                                (tx.items.length > 2 ? ` +${tx.items.length - 2} menu` : '');

                                            return (
                                                <tr
                                                    key={tx.id}
                                                    onClick={() => setActiveDrawerTxId(tx.id)}
                                                    className={`cursor-pointer transition-colors duration-150 ${
                                                        isActive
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
                                                            {tx.date_time_label}
                                                        </div>
                                                    </td>

                                                    <td className="py-3.5 pr-3">
                                                        <div className="font-bold text-[#2B1C14]">
                                                            {tx.customer_name || tx.cashier_name}
                                                        </div>
                                                        <div className="mt-0.5 text-[11.5px] text-[#7A6250]">
                                                            {tx.customer_name
                                                                ? `Kasir: ${tx.cashier_name}`
                                                                : formatOrderType(tx.order_type)}
                                                        </div>
                                                    </td>

                                                    <td className="max-w-[270px] py-3.5 pr-3">
                                                        <div className="truncate font-medium text-[#3D271A]">
                                                            {itemPreview}
                                                        </div>
                                                        <div className="mt-0.5 text-[11.5px] font-semibold text-[#856D5B] tabular-nums">
                                                            {totalQty} item · {formatOrderType(tx.order_type)}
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

                                                    <td className="py-3.5 pr-3 text-right tabular-nums">
                                                        <div className="font-extrabold text-[#1A110B]">
                                                            {formatRupiah(tx.total_amount)}
                                                        </div>
                                                        {isUnpaid && (
                                                            <div className="text-[11px] font-bold text-[#B45309]">
                                                                Sisa {formatRupiah(tx.due_amount)}
                                                            </div>
                                                        )}
                                                    </td>

                                                    <td className="py-3.5 pr-3 text-center">
                                                        <span
                                                            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                                                                isVoid
                                                                    ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                                                    : isUnpaid
                                                                      ? 'bg-[#FEF3C7] text-[#B45309]'
                                                                      : 'bg-[#DCFCE7] text-[#15803D]'
                                                            }`}
                                                        >
                                                            {isVoid ? 'Batal' : isUnpaid ? 'Belum Lunas' : 'Selesai'}
                                                        </span>
                                                    </td>

                                                    <td
                                                        className="py-3.5 pr-5 text-right"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <div className="inline-flex items-center justify-end gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => setActiveDrawerTxId(tx.id)}
                                                                className="compact-control inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2D4C4] bg-[#FCF9F5] px-2.5 text-[12px] font-bold text-[#4A3425] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6] hover:text-[#6F451E]"
                                                            >
                                                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                                <span>{isUnpaid ? 'Lunasi' : 'Detail'}</span>
                                                            </button>

                                                            <Link
                                                                href={`/struk/${tx.id}`}
                                                                title="Lihat & Cetak Struk 58 mm"
                                                                className="compact-control inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2D4C4] bg-white px-2.5 text-[12px] font-bold text-[#6F451E] transition hover:border-[#8B5A2B] hover:bg-[#8B5A2B] hover:text-white"
                                                            >
                                                                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                                                                <span>Struk</span>
                                                            </Link>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* Footer Pagination Modern (Responsif Desktop & HP) */}
                            <div className="flex flex-col gap-3 border-t border-[#EFE6DC] bg-[#FCF9F5] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                                <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-start">
                                    <span className="text-[12.5px] font-medium text-[#6E5644] tabular-nums">
                                        Menampilkan{' '}
                                        <strong className="font-extrabold text-[#1A110B]">
                                            {fromRow}–{toRow}
                                        </strong>{' '}
                                        dari{' '}
                                        <strong className="font-extrabold text-[#1A110B]">{totalRows}</strong> transaksi
                                    </span>

                                    <div className="inline-flex items-center gap-1.5">
                                        <label
                                            htmlFor="history_per_page"
                                            className="text-[12px] font-semibold text-[#7A6250]"
                                        >
                                            Tampilkan
                                        </label>
                                        <select
                                            id="history_per_page"
                                            value={perPage}
                                            onChange={(e) => handleChangePerPage(Number(e.target.value))}
                                            className="compact-control h-[34px] rounded-lg border border-[#DFD1C2] bg-white px-2 text-[12px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B]"
                                        >
                                            {PER_PAGE_OPTIONS.map((opt) => (
                                                <option key={opt} value={opt}>
                                                    {opt} / hal
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <nav
                                    aria-label="Navigasi halaman riwayat transaksi"
                                    className="flex items-center justify-between gap-1.5 sm:justify-end"
                                >
                                    <button
                                        type="button"
                                        disabled={currentPage <= 1}
                                        onClick={() => handleChangePage(currentPage - 1)}
                                        className="compact-control inline-flex h-[36px] items-center gap-1 rounded-xl border border-[#DFD1C2] bg-white px-3 text-[12.5px] font-bold text-[#4A3425] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6] hover:text-[#6F451E] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-[#DFD1C2] disabled:hover:bg-white"
                                    >
                                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                        <span className="hidden sm:inline">Sebelumnya</span>
                                    </button>

                                    <div className="flex items-center gap-1">
                                        {pageItems.map((item) =>
                                            typeof item === 'string' ? (
                                                <span
                                                    key={item}
                                                    className="px-1.5 text-[12.5px] font-bold text-[#9A8472]"
                                                    aria-hidden="true"
                                                >
                                                    ...
                                                </span>
                                            ) : (
                                                <button
                                                    key={item}
                                                    type="button"
                                                    onClick={() => handleChangePage(item)}
                                                    aria-current={item === currentPage ? 'page' : undefined}
                                                    className={`compact-control flex h-[36px] min-w-[36px] items-center justify-center rounded-xl px-2 text-[12.5px] font-extrabold tabular-nums transition ${
                                                        item === currentPage
                                                            ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                                            : 'border border-[#E5D9CA] bg-white text-[#4A3425] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                                                    }`}
                                                >
                                                    {item}
                                                </button>
                                            ),
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        disabled={currentPage >= lastPage}
                                        onClick={() => handleChangePage(currentPage + 1)}
                                        className="compact-control inline-flex h-[36px] items-center gap-1 rounded-xl border border-[#DFD1C2] bg-white px-3 text-[12.5px] font-bold text-[#4A3425] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6] hover:text-[#6F451E] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-[#DFD1C2] disabled:hover:bg-white"
                                    >
                                        <span className="hidden sm:inline">Selanjutnya</span>
                                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                </nav>
                            </div>
                        </>
                    )}
                </section>
            </div>

            {/* Modal Detail Transaksi di Tengah Layar (Tinggi Otomatis Tanpa Ruang Kosong) */}
            {activeDrawerTx && (
                <div
                    className="animate-pos-fade fixed inset-0 z-50 flex items-end justify-center bg-[#1A110B]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
                    onClick={() => setActiveDrawerTxId(null)}
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Detail Transaksi ${activeDrawerTx.invoice_number}`}
                >
                    {(() => {
                        const tx = activeDrawerTx;
                        const isVoid = tx.status === 'void';
                        const isUnpaid = tx.status === 'unpaid';
                        const isDebt = tx.payment_method === 'debt';
                        const totalQty = tx.items.reduce((sum, item) => sum + item.qty, 0);
                        const methodStyle = getMethodBadgeStyle(tx.payment_method);
                        const MethodIcon = methodStyle.icon;

                        return (
                            <div
                                onClick={(e) => e.stopPropagation()}
                                className="animate-pos-sheet sm:animate-pos-modal flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[88dvh] sm:max-w-[540px] sm:rounded-2xl sm:border sm:border-[#E5D9CA]"
                            >
                                {/* Pegangan Geser Khusus HP */}
                                <div className="flex justify-center bg-[#FCF9F5] pt-2.5 sm:hidden">
                                    <span className="h-1 w-10 rounded-full bg-[#D8C8B6]" aria-hidden="true" />
                                </div>

                                {/* Header Modal + Strip Info Ringkas */}
                                <div className="shrink-0 border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3
                                                    className={`truncate text-[18px] font-extrabold tabular-nums text-[#1A110B] ${
                                                        isVoid ? 'line-through opacity-70' : ''
                                                    }`}
                                                >
                                                    {tx.invoice_number}
                                                </h3>
                                                <span
                                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                                                        isVoid
                                                            ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                                            : isUnpaid
                                                              ? 'bg-[#FEF3C7] text-[#B45309]'
                                                              : 'bg-[#DCFCE7] text-[#15803D]'
                                                    }`}
                                                >
                                                    {isVoid ? 'Batal (Void)' : isUnpaid ? 'Belum Lunas' : 'Selesai'}
                                                </span>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => setActiveDrawerTxId(null)}
                                            aria-label="Tutup detail transaksi"
                                            className="compact-control flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#7A6250] transition hover:bg-[#EFE6DC] hover:text-[#1A110B]"
                                        >
                                            <X className="h-5 w-5" aria-hidden="true" />
                                        </button>
                                    </div>

                                    {/* Strip Metadata Transaksi */}
                                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-[#EFE6DC] bg-white p-2.5 text-[12px] sm:grid-cols-3">
                                        <div className="min-w-0">
                                            <div className="text-[10.5px] font-bold tracking-wider text-[#9A8472] uppercase">
                                                Waktu
                                            </div>
                                            <div className="mt-0.5 inline-flex items-center gap-1 font-bold tabular-nums text-[#2B1C14]">
                                                <Clock className="h-3.5 w-3.5 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                                                <span className="truncate">{tx.date_time_label}</span>
                                            </div>
                                        </div>

                                        <div className="min-w-0">
                                            <div className="text-[10.5px] font-bold tracking-wider text-[#9A8472] uppercase">
                                                Kasir
                                            </div>
                                            <div className="mt-0.5 inline-flex items-center gap-1 font-bold text-[#2B1C14]">
                                                <User className="h-3.5 w-3.5 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                                                <span className="truncate">{tx.cashier_name}</span>
                                            </div>
                                        </div>

                                        <div className="col-span-2 min-w-0 sm:col-span-1">
                                            <div className="text-[10.5px] font-bold tracking-wider text-[#9A8472] uppercase">
                                                Tipe &amp; Metode
                                            </div>
                                            <div className="mt-0.5 flex items-center gap-1.5 font-bold text-[#2B1C14]">
                                                <UtensilsCrossed
                                                    className="h-3.5 w-3.5 shrink-0 text-[#8B5A2B]"
                                                    aria-hidden="true"
                                                />
                                                <span className="truncate">{formatOrderType(tx.order_type)}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Isi Modal (Padat, Scroll Hanya Jika Item Banyak) */}
                                <div className="sidebar-scroll space-y-4 overflow-y-auto px-5 py-4">
                                    {isDebt && (
                                        <div
                                            className={`rounded-xl border p-3.5 text-[12.5px] ${
                                                isUnpaid
                                                    ? 'border-[#F3D19C] bg-[#FFF8EB] text-[#92400E]'
                                                    : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-extrabold">
                                                    {tx.customer_name || 'Pelanggan Kasbon'}
                                                </span>
                                                {tx.customer_phone && (
                                                    <span className="text-[11.5px] font-semibold tabular-nums opacity-85">
                                                        {tx.customer_phone}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="mt-1.5 space-y-0.5 text-[12px] tabular-nums">
                                                {tx.paid_amount > 0 && (
                                                    <div>
                                                        {isUnpaid ? 'DP Dibayar:' : 'Total Dibayar:'}{' '}
                                                        <strong>{formatRupiah(tx.paid_amount)}</strong>
                                                    </div>
                                                )}
                                                {isUnpaid && (
                                                    <div>
                                                        Sisa Hutang: <strong>{formatRupiah(tx.due_amount)}</strong>
                                                        {tx.debt_due_date_label
                                                            ? ` · Tempo ${tx.debt_due_date_label}`
                                                            : ''}
                                                    </div>
                                                )}
                                                {tx.debt_notes && <div>Catatan: {tx.debt_notes}</div>}
                                                {!isUnpaid && tx.debt_settled_at_label && (
                                                    <div>
                                                        Dilunasi via{' '}
                                                        <strong>
                                                            {formatPaymentMethod(tx.debt_settled_method || 'cash')}
                                                        </strong>{' '}
                                                        oleh <strong>{tx.debt_settled_by_name || 'Kasir'}</strong> pada{' '}
                                                        {tx.debt_settled_at_label}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {isVoid && (
                                        <div className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[12px] text-[#991B1B]">
                                            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                                            <span>
                                                Dibatalkan oleh <strong>{tx.voided_by_name || 'Pemilik'}</strong>
                                                {tx.voided_at_label ? ` pada ${tx.voided_at_label}` : ''}.
                                            </span>
                                        </div>
                                    )}

                                    {/* Kartu Rincian Item Pesanan */}
                                    <div className="rounded-xl border border-[#EFE6DC] bg-white">
                                        <div className="flex items-center justify-between border-b border-[#F3EAE0] bg-[#FCF9F5] px-4 py-2.5">
                                            <span className="text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                                Rincian Pesanan
                                            </span>
                                            <span className="rounded-full bg-[#F5ECE1] px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-[#6F451E]">
                                                {totalQty} item
                                            </span>
                                        </div>

                                        <div className="divide-y divide-[#F3EAE0] px-4">
                                            {tx.items.map((item) => (
                                                <div
                                                    key={item.id}
                                                    className="flex items-start justify-between gap-3 py-3"
                                                >
                                                    <div className="min-w-0">
                                                        <div className="text-[13.5px] font-bold text-[#1A110B]">
                                                            <span className="mr-1.5 inline-block rounded-md bg-[#FAF1E6] px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums text-[#8B5A2B]">
                                                                {item.qty}x
                                                            </span>
                                                            <span>{item.name}</span>
                                                        </div>
                                                        <div className="mt-0.5 text-[11.5px] text-[#856D5B] tabular-nums">
                                                            {formatRupiah(item.price)} / item
                                                        </div>
                                                        {item.notes && (
                                                            <div className="mt-1 inline-block rounded-md bg-[#FAF4EC] px-2 py-0.5 text-[11.5px] font-medium text-[#7C4E23]">
                                                                Catatan: {item.notes}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="shrink-0 text-[13.5px] font-extrabold tabular-nums text-[#1A110B]">
                                                        {formatRupiah(item.subtotal)}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Ringkasan Pembayaran Rapi */}
                                    <div className="space-y-2 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-4 text-[13px] tabular-nums">
                                        {tx.discount_amount > 0 && (
                                            <>
                                                <div className="flex justify-between text-[#6E5644]">
                                                    <span>Subtotal</span>
                                                    <span className="font-semibold text-[#1A110B]">
                                                        {formatRupiah(tx.subtotal_amount)}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between font-bold text-[#15803D]">
                                                    <span>
                                                        {tx.discount_type === 'percent'
                                                            ? `Diskon (${tx.discount_value}%)`
                                                            : 'Diskon'}
                                                    </span>
                                                    <span>-{formatRupiah(tx.discount_amount)}</span>
                                                </div>
                                            </>
                                        )}

                                        <div className="flex items-baseline justify-between">
                                            <span className="text-[14px] font-extrabold text-[#1A110B]">
                                                {isUnpaid ? 'Sisa Hutang' : 'Total Tagihan'}
                                            </span>
                                            <span
                                                className={`text-[21px] font-extrabold ${
                                                    isUnpaid ? 'text-[#B45309]' : 'text-[#8B5A2B]'
                                                }`}
                                            >
                                                {formatRupiah(isUnpaid ? tx.due_amount : tx.total_amount)}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between border-t border-dashed border-[#DFD0BE] pt-2.5 text-[#6E5644]">
                                            <span>Metode Bayar</span>
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px] font-extrabold ${methodStyle.classes}`}
                                            >
                                                <MethodIcon className="h-3 w-3" aria-hidden="true" />
                                                <span>{formatPaymentMethod(tx.payment_method)}</span>
                                            </span>
                                        </div>

                                        {tx.payment_method === 'cash' && (
                                            <div className="flex items-center justify-between text-[12.5px] text-[#6E5644]">
                                                <span>Uang Diterima {formatRupiah(tx.cash_received)}</span>
                                                <span className="font-extrabold text-[#15803D]">
                                                    Kembalian {formatRupiah(tx.change_amount)}
                                                </span>
                                            </div>
                                        )}

                                        {(tx.payment_method === 'transfer' || tx.debt_settled_method === 'transfer') &&
                                            tx.payment_account_info && (
                                                <div className="rounded-lg border border-[#E8DDD0] bg-white px-3 py-2 text-[12px] text-[#5C4433]">
                                                    Rekening Tujuan:{' '}
                                                    <strong className="font-bold text-[#1A110B]">
                                                        {tx.payment_account_info}
                                                    </strong>
                                                </div>
                                            )}
                                    </div>

                                    {/* Form Pelunasan Kasbon Inline */}
                                    {isUnpaid && settlingMode && (
                                        <div className="animate-pos-item space-y-2.5 rounded-xl border border-[#D8BFA6] bg-[#FFFDFB] p-4">
                                            <div className="text-[12.5px] font-extrabold text-[#1A110B]">
                                                Pilih Metode Pelunasan ({formatRupiah(tx.due_amount)})
                                            </div>
                                            <div className="grid grid-cols-3 gap-2">
                                                {[
                                                    { key: 'cash', label: 'Tunai' },
                                                    { key: 'qris', label: 'QRIS' },
                                                    { key: 'transfer', label: 'Transfer' },
                                                ].map((opt) => (
                                                    <button
                                                        key={opt.key}
                                                        type="button"
                                                        onClick={() => setSettleMethod(opt.key)}
                                                        className={`compact-control h-[36px] rounded-lg border text-[12.5px] font-bold transition ${
                                                            settleMethod === opt.key
                                                                ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white'
                                                                : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#4A3425] hover:bg-[#FAF1E6]'
                                                        }`}
                                                    >
                                                        {opt.label}
                                                    </button>
                                                ))}
                                            </div>

                                            {settleMethod === 'transfer' && (
                                                <select
                                                    value={settleAccountId}
                                                    onChange={(e) => setSettleAccountId(e.target.value)}
                                                    className="h-[40px] w-full rounded-lg border border-[#D9C8B6] bg-white px-3 text-[12.5px] font-semibold text-[#1A110B] outline-none focus:border-[#8B5A2B]"
                                                >
                                                    {paymentAccounts.length === 0 ? (
                                                        <option value="">Belum ada rekening transfer aktif</option>
                                                    ) : (
                                                        paymentAccounts.map((acc) => (
                                                            <option key={acc.id} value={acc.id}>
                                                                {acc.provider_name} · {acc.account_number}
                                                            </option>
                                                        ))
                                                    )}
                                                </select>
                                            )}

                                            <div className="flex gap-2 pt-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setSettlingMode(false)}
                                                    className="compact-control h-[40px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[12.5px] font-bold text-[#5C4433] hover:bg-[#FAF6F0]"
                                                >
                                                    Batal
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={settlingSubmitting}
                                                    onClick={() => handleSettleDebt(tx)}
                                                    className="compact-control flex h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] text-[13px] font-extrabold text-white hover:bg-[#15803D] disabled:opacity-50"
                                                >
                                                    <Check className="h-4 w-4" aria-hidden="true" />
                                                    <span>
                                                        {settlingSubmitting ? 'Memproses...' : 'Konfirmasi Lunas'}
                                                    </span>
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Footer Aksi Bersih */}
                                <div className="safe-bottom-bar shrink-0 border-t border-[#EFE6DC] bg-white px-5 py-4">
                                    {isUnpaid && !settlingMode && (
                                        <div className="mb-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                            <button
                                                type="button"
                                                onClick={() => setSettlingMode(true)}
                                                className={`flex h-[44px] items-center justify-center gap-2 rounded-xl bg-[#16A34A] text-[13px] font-extrabold text-white shadow-xs transition hover:bg-[#15803D] ${
                                                    tx.customer_phone ? '' : 'sm:col-span-2'
                                                }`}
                                            >
                                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                                <span>Tandai Kasbon Lunas</span>
                                            </button>

                                            {tx.customer_phone && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleSendDebtReminder(tx)}
                                                    className="flex h-[44px] items-center justify-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] text-[13px] font-bold text-[#15803D] transition hover:bg-[#DCFCE7]"
                                                >
                                                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                                                    <span>Pengingat WhatsApp</span>
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    <div className="flex flex-col gap-2 sm:flex-row">
                                        {isOwner && !isVoid && (
                                            <button
                                                type="button"
                                                onClick={() => handleVoidTransaction(tx)}
                                                className="flex h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#FECACA] bg-white px-4 text-[13px] font-bold text-[#B91C1C] transition hover:bg-[#FEF2F2] sm:shrink-0"
                                            >
                                                <Ban className="h-4 w-4" aria-hidden="true" />
                                                <span>Batalkan (Void)</span>
                                            </button>
                                        )}

                                        <Link
                                            href={`/struk/${tx.id}`}
                                            className="touch-target flex h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-4 text-[13.5px] font-extrabold text-white shadow-xs transition-all duration-200 hover:from-[#8B5A2B] hover:to-[#6F451E] active:scale-[0.99]"
                                        >
                                            <Printer className="h-4 w-4" aria-hidden="true" />
                                            <span>Lihat / Cetak Struk 58 mm</span>
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        );
                    })()}
                </div>
            )}
        </AppLayout>
    );
}
