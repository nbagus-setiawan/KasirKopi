import { useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowRight,
    Check,
    Coffee,
    Copy,
    Croissant,
    CupSoda,
    GlassWater,
    Landmark,
    Minus,
    Plus,
    QrCode,
    Search,
    ShoppingBag,
    Sparkles,
    StickyNote,
    Tag,
    Trash2,
    UtensilsCrossed,
    Wallet,
    X,
} from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import BankLogoBadge from '../../Components/BankLogoBadge';
import { formatRupiah } from '../../utils/format';
import { kasirToast } from '../../utils/swal';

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

function getCategoryVisual(categoryName = '') {
    const lower = categoryName.toLowerCase();

    if (lower.includes('es') || lower.includes('dingin') || lower.includes('ice') || lower.includes('cold')) {
        return {
            icon: CupSoda,
            iconBg: 'bg-[#EEF5FA]',
            iconColor: 'text-[#2563EB]',
            tagBg: 'bg-[#EFF6FF] text-[#1E40AF]',
        };
    }

    if (lower.includes('makan') || lower.includes('snack') || lower.includes('roti') || lower.includes('pastry') || lower.includes('food')) {
        return {
            icon: Croissant,
            iconBg: 'bg-[#FEF6E7]',
            iconColor: 'text-[#B45309]',
            tagBg: 'bg-[#FEF3C7] text-[#92400E]',
        };
    }

    if (lower.includes('non') || lower.includes('teh') || lower.includes('tea') || lower.includes('matcha') || lower.includes('coklat')) {
        return {
            icon: GlassWater,
            iconBg: 'bg-[#ECFDF5]',
            iconColor: 'text-[#059669]',
            tagBg: 'bg-[#ECFDF5] text-[#047857]',
        };
    }

    if (lower.includes('kopi') || lower.includes('coffee') || lower.includes('espresso') || lower.includes('panas')) {
        return {
            icon: Coffee,
            iconBg: 'bg-[#F7ECE0]',
            iconColor: 'text-[#8B5A2B]',
            tagBg: 'bg-[#F5EBE0] text-[#70461E]',
        };
    }

    return {
        icon: Sparkles,
        iconBg: 'bg-[#F6EFE7]',
        iconColor: 'text-[#8B5A2B]',
        tagBg: 'bg-[#F5EBE0] text-[#6F451E]',
    };
}

export default function PosIndex({ categories = [], menus = [], paymentAccounts = [] }) {
    const { auth } = usePage().props;
    const outlet = auth?.outlet;
    const allowDiscount = outlet?.allow_discount ?? true;
    const maxDiscountPercent = outlet?.max_discount_percent ?? 100;

    const [selectedCategory, setSelectedCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [orderType, setOrderType] = useState('dine_in');
    const [cart, setCart] = useState([]);
    const [editingNoteMenuId, setEditingNoteMenuId] = useState(null);
    const [mobileCartOpen, setMobileCartOpen] = useState(false);

    // State diskon transaksi (nominal atau persen pada total)
    const [discountType, setDiscountType] = useState('none');
    const [discountValueRaw, setDiscountValueRaw] = useState('');

    // State modal pembayaran
    const [paymentOpen, setPaymentOpen] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [cashReceivedRaw, setCashReceivedRaw] = useState('');
    const [selectedAccountId, setSelectedAccountId] = useState(paymentAccounts[0]?.id || '');
    const [copiedAccountId, setCopiedAccountId] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [checkoutError, setCheckoutError] = useState('');

    const categoryById = useMemo(() => {
        const map = {};
        for (const cat of categories) {
            map[cat.id] = cat;
        }
        return map;
    }, [categories]);

    const menuCountByCategory = useMemo(() => {
        const counts = {};
        for (const m of menus) {
            counts[m.category_id] = (counts[m.category_id] || 0) + 1;
        }
        return counts;
    }, [menus]);

    const menuById = useMemo(() => {
        const map = {};
        for (const m of menus) {
            map[m.id] = m;
        }
        return map;
    }, [menus]);

    const cartQtyByMenuId = useMemo(() => {
        const map = {};
        for (const item of cart) {
            map[item.menu_id] = item.qty;
        }
        return map;
    }, [cart]);

    const filteredMenus = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();
        return menus.filter((menu) => {
            const matchCat = selectedCategory === 'all' || menu.category_id === selectedCategory;
            const catName = categoryById[menu.category_id]?.name?.toLowerCase() || '';
            const matchText =
                keyword === '' || menu.name.toLowerCase().includes(keyword) || catName.includes(keyword);
            return matchCat && matchText;
        });
    }, [menus, selectedCategory, searchQuery, categoryById]);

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

    const cashReceivedNumber = Number(cashReceivedRaw) || 0;
    const changeAmount = Math.max(0, cashReceivedNumber - totalAmount);
    const quickCashOptions = useMemo(() => buildQuickCashOptions(totalAmount), [totalAmount]);

    // Interaksi keranjang instan (0 jeda jaringan) dengan proteksi stok opsional
    const addToCart = (menu) => {
        const currentQty = cartQtyByMenuId[menu.id] || 0;
        if (menu.track_stock) {
            const available = menu.stock_qty ?? 0;
            if (available <= 0) {
                kasirToast.fire({ icon: 'warning', iconColor: '#D97706', title: `Stok ${menu.name} sedang habis.` });
                return;
            }
            if (currentQty + 1 > available) {
                kasirToast.fire({
                    icon: 'warning',
                    iconColor: '#D97706',
                    title: `Stok ${menu.name} hanya tersisa ${available}.`,
                });
                return;
            }
        }

        setCart((prev) => {
            const existing = prev.find((i) => i.menu_id === menu.id);
            if (existing) {
                return prev.map((i) => (i.menu_id === menu.id ? { ...i, qty: i.qty + 1 } : i));
            }
            return [
                ...prev,
                {
                    menu_id: menu.id,
                    name: menu.name,
                    price: menu.price,
                    qty: 1,
                    notes: '',
                },
            ];
        });
    };

    const updateQty = (menuId, delta) => {
        if (delta > 0) {
            const menu = menuById[menuId];
            const currentQty = cartQtyByMenuId[menuId] || 0;
            if (menu?.track_stock && currentQty + delta > (menu.stock_qty ?? 0)) {
                kasirToast.fire({
                    icon: 'warning',
                    iconColor: '#D97706',
                    title: `Stok ${menu.name} hanya tersisa ${menu.stock_qty ?? 0}.`,
                });
                return;
            }
        }

        setCart((prev) =>
            prev
                .map((item) => (item.menu_id === menuId ? { ...item, qty: item.qty + delta } : item))
                .filter((item) => item.qty > 0),
        );
    };

    const removeItem = (menuId) => {
        setCart((prev) => prev.filter((item) => item.menu_id !== menuId));
    };

    const updateItemNote = (menuId, notes) => {
        setCart((prev) => prev.map((item) => (item.menu_id === menuId ? { ...item, notes } : item)));
    };

    const clearCart = () => {
        setCart([]);
        setDiscountType('none');
        setDiscountValueRaw('');
        setEditingNoteMenuId(null);
        setMobileCartOpen(false);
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

    const openPaymentModal = () => {
        if (cart.length === 0) {
            return;
        }
        setCheckoutError('');
        setPaymentMethod('cash');
        setCashReceivedRaw(String(totalAmount));
        setSelectedAccountId(paymentAccounts[0]?.id || '');
        setMobileCartOpen(false);
        setPaymentOpen(true);
    };

    const handleCopyAccount = (acc) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(acc.account_number);
            setCopiedAccountId(acc.id);
            setTimeout(() => setCopiedAccountId(null), 1800);
        }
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
                    notes: item.notes.trim() || null,
                })),
            },
            {
                onError: (errors) => {
                    const firstMsg = Object.values(errors)[0] || 'Gagal mencatat pembayaran. Silakan coba lagi.';
                    setCheckoutError(firstMsg);
                    kasirToast.fire({ icon: 'error', iconColor: '#DC2626', title: firstMsg });
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const renderCartBody = () => (
        <div className="flex h-full flex-col bg-white">
            {/* Header Keranjang */}
            <div className="flex items-center justify-between gap-2 border-b border-[#EFE6DC] px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                    <h2 className="text-[15.5px] font-extrabold text-[#1A110B]">Keranjang Pesanan</h2>
                    <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums transition-colors ${
                            totalItems > 0 ? 'bg-[#8B5A2B] text-white' : 'bg-[#F4ECE2] text-[#7A6250]'
                        }`}
                    >
                        {totalItems} item
                    </span>
                </div>

                <div className="flex items-center gap-1.5">
                    {cart.length > 0 && (
                        <button
                            type="button"
                            onClick={clearCart}
                            className="compact-control inline-flex h-8 items-center gap-1 rounded-lg bg-[#FEF2F2] px-2.5 text-[11.5px] font-bold text-[#B91C1C] transition hover:bg-[#FEE2E2]"
                        >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Kosongkan</span>
                        </button>
                    )}
                    {mobileCartOpen && (
                        <button
                            type="button"
                            onClick={() => setMobileCartOpen(false)}
                            aria-label="Tutup keranjang"
                            className="compact-control flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5EBE0] text-[#4A3222] lg:hidden"
                        >
                            <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                    )}
                </div>
            </div>

            {/* Pilihan Tipe Pesanan Dine In / Take Away */}
            <div className="border-b border-[#F3ECE3] px-4 py-3">
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F4ECE2] p-1">
                    <button
                        type="button"
                        onClick={() => setOrderType('dine_in')}
                        className={`flex h-[38px] items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-bold transition-all duration-200 ${
                            orderType === 'dine_in'
                                ? 'bg-[#8B5A2B] text-white shadow-xs'
                                : 'text-[#5C4332] hover:bg-white/70'
                        }`}
                    >
                        <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Dine In</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setOrderType('take_away')}
                        className={`flex h-[38px] items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-bold transition-all duration-200 ${
                            orderType === 'take_away'
                                ? 'bg-[#8B5A2B] text-white shadow-xs'
                                : 'text-[#5C4332] hover:bg-white/70'
                        }`}
                    >
                        <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Take Away</span>
                    </button>
                </div>
            </div>

            {/* Daftar Item Keranjang */}
            <div className="sidebar-scroll flex-1 overflow-y-auto bg-[#FAF7F3] px-4 py-3">
                {cart.length === 0 ? (
                    <div className="flex h-full min-h-[220px] flex-col items-center justify-center px-4 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#EAE0D5] bg-white text-[#B58253] shadow-2xs">
                            <ShoppingBag className="h-6 w-6" aria-hidden="true" />
                        </div>
                        <p className="mt-3.5 text-[14px] font-extrabold text-[#2B1C14]">Belum ada pesanan</p>
                        <p className="mt-1 max-w-[230px] text-[12px] leading-relaxed text-[#7A6250]">
                            Sentuh kartu menu di sebelah kiri untuk mulai mencatat pesanan pelanggan.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        {cart.map((item) => {
                            const isEditingNote = editingNoteMenuId === item.menu_id;
                            return (
                                <div
                                    key={item.menu_id}
                                    className="animate-pos-item rounded-xl border border-[#E8DDD0] bg-white p-3 shadow-2xs transition hover:border-[#D7C4AF]"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <div className="truncate text-[13.5px] font-extrabold text-[#1A110B]">
                                                {item.name}
                                            </div>
                                            <div className="text-[11.5px] font-semibold text-[#856D5B] tabular-nums">
                                                {formatRupiah(item.price)}
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1.5">
                                            <span className="text-[13.5px] font-extrabold tabular-nums text-[#8B5A2B]">
                                                {formatRupiah(item.price * item.qty)}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => removeItem(item.menu_id)}
                                                aria-label={`Hapus ${item.name}`}
                                                className="compact-control flex h-7 w-7 items-center justify-center rounded-lg text-[#B89F8D] transition hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="mt-2.5 flex items-center justify-between gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setEditingNoteMenuId(isEditingNote ? null : item.menu_id)
                                            }
                                            className={`compact-control inline-flex h-[32px] max-w-[175px] items-center gap-1.5 rounded-lg px-2.5 text-[11.5px] font-bold transition ${
                                                item.notes
                                                    ? 'bg-[#F5E9DC] text-[#6F451E]'
                                                    : 'border border-dashed border-[#D8C6B4] bg-[#FCF9F5] text-[#856D5B] hover:border-[#8B5A2B] hover:text-[#6F451E]'
                                            }`}
                                        >
                                            <StickyNote className="h-3 w-3 shrink-0" aria-hidden="true" />
                                            <span className="truncate">{item.notes || 'Catatan'}</span>
                                        </button>

                                        <div className="inline-flex items-center gap-1 rounded-lg border border-[#E6DACB] bg-[#FAF6F1] p-0.5">
                                            <button
                                                type="button"
                                                onClick={() => updateQty(item.menu_id, -1)}
                                                aria-label={`Kurangi ${item.name}`}
                                                className="compact-control flex h-7 w-7 items-center justify-center rounded-md bg-white text-[#3D271A] shadow-2xs transition hover:bg-[#EFE5DA] active:scale-95"
                                            >
                                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                            </button>
                                            <span className="min-w-[26px] text-center text-[13px] font-extrabold tabular-nums text-[#1A110B]">
                                                {item.qty}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => updateQty(item.menu_id, 1)}
                                                aria-label={`Tambah ${item.name}`}
                                                className="compact-control flex h-7 w-7 items-center justify-center rounded-md bg-[#8B5A2B] text-white transition hover:bg-[#70461E] active:scale-95"
                                            >
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                            </button>
                                        </div>
                                    </div>

                                    {isEditingNote && (
                                        <div className="animate-pos-item mt-2.5 flex items-center gap-1.5 border-t border-[#F2E9DF] pt-2.5">
                                            <input
                                                type="text"
                                                value={item.notes}
                                                onChange={(e) => updateItemNote(item.menu_id, e.target.value)}
                                                placeholder="Contoh: Less sugar, es sedikit"
                                                maxLength={255}
                                                autoFocus
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        setEditingNoteMenuId(null);
                                                    }
                                                }}
                                                className="h-[36px] flex-1 rounded-lg border border-[#8B5A2B] bg-white px-2.5 text-[12.5px] text-[#1A110B] outline-none"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setEditingNoteMenuId(null)}
                                                className="compact-control flex h-[36px] items-center rounded-lg bg-[#8B5A2B] px-3 text-[12px] font-bold text-white transition hover:bg-[#70461E]"
                                            >
                                                OK
                                            </button>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Diskon Transaksi + Ringkasan Total */}
            <div className="safe-bottom-bar border-t border-[#E6DACB] bg-white px-4 pt-3.5 pb-4">
                {allowDiscount && cart.length > 0 && (
                    <div className="mb-3 rounded-xl border border-[#EFE5DA] bg-[#FCF9F5] p-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#5C4433]">
                                <Tag className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                <span>Diskon</span>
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
                                        className={`compact-control rounded-md px-2.5 py-1 text-[11px] font-bold transition-all ${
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
                            <div className="animate-pos-item mt-2 flex items-center gap-2">
                                <div className="relative flex-1">
                                    {discountType === 'nominal' && (
                                        <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[12px] font-bold text-[#856D5B]">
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
                                        className={`h-[36px] w-full rounded-lg border border-[#D9C8B6] bg-white pr-2.5 text-[13px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] ${
                                            discountType === 'nominal' ? 'pl-8' : 'pl-2.5'
                                        }`}
                                    />
                                </div>
                                <span className="shrink-0 text-[12px] font-extrabold tabular-nums text-[#15803D]">
                                    -{formatRupiah(discountAmount)}
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {discountAmount > 0 && (
                    <div className="mb-2 space-y-1 text-[12px] tabular-nums">
                        <div className="flex justify-between text-[#7A6250]">
                            <span>Subtotal</span>
                            <span>{formatRupiah(subtotalAmount)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-[#15803D]">
                            <span>
                                {discountType === 'percent' ? `Diskon (${discountValueNumber}%)` : 'Diskon Nominal'}
                            </span>
                            <span>-{formatRupiah(discountAmount)}</span>
                        </div>
                    </div>
                )}

                <div className="mb-3 flex items-baseline justify-between">
                    <span className="text-[13px] font-bold text-[#6E5644]">Total Tagihan</span>
                    <span className="text-[22px] font-extrabold tracking-tight tabular-nums text-[#1A110B]">
                        {formatRupiah(totalAmount)}
                    </span>
                </div>

                <button
                    type="button"
                    disabled={cart.length === 0}
                    onClick={openPaymentModal}
                    className="flex h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] text-[14.5px] font-extrabold text-white shadow-[0_6px_18px_rgba(139,90,43,0.24)] transition-all duration-200 hover:from-[#8B5A2B] hover:to-[#6F451E] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
                >
                    <span>Bayar Sekarang</span>
                    {cart.length > 0 && <span className="tabular-nums">· {formatRupiah(totalAmount)}</span>}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
            </div>
        </div>
    );

    return (
        <AppLayout title="Layar Kasir" breadcrumbLabel="Layar Kasir" fullBleed>
            <Head title="Layar Kasir" />

            <div className="flex min-h-[calc(100dvh-64px)] flex-col lg:flex-row">
                {/* Area Katalog Menu */}
                <div className="flex-1 p-4 pb-28 sm:p-5 lg:p-6 lg:pb-6">
                    {/* Toolbar Pencarian & Filter Kategori Terpadu */}
                    <div className="mb-5 rounded-2xl border border-[#E5D9CA] bg-white p-3.5 shadow-2xs sm:p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="relative flex-1 sm:max-w-[420px]">
                                <Search
                                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8D735F]"
                                    aria-hidden="true"
                                />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Cari menu kopi, minuman, atau makanan..."
                                    className="h-[44px] w-full rounded-xl border border-[#E2D4C4] bg-[#FCF9F5] pr-9 pl-10 text-[13.5px] text-[#1A110B] placeholder-[#9A8472] transition outline-none focus:border-[#8B5A2B] focus:bg-white focus:ring-2 focus:ring-[#8B5A2B]/12"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery('')}
                                        aria-label="Hapus pencarian"
                                        className="compact-control absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#8D735F] hover:bg-[#EFE6DC] hover:text-[#1A110B]"
                                    >
                                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                                    </button>
                                )}
                            </div>

                            <div className="flex items-center gap-2 text-[12px] font-semibold text-[#7A6250] tabular-nums">
                                <span className="inline-flex items-center rounded-full bg-[#FAF4EB] px-3 py-1.5 text-[#6F451E]">
                                    {filteredMenus.length} dari {menus.length} menu aktif
                                </span>
                            </div>
                        </div>

                        <div className="mt-3 flex gap-2 overflow-x-auto pb-0.5">
                            <button
                                type="button"
                                onClick={() => setSelectedCategory('all')}
                                className={`compact-control inline-flex h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-bold transition-all duration-200 ${
                                    selectedCategory === 'all'
                                        ? 'bg-[#8B5A2B] text-white shadow-xs'
                                        : 'border border-[#E6DACB] bg-[#FCF9F5] text-[#4A3425] hover:border-[#CBB69F] hover:bg-[#F5EFE7]'
                                }`}
                            >
                                <span>Semua</span>
                                <span
                                    className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
                                        selectedCategory === 'all'
                                            ? 'bg-white/20 text-white'
                                            : 'bg-[#EFE6DC] text-[#7A6250]'
                                    }`}
                                >
                                    {menus.length}
                                </span>
                            </button>

                            {categories.map((cat) => {
                                const active = selectedCategory === cat.id;
                                const count = menuCountByCategory[cat.id] || 0;
                                return (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => setSelectedCategory(cat.id)}
                                        className={`compact-control inline-flex h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-bold transition-all duration-200 ${
                                            active
                                                ? 'bg-[#8B5A2B] text-white shadow-xs'
                                                : 'border border-[#E6DACB] bg-[#FCF9F5] text-[#4A3425] hover:border-[#CBB69F] hover:bg-[#F5EFE7]'
                                        }`}
                                    >
                                        <span>{cat.name}</span>
                                        <span
                                            className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
                                                active
                                                    ? 'bg-white/20 text-white'
                                                    : 'bg-[#EFE6DC] text-[#7A6250]'
                                            }`}
                                        >
                                            {count}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Grid Kartu Menu */}
                    {filteredMenus.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD0BE] bg-white px-6 py-14 text-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FAF4EB] text-[#B58253]">
                                <Coffee className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <p className="mt-3 text-[15px] font-extrabold text-[#1A110B]">Menu tidak ditemukan</p>
                            <p className="mt-1 max-w-[320px] text-[12.5px] text-[#7A6250]">
                                Coba ubah kata kunci pencarian atau pilih kategori lain.
                            </p>
                            {(searchQuery || selectedCategory !== 'all') && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchQuery('');
                                        setSelectedCategory('all');
                                    }}
                                    className="compact-control mt-4 h-[38px] rounded-xl border border-[#DFD1C2] bg-[#FAF6F0] px-4 text-[12.5px] font-bold text-[#4A3425] hover:bg-[#F2E9DD]"
                                >
                                    Tampilkan Semua Menu
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                            {filteredMenus.map((menu) => {
                                const qtyInCart = cartQtyByMenuId[menu.id] || 0;
                                const isOutOfStock = menu.track_stock && (menu.stock_qty ?? 0) <= 0;
                                const isLowStock =
                                    menu.track_stock &&
                                    !isOutOfStock &&
                                    menu.low_stock_threshold !== null &&
                                    (menu.stock_qty ?? 0) <= menu.low_stock_threshold;

                                const catName = categoryById[menu.category_id]?.name || 'Menu';
                                const visual = getCategoryVisual(catName);
                                const CategoryIcon = visual.icon;

                                return (
                                    <div
                                        key={menu.id}
                                        role="button"
                                        tabIndex={isOutOfStock ? -1 : 0}
                                        aria-disabled={isOutOfStock}
                                        onClick={() => {
                                            if (!isOutOfStock) {
                                                addToCart(menu);
                                            }
                                        }}
                                        onKeyDown={(e) => {
                                            if (!isOutOfStock && (e.key === 'Enter' || e.key === ' ')) {
                                                e.preventDefault();
                                                addToCart(menu);
                                            }
                                        }}
                                        className={`group relative flex min-h-[138px] flex-col justify-between rounded-2xl border p-3.5 text-left transition-all duration-200 select-none sm:p-4 ${
                                            isOutOfStock
                                                ? 'cursor-not-allowed border-[#EAE0D5] bg-[#F6F2EC] opacity-60'
                                                : qtyInCart > 0
                                                  ? 'cursor-pointer border-[#8B5A2B] bg-[#FFFDF9] shadow-[0_6px_18px_rgba(139,90,43,0.10)] ring-1 ring-[#8B5A2B]/20'
                                                  : 'cursor-pointer border-[#E6DACB] bg-white shadow-2xs hover:-translate-y-0.5 hover:border-[#C7A27E] hover:shadow-md active:translate-y-0 active:scale-[0.985]'
                                        }`}
                                    >
                                        {/* Baris Atas: Ikon Kategori + Label Kategori / Stok */}
                                        <div className="flex items-start justify-between gap-2">
                                            <div
                                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${visual.iconBg} ${visual.iconColor}`}
                                            >
                                                <CategoryIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                                            </div>

                                            <div className="flex flex-col items-end gap-1">
                                                <span
                                                    className={`max-w-[110px] truncate rounded-md px-2 py-0.5 text-[10px] font-bold ${visual.tagBg}`}
                                                >
                                                    {catName}
                                                </span>
                                                {menu.track_stock && (
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                                                            isOutOfStock
                                                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                                                : isLowStock
                                                                  ? 'bg-[#FEF3C7] text-[#B45309]'
                                                                  : 'bg-[#F4ECE2] text-[#6F451E]'
                                                        }`}
                                                    >
                                                        {isOutOfStock ? 'Habis' : `Sisa ${menu.stock_qty}`}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Baris Tengah & Bawah: Nama Menu + Harga + Kontrol Cepat */}
                                        <div className="mt-3">
                                            <div className="line-clamp-2 min-h-[38px] text-[13.5px] leading-snug font-extrabold text-[#1A110B] sm:text-[14px]">
                                                {menu.name}
                                            </div>

                                            <div className="mt-2.5 flex items-center justify-between gap-1.5">
                                                <span className="text-[14.5px] font-extrabold tabular-nums text-[#8B5A2B]">
                                                    {formatRupiah(menu.price)}
                                                </span>

                                                {!isOutOfStock &&
                                                    (qtyInCart > 0 ? (
                                                        <div
                                                            className="inline-flex items-center gap-0.5 rounded-lg border border-[#D8BFA6] bg-[#FAF4EC] p-0.5"
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            <button
                                                                type="button"
                                                                onClick={() => updateQty(menu.id, -1)}
                                                                aria-label={`Kurangi ${menu.name}`}
                                                                className="compact-control flex h-7 w-7 items-center justify-center rounded-md bg-white text-[#4A3222] transition hover:bg-[#EFE5DA] active:scale-95"
                                                            >
                                                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                                            </button>
                                                            <span className="min-w-[22px] text-center text-[12px] font-extrabold tabular-nums text-[#1A110B]">
                                                                {qtyInCart}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => addToCart(menu)}
                                                                aria-label={`Tambah ${menu.name}`}
                                                                className="compact-control flex h-7 w-7 items-center justify-center rounded-md bg-[#8B5A2B] text-white transition hover:bg-[#70461E] active:scale-95"
                                                            >
                                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F5ECE1] text-[#6F451E] transition-all duration-200 group-hover:bg-[#8B5A2B] group-hover:text-white group-hover:shadow-xs">
                                                            <Plus className="h-4 w-4" aria-hidden="true" />
                                                        </span>
                                                    ))}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Panel Keranjang Kanan (Desktop & Tablet Landscape) */}
                <aside className="hidden w-[380px] shrink-0 border-l border-[#E6DACB] bg-white lg:sticky lg:top-[64px] lg:block lg:h-[calc(100dvh-64px)] xl:w-[408px]">
                    {renderCartBody()}
                </aside>
            </div>

            {/* Bottom Summary Bar untuk HP & Tablet Portrait */}
            <div className="safe-bottom-bar fixed inset-x-0 bottom-0 z-30 border-t border-[#E5D6C5] bg-white/95 px-4 pt-3 shadow-[0_-8px_24px_rgba(38,23,15,0.10)] backdrop-blur-sm lg:hidden">
                <div className="mx-auto flex max-w-[680px] items-center justify-between gap-3">
                    <div className="min-w-0">
                        <div className="text-[12px] font-bold text-[#7A6250] tabular-nums">
                            {totalItems} item · {orderType === 'dine_in' ? 'Dine In' : 'Take Away'}
                        </div>
                        <div className="text-[18px] font-extrabold tabular-nums text-[#1A110B]">
                            {formatRupiah(totalAmount)}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setMobileCartOpen(true)}
                        className="flex h-[48px] shrink-0 items-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-5 text-[14px] font-extrabold text-white shadow-sm transition active:scale-[0.98]"
                    >
                        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                        <span>{cart.length > 0 ? 'Keranjang & Bayar' : 'Keranjang'}</span>
                    </button>
                </div>
            </div>

            {/* Slide-Up Cart Sheet untuk HP & Tablet Portrait */}
            {mobileCartOpen && (
                <div className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden">
                    <div
                        className="animate-pos-fade fixed inset-0 bg-[#1A110B]/50 backdrop-blur-[2px]"
                        onClick={() => setMobileCartOpen(false)}
                        aria-hidden="true"
                    />
                    <div className="animate-pos-sheet relative z-10 flex max-h-[88dvh] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl">
                        <div className="flex justify-center pt-2.5 pb-1">
                            <span className="h-1 w-10 rounded-full bg-[#DFD0BE]" aria-hidden="true" />
                        </div>
                        {renderCartBody()}
                    </div>
                </div>
            )}

            {/* Modal Pembayaran (Tunai / QRIS Statis / Transfer) */}
            {paymentOpen && (
                <div
                    className="animate-pos-fade fixed inset-0 z-50 flex items-end justify-center bg-[#1A110B]/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
                    onClick={() => setPaymentOpen(false)}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Pembayaran Pesanan"
                >
                    <div
                        className="animate-pos-modal flex max-h-[92dvh] w-full max-w-[520px] flex-col overflow-hidden rounded-t-3xl border border-[#E2D6C7] bg-white shadow-2xl sm:rounded-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header Modal Bersih */}
                        <div className="flex shrink-0 items-center justify-between border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4 sm:px-6">
                            <div>
                                <h2 className="text-[17px] font-extrabold text-[#1A110B]">Pembayaran Pesanan</h2>
                                <p className="text-[12px] font-semibold text-[#7A6250]">
                                    {orderType === 'dine_in' ? 'Dine In' : 'Take Away'} · {totalItems} item
                                    {discountAmount > 0 && ` · Diskon -${formatRupiah(discountAmount)}`}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPaymentOpen(false)}
                                aria-label="Tutup pembayaran"
                                className="compact-control flex h-9 w-9 items-center justify-center rounded-xl text-[#7A6250] transition hover:bg-[#EFE6DC] hover:text-[#1A110B]"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        {/* Isi Modal */}
                        <div className="sidebar-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
                            {/* Strip Ringkasan Tagihan */}
                            <div className="flex items-center justify-between rounded-2xl border border-[#EAE0D5] bg-[#FAF6F0] px-4 py-3.5">
                                <div>
                                    <div className="text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                        Total Tagihan
                                    </div>
                                    {discountAmount > 0 && (
                                        <div className="mt-0.5 text-[11.5px] font-semibold text-[#15803D] tabular-nums">
                                            Hemat {formatRupiah(discountAmount)} dari {formatRupiah(subtotalAmount)}
                                        </div>
                                    )}
                                </div>
                                <div className="text-[24px] font-extrabold tracking-tight tabular-nums text-[#8B5A2B]">
                                    {formatRupiah(totalAmount)}
                                </div>
                            </div>

                            {/* Pilihan Metode Pembayaran */}
                            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#F4ECE2] p-1">
                                {[
                                    { key: 'cash', label: 'Tunai', icon: Wallet },
                                    { key: 'qris', label: 'QRIS Statis', icon: QrCode },
                                    { key: 'transfer', label: 'Transfer', icon: Landmark },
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
                                            className={`flex h-[44px] items-center justify-center gap-1.5 rounded-lg text-[13px] font-bold transition-all duration-200 ${
                                                active
                                                    ? 'bg-[#8B5A2B] text-white shadow-xs'
                                                    : 'text-[#4A3222] hover:bg-white/70'
                                            }`}
                                        >
                                            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            <span>{tab.label}</span>
                                        </button>
                                    );
                                })}
                            </div>

                            {checkoutError && (
                                <div className="animate-pos-item flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[12.5px] font-semibold text-[#B91C1C]">
                                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>{checkoutError}</span>
                                </div>
                            )}

                            {/* Tab Tunai */}
                            {paymentMethod === 'cash' && (
                                <div className="animate-pos-item space-y-3.5">
                                    <div>
                                        <label
                                            htmlFor="cash_received"
                                            className="mb-1.5 block text-[12.5px] font-bold text-[#3D271A]"
                                        >
                                            Uang Tunai Diterima
                                        </label>
                                        <div className="relative">
                                            <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[17px] font-extrabold text-[#856D5B]">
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
                                                className="h-[54px] w-full rounded-xl border-2 border-[#8B5A2B] bg-white pr-10 pl-12 text-[22px] font-extrabold tabular-nums text-[#1A110B] transition outline-none focus:ring-4 focus:ring-[#8B5A2B]/12"
                                            />
                                            {cashReceivedRaw && (
                                                <button
                                                    type="button"
                                                    onClick={() => setCashReceivedRaw('')}
                                                    aria-label="Hapus nominal"
                                                    className="compact-control absolute top-1/2 right-3 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#8D735F] hover:bg-[#F4ECE2] hover:text-[#1A110B]"
                                                >
                                                    <X className="h-4 w-4" aria-hidden="true" />
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Pecahan Cepat */}
                                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                        {quickCashOptions.map((nom, idx) => {
                                            const active = cashReceivedNumber === nom;
                                            return (
                                                <button
                                                    key={nom}
                                                    type="button"
                                                    onClick={() => setCashReceivedRaw(String(nom))}
                                                    className={`min-h-[42px] rounded-xl border px-2 py-2 text-center text-[12.5px] font-bold tabular-nums transition-all duration-150 active:scale-[0.97] ${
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

                                    {/* Kartu Status Kembalian */}
                                    <div
                                        className={`flex items-center justify-between rounded-xl border px-4 py-3.5 transition-colors duration-200 ${
                                            cashReceivedNumber < totalAmount
                                                ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                                                : cashReceivedNumber === totalAmount
                                                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                                                  : 'border-[#86EFAC] bg-[#ECFDF5] text-[#15803D]'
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
                                            <div className="mt-0.5 text-[12px] font-medium tabular-nums opacity-85">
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

                            {/* Tab QRIS Statis */}
                            {paymentMethod === 'qris' && (
                                <div className="animate-pos-item space-y-3.5">
                                    <div className="rounded-2xl border border-[#EAE0D5] bg-[#FAF6F1] p-4 text-center">
                                        {outlet?.qris_image_url ? (
                                            <>
                                                <div className="mb-2 text-[13px] font-extrabold text-[#1A110B]">
                                                    {outlet.name} · QRIS Statis
                                                </div>
                                                <img
                                                    src={outlet.qris_image_url}
                                                    alt="QRIS Statis Outlet"
                                                    className="mx-auto max-h-[230px] w-auto rounded-xl border border-[#EAE0D5] bg-white p-2 object-contain shadow-2xs"
                                                />
                                                <p className="mt-2.5 text-[12.5px] text-[#6E5644]">
                                                    Minta pelanggan memindai kode dan membayar tepat{' '}
                                                    <strong className="font-extrabold tabular-nums text-[#1A110B]">
                                                        {formatRupiah(totalAmount)}
                                                    </strong>
                                                    .
                                                </p>
                                            </>
                                        ) : (
                                            <div className="py-5">
                                                <QrCode
                                                    className="mx-auto h-10 w-10 text-[#B58253]"
                                                    aria-hidden="true"
                                                />
                                                <p className="mt-2.5 text-[14px] font-extrabold text-[#2B1C14]">
                                                    Gambar QRIS belum diunggah
                                                </p>
                                                <p className="mt-1 text-[12px] text-[#7A6250]">
                                                    Anda tetap bisa mencatat pembayaran QRIS ini, atau unggah QRIS di
                                                    Pengaturan Outlet.
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex items-start gap-2.5 rounded-xl border border-[#F3D19C] bg-[#FFF8EB] p-3 text-[12px] text-[#854D0E]">
                                        <AlertCircle
                                            className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]"
                                            aria-hidden="true"
                                        />
                                        <span>
                                            Pastikan notifikasi dana masuk sudah muncul di aplikasi QRIS sebelum menekan
                                            konfirmasi.
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* Tab Transfer Bank / E-Wallet */}
                            {paymentMethod === 'transfer' && (
                                <div className="animate-pos-item space-y-3">
                                    {paymentAccounts.length === 0 ? (
                                        <div className="rounded-xl border border-dashed border-[#DFD0BE] bg-[#FAF6F1] p-6 text-center">
                                            <Landmark
                                                className="mx-auto h-9 w-9 text-[#B58253]"
                                                aria-hidden="true"
                                            />
                                            <p className="mt-2.5 text-[14px] font-extrabold text-[#2B1C14]">
                                                Belum ada rekening transfer aktif
                                            </p>
                                            <p className="mt-1 text-[12px] text-[#7A6250]">
                                                Tambahkan rekening bank atau e-wallet di menu Pengaturan Outlet.
                                            </p>
                                        </div>
                                    ) : (
                                        <>
                                            <p className="text-[12.5px] font-bold text-[#3D271A]">
                                                Pilih rekening tujuan transfer pelanggan:
                                            </p>
                                            <div className="space-y-2">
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
                                                            className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 transition-all ${
                                                                active
                                                                    ? 'border-[#8B5A2B] bg-[#FFFDF9] ring-1 ring-[#8B5A2B]/25'
                                                                    : 'border-[#EAE0D5] bg-[#FAF6F1] hover:border-[#C7A27E]'
                                                            }`}
                                                        >
                                                            <div className="flex min-w-0 items-center gap-3">
                                                                <BankLogoBadge
                                                                    providerName={acc.provider_name}
                                                                    size="sm"
                                                                />
                                                                <div className="min-w-0">
                                                                    <div className="text-[12px] font-extrabold text-[#6F451E]">
                                                                        {acc.provider_name}
                                                                    </div>
                                                                    <div className="text-[15.5px] font-extrabold tabular-nums text-[#1A110B]">
                                                                        {acc.account_number}
                                                                    </div>
                                                                    <div className="truncate text-[11.5px] font-medium text-[#6E5644]">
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
                                                                className="compact-control inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[#DECBB6] bg-white px-2.5 text-[11.5px] font-bold text-[#4A3222] transition hover:bg-[#F3EAE0]"
                                                            >
                                                                {copiedAccountId === acc.id ? (
                                                                    <>
                                                                        <Check className="h-3.5 w-3.5 text-[#15803D]" />
                                                                        <span>Disalin</span>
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
                                            <div className="flex items-start gap-2.5 rounded-xl border border-[#F3D19C] bg-[#FFF8EB] p-3 text-[12px] text-[#854D0E]">
                                                <AlertCircle
                                                    className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]"
                                                    aria-hidden="true"
                                                />
                                                <span>
                                                    Pastikan transfer sebesar{' '}
                                                    <strong className="tabular-nums">
                                                        {formatRupiah(totalAmount)}
                                                    </strong>{' '}
                                                    sudah masuk sebelum konfirmasi.
                                                </span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Footer Aksi Modal */}
                        <div className="flex shrink-0 items-center gap-2.5 border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4 sm:px-6">
                            <button
                                type="button"
                                onClick={() => setPaymentOpen(false)}
                                className="h-[48px] rounded-xl border border-[#DFD1C2] bg-white px-5 text-[13.5px] font-bold text-[#4A3222] transition hover:bg-[#F5EFE8]"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                disabled={!canSubmitPayment}
                                onClick={handleCompletePayment}
                                className="flex h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] text-[14px] font-extrabold text-white shadow-sm transition-all duration-200 hover:from-[#8B5A2B] hover:to-[#6F451E] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                                <Check className="h-4 w-4" aria-hidden="true" />
                                <span>
                                    {submitting
                                        ? 'Mencatat Pembayaran...'
                                        : paymentMethod === 'cash'
                                          ? 'Simpan & Tampilkan Struk'
                                          : 'Konfirmasi Dana Masuk'}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
