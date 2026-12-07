import { useEffect } from 'react';
import { usePage } from '@inertiajs/react';
import AuthIllustration from '../Components/AuthIllustration';
import { kasirToast } from '../utils/swal';

export default function AuthSplitLayout({ children }) {
    const { flash } = usePage().props;

    useEffect(() => {
        if (flash?.success) {
            kasirToast.fire({ icon: 'success', iconColor: '#15803D', title: flash.success });
        } else if (flash?.error) {
            kasirToast.fire({ icon: 'error', iconColor: '#DC2626', title: flash.error });
        }
    }, [flash]);

    return (
        <div className="relative flex min-h-dvh w-full items-center justify-center overflow-x-clip bg-gradient-to-br from-[#C89666] to-[#B07D4F] p-3 sm:p-6 lg:p-10">
            {/* Bentuk kurva dua warna coklat kopi terang sesuai desain referensi */}
            <div
                aria-hidden="true"
                className="pointer-events-none fixed -top-28 -right-24 hidden h-[125vh] w-[66vw] -rotate-12 rounded-l-[380px] bg-gradient-to-b from-[#EAD7C3] to-[#DFC3A5] md:block"
            />

            {/* Papan Putih Utama */}
            <div className="relative z-10 flex w-full max-w-[1160px] flex-col items-center justify-between gap-8 rounded-2xl bg-white p-5 shadow-[0_24px_64px_rgba(61,35,14,0.22)] sm:p-8 lg:flex-row lg:gap-10 lg:px-14 lg:py-11">
                {/* Kartu Form Mengambang di Sisi Kiri */}
                <div className="w-full max-w-[460px] shrink-0 rounded-2xl border border-[#F2E8DD] bg-white p-5 shadow-[0_12px_40px_rgba(92,58,28,0.1)] sm:p-8">
                    {children}
                </div>

                {/* Ilustrasi Vektor Kasir Kafe di Sisi Kanan (tampil rapi di layar lebar) */}
                <div className="hidden flex-1 items-center justify-center lg:flex">
                    <AuthIllustration className="h-auto w-full max-w-[540px]" />
                </div>
            </div>
        </div>
    );
}
