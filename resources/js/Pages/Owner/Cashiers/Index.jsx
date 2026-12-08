import { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    Eye,
    EyeOff,
    KeyRound,
    Lock,
    Mail,
    Plus,
    Power,
    ShieldCheck,
    UserCheck,
    UserPlus,
    Users,
    X,
} from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { kasirSwal } from '../../../utils/swal';

export default function CashiersIndex({ cashiers = [], planInfo = null }) {
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [resetTarget, setResetTarget] = useState(null);

    const createForm = useForm({
        name: '',
        email: '',
        password: '',
        pin: '',
    });

    const resetForm = useForm({
        password: '',
        pin: '',
    });

    const activeCount = cashiers.filter((c) => c.is_active).length;
    const inactiveCount = cashiers.length - activeCount;
    const maxCashiers = planInfo?.max_cashiers ?? 0;

    const openCreateModal = () => {
        createForm.reset();
        createForm.clearErrors();
        setShowPassword(false);
        setCreateModalOpen(true);
    };

    const handleCreate = (e) => {
        e.preventDefault();
        createForm.post('/kasir-akun', {
            preserveScroll: true,
            onSuccess: () => {
                createForm.reset();
                setCreateModalOpen(false);
            },
        });
    };

    const handleToggleStatus = (cashier) => {
        const nextAction = cashier.is_active ? 'menonaktifkan' : 'mengaktifkan kembali';
        kasirSwal
            .fire({
                icon: 'question',
                iconColor: '#8B5A2B',
                title: cashier.is_active ? 'Nonaktifkan Akun Kasir?' : 'Aktifkan Akun Kasir?',
                text: `Anda yakin ingin ${nextAction} akun ${cashier.name} (${cashier.email})?`,
                showCancelButton: true,
                confirmButtonText: cashier.is_active ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan',
                cancelButtonText: 'Batal',
            })
            .then((result) => {
                if (result.isConfirmed) {
                    router.patch(`/kasir-akun/${cashier.id}/status`, {}, { preserveScroll: true });
                }
            });
    };

    const openResetModal = (cashier) => {
        resetForm.reset();
        resetForm.clearErrors();
        setResetTarget(cashier);
    };

    const handleResetSubmit = (e) => {
        e.preventDefault();
        if (!resetTarget) {
            return;
        }
        resetForm.patch(`/kasir-akun/${resetTarget.id}/reset-kredensial`, {
            preserveScroll: true,
            onSuccess: () => {
                setResetTarget(null);
                resetForm.reset();
            },
        });
    };

    return (
        <AppLayout
            title="Kelola Akun Kasir"
            subtitle="Atur akun login karyawan kasir, status aktif, serta bantu pemulihan kata sandi dan PIN 6 digit"
            headerActions={
                <button
                    type="button"
                    onClick={openCreateModal}
                    className="compact-control inline-flex h-[42px] items-center gap-2 rounded-xl bg-[#8B5A2B] px-4 text-[13px] font-extrabold text-white shadow-[0_6px_14px_-5px_rgba(139,90,43,0.55)] transition hover:bg-[#70461E]"
                >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Tambah Akun Kasir</span>
                </button>
            }
        >
            <Head title="Kelola Akun Kasir" />

            <div className="space-y-5">
                {/* 3 Kartu Ringkasan Kuota & Status Tim Kasir */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-[#E2D6C7] bg-white p-5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[11.5px] font-bold tracking-wide text-[#7A6250] uppercase">
                                Kasir Aktif
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D]">
                                <UserCheck className="h-[18px] w-[18px]" aria-hidden="true" />
                            </div>
                        </div>
                        <div className="mt-2.5 text-[26px] leading-none font-extrabold tabular-nums text-[#1A110B]">
                            {activeCount}
                        </div>
                        <div className="mt-1.5 text-[12px] text-[#7A6250]">Dapat masuk ke layar kasir</div>
                    </div>

                    <div className="rounded-2xl border border-[#E2D6C7] bg-white p-5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[11.5px] font-bold tracking-wide text-[#7A6250] uppercase">
                                Nonaktif
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5EFE8] text-[#7A6250]">
                                <Users className="h-[18px] w-[18px]" aria-hidden="true" />
                            </div>
                        </div>
                        <div className="mt-2.5 text-[26px] leading-none font-extrabold tabular-nums text-[#1A110B]">
                            {inactiveCount}
                        </div>
                        <div className="mt-1.5 text-[12px] text-[#7A6250]">Akses kasir sementara dimatikan</div>
                    </div>

                    <div className="rounded-2xl border border-[#DFC9AE] bg-gradient-to-br from-white to-[#FBF4EA] p-5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[11.5px] font-extrabold tracking-wide text-[#7C4D25] uppercase">
                                Kuota Paket {planInfo?.name || 'Aktif'}
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8B5A2B] text-white">
                                <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
                            </div>
                        </div>
                        <div className="mt-2.5 flex items-baseline gap-1.5">
                            <span className="text-[26px] leading-none font-extrabold tabular-nums text-[#1A110B]">
                                {activeCount}
                            </span>
                            <span className="text-[14px] font-bold text-[#7A6250] tabular-nums">
                                / {maxCashiers > 0 ? `${maxCashiers} kasir` : 'Paket Starter'}
                            </span>
                        </div>
                        <div className="mt-1.5 text-[12px] text-[#7A6250]">
                            Butuh lebih banyak kasir?{' '}
                            <Link href="/paket-langganan" className="font-bold text-[#8B5A2B] hover:underline">
                                Lihat paket
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Catatan Hak Akses Kasir */}
                <div className="flex items-start gap-3 rounded-2xl border border-[#E6DACB] bg-[#FAF6F0] px-4 py-3.5 text-[12.5px] leading-relaxed text-[#5C4433]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                    <span>
                        Setiap kasir wajib memakai email pribadi. Akun kasir hanya dapat membuka{' '}
                        <strong className="font-bold text-[#1A110B]">Layar Kasir</strong> dan{' '}
                        <strong className="font-bold text-[#1A110B]">Riwayat Transaksi</strong> miliknya, serta tidak
                        dapat mengubah menu, pengaturan outlet, maupun membatalkan (void) transaksi.
                    </span>
                </div>

                {/* Daftar Akun Kasir Penuh */}
                <section className="overflow-hidden rounded-2xl border border-[#E2D6C7] bg-white shadow-2xs">
                    <div className="flex items-center justify-between border-b border-[#EFE7DD] px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-2.5">
                            <Users className="h-5 w-5 text-[#8B5A2B]" aria-hidden="true" />
                            <h2 className="text-[16px] font-extrabold text-[#1A110B]">
                                Daftar Akun Kasir ({cashiers.length})
                            </h2>
                        </div>
                    </div>

                    {cashiers.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E5D7C6] bg-[#FAF6F0] text-[#8B5A2B]">
                                <UserPlus className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <h3 className="mt-4 text-[16px] font-extrabold text-[#1A110B]">Belum ada akun kasir</h3>
                            <p className="mt-1 max-w-[380px] text-[13px] leading-relaxed text-[#7A6250]">
                                Tambahkan akun kasir untuk karyawan Anda agar mereka bisa mencatat pesanan dengan akun
                                terpisah dari akun pemilik.
                            </p>
                            <button
                                type="button"
                                onClick={openCreateModal}
                                className="mt-5 inline-flex h-[42px] items-center gap-2 rounded-xl bg-[#8B5A2B] px-5 text-[13.5px] font-extrabold text-white shadow-sm transition hover:bg-[#70461E]"
                            >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                <span>Tambah Akun Kasir Pertama</span>
                            </button>
                        </div>
                    ) : (
                        <div className="divide-y divide-[#F2EAE0]">
                            {cashiers.map((cashier) => {
                                const initials = cashier.name
                                    .split(' ')
                                    .filter(Boolean)
                                    .slice(0, 2)
                                    .map((p) => p[0])
                                    .join('')
                                    .toUpperCase();

                                return (
                                    <div
                                        key={cashier.id}
                                        className="flex flex-col justify-between gap-4 px-5 py-4 transition hover:bg-[#FCF9F5] sm:flex-row sm:items-center sm:px-6"
                                    >
                                        <div className="flex min-w-0 items-center gap-3.5">
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#8B5A2B] text-[14px] font-extrabold text-white">
                                                {initials}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="truncate text-[14.5px] font-extrabold text-[#1A110B]">
                                                        {cashier.name}
                                                    </span>
                                                    <span
                                                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                                            cashier.is_active
                                                                ? 'bg-[#DCFCE7] text-[#15803D]'
                                                                : 'bg-[#FEE2E2] text-[#B91C1C]'
                                                        }`}
                                                    >
                                                        {cashier.is_active ? (
                                                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                                        ) : null}
                                                        <span>{cashier.is_active ? 'Aktif' : 'Nonaktif'}</span>
                                                    </span>
                                                    {cashier.is_locked && (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-bold text-[#B45309]">
                                                            <Lock className="h-3 w-3" aria-hidden="true" />
                                                            Terkunci
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="mt-0.5 flex items-center gap-1.5 truncate text-[12.5px] font-medium text-[#7A6250]">
                                                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                    <span className="truncate">{cashier.email}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openResetModal(cashier)}
                                                className="compact-control inline-flex h-[38px] items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-3.5 text-[12.5px] font-bold text-[#3D271A] transition hover:bg-[#F5EFE8]"
                                            >
                                                <KeyRound className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                                <span>Reset Kata Sandi / PIN</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleToggleStatus(cashier)}
                                                className={`compact-control inline-flex h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-[12.5px] font-bold transition ${
                                                    cashier.is_active
                                                        ? 'border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]'
                                                        : 'border border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D] hover:bg-[#DCFCE7]'
                                                }`}
                                            >
                                                {cashier.is_active ? (
                                                    <>
                                                        <Power className="h-3.5 w-3.5" aria-hidden="true" />
                                                        <span>Nonaktifkan</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                                        <span>Aktifkan</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>

            {/* MODAL TAMBAH AKUN KASIR BARU (ANTI-AUTOFILL AKUN OWNER) */}
            {createModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A110B]/45 p-4 backdrop-blur-[2px]"
                    onClick={() => setCreateModalOpen(false)}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Tambah Akun Kasir Baru"
                >
                    <div
                        className="w-full max-w-[480px] overflow-hidden rounded-2xl border border-[#E2D6C7] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-[#EFE7DD] bg-[#FCF9F5] px-6 py-4">
                            <div>
                                <h3 className="text-[16.5px] font-extrabold text-[#1A110B]">Tambah Akun Kasir Baru</h3>
                                <p className="mt-0.5 text-[12px] text-[#7A6250]">
                                    Buat akun login khusus untuk karyawan kasir outlet Anda.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setCreateModalOpen(false)}
                                aria-label="Tutup"
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] hover:bg-[#EFE7DD] hover:text-[#1A110B]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleCreate} autoComplete="off" className="space-y-4 p-6">
                            <div>
                                <label
                                    htmlFor="new_cashier_name"
                                    className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                >
                                    Nama Lengkap Kasir
                                </label>
                                <input
                                    id="new_cashier_name"
                                    name="cashier_full_name"
                                    type="text"
                                    autoComplete="off"
                                    required
                                    value={createForm.data.name}
                                    onChange={(e) => createForm.setData('name', e.target.value)}
                                    placeholder="Contoh: Siti Rahma"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                />
                                {createForm.errors.name && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                        {createForm.errors.name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="new_cashier_email"
                                    className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                >
                                    Alamat Email Kasir
                                </label>
                                <input
                                    id="new_cashier_email"
                                    name="cashier_email_new"
                                    type="email"
                                    autoComplete="off"
                                    required
                                    value={createForm.data.email}
                                    onChange={(e) => createForm.setData('email', e.target.value)}
                                    placeholder="Contoh: sitirahma@gmail.com"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                />
                                {createForm.errors.email && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                        {createForm.errors.email}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="new_cashier_password"
                                    className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                >
                                    Kata Sandi Login (Minimal 8 Karakter)
                                </label>
                                <div className="relative">
                                    <input
                                        id="new_cashier_password"
                                        name="cashier_password_new"
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="new-password"
                                        required
                                        value={createForm.data.password}
                                        onChange={(e) => createForm.setData('password', e.target.value)}
                                        placeholder="Buat kata sandi kasir"
                                        className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] pr-11 pl-3.5 text-[14px] text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                        className="compact-control absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#7A6250]"
                                    >
                                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                                {createForm.errors.password && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                        {createForm.errors.password}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="new_cashier_pin"
                                    className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                >
                                    PIN 6 Digit (Untuk Aplikasi Android)
                                </label>
                                <input
                                    id="new_cashier_pin"
                                    name="cashier_pin_new"
                                    type="password"
                                    inputMode="numeric"
                                    autoComplete="new-password"
                                    maxLength={6}
                                    required
                                    value={createForm.data.pin}
                                    onChange={(e) =>
                                        createForm.setData('pin', e.target.value.replace(/\D/g, '').slice(0, 6))
                                    }
                                    placeholder="6 angka PIN"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] tracking-[0.22em] tabular-nums text-[#1A110B] outline-none placeholder:tracking-normal focus:border-[#8B5A2B] focus:bg-white"
                                />
                                {createForm.errors.pin && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                        {createForm.errors.pin}
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-2.5 border-t border-[#F0E7DD] pt-4">
                                <button
                                    type="button"
                                    onClick={() => setCreateModalOpen(false)}
                                    className="compact-control h-[42px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3425] hover:bg-[#FAF6F0]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={createForm.processing}
                                    className="compact-control inline-flex h-[42px] items-center gap-2 rounded-xl bg-[#8B5A2B] px-5 text-[13.5px] font-extrabold text-white shadow-sm transition hover:bg-[#70461E] disabled:opacity-60"
                                >
                                    <Plus className="h-4 w-4" aria-hidden="true" />
                                    <span>{createForm.processing ? 'Menyimpan...' : 'Simpan Akun Kasir'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL RESET KATA SANDI / PIN KASIR */}
            {resetTarget && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A110B]/45 p-4 backdrop-blur-[2px]"
                    onClick={() => setResetTarget(null)}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Reset Kata Sandi dan PIN Kasir"
                >
                    <div
                        className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#E2D6C7] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-[#EFE7DD] bg-[#FCF9F5] px-6 py-4">
                            <div>
                                <h3 className="text-[16px] font-extrabold text-[#1A110B]">
                                    Atur Ulang Akses Kasir
                                </h3>
                                <p className="mt-0.5 text-[12px] text-[#7A6250]">
                                    {resetTarget.name} ({resetTarget.email})
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setResetTarget(null)}
                                aria-label="Tutup"
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] hover:bg-[#EFE7DD] hover:text-[#1A110B]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleResetSubmit} autoComplete="off" className="space-y-4 p-6">
                            <p className="text-[12.5px] leading-relaxed text-[#6E5644]">
                                Isi salah satu atau keduanya. Jika akun sedang terkunci karena salah login, kunci akan
                                otomatis dibuka kembali.
                            </p>

                            <div>
                                <label
                                    htmlFor="reset_password"
                                    className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]"
                                >
                                    Kata Sandi Baru <span className="font-normal text-[#8B7564]">(Opsional)</span>
                                </label>
                                <input
                                    id="reset_password"
                                    type="password"
                                    autoComplete="new-password"
                                    value={resetForm.data.password}
                                    onChange={(e) => resetForm.setData('password', e.target.value)}
                                    placeholder="Kosongkan jika tidak diubah"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                />
                                {resetForm.errors.password && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                        {resetForm.errors.password}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="reset_pin" className="mb-1.5 block text-[12.5px] font-bold text-[#2B1C14]">
                                    PIN 6 Digit Baru <span className="font-normal text-[#8B7564]">(Opsional)</span>
                                </label>
                                <input
                                    id="reset_pin"
                                    type="password"
                                    inputMode="numeric"
                                    autoComplete="new-password"
                                    maxLength={6}
                                    value={resetForm.data.pin}
                                    onChange={(e) =>
                                        resetForm.setData('pin', e.target.value.replace(/\D/g, '').slice(0, 6))
                                    }
                                    placeholder="Kosongkan jika tidak diubah"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] tracking-[0.22em] tabular-nums text-[#1A110B] outline-none placeholder:tracking-normal focus:border-[#8B5A2B] focus:bg-white"
                                />
                                {resetForm.errors.pin && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                        {resetForm.errors.pin}
                                    </p>
                                )}
                            </div>

                            {resetForm.errors.reset && (
                                <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[12.5px] font-semibold text-[#B91C1C]">
                                    {resetForm.errors.reset}
                                </div>
                            )}

                            <div className="flex items-center justify-end gap-2.5 border-t border-[#F0E7DD] pt-4">
                                <button
                                    type="button"
                                    onClick={() => setResetTarget(null)}
                                    className="compact-control h-[42px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3425] hover:bg-[#FAF6F0]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={resetForm.processing}
                                    className="compact-control h-[42px] rounded-xl bg-[#8B5A2B] px-5 text-[13.5px] font-extrabold text-white shadow-sm transition hover:bg-[#70461E] disabled:opacity-60"
                                >
                                    {resetForm.processing ? 'Memperbarui...' : 'Simpan Perubahan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
