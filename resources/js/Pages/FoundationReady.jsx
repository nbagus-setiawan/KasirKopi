import { Head } from '@inertiajs/react';
import { CheckCircle2, Coffee, ShieldCheck, Smartphone } from 'lucide-react';
import BrandLogo from '../Components/BrandLogo';

export default function FoundationReady({ outletCount, menuCount }) {
    return (
        <>
            <Head title="Siap Digunakan" />
            <div className="flex min-h-dvh items-center justify-center bg-[#F7F3EE] p-4 sm:p-6">
                <div className="w-full max-w-[540px] rounded-2xl border border-[#EAE0D5] bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-5">
                        <BrandLogo size={32} textClassName="text-[22px]" />
                    </div>
                    <h1 className="text-[22px] font-extrabold text-[#26170F]">Fondasi KasirKopi Siap</h1>
                    <p className="mt-2 text-[14px] text-[#6E5644]">
                        Struktur proyek, tata letak responsif, dan data awal kafe uji coba sudah terpasang dengan baik.
                    </p>

                    <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F1] p-4">
                            <div className="flex items-center gap-2 text-[12px] font-bold text-[#8B5A2B]">
                                <Coffee className="h-4 w-4" aria-hidden="true" />
                                Outlet Uji Coba
                            </div>
                            <div className="mt-1 text-[22px] font-extrabold tabular-nums text-[#26170F]">
                                {outletCount}
                            </div>
                        </div>
                        <div className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F1] p-4">
                            <div className="flex items-center gap-2 text-[12px] font-bold text-[#8B5A2B]">
                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                Menu Awal Aktif
                            </div>
                            <div className="mt-1 text-[22px] font-extrabold tabular-nums text-[#26170F]">
                                {menuCount}
                            </div>
                        </div>
                    </div>

                    <div className="mt-5 space-y-2 rounded-xl border border-[#EFE5DA] bg-[#FCF9F5] p-4 text-[13px] text-[#543D2C]">
                        <div className="flex items-center gap-2 font-semibold">
                            <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                            Tema coklat kopi terang, ikon vektor bersih, dan kontrol sentuh responsif aktif.
                        </div>
                        <div className="flex items-center gap-2 font-semibold">
                            <Smartphone className="h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                            Tahap berikutnya: Masuk, Daftar 3 Langkah, OTP Email, dan Kelola Akun Kasir.
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
