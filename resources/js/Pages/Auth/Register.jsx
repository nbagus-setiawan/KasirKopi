import { useEffect, useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Check, Copy, Eye, EyeOff, Info, Smartphone } from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import AuthSplitLayout from '../../Layouts/AuthSplitLayout';
import { getOrCreateDeviceId } from '../../utils/deviceId';
import { formatRupiah } from '../../utils/format';
import { kasirToast } from '../../utils/swal';

const STEPS = [
    { number: 1, label: 'Data Outlet' },
    { number: 2, label: 'Password' },
    { number: 3, label: 'PIN 6 Digit' },
];

export default function Register({ initialLicenseType = 'offline_lifetime', licenses = [] }) {
    const { timezones } = usePage().props;
    const [step, setStep] = useState(1);
    const [stepError, setStepError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        owner_name: '',
        email: '',
        outlet_name: '',
        outlet_address: '',
        timezone: 'Asia/Jakarta',
        license_type: initialLicenseType,
        device_id: '',
        password: '',
        password_confirmation: '',
        pin: '',
        pin_confirmation: '',
    });

    useEffect(() => {
        setData('device_id', getOrCreateDeviceId());
    }, []);

    const handleCopyDeviceId = () => {
        if (navigator.clipboard && data.device_id) {
            navigator.clipboard.writeText(data.device_id);
            kasirToast.fire({
                icon: 'success',
                iconColor: '#15803D',
                title: 'ID Perangkat disalin.',
            });
        }
    };

    const handleNextStep = () => {
        setStepError('');

        if (step === 1) {
            if (!data.owner_name.trim() || !data.email.trim() || !data.outlet_name.trim() || !data.outlet_address.trim()) {
                setStepError('Lengkapi seluruh data pemilik dan outlet sebelum melanjutkan.');
                return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
                setStepError('Format alamat email belum valid.');
                return;
            }
            setStep(2);
            return;
        }

        if (step === 2) {
            if (data.password.length < 8) {
                setStepError('Password minimal terdiri dari 8 karakter.');
                return;
            }
            if (data.password !== data.password_confirmation) {
                setStepError('Konfirmasi password belum cocok.');
                return;
            }
            setStep(3);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setStepError('');

        if (!/^\d{6}$/.test(data.pin)) {
            setStepError('PIN harus terdiri dari tepat 6 angka.');
            return;
        }

        if (data.pin !== data.pin_confirmation) {
            setStepError('Konfirmasi PIN 6 digit belum cocok.');
            return;
        }

        post('/daftar', {
            onError: (backendErrors) => {
                if (
                    backendErrors.owner_name ||
                    backendErrors.email ||
                    backendErrors.outlet_name ||
                    backendErrors.outlet_address ||
                    backendErrors.license_type ||
                    backendErrors.device_id
                ) {
                    setStep(1);
                } else if (backendErrors.password) {
                    setStep(2);
                } else {
                    setStep(3);
                }
            },
        });
    };

    const handlePinChange = (field, rawValue) => {
        const digitsOnly = rawValue.replace(/\D/g, '').slice(0, 6);
        setData(field, digitsOnly);
    };

    return (
        <AuthSplitLayout>
            <Head title="Daftar Akun Outlet" />

            <div className="mb-3 flex items-center justify-between gap-2">
                <Link
                    href="/"
                    title="Kembali ke Beranda KasirKopi"
                    className="inline-flex items-center rounded-full border border-[#EADBC9] bg-[#FAF3EB] px-3 py-1 transition hover:border-[#D4BA9B]"
                >
                    <BrandLogo size={18} textClassName="text-[12.5px]" />
                </Link>
                <span className="text-[12.5px] font-medium text-[#7C6350]">
                    Sudah punya akun?{' '}
                    <Link href="/masuk" className="font-extrabold text-[#8B5A2B] underline">
                        Masuk
                    </Link>
                </span>
            </div>

            <h1 className="text-[24px] leading-tight font-extrabold text-[#26170F]">Daftar Akun Outlet</h1>
            <p className="mt-1 mb-4 text-[13px] text-[#7C6350]">
                Lengkapi 3 langkah singkat lalu aktivasi lisensi menggunakan ID Perangkat Anda.
            </p>

            {/* Indikator 3 Langkah */}
            <div className="mb-5 grid grid-cols-3 gap-2">
                {STEPS.map((item) => {
                    const isCurrent = step === item.number;
                    const isDone = step > item.number;
                    return (
                        <div
                            key={item.number}
                            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11.5px] font-bold transition ${
                                isCurrent
                                    ? 'bg-[#8B5A2B] text-white shadow-sm'
                                    : isDone
                                      ? 'border border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]'
                                      : 'border border-[#E6D8C8] bg-[#FAF6F1] text-[#8A725E]'
                            }`}
                        >
                            {isDone ? (
                                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            ) : (
                                <span>{item.number}.</span>
                            )}
                            <span className="truncate">{item.label}</span>
                        </div>
                    );
                })}
            </div>

            {stepError && (
                <div className="mb-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[12.5px] font-semibold text-[#B91C1C]">
                    {stepError}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
                {step === 1 && (
                    <>
                        {/* Pilihan Lisensi Outlet */}
                        <div>
                            <label className="mb-1.5 block text-[12.5px] font-bold text-[#3B2417]">
                                Pilih Jenis Lisensi Outlet
                            </label>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {licenses.map((lic) => {
                                    const active = data.license_type === lic.key;
                                    return (
                                        <button
                                            key={lic.key}
                                            type="button"
                                            onClick={() => setData('license_type', lic.key)}
                                            className={`rounded-xl border p-3 text-left transition ${
                                                active
                                                    ? 'border-[#8B5A2B] bg-[#FAF1E6] ring-2 ring-[#8B5A2B]/15'
                                                    : 'border-[#D9C8B6] bg-white hover:border-[#B5926E]'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-1">
                                                <span className="text-[12px] font-extrabold text-[#26170F]">
                                                    {lic.short_label}
                                                </span>
                                                <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-extrabold text-[#15803D]">
                                                    Diskon {lic.discount_percent}%
                                                </span>
                                            </div>
                                            <div className="mt-1 text-[11px] font-semibold text-[#7C6350]">
                                                {lic.max_cashiers > 0
                                                    ? `1 Pemilik + ${lic.max_cashiers} Kasir`
                                                    : 'Khusus 1 Pemilik'}
                                            </div>
                                            <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                                                <span className="text-[11px] text-[#9A8472] line-through">
                                                    {formatRupiah(lic.normal_price)}
                                                </span>
                                                <span className="text-[14px] font-extrabold text-[#8B5A2B]">
                                                    {formatRupiah(lic.promo_price)}
                                                </span>
                                            </div>
                                            <div className="text-[10.5px] font-semibold text-[#7C6350]">
                                                {lic.period_label}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                            {errors.license_type && (
                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.license_type}</p>
                            )}
                        </div>

                        {/* ID Perangkat Otomatis */}
                        <div className="rounded-xl border border-[#E5D6C5] bg-[#FCF7EF] px-3.5 py-2.5">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <Smartphone className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                    <div>
                                        <div className="text-[10.5px] font-extrabold tracking-wider text-[#7C6350] uppercase">
                                            ID Perangkat Anda
                                        </div>
                                        <div className="font-mono text-[13px] font-extrabold text-[#26170F] tabular-nums">
                                            {data.device_id || 'Memuat...'}
                                        </div>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleCopyDeviceId}
                                    className="compact-control inline-flex h-[32px] items-center gap-1 rounded-lg border border-[#D9C8B6] bg-white px-2.5 text-[11.5px] font-bold text-[#4A3222] hover:border-[#8B5A2B]"
                                >
                                    <Copy className="h-3 w-3" aria-hidden="true" />
                                    <span>Salin</span>
                                </button>
                            </div>
                        </div>

                        <div>
                            <label htmlFor="owner_name" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                Nama Pemilik (Owner)
                            </label>
                            <input
                                id="owner_name"
                                type="text"
                                value={data.owner_name}
                                onChange={(e) => setData('owner_name', e.target.value)}
                                placeholder="Contoh: Andi Pratama"
                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3.5 text-[14px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                            />
                            {errors.owner_name && (
                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.owner_name}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="reg_email" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                Alamat Email
                            </label>
                            <input
                                id="reg_email"
                                type="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                placeholder="nama@gmail.com"
                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3.5 text-[14px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                            />
                            {errors.email && <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.email}</p>}
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label htmlFor="outlet_name" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                    Nama Outlet
                                </label>
                                <input
                                    id="outlet_name"
                                    type="text"
                                    value={data.outlet_name}
                                    onChange={(e) => setData('outlet_name', e.target.value)}
                                    placeholder="Contoh: Outlet Putak"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3.5 text-[14px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                                />
                                {errors.outlet_name && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.outlet_name}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="timezone" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                    Zona Waktu Outlet
                                </label>
                                <select
                                    id="timezone"
                                    value={data.timezone}
                                    onChange={(e) => setData('timezone', e.target.value)}
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3 text-[13.5px] font-medium text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                                >
                                    {Object.entries(timezones || {}).map(([tzKey, tzMeta]) => (
                                        <option key={tzKey} value={tzKey}>
                                            {tzMeta.short} ({tzKey.replace('Asia/', '')})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label htmlFor="outlet_address" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                Alamat Outlet
                            </label>
                            <textarea
                                id="outlet_address"
                                rows={2}
                                value={data.outlet_address}
                                onChange={(e) => setData('outlet_address', e.target.value)}
                                placeholder="Jl. Raya Putak No. 18, Bengkalis"
                                className="w-full rounded-xl border border-[#D9C8B6] bg-white px-3.5 py-2.5 text-[14px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                            />
                            {errors.outlet_address && (
                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.outlet_address}</p>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={handleNextStep}
                            className="mt-2 flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14px] font-extrabold text-white shadow-sm transition hover:from-[#8B5A2B] hover:to-[#6F451E]"
                        >
                            <span>Lanjut ke Buat Password</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                    </>
                )}

                {step === 2 && (
                    <>
                        <div>
                            <label htmlFor="reg_password" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                Buat Password (Minimal 8 Karakter)
                            </label>
                            <div className="relative">
                                <input
                                    id="reg_password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="new-password"
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    placeholder="Minimal 8 karakter"
                                    className="h-[46px] w-full rounded-xl border border-[#D9C8B6] bg-white pr-12 pl-3.5 text-[14px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                                    className="compact-control absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#8C7360] hover:bg-[#FAF3EB]"
                                >
                                    {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                                </button>
                            </div>
                            {errors.password && <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.password}</p>}
                        </div>

                        <div>
                            <label htmlFor="reg_password_confirm" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                Konfirmasi Password
                            </label>
                            <input
                                id="reg_password_confirm"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="new-password"
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                placeholder="Ketik ulang password"
                                className="h-[46px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3.5 text-[14px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                            />
                        </div>

                        <div className="flex gap-2.5 pt-2">
                            <button
                                type="button"
                                onClick={() => setStep(1)}
                                className="flex h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[#DFCBB6] bg-[#F6EFE7] px-4 text-[13.5px] font-bold text-[#4A3222] hover:bg-[#EFE4D6]"
                            >
                                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                <span>Kembali</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleNextStep}
                                className="flex h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14px] font-extrabold text-white shadow-sm hover:from-[#8B5A2B] hover:to-[#6F451E]"
                            >
                                <span>Lanjut ke Buat PIN</span>
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>
                    </>
                )}

                {step === 3 && (
                    <>
                        <div className="flex items-start gap-2.5 rounded-xl border border-[#F3D19C] bg-[#FFF8EB] p-3.5 text-[12.5px] text-[#854D0E]">
                            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                            <p className="leading-relaxed">
                                <span className="font-extrabold">Pemberitahuan:</span> PIN 6 digit ini hanya digunakan saat
                                membuka aplikasi Android sebagai kunci cepat harian. Di versi web, Anda cukup masuk memakai
                                email dan password.
                            </p>
                        </div>

                        <div>
                            <label htmlFor="pin" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                PIN 6 Digit (Hanya Angka)
                            </label>
                            <input
                                id="pin"
                                type="password"
                                inputMode="numeric"
                                maxLength={6}
                                value={data.pin}
                                onChange={(e) => handlePinChange('pin', e.target.value)}
                                placeholder="Masukkan 6 angka PIN"
                                className="h-[48px] w-full rounded-xl border border-[#D9C8B6] bg-white px-4 text-center text-[20px] font-extrabold tracking-[0.5em] tabular-nums text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                            />
                            {errors.pin && <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.pin}</p>}
                        </div>

                        <div>
                            <label htmlFor="pin_confirmation" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                Konfirmasi PIN 6 Digit
                            </label>
                            <input
                                id="pin_confirmation"
                                type="password"
                                inputMode="numeric"
                                maxLength={6}
                                value={data.pin_confirmation}
                                onChange={(e) => handlePinChange('pin_confirmation', e.target.value)}
                                placeholder="Ketik ulang 6 angka PIN"
                                className="h-[48px] w-full rounded-xl border border-[#D9C8B6] bg-white px-4 text-center text-[20px] font-extrabold tracking-[0.5em] tabular-nums text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                            />
                        </div>

                        <div className="flex gap-2.5 pt-2">
                            <button
                                type="button"
                                onClick={() => setStep(2)}
                                className="flex h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[#DFCBB6] bg-[#F6EFE7] px-4 text-[13.5px] font-bold text-[#4A3222] hover:bg-[#EFE4D6]"
                            >
                                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                <span>Kembali</span>
                            </button>
                            <button
                                type="submit"
                                disabled={processing}
                                className="flex h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14px] font-extrabold text-white shadow-sm hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-60"
                            >
                                <Check className="h-4 w-4" aria-hidden="true" />
                                <span>{processing ? 'Mendaftarkan...' : 'Selesai & Buat Akun'}</span>
                            </button>
                        </div>
                    </>
                )}
            </form>
        </AuthSplitLayout>
    );
}
