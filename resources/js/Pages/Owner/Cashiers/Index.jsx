import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Eye, EyeOff, KeyRound, Lock, Plus, Power, ShieldAlert, UserCheck, Users } from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { kasirSwal } from '../../../utils/swal';

export default function CashiersIndex({ cashiers = [] }) {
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

    const handleCreate = (e) => {
        e.preventDefault();
        createForm.post('/kasir-akun', {
            preserveScroll: true,
            onSuccess: () => createForm.reset(),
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
            subtitle="Tambahkan akun kasir outlet dan bantu atur ulang password atau PIN 6 digit karyawan"
        >
            <Head title="Kelola Akun Kasir" />

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                {/* Daftar Kasir */}
                <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs xl:col-span-7">
                    <div className="mb-4 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Users className="h-5 w-5 text-[#8B5A2B]" aria-hidden="true" />
                            <h2 className="text-[16px] font-extrabold text-[#26170F]">
                                Daftar Akun Kasir ({cashiers.length})
                            </h2>
                        </div>
                    </div>

                    {cashiers.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#DFD0BE] bg-[#FAF6F1] p-8 text-center">
                            <p className="text-[14px] font-bold text-[#3D271A]">Belum ada akun kasir</p>
                            <p className="mt-1 text-[13px] text-[#7C6350]">
                                Buat akun kasir melalui formulir di samping agar karyawan dapat membantu mencatat pesanan.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {cashiers.map((cashier) => {
                                const initials = cashier.name
                                    .split(' ')
                                    .slice(0, 2)
                                    .map((p) => p[0])
                                    .join('')
                                    .toUpperCase();

                                return (
                                    <div
                                        key={cashier.id}
                                        className="flex flex-col justify-between gap-4 rounded-xl border border-[#EAE0D5] bg-[#FAF6F1] p-4 sm:flex-row sm:items-center"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#8B5A2B] text-[14px] font-extrabold text-white">
                                                {initials}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="truncate text-[14.5px] font-extrabold text-[#26170F]">
                                                        {cashier.name}
                                                    </span>
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                                            cashier.is_active
                                                                ? 'bg-[#DCFCE7] text-[#15803D]'
                                                                : 'bg-[#FEE2E2] text-[#B91C1C]'
                                                        }`}
                                                    >
                                                        {cashier.is_active ? 'Aktif' : 'Nonaktif'}
                                                    </span>
                                                    {cashier.is_locked && (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-bold text-[#B45309]">
                                                            <Lock className="h-3 w-3" aria-hidden="true" />
                                                            Terkunci
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="mt-0.5 truncate text-[12.5px] font-medium text-[#6E5644]">
                                                    {cashier.email}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openResetModal(cashier)}
                                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DECBB6] bg-white px-3.5 py-2 text-[12.5px] font-bold text-[#4A3222] hover:bg-[#F3EAE0]"
                                            >
                                                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                                                <span>Reset Password / PIN</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleToggleStatus(cashier)}
                                                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-bold ${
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
                </div>

                {/* Form Tambah Kasir Baru */}
                <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs xl:col-span-5">
                    <h2 className="text-[16px] font-extrabold text-[#26170F]">Tambah Akun Kasir Baru</h2>
                    <p className="mt-1 mb-4 text-[12.5px] text-[#7C6350]">
                        Setiap kasir wajib memakai email sendiri. Kasir tidak dapat mengubah menu, pengaturan outlet, maupun
                        membatalkan (void) transaksi.
                    </p>

                    <form onSubmit={handleCreate} className="space-y-3.5">
                        <div>
                            <label htmlFor="cashier_name" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                Nama Lengkap Kasir
                            </label>
                            <input
                                id="cashier_name"
                                type="text"
                                required
                                value={createForm.data.name}
                                onChange={(e) => createForm.setData('name', e.target.value)}
                                placeholder="Contoh: Siti Rahma"
                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:bg-white"
                            />
                            {createForm.errors.name && (
                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{createForm.errors.name}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="cashier_email" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                Alamat Email Kasir (Wajib & Unik)
                            </label>
                            <input
                                id="cashier_email"
                                type="email"
                                required
                                value={createForm.data.email}
                                onChange={(e) => createForm.setData('email', e.target.value)}
                                placeholder="kasir@gmail.com"
                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:bg-white"
                            />
                            {createForm.errors.email && (
                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{createForm.errors.email}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="cashier_password" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                Password Login (Minimal 8 Karakter)
                            </label>
                            <div className="relative">
                                <input
                                    id="cashier_password"
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    value={createForm.data.password}
                                    onChange={(e) => createForm.setData('password', e.target.value)}
                                    placeholder="Buat password kasir"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] pr-11 pl-3.5 text-[14px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                                    className="compact-control absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#8C7360]"
                                >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                            {createForm.errors.password && (
                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{createForm.errors.password}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="cashier_pin" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                PIN 6 Digit (Khusus Aplikasi Android)
                            </label>
                            <input
                                id="cashier_pin"
                                type="password"
                                inputMode="numeric"
                                maxLength={6}
                                required
                                value={createForm.data.pin}
                                onChange={(e) => createForm.setData('pin', e.target.value.replace(/\D/g, '').slice(0, 6))}
                                placeholder="6 angka PIN"
                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[16px] font-bold tracking-[0.35em] tabular-nums text-[#26170F] outline-none focus:border-[#8B5A2B] focus:bg-white"
                            />
                            {createForm.errors.pin && (
                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{createForm.errors.pin}</p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={createForm.processing}
                            className="mt-2 flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14px] font-extrabold text-white shadow-sm hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-60"
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>{createForm.processing ? 'Menyimpan...' : 'Simpan Akun Kasir'}</span>
                        </button>
                    </form>
                </div>
            </div>

            {/* Modal Reset Password / PIN Kasir */}
            {resetTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#26170F]/50 p-4 backdrop-blur-[1px]">
                    <div className="w-full max-w-[440px] rounded-2xl border border-[#EAE0D5] bg-white p-6 shadow-2xl">
                        <div className="mb-3 flex items-center gap-2.5">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5EBE0] text-[#8B5A2B]">
                                <KeyRound className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <div>
                                <h3 className="text-[17px] font-extrabold text-[#26170F]">Reset Password / PIN Kasir</h3>
                                <p className="text-[12.5px] text-[#7C6350]">
                                    {resetTarget.name} ({resetTarget.email})
                                </p>
                            </div>
                        </div>

                        <div className="mb-4 flex items-start gap-2 rounded-xl bg-[#FAF6F1] p-3 text-[12px] text-[#6E5644]">
                            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                            <span>Kosongkan kolom yang tidak ingin diubah. Kunci percobaan salah login juga otomatis dibuka.</span>
                        </div>

                        {resetForm.errors.reset && (
                            <div className="mb-3 rounded-xl bg-[#FEF2F2] px-3 py-2 text-[12.5px] font-semibold text-[#B91C1C]">
                                {resetForm.errors.reset}
                            </div>
                        )}

                        <form onSubmit={handleResetSubmit} className="space-y-3.5">
                            <div>
                                <label htmlFor="reset_pw" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                    Password Baru (Opsional)
                                </label>
                                <input
                                    id="reset_pw"
                                    type="password"
                                    value={resetForm.data.password}
                                    onChange={(e) => resetForm.setData('password', e.target.value)}
                                    placeholder="Minimal 8 karakter"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] px-3.5 text-[14px] outline-none focus:border-[#8B5A2B]"
                                />
                                {resetForm.errors.password && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{resetForm.errors.password}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="reset_pin" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                    PIN 6 Digit Baru (Opsional)
                                </label>
                                <input
                                    id="reset_pin"
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={6}
                                    value={resetForm.data.pin}
                                    onChange={(e) => resetForm.setData('pin', e.target.value.replace(/\D/g, '').slice(0, 6))}
                                    placeholder="6 angka PIN baru"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] px-3.5 text-[16px] font-bold tracking-[0.35em] tabular-nums outline-none focus:border-[#8B5A2B]"
                                />
                                {resetForm.errors.pin && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{resetForm.errors.pin}</p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setResetTarget(null)}
                                    className="h-[44px] rounded-xl border border-[#DECBB6] bg-[#F6EFE7] px-4 text-[13.5px] font-bold text-[#4A3222]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={resetForm.processing}
                                    className="h-[44px] rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] px-5 text-[13.5px] font-bold text-white disabled:opacity-60"
                                >
                                    {resetForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
