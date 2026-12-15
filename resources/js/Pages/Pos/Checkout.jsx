import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    BookOpen,
    Calculator,
    Check,
    ChevronDown,
    ChevronUp,
    Coffee,
    Copy,
    Delete,
    Gift,
    Landmark,
    Lock,
    Minus,
    Plus,
    QrCode,
    Search,
    ShoppingBag,
    Store,
    Tag,
    Ticket,
    User,
    UserPlus,
    UtensilsCrossed,
    Wallet,
    X,
} from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import BankLogoBadge from '../../Components/BankLogoBadge';
import { formatRupiah } from '../../utils/format';
import { clearPosDraft, loadPosDraft, savePosDraft } from '../../utils/posDraft';
import { kasirSwal, kasirToast, showLockedFeatureAlert } from '../../utils/swal';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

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

export default function PosCheckout({ paymentAccounts = [], members = [] }) {
    const { auth } = usePage().props;
    const outlet = auth?.outlet;
    const user = auth?.user;
    const isKasir = user?.role === 'kasir';
    const currentPlan = String(outlet?.subscription_plan || 'pemula').toLowerCase();
    const isBisnisPlan = Boolean(outlet?.has_active_license ?? (currentPlan === 'bisnis'));
    const allowDiscount = outlet?.allow_discount ?? true;
    const maxDiscountPercent = outlet?.max_discount_percent ?? 100;
    const pointsEarnAmount = Number(outlet?.points_earn_amount || 10000);
    const pointRedeemValue = Number(outlet?.point_redeem_value || 500);

    const initialDraft = useMemo(() => loadPosDraft(outlet?.id), [outlet?.id]);

    const [cart, setCart] = useState(initialDraft.cart);
    const [orderType, setOrderType] = useState(initialDraft.orderType);
    const [discountType, setDiscountType] = useState(initialDraft.discountType);
    const [discountValueRaw, setDiscountValueRaw] = useState(initialDraft.discountValueRaw);

    // State Member & Poin Pelanggan (Paket Bisnis)
    const [memberPanelOpen, setMemberPanelOpen] = useState(false);
    const [memberPhoneQuery, setMemberPhoneQuery] = useState('');
    const [memberSearching, setMemberSearching] = useState(false);
    const [selectedMember, setSelectedMember] = useState(null);
    const [memberNotFound, setMemberNotFound] = useState(false);
    const [quickMemberName, setQuickMemberName] = useState('');
    const [registeringMember, setRegisteringMember] = useState(false);
    const [pointsToRedeemRaw, setPointsToRedeemRaw] = useState('');

    // State Voucher & Promo (Paket Bisnis)
    const [voucherPanelOpen, setVoucherPanelOpen] = useState(false);
    const [voucherCodeInput, setVoucherCodeInput] = useState('');
    const [checkingVoucher, setCheckingVoucher] = useState(false);
    const [appliedVoucher, setAppliedVoucher] = useState(null);
    const [voucherError, setVoucherError] = useState('');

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

    const afterDiscountAmount = Math.max(0, subtotalAmount - discountAmount);

    const voucherDiscountAmount = useMemo(() => {
        if (!isBisnisPlan || !appliedVoucher || afterDiscountAmount <= 0) {
            return 0;
        }
        if (afterDiscountAmount < (appliedVoucher.min_order_amount || 0)) {
            return 0;
        }
        if (appliedVoucher.discount_type === 'percent') {
            let calc = Math.round(afterDiscountAmount * (appliedVoucher.discount_value / 100));
            if (appliedVoucher.max_discount_amount) {
                calc = Math.min(calc, appliedVoucher.max_discount_amount);
            }
            return Math.min(afterDiscountAmount, Math.max(0, calc));
        }
        return Math.min(afterDiscountAmount, Math.max(0, appliedVoucher.discount_value || 0));
    }, [isBisnisPlan, appliedVoucher, afterDiscountAmount]);

    const afterPromoAmount = Math.max(0, afterDiscountAmount - voucherDiscountAmount);

    const maxRedeemablePoints = useMemo(() => {
        if (!isBisnisPlan || !selectedMember || selectedMember.points_balance <= 0 || afterPromoAmount <= 0) {
            return 0;
        }
        const neededToCover = Math.ceil(afterPromoAmount / Math.max(1, pointRedeemValue));
        return Math.min(selectedMember.points_balance, neededToCover);
    }, [isBisnisPlan, selectedMember, afterPromoAmount, pointRedeemValue]);

    const pointsRedeemedNumber = useMemo(() => {
        if (!selectedMember || maxRedeemablePoints <= 0) {
            return 0;
        }
        return Math.min(maxRedeemablePoints, Math.max(0, Number(pointsToRedeemRaw) || 0));
    }, [selectedMember, maxRedeemablePoints, pointsToRedeemRaw]);

    const pointsDiscountAmount = useMemo(() => {
        if (pointsRedeemedNumber <= 0) {
            return 0;
        }
        return Math.min(afterPromoAmount, pointsRedeemedNumber * pointRedeemValue);
    }, [afterPromoAmount, pointsRedeemedNumber, pointRedeemValue]);

    const totalAmount = Math.max(0, afterPromoAmount - pointsDiscountAmount);

    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [cashReceivedRaw, setCashReceivedRaw] = useState(String(totalAmount));
    const [cashTouchedByNumpad, setCashTouchedByNumpad] = useState(false);
    const [showMobileKeypad, setShowMobileKeypad] = useState(false);
    const [selectedAccountId, setSelectedAccountId] = useState(paymentAccounts[0]?.id || '');
    const [copiedAccountId, setCopiedAccountId] = useState(null);

    const estimatedEarnedPoints = useMemo(() => {
        if (!isBisnisPlan || !selectedMember || paymentMethod === 'debt' || pointsEarnAmount <= 0) {
            return 0;
        }
        return Math.floor(afterPromoAmount / pointsEarnAmount);
    }, [isBisnisPlan, selectedMember, paymentMethod, afterPromoAmount, pointsEarnAmount]);

    // State khusus metode Kasbon / Hutang Pelanggan
    const [debtCustomerMode, setDebtCustomerMode] = useState('manual');
    const [debtMemberQuery, setDebtMemberQuery] = useState('');
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [debtPaidRaw, setDebtPaidRaw] = useState('');
    const [debtDueDate, setDebtDueDate] = useState('');
    const [debtNotes, setDebtNotes] = useState('');

    const filteredDebtMembers = useMemo(() => {
        const q = debtMemberQuery.trim().toLowerCase();
        if (!q) {
            return members.slice(0, 8);
        }
        return members
            .filter(
                (m) =>
                    String(m.name || '').toLowerCase().includes(q) ||
                    String(m.phone || '').toLowerCase().includes(q),
            )
            .slice(0, 8);
    }, [members, debtMemberQuery]);

    // Sinkronkan data pelanggan Kasbon secara otomatis jika Member sudah dipilih
    useEffect(() => {
        if (selectedMember) {
            setCustomerName(selectedMember.name || '');
            setCustomerPhone(selectedMember.phone || '');
        }
    }, [selectedMember]);

    const handlePickDebtMember = (member) => {
        setSelectedMember(member);
        setCustomerName(member.name || '');
        setCustomerPhone(member.phone || '');
        setDebtCustomerMode('member');
    };

    const [submitting, setSubmitting] = useState(false);
    const [checkoutError, setCheckoutError] = useState('');

    useEffect(() => {
        if (cart.length === 0) {
            clearPosDraft(outlet?.id);
            return;
        }
        savePosDraft(outlet?.id, {
            cart,
            orderType,
            discountType,
            discountValueRaw,
        });
    }, [outlet?.id, cart, orderType, discountType, discountValueRaw]);

    // Jika total berubah (ubah jumlah item / diskon) dan nominal belum diketik manual, ikut sesuaikan uang pas
    useEffect(() => {
        if (!cashTouchedByNumpad) {
            setCashReceivedRaw(String(totalAmount));
        }
    }, [totalAmount, cashTouchedByNumpad]);

    const cashReceivedNumber = Number(cashReceivedRaw) || 0;
    const changeAmount = Math.max(0, cashReceivedNumber - totalAmount);
    const quickCashOptions = useMemo(() => buildQuickCashOptions(totalAmount), [totalAmount]);

    const debtPaidNumber = Number(debtPaidRaw) || 0;
    const debtDueAmount = Math.max(0, totalAmount - debtPaidNumber);
    const debtPaidExceedsTotal = totalAmount > 0 && debtPaidNumber >= totalAmount;

    const updateCartItemQty = (menuId, delta) => {
        setCart((prev) =>
            prev
                .map((item) => (item.menu_id === menuId ? { ...item, qty: item.qty + delta } : item))
                .filter((item) => item.qty > 0),
        );
    };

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
        if (key === 'backspace') {
            setCashReceivedRaw((prev) => prev.slice(0, -1));
            setCashTouchedByNumpad(true);
            return;
        }

        setCashReceivedRaw((prev) => {
            const base = !cashTouchedByNumpad ? '' : prev;
            if ((key === '00' || key === '000') && (!base || base === '0')) {
                return '0';
            }
            return (base + key).replace(/^0+(?=\d)/, '').slice(0, 10);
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

    const handleSearchMember = async (e) => {
        if (e) {
            e.preventDefault();
        }
        const cleaned = memberPhoneQuery.trim();
        if (cleaned.length < 6) {
            kasirToast.fire({
                icon: 'info',
                title: 'Masukkan minimal 6 digit nomor HP pelanggan.',
            });
            return;
        }

        setMemberSearching(true);
        setMemberNotFound(false);
        try {
            const res = await fetch(`/member/cari?phone=${encodeURIComponent(cleaned)}`, {
                headers: { Accept: 'application/json' },
                credentials: 'same-origin',
            });
            const data = await res.json();
            if (res.ok && data.found && data.member) {
                setSelectedMember(data.member);
                setMemberNotFound(false);
                setPointsToRedeemRaw('');
                setQuickMemberName('');
                if (!customerName) {
                    setCustomerName(data.member.name);
                }
                if (!customerPhone) {
                    setCustomerPhone(data.member.phone);
                }
                kasirToast.fire({
                    icon: 'success',
                    iconColor: '#15803D',
                    title: `Member ${data.member.name} ditemukan (${data.member.points_balance} poin).`,
                });
            } else {
                setSelectedMember(null);
                setMemberNotFound(true);
                setPointsToRedeemRaw('');
            }
        } catch {
            kasirToast.fire({
                icon: 'error',
                iconColor: '#DC2626',
                title: 'Gagal mencari member. Periksa koneksi internet Anda lalu coba lagi.',
            });
        } finally {
            setMemberSearching(false);
        }
    };

    const handleQuickRegisterMember = async (e) => {
        if (e) {
            e.preventDefault();
        }
        const name = quickMemberName.trim();
        const phone = memberPhoneQuery.trim();
        if (!name || phone.length < 8) {
            kasirToast.fire({
                icon: 'warning',
                title: 'Isi nama pelanggan dan nomor HP yang valid.',
            });
            return;
        }

        setRegisteringMember(true);
        try {
            const res = await fetch('/member', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                credentials: 'same-origin',
                body: JSON.stringify({ name, phone }),
            });
            const data = await res.json();
            if (res.ok && data.member) {
                setSelectedMember(data.member);
                setMemberNotFound(false);
                setQuickMemberName('');
                setPointsToRedeemRaw('');
                if (!customerName) {
                    setCustomerName(data.member.name);
                }
                if (!customerPhone) {
                    setCustomerPhone(data.member.phone);
                }
                kasirToast.fire({
                    icon: 'success',
                    iconColor: '#15803D',
                    title: `Member ${data.member.name} berhasil didaftarkan.`,
                });
            } else {
                const msg =
                    data.message ||
                    (data.errors ? Object.values(data.errors).flat()[0] : null) ||
                    'Gagal mendaftarkan member baru.';
                kasirToast.fire({ icon: 'error', iconColor: '#DC2626', title: msg });
            }
        } catch {
            kasirToast.fire({
                icon: 'error',
                iconColor: '#DC2626',
                title: 'Gagal mendaftarkan member. Periksa koneksi internet Anda lalu coba lagi.',
            });
        } finally {
            setRegisteringMember(false);
        }
    };

    const handleClearMember = () => {
        setSelectedMember(null);
        setMemberPhoneQuery('');
        setMemberNotFound(false);
        setQuickMemberName('');
        setPointsToRedeemRaw('');
    };

    const handleCheckVoucher = async (e) => {
        if (e) {
            e.preventDefault();
        }
        const code = voucherCodeInput.trim().toUpperCase();
        if (!code) {
            setVoucherError('Masukkan kode voucher terlebih dahulu.');
            return;
        }

        setCheckingVoucher(true);
        setVoucherError('');
        try {
            const res = await fetch('/voucher/cek', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                credentials: 'same-origin',
                body: JSON.stringify({
                    voucher_code: code,
                    subtotal_amount: afterDiscountAmount,
                }),
            });
            const data = await res.json();
            if (res.ok && data.valid && data.voucher) {
                setAppliedVoucher(data.voucher);
                setVoucherCodeInput(data.voucher.code);
                setVoucherError('');
                kasirToast.fire({
                    icon: 'success',
                    iconColor: '#15803D',
                    title: `Voucher ${data.voucher.code} diterapkan (-${formatRupiah(data.discount_amount)}).`,
                });
            } else {
                const msg =
                    (data.errors ? Object.values(data.errors).flat()[0] : null) ||
                    data.message ||
                    'Kode voucher tidak dapat digunakan.';
                setAppliedVoucher(null);
                setVoucherError(msg);
            }
        } catch {
            setVoucherError('Gagal memeriksa voucher. Periksa koneksi internet Anda lalu coba lagi.');
        } finally {
            setCheckingVoucher(false);
        }
    };

    const handleRemoveVoucher = () => {
        setAppliedVoucher(null);
        setVoucherCodeInput('');
        setVoucherError('');
    };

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
                voucher_code: isBisnisPlan && appliedVoucher ? appliedVoucher.code : null,
                member_id: isBisnisPlan && selectedMember ? selectedMember.id : null,
                points_redeemed: isBisnisPlan && selectedMember ? pointsRedeemedNumber : 0,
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
            subtitle={`${orderType === 'dine_in' ? 'Dine In' : 'Take Away'} · ${totalItems} item siap diselesaikan`}
            headerActions={
                <Link
                    href="/kasir"
                    className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3222] shadow-2xs transition hover:border-[#8B5A2B] hover:bg-[#FAF6F0]"
                >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Ubah Pesanan</span>
                </Link>
            }
        >
            <Head title="Pembayaran" />

            <div className="space-y-5">
                {/* Indikator Alur 3 Langkah POS */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D9CA] bg-white px-4 py-3 shadow-2xs sm:px-5">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        <Link
                            href="/kasir"
                            className="inline-flex items-center gap-2 text-[12.5px] font-bold text-[#15803D] transition hover:opacity-80"
                        >
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                            <span>1. Pilih Menu</span>
                        </Link>

                        <span className="h-px w-6 bg-[#D9C8B6]" aria-hidden="true" />

                        <div className="inline-flex items-center gap-2 rounded-full bg-[#FAF1E6] py-1 pr-3 pl-1.5 text-[12.5px] font-extrabold text-[#6F451E]">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8B5A2B] text-[11.5px] font-extrabold text-white">
                                2
                            </span>
                            <span>Pembayaran</span>
                        </div>

                        <span className="h-px w-6 bg-[#E6DACB]" aria-hidden="true" />

                        <div className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-[#9A8472]">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E2D4C4] bg-[#FCF9F5] text-[11.5px] font-bold">
                                3
                            </span>
                            <span>Struk 58 mm</span>
                        </div>
                    </div>

                    <div className="hidden items-center gap-3 text-[12px] font-semibold text-[#7A6250] md:flex">
                        <span className="inline-flex items-center gap-1.5">
                            <Store className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            <span>{outlet?.name}</span>
                        </span>
                        <span className="text-[#D5C3B0]">·</span>
                        <span className="inline-flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            <span>{user?.name}</span>
                        </span>
                    </div>
                </div>

                {/* Tata Letak 2 Kolom Rapi & Proporsional (4:8 di Desktop Lebar) */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                    {/* KOLOM KIRI (4 col di xl): Kartu Nota Pesanan Ringkas & Rapat */}
                    <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs lg:col-span-5 xl:col-span-4">
                        {/* Header Ringkas Nota */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8DACA] bg-gradient-to-r from-[#FCF7EF] to-[#F6ECE0] px-4 py-3.5 sm:px-5">
                            <div>
                                <h2 className="text-[15px] font-extrabold text-[#1A110B]">Rincian Pesanan</h2>
                                <p className="text-[11.5px] font-semibold text-[#7A6250] tabular-nums">
                                    {totalItems} item dipilih
                                </p>
                            </div>

                            <div className="inline-flex rounded-xl border border-[#E2D0BC] bg-white/90 p-0.5 shadow-2xs">
                                <button
                                    type="button"
                                    onClick={() => setOrderType('dine_in')}
                                    className={`compact-control inline-flex h-[30px] items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition ${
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
                                    className={`compact-control inline-flex h-[30px] items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition ${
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

                        {/* Daftar Item Pesanan (Rapat Alami, Tanpa Ruang Kosong Melar) */}
                        <div className="sidebar-scroll max-h-[290px] overflow-y-auto px-4 py-3 sm:px-5">
                            <div className="divide-y divide-[#F3EAE0]">
                                {cart.map((item) => (
                                    <div
                                        key={item.menu_id}
                                        className="flex items-center justify-between gap-2.5 py-2.5 first:pt-0.5"
                                    >
                                        <div className="flex min-w-0 items-start gap-2.5">
                                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                                <Coffee className="h-4 w-4" aria-hidden="true" />
                                            </span>
                                            <div className="min-w-0">
                                                <div className="truncate text-[13px] font-extrabold text-[#1A110B]">
                                                    {item.name}
                                                </div>
                                                <div className="text-[11px] font-medium text-[#856D5B] tabular-nums">
                                                    {formatRupiah(item.price)}
                                                    {item.notes ? ` · ${item.notes}` : ''}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2">
                                            <div className="inline-flex items-center gap-0.5 rounded-lg border border-[#E5D9CA] bg-[#FAF6F1] p-0.5">
                                                <button
                                                    type="button"
                                                    onClick={() => updateCartItemQty(item.menu_id, -1)}
                                                    aria-label={`Kurangi ${item.name}`}
                                                    className="compact-control flex h-6 w-6 items-center justify-center rounded-md bg-white text-[#4A3222] transition hover:bg-[#EFE5DA] active:scale-95"
                                                >
                                                    <Minus className="h-3 w-3" aria-hidden="true" />
                                                </button>
                                                <span className="min-w-[20px] text-center text-[12px] font-extrabold tabular-nums text-[#1A110B]">
                                                    {item.qty}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => updateCartItemQty(item.menu_id, 1)}
                                                    aria-label={`Tambah ${item.name}`}
                                                    className="compact-control flex h-6 w-6 items-center justify-center rounded-md bg-[#8B5A2B] text-white transition hover:bg-[#70461E] active:scale-95"
                                                >
                                                    <Plus className="h-3 w-3" aria-hidden="true" />
                                                </button>
                                            </div>

                                            <div className="min-w-[68px] text-right text-[13px] font-extrabold tabular-nums text-[#1A110B]">
                                                {formatRupiah(item.price * item.qty)}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <Link
                                href="/kasir"
                                className="compact-control mt-3 flex h-[36px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#D8C6B4] bg-[#FCF9F5] text-[12px] font-bold text-[#6F451E] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6]"
                            >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Tambah Menu Lain</span>
                            </Link>
                        </div>

                        {/* Baris Penyesuaian: Diskon, Member & Poin, Voucher + Ringkasan Bawah */}
                        <div className="border-t border-[#EFE6DC] bg-[#FCF9F5]">
                            <div className="divide-y divide-[#EFE6DC] px-5">
                                {allowDiscount && (
                                    <div className="py-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="inline-flex items-center gap-2 text-[12.5px] font-bold text-[#3D271A]">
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
                                                                ? 'bg-[#8B5A2B] text-white shadow-2xs'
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
                                                        className={`h-[36px] w-full rounded-lg border border-[#D9C8B6] bg-white pr-3 text-[13px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] ${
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

                                <div className="py-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (!isBisnisPlan) {
                                                handleOpenBisnisFeature('Member & Poin Pelanggan');
                                                return;
                                            }
                                            setMemberPanelOpen((prev) => !prev);
                                        }}
                                        className="compact-control flex w-full items-center justify-between gap-2 text-left transition hover:text-[#8B5A2B]"
                                    >
                                        <span className="inline-flex items-center gap-2 text-[12.5px] font-bold text-[#3D271A]">
                                            <Gift className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                            <span>Member &amp; Poin Pelanggan</span>
                                        </span>
                                        {!isBisnisPlan ? (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-[#E5D6C5] bg-white px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#8B5A2B]">
                                                <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                                                <span>Bisnis</span>
                                            </span>
                                        ) : selectedMember ? (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#15803D]">
                                                <span>{selectedMember.name}</span>
                                                {memberPanelOpen ? (
                                                    <ChevronUp className="h-3 w-3" aria-hidden="true" />
                                                ) : (
                                                    <ChevronDown className="h-3 w-3" aria-hidden="true" />
                                                )}
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#8B5A2B]">
                                                <span>{memberPanelOpen ? 'Tutup' : 'Cari / Daftar'}</span>
                                                {memberPanelOpen ? (
                                                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                                ) : (
                                                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                                )}
                                            </span>
                                        )}
                                    </button>

                                    {isBisnisPlan && memberPanelOpen && (
                                        <div className="animate-pos-item mt-2.5 space-y-2.5">
                                            {!selectedMember ? (
                                                <>
                                                    <div className="flex items-center gap-1.5">
                                                        <input
                                                            type="tel"
                                                            value={memberPhoneQuery}
                                                            onChange={(e) => {
                                                                setMemberPhoneQuery(
                                                                    e.target.value.replace(/[^0-9+ -]/g, '').slice(0, 20),
                                                                );
                                                                setMemberNotFound(false);
                                                            }}
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter') {
                                                                    handleSearchMember(e);
                                                                }
                                                            }}
                                                            placeholder="Nomor HP member (mis. 0812...)"
                                                            className="h-[38px] flex-1 rounded-lg border border-[#D9C8B6] bg-white px-3 text-[12.5px] font-semibold tabular-nums text-[#1A110B] placeholder-[#9A8472] outline-none focus:border-[#8B5A2B]"
                                                        />
                                                        <button
                                                            type="button"
                                                            disabled={memberSearching}
                                                            onClick={handleSearchMember}
                                                            className="compact-control inline-flex h-[38px] items-center gap-1 rounded-lg bg-[#8B5A2B] px-3 text-[12px] font-bold text-white transition hover:bg-[#70461E] disabled:opacity-60"
                                                        >
                                                            <Search className="h-3.5 w-3.5" aria-hidden="true" />
                                                            <span>{memberSearching ? 'Cari...' : 'Cari'}</span>
                                                        </button>
                                                    </div>

                                                    {memberNotFound && (
                                                        <div className="rounded-xl border border-[#E7D5C1] bg-white p-3">
                                                            <p className="text-[11.5px] font-bold text-[#6F451E]">
                                                                Nomor belum terdaftar. Daftarkan langsung:
                                                            </p>
                                                            <div className="mt-2 flex items-center gap-1.5">
                                                                <input
                                                                    type="text"
                                                                    value={quickMemberName}
                                                                    onChange={(e) => setQuickMemberName(e.target.value)}
                                                                    onKeyDown={(e) => {
                                                                        if (e.key === 'Enter') {
                                                                            handleQuickRegisterMember(e);
                                                                        }
                                                                    }}
                                                                    placeholder="Nama pelanggan baru"
                                                                    className="h-[36px] flex-1 rounded-lg border border-[#D9C8B6] bg-[#FCF9F5] px-2.5 text-[12.5px] font-semibold text-[#1A110B] placeholder-[#9A8472] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                                                />
                                                                <button
                                                                    type="button"
                                                                    disabled={registeringMember}
                                                                    onClick={handleQuickRegisterMember}
                                                                    className="compact-control inline-flex h-[36px] items-center gap-1 rounded-lg bg-[#15803D] px-3 text-[11.5px] font-extrabold text-white transition hover:bg-[#166534] disabled:opacity-60"
                                                                >
                                                                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                                                                    <span>{registeringMember ? 'Menyimpan...' : 'Daftar'}</span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    )}
                                                </>
                                            ) : (
                                                <div className="rounded-xl border border-[#DFCBB5] bg-white p-3">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <div className="truncate text-[13px] font-extrabold text-[#1A110B]">
                                                                {selectedMember.name}
                                                            </div>
                                                            <div className="text-[11.5px] font-semibold text-[#7A6250] tabular-nums">
                                                                {selectedMember.phone} · Saldo{' '}
                                                                <span className="font-extrabold text-[#8B5A2B]">
                                                                    {selectedMember.points_balance} poin
                                                                </span>
                                                            </div>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={handleClearMember}
                                                            className="compact-control flex h-7 w-7 items-center justify-center rounded-lg text-[#8D735F] hover:bg-[#F5ECE2] hover:text-[#1A110B]"
                                                            aria-label="Lepas member"
                                                        >
                                                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </button>
                                                    </div>

                                                    {maxRedeemablePoints > 0 ? (
                                                        <div className="mt-2.5 border-t border-[#F2E8DD] pt-2.5">
                                                            <div className="flex items-center justify-between gap-3">
                                                                <div className="min-w-0">
                                                                    <div className="text-[12px] font-extrabold text-[#2B1C14]">
                                                                        Gunakan Poin
                                                                    </div>
                                                                    <div className="text-[11px] font-semibold text-[#7A6250] tabular-nums">
                                                                        {pointsRedeemedNumber > 0 ? (
                                                                            <span className="font-bold text-[#15803D]">
                                                                                Pakai {pointsRedeemedNumber} poin · Hemat{' '}
                                                                                {formatRupiah(pointsDiscountAmount)}
                                                                            </span>
                                                                        ) : (
                                                                            <span>
                                                                                Tukar {maxRedeemablePoints} poin (1 poin ={' '}
                                                                                {formatRupiah(pointRedeemValue)})
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                <button
                                                                    type="button"
                                                                    role="switch"
                                                                    aria-checked={pointsRedeemedNumber > 0}
                                                                    aria-label="Gunakan poin member"
                                                                    onClick={() =>
                                                                        setPointsToRedeemRaw(
                                                                            pointsRedeemedNumber > 0
                                                                                ? ''
                                                                                : String(maxRedeemablePoints),
                                                                        )
                                                                    }
                                                                    className={`compact-control relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#8B5A2B]/30 ${
                                                                        pointsRedeemedNumber > 0
                                                                            ? 'bg-[#15803D]'
                                                                            : 'bg-[#D6C5B3]'
                                                                    }`}
                                                                >
                                                                    <span
                                                                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform duration-200 ${
                                                                            pointsRedeemedNumber > 0
                                                                                ? 'translate-x-6'
                                                                                : 'translate-x-1'
                                                                        }`}
                                                                    />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <p className="mt-2 border-t border-[#F2E8DD] pt-2 text-[11px] text-[#7A6250]">
                                                            Saldo poin saat ini 0. Poin otomatis bertambah setelah pembayaran.
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="py-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (!isBisnisPlan) {
                                                handleOpenBisnisFeature('Voucher & Promo');
                                                return;
                                            }
                                            setVoucherPanelOpen((prev) => !prev);
                                        }}
                                        className="compact-control flex w-full items-center justify-between gap-2 text-left transition hover:text-[#8B5A2B]"
                                    >
                                        <span className="inline-flex items-center gap-2 text-[12.5px] font-bold text-[#3D271A]">
                                            <Ticket className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                            <span>Voucher &amp; Promo</span>
                                        </span>
                                        {!isBisnisPlan ? (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-[#E5D6C5] bg-white px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#8B5A2B]">
                                                <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                                                <span>Bisnis</span>
                                            </span>
                                        ) : appliedVoucher ? (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-[#15803D]">
                                                <span>{appliedVoucher.code}</span>
                                                {voucherPanelOpen ? (
                                                    <ChevronUp className="h-3 w-3" aria-hidden="true" />
                                                ) : (
                                                    <ChevronDown className="h-3 w-3" aria-hidden="true" />
                                                )}
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#8B5A2B]">
                                                <span>{voucherPanelOpen ? 'Tutup' : 'Masukkan Kode'}</span>
                                                {voucherPanelOpen ? (
                                                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                                ) : (
                                                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                                )}
                                            </span>
                                        )}
                                    </button>

                                    {isBisnisPlan && voucherPanelOpen && (
                                        <div className="animate-pos-item mt-2.5 space-y-2">
                                            {!appliedVoucher ? (
                                                <>
                                                    <div className="flex items-center gap-1.5">
                                                        <input
                                                            type="text"
                                                            value={voucherCodeInput}
                                                            onChange={(e) => {
                                                                setVoucherCodeInput(
                                                                    e.target.value
                                                                        .toUpperCase()
                                                                        .replace(/[^A-Z0-9_-]/g, '')
                                                                        .slice(0, 32),
                                                                );
                                                                setVoucherError('');
                                                            }}
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter') {
                                                                    handleCheckVoucher(e);
                                                                }
                                                            }}
                                                            placeholder="Kode promo (mis. NGOPI10)"
                                                            className="h-[38px] flex-1 rounded-lg border border-[#D9C8B6] bg-white px-3 font-mono text-[12.5px] font-extrabold text-[#1A110B] uppercase placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder-[#9A8472] outline-none focus:border-[#8B5A2B]"
                                                        />
                                                        <button
                                                            type="button"
                                                            disabled={checkingVoucher}
                                                            onClick={handleCheckVoucher}
                                                            className="compact-control h-[38px] shrink-0 rounded-lg bg-[#8B5A2B] px-3.5 text-[12px] font-extrabold text-white transition hover:bg-[#70461E] disabled:opacity-60"
                                                        >
                                                            {checkingVoucher ? 'Cek...' : 'Pakai'}
                                                        </button>
                                                    </div>
                                                    {voucherError && (
                                                        <p className="text-[11.5px] font-semibold text-[#DC2626]">
                                                            {voucherError}
                                                        </p>
                                                    )}
                                                </>
                                            ) : (
                                                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2.5">
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="font-mono text-[12px] font-extrabold text-[#15803D]">
                                                                {appliedVoucher.code}
                                                            </span>
                                                            <span className="truncate text-[11.5px] font-bold text-[#166534]">
                                                                · {appliedVoucher.name}
                                                            </span>
                                                        </div>
                                                        <div className="text-[11.5px] font-extrabold tabular-nums text-[#15803D]">
                                                            {voucherDiscountAmount > 0
                                                                ? `Hemat ${formatRupiah(voucherDiscountAmount)}`
                                                                : `Min. belanja ${formatRupiah(appliedVoucher.min_order_amount)}`}
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={handleRemoveVoucher}
                                                        aria-label="Hapus voucher"
                                                        className="compact-control flex h-7 w-7 items-center justify-center rounded-lg text-[#15803D] hover:bg-[#DCFCE7]"
                                                    >
                                                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="border-t border-[#E6DACB] bg-gradient-to-b from-white to-[#FCF8F2] px-5 py-4 text-[13px] tabular-nums">
                                <div className="flex justify-between text-[#7A6250]">
                                    <span>Subtotal ({totalItems} item)</span>
                                    <span className="font-semibold text-[#2B1C14]">{formatRupiah(subtotalAmount)}</span>
                                </div>
                                {discountAmount > 0 && (
                                    <div className="mt-1 flex justify-between font-bold text-[#15803D]">
                                        <span>
                                            {discountType === 'percent'
                                                ? `Diskon (${discountValueNumber}%)`
                                                : 'Diskon Nominal'}
                                        </span>
                                        <span>-{formatRupiah(discountAmount)}</span>
                                    </div>
                                )}
                                {voucherDiscountAmount > 0 && appliedVoucher && (
                                    <div className="mt-1 flex justify-between font-bold text-[#15803D]">
                                        <span>Voucher ({appliedVoucher.code})</span>
                                        <span>-{formatRupiah(voucherDiscountAmount)}</span>
                                    </div>
                                )}
                                {pointsDiscountAmount > 0 && (
                                    <div className="mt-1 flex justify-between font-bold text-[#15803D]">
                                        <span>Tukar {pointsRedeemedNumber} Poin</span>
                                        <span>-{formatRupiah(pointsDiscountAmount)}</span>
                                    </div>
                                )}
                                <div className="mt-3 flex items-baseline justify-between border-t border-dashed border-[#DFD0BE] pt-3">
                                    <span className="text-[14px] font-extrabold text-[#1A110B]">Total Tagihan</span>
                                    <span className="text-[26px] font-extrabold tracking-tight text-[#8B5A2B]">
                                        {formatRupiah(totalAmount)}
                                    </span>
                                </div>
                                {selectedMember && estimatedEarnedPoints > 0 && (
                                    <div className="mt-2 flex items-center justify-between rounded-lg bg-[#FAF1E6] px-2.5 py-1.5 text-[11.5px] font-bold text-[#6F451E]">
                                        <span>Poin yang didapatkan</span>
                                        <span className="font-extrabold text-[#8B5A2B]">
                                            +{estimatedEarnedPoints} poin
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>

                    {/* KOLOM KANAN (8 col di xl): Terminal Pembayaran Terpadu */}
                    <section className="flex flex-col overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs lg:col-span-7 xl:col-span-8">
                        {/* 4 Tab Metode Pembayaran */}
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
                                            className={`flex h-[44px] items-center justify-center gap-1.5 rounded-lg text-[13px] font-extrabold transition-all duration-200 ${
                                                active
                                                    ? 'bg-[#8B5A2B] text-white shadow-sm'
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

                        {/* Area Isi Metode Pembayaran */}
                        <div className="flex-1 space-y-4 p-5 sm:p-6">
                            {checkoutError && (
                                <div className="animate-pos-item flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] font-semibold text-[#B91C1C]">
                                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>{checkoutError}</span>
                                </div>
                            )}

                            {/* TAB 1: TUNAI (2 Kolom Seimbang & Sejajar: Input + Pecahan + Kembalian di Kiri, Keypad Nyaman di Kanan) */}
                            {paymentMethod === 'cash' && (
                                <div className="animate-pos-item grid grid-cols-1 gap-5 md:grid-cols-12 md:items-stretch lg:gap-6">
                                    {/* Kiri (7 col): Input Nominal, Pecahan Cepat 2x2 & Status Kembalian */}
                                    <div className="flex flex-col justify-between gap-4 md:col-span-7">
                                        <div className="space-y-4">
                                            <div>
                                                <div className="mb-1.5 flex items-center justify-between">
                                                    <label
                                                        htmlFor="cash_received"
                                                        className="text-[12.5px] font-bold text-[#3D271A]"
                                                    >
                                                        Uang Tunai Diterima
                                                    </label>
                                                    <span className="text-[12px] font-bold text-[#8B5A2B] tabular-nums">
                                                        Tagihan {formatRupiah(totalAmount)}
                                                    </span>
                                                </div>
                                                <div className="relative">
                                                    <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[19px] font-extrabold text-[#856D5B]">
                                                        Rp
                                                    </span>
                                                    <input
                                                        id="cash_received"
                                                        type="text"
                                                        inputMode="numeric"
                                                        value={formatThousands(cashReceivedRaw)}
                                                        onChange={(e) => {
                                                            setCashReceivedRaw(
                                                                e.target.value.replace(/\D/g, '').slice(0, 10)
                                                            );
                                                            setCashTouchedByNumpad(true);
                                                        }}
                                                        placeholder="0"
                                                        className="h-[58px] w-full rounded-2xl border-2 border-[#8B5A2B] bg-[#FFFDFB] pr-11 pl-12 text-[25px] font-extrabold tabular-nums text-[#1A110B] shadow-inner transition outline-none focus:bg-white focus:ring-4 focus:ring-[#8B5A2B]/12"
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

                                            {/* Pecahan Cepat 2 x 2 */}
                                            <div>
                                                <div className="mb-1.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                                    Pecahan Cepat
                                                </div>
                                                <div className="grid grid-cols-2 gap-2.5">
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
                                                                className={`flex h-[50px] items-center justify-between rounded-xl border px-3.5 text-[13.5px] font-extrabold tabular-nums transition-all active:scale-[0.98] ${
                                                                    active
                                                                        ? 'border-[#8B5A2B] bg-[#FAF1E6] text-[#6F451E] shadow-2xs ring-1 ring-[#8B5A2B]/25'
                                                                        : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#4A3222] hover:border-[#C7A27E] hover:bg-[#F5ECE1]'
                                                                }`}
                                                            >
                                                                <span>{idx === 0 ? 'Uang Pas' : formatRupiah(nom)}</span>
                                                                {idx === 0 && (
                                                                    <span className="text-[11.5px] font-bold text-[#8B5A2B]">
                                                                        {formatRupiah(nom)}
                                                                    </span>
                                                                )}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Kartu Status Kembalian (Sejajar Bawah dengan Keypad) */}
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
                                            <div className="text-[24px] font-extrabold tabular-nums">
                                                {cashReceivedNumber >= totalAmount
                                                    ? formatRupiah(changeAmount)
                                                    : formatRupiah(totalAmount - cashReceivedNumber)}
                                            </div>
                                        </div>

                                        {/* Tombol Buka/Tutup Keypad Khusus Layar HP */}
                                        <button
                                            type="button"
                                            onClick={() => setShowMobileKeypad((prev) => !prev)}
                                            className="flex h-[44px] w-full items-center justify-between rounded-xl border border-[#E5D9CA] bg-[#FCF9F5] px-3.5 text-[13px] font-bold text-[#4A3222] transition hover:bg-[#F5ECE1] md:hidden"
                                        >
                                            <span className="inline-flex items-center gap-2">
                                                <Calculator className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                                <span>
                                                    {showMobileKeypad ? 'Sembunyikan Keypad' : 'Buka Keypad Angka'}
                                                </span>
                                            </span>
                                            {showMobileKeypad ? (
                                                <ChevronUp className="h-4 w-4 text-[#856D5B]" aria-hidden="true" />
                                            ) : (
                                                <ChevronDown className="h-4 w-4 text-[#856D5B]" aria-hidden="true" />
                                            )}
                                        </button>
                                    </div>

                                    {/* Kanan (5 col penuh tanpa celah kosong): Keypad Numerik 3x4 Nyaman */}
                                    <div
                                        className={`md:col-span-5 ${showMobileKeypad ? 'block' : 'hidden md:flex'}`}
                                    >
                                        <div className="flex h-full w-full flex-col justify-between rounded-2xl border border-[#EAE0D5] bg-[#FAF6F0] p-3.5">
                                            <div className="mb-3 flex items-center justify-between px-0.5">
                                                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                                    <Calculator className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                                    <span>Keypad Angka</span>
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleNumpadTap('clear')}
                                                    className="compact-control inline-flex h-[30px] items-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-[11.5px] font-extrabold text-[#B91C1C] transition hover:bg-[#FEE2E2]"
                                                >
                                                    Reset (C)
                                                </button>
                                            </div>

                                            <div className="grid flex-1 grid-cols-3 gap-2.5">
                                                {[
                                                    { key: '7', label: '7' },
                                                    { key: '8', label: '8' },
                                                    { key: '9', label: '9' },
                                                    { key: '4', label: '4' },
                                                    { key: '5', label: '5' },
                                                    { key: '6', label: '6' },
                                                    { key: '1', label: '1' },
                                                    { key: '2', label: '2' },
                                                    { key: '3', label: '3' },
                                                    { key: '000', label: '000', kind: 'accent' },
                                                    { key: '0', label: '0' },
                                                    { key: 'backspace', label: 'Hapus', kind: 'action' },
                                                ].map((btn) => (
                                                    <button
                                                        key={btn.key}
                                                        type="button"
                                                        onClick={() => handleNumpadTap(btn.key)}
                                                        aria-label={btn.label}
                                                        className={`flex min-h-[54px] items-center justify-center rounded-xl border text-[17px] font-extrabold tabular-nums transition-all active:translate-y-[1px] active:shadow-none ${
                                                            btn.kind === 'action'
                                                                ? 'border-[#DFCDB8] bg-[#F3E7DA] text-[#6F451E] shadow-[0_2px_0_#DFCDB8] hover:bg-[#EADACA]'
                                                                : btn.kind === 'accent'
                                                                  ? 'border-[#DFC6AA] bg-[#FAF1E6] text-[#8B5A2B] shadow-[0_2px_0_#DFC6AA] hover:bg-[#F2E2CE]'
                                                                  : 'border-[#E6DACB] bg-white text-[#1A110B] shadow-[0_2px_0_#E3D5C5] hover:border-[#C7A27E] hover:bg-[#FFFDF9]'
                                                        }`}
                                                    >
                                                        {btn.key === 'backspace' ? (
                                                            <Delete className="h-[18px] w-[18px]" aria-hidden="true" />
                                                        ) : (
                                                            btn.label
                                                        )}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB 2: QRIS STATIS */}
                            {paymentMethod === 'qris' && (
                                <div className="animate-pos-item flex h-full flex-col justify-between space-y-4">
                                    <div className="rounded-2xl border border-[#EAE0D5] bg-[#FAF6F0] p-6 text-center">
                                        {outlet?.qris_image_url ? (
                                            <>
                                                <div className="text-[14px] font-extrabold text-[#1A110B]">
                                                    {outlet.name} · QRIS Statis
                                                </div>
                                                <div className="mx-auto mt-3 inline-block rounded-2xl border border-[#E5D9CA] bg-white p-3.5 shadow-xs">
                                                    <img
                                                        src={outlet.qris_image_url}
                                                        alt="QRIS Statis Outlet"
                                                        className="max-h-[280px] w-auto rounded-xl object-contain"
                                                    />
                                                </div>
                                                <p className="mt-3.5 text-[13.5px] text-[#5C4433]">
                                                    Minta pelanggan membayar tepat sebesar{' '}
                                                    <strong className="font-extrabold tabular-nums text-[#8B5A2B]">
                                                        {formatRupiah(totalAmount)}
                                                    </strong>
                                                </p>
                                            </>
                                        ) : (
                                            <div className="py-10">
                                                <QrCode
                                                    className="mx-auto h-12 w-12 text-[#B58253]"
                                                    aria-hidden="true"
                                                />
                                                <p className="mt-3 text-[15px] font-extrabold text-[#2B1C14]">
                                                    Gambar QRIS outlet belum diunggah
                                                </p>
                                                <p className="mx-auto mt-1 max-w-[350px] text-[12.5px] text-[#7A6250]">
                                                    Transaksi QRIS tetap bisa dicatat, atau unggah gambar QRIS di
                                                    Pengaturan Outlet.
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
                                            Pastikan notifikasi dana masuk sudah diterima sebelum menekan tombol
                                            konfirmasi.
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* TAB 3: TRANSFER BANK / E-WALLET */}
                            {paymentMethod === 'transfer' && (
                                <div className="animate-pos-item space-y-3.5">
                                    {paymentAccounts.length === 0 ? (
                                        <div className="rounded-2xl border border-dashed border-[#DFD0BE] bg-[#FAF6F0] px-6 py-12 text-center">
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
                                                    <strong className="tabular-nums">
                                                        {formatRupiah(totalAmount)}
                                                    </strong>{' '}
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
                                    {/* Pilihan Sumber Data Pelanggan: Manual atau Ambil dari Member */}
                                    <div className="rounded-xl border border-[#EADBC9] bg-[#FCF9F5] p-3">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="text-[12px] font-bold text-[#3B2417]">
                                                Sumber Data Pelanggan
                                            </span>
                                            <div className="inline-flex rounded-lg border border-[#DECBB6] bg-white p-0.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setDebtCustomerMode('manual')}
                                                    className={`compact-control rounded-md px-3 py-1 text-[11.5px] font-bold transition ${
                                                        debtCustomerMode === 'manual'
                                                            ? 'bg-[#8B5A2B] text-white'
                                                            : 'text-[#6D5643] hover:text-[#2B1C14]'
                                                    }`}
                                                >
                                                    Input Manual
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDebtCustomerMode('member')}
                                                    className={`compact-control rounded-md px-3 py-1 text-[11.5px] font-bold transition ${
                                                        debtCustomerMode === 'member'
                                                            ? 'bg-[#8B5A2B] text-white'
                                                            : 'text-[#6D5643] hover:text-[#2B1C14]'
                                                    }`}
                                                >
                                                    Ambil dari Member ({members.length})
                                                </button>
                                            </div>
                                        </div>

                                        {debtCustomerMode === 'member' && (
                                            <div className="mt-2.5 space-y-2">
                                                <input
                                                    type="text"
                                                    value={debtMemberQuery}
                                                    onChange={(e) => setDebtMemberQuery(e.target.value)}
                                                    placeholder="Cari nama atau nomor HP member..."
                                                    className="h-[38px] w-full rounded-lg border border-[#D9C8B6] bg-white px-3 text-[12.5px] text-[#1A110B] outline-none focus:border-[#8B5A2B]"
                                                />
                                                {filteredDebtMembers.length > 0 ? (
                                                    <div className="grid max-h-[150px] grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                                                        {filteredDebtMembers.map((member) => {
                                                            const isPicked = selectedMember?.id === member.id;
                                                            return (
                                                                <button
                                                                    key={member.id}
                                                                    type="button"
                                                                    onClick={() => handlePickDebtMember(member)}
                                                                    className={`compact-control flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
                                                                        isPicked
                                                                            ? 'border-[#8B5A2B] bg-[#FAF1E6] ring-1 ring-[#8B5A2B]'
                                                                            : 'border-[#E6D7C6] bg-white hover:border-[#B5926E]'
                                                                    }`}
                                                                >
                                                                    <div className="min-w-0">
                                                                        <div className="truncate text-[12.5px] font-extrabold text-[#1A110B]">
                                                                            {member.name}
                                                                        </div>
                                                                        <div className="truncate font-mono text-[11px] text-[#7A6250] tabular-nums">
                                                                            {member.phone}
                                                                        </div>
                                                                    </div>
                                                                    <span className="shrink-0 rounded-full bg-[#F3EAE0] px-2 py-0.5 text-[10.5px] font-bold text-[#6E4420]">
                                                                        {member.points_balance} poin
                                                                    </span>
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                ) : (
                                                    <p className="text-[12px] text-[#7A6250]">
                                                        Member tidak ditemukan. Anda tetap bisa memilih Input Manual.
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    </div>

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
                                                className="h-[46px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[13.5px] font-semibold text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                            />
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="debt_customer_phone"
                                                className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                            >
                                                No. HP / WhatsApp{' '}
                                                <span className="font-normal text-[#856D5B]">(opsional)</span>
                                            </label>
                                            <input
                                                id="debt_customer_phone"
                                                type="tel"
                                                value={customerPhone}
                                                onChange={(e) =>
                                                    setCustomerPhone(
                                                        e.target.value.replace(/[^0-9+ -]/g, '').slice(0, 24),
                                                    )
                                                }
                                                placeholder="Contoh: 081234567890"
                                                className="h-[46px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[13.5px] tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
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
                                                    className="h-[46px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] pr-3.5 pl-10 text-[14px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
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
                                                Jatuh Tempo{' '}
                                                <span className="font-normal text-[#856D5B]">(opsional)</span>
                                            </label>
                                            <input
                                                id="debt_due_date"
                                                type="date"
                                                value={debtDueDate}
                                                onChange={(e) => setDebtDueDate(e.target.value)}
                                                className="h-[46px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[13.5px] tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="debt_notes"
                                            className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                        >
                                            Catatan Kasbon{' '}
                                            <span className="font-normal text-[#856D5B]">(opsional)</span>
                                        </label>
                                        <input
                                            id="debt_notes"
                                            type="text"
                                            value={debtNotes}
                                            onChange={(e) => setDebtNotes(e.target.value)}
                                            placeholder="Contoh: Langganan kantor sebelah, bayar akhir pekan"
                                            maxLength={255}
                                            className="h-[46px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[13.5px] text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                        />
                                    </div>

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
                                        <div className="text-[24px] font-extrabold tabular-nums">
                                            {formatRupiah(debtDueAmount)}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Footer Konfirmasi Utama (Sejajar dengan Bawah Kartu Kiri) */}
                        <div className="mt-auto border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4 sm:px-6">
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
            </div>
        </AppLayout>
    );
}
