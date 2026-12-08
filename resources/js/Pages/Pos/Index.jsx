import { useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowRight,
    Check,
    Coffee,
    Copy,
    Landmark,
    Minus,
    Percent,
    Plus,
    QrCode,
    Search,
    ShoppingBag,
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

function buildQuickCashOptions(total) {
    if (total <= 0) {
        return [0];
    }

    const candidates = [total];
    const steps = [5000, 10000, 20000, 50000, 100000, 150000, 200000];

    for (const step of steps) {
        if (step > total && !candidates.includes(step)) {
            candidates.push(step);
        }
    }

    const nextTenThousand = Math.ceil(total / 10000) * 10000;
    if (nextTenThousand > total && !candidates.includes(nextTenThousand)) {
        candidates.push(nextTenThousand);
    }

    return [...new Set(candidates)].sort((a, b) => a - b).slice(0, 4);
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
            const matchText = keyword === '' || menu.name.toLowerCase().includes(keyword);
            return matchCat && matchText;
        });
    }, [menus, selectedCategory, searchQuery]);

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
        <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2 border-b border-[#EFE5DA] px-4 py-3.5">
                <div>
                    <h2 className="text-[16px] font-extrabold text-[#26170F]">Keranjang Pesanan</h2>
                    <p className="text-[12px] font-semibold text-[#856D5B] tabular-nums">
                        {totalItems} item dipilih
                    </p>
                </div>
                <div className="flex items-center gap-1.5">
                    {cart.length > 0 && (
                        <button
                            type="button"
                            onClick={clearCart}
                            className="compact-control inline-flex h-9 items-center gap-1 rounded-lg bg-[#FEF2F2] px-2.5 text-[12px] font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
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
                            className="compact-control flex h-9 w-9 items-center justify-center rounded-lg bg-[#F5EBE0] text-[#4A3222] lg:hidden"
                        >
                            <X className="h-5 w-5" aria-hidden="true" />
                        </button>
                    )}
                </div>
            </div>

            {/* Pilihan Tipe Pesanan Dine In / Take Away */}
            <div className="px-4 pt-3 pb-2">
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F4EBE0] p-1">
                    <button
                        type="button"
                        onClick={() => setOrderType('dine_in')}
                        className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg text-[13px] font-bold transition ${
                            orderType === 'dine_in'
                                ? 'bg-[#8B5A2B] text-white shadow-xs'
                                : 'text-[#5C4332] hover:bg-white/60'
                        }`}
                    >
                        <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                        <span>Dine In</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setOrderType('take_away')}
                        className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg text-[13px] font-bold transition ${
                            orderType === 'take_away'
                                ? 'bg-[#8B5A2B] text-white shadow-xs'
                                : 'text-[#5C4332] hover:bg-white/60'
                        }`}
                    >
                        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                        <span>Take Away</span>
                    </button>
                </div>
            </div>

            {/* Daftar Item Keranjang */}
            <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-2">
                {cart.length === 0 ? (
                    <div className="flex h-full min-h-[180px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD0BE] bg-[#FAF6F1] p-6 text-center">
                        <ShoppingBag className="h-10 w-10 text-[#C69C72]" aria-hidden="true" />
                        <p className="mt-3 text-[14px] font-bold text-[#3D271A]">Keranjang masih kosong</p>
                        <p className="mt-1 text-[12.5px] text-[#7C6350]">
                            Sentuh kartu menu untuk langsung menambahkan pesanan.
                        </p>
                    </div>
                ) : (
                    cart.map((item) => {
                        const isEditingNote = editingNoteMenuId === item.menu_id;
                        return (
                            <div
                                key={item.menu_id}
                                className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F1] p-3"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <div className="truncate text-[14px] font-extrabold text-[#26170F]">
                                            {item.name}
                                        </div>
                                        <div className="text-[12px] font-semibold text-[#856D5B] tabular-nums">
                                            {formatRupiah(item.price)} / item
                                        </div>
                                    </div>
                                    <div className="shrink-0 text-[14px] font-extrabold tabular-nums text-[#8B5A2B]">
                                        {formatRupiah(item.price * item.qty)}
                                    </div>
                                </div>

                                <div className="mt-2.5 flex items-center justify-between gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setEditingNoteMenuId(isEditingNote ? null : item.menu_id)
                                        }
                                        className={`compact-control inline-flex min-h-[34px] max-w-[180px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11.5px] font-bold transition ${
                                            item.notes
                                                ? 'bg-[#EFE3D5] text-[#6F451E]'
                                                : 'border border-dashed border-[#D5C3AF] bg-white text-[#856D5B] hover:border-[#8B5A2B]'
                                        }`}
                                    >
                                        <StickyNote className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                        <span className="truncate">
                                            {item.notes ? item.notes : 'Tambah catatan'}
                                        </span>
                                    </button>

                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => updateQty(item.menu_id, -1)}
                                            aria-label={`Kurangi ${item.name}`}
                                            className="compact-control flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8C6B2] bg-white text-[#3D271A] hover:bg-[#F3EAE0]"
                                        >
                                            <Minus className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                        <span className="min-w-[24px] text-center text-[14px] font-extrabold tabular-nums text-[#26170F]">
                                            {item.qty}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => updateQty(item.menu_id, 1)}
                                            aria-label={`Tambah ${item.name}`}
                                            className="compact-control flex h-9 w-9 items-center justify-center rounded-lg bg-[#8B5A2B] text-white hover:bg-[#6F451E]"
                                        >
                                            <Plus className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => removeItem(item.menu_id)}
                                            aria-label={`Hapus ${item.name}`}
                                            className="compact-control ml-0.5 flex h-9 w-9 items-center justify-center rounded-lg text-[#B91C1C] hover:bg-[#FEE2E2]"
                                        >
                                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    </div>
                                </div>

                                {isEditingNote && (
                                    <div className="mt-2.5 flex items-center gap-1.5">
                                        <input
                                            type="text"
                                            value={item.notes}
                                            onChange={(e) => updateItemNote(item.menu_id, e.target.value)}
                                            placeholder="Contoh: Less sugar, es sedikit"
                                            maxLength={255}
                                            autoFocus
                                            className="h-[38px] flex-1 rounded-lg border border-[#8B5A2B] bg-white px-2.5 text-[12.5px] outline-none"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setEditingNoteMenuId(null)}
                                            className="compact-control flex h-[38px] items-center rounded-lg bg-[#8B5A2B] px-3 text-[12px] font-bold text-white"
                                        >
                                            Selesai
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {/* Diskon Transaksi (Nominal / Persen) + Ringkasan Total */}
            <div className="safe-bottom-bar border-t border-[#EAE0D5] bg-white px-4 pt-3 pb-4">
                {allowDiscount && cart.length > 0 && (
                    <div className="mb-3 rounded-xl border border-[#EFE5DA] bg-[#FAF6F1] p-2.5">
                        <div className="mb-1.5 flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#6F451E]">
                                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                                Diskon Total
                            </span>
                            <div className="flex gap-1">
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
                                                : 'bg-white text-[#5C4332] hover:bg-[#EFE4D6]'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {discountType !== 'none' && (
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    value={discountValueRaw}
                                    onChange={(e) => handleChangeDiscountValue(e.target.value)}
                                    placeholder={
                                        discountType === 'percent'
                                            ? `Maks. ${maxDiscountPercent}%`
                                            : 'Masukkan nominal Rp'
                                    }
                                    className="h-[36px] flex-1 rounded-lg border border-[#D9C8B6] bg-white px-2.5 text-[13px] font-bold tabular-nums outline-none focus:border-[#8B5A2B]"
                                />
                                <span className="shrink-0 text-[12px] font-extrabold tabular-nums text-[#15803D]">
                                    -{formatRupiah(discountAmount)}
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {discountAmount > 0 && (
                    <div className="mb-2 space-y-0.5 text-[12.5px] tabular-nums">
                        <div className="flex justify-between text-[#7C6350]">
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

                <div className="mb-3 flex items-center justify-between">
                    <span className="text-[14px] font-bold text-[#5C4332]">Total Tagihan</span>
                    <span className="text-[22px] font-extrabold tabular-nums text-[#26170F]">
                        {formatRupiah(totalAmount)}
                    </span>
                </div>

                <button
                    type="button"
                    disabled={cart.length === 0}
                    onClick={openPaymentModal}
                    className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[15px] font-extrabold text-white shadow-[0_6px_18px_rgba(139,90,43,0.25)] transition hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <span>Bayar Sekarang</span>
                    {cart.length > 0 && <span className="tabular-nums">· {formatRupiah(totalAmount)}</span>}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
            </div>
        </div>
    );

    return (
        <AppLayout
            title="Layar Kasir"
            subtitle={outlet?.name ? `${outlet.name} · Pilih menu untuk mencatat pesanan` : 'Catat pesanan pelanggan'}
            fullBleed
        >
            <Head title="Layar Kasir" />

            <div className="flex min-h-[calc(100dvh-64px)] flex-col lg:flex-row">
                {/* Area Katalog Menu */}
                <div className="flex-1 p-4 pb-28 sm:p-5 lg:pb-6">
                    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="relative w-full sm:max-w-[380px]">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8D735F]"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari menu kopi atau makanan..."
                                className="h-[46px] w-full rounded-xl border border-[#DFD0BE] bg-white pr-3.5 pl-10 text-[14px] text-[#26170F] placeholder-[#9C8573] shadow-2xs outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                            />
                        </div>
                        <div className="text-[12.5px] font-semibold text-[#7C6350] tabular-nums">
                            Menampilkan {filteredMenus.length} menu aktif
                        </div>
                    </div>

                    <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
                        <button
                            type="button"
                            onClick={() => setSelectedCategory('all')}
                            className={`min-h-[42px] shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition ${
                                selectedCategory === 'all'
                                    ? 'bg-[#8B5A2B] text-white shadow-xs'
                                    : 'border border-[#E5D6C5] bg-white text-[#543D2C] hover:bg-[#FAF4EC]'
                            }`}
                        >
                            Semua ({menus.length})
                        </button>
                        {categories.map((cat) => (
                            <button
                                key={cat.id}
                                type="button"
                                onClick={() => setSelectedCategory(cat.id)}
                                className={`min-h-[42px] shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition ${
                                    selectedCategory === cat.id
                                        ? 'bg-[#8B5A2B] text-white shadow-xs'
                                        : 'border border-[#E5D6C5] bg-white text-[#543D2C] hover:bg-[#FAF4EC]'
                                }`}
                            >
                                {cat.name}
                            </button>
                        ))}
                    </div>

                    {filteredMenus.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[#DFD0BE] bg-white p-10 text-center">
                            <Coffee className="mx-auto h-10 w-10 text-[#B58253]" aria-hidden="true" />
                            <p className="mt-3 text-[15px] font-bold text-[#26170F]">Menu tidak ditemukan</p>
                            <p className="mt-1 text-[13px] text-[#7C6350]">
                                Coba pilih kategori lain atau periksa daftar menu aktif Anda.
                            </p>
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

                                return (
                                    <button
                                        key={menu.id}
                                        type="button"
                                        disabled={isOutOfStock}
                                        onClick={() => addToCart(menu)}
                                        className={`group relative flex min-h-[140px] flex-col justify-between rounded-2xl border p-3.5 text-left transition sm:p-4 ${
                                            isOutOfStock
                                                ? 'cursor-not-allowed border-[#EAE0D5] bg-[#F7F3EE] opacity-60'
                                                : qtyInCart > 0
                                                  ? 'border-2 border-[#8B5A2B] bg-[#FFFDFB] shadow-sm active:scale-[0.98]'
                                                  : 'border-[#EAE0D5] bg-white shadow-2xs hover:border-[#C89666] active:scale-[0.98]'
                                        }`}
                                    >
                                        {qtyInCart > 0 && (
                                            <span className="absolute top-2.5 right-2.5 rounded-full bg-[#8B5A2B] px-2.5 py-0.5 text-[11.5px] font-extrabold tabular-nums text-white">
                                                {qtyInCart}x
                                            </span>
                                        )}

                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5EBE0] text-[#8B5A2B]">
                                                <Coffee className="h-5 w-5" aria-hidden="true" />
                                            </div>
                                            {menu.track_stock && qtyInCart === 0 && (
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold tabular-nums ${
                                                        isOutOfStock
                                                            ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                                            : isLowStock
                                                              ? 'bg-[#FEF3C7] text-[#B45309]'
                                                              : 'bg-[#F4E8DC] text-[#6F451E]'
                                                    }`}
                                                >
                                                    {isOutOfStock ? 'Habis' : `Stok ${menu.stock_qty}`}
                                                </span>
                                            )}
                                        </div>

                                        <div className="mt-3">
                                            <div className="line-clamp-2 text-[14px] leading-snug font-extrabold text-[#26170F] sm:text-[14.5px]">
                                                {menu.name}
                                            </div>
                                            <div className="mt-2 flex items-center justify-between gap-2">
                                                <span className="text-[15px] font-extrabold tabular-nums text-[#8B5A2B]">
                                                    {formatRupiah(menu.price)}
                                                </span>
                                                {!isOutOfStock && (
                                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F4E8DC] text-[#6F451E] transition group-hover:bg-[#8B5A2B] group-hover:text-white">
                                                        <Plus className="h-4 w-4" aria-hidden="true" />
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Panel Keranjang Kanan (Desktop & Tablet Landscape) */}
                <aside className="hidden w-[376px] shrink-0 border-l border-[#EAE0D5] bg-white lg:sticky lg:top-[64px] lg:block lg:h-[calc(100dvh-64px)] xl:w-[404px]">
                    {renderCartBody()}
                </aside>
            </div>

            {/* Bottom Summary Bar untuk HP & Tablet Portrait */}
            <div className="safe-bottom-bar fixed inset-x-0 bottom-0 z-30 border-t border-[#E5D6C5] bg-white px-4 pt-3 shadow-[0_-8px_24px_rgba(38,23,15,0.1)] lg:hidden">
                <div className="mx-auto flex max-w-[680px] items-center justify-between gap-3">
                    <div className="min-w-0">
                        <div className="text-[12px] font-bold text-[#7C6350] tabular-nums">
                            {totalItems} item · {orderType === 'dine_in' ? 'Dine In' : 'Take Away'}
                        </div>
                        <div className="text-[18px] font-extrabold tabular-nums text-[#26170F]">
                            {formatRupiah(totalAmount)}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setMobileCartOpen(true)}
                        className="flex h-[48px] shrink-0 items-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] px-5 text-[14px] font-extrabold text-white shadow-sm"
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
                        className="fixed inset-0 bg-[#26170F]/50 backdrop-blur-[1px]"
                        onClick={() => setMobileCartOpen(false)}
                        aria-hidden="true"
                    />
                    <div className="relative z-10 flex max-h-[88dvh] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl">
                        {renderCartBody()}
                    </div>
                </div>
            )}

            {/* Modal Pembayaran (Tunai / QRIS Statis / Transfer) */}
            {paymentOpen && (
                <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#26170F]/55 p-0 backdrop-blur-[1px] sm:items-center sm:p-4">
                    <div className="max-h-[92dvh] w-full max-w-[540px] overflow-y-auto rounded-t-3xl border border-[#EAE0D5] bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6">
                        <div className="mb-4 flex items-start justify-between gap-3">
                            <div>
                                <h2 className="text-[19px] font-extrabold text-[#26170F]">Pembayaran Pesanan</h2>
                                <p className="text-[12.5px] font-semibold text-[#7C6350]">
                                    {orderType === 'dine_in' ? 'Dine In' : 'Take Away'} · {totalItems} item
                                    {discountAmount > 0 && ` · Diskon -${formatRupiah(discountAmount)}`}
                                </p>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="text-right">
                                    <div className="text-[11px] font-bold tracking-wide text-[#856D5B] uppercase">
                                        Total Bayar
                                    </div>
                                    <div className="text-[22px] font-extrabold tabular-nums text-[#8B5A2B]">
                                        {formatRupiah(totalAmount)}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setPaymentOpen(false)}
                                    aria-label="Tutup pembayaran"
                                    className="compact-control flex h-9 w-9 items-center justify-center rounded-lg text-[#7C6350] hover:bg-[#F5EBE0]"
                                >
                                    <X className="h-5 w-5" aria-hidden="true" />
                                </button>
                            </div>
                        </div>

                        <div className="mb-5 grid grid-cols-3 gap-2">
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
                                        className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl border text-[13.5px] font-bold transition ${
                                            active
                                                ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white shadow-xs'
                                                : 'border-[#DFD0BE] bg-[#FAF6F1] text-[#4A3222] hover:bg-[#F3EAE0]'
                                        }`}
                                    >
                                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        <span>{tab.label}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {checkoutError && (
                            <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] font-semibold text-[#B91C1C]">
                                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>{checkoutError}</span>
                            </div>
                        )}

                        {paymentMethod === 'cash' && (
                            <div className="space-y-4">
                                <div>
                                    <label
                                        htmlFor="cash_received"
                                        className="mb-1.5 block text-[13px] font-bold text-[#3D271A]"
                                    >
                                        Uang Tunai Diterima (Rp)
                                    </label>
                                    <input
                                        id="cash_received"
                                        type="text"
                                        inputMode="numeric"
                                        value={cashReceivedRaw}
                                        onChange={(e) =>
                                            setCashReceivedRaw(e.target.value.replace(/\D/g, '').slice(0, 10))
                                        }
                                        placeholder="Masukkan nominal uang diterima"
                                        className="h-[52px] w-full rounded-xl border-2 border-[#8B5A2B] bg-white px-4 text-[20px] font-extrabold tabular-nums text-[#26170F] outline-none"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {quickCashOptions.map((nom, idx) => (
                                        <button
                                            key={nom}
                                            type="button"
                                            onClick={() => setCashReceivedRaw(String(nom))}
                                            className={`min-h-[44px] rounded-xl border px-2 py-2 text-center text-[12.5px] font-bold tabular-nums transition ${
                                                cashReceivedNumber === nom
                                                    ? 'border-2 border-[#8B5A2B] bg-[#FFFDFB] text-[#6F451E]'
                                                    : 'border-[#DFD0BE] bg-[#F6EFE7] text-[#4A3222] hover:bg-[#EFE4D6]'
                                            }`}
                                        >
                                            {idx === 0 ? 'Uang Pas' : formatRupiah(nom)}
                                        </button>
                                    ))}
                                </div>

                                <div
                                    className={`flex items-center justify-between rounded-xl border p-4 ${
                                        cashReceivedNumber >= totalAmount
                                            ? 'border-[#86EFAC] bg-[#ECFDF5] text-[#15803D]'
                                            : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                                    }`}
                                >
                                    <div>
                                        <div className="text-[12px] font-extrabold uppercase">
                                            {cashReceivedNumber >= totalAmount ? 'Kembalian Otomatis' : 'Uang Kurang'}
                                        </div>
                                        <div className="text-[12px] tabular-nums opacity-90">
                                            Diterima {formatRupiah(cashReceivedNumber)}
                                        </div>
                                    </div>
                                    <div className="text-[24px] font-extrabold tabular-nums">
                                        {cashReceivedNumber >= totalAmount
                                            ? formatRupiah(changeAmount)
                                            : formatRupiah(totalAmount - cashReceivedNumber)}
                                    </div>
                                </div>
                            </div>
                        )}

                        {paymentMethod === 'qris' && (
                            <div className="space-y-4">
                                <div className="rounded-2xl border border-[#EAE0D5] bg-[#FAF6F1] p-4 text-center">
                                    {outlet?.qris_image_url ? (
                                        <>
                                            <div className="mb-2 text-[13px] font-extrabold text-[#26170F]">
                                                {outlet.name} · QRIS Statis
                                            </div>
                                            <img
                                                src={outlet.qris_image_url}
                                                alt="QRIS Statis Outlet"
                                                className="mx-auto max-h-[240px] w-auto rounded-xl border border-[#EAE0D5] bg-white p-2 object-contain"
                                            />
                                            <p className="mt-2.5 text-[12.5px] text-[#6E5644]">
                                                Minta pelanggan memindai kode dan membayar tepat{' '}
                                                <strong className="font-extrabold tabular-nums text-[#26170F]">
                                                    {formatRupiah(totalAmount)}
                                                </strong>
                                                .
                                            </p>
                                        </>
                                    ) : (
                                        <div className="py-6">
                                            <QrCode className="mx-auto h-11 w-11 text-[#B58253]" aria-hidden="true" />
                                            <p className="mt-2.5 text-[14px] font-bold text-[#3D271A]">
                                                Gambar QRIS belum diunggah
                                            </p>
                                            <p className="mt-1 text-[12.5px] text-[#7C6350]">
                                                Anda tetap bisa mencatat pembayaran QRIS ini secara manual, atau unggah gambar
                                                QRIS di Pengaturan Outlet.
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-start gap-2.5 rounded-xl border border-[#F3D19C] bg-[#FFF8EB] p-3 text-[12.5px] text-[#854D0E]">
                                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                                    <span>
                                        Periksa notifikasi atau mutasi pada aplikasi pembayaran Anda sebelum menekan tombol
                                        konfirmasi.
                                    </span>
                                </div>
                            </div>
                        )}

                        {paymentMethod === 'transfer' && (
                            <div className="space-y-3">
                                {paymentAccounts.length === 0 ? (
                                    <div className="rounded-xl border border-dashed border-[#DFD0BE] bg-[#FAF6F1] p-6 text-center">
                                        <Landmark className="mx-auto h-10 w-10 text-[#B58253]" aria-hidden="true" />
                                        <p className="mt-2.5 text-[14px] font-bold text-[#3D271A]">
                                            Belum ada rekening transfer aktif
                                        </p>
                                        <p className="mt-1 text-[12.5px] text-[#7C6350]">
                                            Pemilik outlet perlu menambahkan minimal satu rekening bank atau e-wallet di
                                            Pengaturan Outlet.
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        <p className="text-[13px] font-bold text-[#3D271A]">
                                            Pilih rekening atau e-wallet tujuan transfer pelanggan:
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
                                                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                                                            active
                                                                ? 'border-2 border-[#8B5A2B] bg-[#FFFDFB]'
                                                                : 'border-[#EAE0D5] bg-[#FAF6F1] hover:bg-[#F3EAE0]'
                                                        }`}
                                                    >
                                                        <div className="flex min-w-0 items-center gap-3">
                                                            <BankLogoBadge providerName={acc.provider_name} size="sm" />
                                                            <div className="min-w-0">
                                                                <div className="text-[12px] font-extrabold tracking-wide text-[#8B5A2B] uppercase">
                                                                    {acc.provider_name}
                                                                </div>
                                                                <div className="text-[16px] font-extrabold tabular-nums text-[#26170F]">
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
                                                            className="compact-control inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-[#DECBB6] bg-white px-2.5 text-[12px] font-bold text-[#4A3222] hover:bg-[#F3EAE0]"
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
                                        <div className="flex items-start gap-2.5 rounded-xl border border-[#F3D19C] bg-[#FFF8EB] p-3 text-[12.5px] text-[#854D0E]">
                                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                                            <span>
                                                Pastikan dana transfer sebesar{' '}
                                                <strong className="tabular-nums">{formatRupiah(totalAmount)}</strong> sudah masuk
                                                sebelum menekan konfirmasi.
                                            </span>
                                        </div>
                                    </>
                                )}
                            </div>
                        )}

                        <div className="mt-6 flex gap-2.5">
                            <button
                                type="button"
                                onClick={() => setPaymentOpen(false)}
                                className="h-[50px] rounded-xl border border-[#DECBB6] bg-[#F6EFE7] px-5 text-[14px] font-bold text-[#4A3222]"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                disabled={!canSubmitPayment}
                                onClick={handleCompletePayment}
                                className="flex h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14.5px] font-extrabold text-white shadow-sm hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Check className="h-5 w-5" aria-hidden="true" />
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
