import { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Eye, EyeOff, KeyRound } from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import AuthSplitLayout from '../../Layouts/AuthSplitLayout';

export default function ResetPassword({ email = '' }) {
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        email,
        otp: '',
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/reset-password');
    };

    const handleResend = () => {
        if (!data.email.trim()) {
            return;
        }
        router.post('/lupa-password', { email: data.email });
    };

    return (
        <AuthSplitLayout>
            <Head title="Atur Ulang Password" />

            <div className="mb-4 inline-flex items-center rounded-full border border-[#EADBC9] bg-[#FAF3EB] px-3 py-1.5">
                <BrandLogo size={20} textClassName="text-[13px]" />
            </div>

            <h1 className="text-[24px] leading-tight font-extrabold text-[#26170F]">Verifikasi Kode OTP</h1>
            <p className="mt-1.5 mb-5 text-[13px] leading-relaxed text-[#7C6350]">
                Masukkan 6 digit kode OTP yang dikirim ke email Anda lalu buat password baru.
            </p>

            <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                    <label htmlFor="reset_email" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                        Alamat Email
                    </label>
                    <input
                        id="reset_email"
                        type="email"
                        required
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FAF6F1] px-3.5 text-[14px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:bg-white"
                    />
                    {errors.email && <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.email}</p>}
                </div>

                <div>
                    <label htmlFor="otp" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                        Kode OTP (6 Angka)
                    </label>
                    <input
                        id="otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={data.otp}
                        onChange={(e) => setData('otp', e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        className="h-[48px] w-full rounded-xl border border-[#D9C8B6] bg-white px-4 text-center text-[20px] font-extrabold tracking-[0.45em] tabular-nums text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                    />
                    {errors.otp && <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.otp}</p>}
                </div>

                <div>
                    <label htmlFor="new_password" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                        Password Baru (Minimal 8 Karakter)
                    </label>
                    <div className="relative">
                        <input
                            id="new_password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            required
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            placeholder="Masukkan password baru"
                            className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-white pr-12 pl-3.5 text-[14px] text-[#26170F] outline-none focus:border-[#8B5A2B]"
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
                    <label htmlFor="new_password_confirm" className="mb-1 block text-[12.5px] font-bold text-[#3B2417]">
                        Konfirmasi Password Baru
                    </label>
                    <input
                        id="new_password_confirm"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={data.password_confirmation}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        placeholder="Ketik ulang password baru"
                        className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3.5 text-[14px] text-[#26170F] outline-none focus:border-[#8B5A2B]"
                    />
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="mt-2 flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14px] font-extrabold text-white shadow-sm hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-60"
                >
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    <span>{processing ? 'Menyimpan...' : 'Simpan Password Baru'}</span>
                </button>
            </form>

            <div className="mt-5 flex items-center justify-between border-t border-[#EDE2D6] pt-4 text-[12.5px] font-bold">
                <Link href="/masuk" className="inline-flex items-center gap-1 text-[#7C6350] hover:text-[#26170F]">
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Masuk</span>
                </Link>
                <button
                    type="button"
                    onClick={handleResend}
                    className="compact-control text-[#8B5A2B] underline hover:text-[#6F451E]"
                >
                    Kirim Ulang Kode OTP
                </button>
            </div>
        </AuthSplitLayout>
    );
}
