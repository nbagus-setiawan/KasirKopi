import { useMemo, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Check,
    CheckCircle2,
    Clock,
    Compass,
    Copy,
    CreditCard,
    ExternalLink,
    Image as ImageIcon,
    Loader2,
    MapPin,
    MessageCircle,
    Navigation,
    PackageCheck,
    Pencil,
    Plus,
    Power,
    Radar,
    Save,
    Settings,
    ShoppingBag,
    Store,
    Tag,
    Trash2,
    Truck,
    X,
    XCircle,
} from 'lucide-react';
import LocationMapPicker from '../../Components/LocationMapPicker';
import RupiahInput from '../../Components/RupiahInput';
import AppLayout from '../../Layouts/AppLayout';
import { formatRupiah } from '../../utils/format';
import { kasirSwal, kasirToast } from '../../utils/swal';

const STATUS_BADGE = {
    received: 'border-[#FDE68A] bg-[#FEF3C7] text-[#92400E]',
    processing: 'border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1]',
    delivering: 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]',
    completed: 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]',
    cancelled: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]',
};

const DELIVERY_MODE_META = {
    distance: { label: 'Per Jarak / Radius (Otomatis)', short: 'Otomatis sesuai jarak real' },
    flat: { label: 'Tarif Tetap', short: '1 ongkir untuk semua alamat' },
    zone: { label: 'Per Zona / Area', short: 'Tarif khusus per kelurahan' },
    manual: { label: 'Manual via WhatsApp', short: 'Konfirmasi ongkir lewat chat' },
};

function getCsrfToken() {
    if (typeof document === 'undefined') return '';
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function formatKm(val) {
    const num = Number(val);
    if (!Number.isFinite(num)) return '-';
    return `${String(num).replace('.', ',')} km`;
}

export default function OnlineStoreIndex({
    storeUrl = '',
    settings,
    zones = [],
    orders = [],
    counts = { received: 0, processing: 0, delivering: 0, completed: 0, cancelled: 0 },
    filters = { status: 'active', tab: 'orders' },
}) {
    const { auth } = usePage().props;
    const isOwner = auth?.user?.role === 'owner';

    const [activeTab, setActiveTab] = useState(isOwner && filters.tab === 'settings' ? 'settings' : 'orders');
    const [editingSettings, setEditingSettings] = useState(false);
    const [editingLocation, setEditingLocation] = useState(
        () => settings?.latitude == null || settings?.longitude == null,
    );
    const [copied, setCopied] = useState(false);
    const [proofModalUrl, setProofModalUrl] = useState(null);
    const [manualFeeDrafts, setManualFeeDrafts] = useState({});

    // State edit zona inline
    const [editingZoneId, setEditingZoneId] = useState(null);
    const editZoneForm = useForm({ name: '', fee: '' });

    // State deteksi area sekitar otomatis
    const [discoverLoading, setDiscoverLoading] = useState(false);
    const [discoveredAreas, setDiscoveredAreas] = useState(null);
    const [selectedAreaNames, setSelectedAreaNames] = useState([]);
    const [discoverError, setDiscoverError] = useState('');
    const [savingBulkZones, setSavingBulkZones] = useState(false);
    const [togglingStatus, setTogglingStatus] = useState(false);

    const buildInitialSettingsData = () => ({
        slug: settings?.slug || '',
        latitude: settings?.latitude ?? '',
        longitude: settings?.longitude ?? '',
        online_store_enabled: Boolean(settings?.online_store_enabled),
        online_store_whatsapp: settings?.online_store_whatsapp || '',
        online_store_description: settings?.online_store_description || '',
        delivery_fee_mode: settings?.delivery_fee_mode || 'flat',
        delivery_flat_fee: String(settings?.delivery_flat_fee ?? 5000),
        delivery_max_radius_km: String(settings?.delivery_max_radius_km ?? 5),
        delivery_base_fee: String(settings?.delivery_base_fee ?? 3000),
        delivery_per_km_fee: String(settings?.delivery_per_km_fee ?? 2000),
        free_delivery_min_order: settings?.free_delivery_min_order || '',
        online_order_fee_type: settings?.online_order_fee_type || 'none',
        online_order_fee_value: String(settings?.online_order_fee_value ?? 0),
        online_allow_cod: Boolean(settings?.online_allow_cod ?? true),
        online_allow_transfer: Boolean(settings?.online_allow_transfer ?? true),
        online_allow_qris: Boolean(settings?.online_allow_qris ?? true),
    });

    const settingsForm = useForm(buildInitialSettingsData());

    const locationForm = useForm({
        latitude: settings?.latitude ?? '',
        longitude: settings?.longitude ?? '',
        delivery_max_radius_km: String(settings?.delivery_max_radius_km ?? 5),
    });

    const zoneForm = useForm({
        name: '',
        fee: '',
    });

    const activeTotal = (counts.received || 0) + (counts.processing || 0) + (counts.delivering || 0);
    const hasSavedCoords = settings?.latitude != null && settings?.longitude != null;
    const RADIUS_PRESETS = [1, 3, 5, 10, 15, 20];

    const sample3KmFee = useMemo(() => {
        const base = Number(settingsForm.data.delivery_base_fee) || 0;
        const perKm = Number(settingsForm.data.delivery_per_km_fee) || 0;
        const raw = base + Math.round(3 * perKm);
        return Math.round(raw / 500) * 500;
    }, [settingsForm.data.delivery_base_fee, settingsForm.data.delivery_per_km_fee]);

    const handleStartEditSettings = () => {
        settingsForm.setData(buildInitialSettingsData());
        settingsForm.clearErrors();
        setEditingSettings(true);
    };

    const handleCancelEditSettings = () => {
        settingsForm.setData(buildInitialSettingsData());
        settingsForm.clearErrors();
        setEditingSettings(false);
    };

    const handleStartEditLocation = () => {
        locationForm.setData({
            latitude: settings?.latitude ?? '',
            longitude: settings?.longitude ?? '',
            delivery_max_radius_km: String(settings?.delivery_max_radius_km ?? 5),
        });
        locationForm.clearErrors();
        setEditingLocation(true);
    };

    const handleCancelEditLocation = () => {
        locationForm.setData({
            latitude: settings?.latitude ?? '',
            longitude: settings?.longitude ?? '',
            delivery_max_radius_km: String(settings?.delivery_max_radius_km ?? 5),
        });
        locationForm.clearErrors();
        setEditingLocation(false);
    };

    const handleSaveLocation = (e) => {
        e.preventDefault();
        locationForm.transform((data) => ({
            latitude: data.latitude === '' || data.latitude === null ? null : Number(data.latitude),
            longitude: data.longitude === '' || data.longitude === null ? null : Number(data.longitude),
            delivery_max_radius_km:
                data.delivery_max_radius_km === '' ? 5 : Number(data.delivery_max_radius_km),
        }));
        locationForm.patch('/toko-online/lokasi', {
            preserveScroll: true,
            onSuccess: () => {
                setEditingLocation(false);
            },
        });
    };

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(storeUrl);
            setCopied(true);
            kasirToast.fire({ icon: 'success', iconColor: '#15803D', title: 'Link toko online disalin.' });
            setTimeout(() => setCopied(false), 2000);
        } catch {
            kasirToast.fire({ icon: 'info', iconColor: '#8B5A2B', title: 'Salin link langsung dari kotak alamat.' });
        }
    };

    const handleFilterStatus = (statusKey) => {
        router.get(
            '/toko-online',
            { tab: 'orders', status: statusKey },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const handleAdvanceOrder = (order, nextStatus) => {
        const manualFeeVal =
            order.delivery_fee_mode === 'manual' && manualFeeDrafts[order.id] !== undefined
                ? Number(manualFeeDrafts[order.id]) || 0
                : undefined;

        if (nextStatus === 'cancelled') {
            kasirSwal
                .fire({
                    icon: 'warning',
                    iconColor: '#DC2626',
                    title: `Batalkan Pesanan ${order.order_code}?`,
                    input: 'text',
                    inputLabel: 'Alasan pembatalan (opsional)',
                    inputPlaceholder: 'Contoh: Stok habis / alamat di luar jangkauan',
                    showCancelButton: true,
                    confirmButtonText: 'Ya, Batalkan',
                    cancelButtonText: 'Kembali',
                    customClass: { confirmButton: 'kasirkopi-swal-danger' },
                })
                .then((res) => {
                    if (res.isConfirmed) {
                        router.post(
                            `/toko-online/pesanan/${order.id}/status`,
                            { status: 'cancelled', cancel_reason: res.value || '' },
                            { preserveScroll: true },
                        );
                    }
                });
            return;
        }

        if (nextStatus === 'completed') {
            kasirSwal
                .fire({
                    icon: 'question',
                    iconColor: '#15803D',
                    title: 'Selesaikan Pesanan Antar?',
                    text: `Pesanan ${order.order_code} (${formatRupiah(order.total_amount)}) akan ditandai selesai dan otomatis dicatat ke riwayat transaksi & laporan harian.`,
                    showCancelButton: true,
                    confirmButtonText: 'Ya, Selesaikan',
                    cancelButtonText: 'Batal',
                })
                .then((res) => {
                    if (res.isConfirmed) {
                        router.post(
                            `/toko-online/pesanan/${order.id}/status`,
                            {
                                status: 'completed',
                                ...(manualFeeVal !== undefined ? { manual_delivery_fee: manualFeeVal } : {}),
                            },
                            { preserveScroll: true },
                        );
                    }
                });
            return;
        }

        router.post(
            `/toko-online/pesanan/${order.id}/status`,
            {
                status: nextStatus,
                ...(manualFeeVal !== undefined ? { manual_delivery_fee: manualFeeVal } : {}),
            },
            { preserveScroll: true },
        );
    };

    const handleSaveSettings = (e) => {
        e.preventDefault();
        settingsForm.transform((data) => ({
            ...data,
            latitude:
                data.latitude !== '' && data.latitude !== null
                    ? Number(data.latitude)
                    : settings?.latitude != null
                      ? Number(settings.latitude)
                      : null,
            longitude:
                data.longitude !== '' && data.longitude !== null
                    ? Number(data.longitude)
                    : settings?.longitude != null
                      ? Number(settings.longitude)
                      : null,
            delivery_flat_fee: data.delivery_flat_fee === '' ? 0 : Number(data.delivery_flat_fee),
            delivery_max_radius_km:
                data.delivery_max_radius_km === '' ? 5 : Number(data.delivery_max_radius_km),
            delivery_base_fee: data.delivery_base_fee === '' ? 0 : Number(data.delivery_base_fee),
            delivery_per_km_fee: data.delivery_per_km_fee === '' ? 0 : Number(data.delivery_per_km_fee),
            free_delivery_min_order:
                data.free_delivery_min_order === '' ? null : Number(data.free_delivery_min_order),
            online_order_fee_value: data.online_order_fee_value === '' ? 0 : Number(data.online_order_fee_value),
        }));
        settingsForm.patch('/toko-online/pengaturan', {
            preserveScroll: true,
            onSuccess: () => {
                setEditingSettings(false);
                kasirToast.fire({ icon: 'success', title: 'Pengaturan toko online berhasil disimpan' });
            },
            onError: (errs) => {
                const firstMsg = Object.values(errs)[0];
                if (firstMsg) {
                    kasirToast.fire({ icon: 'warning', title: firstMsg });
                }
            },
        });
    };

    const handleAddZone = (e) => {
        e.preventDefault();
        zoneForm.transform((data) => ({
            name: data.name,
            fee: data.fee === '' ? 0 : Number(data.fee),
        }));
        zoneForm.post('/toko-online/zona', {
            preserveScroll: true,
            onSuccess: () => zoneForm.reset(),
        });
    };

    const startEditZone = (zone) => {
        setEditingZoneId(zone.id);
        editZoneForm.setData({ name: zone.name, fee: String(zone.fee) });
        editZoneForm.clearErrors();
    };

    const handleSaveEditZone = (e, zoneId) => {
        e.preventDefault();
        editZoneForm.transform((data) => ({
            name: data.name,
            fee: data.fee === '' ? 0 : Number(data.fee),
        }));
        editZoneForm.patch(`/toko-online/zona/${zoneId}`, {
            preserveScroll: true,
            onSuccess: () => setEditingZoneId(null),
        });
    };

    const handleDeleteZone = (zone) => {
        kasirSwal
            .fire({
                icon: 'warning',
                iconColor: '#DC2626',
                title: `Hapus Zona "${zone.name}"?`,
                text: 'Area pengantaran ini akan dihapus dari daftar pilihan pelanggan.',
                showCancelButton: true,
                confirmButtonText: 'Ya, Hapus',
                cancelButtonText: 'Batal',
                customClass: { confirmButton: 'kasirkopi-swal-danger' },
            })
            .then((res) => {
                if (res.isConfirmed) {
                    router.delete(`/toko-online/zona/${zone.id}`, { preserveScroll: true });
                }
            });
    };

    const handleDiscoverNearbyAreas = async () => {
        const lat = editingLocation ? locationForm.data.latitude : settings?.latitude;
        const lng = editingLocation ? locationForm.data.longitude : settings?.longitude;
        const radiusKm = editingLocation
            ? Number(locationForm.data.delivery_max_radius_km) || 5
            : Number(settings?.delivery_max_radius_km) || 5;

        if (lat === '' || lat === null || lat === undefined || lng === '' || lng === null || lng === undefined) {
            kasirSwal
                .fire({
                    icon: 'info',
                    iconColor: '#8B5A2B',
                    title: 'Tentukan Lokasi Kedai Dahulu',
                    text: 'Pasang titik lokasi asli kedai Anda di peta di atas agar sistem dapat mendeteksi desa/kelurahan nyata di sekitar kedai.',
                    confirmButtonText: 'Atur Lokasi Sekarang',
                    showCancelButton: true,
                    cancelButtonText: 'Nanti',
                })
                .then((res) => {
                    if (res.isConfirmed) {
                        handleStartEditLocation();
                    }
                });
            return;
        }

        setDiscoverLoading(true);
        setDiscoverError('');
        setDiscoveredAreas(null);

        try {
            const res = await fetch('/toko-online/zona/deteksi', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify({
                    latitude: Number(lat),
                    longitude: Number(lng),
                    radius_km: radiusKm,
                }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setDiscoverError(data?.message || 'Gagal mendeteksi area sekitar. Coba lagi beberapa saat.');
                return;
            }

            const list = Array.isArray(data?.areas) ? data.areas : [];
            setDiscoveredAreas(list);
            setSelectedAreaNames(list.filter((a) => !a.already_added).map((a) => a.name));

            if (list.length === 0) {
                setDiscoverError(
                    'Belum ditemukan nama kelurahan pada peta dalam radius tersebut. Anda dapat memperbesar radius atau menambah zona secara manual.',
                );
            }
        } catch {
            setDiscoverError('Gagal mendeteksi area sekitar. Periksa koneksi internet Anda lalu coba lagi.');
        } finally {
            setDiscoverLoading(false);
        }
    };

    const toggleDiscoveredArea = (name) => {
        setSelectedAreaNames((prev) =>
            prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name],
        );
    };

    const handleApplyDiscoveredAreas = () => {
        if (!discoveredAreas || selectedAreaNames.length === 0 || savingBulkZones) return;
        const chosen = discoveredAreas
            .filter((a) => selectedAreaNames.includes(a.name))
            .map((a) => ({
                name: a.name,
                fee: a.suggested_fee,
                distance_km: a.distance_km,
            }));

        setSavingBulkZones(true);
        router.post(
            '/toko-online/zona/simpan-banyak',
            { zones: chosen },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setDiscoveredAreas(null);
                    setSelectedAreaNames([]);
                },
                onFinish: () => setSavingBulkZones(false),
            },
        );
    };

    const handleToggleStoreStatus = (nextEnabled) => {
        if (!isOwner || togglingStatus) return;
        setTogglingStatus(true);
        router.patch(
            '/toko-online/status',
            { online_store_enabled: Boolean(nextEnabled) },
            {
                preserveScroll: true,
                onSuccess: () => {
                    settingsForm.setData('online_store_enabled', Boolean(nextEnabled));
                    kasirToast.fire({
                        icon: 'success',
                        title: nextEnabled ? 'Toko Online dibuka dan siap menerima pesanan' : 'Toko Online ditutup sementara',
                    });
                },
                onError: () => {
                    kasirToast.fire({ icon: 'error', title: 'Gagal memperbarui status toko online' });
                },
                onFinish: () => setTogglingStatus(false),
            },
        );
    };

    return (
        <AppLayout
            title={isOwner ? 'Toko Online & Antar' : 'Pesanan Antar'}
            breadcrumbLabel={isOwner ? 'Toko Online & Antar' : 'Pesanan Antar'}
            subtitle="Terima pesanan antar dari link katalog kedai Anda, atur lokasi radius & ongkos kirim, dan pantau status hingga selesai"
        >
            <Head title="Toko Online & Antar" />

            <div className="space-y-5">
                {/* BANNER LINK TOKO ONLINE & SAKELAR CEPAT 1-KLIK */}
                <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                    <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-start gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#EEDCC7] bg-[#FAF1E6] text-[#8B5A2B]">
                                <Store className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-[15.5px] font-extrabold text-[#1A110B]">
                                        Link Katalog Toko Online
                                    </h2>
                                    {settings?.online_store_enabled ? (
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-extrabold text-[#15803D]">
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                                            <span>Aktif Menerima Pesanan</span>
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                                            <span>Tutup Sementara</span>
                                        </span>
                                    )}
                                </div>
                                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                    <code className="rounded-lg border border-[#E8DDD0] bg-[#FCF9F5] px-3 py-1 text-[12.5px] font-bold text-[#4A3222]">
                                        {storeUrl}
                                    </code>
                                    <button
                                        type="button"
                                        onClick={handleCopyLink}
                                        className="compact-control inline-flex h-[34px] items-center gap-1.5 rounded-lg border border-[#DFD1C2] bg-white px-3 text-[12px] font-bold text-[#4A3222] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6]"
                                    >
                                        {copied ? (
                                            <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                                        ) : (
                                            <Copy className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                        )}
                                        <span>{copied ? 'Tersalin' : 'Salin Link'}</span>
                                    </button>
                                    <a
                                        href={storeUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="compact-control inline-flex h-[34px] items-center gap-1.5 rounded-lg bg-[#8B5A2B] px-3 text-[12px] font-bold text-white transition hover:bg-[#734821]"
                                    >
                                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Buka Toko</span>
                                    </a>
                                    {isOwner && (
                                        <button
                                            type="button"
                                            disabled={togglingStatus}
                                            onClick={() => handleToggleStoreStatus(!settings?.online_store_enabled)}
                                            className={`compact-control inline-flex h-[34px] items-center gap-1.5 rounded-lg border px-3 text-[12px] font-extrabold transition disabled:opacity-50 ${
                                                settings?.online_store_enabled
                                                    ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7]'
                                                    : 'border-[#15803D] bg-[#16A34A] text-white shadow-2xs hover:bg-[#15803D]'
                                            }`}
                                        >
                                            {togglingStatus ? (
                                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                            ) : (
                                                <Power className="h-3.5 w-3.5" aria-hidden="true" />
                                            )}
                                            <span>
                                                {settings?.online_store_enabled
                                                    ? 'Tutup Sementara'
                                                    : 'Aktifkan Toko'}
                                            </span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {isOwner && (
                            <div className="inline-flex shrink-0 rounded-xl border border-[#E5D9CA] bg-[#FAF6F0] p-1">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('orders')}
                                    className={`compact-control inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[12.5px] font-bold transition ${
                                        activeTab === 'orders'
                                            ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                            : 'text-[#5C4433] hover:text-[#1A110B]'
                                    }`}
                                >
                                    <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Pesanan Masuk</span>
                                    {activeTotal > 0 && (
                                        <span
                                            className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
                                                activeTab === 'orders'
                                                    ? 'bg-white text-[#8B5A2B]'
                                                    : 'bg-[#FEE2E2] text-[#B91C1C]'
                                            }`}
                                        >
                                            {activeTotal}
                                        </span>
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('settings')}
                                    className={`compact-control inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[12.5px] font-bold transition ${
                                        activeTab === 'settings'
                                            ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                            : 'text-[#5C4433] hover:text-[#1A110B]'
                                    }`}
                                >
                                    <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Pengaturan &amp; Ongkir</span>
                                </button>
                            </div>
                        )}
                    </div>

                    {isOwner && !settings?.online_store_enabled && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#FDE68A] bg-[#FFFBEB] px-5 py-2.5 text-[12px] font-semibold text-[#92400E]">
                            <span>
                                Toko Online sedang tutup sementara sehingga halaman katalog menampilkan pesan tutup bagi
                                pelanggan.
                            </span>
                            <button
                                type="button"
                                disabled={togglingStatus}
                                onClick={() => handleToggleStoreStatus(true)}
                                className="compact-control inline-flex h-[30px] shrink-0 items-center gap-1.5 rounded-lg bg-[#16A34A] px-3 text-[11.5px] font-extrabold text-white transition hover:bg-[#15803D] disabled:opacity-50"
                            >
                                <Power className="h-3 w-3" aria-hidden="true" />
                                <span>Aktifkan Sekarang</span>
                            </button>
                        </div>
                    )}
                </section>

                {/* TAB 1: PESANAN ANTAR MASUK */}
                {activeTab === 'orders' && (
                    <section className="space-y-4">
                        <div className="flex flex-wrap items-center gap-2">
                            {[
                                { key: 'active', label: 'Aktif', count: activeTotal },
                                { key: 'received', label: 'Diterima', count: counts.received },
                                { key: 'processing', label: 'Diproses', count: counts.processing },
                                { key: 'delivering', label: 'Diantar', count: counts.delivering },
                                { key: 'completed', label: 'Selesai', count: counts.completed },
                                { key: 'cancelled', label: 'Dibatalkan', count: counts.cancelled },
                            ].map((chip) => {
                                const selected = filters.status === chip.key;
                                return (
                                    <button
                                        key={chip.key}
                                        type="button"
                                        onClick={() => handleFilterStatus(chip.key)}
                                        className={`compact-control inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-[12.5px] font-bold transition ${
                                            selected
                                                ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white shadow-2xs'
                                                : 'border-[#E5D9CA] bg-white text-[#4A3222] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                                        }`}
                                    >
                                        <span>{chip.label}</span>
                                        <span
                                            className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
                                                selected ? 'bg-white/20 text-white' : 'bg-[#FAF1E6] text-[#8B5A2B]'
                                            }`}
                                        >
                                            {chip.count}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {orders.length === 0 ? (
                            <div className="rounded-2xl border border-[#E5D9CA] bg-white px-5 py-14 text-center shadow-2xs">
                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#EEDCC7] bg-[#FAF1E6] text-[#8B5A2B]">
                                    <Truck className="h-6 w-6" aria-hidden="true" />
                                </div>
                                <h3 className="mt-3 text-[15px] font-extrabold text-[#1A110B]">
                                    Belum ada pesanan antar pada status ini
                                </h3>
                                <p className="mx-auto mt-1 max-w-[440px] text-[12.5px] text-[#7A6250]">
                                    {settings?.online_store_enabled
                                        ? 'Bagikan link toko online Anda di WhatsApp atau bio media sosial agar pelanggan bisa langsung memesan.'
                                        : 'Aktifkan Toko Online agar pelanggan bisa langsung melihat menu dan mengirim pesanan antar.'}
                                </p>
                                {isOwner && !settings?.online_store_enabled && (
                                    <button
                                        type="button"
                                        disabled={togglingStatus}
                                        onClick={() => handleToggleStoreStatus(true)}
                                        className="mt-4 inline-flex h-[40px] items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 text-[12.5px] font-extrabold text-white shadow-2xs transition hover:bg-[#15803D] disabled:opacity-50"
                                    >
                                        <Power className="h-4 w-4" aria-hidden="true" />
                                        <span>Aktifkan Toko Online Sekarang</span>
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                {orders.map((order) => (
                                    <div
                                        key={order.id}
                                        className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs"
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-3 border-b border-[#EFE6DC] bg-[#FCF8F2] px-5 py-3.5">
                                                <div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-[14px] font-extrabold text-[#1A110B] tabular-nums">
                                                            {order.order_code}
                                                        </span>
                                                        <span
                                                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                                                                STATUS_BADGE[order.status] || STATUS_BADGE.received
                                                            }`}
                                                        >
                                                            {order.status_label}
                                                        </span>
                                                    </div>
                                                    <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] font-medium text-[#7A6250] tabular-nums">
                                                        <Clock className="h-3 w-3" aria-hidden="true" />
                                                        <span>{order.ordered_at_label}</span>
                                                    </div>
                                                </div>

                                                <div className="text-right">
                                                    <div className="text-[16px] font-extrabold text-[#8B5A2B] tabular-nums">
                                                        {formatRupiah(order.total_amount)}
                                                    </div>
                                                    <div className="text-[11px] font-bold text-[#6E5644]">
                                                        {order.payment_method_label}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="space-y-3 p-5 text-[12.5px]">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <div>
                                                        <div className="font-extrabold text-[#1A110B]">
                                                            {order.customer_name}
                                                        </div>
                                                        <div className="text-[#6E5644] tabular-nums">
                                                            {order.customer_phone}
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1.5">
                                                        {order.customer_maps_url && (
                                                            <a
                                                                href={order.customer_maps_url}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="compact-control inline-flex h-[32px] items-center gap-1 rounded-lg border border-[#DFD1C2] bg-[#FCF9F5] px-2.5 text-[11.5px] font-bold text-[#4A3222] transition hover:bg-[#FAF1E6]"
                                                            >
                                                                <Navigation className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                                                <span>Peta</span>
                                                            </a>
                                                        )}
                                                        {order.customer_wa_url && (
                                                            <a
                                                                href={order.customer_wa_url}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="compact-control inline-flex h-[32px] items-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 text-[11.5px] font-bold text-[#15803D] transition hover:bg-[#DCFCE7]"
                                                            >
                                                                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                                                <span>WhatsApp</span>
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex items-start gap-2 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-3">
                                                    <MapPin
                                                        className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5A2B]"
                                                        aria-hidden="true"
                                                    />
                                                    <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            {order.delivery_zone_name && (
                                                                <span className="rounded bg-[#FAF1E6] px-1.5 py-0.5 text-[10.5px] font-extrabold text-[#8B5A2B]">
                                                                    Zona: {order.delivery_zone_name}
                                                                </span>
                                                            )}
                                                            {order.delivery_distance_km != null && (
                                                                <span className="rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[10.5px] font-extrabold text-[#1D4ED8] tabular-nums">
                                                                    Jarak: {formatKm(order.delivery_distance_km)}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="mt-0.5 font-semibold text-[#2B1C14]">
                                                            {order.delivery_address}
                                                        </div>
                                                        {order.delivery_notes && (
                                                            <div className="mt-0.5 text-[11.5px] text-[#7A6250]">
                                                                Catatan: {order.delivery_notes}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5 border-t border-[#F0E7DC] pt-3">
                                                    {order.items.map((item) => (
                                                        <div
                                                            key={item.id}
                                                            className="flex items-start justify-between gap-2 tabular-nums"
                                                        >
                                                            <div className="min-w-0">
                                                                <span className="font-extrabold text-[#8B5A2B]">
                                                                    {item.qty}x
                                                                </span>{' '}
                                                                <span className="font-bold text-[#1A110B]">
                                                                    {item.name}
                                                                </span>
                                                                {item.notes && (
                                                                    <div className="text-[11px] text-[#7A6250]">
                                                                        Catatan: {item.notes}
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <span className="shrink-0 font-bold text-[#3C2B20]">
                                                                {formatRupiah(item.subtotal)}
                                                            </span>
                                                        </div>
                                                    ))}

                                                    <div className="space-y-1 border-t border-dashed border-[#E5D9CA] pt-2 text-[12px] text-[#6E5644] tabular-nums">
                                                        <div className="flex justify-between">
                                                            <span>Subtotal Menu</span>
                                                            <span className="font-semibold text-[#1A110B]">
                                                                {formatRupiah(order.subtotal_amount)}
                                                            </span>
                                                        </div>
                                                        <div className="flex justify-between">
                                                            <span>
                                                                Ongkos Kirim
                                                                {order.delivery_fee_mode === 'manual'
                                                                    ? ' (Manual WA)'
                                                                    : ''}
                                                            </span>
                                                            <span className="font-semibold text-[#1A110B]">
                                                                {order.delivery_fee === 0 &&
                                                                order.delivery_fee_mode === 'manual'
                                                                    ? 'Belum diisi'
                                                                    : formatRupiah(order.delivery_fee)}
                                                            </span>
                                                        </div>
                                                        {order.order_fee > 0 && (
                                                            <div className="flex justify-between">
                                                                <span>Biaya Order Online</span>
                                                                <span className="font-semibold text-[#1A110B]">
                                                                    {formatRupiah(order.order_fee)}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                {order.delivery_fee_mode === 'manual' &&
                                                    ['received', 'processing'].includes(order.status) && (
                                                        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#EEDCC7] bg-[#FAF6F0] px-3 py-2">
                                                            <label
                                                                htmlFor={`manual-fee-${order.id}`}
                                                                className="text-[11.5px] font-bold text-[#7C4E23]"
                                                            >
                                                                Isi Ongkir Disepakati:
                                                            </label>
                                                            <RupiahInput
                                                                id={`manual-fee-${order.id}`}
                                                                value={
                                                                    manualFeeDrafts[order.id] ??
                                                                    String(order.delivery_fee)
                                                                }
                                                                onChange={(val) =>
                                                                    setManualFeeDrafts((prev) => ({
                                                                        ...prev,
                                                                        [order.id]: val,
                                                                    }))
                                                                }
                                                                placeholder="5.000"
                                                                className="h-[34px] w-[135px] rounded-lg bg-white"
                                                                inputClassName="text-right text-[12.5px]"
                                                            />
                                                        </div>
                                                    )}

                                                {order.payment_proof_url && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setProofModalUrl(order.payment_proof_url)}
                                                        className="compact-control inline-flex items-center gap-1.5 rounded-lg border border-[#DFD1C2] bg-[#FCF9F5] px-3 py-1.5 text-[12px] font-bold text-[#8B5A2B] transition hover:bg-[#FAF1E6]"
                                                    >
                                                        <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                                                        <span>Lihat Bukti Pembayaran</span>
                                                    </button>
                                                )}

                                                {order.cancel_reason && (
                                                    <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px] font-semibold text-[#B91C1C]">
                                                        Alasan batal: {order.cancel_reason}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {!['completed', 'cancelled'].includes(order.status) && (
                                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-3">
                                                <button
                                                    type="button"
                                                    onClick={() => handleAdvanceOrder(order, 'cancelled')}
                                                    className="compact-control inline-flex h-[38px] items-center gap-1.5 rounded-xl border border-[#FECACA] bg-white px-3 text-[12px] font-bold text-[#B91C1C] transition hover:bg-[#FEF2F2]"
                                                >
                                                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                                    <span>Batalkan</span>
                                                </button>

                                                <div className="flex items-center gap-2">
                                                    {order.status === 'received' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleAdvanceOrder(order, 'processing')}
                                                            className="compact-control inline-flex h-[38px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-bold text-white shadow-2xs transition hover:bg-[#734821]"
                                                        >
                                                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                            <span>Terima &amp; Proses</span>
                                                        </button>
                                                    )}
                                                    {order.status === 'processing' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleAdvanceOrder(order, 'delivering')}
                                                            className="compact-control inline-flex h-[38px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-bold text-white shadow-2xs transition hover:bg-[#734821]"
                                                        >
                                                            <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                                                            <span>Antar Pesanan</span>
                                                        </button>
                                                    )}
                                                    {order.status === 'delivering' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleAdvanceOrder(order, 'completed')}
                                                            className="compact-control inline-flex h-[38px] items-center gap-1.5 rounded-xl bg-[#15803D] px-4 text-[12.5px] font-bold text-white shadow-2xs transition hover:bg-[#166534]"
                                                        >
                                                            <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                                            <span>Selesaikan Pesanan</span>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                )}

                {/* TAB 2: PENGATURAN TOKO ONLINE, PETA SATELIT & ZONA PENGANTARAN */}
                {isOwner && activeTab === 'settings' && (
                    <div className="space-y-5">
                        {/* BARIS 1 (LEBAR PENUH 12/12): PETA SATELIT LOKASI ASLI KEDAI & RADIUS JANGKAUAN */}
                        <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                            <div
                                className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 ${
                                    editingLocation || !hasSavedCoords
                                        ? 'border-[#E6CFAF] bg-[#FAF1E6]'
                                        : 'border-[#EFE6DC] bg-[#FCF8F2]'
                                }`}
                            >
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="text-[15.5px] font-extrabold text-[#1A110B]">
                                            Lokasi Asli Kedai di Peta Satelit &amp; Radius Jangkauan
                                        </h3>
                                        {hasSavedCoords && !editingLocation ? (
                                            <span className="rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-extrabold text-[#15803D] tabular-nums">
                                                Tersimpan · Radius {formatKm(settings.delivery_max_radius_km)}
                                            </span>
                                        ) : (
                                            <span className="rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                                                {hasSavedCoords ? 'Mode Edit Lokasi' : 'Belum Disimpan'}
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-0.5 text-[12px] font-medium text-[#6E5644]">
                                        Filter provinsi, cari desa/kelurahan, atau geser pin di peta satelit untuk
                                        mengatur jangkauan antar
                                    </p>
                                </div>

                                {!editingLocation && hasSavedCoords ? (
                                    <button
                                        type="button"
                                        onClick={handleStartEditLocation}
                                        className="compact-control inline-flex h-[38px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-bold text-white shadow-2xs transition hover:bg-[#734821]"
                                    >
                                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Ubah Lokasi &amp; Radius</span>
                                    </button>
                                ) : (
                                    hasSavedCoords && (
                                        <button
                                            type="button"
                                            onClick={handleCancelEditLocation}
                                            className="compact-control inline-flex h-[38px] items-center gap-1 rounded-xl border border-[#DECBB6] bg-white px-3.5 text-[12px] font-bold text-[#5C4433] transition hover:bg-[#FCF9F5]"
                                        >
                                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>Batal</span>
                                        </button>
                                    )
                                )}
                            </div>

                            {!editingLocation && hasSavedCoords ? (
                                <div className="p-5">
                                    <LocationMapPicker
                                        key="view-location-map"
                                        layout="split"
                                        defaultMapStyle="satellite"
                                        latitude={settings.latitude}
                                        longitude={settings.longitude}
                                        radiusKm={settings.delivery_max_radius_km}
                                        reverseEndpoint="/toko-online/alamat-koordinat"
                                        readonly
                                        heightClass="h-[320px]"
                                        pinLabel="Lokasi Kedai"
                                        extraControls={
                                            <div className="space-y-3">
                                                <div className="grid grid-cols-2 gap-2.5">
                                                    <div className="rounded-xl border border-[#EAE0D5] bg-white p-3">
                                                        <div className="text-[11px] font-bold text-[#7A6250]">
                                                            Radius Aktif
                                                        </div>
                                                        <div className="mt-1 text-[16px] font-extrabold text-[#8B5A2B] tabular-nums">
                                                            {formatKm(settings.delivery_max_radius_km)}
                                                        </div>
                                                    </div>
                                                    <div className="rounded-xl border border-[#EAE0D5] bg-white p-3">
                                                        <div className="text-[11px] font-bold text-[#7A6250]">
                                                            Area Tersimpan
                                                        </div>
                                                        <div className="mt-1 text-[16px] font-extrabold text-[#1A110B] tabular-nums">
                                                            {zones.length} area
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-3 text-[12px] text-[#5C4433]">
                                                    <div className="text-[10.5px] font-extrabold tracking-wide text-[#8E7663] uppercase">
                                                        Mode Ongkir Aktif
                                                    </div>
                                                    <div className="mt-0.5 font-extrabold text-[#1A110B]">
                                                        {DELIVERY_MODE_META[settings?.delivery_fee_mode]?.label ||
                                                            'Tarif Tetap'}
                                                    </div>
                                                    {settings?.delivery_fee_mode === 'distance' && (
                                                        <div className="mt-0.5 text-[11.5px] font-semibold text-[#7C4E23] tabular-nums">
                                                            Dasar {formatRupiah(settings.delivery_base_fee)} +{' '}
                                                            {formatRupiah(settings.delivery_per_km_fee)}/km
                                                        </div>
                                                    )}
                                                </div>

                                                <p className="text-[11.5px] leading-relaxed text-[#6E5644]">
                                                    Gunakan tombol <strong>Satelit</strong> atau <strong>Peta</strong> di
                                                    pojok kanan atas peta untuk melihat kondisi bangunan dan jalan di
                                                    sekitar kedai.
                                                </p>
                                            </div>
                                        }
                                        footerActions={
                                            <div className="flex flex-wrap gap-2">
                                                <button
                                                    type="button"
                                                    onClick={handleStartEditLocation}
                                                    className="compact-control inline-flex h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-extrabold text-white shadow-2xs transition hover:bg-[#734821]"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                    <span>Ubah Titik &amp; Radius</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={handleDiscoverNearbyAreas}
                                                    disabled={discoverLoading}
                                                    className="compact-control inline-flex h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#8B5A2B] bg-white px-3.5 text-[12px] font-extrabold text-[#8B5A2B] transition hover:bg-[#FAF1E6] disabled:opacity-50"
                                                >
                                                    {discoverLoading ? (
                                                        <Loader2
                                                            className="h-3.5 w-3.5 animate-spin"
                                                            aria-hidden="true"
                                                        />
                                                    ) : (
                                                        <Radar className="h-3.5 w-3.5" aria-hidden="true" />
                                                    )}
                                                    <span>Deteksi Area</span>
                                                </button>
                                            </div>
                                        }
                                    />
                                </div>
                            ) : (
                                <form onSubmit={handleSaveLocation} className="p-5">
                                    <LocationMapPicker
                                        key="edit-location-map"
                                        layout="split"
                                        defaultMapStyle="satellite"
                                        latitude={locationForm.data.latitude}
                                        longitude={locationForm.data.longitude}
                                        radiusKm={locationForm.data.delivery_max_radius_km}
                                        searchEndpoint="/toko-online/cari-lokasi"
                                        reverseEndpoint="/toko-online/alamat-koordinat"
                                        heightClass="h-[340px]"
                                        pinLabel="Lokasi Kedai"
                                        onChange={({ latitude, longitude }) => {
                                            locationForm.setData((prev) => ({
                                                ...prev,
                                                latitude,
                                                longitude,
                                            }));
                                        }}
                                        extraControls={
                                            <div className="space-y-3">
                                                {locationForm.errors.latitude && (
                                                    <p className="text-[12px] font-semibold text-[#B91C1C]">
                                                        {locationForm.errors.latitude}
                                                    </p>
                                                )}

                                                {/* Kontrol Radius Cepat & Bebas */}
                                                <div className="space-y-2.5 rounded-xl border border-[#EAE0D5] bg-white p-3.5">
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <label
                                                            htmlFor="map_max_radius"
                                                            className="text-[12px] font-extrabold text-[#3C2B20]"
                                                        >
                                                            Radius Jangkauan Pengantaran
                                                        </label>
                                                        <div className="inline-flex items-center gap-1.5">
                                                            <input
                                                                id="map_max_radius"
                                                                type="number"
                                                                step="0.5"
                                                                min="0.5"
                                                                max="50"
                                                                value={locationForm.data.delivery_max_radius_km}
                                                                onChange={(e) =>
                                                                    locationForm.setData(
                                                                        'delivery_max_radius_km',
                                                                        e.target.value,
                                                                    )
                                                                }
                                                                className="h-[34px] w-[72px] rounded-lg border border-[#DFD1C2] bg-[#FCF9F5] px-2.5 text-right text-[12.5px] font-extrabold text-[#1A110B] tabular-nums focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                                            />
                                                            <span className="text-[12px] font-bold text-[#6E5644]">
                                                                km
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-6 gap-1.5">
                                                        {RADIUS_PRESETS.map((km) => {
                                                            const selected =
                                                                Number(locationForm.data.delivery_max_radius_km) ===
                                                                km;
                                                            return (
                                                                <button
                                                                    key={km}
                                                                    type="button"
                                                                    onClick={() =>
                                                                        locationForm.setData(
                                                                            'delivery_max_radius_km',
                                                                            String(km),
                                                                        )
                                                                    }
                                                                    className={`compact-control rounded-lg border py-1.5 text-center text-[11.5px] font-bold tabular-nums transition ${
                                                                        selected
                                                                            ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white'
                                                                            : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                                                                    }`}
                                                                >
                                                                    {km} km
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>
                                        }
                                        footerActions={
                                            <div className="flex items-center justify-end gap-2">
                                                {hasSavedCoords && (
                                                    <button
                                                        type="button"
                                                        onClick={handleCancelEditLocation}
                                                        className="compact-control h-[42px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[12.5px] font-bold text-[#5C4433] transition hover:bg-[#FAF6F0]"
                                                    >
                                                        Batal
                                                    </button>
                                                )}
                                                <button
                                                    type="submit"
                                                    disabled={
                                                        locationForm.processing ||
                                                        locationForm.data.latitude === '' ||
                                                        locationForm.data.latitude === null
                                                    }
                                                    className="compact-control inline-flex h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-extrabold text-white shadow-2xs transition hover:bg-[#734821] disabled:cursor-not-allowed disabled:opacity-45"
                                                >
                                                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                                                    <span>
                                                        {locationForm.processing
                                                            ? 'Menyimpan...'
                                                            : 'Simpan Lokasi & Radius'}
                                                    </span>
                                                </button>
                                            </div>
                                        }
                                    />
                                </form>
                            )}
                        </section>

                        {/* BARIS 2 (SEJAJAR 6/12 & 6/12, HEADER & TINGGI SIMETRIS) */}
                        <div
                            className={`grid grid-cols-1 gap-5 xl:grid-cols-12 ${
                                editingSettings ? 'items-start' : 'items-stretch'
                            }`}
                        >
                            {/* KOLOM KIRI (6/12): PENGATURAN TOKO & PENGANTARAN */}
                            <section className="flex flex-col overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs xl:col-span-6">
                                <div
                                    className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 ${
                                        editingSettings
                                            ? 'border-[#E6CFAF] bg-[#FAF1E6]'
                                            : 'border-[#EFE6DC] bg-[#FCF8F2]'
                                    }`}
                                >
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-[15.5px] font-extrabold text-[#1A110B]">
                                                {editingSettings
                                                    ? 'Ubah Pengaturan Toko & Pengantaran'
                                                    : 'Pengaturan Toko & Pengantaran'}
                                            </h3>
                                            {editingSettings && (
                                                <span className="rounded-full bg-[#8B5A2B] px-2.5 py-0.5 text-[10.5px] font-extrabold text-white">
                                                    Mode Edit
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-0.5 text-[12px] font-medium text-[#6E5644]">
                                            {editingSettings
                                                ? 'Sesuaikan status toko, tarif ongkir, dan metode pembayaran'
                                                : 'Ringkasan pengaturan toko online yang sedang berlaku'}
                                        </p>
                                    </div>

                                    {!editingSettings ? (
                                        <button
                                            type="button"
                                            onClick={handleStartEditSettings}
                                            className="compact-control inline-flex h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-bold text-white shadow-2xs transition hover:bg-[#734821]"
                                        >
                                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>Ubah Pengaturan</span>
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={handleCancelEditSettings}
                                            className="compact-control inline-flex h-[38px] shrink-0 items-center gap-1 rounded-xl border border-[#DECBB6] bg-white px-3.5 text-[12px] font-bold text-[#5C4433] transition hover:bg-[#FCF9F5]"
                                        >
                                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>Batal</span>
                                        </button>
                                    )}
                                </div>

                                {/* MODE RINGKASAN RAPI (TERSTRUKTUR & BERSIH) */}
                                {!editingSettings ? (
                                    <div className="flex flex-1 flex-col justify-between p-5">
                                        <div className="divide-y divide-[#F0E7DC] rounded-xl border border-[#EFE6DC] bg-[#FCF9F5]/60">
                                            <div className="flex items-center justify-between gap-4 px-4 py-3">
                                                <div className="flex items-center gap-2.5 text-[12.5px] font-bold text-[#6E5644]">
                                                    <Store className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                                    <span>Status Toko Online</span>
                                                </div>
                                                <span
                                                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-extrabold ${
                                                        settings?.online_store_enabled
                                                            ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                                                            : 'border-[#E5D9CA] bg-white text-[#6E5644]'
                                                    }`}
                                                >
                                                    <span
                                                        className={`h-2 w-2 rounded-full ${
                                                            settings?.online_store_enabled
                                                                ? 'bg-[#16A34A]'
                                                                : 'bg-[#94A3B8]'
                                                        }`}
                                                    />
                                                    <span>
                                                        {settings?.online_store_enabled
                                                            ? 'Aktif (Buka)'
                                                            : 'Nonaktif (Tutup)'}
                                                    </span>
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between gap-4 px-4 py-3">
                                                <div className="flex items-center gap-2.5 text-[12.5px] font-bold text-[#6E5644]">
                                                    <MessageCircle
                                                        className="h-4 w-4 text-[#8B5A2B]"
                                                        aria-hidden="true"
                                                    />
                                                    <span>WhatsApp Kedai</span>
                                                </div>
                                                <span className="text-[13px] font-extrabold text-[#1A110B] tabular-nums">
                                                    {settings?.online_store_whatsapp || 'Belum diisi'}
                                                </span>
                                            </div>

                                            <div className="flex items-start justify-between gap-4 px-4 py-3">
                                                <div className="flex items-center gap-2.5 text-[12.5px] font-bold text-[#6E5644]">
                                                    <Truck className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                                    <span>Mode Ongkos Kirim</span>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-[13px] font-extrabold text-[#1A110B]">
                                                        {DELIVERY_MODE_META[settings?.delivery_fee_mode]?.label ||
                                                            'Tarif Tetap'}
                                                    </div>
                                                    <div className="mt-0.5 text-[11.5px] font-semibold text-[#7C4E23] tabular-nums">
                                                        {settings?.delivery_fee_mode === 'distance'
                                                            ? `Dasar ${formatRupiah(settings.delivery_base_fee)} + ${formatRupiah(settings.delivery_per_km_fee)}/km (Maks. ${formatKm(settings.delivery_max_radius_km)})`
                                                            : settings?.delivery_fee_mode === 'flat'
                                                              ? `${formatRupiah(settings.delivery_flat_fee)} semua alamat`
                                                              : settings?.delivery_fee_mode === 'zone'
                                                                ? `${zones.length} area terdaftar`
                                                                : 'Konfirmasi lewat WhatsApp'}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-start justify-between gap-4 px-4 py-3">
                                                <div className="flex items-center gap-2.5 text-[12.5px] font-bold text-[#6E5644]">
                                                    <Tag className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                                    <span>Gratis Ongkir &amp; Biaya Order</span>
                                                </div>
                                                <div className="text-right tabular-nums">
                                                    <div className="text-[12.5px] font-extrabold text-[#1A110B]">
                                                        {settings?.free_delivery_min_order
                                                            ? `Gratis min. ${formatRupiah(settings.free_delivery_min_order)}`
                                                            : 'Gratis ongkir tidak aktif'}
                                                    </div>
                                                    <div className="mt-0.5 text-[11.5px] font-semibold text-[#6E5644]">
                                                        Biaya order:{' '}
                                                        {settings?.online_order_fee_type === 'nominal'
                                                            ? formatRupiah(settings.online_order_fee_value)
                                                            : settings?.online_order_fee_type === 'percent'
                                                              ? `${settings.online_order_fee_value}%`
                                                              : 'Tidak ada'}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                                                <div className="flex items-center gap-2.5 text-[12.5px] font-bold text-[#6E5644]">
                                                    <CreditCard
                                                        className="h-4 w-4 text-[#8B5A2B]"
                                                        aria-hidden="true"
                                                    />
                                                    <span>Pembayaran Aktif</span>
                                                </div>
                                                <div className="flex flex-wrap justify-end gap-1.5">
                                                    {settings?.online_allow_cod && (
                                                        <span className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11.5px] font-bold text-[#15803D]">
                                                            COD
                                                        </span>
                                                    )}
                                                    {settings?.online_allow_transfer && (
                                                        <span className="rounded-lg border border-[#DBEAFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[11.5px] font-bold text-[#1D4ED8]">
                                                            Transfer ({settings.active_accounts_count})
                                                        </span>
                                                    )}
                                                    {settings?.online_allow_qris && (
                                                        <span className="rounded-lg border border-[#EEDCC7] bg-[#FAF1E6] px-2.5 py-0.5 text-[11.5px] font-bold text-[#8B5A2B]">
                                                            QRIS Statis
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {settings?.online_store_description && (
                                            <div className="mt-3 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] px-4 py-2.5 text-[12px] text-[#5C4433]">
                                                Info kedai: <strong>{settings.online_store_description}</strong>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    /* MODE UBAH (EDIT FORM) */
                                    <form onSubmit={handleSaveSettings} className="space-y-5 p-5">
                                        {Object.keys(settingsForm.errors).length > 0 && (
                                            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[12.5px] font-semibold text-[#B91C1C]">
                                                {Object.values(settingsForm.errors)[0]}
                                            </div>
                                        )}

                                        {/* Sakelar Status Toko dengan Kontras Tegas */}
                                        <div className="flex items-center justify-between gap-4 rounded-xl border border-[#DECBB6] bg-[#FCF8F2] p-4">
                                            <div>
                                                <div className="text-[14px] font-extrabold text-[#1A110B]">
                                                    Aktifkan Toko Online Kedai
                                                </div>
                                                <p className="mt-0.5 text-[12px] text-[#6E5644]">
                                                    Saat aktif, pelanggan bisa membuka link katalog dan mengirim pesanan
                                                    antar.
                                                </p>
                                            </div>

                                            <div className="flex shrink-0 items-center gap-2.5">
                                                <span
                                                    className={`text-[12px] font-extrabold ${
                                                        settingsForm.data.online_store_enabled
                                                            ? 'text-[#15803D]'
                                                            : 'text-[#64748B]'
                                                    }`}
                                                >
                                                    {settingsForm.data.online_store_enabled ? 'Aktif' : 'Nonaktif'}
                                                </span>
                                                <button
                                                    type="button"
                                                    role="switch"
                                                    aria-checked={settingsForm.data.online_store_enabled}
                                                    onClick={() =>
                                                        settingsForm.setData(
                                                            'online_store_enabled',
                                                            !settingsForm.data.online_store_enabled,
                                                        )
                                                    }
                                                    className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full border transition ${
                                                        settingsForm.data.online_store_enabled
                                                            ? 'border-[#15803D] bg-[#16A34A]'
                                                            : 'border-[#94A3B8] bg-[#CBD5E1]'
                                                    }`}
                                                >
                                                    <span
                                                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition ${
                                                            settingsForm.data.online_store_enabled
                                                                ? 'translate-x-6'
                                                                : 'translate-x-1'
                                                        }`}
                                                    />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Slug & WhatsApp */}
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <div>
                                                <label
                                                    htmlFor="store_slug"
                                                    className="block text-[12.5px] font-bold text-[#3C2B20]"
                                                >
                                                    Alamat Link Outlet
                                                </label>
                                                <div className="mt-1.5 flex items-center rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] focus-within:border-[#8B5A2B] focus-within:bg-white">
                                                    <span className="pl-3 text-[12.5px] font-bold text-[#8E7663]">
                                                        /
                                                    </span>
                                                    <input
                                                        id="store_slug"
                                                        type="text"
                                                        value={settingsForm.data.slug}
                                                        onChange={(e) => settingsForm.setData('slug', e.target.value)}
                                                        className="h-[42px] w-full bg-transparent px-1.5 text-[13px] font-bold text-[#1A110B] focus:outline-none"
                                                    />
                                                </div>
                                                {settingsForm.errors.slug && (
                                                    <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">
                                                        {settingsForm.errors.slug}
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <label
                                                    htmlFor="store_wa"
                                                    className="block text-[12.5px] font-bold text-[#3C2B20]"
                                                >
                                                    WhatsApp Kedai (Untuk Pelanggan)
                                                </label>
                                                <input
                                                    id="store_wa"
                                                    type="text"
                                                    value={settingsForm.data.online_store_whatsapp}
                                                    onChange={(e) =>
                                                        settingsForm.setData('online_store_whatsapp', e.target.value)
                                                    }
                                                    placeholder="Contoh: 081234567890"
                                                    className="mt-1.5 h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3.5 text-[13px] font-bold text-[#1A110B] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="store_desc"
                                                className="block text-[12.5px] font-bold text-[#3C2B20]"
                                            >
                                                Info Singkat / Jam Pengantaran
                                            </label>
                                            <input
                                                id="store_desc"
                                                type="text"
                                                maxLength={255}
                                                value={settingsForm.data.online_store_description}
                                                onChange={(e) =>
                                                    settingsForm.setData('online_store_description', e.target.value)
                                                }
                                                placeholder="Contoh: Buka setiap hari 08.00 - 22.00 WIB · Pesanan diantar maksimal 30 menit"
                                                className="mt-1.5 h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3.5 text-[13px] font-medium text-[#1A110B] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                            />
                                        </div>

                                        {/* Mode Ongkos Kirim (4 Pilihan) */}
                                        <div className="border-t border-[#EFE6DC] pt-4">
                                            <div className="mb-2.5 text-[13px] font-extrabold text-[#1A110B]">
                                                Mode Perhitungan Ongkos Kirim
                                            </div>
                                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                                {[
                                                    {
                                                        key: 'distance',
                                                        label: 'Per Jarak / Radius',
                                                        desc: 'Hitung otomatis dari lokasi asli kedai',
                                                    },
                                                    {
                                                        key: 'zone',
                                                        label: 'Per Zona / Area',
                                                        desc: 'Pilih daftar kelurahan atau desa',
                                                    },
                                                    {
                                                        key: 'flat',
                                                        label: 'Tarif Tetap',
                                                        desc: '1 ongkir untuk semua alamat',
                                                    },
                                                    {
                                                        key: 'manual',
                                                        label: 'Manual via WhatsApp',
                                                        desc: 'Ongkir disepakati lewat chat',
                                                    },
                                                ].map((mode) => {
                                                    const active = settingsForm.data.delivery_fee_mode === mode.key;
                                                    return (
                                                        <button
                                                            key={mode.key}
                                                            type="button"
                                                            onClick={() =>
                                                                settingsForm.setData('delivery_fee_mode', mode.key)
                                                            }
                                                            className={`rounded-xl border p-3 text-left transition ${
                                                                active
                                                                    ? 'border-[#8B5A2B] bg-[#FAF1E6] ring-1 ring-[#8B5A2B]'
                                                                    : 'border-[#E5D9CA] bg-[#FCF9F5] hover:bg-white'
                                                            }`}
                                                        >
                                                            <div className="text-[13px] font-extrabold text-[#1A110B]">
                                                                {mode.label}
                                                            </div>
                                                            <div className="mt-0.5 text-[11.5px] text-[#7A6250]">
                                                                {mode.desc}
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            {/* Input Tarif sesuai Mode */}
                                            {settingsForm.data.delivery_fee_mode === 'distance' && (
                                                <div className="mt-3.5 space-y-3 rounded-xl border border-[#EEDCC7] bg-[#FAF6F0] p-3.5">
                                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                                        <div>
                                                            <label
                                                                htmlFor="base_fee"
                                                                className="block text-[12px] font-bold text-[#3C2B20]"
                                                            >
                                                                Tarif Dasar
                                                            </label>
                                                            <RupiahInput
                                                                id="base_fee"
                                                                value={settingsForm.data.delivery_base_fee}
                                                                onChange={(val) =>
                                                                    settingsForm.setData('delivery_base_fee', val)
                                                                }
                                                                placeholder="3.000"
                                                                className="mt-1 h-[40px] w-full bg-white"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label
                                                                htmlFor="per_km_fee"
                                                                className="block text-[12px] font-bold text-[#3C2B20]"
                                                            >
                                                                Tarif Tambahan per Km
                                                            </label>
                                                            <RupiahInput
                                                                id="per_km_fee"
                                                                value={settingsForm.data.delivery_per_km_fee}
                                                                onChange={(val) =>
                                                                    settingsForm.setData('delivery_per_km_fee', val)
                                                                }
                                                                placeholder="2.000"
                                                                className="mt-1 h-[40px] w-full bg-white"
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="text-[11.5px] font-semibold text-[#7C4E23] tabular-nums">
                                                        Simulasi jarak 3 km ={' '}
                                                        <strong>{formatRupiah(sample3KmFee)}</strong> (dibulatkan rapi
                                                        ke Rp500 terdekat).
                                                    </div>
                                                </div>
                                            )}

                                            <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                                {settingsForm.data.delivery_fee_mode === 'flat' && (
                                                    <div>
                                                        <label
                                                            htmlFor="flat_fee"
                                                            className="block text-[12.5px] font-bold text-[#3C2B20]"
                                                        >
                                                            Tarif Ongkir Tetap
                                                        </label>
                                                        <RupiahInput
                                                            id="flat_fee"
                                                            value={settingsForm.data.delivery_flat_fee}
                                                            onChange={(val) =>
                                                                settingsForm.setData('delivery_flat_fee', val)
                                                            }
                                                            placeholder="5.000"
                                                            className="mt-1.5 h-[42px] w-full"
                                                            inputClassName="text-[13.5px]"
                                                        />
                                                    </div>
                                                )}

                                                {settingsForm.data.delivery_fee_mode !== 'manual' && (
                                                    <div>
                                                        <label
                                                            htmlFor="free_min"
                                                            className="block text-[12.5px] font-bold text-[#3C2B20]"
                                                        >
                                                            Gratis Ongkir Min. Belanja (Opsional)
                                                        </label>
                                                        <RupiahInput
                                                            id="free_min"
                                                            allowEmpty
                                                            placeholder="50.000"
                                                            value={settingsForm.data.free_delivery_min_order}
                                                            onChange={(val) =>
                                                                settingsForm.setData('free_delivery_min_order', val)
                                                            }
                                                            className="mt-1.5 h-[42px] w-full"
                                                            inputClassName="text-[13.5px]"
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Biaya Order Online */}
                                        <div className="border-t border-[#EFE6DC] pt-4">
                                            <div className="mb-2 text-[13px] font-extrabold text-[#1A110B]">
                                                Biaya Order Online{' '}
                                                <span className="font-medium text-[#7A6250]">(Opsional)</span>
                                            </div>
                                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                                <select
                                                    value={settingsForm.data.online_order_fee_type}
                                                    onChange={(e) =>
                                                        settingsForm.setData('online_order_fee_type', e.target.value)
                                                    }
                                                    className="h-[42px] rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3.5 text-[13px] font-bold text-[#1A110B] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                                >
                                                    <option value="none">Tidak Ada Biaya Order</option>
                                                    <option value="nominal">Nominal Tetap (Rp)</option>
                                                    <option value="percent">Persentase (%)</option>
                                                </select>

                                                {settingsForm.data.online_order_fee_type === 'nominal' && (
                                                    <RupiahInput
                                                        value={settingsForm.data.online_order_fee_value}
                                                        onChange={(val) =>
                                                            settingsForm.setData('online_order_fee_value', val)
                                                        }
                                                        placeholder="3.000"
                                                        className="h-[42px] w-full"
                                                        inputClassName="text-[13.5px]"
                                                    />
                                                )}

                                                {settingsForm.data.online_order_fee_type === 'percent' && (
                                                    <div className="flex h-[42px] items-center overflow-hidden rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] focus-within:border-[#8B5A2B] focus-within:bg-white">
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max="50"
                                                            value={settingsForm.data.online_order_fee_value}
                                                            onChange={(e) =>
                                                                settingsForm.setData(
                                                                    'online_order_fee_value',
                                                                    e.target.value,
                                                                )
                                                            }
                                                            placeholder="Contoh: 5"
                                                            className="h-full w-full bg-transparent px-3.5 text-[13.5px] font-bold text-[#1A110B] tabular-nums focus:outline-none"
                                                        />
                                                        <span className="pr-3.5 text-[13px] font-extrabold text-[#7A6250]">
                                                            %
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Metode Pembayaran */}
                                        <div className="border-t border-[#EFE6DC] pt-4">
                                            <div className="mb-2.5 text-[13px] font-extrabold text-[#1A110B]">
                                                Metode Pembayaran Pesanan Online
                                            </div>
                                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                                                {[
                                                    { key: 'online_allow_cod', label: 'Bayar di Tempat (COD)' },
                                                    {
                                                        key: 'online_allow_transfer',
                                                        label: `Transfer (${settings?.active_accounts_count || 0} rekening)`,
                                                    },
                                                    {
                                                        key: 'online_allow_qris',
                                                        label: settings?.has_qris_image
                                                            ? 'QRIS Statis (Siap)'
                                                            : 'QRIS (Belum unggah)',
                                                    },
                                                ].map((pm) => (
                                                    <label
                                                        key={pm.key}
                                                        className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5D9CA] bg-[#FCF9F5] px-3 py-2.5 text-[12.5px] font-bold text-[#2B1C14]"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={Boolean(settingsForm.data[pm.key])}
                                                            onChange={(e) =>
                                                                settingsForm.setData(pm.key, e.target.checked)
                                                            }
                                                            className="h-4 w-4 accent-[#8B5A2B]"
                                                        />
                                                        <span>{pm.label}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-end gap-2.5 border-t border-[#EFE6DC] pt-4">
                                            <button
                                                type="button"
                                                onClick={handleCancelEditSettings}
                                                className="touch-target h-[44px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#5C4433] transition hover:bg-[#FAF6F0]"
                                            >
                                                Batal
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={settingsForm.processing}
                                                className="touch-target inline-flex h-[44px] items-center gap-2 rounded-xl bg-[#8B5A2B] px-5 text-[13.5px] font-extrabold text-white shadow-sm transition hover:bg-[#734821] disabled:opacity-50"
                                            >
                                                <Save className="h-4 w-4" aria-hidden="true" />
                                                <span>
                                                    {settingsForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                                </span>
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </section>

                            {/* KOLOM KANAN (6/12): DAFTAR ZONA / AREA PENGANTARAN (HEADER SIMETRIS) */}
                            <section
                                className={`flex flex-col overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs xl:col-span-6 ${
                                    editingSettings ? 'xl:sticky xl:top-5' : ''
                                }`}
                            >
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE6DC] bg-[#FCF8F2] px-5 py-4">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-[15.5px] font-extrabold text-[#1A110B]">
                                                Daftar Zona / Area Pengantaran
                                            </h3>
                                            <span className="rounded-full border border-[#EEDCC7] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#8B5A2B] tabular-nums">
                                                {zones.length} area
                                            </span>
                                        </div>
                                        <p className="mt-0.5 text-[12px] font-medium text-[#6E5644]">
                                            Deteksi otomatis radius{' '}
                                            <strong className="text-[#8B5A2B] tabular-nums">
                                                {formatKm(
                                                    editingLocation
                                                        ? locationForm.data.delivery_max_radius_km
                                                        : settings?.delivery_max_radius_km,
                                                )}
                                            </strong>{' '}
                                            atau kelola manual
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleDiscoverNearbyAreas}
                                        disabled={discoverLoading}
                                        className="compact-control inline-flex h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-bold text-white shadow-2xs transition hover:bg-[#734821] disabled:opacity-50"
                                    >
                                        {discoverLoading ? (
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                        ) : (
                                            <Radar className="h-3.5 w-3.5" aria-hidden="true" />
                                        )}
                                        <span>{discoverLoading ? 'Mendeteksi...' : 'Deteksi Area Sekitar'}</span>
                                    </button>
                                </div>

                                <div className="flex flex-1 flex-col space-y-3.5 p-5">
                                    {/* Pesan / Hasil Deteksi Area Sekitar */}
                                    {discoverError && (
                                        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-[12px] font-semibold text-[#92400E]">
                                            {discoverError}
                                        </div>
                                    )}

                                    {discoveredAreas && discoveredAreas.length > 0 && (
                                        <div className="space-y-2.5 rounded-xl border border-[#EEDCC7] bg-[#FAF6F0] p-3.5">
                                            <div className="flex items-center justify-between text-[12px] font-extrabold text-[#4A3222]">
                                                <span>Ditemukan {discoveredAreas.length} area nyata:</span>
                                                <button
                                                    type="button"
                                                    onClick={() => setDiscoveredAreas(null)}
                                                    className="text-[#8E7663] hover:text-[#1A110B]"
                                                >
                                                    Tutup
                                                </button>
                                            </div>

                                            <div className="max-h-[180px] space-y-1.5 overflow-y-auto pr-1">
                                                {discoveredAreas.map((area) => {
                                                    const checked = selectedAreaNames.includes(area.name);
                                                    return (
                                                        <label
                                                            key={area.name}
                                                            className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-[12px] ${
                                                                area.already_added
                                                                    ? 'border-[#EFE6DC] bg-white/60 opacity-60'
                                                                    : checked
                                                                      ? 'border-[#8B5A2B] bg-white'
                                                                      : 'border-[#E8DDD0] bg-white/80'
                                                            }`}
                                                        >
                                                            <span className="flex min-w-0 items-center gap-2">
                                                                <input
                                                                    type="checkbox"
                                                                    disabled={area.already_added}
                                                                    checked={checked}
                                                                    onChange={() => toggleDiscoveredArea(area.name)}
                                                                    className="h-4 w-4 accent-[#8B5A2B]"
                                                                />
                                                                <span className="truncate font-bold text-[#1A110B]">
                                                                    {area.name}
                                                                </span>
                                                            </span>
                                                            <span className="shrink-0 text-[11.5px] font-bold text-[#7A6250] tabular-nums">
                                                                {formatKm(area.distance_km)} ·{' '}
                                                                <strong className="text-[#8B5A2B]">
                                                                    {formatRupiah(area.suggested_fee)}
                                                                </strong>
                                                            </span>
                                                        </label>
                                                    );
                                                })}
                                            </div>

                                            <button
                                                type="button"
                                                disabled={selectedAreaNames.length === 0 || savingBulkZones}
                                                onClick={handleApplyDiscoveredAreas}
                                                className="compact-control inline-flex h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-4 text-[12.5px] font-extrabold text-white transition hover:bg-[#166534] disabled:opacity-45"
                                            >
                                                <Plus className="h-4 w-4" aria-hidden="true" />
                                                <span>
                                                    {savingBulkZones
                                                        ? 'Menambahkan...'
                                                        : `Tambahkan ${selectedAreaNames.length} Area Terpilih`}
                                                </span>
                                            </button>
                                        </div>
                                    )}

                                    {/* Form Tambah Zona Manual Ringkas */}
                                    <form
                                        onSubmit={handleAddZone}
                                        className="flex flex-col gap-2 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-2.5 sm:flex-row"
                                    >
                                        <input
                                            type="text"
                                            value={zoneForm.data.name}
                                            onChange={(e) => zoneForm.setData('name', e.target.value)}
                                            placeholder="Nama desa / kelurahan / perumahan..."
                                            className="h-[38px] flex-1 rounded-lg border border-[#DFD1C2] bg-white px-3 text-[12.5px] font-semibold text-[#1A110B] focus:border-[#8B5A2B] focus:outline-none"
                                        />
                                        <RupiahInput
                                            allowEmpty
                                            ariaLabel="Tarif ongkir zona"
                                            value={zoneForm.data.fee}
                                            onChange={(val) => zoneForm.setData('fee', val)}
                                            placeholder="5.000"
                                            className="h-[38px] w-full rounded-lg bg-white sm:w-[140px]"
                                            inputClassName="text-[12.5px]"
                                        />
                                        <button
                                            type="submit"
                                            disabled={zoneForm.processing}
                                            className="compact-control inline-flex h-[38px] shrink-0 items-center justify-center gap-1 rounded-lg border border-[#8B5A2B] bg-white px-3.5 text-[12px] font-extrabold text-[#8B5A2B] transition hover:bg-[#8B5A2B] hover:text-white"
                                        >
                                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>Tambah</span>
                                        </button>
                                    </form>

                                    {/* Daftar Zona Aktif dengan Tombol Edit & Hapus */}
                                    {zones.length === 0 ? (
                                        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#DFD1C2] bg-[#FCF9F5]/60 px-5 py-8 text-center">
                                            <MapPin className="h-5 w-5 text-[#B49A85]" aria-hidden="true" />
                                            <div className="text-[13px] font-bold text-[#4A3222]">
                                                Belum ada zona pengantaran
                                            </div>
                                            <p className="max-w-[340px] text-[12px] text-[#7A6250]">
                                                Klik <strong>Deteksi Area Sekitar</strong> di pojok kanan atas untuk
                                                mengambil desa/kelurahan otomatis, atau tambahkan secara manual.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="max-h-[260px] flex-1 divide-y divide-[#F0E7DC] overflow-y-auto rounded-xl border border-[#EFE6DC]">
                                            {zones.map((zone) => {
                                                const isEditingThis = editingZoneId === zone.id;

                                                if (isEditingThis) {
                                                    return (
                                                        <form
                                                            key={zone.id}
                                                            onSubmit={(e) => handleSaveEditZone(e, zone.id)}
                                                            className="flex flex-wrap items-center gap-2 bg-[#FAF6F0] p-3"
                                                        >
                                                            <input
                                                                type="text"
                                                                value={editZoneForm.data.name}
                                                                onChange={(e) =>
                                                                    editZoneForm.setData('name', e.target.value)
                                                                }
                                                                className="h-[36px] min-w-[120px] flex-1 rounded-lg border border-[#C7A27E] bg-white px-2.5 text-[12.5px] font-bold text-[#1A110B] focus:outline-none"
                                                            />
                                                            <RupiahInput
                                                                ariaLabel="Ubah ongkir zona"
                                                                value={editZoneForm.data.fee}
                                                                onChange={(val) => editZoneForm.setData('fee', val)}
                                                                placeholder="5.000"
                                                                className="h-[36px] w-[130px] rounded-lg border-[#C7A27E] bg-white"
                                                                inputClassName="text-right text-[12.5px]"
                                                            />
                                                            <button
                                                                type="submit"
                                                                disabled={editZoneForm.processing}
                                                                className="compact-control inline-flex h-[36px] items-center rounded-lg bg-[#8B5A2B] px-3 text-[12px] font-bold text-white"
                                                            >
                                                                Simpan
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setEditingZoneId(null)}
                                                                className="compact-control inline-flex h-[36px] items-center rounded-lg border border-[#DFD1C2] bg-white px-2.5 text-[12px] font-bold text-[#5C4433]"
                                                            >
                                                                Batal
                                                            </button>
                                                        </form>
                                                    );
                                                }

                                                return (
                                                    <div
                                                        key={zone.id}
                                                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-[13px] transition hover:bg-[#FCF9F5]"
                                                    >
                                                        <div className="min-w-0">
                                                            <div className="truncate font-bold text-[#1A110B]">
                                                                {zone.name}
                                                            </div>
                                                            {zone.distance_km != null && (
                                                                <div className="text-[11px] font-semibold text-[#7A6250] tabular-nums">
                                                                    Sekitar {formatKm(zone.distance_km)} dari kedai
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="flex shrink-0 items-center gap-1.5">
                                                            <span className="mr-1 font-extrabold text-[#8B5A2B] tabular-nums">
                                                                {formatRupiah(zone.fee)}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => startEditZone(zone)}
                                                                title="Ubah zona"
                                                                aria-label={`Ubah zona ${zone.name}`}
                                                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] transition hover:bg-[#FAF1E6] hover:text-[#8B5A2B]"
                                                            >
                                                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteZone(zone)}
                                                                title="Hapus zona"
                                                                aria-label={`Hapus zona ${zone.name}`}
                                                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#9A8170] transition hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </section>
                        </div>
                    </div>
                )}
            </div>

            {/* MODAL PRATINJAU BUKTI PEMBAYARAN */}
            {proofModalUrl && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A110B]/55 p-4 backdrop-blur-[2px]"
                    onClick={() => setProofModalUrl(null)}
                >
                    <div
                        className="w-full max-w-[460px] overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-[#EFE6DC] px-4 py-3">
                            <span className="text-[14px] font-extrabold text-[#1A110B]">
                                Bukti Pembayaran Pelanggan
                            </span>
                            <button
                                type="button"
                                onClick={() => setProofModalUrl(null)}
                                aria-label="Tutup pratinjau"
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] hover:bg-[#FAF1E6]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>
                        <div className="bg-[#FCF9F5] p-4">
                            <img
                                src={proofModalUrl}
                                alt="Bukti pembayaran pesanan online"
                                className="mx-auto max-h-[70vh] rounded-xl border border-[#E5D9CA] object-contain"
                            />
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
