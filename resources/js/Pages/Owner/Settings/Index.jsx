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

export default function SettingsIndex({ paymentAccounts = [] }) {
    const { auth, timezones } = usePage().props;
    const outlet = auth?.outlet;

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

    const qrisForm = useForm({
        qris_image: null,
    });

    const logoForm = useForm({
        receipt_logo: null,
    });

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
                customClass: {
                    confirmButton: 'kasirkopi-swal-danger',
                },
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
                customClass: {
                    confirmButton: 'kasirkopi-swal-danger',
                },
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
                customClass: {
                    confirmButton: 'kasirkopi-swal-danger',
                },
            })
            .then((result) => {
                if (result.isConfirmed) {
                    router.delete(`/pengaturan/rekening/${acc.id}`, { preserveScroll: true });
                }
            });
    };

    const displayedQrisUrl = qrisPreview || outlet?.qris_image_url;
    const displayedLogoUrl = logoPreview || outlet?.receipt_logo_url;

    return (
        <AppLayout
            title="Pengaturan Outlet"
            subtitle="Kelola profil kafe, aturan diskon kasir, logo struk 58 mm, QRIS statis, dan rekening transfer"
        >
            <Head title="Pengaturan Outlet" />

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                {/* Kartu 1: Profil Outlet & Aturan Diskon */}
                <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs">
                    <div className="mb-4 flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5EBE0] text-[#8B5A2B]">
                            <Store className="h-[18px] w-[18px]" aria-hidden="true" />
                        </div>
                        <div>
                            <h2 className="text-[15.5px] font-extrabold text-[#26170F]">Profil Outlet & Aturan Diskon</h2>
                            <p className="text-[12px] text-[#7C6350]">Identitas kepala struk serta batas diskon kasir</p>
                        </div>
                    </div>

                    <form onSubmit={handleSaveProfile} className="space-y-3.5">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label htmlFor="outlet_name" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                    Nama Outlet (Kepala Struk)
                                </label>
                                <input
                                    id="outlet_name"
                                    type="text"
                                    required
                                    value={profileForm.data.name}
                                    onChange={(e) => profileForm.setData('name', e.target.value)}
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                />
                                {profileForm.errors.name && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{profileForm.errors.name}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="outlet_tz" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                    Zona Waktu Tampilan
                                </label>
                                <select
                                    id="outlet_tz"
                                    value={profileForm.data.timezone}
                                    onChange={(e) => profileForm.setData('timezone', e.target.value)}
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3 text-[13.5px] font-medium outline-none focus:border-[#8B5A2B] focus:bg-white"
                                >
                                    {Object.entries(timezones || {}).map(([tzKey, tzMeta]) => (
                                        <option key={tzKey} value={tzKey}>
                                            {tzMeta.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label htmlFor="outlet_address" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                Alamat Outlet
                            </label>
                            <textarea
                                id="outlet_address"
                                rows={2}
                                required
                                value={profileForm.data.address}
                                onChange={(e) => profileForm.setData('address', e.target.value)}
                                className="w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 py-2.5 text-[14px] outline-none focus:border-[#8B5A2B] focus:bg-white"
                            />
                            {profileForm.errors.address && (
                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{profileForm.errors.address}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="receipt_footer" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                Teks Ucapan Bawah Struk
                            </label>
                            <textarea
                                id="receipt_footer"
                                rows={2}
                                value={profileForm.data.receipt_footer}
                                onChange={(e) => profileForm.setData('receipt_footer', e.target.value)}
                                placeholder="Terima kasih sudah berkunjung!"
                                className="w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 py-2.5 text-[14px] outline-none focus:border-[#8B5A2B] focus:bg-white"
                            />
                        </div>

                        {/* Aturan Diskon */}
                        <div className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F1] p-3.5">
                            <div className="mb-2 flex items-center gap-2 text-[13px] font-extrabold text-[#26170F]">
                                <Percent className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                <span>Aturan Diskon di Layar Kasir</span>
                            </div>

                            <label className="flex cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-[#3D271A]">
                                <input
                                    type="checkbox"
                                    checked={profileForm.data.allow_discount}
                                    onChange={(e) => profileForm.setData('allow_discount', e.target.checked)}
                                    className="h-4 w-4 rounded accent-[#8B5A2B]"
                                />
                                <span>Izinkan kasir memberikan diskon (nominal atau persen)</span>
                            </label>

                            {profileForm.data.allow_discount && (
                                <div className="mt-3 flex flex-wrap items-center gap-3">
                                    <label
                                        htmlFor="max_discount_percent"
                                        className="text-[12.5px] font-bold text-[#5C4332]"
                                    >
                                        Batas Maksimal Diskon Persen (%):
                                    </label>
                                    <input
                                        id="max_discount_percent"
                                        type="text"
                                        inputMode="numeric"
                                        value={profileForm.data.max_discount_percent}
                                        onChange={(e) =>
                                            profileForm.setData(
                                                'max_discount_percent',
                                                String(Math.min(100, Number(e.target.value.replace(/\D/g, '') || 0))),
                                            )
                                        }
                                        className="h-[38px] w-[88px] rounded-lg border border-[#D9C8B6] bg-white px-3 text-center text-[14px] font-extrabold tabular-nums outline-none focus:border-[#8B5A2B]"
                                    />
                                </div>
                            )}
                        </div>

                        <div className="flex items-start gap-2.5 rounded-xl border border-[#EFE5DA] bg-[#FCF9F5] p-3 text-[12px] text-[#5C4332]">
                            <Printer className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                            <span>
                                Cetak struk lewat browser otomatis menyesuaikan lebar kertas thermal{' '}
                                <strong className="font-extrabold">58 mm</strong>.
                            </span>
                        </div>

                        <button
                            type="submit"
                            disabled={profileForm.processing}
                            className="flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14px] font-bold text-white shadow-sm hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-60"
                        >
                            <Check className="h-4 w-4" aria-hidden="true" />
                            <span>{profileForm.processing ? 'Menyimpan...' : 'Simpan Profil & Aturan Diskon'}</span>
                        </button>
                    </form>
                </div>

                {/* Kartu 2: Logo Struk & QRIS Statis */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    {/* Logo Struk 58 mm */}
                    <div className="flex flex-col rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs">
                        <div className="mb-3 flex items-center gap-2.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5EBE0] text-[#8B5A2B]">
                                <ImageIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                            </div>
                            <div>
                                <h2 className="text-[15px] font-extrabold text-[#26170F]">Logo Struk 58 mm</h2>
                                <p className="text-[11.5px] text-[#7C6350]">Tampil di bagian atas struk</p>
                            </div>
                        </div>

                        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#DFCDB8] bg-[#FAF6F1] p-4 text-center">
                            {displayedLogoUrl ? (
                                <>
                                    <img
                                        src={displayedLogoUrl}
                                        alt="Pratinjau Logo Struk Outlet"
                                        className="max-h-[120px] w-auto rounded-xl border border-[#EAE0D5] bg-white p-2 object-contain"
                                    />
                                    <span className="mt-2.5 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                                        {logoPreview ? 'Siap disimpan' : 'Logo terpasang'}
                                    </span>
                                </>
                            ) : (
                                <div className="py-5">
                                    <ImageIcon className="mx-auto h-10 w-10 text-[#B58253]" aria-hidden="true" />
                                    <p className="mt-2 text-[13px] font-bold text-[#3D271A]">Belum ada logo</p>
                                    <p className="mt-1 text-[11.5px] text-[#7C6350]">JPG/PNG/WebP maks. 1 MB</p>
                                </div>
                            )}
                        </div>

                        {logoForm.errors.receipt_logo && (
                            <p className="mt-2 text-[12px] font-semibold text-[#DC2626]">
                                {logoForm.errors.receipt_logo}
                            </p>
                        )}

                        <form onSubmit={handleUploadLogo} className="mt-3.5 space-y-2">
                            <input
                                ref={logoInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleSelectLogoFile}
                                className="hidden"
                            />
                            <button
                                type="button"
                                onClick={() => logoInputRef.current?.click()}
                                className="flex h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#DECBB6] bg-[#F6EFE7] text-[13px] font-bold text-[#4A3222] hover:bg-[#EFE4D6]"
                            >
                                <Upload className="h-4 w-4" aria-hidden="true" />
                                <span>{displayedLogoUrl ? 'Ganti Logo' : 'Pilih Logo'}</span>
                            </button>

                            {logoForm.data.receipt_logo && (
                                <button
                                    type="submit"
                                    disabled={logoForm.processing}
                                    className="flex h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#8B5A2B] text-[13px] font-bold text-white"
                                >
                                    <Check className="h-4 w-4" aria-hidden="true" />
                                    <span>{logoForm.processing ? 'Mengunggah...' : 'Simpan Logo'}</span>
                                </button>
                            )}

                            {outlet?.receipt_logo_url && !logoForm.data.receipt_logo && (
                                <button
                                    type="button"
                                    onClick={handleDeleteLogo}
                                    className="flex h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[12.5px] font-bold text-[#B91C1C]"
                                >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Hapus Logo</span>
                                </button>
                            )}
                        </form>
                    </div>

                    {/* Gambar QRIS Statis */}
                    <div className="flex flex-col rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs">
                        <div className="mb-3 flex items-center gap-2.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DBEAFE] text-[#1D4ED8]">
                                <QrCode className="h-[18px] w-[18px]" aria-hidden="true" />
                            </div>
                            <div>
                                <h2 className="text-[15px] font-extrabold text-[#26170F]">Gambar QRIS Statis</h2>
                                <p className="text-[11.5px] text-[#7C6350]">Tampil saat pembayaran QRIS</p>
                            </div>
                        </div>

                        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#DFCDB8] bg-[#FAF6F1] p-4 text-center">
                            {displayedQrisUrl ? (
                                <>
                                    <img
                                        src={displayedQrisUrl}
                                        alt="Pratinjau QRIS Statis Outlet"
                                        className="max-h-[160px] w-auto rounded-xl border border-[#EAE0D5] bg-white p-1.5 object-contain"
                                    />
                                    <span className="mt-2.5 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                                        {qrisPreview ? 'Siap disimpan' : 'QRIS terpasang'}
                                    </span>
                                </>
                            ) : (
                                <div className="py-5">
                                    <QrCode className="mx-auto h-10 w-10 text-[#B58253]" aria-hidden="true" />
                                    <p className="mt-2 text-[13px] font-bold text-[#3D271A]">Belum ada QRIS</p>
                                    <p className="mt-1 text-[11.5px] text-[#7C6350]">JPG/PNG/WebP maks. 2 MB</p>
                                </div>
                            )}
                        </div>

                        {qrisForm.errors.qris_image && (
                            <p className="mt-2 text-[12px] font-semibold text-[#DC2626]">{qrisForm.errors.qris_image}</p>
                        )}

                        <form onSubmit={handleUploadQris} className="mt-3.5 space-y-2">
                            <input
                                ref={qrisInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleSelectQrisFile}
                                className="hidden"
                            />
                            <button
                                type="button"
                                onClick={() => qrisInputRef.current?.click()}
                                className="flex h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#DECBB6] bg-[#F6EFE7] text-[13px] font-bold text-[#4A3222] hover:bg-[#EFE4D6]"
                            >
                                <Upload className="h-4 w-4" aria-hidden="true" />
                                <span>{displayedQrisUrl ? 'Ganti QRIS' : 'Pilih QRIS'}</span>
                            </button>

                            {qrisForm.data.qris_image && (
                                <button
                                    type="submit"
                                    disabled={qrisForm.processing}
                                    className="flex h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#8B5A2B] text-[13px] font-bold text-white"
                                >
                                    <Check className="h-4 w-4" aria-hidden="true" />
                                    <span>{qrisForm.processing ? 'Mengunggah...' : 'Simpan QRIS'}</span>
                                </button>
                            )}

                            {outlet?.qris_image_url && !qrisForm.data.qris_image && (
                                <button
                                    type="button"
                                    onClick={handleDeleteQris}
                                    className="flex h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[12.5px] font-bold text-[#B91C1C]"
                                >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Hapus QRIS</span>
                                </button>
                            )}
                        </form>
                    </div>
                </div>

                {/* Kartu 3: Daftar Rekening Transfer (Full Width) */}
                <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs xl:col-span-2">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                                <Landmark className="h-[18px] w-[18px]" aria-hidden="true" />
                            </div>
                            <div>
                                <h2 className="text-[15.5px] font-extrabold text-[#26170F]">Rekening Bank & E-Wallet Transfer</h2>
                                <p className="text-[12px] text-[#7C6350]">Boleh lebih dari satu — ditampilkan sebagai pilihan transfer di kasir</p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={openCreateAccountModal}
                            className="compact-control inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[13px] font-bold text-white hover:bg-[#6F451E]"
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>Tambah Rekening</span>
                        </button>
                    </div>

                    {paymentAccounts.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[#DFD0BE] bg-[#FAF6F1] p-8 text-center">
                            <CreditCard className="mx-auto h-10 w-10 text-[#B58253]" aria-hidden="true" />
                            <p className="mt-3 text-[13.5px] font-bold text-[#3D271A]">Belum ada rekening transfer</p>
                            <p className="mt-1 text-[12px] text-[#7C6350]">
                                Tambahkan rekening bank atau e-wallet agar kasir dapat menerima pembayaran transfer.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                            {paymentAccounts.map((acc) => (
                                <div key={acc.id} className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F1] p-4">
                                    <div className="flex items-center gap-2">
                                        <span className="text-[12px] font-extrabold tracking-wide text-[#8B5A2B] uppercase">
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
                                    <div className="mt-1 text-[16px] font-extrabold tabular-nums text-[#26170F]">
                                        {acc.account_number}
                                    </div>
                                    <div className="text-[12.5px] font-medium text-[#6E5644]">
                                        a.n. {acc.account_holder}
                                    </div>

                                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#EAE0D5] pt-2.5">
                                        <button
                                            type="button"
                                            onClick={() => handleToggleAccount(acc)}
                                            className="compact-control inline-flex h-8 items-center gap-1 rounded-lg border border-[#DECBB6] bg-white px-2.5 text-[12px] font-bold text-[#4A3222] hover:bg-[#F3EAE0]"
                                        >
                                            <Power className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>{acc.is_active ? 'Nonaktifkan' : 'Aktifkan'}</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => openEditAccountModal(acc)}
                                            className="compact-control inline-flex h-8 items-center gap-1 rounded-lg border border-[#DECBB6] bg-white px-2.5 text-[12px] font-bold text-[#4A3222] hover:bg-[#F3EAE0]"
                                        >
                                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>Ubah</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteAccount(acc)}
                                            className="compact-control ml-auto inline-flex h-8 items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 text-[12px] font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>Hapus</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Modal Tambah / Ubah Rekening Transfer */}
            {accountModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#26170F]/50 p-4 backdrop-blur-[1px]">
                    <div className="w-full max-w-[440px] rounded-2xl border border-[#EAE0D5] bg-white p-6 shadow-2xl">
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-[17.5px] font-extrabold text-[#26170F]">
                                {editingAccount ? 'Ubah Rekening Transfer' : 'Tambah Rekening Transfer'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setAccountModalOpen(false)}
                                aria-label="Tutup jendela"
                                className="compact-control flex h-9 w-9 items-center justify-center rounded-lg text-[#7C6350] hover:bg-[#F5EBE0]"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveAccount} className="space-y-3.5">
                            <div>
                                <label htmlFor="provider_name" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                    Nama Bank atau E-Wallet
                                </label>
                                <input
                                    id="provider_name"
                                    type="text"
                                    required
                                    value={accountForm.data.provider_name}
                                    onChange={(e) => accountForm.setData('provider_name', e.target.value)}
                                    placeholder="Contoh: BCA, Mandiri, SeaBank, DANA, GoPay"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] px-3.5 text-[14px] outline-none focus:border-[#8B5A2B]"
                                />
                            </div>
                            <div>
                                <label htmlFor="account_number" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                    Nomor Rekening / Nomor HP
                                </label>
                                <input
                                    id="account_number"
                                    type="text"
                                    required
                                    value={accountForm.data.account_number}
                                    onChange={(e) => accountForm.setData('account_number', e.target.value)}
                                    placeholder="Contoh: 8291044219"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] px-3.5 text-[14px] font-bold tabular-nums outline-none focus:border-[#8B5A2B]"
                                />
                            </div>
                            <div>
                                <label htmlFor="account_holder" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                    Nama Pemilik Rekening
                                </label>
                                <input
                                    id="account_holder"
                                    type="text"
                                    required
                                    value={accountForm.data.account_holder}
                                    onChange={(e) => accountForm.setData('account_holder', e.target.value)}
                                    placeholder="Contoh: Andi Pratama"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] px-3.5 text-[14px] outline-none focus:border-[#8B5A2B]"
                                />
                            </div>
                            <div className="flex justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setAccountModalOpen(false)}
                                    className="h-[44px] rounded-xl border border-[#DECBB6] bg-[#F6EFE7] px-4 text-[13.5px] font-bold text-[#4A3222]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={accountForm.processing}
                                    className="h-[44px] rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] px-5 text-[13.5px] font-bold text-white disabled:opacity-60"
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
