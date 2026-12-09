import { useEffect, useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    AlertTriangle,
    Banknote,
    Building2,
    Check,
    CheckCircle2,
    ChevronRight,
    Clock,
    Coffee,
    Copy,
    CupSoda,
    Leaf,
    MapPin,
    MessageCircle,
    Minus,
    Plus,
    QrCode,
    Search,
    ShoppingBag,
    Store,
    Tag,
    Trash2,
    Truck,
    UploadCloud,
    UtensilsCrossed,
    X,
} from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import LocationMapPicker from '../../Components/LocationMapPicker';
import { formatRupiah } from '../../utils/format';

function calculateRoadDistanceKm(lat1, lng1, lat2, lng2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 1.22 * 10) / 10;
}

function getCategoryVisual(categoryName = '') {
    const lower = String(categoryName).toLowerCase();

    if (lower.includes('es ') || lower.includes('dingin') || lower.includes('ice') || lower.includes('cold')) {
        return {
            Icon: CupSoda,
            boxClass: 'border-[#E6D5C1] bg-[#FAF1E6] text-[#8B5A2B]',
            badgeClass: 'bg-[#FAF1E6] text-[#8B5A2B]',
        };
    }

    if (lower.includes('non') || lower.includes('teh') || lower.includes('tea') || lower.includes('matcha') || lower.includes('coklat')) {
        return {
            Icon: Leaf,
            boxClass: 'border-[#D9E7DA] bg-[#F2F8F3] text-[#2F6F44]',
            badgeClass: 'bg-[#F2F8F3] text-[#2F6F44]',
        };
    }

    if (
        lower.includes('makan') ||
        lower.includes('jajan') ||
        lower.includes('camil') ||
        lower.includes('snack') ||
        lower.includes('roti') ||
        lower.includes('pastry') ||
        lower.includes('food')
    ) {
        return {
            Icon: UtensilsCrossed,
            boxClass: 'border-[#EED9BD] bg-[#FEF6EB] text-[#A16207]',
            badgeClass: 'bg-[#FEF6EB] text-[#9A5B13]',
        };
    }

    return {
        Icon: Coffee,
        boxClass: 'border-[#E6D5C1] bg-[#FBF4EB] text-[#7A4B22]',
        badgeClass: 'bg-[#FBF4EB] text-[#7A4B22]',
    };
}

export default function StorefrontShow({
    outlet,
    categories = [],
    menus = [],
    zones = [],
    paymentAccounts = [],
}) {
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [cart, setCart] = useState([]);
    const [mobileCheckoutOpen, setMobileCheckoutOpen] = useState(false);

    // Form pelanggan
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [deliveryAddress, setDeliveryAddress] = useState('');
    const [deliveryNotes, setDeliveryNotes] = useState('');
    const [deliveryZoneId, setDeliveryZoneId] = useState(zones[0]?.id || '');
    const [customerLat, setCustomerLat] = useState(null);
    const [customerLng, setCustomerLng] = useState(null);

    const defaultPayment = outlet.allow_cod
        ? 'cod'
        : outlet.allow_qris
          ? 'qris'
          : outlet.allow_transfer
            ? 'transfer'
            : 'cod';
    const [paymentMethod, setPaymentMethod] = useState(defaultPayment);
    const [paymentAccountId, setPaymentAccountId] = useState(paymentAccounts[0]?.id || '');
    const [paymentProof, setPaymentProof] = useState(null);
    const [proofPreviewUrl, setProofPreviewUrl] = useState(null);
    const [copiedAccountId, setCopiedAccountId] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    // Kunci scroll halaman utama saat sheet checkout mobile terbuka (ramah Android Chrome)
    useEffect(() => {
        if (!mobileCheckoutOpen) return undefined;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleEsc = (e) => {
            if (e.key === 'Escape') setMobileCheckoutOpen(false);
        };
        window.addEventListener('keydown', handleEsc);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleEsc);
        };
    }, [mobileCheckoutOpen]);

    // Pratinjau foto bukti pembayaran
    useEffect(() => {
        if (!paymentProof) {
            setProofPreviewUrl(null);
            return undefined;
        }
        const objectUrl = URL.createObjectURL(paymentProof);
        setProofPreviewUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [paymentProof]);

    const categoryCounts = useMemo(() => {
        const map = {};
        menus.forEach((m) => {
            map[m.category_id] = (map[m.category_id] || 0) + 1;
        });
        return map;
    }, [menus]);

    const filteredMenus = useMemo(() => {
        const kw = searchQuery.trim().toLowerCase();
        return menus.filter((menu) => {
            const matchCat = selectedCategory === 'all' || menu.category_id === selectedCategory;
            const matchSearch =
                kw === '' ||
                menu.name.toLowerCase().includes(kw) ||
                String(menu.category_name || '')
                    .toLowerCase()
                    .includes(kw);
            return matchCat && matchSearch;
        });
    }, [menus, selectedCategory, searchQuery]);

    const getQty = (menuId) => cart.find((item) => item.menu_id === menuId)?.qty || 0;

    const adjustQty = (menu, delta) => {
        setCart((prev) => {
            const existing = prev.find((item) => item.menu_id === menu.id);
            const currentQty = existing ? existing.qty : 0;
            const maxAllowed = menu.track_stock ? menu.stock_qty ?? 0 : 99;
            const nextQty = Math.min(maxAllowed, Math.max(0, currentQty + delta));

            if (nextQty === 0) {
                return prev.filter((item) => item.menu_id !== menu.id);
            }
            if (existing) {
                return prev.map((item) => (item.menu_id === menu.id ? { ...item, qty: nextQty } : item));
            }
            return [
                ...prev,
                {
                    menu_id: menu.id,
                    name: menu.name,
                    price: menu.price,
                    qty: nextQty,
                    notes: '',
                    track_stock: Boolean(menu.track_stock),
                    stock_qty: menu.stock_qty ?? null,
                },
            ];
        });
    };

    const adjustCartItemQty = (menuId, delta) => {
        const foundMenu = menus.find((m) => m.id === menuId);
        if (foundMenu) {
            adjustQty(foundMenu, delta);
            return;
        }
        setCart((prev) =>
            prev
                .map((item) => (item.menu_id === menuId ? { ...item, qty: Math.max(0, item.qty + delta) } : item))
                .filter((item) => item.qty > 0),
        );
    };

    const removeCartItem = (menuId) => {
        setCart((prev) => prev.filter((item) => item.menu_id !== menuId));
    };

    const clearCart = () => {
        setCart([]);
    };

    const totalItemsCount = useMemo(() => cart.reduce((acc, item) => acc + item.qty, 0), [cart]);
    const subtotalAmount = useMemo(() => cart.reduce((acc, item) => acc + item.price * item.qty, 0), [cart]);

    const selectedZone = useMemo(
        () => zones.find((z) => z.id === deliveryZoneId) || null,
        [zones, deliveryZoneId],
    );

    const calculatedDistanceKm = useMemo(() => {
        if (
            outlet.delivery_fee_mode !== 'distance' ||
            outlet.latitude == null ||
            outlet.longitude == null ||
            customerLat == null ||
            customerLng == null
        ) {
            return null;
        }
        return calculateRoadDistanceKm(
            Number(outlet.latitude),
            Number(outlet.longitude),
            Number(customerLat),
            Number(customerLng),
        );
    }, [outlet.delivery_fee_mode, outlet.latitude, outlet.longitude, customerLat, customerLng]);

    const isOutOfRadius = useMemo(() => {
        if (outlet.delivery_fee_mode !== 'distance' || calculatedDistanceKm === null) {
            return false;
        }
        return calculatedDistanceKm > (Number(outlet.delivery_max_radius_km) || 5);
    }, [outlet.delivery_fee_mode, outlet.delivery_max_radius_km, calculatedDistanceKm]);

    const freeMinOrder =
        outlet.delivery_fee_mode !== 'manual' && outlet.free_delivery_min_order
            ? Number(outlet.free_delivery_min_order)
            : 0;

    const isFreeDelivery = freeMinOrder > 0 && subtotalAmount >= freeMinOrder;
    const remainingForFreeDelivery = freeMinOrder > 0 ? Math.max(0, freeMinOrder - subtotalAmount) : 0;
    const freeDeliveryProgress =
        freeMinOrder > 0 ? Math.min(100, Math.round((subtotalAmount / freeMinOrder) * 100)) : 0;

    const deliveryFee = useMemo(() => {
        if (cart.length === 0) return 0;
        if (outlet.delivery_fee_mode === 'manual') return 0;
        if (isFreeDelivery) return 0;
        if (outlet.delivery_fee_mode === 'distance') {
            if (calculatedDistanceKm === null) return 0;
            const raw =
                (outlet.delivery_base_fee || 0) +
                Math.round(calculatedDistanceKm * (outlet.delivery_per_km_fee || 0));
            return Math.round(raw / 500) * 500;
        }
        if (outlet.delivery_fee_mode === 'zone') {
            return selectedZone ? selectedZone.fee : 0;
        }
        return outlet.delivery_flat_fee || 0;
    }, [cart.length, outlet, isFreeDelivery, calculatedDistanceKm, selectedZone]);

    const orderFee = useMemo(() => {
        if (cart.length === 0) return 0;
        if (outlet.online_order_fee_type === 'nominal') {
            return outlet.online_order_fee_value || 0;
        }
        if (outlet.online_order_fee_type === 'percent') {
            return Math.round(subtotalAmount * ((outlet.online_order_fee_value || 0) / 100));
        }
        return 0;
    }, [cart.length, outlet, subtotalAmount]);

    const grandTotal = subtotalAmount + deliveryFee + orderFee;

    const deliverySummaryLabel = useMemo(() => {
        if (outlet.delivery_fee_mode === 'distance') {
            return `Antar maks. ${String(outlet.delivery_max_radius_km || 5).replace('.', ',')} km`;
        }
        if (outlet.delivery_fee_mode === 'zone') {
            return zones.length > 0 ? `${zones.length} area pengantaran` : 'Antar per area';
        }
        if (outlet.delivery_fee_mode === 'manual') {
            return 'Ongkir konfirmasi WA';
        }
        return `Ongkir tetap ${formatRupiah(outlet.delivery_flat_fee || 0)}`;
    }, [outlet, zones.length]);

    const activePaymentLabels = useMemo(() => {
        const list = [];
        if (outlet.allow_cod) list.push('COD');
        if (outlet.allow_qris) list.push('QRIS');
        if (outlet.allow_transfer) list.push('Transfer');
        return list;
    }, [outlet]);

    const handleCopyAccount = async (acc) => {
        try {
            await navigator.clipboard.writeText(acc.account_number);
            setCopiedAccountId(acc.id);
            setTimeout(() => setCopiedAccountId(null), 1800);
        } catch {
            // Abaikan bila clipboard dibatasi browser
        }
    };

    const handleSubmitOrder = (e) => {
        e.preventDefault();
        if (cart.length === 0 || submitting || isOutOfRadius) return;

        setSubmitting(true);
        setErrors({});

        const formData = new FormData();
        formData.append('customer_name', customerName);
        formData.append('customer_phone', customerPhone);
        formData.append('delivery_address', deliveryAddress);
        formData.append('delivery_notes', deliveryNotes);
        if (outlet.delivery_fee_mode === 'zone' && deliveryZoneId) {
            formData.append('delivery_zone_id', deliveryZoneId);
        }
        if (customerLat != null && customerLng != null) {
            formData.append('customer_latitude', String(customerLat));
            formData.append('customer_longitude', String(customerLng));
        }
        formData.append('payment_method', paymentMethod);
        if (paymentMethod === 'transfer' && paymentAccountId) {
            formData.append('payment_account_id', paymentAccountId);
        }
        if (paymentProof && paymentMethod !== 'cod') {
            formData.append('payment_proof', paymentProof);
        }
        formData.append(
            'items',
            JSON.stringify(
                cart.map((item) => ({
                    menu_id: item.menu_id,
                    qty: item.qty,
                    notes: item.notes,
                })),
            ),
        );

        router.post(`/${outlet.slug}/pesan`, formData, {
            forceFormData: true,
            onError: (errs) => {
                setErrors(errs);
            },
            onFinish: () => setSubmitting(false),
        });
    };

    if (!outlet.online_store_enabled) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F1EA] px-4 py-12 text-[#1A110B]">
                <Head title={outlet.name} />
                <div className="w-full max-w-[420px] rounded-3xl border border-[#E5D9CA] bg-white p-7 text-center shadow-sm">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#EEDCC7] bg-[#FAF1E6] text-[#8B5A2B]">
                        <Store className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <h1 className="mt-4 text-[19px] font-extrabold text-[#1A110B]">{outlet.name}</h1>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-[#6E5644]">
                        Mohon maaf, pemesanan online kedai ini sedang tutup sementara. Silakan kunjungi kedai secara
                        langsung atau coba kembali beberapa saat lagi.
                    </p>
                    {outlet.whatsapp_url && (
                        <a
                            href={outlet.whatsapp_url}
                            target="_blank"
                            rel="noreferrer"
                            className="tap-clean touch-target mt-5 inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-5 text-[13.5px] font-bold text-white transition hover:bg-[#166534]"
                        >
                            <MessageCircle className="h-4 w-4" aria-hidden="true" />
                            <span>Hubungi Kedai via WhatsApp</span>
                        </a>
                    )}
                </div>
            </div>
        );
    }

    const canSubmitOrder =
        cart.length > 0 &&
        !submitting &&
        !isOutOfRadius &&
        !(outlet.delivery_fee_mode === 'distance' && calculatedDistanceKm === null);

    const renderFreeDeliveryBanner = () => {
        if (freeMinOrder <= 0) return null;
        return (
            <div
                className={`rounded-xl border p-3 ${
                    isFreeDelivery
                        ? 'border-[#BBF7D0] bg-[#F0FDF4]'
                        : 'border-[#EEDCC7] bg-[#FAF6F0]'
                }`}
            >
                <div className="flex items-center justify-between gap-2 text-[12px] font-bold">
                    <span className={isFreeDelivery ? 'text-[#15803D]' : 'text-[#5C4433]'}>
                        {isFreeDelivery
                            ? 'Selamat! Pesanan Anda Gratis Ongkir'
                            : `Tambah ${formatRupiah(remainingForFreeDelivery)} lagi untuk Gratis Ongkir`}
                    </span>
                    <span className="shrink-0 text-[11px] font-extrabold text-[#8B5A2B] tabular-nums">
                        {freeDeliveryProgress}%
                    </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E8DAC9]">
                    <div
                        className={`h-full rounded-full transition-all duration-300 ${
                            isFreeDelivery ? 'bg-[#16A34A]' : 'bg-[#8B5A2B]'
                        }`}
                        style={{ width: `${freeDeliveryProgress}%` }}
                    />
                </div>
            </div>
        );
    };

    const renderCheckoutFormBody = (formId) => (
        <form id={formId} onSubmit={handleSubmitOrder} className="space-y-4">
            {Object.keys(errors).length > 0 && (
                <div className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[12px] font-semibold text-[#B91C1C]">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{Object.values(errors)[0]}</span>
                </div>
            )}

            {renderFreeDeliveryBanner()}

            {/* LANGKAH 1: DAFTAR PESANAN INTERAKTIF */}
            <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#8B5A2B] text-[11px] font-extrabold text-white">
                            1
                        </span>
                        <span className="text-[12.5px] font-extrabold text-[#1A110B]">
                            Pesanan Anda ({totalItemsCount} item)
                        </span>
                    </div>
                    {cart.length > 0 && (
                        <button
                            type="button"
                            onClick={clearCart}
                            className="compact-control tap-clean text-[11.5px] font-bold text-[#9A8170] hover:text-[#B91C1C]"
                        >
                            Kosongkan
                        </button>
                    )}
                </div>

                {cart.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#DFD1C2] bg-[#FCF9F5] px-4 py-7 text-center">
                        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="mt-2.5 text-[13px] font-extrabold text-[#3C2B20]">
                            Keranjang masih kosong
                        </div>
                        <p className="mt-1 text-[12px] text-[#7A6250]">
                            Pilih kopi atau camilan favorit Anda dari daftar menu untuk mulai memesan.
                        </p>
                    </div>
                ) : (
                    <div className="max-h-[210px] space-y-2 overflow-y-auto pr-0.5">
                        {cart.map((item) => (
                            <div
                                key={item.menu_id}
                                className="flex items-center justify-between gap-2.5 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-2.5"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="truncate text-[13px] font-extrabold text-[#1A110B]">
                                        {item.name}
                                    </div>
                                    <div className="mt-0.5 text-[12px] font-bold text-[#8B5A2B] tabular-nums">
                                        {formatRupiah(item.price * item.qty)}
                                        <span className="ml-1 text-[11px] font-medium text-[#8E7663]">
                                            ({formatRupiah(item.price)}/pcs)
                                        </span>
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-1">
                                    <div className="inline-flex items-center gap-1 rounded-lg border border-[#E2D3C1] bg-white p-0.5">
                                        <button
                                            type="button"
                                            onClick={() => adjustCartItemQty(item.menu_id, -1)}
                                            aria-label={`Kurangi ${item.name}`}
                                            className="compact-control tap-clean flex h-[30px] w-[30px] items-center justify-center rounded-md text-[#5C4433] hover:bg-[#FAF1E6]"
                                        >
                                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                        </button>
                                        <span className="min-w-[20px] text-center text-[12.5px] font-extrabold text-[#1A110B] tabular-nums">
                                            {item.qty}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => adjustCartItemQty(item.menu_id, 1)}
                                            aria-label={`Tambah ${item.name}`}
                                            className="compact-control tap-clean flex h-[30px] w-[30px] items-center justify-center rounded-md bg-[#8B5A2B] text-white"
                                        >
                                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                        </button>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => removeCartItem(item.menu_id)}
                                        aria-label={`Hapus ${item.name}`}
                                        className="compact-control tap-clean flex h-[30px] w-[30px] items-center justify-center rounded-lg text-[#9A8170] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {cart.length > 0 && (
                <>
                    {/* LANGKAH 2: DATA & TUJUAN PENGANTARAN */}
                    <div className="space-y-3 border-t border-[#EFE6DC] pt-4">
                        <div className="flex items-center gap-2">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#8B5A2B] text-[11px] font-extrabold text-white">
                                2
                            </span>
                            <span className="text-[12.5px] font-extrabold text-[#1A110B]">
                                Tujuan Pengantaran
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div>
                                <label className="block text-[12px] font-bold text-[#3C2B20]">Nama Penerima</label>
                                <input
                                    type="text"
                                    required
                                    autoComplete="name"
                                    value={customerName}
                                    onChange={(e) => setCustomerName(e.target.value)}
                                    placeholder="Nama lengkap Anda"
                                    className="mt-1 h-[44px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[14px] font-semibold text-[#1A110B] placeholder:text-[13px] placeholder:font-normal placeholder:text-[#A38E7C] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-[12px] font-bold text-[#3C2B20]">Nomor WhatsApp</label>
                                <input
                                    type="tel"
                                    inputMode="tel"
                                    required
                                    autoComplete="tel"
                                    value={customerPhone}
                                    onChange={(e) => setCustomerPhone(e.target.value)}
                                    placeholder="0812xxxxxxxx"
                                    className="mt-1 h-[44px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[14px] font-semibold text-[#1A110B] tabular-nums placeholder:text-[13px] placeholder:font-normal placeholder:text-[#A38E7C] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                />
                            </div>
                        </div>

                        {/* PETA SATELIT PILIH TITIK LOKASI PELANGGAN (MODE JARAK / RADIUS) */}
                        {outlet.delivery_fee_mode === 'distance' && (
                            <div className="space-y-2 rounded-xl border border-[#EEDCC7] bg-[#FAF6F0] p-3">
                                <div className="flex items-center justify-between gap-2 text-[12px] font-extrabold text-[#3C2B20]">
                                    <span>Tentukan Titik Antar di Peta</span>
                                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#8B5A2B] tabular-nums">
                                        Maks. {String(outlet.delivery_max_radius_km).replace('.', ',')} km
                                    </span>
                                </div>

                                <LocationMapPicker
                                    latitude={customerLat}
                                    longitude={customerLng}
                                    outletPin={
                                        outlet.latitude != null && outlet.longitude != null
                                            ? { latitude: outlet.latitude, longitude: outlet.longitude }
                                            : null
                                    }
                                    radiusKm={outlet.delivery_max_radius_km}
                                    searchEndpoint={`/${outlet.slug}/cari-lokasi`}
                                    reverseEndpoint={`/${outlet.slug}/alamat-koordinat`}
                                    showProvinceFilter={false}
                                    heightClass="h-[210px]"
                                    pinLabel="Tujuan Antar"
                                    gpsButtonLabel="Lokasi Saya"
                                    searchPlaceholder="Cari jalan, desa, atau patokan Anda..."
                                    onChange={({ latitude, longitude, addressLabel }) => {
                                        setCustomerLat(latitude);
                                        setCustomerLng(longitude);
                                        if (addressLabel && deliveryAddress.trim() === '') {
                                            setDeliveryAddress(addressLabel);
                                        }
                                    }}
                                />

                                {calculatedDistanceKm !== null && (
                                    <div
                                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[12px] font-bold ${
                                            isOutOfRadius
                                                ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                                                : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                                        }`}
                                    >
                                        <span className="inline-flex items-center gap-1.5">
                                            {isOutOfRadius ? (
                                                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            ) : (
                                                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            )}
                                            <span>
                                                {isOutOfRadius
                                                    ? `Di luar radius maks. ${String(outlet.delivery_max_radius_km).replace('.', ',')} km`
                                                    : 'Dalam jangkauan antar'}
                                            </span>
                                        </span>
                                        <span className="tabular-nums">
                                            {String(calculatedDistanceKm).replace('.', ',')} km
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}

                        {outlet.delivery_fee_mode === 'zone' && zones.length > 0 && (
                            <div>
                                <label className="block text-[12px] font-bold text-[#3C2B20]">
                                    Area / Kelurahan Pengantaran
                                </label>
                                <select
                                    value={deliveryZoneId}
                                    onChange={(e) => setDeliveryZoneId(e.target.value)}
                                    className="mt-1 h-[44px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[14px] font-bold text-[#1A110B] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                >
                                    {zones.map((z) => (
                                        <option key={z.id} value={z.id}>
                                            {z.name} — {formatRupiah(z.fee)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div>
                            <label className="block text-[12px] font-bold text-[#3C2B20]">Alamat &amp; Patokan</label>
                            <textarea
                                required
                                rows={2}
                                value={deliveryAddress}
                                onChange={(e) => setDeliveryAddress(e.target.value)}
                                placeholder="Nama jalan, nomor rumah/kantor, warna pagar atau patokan..."
                                className="mt-1 w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 py-2.5 text-[14px] font-medium text-[#1A110B] placeholder:text-[13px] placeholder:text-[#A38E7C] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="block text-[12px] font-bold text-[#3C2B20]">
                                Catatan Pesanan <span className="font-normal text-[#8E7663]">(Opsional)</span>
                            </label>
                            <input
                                type="text"
                                value={deliveryNotes}
                                onChange={(e) => setDeliveryNotes(e.target.value)}
                                placeholder="Contoh: Es sedikit, gula normal, titip di pos"
                                className="mt-1 h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13.5px] font-medium text-[#1A110B] placeholder:text-[12.5px] placeholder:text-[#A38E7C] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                            />
                        </div>
                    </div>

                    {/* LANGKAH 3: METODE PEMBAYARAN & TOTAL */}
                    <div className="space-y-3 border-t border-[#EFE6DC] pt-4">
                        <div className="flex items-center gap-2">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#8B5A2B] text-[11px] font-extrabold text-white">
                                3
                            </span>
                            <span className="text-[12.5px] font-extrabold text-[#1A110B]">
                                Pembayaran &amp; Total
                            </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                            {outlet.allow_cod && (
                                <button
                                    type="button"
                                    onClick={() => setPaymentMethod('cod')}
                                    className={`tap-clean flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-[12px] font-extrabold transition ${
                                        paymentMethod === 'cod'
                                            ? 'border-[#8B5A2B] bg-[#FAF1E6] text-[#8B5A2B] ring-1 ring-[#8B5A2B]'
                                            : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433]'
                                    }`}
                                >
                                    <Banknote className="h-4 w-4" aria-hidden="true" />
                                    <span>COD</span>
                                </button>
                            )}
                            {outlet.allow_qris && (
                                <button
                                    type="button"
                                    onClick={() => setPaymentMethod('qris')}
                                    className={`tap-clean flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-[12px] font-extrabold transition ${
                                        paymentMethod === 'qris'
                                            ? 'border-[#8B5A2B] bg-[#FAF1E6] text-[#8B5A2B] ring-1 ring-[#8B5A2B]'
                                            : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433]'
                                    }`}
                                >
                                    <QrCode className="h-4 w-4" aria-hidden="true" />
                                    <span>QRIS</span>
                                </button>
                            )}
                            {outlet.allow_transfer && (
                                <button
                                    type="button"
                                    onClick={() => setPaymentMethod('transfer')}
                                    className={`tap-clean flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-[12px] font-extrabold transition ${
                                        paymentMethod === 'transfer'
                                            ? 'border-[#8B5A2B] bg-[#FAF1E6] text-[#8B5A2B] ring-1 ring-[#8B5A2B]'
                                            : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433]'
                                    }`}
                                >
                                    <Building2 className="h-4 w-4" aria-hidden="true" />
                                    <span>Transfer</span>
                                </button>
                            )}
                        </div>

                        {paymentMethod === 'qris' && outlet.qris_image_url && (
                            <div className="rounded-xl border border-[#EEDCC7] bg-[#FAF6F0] p-3 text-center">
                                <img
                                    src={outlet.qris_image_url}
                                    alt={`QRIS ${outlet.name}`}
                                    className="mx-auto max-h-[200px] rounded-xl border border-[#E5D9CA] bg-white p-1.5 object-contain"
                                />
                                <p className="mt-2 text-[11.5px] font-semibold text-[#6E5644]">
                                    Pindai QRIS di atas lalu unggah bukti pembayaran di bawah.
                                </p>
                            </div>
                        )}

                        {paymentMethod === 'transfer' && paymentAccounts.length > 0 && (
                            <div className="space-y-2">
                                {paymentAccounts.map((acc) => {
                                    const selected = paymentAccountId === acc.id;
                                    return (
                                        <div
                                            key={acc.id}
                                            onClick={() => setPaymentAccountId(acc.id)}
                                            className={`tap-clean cursor-pointer rounded-xl border p-3 transition ${
                                                selected
                                                    ? 'border-[#8B5A2B] bg-[#FAF1E6]'
                                                    : 'border-[#E5D9CA] bg-[#FCF9F5]'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="min-w-0">
                                                    <div className="text-[12px] font-extrabold text-[#1A110B]">
                                                        {acc.provider_name}
                                                    </div>
                                                    <div className="text-[13.5px] font-extrabold text-[#8B5A2B] tabular-nums">
                                                        {acc.account_number}
                                                    </div>
                                                    <div className="truncate text-[11.5px] text-[#6E5644]">
                                                        a.n. {acc.account_holder}
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleCopyAccount(acc);
                                                    }}
                                                    className="compact-control tap-clean inline-flex h-[34px] shrink-0 items-center gap-1 rounded-lg border border-[#DFD1C2] bg-white px-2.5 text-[11.5px] font-bold text-[#4A3222]"
                                                >
                                                    {copiedAccountId === acc.id ? (
                                                        <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                                                    ) : (
                                                        <Copy className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                                    )}
                                                    <span>{copiedAccountId === acc.id ? 'Tersalin' : 'Salin'}</span>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {paymentMethod !== 'cod' && (
                            <div>
                                <label className="block text-[12px] font-bold text-[#3C2B20]">
                                    Bukti Pembayaran (JPG/PNG, maks. 5 MB)
                                </label>
                                <label className="tap-clean mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#C7A27E] bg-[#FAF6F0] px-3 py-3 text-[12.5px] font-bold text-[#7C4E23] transition hover:bg-[#FAF1E6]">
                                    <UploadCloud className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span className="truncate">
                                        {paymentProof ? paymentProof.name : 'Pilih foto bukti transfer / QRIS'}
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={(e) => setPaymentProof(e.target.files?.[0] || null)}
                                        className="hidden"
                                    />
                                </label>
                                {proofPreviewUrl && (
                                    <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-[#EFE6DC] bg-white p-2">
                                        <img
                                            src={proofPreviewUrl}
                                            alt="Pratinjau bukti pembayaran"
                                            className="h-12 w-12 rounded-lg object-cover"
                                        />
                                        <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-[#4A3222]">
                                            Foto siap dikirim
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setPaymentProof(null)}
                                            className="compact-control text-[11.5px] font-bold text-[#B91C1C]"
                                        >
                                            Ganti
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Rincian Total */}
                        <div className="space-y-1.5 rounded-xl border border-[#EEDCC7] bg-[#FAF6F0] p-3.5 text-[12.5px] tabular-nums">
                            <div className="flex justify-between text-[#5C4433]">
                                <span>Subtotal Menu</span>
                                <span className="font-bold text-[#1A110B]">{formatRupiah(subtotalAmount)}</span>
                            </div>
                            <div className="flex justify-between text-[#5C4433]">
                                <span>
                                    Ongkos Kirim
                                    {calculatedDistanceKm !== null
                                        ? ` (${String(calculatedDistanceKm).replace('.', ',')} km)`
                                        : ''}
                                </span>
                                <span className={`font-bold ${isFreeDelivery ? 'text-[#15803D]' : 'text-[#1A110B]'}`}>
                                    {outlet.delivery_fee_mode === 'manual'
                                        ? 'Konfirmasi WA'
                                        : outlet.delivery_fee_mode === 'distance' && calculatedDistanceKm === null
                                          ? 'Pilih titik di peta'
                                          : isFreeDelivery
                                            ? 'Gratis'
                                            : formatRupiah(deliveryFee)}
                                </span>
                            </div>
                            {orderFee > 0 && (
                                <div className="flex justify-between text-[#5C4433]">
                                    <span>Biaya Order Online</span>
                                    <span className="font-bold text-[#1A110B]">{formatRupiah(orderFee)}</span>
                                </div>
                            )}
                            <div className="flex justify-between border-t border-[#E2D2BE] pt-2 text-[15px] font-extrabold text-[#1A110B]">
                                <span>Total Pembayaran</span>
                                <span className="text-[#8B5A2B]">{formatRupiah(grandTotal)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Tombol Submit Desktop (di Mobile dipin di footer sheet) */}
                    {formId === 'desktop-checkout-form' && (
                        <button
                            type="submit"
                            disabled={!canSubmitOrder}
                            className="tap-clean touch-target inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#8B5A2B] px-5 text-[14px] font-extrabold text-white shadow-sm transition hover:bg-[#734821] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                            <Truck className="h-4 w-4" aria-hidden="true" />
                            <span>
                                {submitting
                                    ? 'Mengirim Pesanan...'
                                    : isOutOfRadius
                                      ? 'Alamat di Luar Radius Antar'
                                      : 'Kirim Pesanan Sekarang'}
                            </span>
                        </button>
                    )}
                </>
            )}
        </form>
    );

    return (
        <div className="min-h-screen overflow-x-hidden bg-[#F6F1EA] pb-28 text-[#1A110B] lg:pb-12">
            <Head title={`Pesan Online - ${outlet.name}`} />

            {/* HEADER STICKY SOLID (STABIL DI SEMUA VERSI ANDROID CHROME) */}
            <header className="sticky top-0 z-20 border-b border-[#E5D9CA] bg-white shadow-2xs">
                <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-2.5 px-4 py-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                        {outlet.logo_url ? (
                            <img
                                src={outlet.logo_url}
                                alt={outlet.name}
                                className="h-10 w-10 shrink-0 rounded-xl border border-[#E5D9CA] bg-white object-cover"
                            />
                        ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#986333] to-[#6F451E] text-white shadow-2xs">
                                <Coffee className="h-5 w-5" aria-hidden="true" />
                            </div>
                        )}
                        <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                                <h1 className="truncate text-[15.5px] font-extrabold text-[#1A110B] sm:text-[17px]">
                                    {outlet.name}
                                </h1>
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F0FDF4] px-2 py-0.5 text-[10.5px] font-extrabold text-[#15803D]">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                                    <span>Buka</span>
                                </span>
                            </div>
                            <div className="flex items-center gap-1 text-[11.5px] font-medium text-[#6E5644]">
                                <MapPin className="h-3 w-3 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                                <span className="truncate">{outlet.address || 'Pemesanan Online & Antar'}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        {outlet.whatsapp_url && (
                            <a
                                href={outlet.whatsapp_url}
                                target="_blank"
                                rel="noreferrer"
                                className="compact-control tap-clean inline-flex h-[38px] items-center gap-1.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-3 text-[12px] font-extrabold text-[#15803D] transition hover:bg-[#DCFCE7]"
                            >
                                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                                <span className="hidden sm:inline">Chat Kedai</span>
                            </a>
                        )}
                        {totalItemsCount > 0 && (
                            <button
                                type="button"
                                onClick={() => setMobileCheckoutOpen(true)}
                                className="compact-control tap-clean inline-flex h-[38px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-3 text-[12px] font-extrabold text-white lg:hidden"
                            >
                                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                                <span className="tabular-nums">{totalItemsCount}</span>
                            </button>
                        )}
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-[1180px] px-4 pt-4 sm:pt-5">
                {/* HERO KARTU IDENTITAS KEDAI YANG HANGAT & INFORMATIF */}
                <section className="mb-5 overflow-hidden rounded-2xl border border-[#E6D6C2] bg-gradient-to-br from-[#FFFDF9] via-[#FAF2E6] to-[#F3E5D2] p-4 shadow-2xs sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-1.5">
                            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E5D3BD] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#8B5A2B]">
                                <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Pesan Langsung · Diantar dari Kedai</span>
                            </div>
                            <h2 className="text-[18px] leading-snug font-extrabold text-[#1A110B] sm:text-[21px]">
                                Nikmati menu segar {outlet.name} tanpa antre
                            </h2>
                            <p className="max-w-[600px] text-[12.5px] leading-relaxed font-medium text-[#5C4433] sm:text-[13px]">
                                {outlet.description ||
                                    'Pilih menu favorit Anda, atur alamat pengantaran, dan pantau status pesanan langsung dari ponsel.'}
                            </p>
                        </div>

                        {freeMinOrder > 0 && (
                            <div className="shrink-0 rounded-2xl border border-[#BBF7D0] bg-white px-4 py-3 sm:text-right">
                                <div className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#15803D] uppercase">
                                    <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Promo Ongkir</span>
                                </div>
                                <div className="mt-0.5 text-[14px] font-extrabold text-[#1A110B] tabular-nums">
                                    Gratis Ongkir
                                </div>
                                <div className="text-[11.5px] font-semibold text-[#5C4433] tabular-nums">
                                    Min. belanja {formatRupiah(freeMinOrder)}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#E6D6C2]/80 pt-3 text-[11.5px] font-bold text-[#5C4433]">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/90 px-2.5 py-1">
                            <Truck className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            <span>{deliverySummaryLabel}</span>
                        </span>
                        {activePaymentLabels.length > 0 && (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/90 px-2.5 py-1">
                                <Banknote className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                <span>Bayar: {activePaymentLabels.join(' · ')}</span>
                            </span>
                        )}
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/90 px-2.5 py-1">
                            <Clock className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            <span>Status pesanan otomatis</span>
                        </span>
                    </div>
                </section>

                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                    {/* KOLOM KIRI: PENCARIAN, KATEGORI SWIPEABLE & DAFTAR MENU */}
                    <div className="space-y-4 lg:col-span-7">
                        {/* Bar Pencarian + Kategori Swipeable (Sticky halus saat digulir) */}
                        <div className="sticky top-[64px] z-10 space-y-3 rounded-2xl border border-[#E5D9CA] bg-white p-3.5 shadow-2xs sm:p-4">
                            <div className="relative">
                                <Search
                                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E7663]"
                                    aria-hidden="true"
                                />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Cari kopi, minuman dingin, atau camilan..."
                                    className="h-[44px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-10 pl-10 text-[14px] font-semibold text-[#1A110B] placeholder:text-[13px] placeholder:font-normal placeholder:text-[#A38E7C] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery('')}
                                        aria-label="Hapus pencarian"
                                        className="compact-control tap-clean absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#8E7663] hover:bg-[#FAF1E6]"
                                    >
                                        <X className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                )}
                            </div>

                            {/* Tab Kategori Horizontal Swipeable di Mobile, Rapi di Desktop */}
                            <div className="no-scrollbar -mx-1 flex flex-nowrap gap-2 overflow-x-auto px-1 pb-0.5 sm:flex-wrap">
                                <button
                                    type="button"
                                    onClick={() => setSelectedCategory('all')}
                                    className={`compact-control tap-clean shrink-0 rounded-full border px-3.5 py-2 text-[12px] font-extrabold transition ${
                                        selectedCategory === 'all'
                                            ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white shadow-2xs'
                                            : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433] hover:border-[#C7A27E]'
                                    }`}
                                >
                                    Semua ({menus.length})
                                </button>
                                {categories.map((cat) => {
                                    const active = selectedCategory === cat.id;
                                    const count = categoryCounts[cat.id] || 0;
                                    return (
                                        <button
                                            key={cat.id}
                                            type="button"
                                            onClick={() => setSelectedCategory(cat.id)}
                                            className={`compact-control tap-clean shrink-0 rounded-full border px-3.5 py-2 text-[12px] font-bold transition ${
                                                active
                                                    ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white shadow-2xs'
                                                    : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433] hover:border-[#C7A27E]'
                                            }`}
                                        >
                                            {cat.name}
                                            {count > 0 ? ` (${count})` : ''}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Daftar Menu Adaptif: List Horizontal Ringkas di HP, Grid 2 Kolom di Tablet/Desktop */}
                        {filteredMenus.length === 0 ? (
                            <div className="rounded-2xl border border-[#E5D9CA] bg-white px-5 py-12 text-center shadow-2xs">
                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FAF1E6] text-[#8B5A2B]">
                                    <Search className="h-5 w-5" aria-hidden="true" />
                                </div>
                                <h3 className="mt-3 text-[15px] font-extrabold text-[#1A110B]">
                                    Menu tidak ditemukan
                                </h3>
                                <p className="mt-1 text-[12.5px] text-[#7A6250]">
                                    Coba kata kunci lain atau pilih kategori Semua untuk melihat seluruh menu.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchQuery('');
                                        setSelectedCategory('all');
                                    }}
                                    className="tap-clean mt-4 inline-flex h-[40px] items-center rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-extrabold text-white"
                                >
                                    Tampilkan Semua Menu
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {filteredMenus.map((menu) => {
                                    const qty = getQty(menu.id);
                                    const { Icon: CatIcon, boxClass, badgeClass } = getCategoryVisual(
                                        menu.category_name,
                                    );

                                    return (
                                        <article
                                            key={menu.id}
                                            className={`flex items-center gap-3.5 rounded-2xl border bg-white p-3.5 shadow-2xs transition sm:flex-col sm:items-stretch sm:justify-between sm:p-4 ${
                                                qty > 0
                                                    ? 'border-[#8B5A2B] bg-[#FFFDF9] ring-1 ring-[#8B5A2B]/25'
                                                    : 'border-[#E5D9CA] hover:border-[#D5C1AB]'
                                            } ${menu.is_sold_out ? 'opacity-60' : ''}`}
                                        >
                                            {/* Aksen Visual Kategori + Info Menu */}
                                            <div className="flex min-w-0 flex-1 items-center gap-3 sm:items-start">
                                                <div
                                                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border sm:h-12 sm:w-12 ${boxClass}`}
                                                >
                                                    <CatIcon className="h-6 w-6 sm:h-5 sm:w-5" aria-hidden="true" />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <span
                                                            className={`inline-block rounded-md px-2 py-0.5 text-[10.5px] font-extrabold ${badgeClass}`}
                                                        >
                                                            {menu.category_name}
                                                        </span>
                                                        {menu.track_stock && !menu.is_sold_out && (
                                                            <span className="text-[10.5px] font-bold text-[#9A5B13] tabular-nums">
                                                                Sisa {menu.stock_qty}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <h3 className="mt-1 line-clamp-2 text-[14.5px] leading-snug font-extrabold text-[#1A110B]">
                                                        {menu.name}
                                                    </h3>
                                                    {/* Harga tampil langsung di bawah judul pada HP */}
                                                    <div className="mt-1 text-[14.5px] font-extrabold text-[#8B5A2B] tabular-nums sm:hidden">
                                                        {formatRupiah(menu.price)}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Baris Harga (Desktop/Tablet) & Tombol Tambah / Stepper */}
                                            <div className="flex shrink-0 items-center justify-between gap-2 sm:mt-3.5 sm:border-t sm:border-[#F3ECE3] sm:pt-3">
                                                <div className="hidden sm:block">
                                                    <div className="text-[15.5px] font-extrabold text-[#8B5A2B] tabular-nums">
                                                        {formatRupiah(menu.price)}
                                                    </div>
                                                </div>

                                                {menu.is_sold_out ? (
                                                    <span className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[11.5px] font-extrabold text-[#B91C1C]">
                                                        Habis
                                                    </span>
                                                ) : qty === 0 ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => adjustQty(menu, 1)}
                                                        className="compact-control tap-clean inline-flex h-[42px] items-center justify-center gap-1 rounded-xl bg-[#8B5A2B] px-3.5 text-[12.5px] font-extrabold text-white shadow-2xs transition hover:bg-[#734821] active:scale-[0.97]"
                                                    >
                                                        <Plus className="h-4 w-4" aria-hidden="true" />
                                                        <span>Tambah</span>
                                                    </button>
                                                ) : (
                                                    <div className="inline-flex h-[42px] items-center gap-1 rounded-xl border border-[#8B5A2B]/35 bg-[#FAF1E6] p-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => adjustQty(menu, -1)}
                                                            aria-label={`Kurangi ${menu.name}`}
                                                            className="compact-control tap-clean flex h-[32px] w-[32px] items-center justify-center rounded-lg bg-white text-[#4A3222] shadow-2xs active:scale-95"
                                                        >
                                                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </button>
                                                        <span className="min-w-[24px] text-center text-[13.5px] font-extrabold text-[#1A110B] tabular-nums">
                                                            {qty}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => adjustQty(menu, 1)}
                                                            aria-label={`Tambah ${menu.name}`}
                                                            className="compact-control tap-clean flex h-[32px] w-[32px] items-center justify-center rounded-lg bg-[#8B5A2B] text-white shadow-2xs active:scale-95"
                                                        >
                                                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        )}

                        <div className="pt-3 text-center">
                            <div className="inline-flex items-center gap-2 text-[11.5px] font-semibold text-[#8E7663]">
                                <span>Didukung oleh</span>
                                <BrandLogo size={16} showText textClassName="text-[12.5px]" />
                            </div>
                        </div>
                    </div>

                    {/* KOLOM KANAN DESKTOP: PANEL KERANJANG & CHECKOUT STICKY */}
                    <aside className="hidden lg:col-span-5 lg:block">
                        <div className="sticky top-[78px] overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                            <div className="flex items-center justify-between gap-2 border-b border-[#EFE6DC] bg-[#FCF8F2] px-5 py-4">
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                                    </div>
                                    <div>
                                        <h2 className="text-[15px] font-extrabold text-[#1A110B]">
                                            Keranjang &amp; Pengantaran
                                        </h2>
                                        <p className="text-[11.5px] font-medium text-[#7A6250]">
                                            Selesaikan pesanan antar dalam 1 halaman
                                        </p>
                                    </div>
                                </div>
                                {totalItemsCount > 0 && (
                                    <span className="rounded-full bg-[#8B5A2B] px-2.5 py-0.5 text-[11.5px] font-extrabold text-white tabular-nums">
                                        {totalItemsCount} item
                                    </span>
                                )}
                            </div>
                            <div className="max-h-[calc(100vh-170px)] overflow-y-auto p-5">
                                {renderCheckoutFormBody('desktop-checkout-form')}
                            </div>
                        </div>
                    </aside>
                </div>
            </main>

            {/* MOBILE FLOATING CART BAR (AMAN UNTUK SEMUA VERSI ANDROID CHROME & SAFE AREA) */}
            {totalItemsCount > 0 && !mobileCheckoutOpen && (
                <div className="safe-bottom-bar fixed inset-x-0 bottom-0 z-30 border-t border-[#E5D9CA] bg-white px-4 pt-3 shadow-[0_-8px_24px_rgba(38,23,15,0.1)] lg:hidden">
                    <button
                        type="button"
                        onClick={() => setMobileCheckoutOpen(true)}
                        className="tap-clean flex h-[52px] w-full items-center justify-between rounded-2xl bg-[#8B5A2B] px-4 text-white shadow-md transition active:scale-[0.99]"
                    >
                        <span className="flex items-center gap-2.5">
                            <span className="flex h-7 min-w-[28px] items-center justify-center rounded-lg bg-white/20 px-1.5 text-[12.5px] font-extrabold tabular-nums">
                                {totalItemsCount}
                            </span>
                            <span className="text-left leading-tight">
                                <span className="block text-[13px] font-extrabold">Lihat Keranjang</span>
                                <span className="block text-[11px] font-medium text-white/85">
                                    Lanjut isi alamat &amp; kirim
                                </span>
                            </span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[15px] font-extrabold tabular-nums">
                            <span>{formatRupiah(grandTotal)}</span>
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </span>
                    </button>
                </div>
            )}

            {/* MOBILE SLIDE-UP CHECKOUT SHEET (HEADER & TOMBOL KIRIM STICKY, ANTI-KEPOTONG KEYBOARD ANDROID) */}
            {mobileCheckoutOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-end justify-center bg-[#1A110B]/55 lg:hidden"
                    onClick={() => setMobileCheckoutOpen(false)}
                >
                    <div
                        className="storefront-sheet-height flex w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#E5D9CA] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Handle + Sticky Header */}
                        <div className="shrink-0 border-b border-[#EFE6DC] bg-[#FCF8F2] px-5 pt-2.5 pb-3.5">
                            <div className="mx-auto mb-2.5 h-1.5 w-12 rounded-full bg-[#DFD1C2]" />
                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <h2 className="text-[15.5px] font-extrabold text-[#1A110B]">
                                        Selesaikan Pesanan Antar
                                    </h2>
                                    <p className="text-[11.5px] font-medium text-[#7A6250]">
                                        {outlet.name} · {totalItemsCount} item dipilih
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setMobileCheckoutOpen(false)}
                                    aria-label="Tutup keranjang"
                                    className="compact-control tap-clean flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5D9CA] bg-white text-[#5C4433]"
                                >
                                    <X className="h-4 w-4" aria-hidden="true" />
                                </button>
                            </div>
                        </div>

                        {/* Area Isi Scroll Mulus */}
                        <div className="flex-1 overflow-y-auto overscroll-contain p-5">
                            {renderCheckoutFormBody('mobile-checkout-form')}
                        </div>

                        {/* Sticky Bottom Submit Bar */}
                        {cart.length > 0 && (
                            <div className="safe-bottom-bar shrink-0 border-t border-[#EFE6DC] bg-white px-5 pt-3">
                                <button
                                    type="submit"
                                    form="mobile-checkout-form"
                                    disabled={!canSubmitOrder}
                                    className="tap-clean flex h-[50px] w-full items-center justify-between rounded-xl bg-[#8B5A2B] px-4 text-white shadow-sm transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
                                >
                                    <span className="inline-flex items-center gap-2 text-[13.5px] font-extrabold">
                                        <Truck className="h-4 w-4" aria-hidden="true" />
                                        <span>
                                            {submitting
                                                ? 'Mengirim...'
                                                : isOutOfRadius
                                                  ? 'Di Luar Radius Antar'
                                                  : 'Kirim Pesanan'}
                                        </span>
                                    </span>
                                    <span className="text-[14.5px] font-extrabold tabular-nums">
                                        {formatRupiah(grandTotal)}
                                    </span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
