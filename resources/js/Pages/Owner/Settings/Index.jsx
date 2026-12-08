import { useMemo, useRef, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Check,
    CheckCircle2,
    ChevronDown,
    Clock,
    CreditCard,
    Image as ImageIcon,
    Landmark,
    MapPin,
    Pencil,
    Percent,
    Plus,
    Power,
    Printer,
    QrCode,
    Search,
    Store,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import BankLogoBadge, { PAYMENT_PROVIDERS, resolvePaymentProvider } from '../../../Components/BankLogoBadge';
import { kasirSwal } from '../../../utils/swal';

const SETTINGS_TABS = [
    { key: 'profile', label: 'Profil & Diskon', icon: Store },
    { key: 'receipt', label: 'Struk 58 mm & Logo', icon: Printer },
    { key: 'payments', label: 'Pembayaran (QRIS & Transfer)', icon: CreditCard },
];

function ThermalTearEdge({ flip = false }) {
    return (
        <svg
            viewBox="0 0 300 10"
            preserveAspectRatio="none"
            className={`block h-[9px] w-full ${flip ? 'rotate-180' : ''}`}
            aria-hidden="true"
        >
            <polygon
                fill="#FFFFFF"
                points="0,10 8,0 16,10 24,0 32,10 40,0 48,10 56,0 64,10 72,0 80,10 88,0 96,10 104,0 112,10 120,0 128,10 136,0 144,10 152,0 160,10 168,0 176,10 184,0 192,10 200,0 208,10 216,0 224,10 232,0 240,10 248,0 256,10 264,0 272,10 280,0 288,10 296,0 300,10"
            />
        </svg>
    );
}

export default function SettingsIndex({ paymentAccounts = [] }) {
    const { auth, timezones } = usePage().props;
    const outlet = auth?.outlet;

    const [activeTab, setActiveTab] = useState('profile');
    const [editingProfile, setEditingProfile] = useState(false);
    const [editingFooter, setEditingFooter] = useState(false);

    const qrisInputRef = useRef(null);
    const logoInputRef = useRef(null);
    const [qrisPreview, setQrisPreview] = useState(null);
    const [qrisClientError, setQrisClientError] = useState('');
    const [logoPreview, setLogoPreview] = useState(null);
    const [logoClientError, setLogoClientError] = useState('');
    const [accountModalOpen, setAccountModalOpen] = useState(false);
    const [editingAccount, setEditingAccount] = useState(null);
    const [providerPickerOpen, setProviderPickerOpen] = useState(false);
    const [providerSearch, setProviderSearch] = useState('');
    const [customProviderMode, setCustomProviderMode] = useState(false);

    const initialProfileData = {
        name: outlet?.name || '',
        address: outlet?.address || '',
        timezone: outlet?.timezone || 'Asia/Jakarta',
        receipt_footer: outlet?.receipt_footer || '',
        allow_discount: outlet?.allow_discount ?? true,
        max_discount_percent: String(outlet?.max_discount_percent ?? 100),
    };

    const profileForm = useForm(initialProfileData);
    const qrisForm = useForm({ qris_image: null });
    const logoForm = useForm({ receipt_logo: null });
    const accountForm = useForm({
        provider_name: '',
        account_number: '',
        account_holder: '',
    });

    const isProfileChanged =
        profileForm.data.name !== (outlet?.name || '') ||
        profileForm.data.address !== (outlet?.address || '') ||
        profileForm.data.timezone !== (outlet?.timezone || 'Asia/Jakarta') ||
        Boolean(profileForm.data.allow_discount) !== Boolean(outlet?.allow_discount ?? true) ||
        String(profileForm.data.max_discount_percent) !== String(outlet?.max_discount_percent ?? 100);

    const isFooterChanged = profileForm.data.receipt_footer !== (outlet?.receipt_footer || '');

    const handleCancelEditProfile = () => {
        profileForm.setData({
            ...profileForm.data,
            name: outlet?.name || '',
            address: outlet?.address || '',
            timezone: outlet?.timezone || 'Asia/Jakarta',
            allow_discount: outlet?.allow_discount ?? true,
            max_discount_percent: String(outlet?.max_discount_percent ?? 100),
        });
        profileForm.clearErrors();
        setEditingProfile(false);
    };

    const handleSaveProfile = (e) => {
        e.preventDefault();
        profileForm.patch('/pengaturan/profil', {
            preserveScroll: true,
            onSuccess: () => {
                setEditingProfile(false);
            },
        });
    };

    const handleCancelEditFooter = () => {
        profileForm.setData('receipt_footer', outlet?.receipt_footer || '');
        profileForm.clearErrors();
        setEditingFooter(false);
    };

    const handleSaveFooter = (e) => {
        e.preventDefault();
        profileForm.patch('/pengaturan/profil', {
            preserveScroll: true,
            onSuccess: () => {
                setEditingFooter(false);
            },
        });
    };

    // Optimasi PNG besar (> 1,4 MB) di sisi browser agar tetap PNG tajam thermal 58 mm dan lolos batas unggah PHP lokal
    const optimizeThermalPng = (file) =>
        new Promise((resolve) => {
            if (file.size <= 1.4 * 1024 * 1024) {
                resolve(file);
                return;
            }
            const img = new Image();
            const objUrl = URL.createObjectURL(file);
            img.onload = () => {
                URL.revokeObjectURL(objUrl);
                const maxDim = 640;
                let { width, height } = img;
                if (width > maxDim || height > maxDim) {
                    const ratio = Math.min(maxDim / width, maxDim / height);
                    width = Math.round(width * ratio);
                    height = Math.round(height * ratio);
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    resolve(file);
                    return;
                }
                ctx.drawImage(img, 0, 0, width, height);
                canvas.toBlob((blob) => {
                    if (!blob) {
                        resolve(file);
                        return;
                    }
                    const base = file.name.replace(/\.[^.]+$/, '');
                    resolve(new File([blob], `${base}.png`, { type: 'image/png', lastModified: Date.now() }));
                }, 'image/png');
            };
            img.onerror = () => {
                URL.revokeObjectURL(objUrl);
                resolve(file);
            };
            img.src = objUrl;
        });

    const handleSelectLogoFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) {
            return;
        }

        const isPng = file.type === 'image/png' || file.name.toLowerCase().endsWith('.png');
        if (!isPng) {
            setLogoClientError('Logo struk wajib menggunakan format PNG (.png).');
            if (logoInputRef.current) {
                logoInputRef.current.value = '';
            }
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setLogoClientError('Ukuran file logo melebihi 5 MB. Pilih file PNG maksimal 5 MB.');
            if (logoInputRef.current) {
                logoInputRef.current.value = '';
            }
            return;
        }

        setLogoClientError('');
        const readyPng = await optimizeThermalPng(file);
        logoForm.setData('receipt_logo', readyPng);
        setLogoPreview(URL.createObjectURL(readyPng));
    };

    const handleCancelStagedLogo = () => {
        logoForm.reset();
        logoForm.clearErrors();
        setLogoPreview(null);
        setLogoClientError('');
        if (logoInputRef.current) {
            logoInputRef.current.value = '';
        }
    };

    const handleUploadLogo = (e) => {
        e.preventDefault();
        if (!logoForm.data.receipt_logo) {
            return;
        }
        logoForm.post('/pengaturan/logo', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                logoForm.reset();
                setLogoPreview(null);
                setLogoClientError('');
                if (logoInputRef.current) {
                    logoInputRef.current.value = '';
                }
            },
        });
    };

    const handleDeleteLogo = () => {
        kasirSwal
            .fire({
                icon: 'warning',
                iconColor: '#DC2626',
                title: 'Hapus Logo Struk?',
                text: 'Kepala struk hanya akan menampilkan nama dan alamat outlet.',
                showCancelButton: true,
                confirmButtonText: 'Ya, Hapus',
                cancelButtonText: 'Batal',
                customClass: { confirmButton: 'kasirkopi-swal-danger' },
            })
            .then((result) => {
                if (result.isConfirmed) {
                    router.delete('/pengaturan/logo', { preserveScroll: true });
                }
            });
    };

    const handleSelectQrisFile = (e) => {
        const file = e.target.files?.[0];
        if (!file) {
            return;
        }
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            setQrisClientError('Format gambar QRIS harus JPG, PNG, atau WebP.');
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            setQrisClientError('Ukuran gambar QRIS maksimal 2 MB.');
            return;
        }
        setQrisClientError('');
        qrisForm.setData('qris_image', file);
        setQrisPreview(URL.createObjectURL(file));
    };

    const handleCancelStagedQris = () => {
        qrisForm.reset();
        qrisForm.clearErrors();
        setQrisPreview(null);
        setQrisClientError('');
        if (qrisInputRef.current) {
            qrisInputRef.current.value = '';
        }
    };

    const handleUploadQris = (e) => {
        e.preventDefault();
        if (!qrisForm.data.qris_image) {
            return;
        }
        qrisForm.post('/pengaturan/qris', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                qrisForm.reset();
                setQrisPreview(null);
                setQrisClientError('');
                if (qrisInputRef.current) {
                    qrisInputRef.current.value = '';
                }
            },
        });
    };

    const handleDeleteQris = () => {
        kasirSwal
            .fire({
                icon: 'warning',
                iconColor: '#DC2626',
                title: 'Hapus Gambar QRIS?',
                text: 'Gambar QRIS tidak akan tampil di layar kasir sampai Anda mengunggah yang baru.',
                showCancelButton: true,
                confirmButtonText: 'Ya, Hapus',
                cancelButtonText: 'Batal',
                customClass: { confirmButton: 'kasirkopi-swal-danger' },
            })
            .then((result) => {
                if (result.isConfirmed) {
                    router.delete('/pengaturan/qris', { preserveScroll: true });
                }
            });
    };

    const selectedProviderObj = useMemo(
        () => resolvePaymentProvider(accountForm.data.provider_name),
        [accountForm.data.provider_name],
    );

    const { filteredBankProviders, filteredEwalletProviders } = useMemo(() => {
        const q = providerSearch.trim().toLowerCase();
        const matches = PAYMENT_PROVIDERS.filter((item) => {
            if (!q) return true;
            return (
                item.name.toLowerCase().includes(q) ||
                item.aliases.some((alias) => alias.includes(q))
            );
        });

        return {
            filteredBankProviders: matches.filter((item) => item.type === 'bank'),
            filteredEwalletProviders: matches.filter((item) => item.type === 'ewallet'),
        };
    }, [providerSearch]);

    const openCreateAccountModal = () => {
        setEditingAccount(null);
        accountForm.reset();
        accountForm.clearErrors();
        setProviderSearch('');
        setCustomProviderMode(false);
        setProviderPickerOpen(false);
        setAccountModalOpen(true);
    };

    const openEditAccountModal = (acc) => {
        setEditingAccount(acc);
        accountForm.setData({
            provider_name: acc.provider_name,
            account_number: acc.account_number,
            account_holder: acc.account_holder,
        });
        accountForm.clearErrors();
        setProviderSearch('');
        setCustomProviderMode(!resolvePaymentProvider(acc.provider_name));
        setProviderPickerOpen(false);
        setAccountModalOpen(true);
    };

    const handleSelectProvider = (provider) => {
        accountForm.setData('provider_name', provider.name);
        setCustomProviderMode(false);
        setProviderPickerOpen(false);
        setProviderSearch('');
    };

    const handleEnableCustomProvider = () => {
        if (selectedProviderObj) {
            accountForm.setData('provider_name', '');
        }
        setCustomProviderMode(true);
        setProviderPickerOpen(false);
        setProviderSearch('');
    };

    const handleSaveAccount = (e) => {
        e.preventDefault();
        if (!accountForm.data.provider_name.trim()) {
            setProviderPickerOpen(true);
            return;
        }

        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                setAccountModalOpen(false);
                setEditingAccount(null);
                setProviderPickerOpen(false);
                setCustomProviderMode(false);
                setProviderSearch('');
                accountForm.reset();
            },
        };

        if (editingAccount) {
            accountForm.patch(`/pengaturan/rekening/${editingAccount.id}`, opts);
        } else {
            accountForm.post('/pengaturan/rekening', opts);
        }
    };

    const handleToggleAccount = (acc) => {
        router.patch(`/pengaturan/rekening/${acc.id}/status`, {}, { preserveScroll: true });
    };

    const handleDeleteAccount = (acc) => {
        kasirSwal
            .fire({
                icon: 'warning',
                iconColor: '#DC2626',
                title: 'Hapus Rekening Tujuan?',
                text: `Rekening ${acc.provider_name} (${acc.account_number}) akan dihapus dari pilihan pembayaran transfer.`,
                showCancelButton: true,
                confirmButtonText: 'Ya, Hapus',
                cancelButtonText: 'Batal',
                customClass: { confirmButton: 'kasirkopi-swal-danger' },
            })
            .then((result) => {
                if (result.isConfirmed) {
                    router.delete(`/pengaturan/rekening/${acc.id}`, { preserveScroll: true });
                }
            });
    };

    const displayedQrisUrl = qrisPreview || outlet?.qris_image_url;
    const displayedLogoUrl = logoPreview || outlet?.receipt_logo_url;
    const timezoneEntries = Object.entries(timezones || {});
    const currentTzMeta = timezones?.[profileForm.data.timezone] || { label: 'WIB (Waktu Indonesia Barat)', short: 'WIB' };
    const activeTransferCount = paymentAccounts.filter((a) => a.is_active).length;

    return (
        <AppLayout
            title="Pengaturan Outlet"
            subtitle="Kelola profil usaha, tampilan struk thermal 58 mm, QRIS statis, dan rekening transfer"
        >
            <Head title="Pengaturan Outlet" />

            <div className="space-y-5">
                {/* Tab Navigasi Fokus */}
                <div className="flex flex-wrap gap-2 rounded-2xl border border-[#E2D6C7] bg-white p-1.5 shadow-2xs">
                    {SETTINGS_TABS.map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setActiveTab(tab.key)}
                                className={`compact-control inline-flex h-[42px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-[13px] font-bold transition sm:flex-initial ${
                                    active
                                        ? 'bg-[#8B5A2B] text-white shadow-[0_6px_14px_-5px_rgba(139,90,43,0.5)]'
                                        : 'text-[#5C4433] hover:bg-[#FAF5EE] hover:text-[#1A110B]'
                                }`}
                            >
                                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span className="truncate">{tab.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* TAB 1: PROFIL & DISKON (2 KOLOM PENUH + MODE LIHAT / EDIT) */}
                {activeTab === 'profile' && (
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
                        {/* Kiri (7 col): Profil Usaha & Aturan Diskon */}
                        <section className="overflow-hidden rounded-2xl border border-[#E2D6C7] bg-white shadow-2xs lg:col-span-7">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE7DD] bg-[#FCF9F5] px-6 py-4">
                                <div>
                                    <h2 className="text-[16px] font-extrabold text-[#1A110B]">
                                        Profil Usaha &amp; Aturan Diskon
                                    </h2>
                                    <p className="mt-0.5 text-[12.5px] text-[#7A6250]">
                                        Identitas outlet yang tampil pada kepala struk dan laporan harian.
                                    </p>
                                </div>

                                {!editingProfile && (
                                    <button
                                        type="button"
                                        onClick={() => setEditingProfile(true)}
                                        className="compact-control inline-flex h-[38px] items-center gap-1.5 rounded-xl border border-[#D8C5B0] bg-white px-3.5 text-[12.5px] font-extrabold text-[#7C4D25] shadow-2xs transition hover:border-[#8B5A2B] hover:bg-[#8B5A2B] hover:text-white"
                                    >
                                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Edit Profil</span>
                                    </button>
                                )}
                            </div>

                            {!editingProfile ? (
                                /* MODE LIHAT BERSIH */
                                <div className="divide-y divide-[#F2EAE0] px-6 py-2 text-[13.5px]">
                                    <div className="flex flex-col justify-between gap-1 py-4 sm:flex-row sm:items-center">
                                        <span className="font-semibold text-[#7A6250]">Nama Outlet (Kepala Struk)</span>
                                        <span className="font-extrabold text-[#1A110B]">{outlet?.name || '-'}</span>
                                    </div>
                                    <div className="flex flex-col justify-between gap-1 py-4 sm:flex-row sm:items-center">
                                        <span className="font-semibold text-[#7A6250]">Zona Waktu Tampilan</span>
                                        <span className="inline-flex items-center gap-1.5 font-bold text-[#1A110B]">
                                            <Clock className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                            {currentTzMeta.label}
                                        </span>
                                    </div>
                                    <div className="flex flex-col justify-between gap-1 py-4 sm:flex-row sm:items-start">
                                        <span className="shrink-0 font-semibold text-[#7A6250]">Alamat Outlet</span>
                                        <span className="max-w-[380px] font-medium text-[#2B1C14] sm:text-right">
                                            {outlet?.address ? (
                                                outlet.address
                                            ) : (
                                                <span className="italic text-[#9B897A]">
                                                    Belum diisi — klik Edit Profil untuk menambahkan alamat
                                                </span>
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex flex-col justify-between gap-1 py-4 sm:flex-row sm:items-center">
                                        <span className="font-semibold text-[#7A6250]">Aturan Diskon Kasir</span>
                                        {outlet?.allow_discount ? (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-[12px] font-extrabold text-[#15803D]">
                                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                Diizinkan · Maksimal {outlet?.max_discount_percent ?? 100}%
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center rounded-full bg-[#F3ECE4] px-3 py-1 text-[12px] font-bold text-[#7A6250]">
                                                Dinonaktifkan
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                /* MODE EDIT */
                                <form onSubmit={handleSaveProfile} className="space-y-5 p-6">
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label
                                                htmlFor="outlet_name"
                                                className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                            >
                                                Nama Outlet (Kepala Struk)
                                            </label>
                                            <input
                                                id="outlet_name"
                                                type="text"
                                                required
                                                value={profileForm.data.name}
                                                onChange={(e) => profileForm.setData('name', e.target.value)}
                                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                            />
                                            {profileForm.errors.name && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                                    {profileForm.errors.name}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="outlet_tz"
                                                className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                            >
                                                Zona Waktu Tampilan
                                            </label>
                                            <select
                                                id="outlet_tz"
                                                value={profileForm.data.timezone}
                                                onChange={(e) => profileForm.setData('timezone', e.target.value)}
                                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                            >
                                                {timezoneEntries.map(([tzKey, meta]) => (
                                                    <option key={tzKey} value={tzKey}>
                                                        {meta.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="outlet_address"
                                            className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                        >
                                            Alamat Lengkap Outlet
                                        </label>
                                        <textarea
                                            id="outlet_address"
                                            rows={3}
                                            value={profileForm.data.address}
                                            onChange={(e) => profileForm.setData('address', e.target.value)}
                                            placeholder="Contoh: Jl. Sudirman No. 45, Kota Bandung"
                                            className="w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 py-2.5 text-[14px] text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                        />
                                        {profileForm.errors.address && (
                                            <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                                {profileForm.errors.address}
                                            </p>
                                        )}
                                    </div>

                                    <div className="rounded-2xl border border-[#E8DACA] bg-[#FAF6F0] p-4">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex items-start gap-2.5">
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#8B5A2B] shadow-2xs">
                                                    <Percent className="h-4 w-4" aria-hidden="true" />
                                                </div>
                                                <div>
                                                    <div className="text-[13.5px] font-extrabold text-[#1A110B]">
                                                        Izinkan Diskon di Layar Kasir
                                                    </div>
                                                    <p className="mt-0.5 text-[12px] text-[#6E5644]">
                                                        Kasir dapat memberikan diskon nominal atau persen sesuai batas
                                                        maksimal.
                                                    </p>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                role="switch"
                                                aria-checked={Boolean(profileForm.data.allow_discount)}
                                                onClick={() =>
                                                    profileForm.setData('allow_discount', !profileForm.data.allow_discount)
                                                }
                                                className={`compact-control relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                                                    profileForm.data.allow_discount ? 'bg-[#8B5A2B]' : 'bg-[#D6C7B5]'
                                                }`}
                                            >
                                                <span
                                                    className={`inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-sm transition-transform ${
                                                        profileForm.data.allow_discount
                                                            ? 'translate-x-5'
                                                            : 'translate-x-0.5'
                                                    }`}
                                                />
                                            </button>
                                        </div>

                                        {profileForm.data.allow_discount && (
                                            <div className="mt-3.5 flex flex-wrap items-center gap-3 border-t border-[#E8DACA] pt-3.5">
                                                <label
                                                    htmlFor="max_discount"
                                                    className="text-[12.5px] font-bold text-[#3D271A]"
                                                >
                                                    Batas Maksimal Diskon (%):
                                                </label>
                                                <input
                                                    id="max_discount"
                                                    type="number"
                                                    min="0"
                                                    max="100"
                                                    value={profileForm.data.max_discount_percent}
                                                    onChange={(e) =>
                                                        profileForm.setData('max_discount_percent', e.target.value)
                                                    }
                                                    className="h-[38px] w-24 rounded-xl border border-[#D9C8B6] bg-white px-3 text-center text-[14px] font-extrabold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B]"
                                                />
                                                <span className="text-[12px] text-[#7A6250]">dari total transaksi</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#F0E7DD] pt-4">
                                        <button
                                            type="button"
                                            onClick={handleCancelEditProfile}
                                            className="compact-control h-[42px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3425] hover:bg-[#FAF6F0]"
                                        >
                                            Batal
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={!isProfileChanged || profileForm.processing}
                                            className="compact-control inline-flex h-[42px] items-center gap-2 rounded-xl bg-[#8B5A2B] px-5 text-[13.5px] font-extrabold text-white shadow-sm transition hover:bg-[#70461E] disabled:cursor-not-allowed disabled:opacity-45"
                                        >
                                            <Check className="h-4 w-4" aria-hidden="true" />
                                            <span>{profileForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                                        </button>
                                    </div>
                                </form>
                            )}
                        </section>

                        {/* Kanan (5 col): Ringkasan Status Kelengkapan Outlet */}
                        <aside className="rounded-2xl border border-[#E2D6C7] bg-white p-6 shadow-2xs lg:col-span-5">
                            <div className="flex items-center gap-2.5 border-b border-[#EFE7DD] pb-4">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF4EB] text-[#8B5A2B]">
                                    <MapPin className="h-[18px] w-[18px]" aria-hidden="true" />
                                </div>
                                <div>
                                    <h3 className="text-[15.5px] font-extrabold text-[#1A110B]">
                                        Ringkasan Kelengkapan Outlet
                                    </h3>
                                    <p className="text-[12px] text-[#7A6250]">
                                        Status pengaturan kasir &amp; struk saat ini
                                    </p>
                                </div>
                            </div>

                            <ul className="mt-4 space-y-2.5 text-[13px]">
                                <li className="flex items-center justify-between gap-2 rounded-xl border border-[#F0E7DD] bg-[#FCFBF9] px-3.5 py-3">
                                    <div>
                                        <div className="font-bold text-[#1A110B]">Logo Struk Thermal 58 mm</div>
                                        <div className="text-[11.5px] text-[#7A6250]">
                                            {outlet?.receipt_logo_url ? 'Terpasang (PNG Hitam Putih)' : 'Belum dipasang'}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('receipt')}
                                        className="compact-control inline-flex items-center gap-1 rounded-lg bg-[#FAF4EB] px-2.5 py-1 text-[11.5px] font-extrabold text-[#8B5A2B] hover:bg-[#F0E3D1]"
                                    >
                                        <span>Atur</span>
                                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                                    </button>
                                </li>

                                <li className="flex items-center justify-between gap-2 rounded-xl border border-[#F0E7DD] bg-[#FCFBF9] px-3.5 py-3">
                                    <div>
                                        <div className="font-bold text-[#1A110B]">Gambar QRIS Statis</div>
                                        <div className="text-[11.5px] text-[#7A6250]">
                                            {outlet?.qris_image_url ? 'Aktif di Layar Kasir' : 'Belum diunggah'}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('payments')}
                                        className="compact-control inline-flex items-center gap-1 rounded-lg bg-[#FAF4EB] px-2.5 py-1 text-[11.5px] font-extrabold text-[#8B5A2B] hover:bg-[#F0E3D1]"
                                    >
                                        <span>Atur</span>
                                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                                    </button>
                                </li>

                                <li className="flex items-center justify-between gap-2 rounded-xl border border-[#F0E7DD] bg-[#FCFBF9] px-3.5 py-3">
                                    <div>
                                        <div className="font-bold text-[#1A110B]">Rekening Transfer Aktif</div>
                                        <div className="text-[11.5px] text-[#7A6250]">
                                            {activeTransferCount > 0
                                                ? `${activeTransferCount} rekening aktif`
                                                : 'Belum ada rekening'}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('payments')}
                                        className="compact-control inline-flex items-center gap-1 rounded-lg bg-[#FAF4EB] px-2.5 py-1 text-[11.5px] font-extrabold text-[#8B5A2B] hover:bg-[#F0E3D1]"
                                    >
                                        <span>Atur</span>
                                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                                    </button>
                                </li>
                            </ul>
                        </aside>
                    </div>
                )}

                {/* TAB 2: STRUK 58 MM & LOGO (KHUSUS PNG MAKS 5 MB + PRATINJAU HITAM PUTIH REALISTIS) */}
                {activeTab === 'receipt' && (
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
                        <div className="space-y-5 lg:col-span-7">
                            {/* Unggah Logo Struk (Wajib PNG Maks 5 MB) */}
                            <section className="rounded-2xl border border-[#E2D6C7] bg-white p-6 shadow-2xs">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <h2 className="text-[16px] font-extrabold text-[#1A110B]">Logo Struk 58 mm</h2>
                                        <p className="mt-0.5 text-[12.5px] text-[#7A6250]">
                                            Wajib format <strong className="font-bold text-[#1A110B]">PNG (.png)</strong>{' '}
                                            dengan ukuran maksimal <strong className="font-bold text-[#1A110B]">5 MB</strong>.
                                            Otomatis dikonversi ke tampilan hitam putih untuk printer thermal.
                                        </p>
                                    </div>
                                    {outlet?.receipt_logo_url && !logoForm.data.receipt_logo && (
                                        <button
                                            type="button"
                                            onClick={handleDeleteLogo}
                                            className="compact-control inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 text-[11.5px] font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>Hapus</span>
                                        </button>
                                    )}
                                </div>

                                <form
                                    onSubmit={handleUploadLogo}
                                    className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center"
                                >
                                    {/* Pratinjau Logo Hitam Putih (Bukan Berwarna!) */}
                                    <div className="relative flex h-[112px] w-[112px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#D8C8B6] bg-white p-2.5">
                                        {displayedLogoUrl ? (
                                            <img
                                                src={displayedLogoUrl}
                                                alt="Pratinjau logo hitam putih"
                                                className="max-h-full max-w-full object-contain grayscale contrast-[1.45]"
                                            />
                                        ) : (
                                            <div className="text-center">
                                                <ImageIcon className="mx-auto h-7 w-7 text-[#B6A18E]" aria-hidden="true" />
                                                <span className="mt-1 block text-[10px] font-bold text-[#9B897A]">
                                                    PNG B&amp;W
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex-1 space-y-2.5">
                                        <input
                                            ref={logoInputRef}
                                            type="file"
                                            accept="image/png,.png"
                                            onChange={handleSelectLogoFile}
                                            className="hidden"
                                        />

                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => logoInputRef.current?.click()}
                                                className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border border-[#D9C8B6] bg-[#FAF6F0] px-4 text-[13px] font-bold text-[#2B1C14] transition hover:bg-[#F2E9DD]"
                                            >
                                                <Upload className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                                <span>{displayedLogoUrl ? 'Ganti Logo PNG' : 'Pilih Logo PNG'}</span>
                                            </button>

                                            {logoForm.data.receipt_logo && (
                                                <>
                                                    <button
                                                        type="submit"
                                                        disabled={logoForm.processing}
                                                        className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[13px] font-extrabold text-white shadow-sm hover:bg-[#70461E] disabled:opacity-60"
                                                    >
                                                        <Check className="h-4 w-4" aria-hidden="true" />
                                                        <span>
                                                            {logoForm.processing ? 'Menyimpan...' : 'Simpan Logo'}
                                                        </span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={handleCancelStagedLogo}
                                                        className="compact-control h-[40px] rounded-xl border border-[#DFD1C2] bg-white px-3.5 text-[12.5px] font-bold text-[#5C4433] hover:bg-[#FAF6F0]"
                                                    >
                                                        Batal
                                                    </button>
                                                </>
                                            )}
                                        </div>

                                        {(logoClientError || logoForm.errors.receipt_logo) && (
                                            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px] font-semibold text-[#B91C1C]">
                                                {logoClientError || logoForm.errors.receipt_logo}
                                            </div>
                                        )}

                                        <p className="text-[11.5px] leading-relaxed text-[#7A6250]">
                                            Printer thermal 58 mm hanya mencetak monokrom. Gunakan logo PNG berlatar
                                            transparan atau putih dengan garis tegas agar hasil cetak tidak buram.
                                        </p>
                                    </div>
                                </form>
                            </section>

                            {/* Teks Ucapan Bawah Struk (Mode Lihat -> Edit -> Simpan/Batal) */}
                            <section className="overflow-hidden rounded-2xl border border-[#E2D6C7] bg-white shadow-2xs">
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE7DD] bg-[#FCF9F5] px-6 py-4">
                                    <div>
                                        <h2 className="text-[16px] font-extrabold text-[#1A110B]">
                                            Teks Ucapan Bawah Struk
                                        </h2>
                                        <p className="mt-0.5 text-[12.5px] text-[#7A6250]">
                                            Dicetak di bagian paling bawah struk pelanggan.
                                        </p>
                                    </div>
                                    {!editingFooter && (
                                        <button
                                            type="button"
                                            onClick={() => setEditingFooter(true)}
                                            className="compact-control inline-flex h-[36px] items-center gap-1.5 rounded-xl border border-[#D8C5B0] bg-white px-3.5 text-[12.5px] font-extrabold text-[#7C4D25] transition hover:border-[#8B5A2B] hover:bg-[#8B5A2B] hover:text-white"
                                        >
                                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>Edit Teks</span>
                                        </button>
                                    )}
                                </div>

                                {!editingFooter ? (
                                    <div className="p-6">
                                        <div className="rounded-xl border border-[#EFE7DD] bg-[#FCF9F5] px-4 py-3.5 text-[13.5px] leading-relaxed whitespace-pre-line text-[#2B1C14]">
                                            {outlet?.receipt_footer || 'Terima kasih sudah berkunjung!'}
                                        </div>
                                    </div>
                                ) : (
                                    <form onSubmit={handleSaveFooter} className="p-6">
                                        <textarea
                                            rows={3}
                                            value={profileForm.data.receipt_footer}
                                            onChange={(e) => profileForm.setData('receipt_footer', e.target.value)}
                                            placeholder="Terima kasih sudah berkunjung!&#10;IG: @kafeanda · WiFi: kopienak"
                                            className="w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 py-2.5 text-[14px] text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                        />
                                        <div className="mt-4 flex justify-end gap-2.5">
                                            <button
                                                type="button"
                                                onClick={handleCancelEditFooter}
                                                className="compact-control h-[40px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3425] hover:bg-[#FAF6F0]"
                                            >
                                                Batal
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={!isFooterChanged || profileForm.processing}
                                                className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-5 text-[13px] font-extrabold text-white shadow-sm hover:bg-[#70461E] disabled:cursor-not-allowed disabled:opacity-45"
                                            >
                                                <Check className="h-4 w-4" aria-hidden="true" />
                                                <span>{profileForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </section>
                        </div>

                        {/* Kanan (5 col): Pratinjau Struk Thermal 58 mm Realistis (100% Hitam Putih) */}
                        <aside className="rounded-2xl border border-[#E2D6C7] bg-[#EDE6DC] p-5 sm:p-6 lg:col-span-5">
                            <div className="mb-4 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Printer className="h-4 w-4 text-[#4A3425]" aria-hidden="true" />
                                    <span className="text-[13.5px] font-extrabold text-[#1A110B]">
                                        Pratinjau Cetak 58 mm
                                    </span>
                                </div>
                                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#1A110B] ring-1 ring-[#D9CBB9]">
                                    Hitam Putih
                                </span>
                            </div>

                            {/* Kertas Struk Thermal Realistis dengan Tepi Bergerigi */}
                            <div className="mx-auto w-full max-w-[300px] drop-shadow-[0_14px_26px_rgba(26,17,11,0.16)]">
                                <ThermalTearEdge />
                                <div className="bg-white px-5 py-4 font-mono text-[11.5px] leading-[1.45] text-[#111111]">
                                    {/* Kepala Struk + Logo Hitam Putih */}
                                    <div className="text-center">
                                        {displayedLogoUrl && (
                                            <img
                                                src={displayedLogoUrl}
                                                alt="Logo struk hitam putih"
                                                className="mx-auto mb-2.5 max-h-[56px] max-w-[140px] object-contain grayscale contrast-[1.5]"
                                            />
                                        )}
                                        <div className="text-[15px] font-extrabold tracking-wide uppercase">
                                            {profileForm.data.name || 'NAMA OUTLET'}
                                        </div>
                                        {profileForm.data.address && (
                                            <div className="mt-0.5 text-[10.5px] leading-snug text-[#222222]">
                                                {profileForm.data.address}
                                            </div>
                                        )}
                                    </div>

                                    <div className="my-3 border-t border-dashed border-[#111111]/60" />

                                    {/* Metadata Transaksi */}
                                    <div className="space-y-0.5 text-[10.5px] tabular-nums">
                                        <div className="flex justify-between">
                                            <span>No. Struk</span>
                                            <span className="font-bold">INV-20261208-0014</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span>Tanggal</span>
                                            <span>08/12/2026 14:30 {currentTzMeta.short || 'WIB'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span>Kasir</span>
                                            <span>Siti Rahma</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span>Pesanan</span>
                                            <span className="font-bold">Dine In</span>
                                        </div>
                                    </div>

                                    <div className="my-3 border-t border-dashed border-[#111111]/60" />

                                    {/* Daftar Item Pesanan (2 Baris + Catatan) */}
                                    <div className="space-y-2 tabular-nums">
                                        <div>
                                            <div className="font-bold">Es Kopi Susu Gula Aren</div>
                                            <div className="flex justify-between text-[11px]">
                                                <span>2 x Rp18.000</span>
                                                <span className="font-bold">Rp36.000</span>
                                            </div>
                                            <div className="text-[10px] text-[#333333]">*Less ice, normal sugar</div>
                                        </div>
                                        <div>
                                            <div className="font-bold">Butter Croissant</div>
                                            <div className="flex justify-between text-[11px]">
                                                <span>1 x Rp24.000</span>
                                                <span className="font-bold">Rp24.000</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="my-3 border-t border-dashed border-[#111111]/60" />

                                    {/* Rincian Subtotal, Diskon, Total */}
                                    <div className="space-y-1 text-[11px] tabular-nums">
                                        <div className="flex justify-between">
                                            <span>Subtotal (3 item)</span>
                                            <span>Rp60.000</span>
                                        </div>
                                        {profileForm.data.allow_discount && (
                                            <div className="flex justify-between">
                                                <span>Diskon (10%)</span>
                                                <span>-Rp6.000</span>
                                            </div>
                                        )}
                                        <div className="mt-1.5 flex justify-between border-t border-[#111111] pt-1.5 text-[13.5px] font-extrabold">
                                            <span>TOTAL</span>
                                            <span>{profileForm.data.allow_discount ? 'Rp54.000' : 'Rp60.000'}</span>
                                        </div>
                                        <div className="flex justify-between pt-1 text-[10.5px]">
                                            <span>Tunai</span>
                                            <span>Rp100.000</span>
                                        </div>
                                        <div className="flex justify-between text-[10.5px] font-bold">
                                            <span>Kembalian</span>
                                            <span>{profileForm.data.allow_discount ? 'Rp46.000' : 'Rp40.000'}</span>
                                        </div>
                                    </div>

                                    <div className="my-3 border-t border-dashed border-[#111111]/60" />

                                    {/* Footer Ucapan */}
                                    <p className="text-center text-[10.5px] leading-snug whitespace-pre-line">
                                        {profileForm.data.receipt_footer || 'Terima kasih sudah berkunjung!'}
                                    </p>
                                    <div className="mt-2.5 text-center text-[9.5px] tracking-widest text-[#444444] uppercase">
                                        -- KasirKopi --
                                    </div>
                                </div>
                                <ThermalTearEdge flip />
                            </div>
                        </aside>
                    </div>
                )}

                {/* TAB 3: PEMBAYARAN (QRIS STATIS & REKENING TRANSFER) */}
                {activeTab === 'payments' && (
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
                        {/* Kiri (5 col): QRIS Statis */}
                        <section className="rounded-2xl border border-[#E2D6C7] bg-white p-6 shadow-2xs lg:col-span-5">
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                                        <QrCode className="h-[18px] w-[18px]" aria-hidden="true" />
                                    </div>
                                    <div>
                                        <h2 className="text-[15.5px] font-extrabold text-[#1A110B]">QRIS Statis</h2>
                                        <p className="text-[12px] text-[#7A6250]">Ditampilkan saat pembayaran QRIS</p>
                                    </div>
                                </div>
                                {outlet?.qris_image_url && !qrisForm.data.qris_image && (
                                    <button
                                        type="button"
                                        onClick={handleDeleteQris}
                                        className="compact-control inline-flex h-8 items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 text-[11.5px] font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Hapus</span>
                                    </button>
                                )}
                            </div>

                            <form onSubmit={handleUploadQris} className="mt-5">
                                <div className="mx-auto flex aspect-square max-w-[240px] flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#DFD0BE] bg-[#FCF9F5] p-4 text-center">
                                    {displayedQrisUrl ? (
                                        <img
                                            src={displayedQrisUrl}
                                            alt="QRIS statis outlet"
                                            className="max-h-full max-w-full rounded-xl object-contain"
                                        />
                                    ) : (
                                        <>
                                            <QrCode className="h-10 w-10 text-[#B8A28E]" aria-hidden="true" />
                                            <div className="mt-2.5 text-[13px] font-bold text-[#4A3425]">
                                                Belum ada gambar QRIS
                                            </div>
                                            <div className="mt-0.5 text-[11.5px] text-[#8B7564]">
                                                JPG, PNG, atau WebP · Maks. 2 MB
                                            </div>
                                        </>
                                    )}
                                </div>

                                <input
                                    ref={qrisInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleSelectQrisFile}
                                    className="hidden"
                                />

                                <div className="mt-4 flex flex-wrap justify-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => qrisInputRef.current?.click()}
                                        className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border border-[#D9C8B6] bg-[#FAF6F0] px-4 text-[13px] font-bold text-[#2B1C14] hover:bg-[#F2E9DD]"
                                    >
                                        <Upload className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                        <span>{displayedQrisUrl ? 'Ganti Gambar QRIS' : 'Pilih Gambar QRIS'}</span>
                                    </button>

                                    {qrisForm.data.qris_image && (
                                        <>
                                            <button
                                                type="submit"
                                                disabled={qrisForm.processing}
                                                className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[13px] font-extrabold text-white hover:bg-[#70461E] disabled:opacity-60"
                                            >
                                                <Check className="h-4 w-4" aria-hidden="true" />
                                                <span>{qrisForm.processing ? 'Menyimpan...' : 'Simpan QRIS'}</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleCancelStagedQris}
                                                className="compact-control h-[40px] rounded-xl border border-[#DFD1C2] bg-white px-3.5 text-[12.5px] font-bold text-[#5C4433] hover:bg-[#FAF6F0]"
                                            >
                                                Batal
                                            </button>
                                        </>
                                    )}
                                </div>

                                {(qrisClientError || qrisForm.errors.qris_image) && (
                                    <p className="mt-2.5 text-center text-[12px] font-semibold text-[#DC2626]">
                                        {qrisClientError || qrisForm.errors.qris_image}
                                    </p>
                                )}
                            </form>
                        </section>

                        {/* Kanan (7 col): Rekening Bank & E-Wallet Transfer */}
                        <section className="rounded-2xl border border-[#E2D6C7] bg-white p-6 shadow-2xs lg:col-span-7">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE7DD] pb-4">
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                                        <Landmark className="h-[18px] w-[18px]" aria-hidden="true" />
                                    </div>
                                    <div>
                                        <h2 className="text-[15.5px] font-extrabold text-[#1A110B]">
                                            Rekening Bank &amp; E-Wallet Transfer
                                        </h2>
                                        <p className="text-[12px] text-[#7A6250]">
                                            Boleh lebih dari satu — tampil sebagai pilihan transfer di kasir
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={openCreateAccountModal}
                                    className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[13px] font-extrabold text-white shadow-2xs transition hover:bg-[#70461E]"
                                >
                                    <Plus className="h-4 w-4" aria-hidden="true" />
                                    <span>Tambah Rekening</span>
                                </button>
                            </div>

                            {paymentAccounts.length === 0 ? (
                                <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD0BE] bg-[#FCF9F5] px-6 py-10 text-center">
                                    <CreditCard className="h-9 w-9 text-[#B8A28E]" aria-hidden="true" />
                                    <div className="mt-3 text-[14px] font-extrabold text-[#1A110B]">
                                        Belum ada rekening transfer
                                    </div>
                                    <p className="mt-1 max-w-[360px] text-[12.5px] text-[#7A6250]">
                                        Tambahkan rekening bank atau e-wallet agar kasir dapat menerima pembayaran
                                        transfer dari pelanggan.
                                    </p>
                                </div>
                            ) : (
                                <div className="mt-4 space-y-3">
                                    {paymentAccounts.map((acc) => (
                                        <div
                                            key={acc.id}
                                            className="flex flex-col justify-between gap-3 rounded-xl border border-[#EAE0D5] bg-[#FCF9F5] p-4 sm:flex-row sm:items-center"
                                        >
                                            <div className="flex min-w-0 items-center gap-3.5">
                                                <BankLogoBadge providerName={acc.provider_name} size="md" />
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-[13.5px] font-extrabold text-[#1A110B]">
                                                            {acc.provider_name}
                                                        </span>
                                                        <span
                                                            className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                                                                acc.is_active
                                                                    ? 'bg-[#DCFCE7] text-[#15803D]'
                                                                    : 'bg-[#FEE2E2] text-[#B91C1C]'
                                                            }`}
                                                        >
                                                            {acc.is_active ? 'Aktif' : 'Nonaktif'}
                                                        </span>
                                                    </div>
                                                    <div className="mt-0.5 text-[16px] font-extrabold tabular-nums text-[#1A110B]">
                                                        {acc.account_number}
                                                    </div>
                                                    <div className="truncate text-[12.5px] font-medium text-[#6E5644]">
                                                        a.n. {acc.account_holder}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditAccountModal(acc)}
                                                    className="compact-control inline-flex h-9 items-center gap-1 rounded-lg border border-[#DFD1C2] bg-white px-3 text-[12px] font-bold text-[#3D271A] hover:bg-[#F5EFE8]"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                    <span>Edit</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleAccount(acc)}
                                                    className="compact-control inline-flex h-9 items-center gap-1 rounded-lg border border-[#DFD1C2] bg-white px-3 text-[12px] font-bold text-[#5C4433] hover:bg-[#F5EFE8]"
                                                >
                                                    <Power className="h-3.5 w-3.5" aria-hidden="true" />
                                                    <span>{acc.is_active ? 'Nonaktifkan' : 'Aktifkan'}</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteAccount(acc)}
                                                    aria-label={`Hapus rekening ${acc.provider_name}`}
                                                    className="compact-control flex h-9 w-9 items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                )}
            </div>

            {/* MODAL TAMBAH / UBAH REKENING TRANSFER */}
            {accountModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A110B]/45 p-4 backdrop-blur-[2px]"
                    onClick={() => setAccountModalOpen(false)}
                    role="dialog"
                    aria-modal="true"
                    aria-label={editingAccount ? 'Ubah Rekening Transfer' : 'Tambah Rekening Transfer'}
                >
                    <div
                        className="flex max-h-[92dvh] w-full max-w-[490px] flex-col overflow-hidden rounded-2xl border border-[#E2D6C7] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex shrink-0 items-center justify-between border-b border-[#EFE7DD] bg-[#FCF9F5] px-6 py-4">
                            <h3 className="text-[16px] font-extrabold text-[#1A110B]">
                                {editingAccount ? 'Ubah Rekening Transfer' : 'Tambah Rekening Transfer'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setAccountModalOpen(false)}
                                aria-label="Tutup"
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] hover:bg-[#EFE7DD]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveAccount} className="space-y-4 overflow-y-auto p-6">
                            <div>
                                <label className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]">
                                    Bank atau E-Wallet
                                </label>

                                <button
                                    type="button"
                                    onClick={() => setProviderPickerOpen((prev) => !prev)}
                                    className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition ${
                                        providerPickerOpen
                                            ? 'border-[#8B5A2B] bg-white ring-2 ring-[#8B5A2B]/15'
                                            : 'border-[#D9C8B6] bg-[#FCF9F5] hover:border-[#B99C82]'
                                    }`}
                                >
                                    <div className="flex min-w-0 items-center gap-2.5">
                                        {selectedProviderObj ? (
                                            <>
                                                <BankLogoBadge
                                                    providerName={selectedProviderObj.name}
                                                    size="xs"
                                                />
                                                <div className="min-w-0">
                                                    <div className="truncate text-[13.5px] font-extrabold text-[#1A110B]">
                                                        {selectedProviderObj.name}
                                                    </div>
                                                    <div className="text-[11px] font-medium text-[#7A6250]">
                                                        {selectedProviderObj.type === 'bank'
                                                            ? 'Transfer Bank'
                                                            : 'E-Wallet'}
                                                    </div>
                                                </div>
                                            </>
                                        ) : customProviderMode ? (
                                            <>
                                                <BankLogoBadge
                                                    providerName={accountForm.data.provider_name}
                                                    size="xs"
                                                />
                                                <div className="min-w-0">
                                                    <div className="truncate text-[13.5px] font-bold text-[#1A110B]">
                                                        {accountForm.data.provider_name.trim() ||
                                                            'Bank / E-Wallet Lainnya'}
                                                    </div>
                                                    <div className="text-[11px] text-[#7A6250]">
                                                        Nama bank/e-wallet manual
                                                    </div>
                                                </div>
                                            </>
                                        ) : (
                                            <span className="px-1 text-[13.5px] text-[#8B7564]">
                                                Pilih Bank atau E-Wallet (BCA, Mandiri, DANA, dll.)
                                            </span>
                                        )}
                                    </div>
                                    <ChevronDown
                                        className={`h-4 w-4 shrink-0 text-[#7A6250] transition-transform ${
                                            providerPickerOpen ? 'rotate-180' : ''
                                        }`}
                                        aria-hidden="true"
                                    />
                                </button>

                                {providerPickerOpen && (
                                    <div className="mt-2 rounded-xl border border-[#DFD0BE] bg-[#FCF9F5] p-3 shadow-sm">
                                        <div className="relative">
                                            <Search
                                                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8D735F]"
                                                aria-hidden="true"
                                            />
                                            <input
                                                type="text"
                                                value={providerSearch}
                                                onChange={(e) => setProviderSearch(e.target.value)}
                                                placeholder="Cari BCA, BRI, Mandiri, DANA, GoPay..."
                                                className="h-[38px] w-full rounded-lg border border-[#D9C8B6] bg-white pr-3 pl-8 text-[13px] text-[#1A110B] placeholder-[#9B897A] outline-none focus:border-[#8B5A2B]"
                                            />
                                        </div>

                                        <div className="mt-3 max-h-[224px] space-y-3 overflow-y-auto pr-0.5">
                                            {filteredBankProviders.length > 0 && (
                                                <div>
                                                    <div className="mb-1.5 text-[10.5px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                                        Bank
                                                    </div>
                                                    <div className="grid grid-cols-3 gap-2">
                                                        {filteredBankProviders.map((provider) => {
                                                            const isSelected =
                                                                selectedProviderObj?.code === provider.code &&
                                                                !customProviderMode;
                                                            return (
                                                                <button
                                                                    key={provider.code}
                                                                    type="button"
                                                                    onClick={() => handleSelectProvider(provider)}
                                                                    className={`relative flex flex-col items-center justify-center rounded-xl border bg-white px-2 py-2.5 text-center transition ${
                                                                        isSelected
                                                                            ? 'border-2 border-[#8B5A2B] bg-[#FFFDFB] shadow-xs'
                                                                            : 'border-[#E6DACB] hover:border-[#C5A486] hover:bg-[#FFFDF9]'
                                                                    }`}
                                                                >
                                                                    {isSelected && (
                                                                        <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#8B5A2B] text-white">
                                                                            <Check className="h-2.5 w-2.5" aria-hidden="true" />
                                                                        </span>
                                                                    )}
                                                                    <div className="flex h-7 w-full items-center justify-center px-1">
                                                                        <img
                                                                            src={provider.logo}
                                                                            alt={`Logo ${provider.name}`}
                                                                            className="max-h-full max-w-full object-contain"
                                                                        />
                                                                    </div>
                                                                    <span className="mt-1.5 w-full truncate text-[11px] font-bold text-[#3D271A]">
                                                                        {provider.name}
                                                                    </span>
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}

                                            {filteredEwalletProviders.length > 0 && (
                                                <div>
                                                    <div className="mb-1.5 text-[10.5px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                                        E-Wallet
                                                    </div>
                                                    <div className="grid grid-cols-3 gap-2">
                                                        {filteredEwalletProviders.map((provider) => {
                                                            const isSelected =
                                                                selectedProviderObj?.code === provider.code &&
                                                                !customProviderMode;
                                                            return (
                                                                <button
                                                                    key={provider.code}
                                                                    type="button"
                                                                    onClick={() => handleSelectProvider(provider)}
                                                                    className={`relative flex flex-col items-center justify-center rounded-xl border bg-white px-2 py-2.5 text-center transition ${
                                                                        isSelected
                                                                            ? 'border-2 border-[#8B5A2B] bg-[#FFFDFB] shadow-xs'
                                                                            : 'border-[#E6DACB] hover:border-[#C5A486] hover:bg-[#FFFDF9]'
                                                                    }`}
                                                                >
                                                                    {isSelected && (
                                                                        <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#8B5A2B] text-white">
                                                                            <Check className="h-2.5 w-2.5" aria-hidden="true" />
                                                                        </span>
                                                                    )}
                                                                    <div className="flex h-7 w-full items-center justify-center px-1">
                                                                        <img
                                                                            src={provider.logo}
                                                                            alt={`Logo ${provider.name}`}
                                                                            className="max-h-full max-w-full object-contain"
                                                                        />
                                                                    </div>
                                                                    <span className="mt-1.5 w-full truncate text-[11px] font-bold text-[#3D271A]">
                                                                        {provider.name}
                                                                    </span>
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}

                                            {filteredBankProviders.length === 0 &&
                                                filteredEwalletProviders.length === 0 && (
                                                    <p className="py-4 text-center text-[12px] text-[#7A6250]">
                                                        Tidak ditemukan di daftar standar. Gunakan opsi di bawah untuk
                                                        mengetik nama bank lainnya.
                                                    </p>
                                                )}
                                        </div>

                                        <div className="mt-2.5 border-t border-[#EAE0D5] pt-2.5">
                                            <button
                                                type="button"
                                                onClick={handleEnableCustomProvider}
                                                className="compact-control flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#C9B39E] bg-white px-3 py-2 text-[12px] font-bold text-[#6F451E] hover:bg-[#FAF4EB]"
                                            >
                                                <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
                                                <span>Bank / E-Wallet Lainnya (ketik manual)</span>
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {customProviderMode && (
                                    <div className="mt-2.5">
                                        <label
                                            htmlFor="provider_name"
                                            className="mb-1 block text-[11.5px] font-bold text-[#6E5644]"
                                        >
                                            Nama Bank / E-Wallet Lainnya
                                        </label>
                                        <input
                                            id="provider_name"
                                            type="text"
                                            required
                                            value={accountForm.data.provider_name}
                                            onChange={(e) => accountForm.setData('provider_name', e.target.value)}
                                            placeholder="Contoh: Bank Jateng, Bank DKI, Bank Jatim"
                                            className="h-[42px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3.5 text-[13.5px] text-[#1A110B] outline-none focus:border-[#8B5A2B]"
                                        />
                                    </div>
                                )}

                                {accountForm.errors.provider_name && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                        {accountForm.errors.provider_name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="account_number"
                                    className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                >
                                    Nomor Rekening / Nomor HP E-Wallet
                                </label>
                                <input
                                    id="account_number"
                                    type="text"
                                    required
                                    value={accountForm.data.account_number}
                                    onChange={(e) => accountForm.setData('account_number', e.target.value)}
                                    placeholder="Contoh: 1234567890"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                />
                                {accountForm.errors.account_number && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                        {accountForm.errors.account_number}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="account_holder"
                                    className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                >
                                    Nama Pemilik Rekening
                                </label>
                                <input
                                    id="account_holder"
                                    type="text"
                                    required
                                    value={accountForm.data.account_holder}
                                    onChange={(e) => accountForm.setData('account_holder', e.target.value)}
                                    placeholder="Contoh: Kafe Putak Indonesia"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                />
                                {accountForm.errors.account_holder && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                        {accountForm.errors.account_holder}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2.5 border-t border-[#F0E7DD] pt-4">
                                <button
                                    type="button"
                                    onClick={() => setAccountModalOpen(false)}
                                    className="compact-control h-[42px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3425] hover:bg-[#FAF6F0]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={accountForm.processing || !accountForm.data.provider_name.trim()}
                                    className="compact-control h-[42px] rounded-xl bg-[#8B5A2B] px-5 text-[13.5px] font-extrabold text-white shadow-sm hover:bg-[#70461E] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {accountForm.processing ? 'Menyimpan...' : 'Simpan Rekening'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
