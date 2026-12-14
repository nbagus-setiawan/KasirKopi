import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, Building2, CheckCircle2, Eye, EyeOff, KeyRound, Lock, MapPin, ShieldCheck } from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';

export default function ActivateSubscription({ invoice, submitUrl, timezones = {} }) {
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors } = useForm({
        outlet_address: '',
        timezone: 'Asia/Jakarta',
        password: '',
        password_confirmation: '',
        pin: '',
        pin_confirmation: '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post(submitUrl);
    };

    const timezoneEntries = Object.entries(timezones);

    return (
        <div className="min-h-dvh bg-[#F6F3EE] text-[#1D130D]">
            <Head title={`Aktivasi Akun KasirKopi ${invoice.plan_name}`} />

            <header className="border-b border-[#E7DED4] bg-white/95 backdrop-blur-md">
                <div className="mx-auto flex h-[64px] max-w-[680px] items-center justify-between px-4 sm:px-6">
                    <Link href="/" className="inline-flex items-center focus:outline-none">
                        <BrandLogo size={25} textClassName="text-[18px]" />
                    </Link>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-[11.5px] font-extrabold text-[#15803D]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Paket {invoice.plan_name} Aktif</span>
                    </span>
                </div>
            </header>

            <main className="mx-auto max-w-[640px] px-4 py-8 sm:px-6 sm:py-12">
                <div className="overflow-hidden rounded-[22px] border border-[#E5DBD0] bg-white shadow-[0_18px_48px_-18px_rgba(29,19,13,0.14)]">
                    {/* Header Eksekutif */}
                    <div className="bg-[#1E140E] px-6 py-6 text-white sm:px-8">
                        <div className="text-[11px] font-bold tracking-[0.1em] text-[#E3BE96] uppercase">
                            Aktivasi Akun Pemilik
                        </div>
                        <h1 className="mt-1.5 text-[22px] leading-snug font-extrabold tracking-tight sm:text-[24px]">
                            Buat Kata Sandi &amp; PIN KasirKopi
                        </h1>
                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-white/78">
                            Pembayaran invoice <strong className="text-white">{invoice.invoice_number}</strong> sudah
                            dikonfirmasi. Lengkapi kata sandi dan PIN untuk langsung masuk ke Dashboard.
                        </p>
                    </div>

                    {/* Ringkasan Identitas Terverifikasi */}
                    <div className="border-b border-[#EFE7DD] bg-[#FCF9F5] px-6 py-4 sm:px-8">
                        <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
                            <div className="flex items-center gap-2.5">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFE4D6] text-[#7C4D25]">
                                    <Building2 className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <div>
                                    <div className="font-extrabold text-[#1D130D]">
                                        {invoice.owner_name} ·{' '}
                                        <span className="text-[#7C4D25]">{invoice.outlet_name}</span>
                                    </div>
                                    <div className="text-[12px] text-[#7A6453]">{invoice.email}</div>
                                </div>
                            </div>
                            <span className="rounded-lg bg-[#EFE4D6] px-2.5 py-1 text-[11.5px] font-bold text-[#6F451E]">
                                {invoice.plan_name} · {invoice.cycle_label}
                            </span>
                        </div>
                    </div>

                    {/* Formulir Set Password & PIN */}
                    <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-8">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="act_password"
                                    className="mb-1.5 block text-[12.5px] font-bold text-[#3D271A]"
                                >
                                    Kata Sandi Login
                                </label>
                                <div className="relative">
                                    <Lock
                                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9B897A]"
                                        aria-hidden="true"
                                    />
                                    <input
                                        id="act_password"
                                        type={showPassword ? 'text' : 'password'}
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        placeholder="Minimal 8 karakter"
                                        autoComplete="new-password"
                                        required
                                        className="h-[46px] w-full rounded-xl border border-[#DFD2C4] bg-[#FCFBF9] pr-11 pl-10 text-[14px] text-[#1D130D] placeholder-[#A89788] focus:border-[#7C4D25] focus:bg-white focus:outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        className="compact-control absolute top-1/2 right-3 -translate-y-1/2 text-[#8B7665] hover:text-[#1D130D]"
                                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                                    >
                                        {showPassword ? (
                                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                                        ) : (
                                            <Eye className="h-4 w-4" aria-hidden="true" />
                                        )}
                                    </button>
                                </div>
                                {errors.password && (
                                    <p className="mt-1 text-[12px] font-medium text-[#DC2626]">{errors.password}</p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="act_password_confirm"
                                    className="mb-1.5 block text-[12.5px] font-bold text-[#3D271A]"
                                >
                                    Ulangi Kata Sandi
                                </label>
                                <div className="relative">
                                    <Lock
                                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9B897A]"
                                        aria-hidden="true"
                                    />
                                    <input
                                        id="act_password_confirm"
                                        type={showPassword ? 'text' : 'password'}
                                        value={data.password_confirmation}
                                        onChange={(e) => setData('password_confirmation', e.target.value)}
                                        placeholder="Ketik ulang kata sandi"
                                        autoComplete="new-password"
                                        required
                                        className="h-[46px] w-full rounded-xl border border-[#DFD2C4] bg-[#FCFBF9] pr-3.5 pl-10 text-[14px] text-[#1D130D] placeholder-[#A89788] focus:border-[#7C4D25] focus:bg-white focus:outline-none"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="act_pin" className="mb-1.5 block text-[12.5px] font-bold text-[#3D271A]">
                                    PIN Keamanan (6 Digit)
                                </label>
                                <div className="relative">
                                    <KeyRound
                                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9B897A]"
                                        aria-hidden="true"
                                    />
                                    <input
                                        id="act_pin"
                                        type="password"
                                        inputMode="numeric"
                                        maxLength={6}
                                        value={data.pin}
                                        onChange={(e) => setData('pin', e.target.value.replace(/\D/g, '').slice(0, 6))}
                                        placeholder="6 digit angka"
                                        required
                                        className="h-[46px] w-full rounded-xl border border-[#DFD2C4] bg-[#FCFBF9] pr-3.5 pl-10 text-[14px] tracking-[0.2em] tabular-nums text-[#1D130D] placeholder:tracking-normal placeholder-[#A89788] focus:border-[#7C4D25] focus:bg-white focus:outline-none"
                                    />
                                </div>
                                {errors.pin && (
                                    <p className="mt-1 text-[12px] font-medium text-[#DC2626]">{errors.pin}</p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="act_pin_confirm"
                                    className="mb-1.5 block text-[12.5px] font-bold text-[#3D271A]"
                                >
                                    Ulangi PIN (6 Digit)
                                </label>
                                <div className="relative">
                                    <KeyRound
                                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9B897A]"
                                        aria-hidden="true"
                                    />
                                    <input
                                        id="act_pin_confirm"
                                        type="password"
                                        inputMode="numeric"
                                        maxLength={6}
                                        value={data.pin_confirmation}
                                        onChange={(e) =>
                                            setData('pin_confirmation', e.target.value.replace(/\D/g, '').slice(0, 6))
                                        }
                                        placeholder="Ulangi 6 digit angka"
                                        required
                                        className="h-[46px] w-full rounded-xl border border-[#DFD2C4] bg-[#FCFBF9] pr-3.5 pl-10 text-[14px] tracking-[0.2em] tabular-nums text-[#1D130D] placeholder:tracking-normal placeholder-[#A89788] focus:border-[#7C4D25] focus:bg-white focus:outline-none"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 border-t border-[#F2EAE0] pt-4 sm:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="act_address"
                                    className="mb-1.5 block text-[12.5px] font-bold text-[#3D271A]"
                                >
                                    Alamat Outlet <span className="font-normal text-[#8B7665]">(Opsional)</span>
                                </label>
                                <div className="relative">
                                    <MapPin
                                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9B897A]"
                                        aria-hidden="true"
                                    />
                                    <input
                                        id="act_address"
                                        type="text"
                                        value={data.outlet_address}
                                        onChange={(e) => setData('outlet_address', e.target.value)}
                                        placeholder="Jl. Mawar No. 12, Kota Anda"
                                        className="h-[46px] w-full rounded-xl border border-[#DFD2C4] bg-[#FCFBF9] pr-3.5 pl-10 text-[14px] text-[#1D130D] placeholder-[#A89788] focus:border-[#7C4D25] focus:bg-white focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="act_tz" className="mb-1.5 block text-[12.5px] font-bold text-[#3D271A]">
                                    Zona Waktu Outlet
                                </label>
                                <select
                                    id="act_tz"
                                    value={data.timezone}
                                    onChange={(e) => setData('timezone', e.target.value)}
                                    className="h-[46px] w-full rounded-xl border border-[#DFD2C4] bg-[#FCFBF9] px-3.5 text-[14px] text-[#1D130D] focus:border-[#7C4D25] focus:bg-white focus:outline-none"
                                >
                                    {timezoneEntries.map(([tzKey, meta]) => (
                                        <option key={tzKey} value={tzKey}>
                                            {meta.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="flex items-start gap-2.5 rounded-xl bg-[#FAF6F0] p-3.5 text-[12px] leading-relaxed text-[#624E3E]">
                            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                            <span>
                                Kata sandi digunakan untuk masuk ke web KasirKopi, sedangkan PIN 6 digit digunakan untuk
                                masuk cepat pada aplikasi Android KasirKopi.
                            </span>
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#7C4D25] px-6 text-[14.5px] font-extrabold text-white shadow-[0_10px_24px_-6px_rgba(124,77,37,0.45)] transition hover:bg-[#663E1C] disabled:opacity-60"
                        >
                            <span>{processing ? 'Mengaktifkan Akun...' : 'Aktifkan Akun & Masuk ke Dashboard'}</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                    </form>
                </div>
            </main>
        </div>
    );
}
