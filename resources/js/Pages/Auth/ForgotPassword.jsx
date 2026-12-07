import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Mail } from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import AuthSplitLayout from '../../Layouts/AuthSplitLayout';

export default function ForgotPassword({ prefilledEmail = '' }) {
    const { data, setData, post, processing, errors } = useForm({
        email: prefilledEmail,
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/lupa-password');
    };

    return (
        <AuthSplitLayout>
            <Head title="Lupa Password" />

            <div className="mb-4 inline-flex items-center rounded-full border border-[#EADBC9] bg-[#FAF3EB] px-3 py-1.5">
                <BrandLogo size={20} textClassName="text-[13px]" />
            </div>

            <h1 className="text-[25px] leading-tight font-extrabold text-[#26170F]">Lupa Password</h1>
            <p className="mt-1.5 mb-6 text-[13.5px] leading-relaxed text-[#7C6350]">
                Masukkan alamat email akun Owner atau Kasir Anda. Kami akan mengirimkan kode OTP 6 digit untuk mengatur ulang
                password.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label htmlFor="forgot_email" className="mb-1.5 block text-[13px] font-bold text-[#3B2417]">
                        Alamat Email Akun
                    </label>
                    <input
                        id="forgot_email"
                        type="email"
                        required
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="nama@gmail.com"
                        className="h-[46px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3.5 text-[14px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                    />
                    {errors.email && <p className="mt-1.5 text-[12.5px] font-semibold text-[#DC2626]">{errors.email}</p>}
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14px] font-extrabold text-white shadow-sm hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-60"
                >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    <span>{processing ? 'Mengirim Kode...' : 'Kirim Kode OTP ke Email'}</span>
                </button>
            </form>

            <div className="mt-6 border-t border-[#EDE2D6] pt-4">
                <Link
                    href="/masuk"
                    className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#7C6350] hover:text-[#26170F]"
                >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Kembali ke Halaman Masuk</span>
                </Link>
            </div>
        </AuthSplitLayout>
    );
}
