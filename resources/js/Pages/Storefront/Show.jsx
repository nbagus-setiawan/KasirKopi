import { useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    AlertTriangle,
    Check,
    CheckCircle2,
    Coffee,
    Copy,
    MapPin,
    MessageCircle,
    Minus,
    Plus,
    Search,
    ShoppingBag,
    Store,
    Truck,
    UploadCloud,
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
    const [copiedAccountId, setCopiedAccountId] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    const filteredMenus = useMemo(() => {
        const kw = searchQuery.trim().toLowerCase();
        return menus.filter((menu) => {
            const matchCat = selectedCategory === 'all' || menu.category_id === selectedCategory;
            const matchSearch = kw === '' || menu.name.toLowerCase().includes(kw);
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
                },
            ];
        });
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

    const isFreeDelivery = useMemo(() => {
        if (outlet.delivery_fee_mode === 'manual' || !outlet.free_delivery_min_order) {
            return false;
        }
        return subtotalAmount >= outlet.free_delivery_min_order;
    }, [outlet, subtotalAmount]);

    const deliveryFee = useMemo(() => {
        if (cart.length === 0) return 0;
        if (outlet.delivery_fee_mode === 'manual') return 0;
        if (isFreeDelivery) return 0;
        if (outlet.delivery_fee_mode === 'distance') {
            if (calculatedDistanceKm === null) return 0;
            const raw = (outlet.delivery_base_fee || 0) + Math.round(calculatedDistanceKm * (outlet.delivery_per_km_fee || 0));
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

    const handleCopyAccount = async (acc) => {
        try {
            await navigator.clipboard.writeText(acc.account_number);
            setCopiedAccountId(acc.id);
            setTimeout(() => setCopiedAccountId(null), 1800);
        } catch {
            // Abaikan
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
                <div className="w-full max-w-[440px] rounded-2xl border border-[#E5D9CA] bg-white p-7 text-center shadow-sm">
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
                            className="mt-5 inline-flex h-[44px] items-center justify-center gap-2 rounded-xl bg-[#15803D] px-5 text-[13.5px] font-bold text-white transition hover:bg-[#166534]"
                        >
                            <MessageCircle className="h-4 w-4" aria-hidden="true" />
                            <span>Hubungi Kedai via WhatsApp</span>
                        </a>
                    )}
                </div>
            </div>
        );
    }

    const renderCheckoutForm = () => (
        <form onSubmit={handleSubmitOrder} className="space-y-4">
            {/* Ringkasan Keranjang */}
            <div className="space-y-2">
                <div className="text-[12px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                    Pesanan Anda ({totalItemsCount} item)
                </div>
                {cart.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#DFD1C2] bg-[#FCF9F5] px-4 py-5 text-center text-[12.5px] font-medium text-[#7A6250]">
                        Belum ada menu dipilih. Ketuk tombol + pada daftar menu di samping.
                    </div>
                ) : (
                    <div className="max-h-[190px] space-y-2 overflow-y-auto pr-1">
                        {cart.map((item) => (
                            <div
                                key={item.menu_id}
                                className="flex items-center justify-between gap-2 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] px-3 py-2 text-[12.5px]"
                            >
                                <div className="min-w-0">
                                    <div className="truncate font-bold text-[#1A110B]">{item.name}</div>
                                    <div className="text-[11.5px] font-semibold text-[#7A6250] tabular-nums">
                                        {item.qty} x {formatRupiah(item.price)}
                                    </div>
                                </div>
                                <div className="font-extrabold text-[#1A110B] tabular-nums">
                                    {formatRupiah(item.price * item.qty)}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {cart.length > 0 && (
                <>
                    {/* Data Pemesan */}
                    <div className="space-y-3 border-t border-[#EFE6DC] pt-3.5">
                        <div className="text-[12px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                            Data Pengantaran
                        </div>

                        <div>
                            <label className="block text-[12px] font-bold text-[#3C2B20]">Nama Lengkap</label>
                            <input
                                type="text"
                                required
                                value={customerName}
                                onChange={(e) => setCustomerName(e.target.value)}
                                placeholder="Nama penerima pesanan"
                                className="mt-1 h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-semibold text-[#1A110B] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                            />
                            {errors.customer_name && (
                                <p className="mt-1 text-[11.5px] font-semibold text-[#B91C1C]">
                                    {errors.customer_name}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="block text-[12px] font-bold text-[#3C2B20]">Nomor WhatsApp Aktif</label>
                            <input
                                type="tel"
                                required
                                value={customerPhone}
                                onChange={(e) => setCustomerPhone(e.target.value)}
                                placeholder="Contoh: 0812xxxxxxxx"
                                className="mt-1 h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-semibold text-[#1A110B] tabular-nums focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                            />
                            {errors.customer_phone && (
                                <p className="mt-1 text-[11.5px] font-semibold text-[#B91C1C]">
                                    {errors.customer_phone}
                                </p>
                            )}
                        </div>

                        {/* PETA PILIH TITIK LOKASI PELANGGAN (MODE PER JARAK / RADIUS) */}
                        {outlet.delivery_fee_mode === 'distance' && (
                            <div className="space-y-2 rounded-xl border border-[#EEDCC7] bg-[#FAF6F0] p-3">
                                <div className="text-[12px] font-extrabold text-[#3C2B20]">
                                    Tentukan Titik Pengantaran (Maks.{' '}
                                    {String(outlet.delivery_max_radius_km).replace('.', ',')} km)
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
                                    heightClass="h-[200px]"
                                    pinLabel="Tujuan Antar"
                                    gpsButtonLabel="Lokasi Saya"
                                    searchPlaceholder="Ketik jalan, kelurahan, atau patokan Anda..."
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

                                {errors.customer_latitude && (
                                    <p className="text-[11.5px] font-semibold text-[#B91C1C]">
                                        {errors.customer_latitude}
                                    </p>
                                )}
                            </div>
                        )}

                        {outlet.delivery_fee_mode === 'zone' && zones.length > 0 && (
                            <div>
                                <label className="block text-[12px] font-bold text-[#3C2B20]">
                                    Area / Zona Pengantaran
                                </label>
                                <select
                                    value={deliveryZoneId}
                                    onChange={(e) => setDeliveryZoneId(e.target.value)}
                                    className="mt-1 h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-bold text-[#1A110B] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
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
                            <label className="block text-[12px] font-bold text-[#3C2B20]">Alamat Lengkap</label>
                            <textarea
                                required
                                rows={2}
                                value={deliveryAddress}
                                onChange={(e) => setDeliveryAddress(e.target.value)}
                                placeholder="Nama jalan, nomor rumah/kantor, patokan..."
                                className="mt-1 w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 py-2 text-[13px] font-medium text-[#1A110B] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                            />
                            {errors.delivery_address && (
                                <p className="mt-1 text-[11.5px] font-semibold text-[#B91C1C]">
                                    {errors.delivery_address}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="block text-[12px] font-bold text-[#3C2B20]">
                                Catatan Pesanan <span className="font-normal text-[#8E7663]">(Opsional)</span>
                            </label>
                            <input
                                type="text"
                                value={deliveryNotes}
                                onChange={(e) => setDeliveryNotes(e.target.value)}
                                placeholder="Contoh: Es sedikit, titip di pos satpam"
                                className="mt-1 h-[40px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[12.5px] font-medium text-[#1A110B] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                            />
                        </div>
                    </div>

                    {/* Metode Pembayaran */}
                    <div className="space-y-3 border-t border-[#EFE6DC] pt-3.5">
                        <div className="text-[12px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                            Metode Pembayaran
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            {outlet.allow_cod && (
                                <button
                                    type="button"
                                    onClick={() => setPaymentMethod('cod')}
                                    className={`rounded-xl border px-2.5 py-2 text-[12px] font-bold transition ${
                                        paymentMethod === 'cod'
                                            ? 'border-[#8B5A2B] bg-[#FAF1E6] text-[#8B5A2B] ring-1 ring-[#8B5A2B]'
                                            : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433]'
                                    }`}
                                >
                                    COD
                                </button>
                            )}
                            {outlet.allow_qris && (
                                <button
                                    type="button"
                                    onClick={() => setPaymentMethod('qris')}
                                    className={`rounded-xl border px-2.5 py-2 text-[12px] font-bold transition ${
                                        paymentMethod === 'qris'
                                            ? 'border-[#8B5A2B] bg-[#FAF1E6] text-[#8B5A2B] ring-1 ring-[#8B5A2B]'
                                            : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433]'
                                    }`}
                                >
                                    QRIS
                                </button>
                            )}
                            {outlet.allow_transfer && (
                                <button
                                    type="button"
                                    onClick={() => setPaymentMethod('transfer')}
                                    className={`rounded-xl border px-2.5 py-2 text-[12px] font-bold transition ${
                                        paymentMethod === 'transfer'
                                            ? 'border-[#8B5A2B] bg-[#FAF1E6] text-[#8B5A2B] ring-1 ring-[#8B5A2B]'
                                            : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433]'
                                    }`}
                                >
                                    Transfer
                                </button>
                            )}
                        </div>

                        {paymentMethod === 'qris' && outlet.qris_image_url && (
                            <div className="rounded-xl border border-[#EEDCC7] bg-[#FAF6F0] p-3 text-center">
                                <img
                                    src={outlet.qris_image_url}
                                    alt={`QRIS ${outlet.name}`}
                                    className="mx-auto max-h-[190px] rounded-lg border border-[#E5D9CA] bg-white p-1.5 object-contain"
                                />
                                <p className="mt-2 text-[11.5px] font-semibold text-[#6E5644]">
                                    Pindai QRIS lalu unggah bukti pembayaran di bawah.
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
                                            className={`cursor-pointer rounded-xl border p-3 transition ${
                                                selected
                                                    ? 'border-[#8B5A2B] bg-[#FAF1E6]'
                                                    : 'border-[#E5D9CA] bg-[#FCF9F5]'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <div>
                                                    <div className="text-[12px] font-extrabold text-[#1A110B]">
                                                        {acc.provider_name}
                                                    </div>
                                                    <div className="text-[13px] font-extrabold text-[#8B5A2B] tabular-nums">
                                                        {acc.account_number}
                                                    </div>
                                                    <div className="text-[11px] text-[#6E5644]">
                                                        a.n. {acc.account_holder}
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleCopyAccount(acc);
                                                    }}
                                                    className="compact-control inline-flex items-center gap-1 rounded-lg border border-[#DFD1C2] bg-white px-2.5 py-1 text-[11px] font-bold text-[#4A3222]"
                                                >
                                                    {copiedAccountId === acc.id ? (
                                                        <Check className="h-3 w-3 text-[#15803D]" aria-hidden="true" />
                                                    ) : (
                                                        <Copy className="h-3 w-3 text-[#8B5A2B]" aria-hidden="true" />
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
                                    Unggah Bukti Pembayaran (JPG/PNG, maks. 5 MB)
                                </label>
                                <label className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#C7A27E] bg-[#FAF6F0] px-3 py-3 text-[12px] font-bold text-[#7C4E23] transition hover:bg-[#FAF1E6]">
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
                                {errors.payment_proof && (
                                    <p className="mt-1 text-[11.5px] font-semibold text-[#B91C1C]">
                                        {errors.payment_proof}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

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
                            <span className="font-bold text-[#1A110B]">
                                {outlet.delivery_fee_mode === 'manual'
                                    ? 'Dikonfirmasi WA'
                                    : outlet.delivery_fee_mode === 'distance' && calculatedDistanceKm === null
                                      ? 'Pilih titik di peta'
                                      : isFreeDelivery
                                        ? 'Gratis'
                                        : formatRupiah(deliveryFee)}
                            </span>
                        </div>
                        {orderFee > 0 && (
                            <div className="flex justify-between text-[#5C4433]">
                                <span>Biaya Order</span>
                                <span className="font-bold text-[#1A110B]">{formatRupiah(orderFee)}</span>
                            </div>
                        )}
                        <div className="flex justify-between border-t border-[#E2D2BE] pt-2 text-[14.5px] font-extrabold text-[#1A110B]">
                            <span>Total Pembayaran</span>
                            <span className="text-[#8B5A2B]">{formatRupiah(grandTotal)}</span>
                        </div>
                    </div>

                    {errors.items && <p className="text-[12px] font-semibold text-[#B91C1C]">{errors.items}</p>}

                    <button
                        type="submit"
                        disabled={
                            submitting ||
                            isOutOfRadius ||
                            (outlet.delivery_fee_mode === 'distance' && calculatedDistanceKm === null)
                        }
                        className="touch-target inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#8B5A2B] px-5 text-[14px] font-extrabold text-white shadow-sm transition hover:bg-[#734821] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                        <Truck className="h-4 w-4" aria-hidden="true" />
                        <span>
                            {submitting
                                ? 'Mengirim Pesanan...'
                                : isOutOfRadius
                                  ? 'Alamat di Luar Radius Pengantaran'
                                  : 'Kirim Pesanan Sekarang'}
                        </span>
                    </button>
                </>
            )}
        </form>
    );

    return (
        <div className="min-h-screen bg-[#F6F1EA] pb-24 text-[#1A110B] lg:pb-10">
            <Head title={`Pesan Online - ${outlet.name}`} />

            <header className="sticky top-0 z-20 border-b border-[#E5D9CA] bg-white/95 backdrop-blur-sm">
                <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-3 px-4 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#8B5A2B] text-white">
                            <Coffee className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                            <h1 className="truncate text-[16px] font-extrabold text-[#1A110B]">{outlet.name}</h1>
                            <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#6E5644]">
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
                                className="compact-control inline-flex h-[38px] items-center gap-1.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-3 text-[12px] font-bold text-[#15803D]"
                            >
                                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                                <span className="hidden sm:inline">Chat Kedai</span>
                            </a>
                        )}
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-[1160px] px-4 pt-5">
                {(outlet.description || (outlet.free_delivery_min_order && outlet.delivery_fee_mode !== 'manual')) && (
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EEDCC7] bg-[#FAF1E6] px-4 py-2.5 text-[12.5px] font-semibold text-[#5C4433]">
                        <span>{outlet.description || `Pesan langsung dari ${outlet.name}`}</span>
                        {outlet.free_delivery_min_order && outlet.delivery_fee_mode !== 'manual' && (
                            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#15803D] tabular-nums">
                                Gratis Ongkir min. {formatRupiah(outlet.free_delivery_min_order)}
                            </span>
                        )}
                    </div>
                )}

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-7">
                        <div className="space-y-3 rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                            <div className="relative">
                                <Search
                                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E7663]"
                                    aria-hidden="true"
                                />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Cari kopi, minuman, atau camilan..."
                                    className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-4 pl-10 text-[13px] font-semibold text-[#1A110B] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                />
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setSelectedCategory('all')}
                                    className={`compact-control rounded-xl border px-3 py-1.5 text-[12px] font-bold transition ${
                                        selectedCategory === 'all'
                                            ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white'
                                            : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433]'
                                    }`}
                                >
                                    Semua ({menus.length})
                                </button>
                                {categories.map((cat) => (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => setSelectedCategory(cat.id)}
                                        className={`compact-control rounded-xl border px-3 py-1.5 text-[12px] font-bold transition ${
                                            selectedCategory === cat.id
                                                ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white'
                                                : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433]'
                                        }`}
                                    >
                                        {cat.name}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {filteredMenus.map((menu) => {
                                const qty = getQty(menu.id);
                                return (
                                    <div
                                        key={menu.id}
                                        className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-2xs transition ${
                                            qty > 0
                                                ? 'border-[#8B5A2B] ring-1 ring-[#8B5A2B]/30'
                                                : 'border-[#E5D9CA]'
                                        } ${menu.is_sold_out ? 'opacity-60' : ''}`}
                                    >
                                        <div>
                                            <span className="inline-block rounded-md bg-[#FAF1E6] px-2 py-0.5 text-[10.5px] font-bold text-[#8B5A2B]">
                                                {menu.category_name}
                                            </span>
                                            <div className="mt-1.5 text-[14.5px] font-extrabold text-[#1A110B]">
                                                {menu.name}
                                            </div>
                                        </div>

                                        <div className="mt-4 flex items-center justify-between gap-2">
                                            <div>
                                                <div className="text-[15px] font-extrabold text-[#8B5A2B] tabular-nums">
                                                    {formatRupiah(menu.price)}
                                                </div>
                                                {menu.track_stock && (
                                                    <div className="text-[11px] font-semibold text-[#7A6250] tabular-nums">
                                                        {menu.is_sold_out ? 'Habis' : `Tersisa ${menu.stock_qty}`}
                                                    </div>
                                                )}
                                            </div>

                                            {menu.is_sold_out ? (
                                                <span className="rounded-lg bg-[#FEF2F2] px-3 py-1.5 text-[11.5px] font-bold text-[#B91C1C]">
                                                    Habis
                                                </span>
                                            ) : qty === 0 ? (
                                                <button
                                                    type="button"
                                                    onClick={() => adjustQty(menu, 1)}
                                                    className="compact-control inline-flex h-[38px] items-center gap-1 rounded-xl bg-[#8B5A2B] px-3.5 text-[12.5px] font-bold text-white transition hover:bg-[#734821]"
                                                >
                                                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                    <span>Tambah</span>
                                                </button>
                                            ) : (
                                                <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-[#FAF6F0] p-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => adjustQty(menu, -1)}
                                                        aria-label={`Kurangi ${menu.name}`}
                                                        className="compact-control flex h-[30px] w-[30px] items-center justify-center rounded-lg bg-white text-[#4A3222] shadow-2xs"
                                                    >
                                                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                                    </button>
                                                    <span className="min-w-[22px] text-center text-[13px] font-extrabold text-[#1A110B] tabular-nums">
                                                        {qty}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => adjustQty(menu, 1)}
                                                        aria-label={`Tambah ${menu.name}`}
                                                        className="compact-control flex h-[30px] w-[30px] items-center justify-center rounded-lg bg-[#8B5A2B] text-white shadow-2xs"
                                                    >
                                                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="pt-2 text-center">
                            <div className="inline-flex items-center gap-2 text-[11.5px] font-semibold text-[#8E7663]">
                                <span>Didukung oleh</span>
                                <BrandLogo size={16} showText textClassName="text-[12.5px]" />
                            </div>
                        </div>
                    </div>

                    <div className="hidden lg:col-span-5 lg:block">
                        <div className="sticky top-[80px] rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs">
                            <div className="mb-4 flex items-center gap-2 border-b border-[#EFE6DC] pb-3.5">
                                <ShoppingBag className="h-5 w-5 text-[#8B5A2B]" aria-hidden="true" />
                                <h2 className="text-[15.5px] font-extrabold text-[#1A110B]">
                                    Keranjang &amp; Pengantaran
                                </h2>
                            </div>
                            {renderCheckoutForm()}
                        </div>
                    </div>
                </div>
            </main>

            {totalItemsCount > 0 && (
                <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E5D9CA] bg-white p-3.5 shadow-xl lg:hidden">
                    <button
                        type="button"
                        onClick={() => setMobileCheckoutOpen(true)}
                        className="flex h-[48px] w-full items-center justify-between rounded-xl bg-[#8B5A2B] px-4 text-white shadow-sm"
                    >
                        <span className="inline-flex items-center gap-2 text-[13px] font-extrabold">
                            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                            <span>{totalItemsCount} Item · Lanjut Pesan</span>
                        </span>
                        <span className="text-[14.5px] font-extrabold tabular-nums">{formatRupiah(grandTotal)}</span>
                    </button>
                </div>
            )}

            {mobileCheckoutOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-end justify-center bg-[#1A110B]/50 lg:hidden"
                    onClick={() => setMobileCheckoutOpen(false)}
                >
                    <div
                        className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border-t border-[#E5D9CA] bg-white p-5 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="mb-4 flex items-center justify-between border-b border-[#EFE6DC] pb-3">
                            <h2 className="text-[15.5px] font-extrabold text-[#1A110B]">Selesaikan Pesanan Antar</h2>
                            <button
                                type="button"
                                onClick={() => setMobileCheckoutOpen(false)}
                                aria-label="Tutup keranjang"
                                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FAF6F0] text-[#5C4433]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>
                        {renderCheckoutForm()}
                    </div>
                </div>
            )}
        </div>
    );
}
