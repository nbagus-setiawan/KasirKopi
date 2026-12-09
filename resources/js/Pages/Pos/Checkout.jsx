import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    BookOpen,
    Check,
    Copy,
    Delete,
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
    const nextTenThousand = Math.ceil(total / 10000) * 10000;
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

const PAYMENT_TABS = [
    { key: 'cash', label: 'Tunai', icon: Wallet },
    { key: 'qris', label: 'QRIS', icon: QrCode },
    { key: 'transfer', label: 'Transfer', icon: Landmark },
    { key: 'debt', label: 'Kasbon', icon: BookOpen },
];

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
    const [cashTouchedByNumpad, setCashTouchedByNumpad] = useState(false);
    const [selectedAccountId, setSelectedAccountId] = useState(paymentAccounts[0]?.id || '');
    const [copiedAccountId, setCopiedAccountId] = useState(null);

    // State khusus metode Kasbon / Hutang Pelanggan
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [debtPaidRaw, setDebtPaidRaw] = useState('');
    const [debtDueDate, setDebtDueDate] = useState('');
    const [debtNotes, setDebtNotes] = useState('');

    const [submitting, setSubmitting] = useState(false);
    const [checkoutError, setCheckoutError] = useState('');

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

    const debtPaidNumber = Number(debtPaidRaw) || 0;
    const debtDueAmount = Math.max(0, totalAmount - debtPaidNumber);
    const debtPaidExceedsTotal = totalAmount > 0 && debtPaidNumber >= totalAmount;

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

    const handleNumpadTap = (key) => {
        if (key === 'clear') {
            setCashReceivedRaw('');
            setCashTouchedByNumpad(true);
            return;
        }
        if (key === 'exact') {
            setCashReceivedRaw(String(totalAmount));
            setCashTouchedByNumpad(false);
            return;
        }
        if (key === 'backspace') {
            setCashReceivedRaw((prev) => prev.slice(0, -1));
            setCashTouchedByNumpad(true);
            return;
        }

        // Jika masih nilai default "Uang Pas" dan kasir mulai mengetik angka, ganti dari awal
        setCashReceivedRaw((prev) => {
            const base = !cashTouchedByNumpad ? '' : prev;
            const next = (base + key).replace(/^0+(?=\d)/, '').slice(0, 10);
            return next;
        });
        setCashTouchedByNumpad(true);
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
        if (paymentMethod === 'debt') {
            return customerName.trim().length > 0 && !debtPaidExceedsTotal;
        }
        return true;
    }, [
        submitting,
        cart.length,
        paymentMethod,
        cashReceivedNumber,
        totalAmount,
        selectedAccountId,
        customerName,
        debtPaidExceedsTotal,
    ]);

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
                customer_name: paymentMethod === 'debt' ? customerName.trim() : null,
                customer_phone: paymentMethod === 'debt' ? customerPhone.trim() || null : null,
                paid_amount: paymentMethod === 'debt' ? debtPaidNumber : null,
                debt_due_date: paymentMethod === 'debt' ? debtDueDate || null : null,
                debt_notes: paymentMethod === 'debt' ? debtNotes.trim() || null : null,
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
            <AppLayout title="Pembayaran" breadcrumbLabel="Pembayaran">
                <Head title="Pembayaran" />

                <div className="mx-auto flex max-w-[440px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD0BE] bg-white px-6 py-14 text-center shadow-2xs">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FAF4EB] text-[#B58253]">
                        <ShoppingBag className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <h1 className="mt-4 text-[18px] font-extrabold text-[#1A110B]">Belum ada pesanan untuk dibayar</h1>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#7A6250]">
                        Pilih menu terlebih dahulu di Layar Kasir sebelum melanjutkan ke pembayaran.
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
            title="Pembayaran"
            breadcrumbLabel="Pembayaran"
            subtitle={`${orderType === 'dine_in' ? 'Dine In' : 'Take Away'} · ${totalItems} item pesanan`}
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
            <Head title="Pembayaran" />

            <div className="mx-auto grid max-w-[1160px] grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                {/* KOLOM KIRI (5 col): 1 Kartu Nota Pesanan Bersih Tanpa Kotak Bertumpuk */}
                <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs lg:col-span-5">
                    {/* Header Nota */}
                    <div className="flex items-center justify-between gap-2 border-b border-[#F0E7DD] px-5 py-4">
                        <div className="flex items-center gap-2">
                            <h2 className="text-[15.5px] font-extrabold text-[#1A110B]">Rincian Pesanan</h2>
                            <span className="rounded-full bg-[#FAF1E6] px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-[#8B5A2B]">
                                {totalItems} item
                            </span>
                        </div>

                        <div className="inline-flex rounded-lg bg-[#F4ECE2] p-0.5">
                            <button
                                type="button"
                                onClick={() => setOrderType('dine_in')}
                                className={`compact-control inline-flex h-[30px] items-center gap-1 rounded-md px-2.5 text-[11.5px] font-bold transition ${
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
                                className={`compact-control inline-flex h-[30px] items-center gap-1 rounded-md px-2.5 text-[11.5px] font-bold transition ${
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

                    {/* Daftar Item Pesanan */}
                    <div className="sidebar-scroll max-h-[260px] divide-y divide-[#F5EEE6] overflow-y-auto px-5 py-1">
                        {cart.map((item) => (
                            <div key={item.menu_id} className="flex items-start justify-between gap-3 py-3">
                                <div className="min-w-0">
                                    <div className="text-[13.5px] font-bold text-[#1A110B]">
                                        <span className="mr-1.5 font-extrabold tabular-nums text-[#8B5A2B]">
                                            {item.qty}x
                                        </span>
                                        <span>{item.name}</span>
                                    </div>
                                    <div className="text-[11.5px] text-[#856D5B] tabular-nums">
                                        {formatRupiah(item.price)}
                                        {item.notes ? ` · ${item.notes}` : ''}
                                    </div>
                                </div>
                                <div className="shrink-0 text-[13.5px] font-extrabold tabular-nums text-[#1A110B]">
                                    {formatRupiah(item.price * item.qty)}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Baris Tipis Penyesuaian: Diskon, Member & Poin, Voucher */}
                    <div className="divide-y divide-[#F2E9DF] border-t border-[#EFE6DC] px-5">
                        {allowDiscount && (
                            <div className="py-3">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-2 text-[12.5px] font-bold text-[#3D271A]">
                                        <Tag className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                        <span>Diskon</span>
                                    </span>
                                    <div className="inline-flex rounded-lg bg-[#F4ECE2] p-0.5">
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
                                                        : 'Nominal diskon'
                                                }
                                                className={`h-[36px] w-full rounded-lg border border-[#D9C8B6] bg-[#FCF9F5] pr-3 text-[13px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white ${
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

                        <button
                            type="button"
                            onClick={() => handleOpenBisnisFeature('Member & Poin Pelanggan')}
                            className="compact-control flex w-full items-center justify-between gap-2 py-3 text-left transition hover:text-[#8B5A2B]"
                        >
                            <span className="inline-flex items-center gap-2 text-[12.5px] font-bold text-[#3D271A]">
                                <Gift className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                <span>Member &amp; Poin Pelanggan</span>
                            </span>
                            {!isBisnisPlan ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF1E6] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#8B5A2B]">
                                    <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                                    <span>Bisnis</span>
                                </span>
                            ) : (
                                <span className="text-[11.5px] font-semibold text-[#856D5B]">Pilih</span>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => handleOpenBisnisFeature('Voucher & Promo')}
                            className="compact-control flex w-full items-center justify-between gap-2 py-3 text-left transition hover:text-[#8B5A2B]"
                        >
                            <span className="inline-flex items-center gap-2 text-[12.5px] font-bold text-[#3D271A]">
                                <Ticket className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                <span>Voucher &amp; Promo</span>
                            </span>
                            {!isBisnisPlan ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF1E6] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#8B5A2B]">
                                    <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                                    <span>Bisnis</span>
                                </span>
                            ) : (
                                <span className="text-[11.5px] font-semibold text-[#856D5B]">Pilih</span>
                            )}
                        </button>
                    </div>

                    {/* Total Tagihan */}
                    <div className="border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4 tabular-nums">
                        {discountAmount > 0 && (
                            <div className="mb-2 space-y-1 text-[12.5px]">
                                <div className="flex justify-between text-[#7A6250]">
                                    <span>Subtotal</span>
                                    <span>{formatRupiah(subtotalAmount)}</span>
                                </div>
                                <div className="flex justify-between font-bold text-[#15803D]">
                                    <span>
                                        {discountType === 'percent'
                                            ? `Diskon (${discountValueNumber}%)`
                                            : 'Diskon Nominal'}
                                    </span>
                                    <span>-{formatRupiah(discountAmount)}</span>
                                </div>
                            </div>
                        )}
                        <div className="flex items-baseline justify-between">
                            <span className="text-[14px] font-extrabold text-[#3D271A]">Total Tagihan</span>
                            <span className="text-[26px] font-extrabold tracking-tight text-[#8B5A2B]">
                                {formatRupiah(totalAmount)}
                            </span>
                        </div>
                    </div>
                </section>

                {/* KOLOM KANAN (7 col): Panel Pembayaran Terpadu (Tunai / QRIS / Transfer / Kasbon) */}
                <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs lg:col-span-7">
                    {/* 4 Tab Metode Pembayaran Ringkas */}
                    <div className="border-b border-[#EFE6DC] bg-[#FCF9F5] p-3.5 sm:px-6 sm:py-4">
                        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#EFE6DC] p-1 sm:grid-cols-4">
                            {PAYMENT_TABS.map((tab) => {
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
                                        className={`flex h-[42px] items-center justify-center gap-1.5 rounded-lg text-[13px] font-extrabold transition-all duration-200 ${
                                            active
                                                ? 'bg-[#8B5A2B] text-white shadow-xs'
                                                : 'text-[#4A3222] hover:bg-white/75'
                                        }`}
                                    >
                                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        <span>{tab.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="space-y-4 p-5 sm:p-6">
                        {checkoutError && (
                            <div className="animate-pos-item flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] font-semibold text-[#B91C1C]">
                                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>{checkoutError}</span>
                            </div>
                        )}

                        {/* TAB 1: TUNAI (Input Rp + 4 Pilihan Cepat + Keypad Angka Kasir) */}
                        {paymentMethod === 'cash' && (
                            <div className="animate-pos-item space-y-4">
                                <div>
                                    <div className="mb-1.5 flex items-center justify-between">
                                        <label
                                            htmlFor="cash_received"
                                            className="text-[12.5px] font-bold text-[#3D271A]"
                                        >
                                            Uang Tunai Diterima
                                        </label>
                                        <span className="text-[11.5px] font-semibold text-[#856D5B] tabular-nums">
                                            Tagihan {formatRupiah(totalAmount)}
                                        </span>
                                    </div>
                                    <div className="relative">
                                        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[18px] font-extrabold text-[#856D5B]">
                                            Rp
                                        </span>
                                        <input
                                            id="cash_received"
                                            type="text"
                                            inputMode="numeric"
                                            value={formatThousands(cashReceivedRaw)}
                                            onChange={(e) => {
                                                setCashReceivedRaw(e.target.value.replace(/\D/g, '').slice(0, 10));
                                                setCashTouchedByNumpad(true);
                                            }}
                                            placeholder="0"
                                            className="h-[56px] w-full rounded-xl border-2 border-[#8B5A2B] bg-white pr-11 pl-12 text-[24px] font-extrabold tabular-nums text-[#1A110B] transition outline-none focus:ring-4 focus:ring-[#8B5A2B]/12"
                                        />
                                        {cashReceivedRaw && (
                                            <button
                                                type="button"
                                                onClick={() => handleNumpadTap('clear')}
                                                aria-label="Hapus nominal"
                                                className="compact-control absolute top-1/2 right-3 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#8D735F] hover:bg-[#F4ECE2] hover:text-[#1A110B]"
                                            >
                                                <X className="h-4 w-4" aria-hidden="true" />
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* 4 Pilihan Cepat (Tanpa Duplikasi) */}
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {quickCashOptions.map((nom, idx) => {
                                        const active = cashReceivedNumber === nom;
                                        return (
                                            <button
                                                key={nom}
                                                type="button"
                                                onClick={() => {
                                                    setCashReceivedRaw(String(nom));
                                                    setCashTouchedByNumpad(false);
                                                }}
                                                className={`h-[42px] rounded-xl border px-2 text-center text-[13px] font-bold tabular-nums transition-all active:scale-[0.97] ${
                                                    active
                                                        ? 'border-[#8B5A2B] bg-[#FAF1E6] text-[#6F451E] ring-1 ring-[#8B5A2B]/30'
                                                        : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#4A3222] hover:border-[#C7A27E] hover:bg-[#F5ECE1]'
                                                }`}
                                            >
                                                {idx === 0 ? 'Uang Pas' : formatRupiah(nom)}
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Keypad Angka Kasir Rapi */}
                                <div className="grid grid-cols-4 gap-2">
                                    {[
                                        { key: '7', label: '7' },
                                        { key: '8', label: '8' },
                                        { key: '9', label: '9' },
                                        { key: 'backspace', label: 'Hapus', kind: 'action' },
                                        { key: '4', label: '4' },
                                        { key: '5', label: '5' },
                                        { key: '6', label: '6' },
                                        { key: 'clear', label: 'C', kind: 'muted' },
                                        { key: '1', label: '1' },
                                        { key: '2', label: '2' },
                                        { key: '3', label: '3' },
                                        { key: '000', label: '000', kind: 'accent' },
                                    ].map((btn) => (
                                        <button
                                            key={btn.key}
                                            type="button"
                                            onClick={() => handleNumpadTap(btn.key)}
                                            className={`flex h-[46px] items-center justify-center rounded-xl border text-[15px] font-extrabold tabular-nums transition-all active:scale-95 ${
                                                btn.kind === 'action'
                                                    ? 'border-[#E5D9CA] bg-[#FAF4EC] text-[#6F451E] hover:bg-[#F0E2D2]'
                                                    : btn.kind === 'muted'
                                                      ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]'
                                                      : btn.kind === 'accent'
                                                        ? 'border-[#E2D0BC] bg-[#FAF1E6] text-[#8B5A2B] hover:bg-[#F1E2D0]'
                                                        : 'border-[#EAE0D5] bg-white text-[#1A110B] hover:border-[#C7A27E] hover:bg-[#FCF9F5]'
                                            }`}
                                        >
                                            {btn.key === 'backspace' ? (
                                                <Delete className="h-4 w-4" aria-hidden="true" />
                                            ) : (
                                                btn.label
                                            )}
                                        </button>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={() => handleNumpadTap('0')}
                                        className="col-span-2 flex h-[46px] items-center justify-center rounded-xl border border-[#EAE0D5] bg-white text-[15px] font-extrabold tabular-nums text-[#1A110B] transition-all hover:border-[#C7A27E] hover:bg-[#FCF9F5] active:scale-95"
                                    >
                                        0
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleNumpadTap('exact')}
                                        className="col-span-2 flex h-[46px] items-center justify-center rounded-xl border border-[#D8BFA6] bg-[#FAF1E6] text-[13.5px] font-extrabold text-[#6F451E] transition-all hover:bg-[#F1E2D0] active:scale-95"
                                    >
                                        Nominal Pas
                                    </button>
                                </div>

                                {/* Status Kembalian */}
                                <div
                                    className={`flex items-center justify-between rounded-xl border px-4 py-3.5 transition-colors ${
                                        cashReceivedNumber < totalAmount
                                            ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                                            : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                                    }`}
                                >
                                    <div>
                                        <div className="text-[11.5px] font-extrabold tracking-wide uppercase">
                                            {cashReceivedNumber < totalAmount
                                                ? 'Uang Masih Kurang'
                                                : cashReceivedNumber === totalAmount
                                                  ? 'Uang Pas'
                                                  : 'Kembalian Pelanggan'}
                                        </div>
                                        <div className="text-[12px] font-medium tabular-nums opacity-85">
                                            Diterima {formatRupiah(cashReceivedNumber)}
                                        </div>
                                    </div>
                                    <div className="text-[22px] font-extrabold tabular-nums">
                                        {cashReceivedNumber >= totalAmount
                                            ? formatRupiah(changeAmount)
                                            : formatRupiah(totalAmount - cashReceivedNumber)}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 2: QRIS STATIS */}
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
                                                    className="max-h-[260px] w-auto rounded-xl object-contain"
                                                />
                                            </div>
                                            <p className="mt-3 text-[13px] text-[#5C4433]">
                                                Nominal pembayaran:{' '}
                                                <strong className="font-extrabold tabular-nums text-[#8B5A2B]">
                                                    {formatRupiah(totalAmount)}
                                                </strong>
                                            </p>
                                        </>
                                    ) : (
                                        <div className="py-8">
                                            <QrCode className="mx-auto h-11 w-11 text-[#B58253]" aria-hidden="true" />
                                            <p className="mt-3 text-[14.5px] font-extrabold text-[#2B1C14]">
                                                Gambar QRIS outlet belum diunggah
                                            </p>
                                            <p className="mx-auto mt-1 max-w-[340px] text-[12.5px] text-[#7A6250]">
                                                Transaksi QRIS tetap bisa dicatat, atau unggah gambar QRIS di Pengaturan
                                                Outlet.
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
                                        Pastikan notifikasi dana masuk sudah diterima sebelum menekan tombol konfirmasi.
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* TAB 3: TRANSFER BANK / E-WALLET */}
                        {paymentMethod === 'transfer' && (
                            <div className="animate-pos-item space-y-3.5">
                                {paymentAccounts.length === 0 ? (
                                    <div className="rounded-2xl border border-dashed border-[#DFD0BE] bg-[#FAF6F0] px-6 py-10 text-center">
                                        <Landmark className="mx-auto h-10 w-10 text-[#B58253]" aria-hidden="true" />
                                        <p className="mt-3 text-[14.5px] font-extrabold text-[#2B1C14]">
                                            Belum ada rekening transfer aktif
                                        </p>
                                        <p className="mx-auto mt-1 max-w-[340px] text-[12.5px] text-[#7A6250]">
                                            Tambahkan rekening bank atau e-wallet di menu Pengaturan Outlet.
                                        </p>
                                    </div>
                                ) : (
                                    <>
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
                                                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition-all ${
                                                            active
                                                                ? 'border-[#8B5A2B] bg-[#FFFDF9] ring-1 ring-[#8B5A2B]/25'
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
                                                                <div className="mt-0.5 text-[16.5px] font-extrabold tabular-nums text-[#1A110B]">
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
                                                sudah masuk ke mutasi rekening sebelum konfirmasi.
                                            </span>
                                        </div>
                                    </>
                                )}
                            </div>
                        )}

                        {/* TAB 4: KASBON / HUTANG PELANGGAN */}
                        {paymentMethod === 'debt' && (
                            <div className="animate-pos-item space-y-4">
                                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                    <div>
                                        <label
                                            htmlFor="debt_customer_name"
                                            className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                        >
                                            Nama Pelanggan <span className="text-[#DC2626]">*</span>
                                        </label>
                                        <input
                                            id="debt_customer_name"
                                            type="text"
                                            required
                                            value={customerName}
                                            onChange={(e) => setCustomerName(e.target.value)}
                                            placeholder="Contoh: Budi Santoso"
                                            maxLength={120}
                                            className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[13.5px] font-semibold text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="debt_customer_phone"
                                            className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                        >
                                            No. HP / WhatsApp <span className="font-normal text-[#856D5B]">(opsional)</span>
                                        </label>
                                        <input
                                            id="debt_customer_phone"
                                            type="tel"
                                            value={customerPhone}
                                            onChange={(e) =>
                                                setCustomerPhone(e.target.value.replace(/[^0-9+ -]/g, '').slice(0, 24))
                                            }
                                            placeholder="Contoh: 081234567890"
                                            className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[13.5px] tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="debt_paid_amount"
                                            className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                        >
                                            DP / Bayar Sebagian{' '}
                                            <span className="font-normal text-[#856D5B]">(opsional)</span>
                                        </label>
                                        <div className="relative">
                                            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[13px] font-bold text-[#856D5B]">
                                                Rp
                                            </span>
                                            <input
                                                id="debt_paid_amount"
                                                type="text"
                                                inputMode="numeric"
                                                value={formatThousands(debtPaidRaw)}
                                                onChange={(e) =>
                                                    setDebtPaidRaw(e.target.value.replace(/\D/g, '').slice(0, 10))
                                                }
                                                placeholder="0"
                                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] pr-3.5 pl-10 text-[14px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                            />
                                        </div>
                                        {debtPaidExceedsTotal && (
                                            <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">
                                                DP sudah melunasi total tagihan. Pilih Tunai, QRIS, atau Transfer.
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="debt_due_date"
                                            className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                        >
                                            Jatuh Tempo <span className="font-normal text-[#856D5B]">(opsional)</span>
                                        </label>
                                        <input
                                            id="debt_due_date"
                                            type="date"
                                            value={debtDueDate}
                                            onChange={(e) => setDebtDueDate(e.target.value)}
                                            className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[13.5px] tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="debt_notes"
                                        className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                    >
                                        Catatan Kasbon <span className="font-normal text-[#856D5B]">(opsional)</span>
                                    </label>
                                    <input
                                        id="debt_notes"
                                        type="text"
                                        value={debtNotes}
                                        onChange={(e) => setDebtNotes(e.target.value)}
                                        placeholder="Contoh: Langganan kantor sebelah, bayar akhir pekan"
                                        maxLength={255}
                                        className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[13.5px] text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                    />
                                </div>

                                {/* Ringkasan Sisa Hutang */}
                                <div className="flex items-center justify-between rounded-xl border border-[#F3D19C] bg-[#FFF8EB] px-4 py-3.5 text-[#92400E]">
                                    <div>
                                        <div className="text-[11.5px] font-extrabold tracking-wide uppercase">
                                            Sisa Hutang Pelanggan (Belum Lunas)
                                        </div>
                                        <div className="text-[12px] font-medium tabular-nums opacity-85">
                                            {debtPaidNumber > 0
                                                ? `DP dibayar ${formatRupiah(debtPaidNumber)} dari ${formatRupiah(totalAmount)}`
                                                : 'Dicatat sebagai piutang dan belum masuk omzet kas harian'}
                                        </div>
                                    </div>
                                    <div className="text-[22px] font-extrabold tabular-nums">
                                        {formatRupiah(debtDueAmount)}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Footer Konfirmasi (1 Tombol Aksi Utama — Tanpa Tombol Kembali Ganda) */}
                    <div className="border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4 sm:px-6">
                        <button
                            type="button"
                            disabled={!canSubmitPayment}
                            onClick={handleCompletePayment}
                            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] text-[14.5px] font-extrabold text-white shadow-[0_6px_18px_rgba(139,90,43,0.22)] transition-all duration-200 hover:from-[#8B5A2B] hover:to-[#6F451E] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
                        >
                            <Check className="h-5 w-5" aria-hidden="true" />
                            <span>
                                {submitting
                                    ? 'Menyimpan Transaksi...'
                                    : paymentMethod === 'cash'
                                      ? 'Simpan Pembayaran & Tampilkan Struk'
                                      : paymentMethod === 'debt'
                                        ? 'Catat Kasbon & Tampilkan Struk'
                                        : 'Konfirmasi Dana Masuk & Tampilkan Struk'}
                            </span>
                        </button>
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
