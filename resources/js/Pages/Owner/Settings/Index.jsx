import { useRef, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Check,
    CreditCard,
    Image as ImageIcon,
    Landmark,
    Pencil,
    Percent,
    Plus,
    Power,
    Printer,
    QrCode,
    Store,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { kasirSwal } from '../../../utils/swal';

const SETTINGS_TABS = [
    { key: 'profile', label: 'Profil & Diskon', icon: Store },
    { key: 'receipt', label: 'Struk 58 mm & Logo', icon: Printer },
    { key: 'payments', label: 'Pembayaran (QRIS & Transfer)', icon: CreditCard },
];

export default function SettingsIndex({ paymentAccounts = [] }) {
    const { auth, timezones } = usePage().props;
    const outlet = auth?.outlet;

    const [activeTab, setActiveTab] = useState('profile');
    const qrisInputRef = useRef(null);
    const logoInputRef = useRef(null);
    const [qrisPreview, setQrisPreview] = useState(null);
    const [logoPreview, setLogoPreview] = useState(null);
    const [accountModalOpen, setAccountModalOpen] = useState(false);
    const [editingAccount, setEditingAccount] = useState(null);

    const profileForm = useForm({
        name: outlet?.name || '',
        address: outlet?.address || '',
        timezone: outlet?.timezone || 'Asia/Jakarta',
        receipt_footer: outlet?.receipt_footer || '',
        allow_discount: outlet?.allow_discount ?? true,
        max_discount_percent: String(outlet?.max_discount_percent ?? 100),
    });

    const qrisForm = useForm({ qris_image: null });
    const logoForm = useForm({ receipt_logo: null });
    const accountForm = useForm({
        provider_name: '',
        account_number: '',
        account_holder: '',
    });

    const handleSaveProfile = (e) => {
        e.preventDefault();
        profileForm.patch('/pengaturan/profil', { preserveScroll: true });
    };

    const handleSelectQrisFile = (e) => {
        const file = e.target.files?.[0];
        if (!file) {
            return;
        }
        qrisForm.setData('qris_image', file);
        setQrisPreview(URL.createObjectURL(file));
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

    const handleSelectLogoFile = (e) => {
        const file = e.target.files?.[0];
        if (!file) {
            return;
        }
        logoForm.setData('receipt_logo', file);
        setLogoPreview(URL.createObjectURL(file));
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

    const openCreateAccountModal = () => {
        setEditingAccount(null);
        accountForm.reset();
        accountForm.clearErrors();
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
        setAccountModalOpen(true);
    };

    const handleSaveAccount = (e) => {
        e.preventDefault();
        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                setAccountModalOpen(false);
                setEditingAccount(null);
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

    return (
        <AppLayout
            title="Pengaturan Outlet"
            subtitle="Kelola profil usaha, tampilan struk 58 mm, QRIS statis, dan rekening transfer secara terpisah dan rapi"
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

                {/* TAB 1: PROFIL OUTLET & ATURAN DISKON */}
                {activeTab === 'profile' && (
                    <form
                        onSubmit={handleSaveProfile}
                        className="max-w-[780px] overflow-hidden rounded-2xl border border-[#E2D6C7] bg-white shadow-2xs"
                    >
                        <div className="border-b border-[#EFE7DD] bg-[#FCF9F5] px-6 py-4">
                            <h2 className="text-[16px] font-extrabold text-[#1A110B]">Profil Usaha &amp; Aturan Diskon</h2>
                            <p className="mt-0.5 text-[12.5px] text-[#7A6250]">
                                Nama, alamat, dan zona waktu digunakan pada laporan harian serta kepala struk 58 mm.
                            </p>
                        </div>

                        <div className="space-y-5 p-6">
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

                            {/* Aturan Diskon dengan Toggle Switch Modern */}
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
                                                Kasir dapat menerapkan diskon nominal atau persen sesuai batas maksimal.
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
                                                profileForm.data.allow_discount ? 'translate-x-5' : 'translate-x-0.5'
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
                                            onChange={(e) => profileForm.setData('max_discount_percent', e.target.value)}
                                            className="h-[38px] w-24 rounded-xl border border-[#D9C8B6] bg-white px-3 text-center text-[14px] font-extrabold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B]"
                                        />
                                        <span className="text-[12px] text-[#7A6250]">dari total transaksi</span>
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end border-t border-[#F0E7DD] pt-4">
                                <button
                                    type="submit"
                                    disabled={profileForm.processing}
                                    className="compact-control inline-flex h-[44px] items-center gap-2 rounded-xl bg-[#8B5A2B] px-6 text-[13.5px] font-extrabold text-white shadow-sm transition hover:bg-[#70461E] disabled:opacity-60"
                                >
                                    <Check className="h-4 w-4" aria-hidden="true" />
                                    <span>{profileForm.processing ? 'Menyimpan...' : 'Simpan Profil & Diskon'}</span>
                                </button>
                            </div>
                        </div>
                    </form>
                )}

                {/* TAB 2: STRUK 58 MM & LOGO + LIVE PREVIEW */}
                {activeTab === 'receipt' && (
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
                        <div className="space-y-5 lg:col-span-7">
                            {/* Unggah Logo Struk Proporsional */}
                            <section className="rounded-2xl border border-[#E2D6C7] bg-white p-6 shadow-2xs">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <h2 className="text-[16px] font-extrabold text-[#1A110B]">Logo Struk 58 mm</h2>
                                        <p className="mt-0.5 text-[12.5px] text-[#7A6250]">
                                            Tampil di bagian atas struk thermal (format JPG, PNG, atau WebP maks. 1 MB).
                                        </p>
                                    </div>
                                    {outlet?.receipt_logo_url && (
                                        <button
                                            type="button"
                                            onClick={handleDeleteLogo}
                                            className="compact-control inline-flex h-8 items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 text-[11.5px] font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>Hapus</span>
                                        </button>
                                    )}
                                </div>

                                <form onSubmit={handleUploadLogo} className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                                    <div className="flex h-[104px] w-[104px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#DFD0BE] bg-[#FCF9F5] p-2">
                                        {displayedLogoUrl ? (
                                            <img
                                                src={displayedLogoUrl}
                                                alt="Logo struk outlet"
                                                className="max-h-full max-w-full object-contain"
                                            />
                                        ) : (
                                            <ImageIcon className="h-7 w-7 text-[#B6A18E]" aria-hidden="true" />
                                        )}
                                    </div>

                                    <div className="flex-1 space-y-2.5">
                                        <input
                                            ref={logoInputRef}
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={handleSelectLogoFile}
                                            className="hidden"
                                        />
                                        <div className="flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                onClick={() => logoInputRef.current?.click()}
                                                className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border border-[#D9C8B6] bg-[#FAF6F0] px-4 text-[13px] font-bold text-[#2B1C14] hover:bg-[#F2E9DD]"
                                            >
                                                <Upload className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                                <span>{displayedLogoUrl ? 'Ganti Logo' : 'Pilih Logo'}</span>
                                            </button>

                                            {logoForm.data.receipt_logo && (
                                                <button
                                                    type="submit"
                                                    disabled={logoForm.processing}
                                                    className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[13px] font-extrabold text-white hover:bg-[#70461E] disabled:opacity-60"
                                                >
                                                    <Check className="h-4 w-4" aria-hidden="true" />
                                                    <span>{logoForm.processing ? 'Mengunggah...' : 'Simpan Logo'}</span>
                                                </button>
                                            )}
                                        </div>
                                        {logoForm.errors.receipt_logo && (
                                            <p className="text-[12px] font-semibold text-[#DC2626]">
                                                {logoForm.errors.receipt_logo}
                                            </p>
                                        )}
                                        <p className="text-[11.5px] text-[#8B7564]">
                                            Tips: Gunakan logo berlatar putih atau transparan dengan kontras tinggi agar
                                            hasil cetak thermal 58 mm tajam.
                                        </p>
                                    </div>
                                </form>
                            </section>

                            {/* Teks Footer Struk */}
                            <form
                                onSubmit={handleSaveProfile}
                                className="rounded-2xl border border-[#E2D6C7] bg-white p-6 shadow-2xs"
                            >
                                <h2 className="text-[16px] font-extrabold text-[#1A110B]">Teks Ucapan Bawah Struk</h2>
                                <p className="mt-0.5 text-[12.5px] text-[#7A6250]">
                                    Muncul di bagian paling bawah struk, misalnya ucapan terima kasih atau akun media
                                    sosial kedai Anda.
                                </p>

                                <textarea
                                    rows={3}
                                    value={profileForm.data.receipt_footer}
                                    onChange={(e) => profileForm.setData('receipt_footer', e.target.value)}
                                    placeholder="Terima kasih sudah berkunjung! IG: @kafeanda"
                                    className="mt-4 w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 py-2.5 text-[14px] text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                />

                                <div className="mt-4 flex justify-end">
                                    <button
                                        type="submit"
                                        disabled={profileForm.processing}
                                        className="compact-control inline-flex h-[42px] items-center gap-2 rounded-xl bg-[#8B5A2B] px-5 text-[13px] font-extrabold text-white hover:bg-[#70461E] disabled:opacity-60"
                                    >
                                        <Check className="h-4 w-4" aria-hidden="true" />
                                        <span>{profileForm.processing ? 'Menyimpan...' : 'Simpan Teks Struk'}</span>
                                    </button>
                                </div>
                            </form>
                        </div>

                        {/* Pratinjau Langsung Struk Thermal 58 mm */}
                        <aside className="rounded-2xl border border-[#E2D6C7] bg-[#FAF6F0] p-6 lg:col-span-5">
                            <div className="mb-4 flex items-center justify-between">
                                <span className="text-[13px] font-extrabold text-[#1A110B]">
                                    Pratinjau Struk 58 mm
                                </span>
                                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#7A6250] ring-1 ring-[#E2D6C7]">
                                    Live Preview
                                </span>
                            </div>

                            <div className="mx-auto max-w-[270px] rounded-lg border-y-4 border-dashed border-[#D8C7B4] bg-white px-4 py-5 font-mono text-[11.5px] leading-relaxed text-[#1D130D] shadow-sm">
                                <div className="text-center">
                                    {displayedLogoUrl && (
                                        <img
                                            src={displayedLogoUrl}
                                            alt="Pratinjau logo struk"
                                            className="mx-auto mb-2 max-h-[46px] w-auto object-contain"
                                        />
                                    )}
                                    <div className="text-[13.5px] font-extrabold uppercase">
                                        {profileForm.data.name || 'NAMA OUTLET'}
                                    </div>
                                    {profileForm.data.address && (
                                        <div className="mt-0.5 text-[10.5px] text-[#5C4433]">
                                            {profileForm.data.address}
                                        </div>
                                    )}
                                </div>

                                <div className="my-3 border-t border-dashed border-[#CFC0AE]" />

                                <div className="space-y-0.5 text-[10.5px] text-[#5C4433]">
                                    <div className="flex justify-between">
                                        <span>No. Struk</span>
                                        <span className="font-bold text-[#1D130D]">INV-2026-0001</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Tipe</span>
                                        <span>Dine In</span>
                                    </div>
                                </div>

                                <div className="my-3 border-t border-dashed border-[#CFC0AE]" />

                                <div className="space-y-1.5">
                                    <div className="flex justify-between">
                                        <span>1x Es Kopi Susu</span>
                                        <span className="tabular-nums">Rp18.000</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>1x Croissant Butter</span>
                                        <span className="tabular-nums">Rp22.000</span>
                                    </div>
                                </div>

                                <div className="my-3 border-t border-dashed border-[#CFC0AE]" />

                                <div className="flex justify-between text-[12.5px] font-extrabold">
                                    <span>TOTAL</span>
                                    <span className="tabular-nums">Rp40.000</span>
                                </div>
                                <div className="mt-0.5 flex justify-between text-[10.5px] text-[#5C4433]">
                                    <span>Metode</span>
                                    <span>QRIS</span>
                                </div>

                                <div className="my-3 border-t border-dashed border-[#CFC0AE]" />

                                <p className="text-center text-[10.5px] whitespace-pre-line text-[#4A3425]">
                                    {profileForm.data.receipt_footer || 'Terima kasih atas kunjungan Anda!'}
                                </p>
                            </div>
                        </aside>
                    </div>
                )}

                {/* TAB 3: PEMBAYARAN (QRIS STATIS & REKENING TRANSFER) */}
                {activeTab === 'payments' && (
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
                        {/* Kiri (5 col): Gambar QRIS Statis (Persegi Proporsional) */}
                        <section className="rounded-2xl border border-[#E2D6C7] bg-white p-6 shadow-2xs lg:col-span-5">
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                                        <QrCode className="h-[18px] w-[18px]" aria-hidden="true" />
                                    </div>
                                    <div>
                                        <h2 className="text-[15.5px] font-extrabold text-[#1A110B]">QRIS Statis</h2>
                                        <p className="text-[12px] text-[#7A6250]">Ditampilkan ke pelanggan saat bayar QRIS</p>
                                    </div>
                                </div>
                                {outlet?.qris_image_url && (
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
                                <div className="mx-auto flex aspect-square max-w-[260px] flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#DFD0BE] bg-[#FCF9F5] p-4 text-center">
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
                                                Format JPG, PNG, atau WebP · Maks. 2 MB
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
                                        className="compact-control inline-flex h-[42px] items-center gap-1.5 rounded-xl border border-[#D9C8B6] bg-[#FAF6F0] px-4 text-[13px] font-bold text-[#2B1C14] hover:bg-[#F2E9DD]"
                                    >
                                        <Upload className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                        <span>{displayedQrisUrl ? 'Ganti Gambar QRIS' : 'Pilih Gambar QRIS'}</span>
                                    </button>

                                    {qrisForm.data.qris_image && (
                                        <button
                                            type="submit"
                                            disabled={qrisForm.processing}
                                            className="compact-control inline-flex h-[42px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-5 text-[13px] font-extrabold text-white hover:bg-[#70461E] disabled:opacity-60"
                                        >
                                            <Check className="h-4 w-4" aria-hidden="true" />
                                            <span>{qrisForm.processing ? 'Mengunggah...' : 'Simpan QRIS'}</span>
                                        </button>
                                    )}
                                </div>

                                {qrisForm.errors.qris_image && (
                                    <p className="mt-2.5 text-center text-[12px] font-semibold text-[#DC2626]">
                                        {qrisForm.errors.qris_image}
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
                                            Boleh lebih dari satu — ditampilkan sebagai pilihan transfer di kasir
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
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="rounded-lg bg-[#8B5A2B] px-2.5 py-0.5 text-[11.5px] font-extrabold text-white">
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
                                                <div className="mt-1.5 text-[16px] font-extrabold tabular-nums text-[#1A110B]">
                                                    {acc.account_number}
                                                </div>
                                                <div className="text-[12.5px] font-medium text-[#6E5644]">
                                                    a.n. {acc.account_holder}
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditAccountModal(acc)}
                                                    className="compact-control inline-flex h-9 items-center gap-1 rounded-lg border border-[#DFD1C2] bg-white px-3 text-[12px] font-bold text-[#3D271A] hover:bg-[#F5EFE8]"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                    <span>Ubah</span>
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
                        className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#E2D6C7] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-[#EFE7DD] bg-[#FCF9F5] px-6 py-4">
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

                        <form onSubmit={handleSaveAccount} className="space-y-4 p-6">
                            <div>
                                <label
                                    htmlFor="provider_name"
                                    className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                >
                                    Nama Bank atau E-Wallet
                                </label>
                                <input
                                    id="provider_name"
                                    type="text"
                                    required
                                    value={accountForm.data.provider_name}
                                    onChange={(e) => accountForm.setData('provider_name', e.target.value)}
                                    placeholder="Contoh: BCA, Mandiri, DANA, GoPay"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                />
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
                                    disabled={accountForm.processing}
                                    className="compact-control h-[42px] rounded-xl bg-[#8B5A2B] px-5 text-[13.5px] font-extrabold text-white shadow-sm hover:bg-[#70461E] disabled:opacity-60"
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
