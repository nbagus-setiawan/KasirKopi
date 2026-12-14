import { useEffect, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Clock, Eye, EyeOff, MonitorSmartphone, Store } from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import AuthSplitLayout from '../../Layouts/AuthSplitLayout';
import { getOrCreateDeviceId } from '../../utils/deviceId';
import { formatCountdown } from '../../utils/format';
import { showWrongPasswordAlert } from '../../utils/swal';

export default function Login() {
    const { flash } = usePage().props;
    const [showPassword, setShowPassword] = useState(false);
    const [lockSeconds, setLockSeconds] = useState(0);

    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
        device_id: '',
    });

    useEffect(() => {
        setData('device_id', getOrCreateDeviceId());
    }, []);

    useEffect(() => {
        const alertData = flash?.auth_alert;
        if (!alertData) {
            return;
        }

        if (alertData.locked_seconds > 0) {
            setLockSeconds(alertData.locked_seconds);
        }

        const targetEmail = alertData.email || data.email;
        showWrongPasswordAlert({
            attempts: alertData.attempts,
            remainingAttempts: alertData.remaining_attempts,
            onResetPassword: () => {
                router.visit(`/lupa-password?email=${encodeURIComponent(targetEmail)}`);
            },
        });
    }, [flash?.auth_alert]);

    useEffect(() => {
        if (lockSeconds <= 0) {
            return undefined;
        }

        const interval = setInterval(() => {
            setLockSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
        }, 1000);

        return () => clearInterval(interval);
    }, [lockSeconds]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (lockSeconds > 0) {
            return;
        }

        post('/masuk', {
            preserveScroll: true,
            onFinish: () => setData('password', ''),
        });
    };

    const isLocked = lockSeconds > 0;

    return (
        <AuthSplitLayout>
            <Head title="Masuk" />

            <Link
                href="/"
                title="Kembali ke Beranda KasirKopi"
                className="mb-4 inline-flex items-center rounded-full border border-[#EADBC9] bg-[#FAF3EB] px-3 py-1.5 transition hover:border-[#D4BA9B]"
            >
                <BrandLogo size={20} textClassName="text-[13px]" />
            </Link>

            <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-[#26170F]">Masuk</h1>
            <p className="mt-1.5 mb-6 text-[13.5px] font-medium text-[#8C7360]">
                Belum punya akun outlet?{' '}
                <Link
                    href="/daftar"
                    className="font-extrabold text-[#8B5A2B] underline underline-offset-4 hover:text-[#6F451E]"
                >
                    Daftar Sekarang
                </Link>
            </p>

            {isLocked && (
                <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-3.5 text-[13px] text-[#9A3412]">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#C2410C]" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                        <div className="font-bold">Akses masuk terkunci sementara</div>
                        <div className="mt-0.5 text-[12.5px]">
                            Tunggu{' '}
                            <span className="font-extrabold tabular-nums text-[#C2410C]">
                                {formatCountdown(lockSeconds)}
                            </span>{' '}
                            atau{' '}
                            <Link
                                href={`/lupa-password?email=${encodeURIComponent(data.email)}`}
                                className="font-bold text-[#8B5A2B] underline"
                            >
                                atur ulang password
                            </Link>
                            .
                        </div>
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label htmlFor="email" className="mb-1.5 block text-[13px] font-bold text-[#3B2417]">
                        Alamat Email
                    </label>
                    <input
                        id="email"
                        type="email"
                        autoComplete="username"
                        required
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="nama@gmail.com"
                        className="h-[46px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3.5 text-[14px] text-[#26170F] placeholder-[#A6907E] transition outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                    />
                    {errors.email && <p className="mt-1.5 text-[12.5px] font-semibold text-[#DC2626]">{errors.email}</p>}
                </div>

                <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label htmlFor="password" className="text-[13px] font-bold text-[#3B2417]">
                            Password
                        </label>
                        <Link
                            href={`/lupa-password${data.email ? `?email=${encodeURIComponent(data.email)}` : ''}`}
                            className="text-[12.5px] font-bold text-[#8B5A2B] underline underline-offset-2 hover:text-[#6F451E]"
                        >
                            Lupa Password?
                        </Link>
                    </div>
                    <div className="relative">
                        <input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            required
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            placeholder="Masukkan password akun Anda"
                            className="h-[46px] w-full rounded-xl border border-[#D9C8B6] bg-white pr-12 pl-3.5 text-[14px] text-[#26170F] placeholder-[#A6907E] transition outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                            className="compact-control absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#8C7360] hover:bg-[#FAF3EB] hover:text-[#5C4332]"
                        >
                            {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                        </button>
                    </div>
                    {errors.password && (
                        <p className="mt-1.5 text-[12.5px] font-semibold text-[#DC2626]">{errors.password}</p>
                    )}
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-[#7C6350] select-none">
                    <input
                        type="checkbox"
                        checked={data.remember}
                        onChange={(e) => setData('remember', e.target.checked)}
                        className="h-4 w-4 rounded border-[#C7B29E] accent-[#8B5A2B]"
                    />
                    <span>Ingat saya di perangkat ini</span>
                </label>

                <button
                    type="submit"
                    disabled={processing || isLocked}
                    className="flex h-[48px] w-full items-center justify-center rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14px] font-extrabold tracking-wide text-white shadow-[0_8px_20px_rgba(139,90,43,0.25)] transition hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {processing ? 'Memproses...' : isLocked ? `Terkunci (${formatCountdown(lockSeconds)})` : 'MASUK'}
                </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[12px] font-semibold text-[#A6907E]">
                <span className="h-px flex-1 bg-[#EDE2D6]" />
                <span>akses satu pintu untuk</span>
                <span className="h-px flex-1 bg-[#EDE2D6]" />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
                <div className="flex h-[40px] items-center justify-center gap-2 rounded-xl border border-[#E6D8C8] bg-[#FCF9F5] text-[12.5px] font-bold text-[#5C4332]">
                    <Store className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                    <span>Owner Kafe</span>
                </div>
                <div className="flex h-[40px] items-center justify-center gap-2 rounded-xl border border-[#E6D8C8] bg-[#FCF9F5] text-[12.5px] font-bold text-[#5C4332]">
                    <MonitorSmartphone className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                    <span>Kasir Outlet</span>
                </div>
            </div>
        </AuthSplitLayout>
    );
}
