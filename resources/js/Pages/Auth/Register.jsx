import { useEffect, useRef, useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Check,
    CheckCircle2,
    Circle,
    Copy,
    Eye,
    EyeOff,
    Info,
    Shield,
    ShieldAlert,
    ShieldCheck,
    Smartphone,
} from 'lucide-react';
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

function evaluatePasswordStrength(password) {
    const checks = {
        minLength: password.length >= 8,
        mixedCase: /[a-z]/.test(password) && /[A-Z]/.test(password),
        hasNumber: /[0-9]/.test(password),
        hasSymbol: /[^A-Za-z0-9]/.test(password),
    };

    const passedCount = Object.values(checks).filter(Boolean).length;

    if (!password) {
        return { level: 0, label: 'Belum diisi', color: '#8A725E', barBg: 'bg-[#E6D8C8]', badgeBg: 'bg-[#FAF6F1] text-[#8A725E]', checks };
    }

    if (!checks.minLength || passedCount <= 1) {
        return { level: 1, label: 'Rentan', color: '#DC2626', barBg: 'bg-[#DC2626]', badgeBg: 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]', checks };
    }

    if (passedCount === 4 || (password.length >= 12 && passedCount >= 3)) {
        return { level: 3, label: 'Aman', color: '#15803D', barBg: 'bg-[#15803D]', badgeBg: 'bg-[#ECFDF5] text-[#15803D] border border-[#BBF7D0]', checks };
    }

    return { level: 2, label: 'Sedang', color: '#D97706', barBg: 'bg-[#F59E0B]', badgeBg: 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]', checks };
}

function PinOtpInput({ idPrefix, value, onChange, show, statusState = 'default' }) {
    const inputsRef = useRef([]);
    const digits = Array.from({ length: 6 }, (_, idx) => value[idx] || '');

    const borderClass =
        statusState === 'valid'
            ? 'border-[#15803D] focus:border-[#15803D] focus:ring-[#15803D]/15'
            : statusState === 'invalid'
              ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15'
              : 'border-[#D9C8B6] focus:border-[#8B5A2B] focus:ring-[#8B5A2B]/15';

    const updateAt = (index, digitChar) => {
        const next = [...digits];
        next[index] = digitChar;
        onChange(next.join('').slice(0, 6));
    };

    const handleChange = (index, e) => {
        const cleaned = e.target.value.replace(/\D/g, '');
        if (!cleaned) {
            updateAt(index, '');
            return;
        }

        if (cleaned.length > 1) {
            const next = [...digits];
            for (let offset = 0; offset < cleaned.length && index + offset < 6; offset += 1) {
                next[index + offset] = cleaned[offset];
            }
            onChange(next.join('').slice(0, 6));
            const nextFocus = Math.min(5, index + cleaned.length);
            inputsRef.current[nextFocus]?.focus();
            return;
        }

        updateAt(index, cleaned);
        if (index < 5) {
            inputsRef.current[index + 1]?.focus();
        }
    };

    const handleKeyDown = (index, e) => {
        if (e.key === 'Backspace') {
            if (digits[index]) {
                updateAt(index, '');
            } else if (index > 0) {
                updateAt(index - 1, '');
                inputsRef.current[index - 1]?.focus();
            }
            e.preventDefault();
        } else if (e.key === 'ArrowLeft' && index > 0) {
            inputsRef.current[index - 1]?.focus();
        } else if (e.key === 'ArrowRight' && index < 5) {
            inputsRef.current[index + 1]?.focus();
        }
    };

    const handlePaste = (e) => {
        e.preventDefault();
        const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
        if (!pasted) {
            return;
        }
        onChange(pasted);
        const targetIdx = Math.min(5, Math.max(0, pasted.length - 1));
        inputsRef.current[targetIdx]?.focus();
    };

    return (
        <div className="grid grid-cols-6 gap-2">
            {digits.map((digit, index) => (
                <input
                    key={`${idPrefix}-${index}`}
                    id={index === 0 ? idPrefix : `${idPrefix}_${index}`}
                    ref={(el) => {
                        inputsRef.current[index] = el;
                    }}
                    type={show ? 'text' : 'password'}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleChange(index, e)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    onPaste={handlePaste}
                    aria-label={`Digit ke-${index + 1}`}
                    className={`h-[46px] w-full rounded-xl border bg-white text-center text-[18px] font-extrabold tabular-nums text-[#26170F] outline-none transition focus:ring-2 ${borderClass}`}
                />
            ))}
        </div>
    );
}

export default function Register({ initialLicenseType = 'offline_lifetime', licenses = [] }) {
    const { timezones } = usePage().props;
    const [step, setStep] = useState(1);
    const [stepError, setStepError] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [showPin, setShowPin] = useState(false);
    const [showConfirmPin, setShowConfirmPin] = useState(false);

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

            <h1 className="text-[22px] leading-tight font-extrabold text-[#26170F]">Daftar Akun Outlet</h1>
            <p className="mt-0.5 mb-3 text-[12.5px] text-[#7C6350]">
                Lengkapi 3 langkah singkat untuk mengaktifkan lisensi outlet Anda.
            </p>

            {/* Indikator 3 Langkah */}
            <div className="mb-3.5 grid grid-cols-3 gap-1.5">
                {STEPS.map((item) => {
                    const isCurrent = step === item.number;
                    const isDone = step > item.number;
                    return (
                        <div
                            key={item.number}
                            className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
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
                <div className="mb-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px] font-semibold text-[#B91C1C]">
                    {stepError}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-2.5">
                {step === 1 && (
                    <>
                        {/* Pilihan Lisensi Outlet */}
                        <div>
                            <label className="mb-1 block text-[12px] font-bold text-[#3B2417]">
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
                                            className={`rounded-xl border p-2.5 text-left transition ${
                                                active
                                                    ? 'border-[#8B5A2B] bg-[#FAF1E6] ring-2 ring-[#8B5A2B]/15'
                                                    : 'border-[#D9C8B6] bg-white hover:border-[#B5926E]'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-1">
                                                <span className="text-[12px] font-extrabold text-[#26170F]">
                                                    {lic.short_label}
                                                </span>
                                                <span className="shrink-0 rounded-full bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-extrabold text-[#15803D]">
                                                    -{lic.discount_percent}%
                                                </span>
                                            </div>
                                            <div className="mt-0.5 text-[11px] font-semibold text-[#7C6350]">
                                                {lic.max_cashiers > 0
                                                    ? `1 Pemilik + ${lic.max_cashiers} Kasir`
                                                    : 'Khusus 1 Pemilik'}
                                            </div>
                                            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
                                                <span className="text-[15px] font-extrabold text-[#8B5A2B]">
                                                    {formatRupiah(lic.promo_price)}
                                                </span>
                                                <span className="text-[10.5px] text-[#9A8472] line-through">
                                                    {formatRupiah(lic.normal_price)}
                                                </span>
                                            </div>
                                            <div className="text-[10.5px] font-medium text-[#7C6350]">
                                                {lic.period_label}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                            {errors.license_type && (
                                <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">{errors.license_type}</p>
                            )}
                        </div>

                        {/* ID Perangkat Otomatis (1 Baris Ringkas) */}
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E5D6C5] bg-[#FCF7EF] px-3 py-2">
                            <div className="flex min-w-0 items-center gap-2">
                                <Smartphone className="h-3.5 w-3.5 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                                <span className="text-[11px] font-bold text-[#7C6350]">ID Perangkat:</span>
                                <span className="truncate font-mono text-[12px] font-extrabold text-[#26170F] tabular-nums">
                                    {data.device_id || 'Memuat...'}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={handleCopyDeviceId}
                                className="compact-control inline-flex h-[28px] shrink-0 items-center gap-1 rounded-lg border border-[#D9C8B6] bg-white px-2 text-[11px] font-bold text-[#4A3222] hover:border-[#8B5A2B]"
                            >
                                <Copy className="h-3 w-3" aria-hidden="true" />
                                <span>Salin</span>
                            </button>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div>
                                <label htmlFor="owner_name" className="mb-1 block text-[12px] font-bold text-[#3B2417]">
                                    Nama Pemilik
                                </label>
                                <input
                                    id="owner_name"
                                    type="text"
                                    value={data.owner_name}
                                    onChange={(e) => setData('owner_name', e.target.value)}
                                    placeholder="Andi Pratama"
                                    className="h-[42px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3 text-[13.5px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                                />
                                {errors.owner_name && (
                                    <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">{errors.owner_name}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="reg_email" className="mb-1 block text-[12px] font-bold text-[#3B2417]">
                                    Alamat Email
                                </label>
                                <input
                                    id="reg_email"
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    placeholder="nama@gmail.com"
                                    className="h-[42px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3 text-[13.5px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                                />
                                {errors.email && (
                                    <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">{errors.email}</p>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div>
                                <label htmlFor="outlet_name" className="mb-1 block text-[12px] font-bold text-[#3B2417]">
                                    Nama Outlet
                                </label>
                                <input
                                    id="outlet_name"
                                    type="text"
                                    value={data.outlet_name}
                                    onChange={(e) => setData('outlet_name', e.target.value)}
                                    placeholder="Outlet Putak"
                                    className="h-[42px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3 text-[13.5px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                                />
                                {errors.outlet_name && (
                                    <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">{errors.outlet_name}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="timezone" className="mb-1 block text-[12px] font-bold text-[#3B2417]">
                                    Zona Waktu
                                </label>
                                <select
                                    id="timezone"
                                    value={data.timezone}
                                    onChange={(e) => setData('timezone', e.target.value)}
                                    className="h-[42px] w-full rounded-xl border border-[#D9C8B6] bg-white px-2.5 text-[13px] font-medium text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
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
                            <label htmlFor="outlet_address" className="mb-1 block text-[12px] font-bold text-[#3B2417]">
                                Alamat Outlet
                            </label>
                            <input
                                id="outlet_address"
                                type="text"
                                value={data.outlet_address}
                                onChange={(e) => setData('outlet_address', e.target.value)}
                                placeholder="Jl. Raya Putak No. 18, Bengkalis"
                                className="h-[42px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3 text-[13.5px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                            />
                            {errors.outlet_address && (
                                <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">{errors.outlet_address}</p>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={handleNextStep}
                            className="mt-1 flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14px] font-extrabold text-white shadow-sm transition hover:from-[#8B5A2B] hover:to-[#6F451E]"
                        >
                            <span>Lanjut ke Buat Password</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                    </>
                )}

                {step === 2 && (() => {
                    const strength = evaluatePasswordStrength(data.password);
                    const hasConfirm = data.password_confirmation.length > 0;
                    const isMatched = hasConfirm && data.password === data.password_confirmation;
                    const criteriaItems = [
                        { key: 'minLength', label: 'Minimal 8 karakter', met: strength.checks.minLength },
                        { key: 'mixedCase', label: 'Huruf besar & kecil', met: strength.checks.mixedCase },
                        { key: 'hasNumber', label: 'Angka (0-9)', met: strength.checks.hasNumber },
                        { key: 'hasSymbol', label: 'Simbol (!@#$)', met: strength.checks.hasSymbol },
                    ];

                    return (
                        <>
                            <div>
                                <div className="mb-1 flex items-center justify-between gap-2">
                                    <label htmlFor="reg_password" className="text-[12.5px] font-bold text-[#3B2417]">
                                        Buat Password
                                    </label>
                                    {data.password.length > 0 && (
                                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${strength.badgeBg}`}>
                                            {strength.level === 1 && <ShieldAlert className="h-3 w-3" aria-hidden="true" />}
                                            {strength.level === 2 && <Shield className="h-3 w-3" aria-hidden="true" />}
                                            {strength.level === 3 && <ShieldCheck className="h-3 w-3" aria-hidden="true" />}
                                            <span>{strength.label}</span>
                                        </span>
                                    )}
                                </div>

                                <div className="relative">
                                    <input
                                        id="reg_password"
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="new-password"
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        placeholder="Minimal 8 karakter"
                                        className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-white pr-11 pl-3.5 text-[14px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                                        className="compact-control absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#8C7360] hover:bg-[#FAF3EB]"
                                    >
                                        {showPassword ? <EyeOff className="h-[17px] w-[17px]" /> : <Eye className="h-[17px] w-[17px]" />}
                                    </button>
                                </div>

                                {/* Bar Progres 3 Segmen */}
                                <div className="mt-2 grid grid-cols-3 gap-1.5" aria-hidden="true">
                                    {[1, 2, 3].map((segment) => (
                                        <div
                                            key={segment}
                                            className={`h-1.5 rounded-full transition-all duration-200 ${
                                                strength.level >= segment ? strength.barBg : 'bg-[#EDE3D8]'
                                            }`}
                                        />
                                    ))}
                                </div>

                                {/* Checklist Kriteria Karakter */}
                                <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-xl border border-[#EFE5D8] bg-[#FCF9F5] p-2.5">
                                    {criteriaItems.map((item) => (
                                        <div
                                            key={item.key}
                                            className={`flex items-center gap-1.5 text-[11.5px] font-semibold transition ${
                                                item.met ? 'text-[#15803D]' : 'text-[#8A725E]'
                                            }`}
                                        >
                                            {item.met ? (
                                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#15803D]" aria-hidden="true" />
                                            ) : (
                                                <Circle className="h-3.5 w-3.5 shrink-0 text-[#C8B8A6]" aria-hidden="true" />
                                            )}
                                            <span>{item.label}</span>
                                        </div>
                                    ))}
                                </div>

                                {errors.password && <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.password}</p>}
                            </div>

                            <div>
                                <label htmlFor="reg_password_confirm" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                                    Konfirmasi Password
                                </label>
                                <div className="relative">
                                    <input
                                        id="reg_password_confirm"
                                        type={showConfirmPassword ? 'text' : 'password'}
                                        autoComplete="new-password"
                                        value={data.password_confirmation}
                                        onChange={(e) => setData('password_confirmation', e.target.value)}
                                        placeholder="Ketik ulang password"
                                        className={`h-[44px] w-full rounded-xl border bg-white pr-11 pl-3.5 text-[14px] text-[#26170F] outline-none focus:ring-2 ${
                                            hasConfirm
                                                ? isMatched
                                                    ? 'border-[#15803D] focus:border-[#15803D] focus:ring-[#15803D]/15'
                                                    : 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15'
                                                : 'border-[#D9C8B6] focus:border-[#8B5A2B] focus:ring-[#8B5A2B]/15'
                                        }`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                                        aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'}
                                        className="compact-control absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#8C7360] hover:bg-[#FAF3EB]"
                                    >
                                        {showConfirmPassword ? <EyeOff className="h-[17px] w-[17px]" /> : <Eye className="h-[17px] w-[17px]" />}
                                    </button>
                                </div>
                                {hasConfirm && (
                                    <p className={`mt-1 flex items-center gap-1 text-[11.5px] font-bold ${isMatched ? 'text-[#15803D]' : 'text-[#DC2626]'}`}>
                                        {isMatched ? (
                                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                        ) : (
                                            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                        )}
                                        <span>{isMatched ? 'Password sudah cocok.' : 'Konfirmasi password belum sama.'}</span>
                                    </p>
                                )}
                            </div>

                            <div className="flex gap-2.5 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setStep(1)}
                                    className="flex h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#DFCBB6] bg-[#F6EFE7] px-4 text-[13.5px] font-bold text-[#4A3222] hover:bg-[#EFE4D6]"
                                >
                                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                    <span>Kembali</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleNextStep}
                                    className="flex h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14px] font-extrabold text-white shadow-sm hover:from-[#8B5A2B] hover:to-[#6F451E]"
                                >
                                    <span>Lanjut ke Buat PIN</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </button>
                            </div>
                        </>
                    );
                })()}

                {step === 3 && (() => {
                    const confirmStarted = data.pin_confirmation.length > 0;
                    const confirmComplete = data.pin_confirmation.length === 6;
                    const pinMatched = confirmComplete && data.pin === data.pin_confirmation;
                    const confirmState = confirmStarted
                        ? pinMatched
                            ? 'valid'
                            : confirmComplete
                              ? 'invalid'
                              : 'default'
                        : 'default';

                    return (
                        <>
                            <div className="flex items-start gap-2 rounded-xl border border-[#F3D19C] bg-[#FFF8EB] px-3 py-2.5 text-[12px] text-[#854D0E]">
                                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B45309]" aria-hidden="true" />
                                <p className="leading-snug">
                                    <span className="font-extrabold">Info PIN:</span> PIN 6 digit dipakai sebagai kunci cepat harian di aplikasi Android. Di web, Anda cukup masuk memakai email & password.
                                </p>
                            </div>

                            <div>
                                <div className="mb-1.5 flex items-center justify-between gap-2">
                                    <label htmlFor="pin" className="text-[12.5px] font-bold text-[#3B2417]">
                                        PIN 6 Digit <span className="font-semibold text-[#8A725E]">({data.pin.length}/6)</span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setShowPin((prev) => !prev)}
                                        className="compact-control inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11.5px] font-bold text-[#7C6350] hover:bg-[#FAF3EB] hover:text-[#3B2417]"
                                    >
                                        {showPin ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                                        <span>{showPin ? 'Sembunyikan' : 'Lihat'}</span>
                                    </button>
                                </div>
                                <PinOtpInput
                                    idPrefix="pin"
                                    value={data.pin}
                                    onChange={(val) => setData('pin', val)}
                                    show={showPin}
                                />
                                {errors.pin && <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.pin}</p>}
                            </div>

                            <div>
                                <div className="mb-1.5 flex items-center justify-between gap-2">
                                    <label htmlFor="pin_confirmation" className="text-[12.5px] font-bold text-[#3B2417]">
                                        Konfirmasi PIN 6 Digit
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPin((prev) => !prev)}
                                        className="compact-control inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11.5px] font-bold text-[#7C6350] hover:bg-[#FAF3EB] hover:text-[#3B2417]"
                                    >
                                        {showConfirmPin ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                                        <span>{showConfirmPin ? 'Sembunyikan' : 'Lihat'}</span>
                                    </button>
                                </div>
                                <PinOtpInput
                                    idPrefix="pin_confirmation"
                                    value={data.pin_confirmation}
                                    onChange={(val) => setData('pin_confirmation', val)}
                                    show={showConfirmPin}
                                    statusState={confirmState}
                                />
                                {confirmComplete && (
                                    <p className={`mt-1.5 flex items-center gap-1 text-[11.5px] font-bold ${pinMatched ? 'text-[#15803D]' : 'text-[#DC2626]'}`}>
                                        {pinMatched ? (
                                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                        ) : (
                                            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                        )}
                                        <span>{pinMatched ? 'PIN sudah cocok.' : 'Konfirmasi PIN belum sama.'}</span>
                                    </p>
                                )}
                            </div>

                            <div className="flex gap-2.5 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setStep(2)}
                                    className="flex h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#DFCBB6] bg-[#F6EFE7] px-4 text-[13.5px] font-bold text-[#4A3222] hover:bg-[#EFE4D6]"
                                >
                                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                    <span>Kembali</span>
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="flex h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14px] font-extrabold text-white shadow-sm hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-60"
                                >
                                    <Check className="h-4 w-4" aria-hidden="true" />
                                    <span>{processing ? 'Mendaftarkan...' : 'Selesai & Buat Akun'}</span>
                                </button>
                            </div>
                        </>
                    );
                })()}
            </form>
        </AuthSplitLayout>
    );
}
