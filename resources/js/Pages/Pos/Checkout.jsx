import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    Check,
    Copy,
    Gift,
    Landmark,
    Lock,
    QrCode,
    ShoppingBag,
    Tag,
    Ticket,
    UtensilsCrossed,
    Wallet,
    X,
} from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import BankLogoBadge from '../../Components/BankLogoBadge';
import { formatRupiah } from '../../utils/format';
import { clearPosDraft, loadPosDraft, savePosDraft } from '../../utils/posDraft';
import { kasirSwal, kasirToast, showLockedFeatureAlert } from '../../utils/swal';

function formatThousands(rawDigits) {
    if (!rawDigits) {
        return '';
    }
    const num = Number(rawDigits);
    if (!Number.isFinite(num)) {
        return '';
    }
    return new Intl.NumberFormat('id-ID').format(num);
}

function buildQuickCashOptions(total) {
    if (total <= 0) {
        return [0];
    }

    const candidates = [total];
    const nextFiveThousand = Math.ceil(total / 5000) * 5000;
    const nextTenThousand = Math.ceil(total / 10000) * 10000;

    if (nextFiveThousand > total) {
        candidates.push(nextFiveThousand);
    }
    if (nextTenThousand > total) {
        candidates.push(nextTenThousand);
    }

    const bills = [20000, 50000, 100000, 150000, 200000, 300000, 500000];
    for (const bill of bills) {
        if (bill > total) {
            candidates.push(bill);
        }
    }

    return [...new Set(candidates)].sort((a, b) => a - b).slice(0, 4);
}

const QUICK_ADD_NOMINALS = [5000, 10000, 20000, 50000, 100000];

export default function PosCheckout({ paymentAccounts = [] }) {
    const { auth } = usePage().props;
    const outlet = auth?.outlet;
    const isKasir = auth?.user?.role === 'kasir';
    const currentPlan = String(outlet?.subscription_plan || 'pemula').toLowerCase();
    const isBisnisPlan = currentPlan === 'bisnis';
    const allowDiscount = outlet?.allow_discount ?? true;
    const maxDiscountPercent = outlet?.max_discount_percent ?? 100;

    const initialDraft = useMemo(() => loadPosDraft(outlet?.id), [outlet?.id]);

    const [cart] = useState(initialDraft.cart);
    const [orderType, setOrderType] = useState(initialDraft.orderType);
    const [discountType, setDiscountType] = useState(initialDraft.discountType);
    const [discountValueRaw, setDiscountValueRaw] = useState(initialDraft.discountValueRaw);

    const totalItems = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);
    const subtotalAmount = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.qty, 0), [cart]);

    const discountValueNumber = Number(discountValueRaw) || 0;
    const discountAmount = useMemo(() => {
        if (!allowDiscount || discountType === 'none' || discountValueNumber <= 0 || subtotalAmount <= 0) {
            return 0;
        }
        if (discountType === 'percent') {
            const clampedPct = Math.min(maxDiscountPercent, Math.min(100, discountValueNumber));
            return Math.round(subtotalAmount * (clampedPct / 100));
        }
        return Math.min(subtotalAmount, discountValueNumber);
    }, [allowDiscount, discountType, discountValueNumber, subtotalAmount, maxDiscountPercent]);

    const totalAmount = Math.max(0, subtotalAmount - discountAmount);

    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [cashReceivedRaw, setCashReceivedRaw] = useState(String(totalAmount));
    const [selectedAccountId, setSelectedAccountId] = useState(paymentAccounts[0]?.id || '');
    const [copiedAccountId, setCopiedAccountId] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [checkoutError, setCheckoutError] = useState('');

    // Sinkronkan perubahan tipe pesanan atau diskon kembali ke draf sesi
    useEffect(() => {
        if (cart.length > 0) {
            savePosDraft(outlet?.id, {
                cart,
                orderType,
                discountType,
                discountValueRaw,
            });
        }
    }, [outlet?.id, cart, orderType, discountType, discountValueRaw]);

    // Jika total berubah karena diskon dan sebelumnya uang pas, ikut sesuaikan otomatis
    useEffect(() => {
        setCashReceivedRaw((prev) => {
            if (!prev || Number(prev) === subtotalAmount) {
                return String(totalAmount);
            }
            return prev;
        });
    }, [totalAmount, subtotalAmount]);

    const cashReceivedNumber = Number(cashReceivedRaw) || 0;
    const changeAmount = Math.max(0, cashReceivedNumber - totalAmount);
    const quickCashOptions = useMemo(() => buildQuickCashOptions(totalAmount), [totalAmount]);

    const handleChangeDiscountType = (nextType) => {
        setDiscountType(nextType);
        setDiscountValueRaw('');
    };

    const handleChangeDiscountValue = (raw) => {
        const digits = raw.replace(/\D/g, '');
        if (discountType === 'percent') {
            const numeric = Math.min(maxDiscountPercent, Number(digits || 0));
            setDiscountValueRaw(digits === '' ? '' : String(numeric));
        } else {
            const numeric = Math.min(subtotalAmount, Number(digits || 0));
            setDiscountValueRaw(digits === '' ? '' : String(numeric));
        }
    };

    const handleAddQuickCash = (delta) => {
        const next = Math.min(999999999, cashReceivedNumber + delta);
        setCashReceivedRaw(String(next));
    };

    const handleCopyAccount = (acc) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(acc.account_number);
            setCopiedAccountId(acc.id);
            setTimeout(() => setCopiedAccountId(null), 1800);
        }
    };

    const handleOpenBisnisFeature = (featureName) => {
        if (isBisnisPlan) {
            kasirSwal.fire({
                icon: 'info',
                title: featureName,
                text: `Fitur ${featureName} termasuk dalam paket Bisnis Anda dan sedang disiapkan pada pembaruan berikutnya.`,
                confirmButtonText: 'Mengerti',
            });
            return;
        }

        showLockedFeatureAlert({
            featureName,
            requiredPlan: 'Bisnis',
            isKasir,
            currentPlan,
            onViewPackages: () => router.visit('/paket-langganan'),
        });
    };

    const canSubmitPayment = useMemo(() => {
        if (submitting || cart.length === 0) {
            return false;
        }
        if (paymentMethod === 'cash') {
            return cashReceivedNumber >= totalAmount;
        }
        if (paymentMethod === 'transfer') {
            return Boolean(selectedAccountId);
        }
        return true;
    }, [submitting, cart.length, paymentMethod, cashReceivedNumber, totalAmount, selectedAccountId]);

    const handleCompletePayment = () => {
        if (!canSubmitPayment) {
            return;
        }

        setCheckoutError('');
        setSubmitting(true);

        router.post(
            '/kasir/transaksi',
            {
                order_type: orderType,
                payment_method: paymentMethod,
                discount_type: allowDiscount && discountAmount > 0 ? discountType : 'none',
                discount_value: allowDiscount && discountAmount > 0 ? discountValueNumber : 0,
                cash_received: paymentMethod === 'cash' ? cashReceivedNumber : null,
                payment_account_id: paymentMethod === 'transfer' ? selectedAccountId : null,
                items: cart.map((item) => ({
                    menu_id: item.menu_id,
                    qty: item.qty,
                    notes: item.notes?.trim() || null,
                })),
            },
            {
                onSuccess: () => {
                    clearPosDraft(outlet?.id);
                },
                onError: (errors) => {
                    const firstMsg = Object.values(errors)[0] || 'Gagal mencatat pembayaran. Silakan coba lagi.';
                    setCheckoutError(firstMsg);
                    kasirToast.fire({ icon: 'error', iconColor: '#DC2626', title: firstMsg });
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    if (cart.length === 0) {
        return (
            <AppLayout title="Pembayaran Pesanan" breadcrumbLabel="Pembayaran">
                <Head title="Pembayaran Pesanan" />

                <div className="mx-auto flex max-w-[460px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD0BE] bg-white px-6 py-14 text-center shadow-2xs">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FAF4EB] text-[#B58253]">
                        <ShoppingBag className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <h1 className="mt-4 text-[18px] font-extrabold text-[#1A110B]">Belum ada pesanan untuk dibayar</h1>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#7A6250]">
                        Pilih menu terlebih dahulu di Layar Kasir sebelum melanjutkan ke halaman pembayaran.
                    </p>
                    <Link
                        href="/kasir"
                        className="touch-target mt-5 inline-flex h-[46px] items-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-5 text-[13.5px] font-extrabold text-white shadow-sm transition hover:from-[#8B5A2B] hover:to-[#6F451E]"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Kembali ke Layar Kasir</span>
                    </Link>
                </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout
            title="Pembayaran Pesanan"
            breadcrumbLabel="Pembayaran"
            subtitle={`${orderType === 'dine_in' ? 'Dine In' : 'Take Away'} · ${totalItems} item siap diselesaikan`}
            headerActions={
                <Link
                    href="/kasir"
                    className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3222] shadow-2xs transition hover:bg-[#FAF6F0]"
                >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Ubah Pesanan</span>
                </Link>
            }
        >
            <Head title="Pembayaran Pesanan" />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                {/* KOLOM KIRI (5 col): Ringkasan Pesanan + Member/Poin & Voucher */}
                <div className="space-y-4 lg:col-span-5">
                    <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                        <div className="flex items-center justify-between gap-2 border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4">
                            <div>
                                <h2 className="text-[15.5px] font-extrabold text-[#1A110B]">Ringkasan Pesanan</h2>
                                <p className="text-[12px] font-medium text-[#7A6250] tabular-nums">
                                    {totalItems} item dipilih
                                </p>
                            </div>

                            <div className="inline-flex rounded-lg bg-[#EFE6DC] p-0.5">
                                <button
                                    type="button"
                                    onClick={() => setOrderType('dine_in')}
                                    className={`compact-control inline-flex h-[32px] items-center gap-1 rounded-md px-2.5 text-[11.5px] font-bold transition ${
                                        orderType === 'dine_in'
                                            ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                            : 'text-[#5C4332] hover:text-[#1A110B]'
                                    }`}
                                >
                                    <UtensilsCrossed className="h-3 w-3" aria-hidden="true" />
                                    <span>Dine In</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setOrderType('take_away')}
                                    className={`compact-control inline-flex h-[32px] items-center gap-1 rounded-md px-2.5 text-[11.5px] font-bold transition ${
                                        orderType === 'take_away'
                                            ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                            : 'text-[#5C4332] hover:text-[#1A110B]'
                                    }`}
                                >
                                    <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                                    <span>Take Away</span>
                                </button>
                            </div>
                        </div>

                        {/* Daftar Item */}
                        <div className="sidebar-scroll max-h-[290px] divide-y divide-[#F3EAE0] overflow-y-auto px-5 py-2">
                            {cart.map((item) => (
                                <div key={item.menu_id} className="flex items-start justify-between gap-3 py-3">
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
                                            <div className="mt-1 inline-block rounded-md bg-[#FAF4EC] px-2 py-0.5 text-[11px] font-medium text-[#7C4E23]">
                                                Catatan: {item.notes}
                                            </div>
                                        )}
                                    </div>
                                    <div className="shrink-0 text-[13.5px] font-extrabold tabular-nums text-[#1A110B]">
                                        {formatRupiah(item.price * item.qty)}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Diskon & Total */}
                        <div className="space-y-3 border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4">
                            {allowDiscount && (
                                <div className="rounded-xl border border-[#EAE0D5] bg-white p-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#5C4433]">
                                            <Tag className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                            <span>Diskon Transaksi</span>
                                        </span>
                                        <div className="inline-flex rounded-lg bg-[#EFE6DC] p-0.5">
                                            {[
                                                { key: 'none', label: 'Tanpa' },
                                                { key: 'nominal', label: 'Rp' },
                                                { key: 'percent', label: '%' },
                                            ].map((opt) => (
                                                <button
                                                    key={opt.key}
                                                    type="button"
                                                    onClick={() => handleChangeDiscountType(opt.key)}
                                                    className={`compact-control rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                                                        discountType === opt.key
                                                            ? 'bg-[#8B5A2B] text-white'
                                                            : 'text-[#5C4332] hover:text-[#1A110B]'
                                                    }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {discountType !== 'none' && (
                                        <div className="animate-pos-item mt-2.5 flex items-center gap-2">
                                            <div className="relative flex-1">
                                                {discountType === 'nominal' && (
                                                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[12px] font-bold text-[#856D5B]">
                                                        Rp
                                                    </span>
                                                )}
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    value={
                                                        discountType === 'nominal'
                                                            ? formatThousands(discountValueRaw)
                                                            : discountValueRaw
                                                    }
                                                    onChange={(e) => handleChangeDiscountValue(e.target.value)}
                                                    placeholder={
                                                        discountType === 'percent'
                                                            ? `Maks. ${maxDiscountPercent}%`
                                                            : 'Masukkan nominal diskon'
                                                    }
                                                    className={`h-[38px] w-full rounded-lg border border-[#D9C8B6] bg-[#FCF9F5] pr-3 text-[13px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white ${
                                                        discountType === 'nominal' ? 'pl-9' : 'pl-3'
                                                    }`}
                                                />
                                            </div>
                                            <span className="shrink-0 text-[12.5px] font-extrabold tabular-nums text-[#15803D]">
                                                -{formatRupiah(discountAmount)}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="space-y-1.5 text-[13px] tabular-nums">
                                <div className="flex justify-between text-[#6E5644]">
                                    <span>Subtotal ({totalItems} item)</span>
                                    <span className="font-semibold text-[#2B1C14]">{formatRupiah(subtotalAmount)}</span>
                                </div>
                                {discountAmount > 0 && (
                                    <div className="flex justify-between font-bold text-[#15803D]">
                                        <span>
                                            {discountType === 'percent'
                                                ? `Diskon (${discountValueNumber}%)`
                                                : 'Diskon Nominal'}
                                        </span>
                                        <span>-{formatRupiah(discountAmount)}</span>
                                    </div>
                                )}
                                <div className="flex items-baseline justify-between border-t border-dashed border-[#DFD0BE] pt-2.5">
                                    <span className="text-[14.5px] font-extrabold text-[#1A110B]">Total Tagihan</span>
                                    <span className="text-[24px] font-extrabold tracking-tight text-[#8B5A2B]">
                                        {formatRupiah(totalAmount)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Pelanggan, Poin & Voucher (Sesuai Bagian 8 PRD — Paket Bisnis) */}
                    <section className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-[12px] font-extrabold tracking-wide text-[#5C4433] uppercase">
                                Pelanggan &amp; Promo
                            </span>
                            <span className="rounded-full bg-[#FAF1E6] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#8B5A2B]">
                                Paket Bisnis
                            </span>
                        </div>

                        <div className="space-y-2">
                            <button
                                type="button"
                                onClick={() => handleOpenBisnisFeature('Member & Poin Pelanggan')}
                                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] px-3.5 py-3 text-left transition hover:border-[#D4B494] hover:bg-[#FAF4EC]"
                            >
                                <div className="flex min-w-0 items-center gap-3">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                        <Gift className="h-4 w-4" aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0">
                                        <div className="text-[13px] font-extrabold text-[#1A110B]">
                                            Member &amp; Poin Pelanggan
                                        </div>
                                        <div className="truncate text-[11.5px] text-[#7A6250]">
                                            Catat nomor HP member untuk kumpul &amp; tukar poin
                                        </div>
                                    </div>
                                </div>
                                {!isBisnisPlan && (
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E5D6C5] bg-white px-2 py-1 text-[10.5px] font-extrabold text-[#7A6250]">
                                        <Lock className="h-3 w-3 text-[#8B5A2B]" aria-hidden="true" />
                                        <span>Bisnis</span>
                                    </span>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => handleOpenBisnisFeature('Voucher & Promo')}
                                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] px-3.5 py-3 text-left transition hover:border-[#D4B494] hover:bg-[#FAF4EC]"
                            >
                                <div className="flex min-w-0 items-center gap-3">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                        <Ticket className="h-4 w-4" aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0">
                                        <div className="text-[13px] font-extrabold text-[#1A110B]">
                                            Voucher &amp; Promo
                                        </div>
                                        <div className="truncate text-[11.5px] text-[#7A6250]">
                                            Terapkan kode promo atau potongan khusus pelanggan
                                        </div>
                                    </div>
                                </div>
                                {!isBisnisPlan && (
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E5D6C5] bg-white px-2 py-1 text-[10.5px] font-extrabold text-[#7A6250]">
                                        <Lock className="h-3 w-3 text-[#8B5A2B]" aria-hidden="true" />
                                        <span>Bisnis</span>
                                    </span>
                                )}
                            </button>
                        </div>
                    </section>
                </div>

                {/* KOLOM KANAN (7 col): Metode & Proses Pembayaran Lega */}
                <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs lg:col-span-7">
                    <div className="border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4 sm:px-6">
                        <h2 className="text-[16px] font-extrabold text-[#1A110B]">Pilih Metode Pembayaran</h2>
                        <p className="text-[12.5px] text-[#7A6250]">
                            Pilih metode yang digunakan pelanggan lalu konfirmasi setelah pembayaran diterima
                        </p>
                    </div>

                    <div className="space-y-5 p-5 sm:p-6">
                        {/* 3 Kartu Metode Pembayaran */}
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                            {[
                                {
                                    key: 'cash',
                                    label: 'Tunai',
                                    desc: 'Kembalian otomatis',
                                    icon: Wallet,
                                },
                                {
                                    key: 'qris',
                                    label: 'QRIS Statis',
                                    desc: 'Pindai QR outlet',
                                    icon: QrCode,
                                },
                                {
                                    key: 'transfer',
                                    label: 'Transfer',
                                    desc: 'Bank & E-Wallet',
                                    icon: Landmark,
                                },
                            ].map((tab) => {
                                const Icon = tab.icon;
                                const active = paymentMethod === tab.key;
                                return (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        onClick={() => {
                                            setPaymentMethod(tab.key);
                                            setCheckoutError('');
                                        }}
                                        className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all duration-200 active:scale-[0.985] sm:flex-col sm:items-start sm:gap-2 ${
                                            active
                                                ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white shadow-sm'
                                                : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#2B1C14] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                                        }`}
                                    >
                                        <span
                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                                active ? 'bg-white/15 text-white' : 'bg-white text-[#8B5A2B] shadow-2xs'
                                            }`}
                                        >
                                            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                                        </span>
                                        <div>
                                            <div className="text-[14px] font-extrabold">{tab.label}</div>
                                            <div
                                                className={`text-[11.5px] font-medium ${
                                                    active ? 'text-white/80' : 'text-[#7A6250]'
                                                }`}
                                            >
                                                {tab.desc}
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {checkoutError && (
                            <div className="animate-pos-item flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] font-semibold text-[#B91C1C]">
                                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>{checkoutError}</span>
                            </div>
                        )}

                        {/* KONTEN TUNAI */}
                        {paymentMethod === 'cash' && (
                            <div className="animate-pos-item space-y-4">
                                <div>
                                    <label
                                        htmlFor="cash_received"
                                        className="mb-1.5 block text-[13px] font-bold text-[#2B1C14]"
                                    >
                                        Uang Tunai Diterima
                                    </label>
                                    <div className="relative">
                                        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[18px] font-extrabold text-[#856D5B]">
                                            Rp
                                        </span>
                                        <input
                                            id="cash_received"
                                            type="text"
                                            inputMode="numeric"
                                            value={formatThousands(cashReceivedRaw)}
                                            onChange={(e) =>
                                                setCashReceivedRaw(e.target.value.replace(/\D/g, '').slice(0, 10))
                                            }
                                            placeholder="0"
                                            className="h-[58px] w-full rounded-xl border-2 border-[#8B5A2B] bg-white pr-11 pl-12 text-[24px] font-extrabold tabular-nums text-[#1A110B] transition outline-none focus:ring-4 focus:ring-[#8B5A2B]/12"
                                        />
                                        {cashReceivedRaw && (
                                            <button
                                                type="button"
                                                onClick={() => setCashReceivedRaw('')}
                                                aria-label="Hapus nominal"
                                                className="compact-control absolute top-1/2 right-3 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#8D735F] hover:bg-[#F4ECE2] hover:text-[#1A110B]"
                                            >
                                                <X className="h-4 w-4" aria-hidden="true" />
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Pecahan Pas & Bulat Terdekat */}
                                <div>
                                    <div className="mb-2 text-[11.5px] font-bold text-[#7A6250]">Pilihan Cepat</div>
                                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                        {quickCashOptions.map((nom, idx) => {
                                            const active = cashReceivedNumber === nom;
                                            return (
                                                <button
                                                    key={nom}
                                                    type="button"
                                                    onClick={() => setCashReceivedRaw(String(nom))}
                                                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-center text-[13px] font-bold tabular-nums transition-all active:scale-[0.97] ${
                                                        active
                                                            ? 'border-[#8B5A2B] bg-[#FAF1E6] text-[#6F451E] ring-1 ring-[#8B5A2B]/30'
                                                            : 'border-[#E2D4C4] bg-[#FCF9F5] text-[#4A3222] hover:border-[#C7A27E] hover:bg-[#F5ECE1]'
                                                    }`}
                                                >
                                                    {idx === 0 ? 'Uang Pas' : formatRupiah(nom)}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Tombol Tambah Nominal (Nyaman di Tablet Layar Sentuh) */}
                                <div>
                                    <div className="mb-2 text-[11.5px] font-bold text-[#7A6250]">
                                        Tambah Uang Pecahan
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {QUICK_ADD_NOMINALS.map((nom) => (
                                            <button
                                                key={nom}
                                                type="button"
                                                onClick={() => handleAddQuickCash(nom)}
                                                className="compact-control h-[36px] rounded-lg border border-[#E5D9CA] bg-white px-3 text-[12px] font-bold tabular-nums text-[#5C4433] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6] hover:text-[#6F451E] active:scale-95"
                                            >
                                                +{formatRupiah(nom)}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Kartu Status Kembalian */}
                                <div
                                    className={`flex items-center justify-between rounded-2xl border px-5 py-4 transition-colors duration-200 ${
                                        cashReceivedNumber < totalAmount
                                            ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                                            : 'border-[#86EFAC] bg-[#ECFDF5] text-[#15803D]'
                                    }`}
                                >
                                    <div>
                                        <div className="text-[12px] font-extrabold tracking-wide uppercase">
                                            {cashReceivedNumber < totalAmount
                                                ? 'Uang Masih Kurang'
                                                : cashReceivedNumber === totalAmount
                                                  ? 'Uang Pas'
                                                  : 'Kembalian Pelanggan'}
                                        </div>
                                        <div className="mt-0.5 text-[12.5px] font-medium tabular-nums opacity-85">
                                            Diterima {formatRupiah(cashReceivedNumber)} dari total{' '}
                                            {formatRupiah(totalAmount)}
                                        </div>
                                    </div>
                                    <div className="text-[26px] font-extrabold tracking-tight tabular-nums">
                                        {cashReceivedNumber >= totalAmount
                                            ? formatRupiah(changeAmount)
                                            : formatRupiah(totalAmount - cashReceivedNumber)}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* KONTEN QRIS STATIS */}
                        {paymentMethod === 'qris' && (
                            <div className="animate-pos-item space-y-4">
                                <div className="rounded-2xl border border-[#EAE0D5] bg-[#FAF6F0] p-6 text-center">
                                    {outlet?.qris_image_url ? (
                                        <>
                                            <div className="text-[14px] font-extrabold text-[#1A110B]">
                                                {outlet.name} · QRIS Statis
                                            </div>
                                            <div className="mx-auto mt-3 inline-block rounded-2xl border border-[#E5D9CA] bg-white p-3 shadow-xs">
                                                <img
                                                    src={outlet.qris_image_url}
                                                    alt="QRIS Statis Outlet"
                                                    className="max-h-[280px] w-auto rounded-xl object-contain"
                                                />
                                            </div>
                                            <p className="mt-3.5 text-[13px] text-[#5C4433]">
                                                Minta pelanggan memindai kode di atas dan membayar tepat sebesar{' '}
                                                <strong className="font-extrabold tabular-nums text-[#8B5A2B]">
                                                    {formatRupiah(totalAmount)}
                                                </strong>
                                                .
                                            </p>
                                        </>
                                    ) : (
                                        <div className="py-8">
                                            <QrCode className="mx-auto h-12 w-12 text-[#B58253]" aria-hidden="true" />
                                            <p className="mt-3 text-[15px] font-extrabold text-[#2B1C14]">
                                                Gambar QRIS outlet belum diunggah
                                            </p>
                                            <p className="mx-auto mt-1 max-w-[360px] text-[12.5px] text-[#7A6250]">
                                                Anda tetap dapat mencatat transaksi QRIS ini secara manual, atau unggah
                                                gambar QRIS di menu Pengaturan Outlet.
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-start gap-2.5 rounded-xl border border-[#F3D19C] bg-[#FFF8EB] px-4 py-3 text-[12.5px] text-[#854D0E]">
                                    <AlertCircle
                                        className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        Pastikan notifikasi dana masuk sudah muncul pada aplikasi QRIS / HP outlet
                                        sebelum menekan tombol konfirmasi.
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* KONTEN TRANSFER BANK / E-WALLET */}
                        {paymentMethod === 'transfer' && (
                            <div className="animate-pos-item space-y-3.5">
                                {paymentAccounts.length === 0 ? (
                                    <div className="rounded-2xl border border-dashed border-[#DFD0BE] bg-[#FAF6F0] px-6 py-10 text-center">
                                        <Landmark className="mx-auto h-10 w-10 text-[#B58253]" aria-hidden="true" />
                                        <p className="mt-3 text-[15px] font-extrabold text-[#2B1C14]">
                                            Belum ada rekening transfer aktif
                                        </p>
                                        <p className="mx-auto mt-1 max-w-[360px] text-[12.5px] text-[#7A6250]">
                                            Pemilik outlet dapat menambahkan rekening bank atau e-wallet di menu
                                            Pengaturan Outlet.
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        <p className="text-[13px] font-bold text-[#2B1C14]">
                                            Pilih rekening bank atau e-wallet tujuan transfer pelanggan:
                                        </p>
                                        <div className="space-y-2.5">
                                            {paymentAccounts.map((acc) => {
                                                const active = selectedAccountId === acc.id;
                                                return (
                                                    <div
                                                        key={acc.id}
                                                        onClick={() => setSelectedAccountId(acc.id)}
                                                        role="button"
                                                        tabIndex={0}
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter' || e.key === ' ') {
                                                                setSelectedAccountId(acc.id);
                                                            }
                                                        }}
                                                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 transition-all ${
                                                            active
                                                                ? 'border-[#8B5A2B] bg-[#FFFDF9] shadow-2xs ring-1 ring-[#8B5A2B]/25'
                                                                : 'border-[#EAE0D5] bg-[#FCF9F5] hover:border-[#C7A27E]'
                                                        }`}
                                                    >
                                                        <div className="flex min-w-0 items-center gap-3.5">
                                                            <BankLogoBadge
                                                                providerName={acc.provider_name}
                                                                size="md"
                                                            />
                                                            <div className="min-w-0">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="text-[13px] font-extrabold text-[#6F451E]">
                                                                        {acc.provider_name}
                                                                    </span>
                                                                    {active && (
                                                                        <span className="rounded-full bg-[#8B5A2B] px-2 py-0.5 text-[10px] font-extrabold text-white">
                                                                            Dipilih
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="mt-0.5 text-[17px] font-extrabold tabular-nums text-[#1A110B]">
                                                                    {acc.account_number}
                                                                </div>
                                                                <div className="truncate text-[12px] font-medium text-[#6E5644]">
                                                                    a.n. {acc.account_holder}
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleCopyAccount(acc);
                                                            }}
                                                            className="compact-control inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#DECBB6] bg-white px-3 text-[12px] font-bold text-[#4A3222] transition hover:bg-[#F3EAE0]"
                                                        >
                                                            {copiedAccountId === acc.id ? (
                                                                <>
                                                                    <Check className="h-3.5 w-3.5 text-[#15803D]" />
                                                                    <span className="text-[#15803D]">Disalin</span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Copy className="h-3.5 w-3.5" />
                                                                    <span>Salin</span>
                                                                </>
                                                            )}
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <div className="flex items-start gap-2.5 rounded-xl border border-[#F3D19C] bg-[#FFF8EB] px-4 py-3 text-[12.5px] text-[#854D0E]">
                                            <AlertCircle
                                                className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                Pastikan transfer sebesar{' '}
                                                <strong className="tabular-nums">{formatRupiah(totalAmount)}</strong>{' '}
                                                sudah masuk ke mutasi rekening sebelum menekan konfirmasi.
                                            </span>
                                        </div>
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Footer Konfirmasi Pembayaran */}
                    <div className="flex flex-col-reverse gap-2.5 border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                        <Link
                            href="/kasir"
                            className="touch-target flex h-[50px] items-center justify-center rounded-xl border border-[#DFD1C2] bg-white px-5 text-[13.5px] font-bold text-[#4A3222] transition hover:bg-[#F5EFE8]"
                        >
                            Kembali ke Kasir
                        </Link>
                        <button
                            type="button"
                            disabled={!canSubmitPayment}
                            onClick={handleCompletePayment}
                            className="flex h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] text-[14.5px] font-extrabold text-white shadow-[0_6px_18px_rgba(139,90,43,0.22)] transition-all duration-200 hover:from-[#8B5A2B] hover:to-[#6F451E] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
                        >
                            <Check className="h-5 w-5" aria-hidden="true" />
                            <span>
                                {submitting
                                    ? 'Mencatat Pembayaran...'
                                    : paymentMethod === 'cash'
                                      ? 'Simpan & Tampilkan Struk'
                                      : 'Konfirmasi Dana Masuk & Tampilkan Struk'}
                            </span>
                        </button>
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
