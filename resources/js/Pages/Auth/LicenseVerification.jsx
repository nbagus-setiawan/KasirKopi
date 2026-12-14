import { useEffect } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    Clock,
    KeyRound,
    LogOut,
    ShieldCheck,
    Smartphone,
    Store,
} from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import { getOrCreateDeviceId } from '../../utils/deviceId';
import { kasirToast } from '../../utils/swal';

export default function LicenseVerification({ outletInfo, licenseInfo }) {
    const { flash } = usePage().props;

    const verifyForm = useForm({
        activation_code: '',
        device_id: outletInfo?.licensed_device_id || '',
    });

    useEffect(() => {
        const resolved = outletInfo?.licensed_device_id || getOrCreateDeviceId();
        verifyForm.setData('device_id', resolved);
    }, [outletInfo?.licensed_device_id]);

    useEffect(() => {
        if (flash?.success) {
            kasirToast.fire({ icon: 'success', iconColor: '#15803D', title: flash.success });
        } else if (flash?.error) {
            kasirToast.fire({ icon: 'error', iconColor: '#DC2626', title: flash.error });
        } else if (flash?.warning) {
            kasirToast.fire({ icon: 'warning', iconColor: '#D97706', title: flash.warning });
        }
    }, [flash]);

    const handleSubmitCode = (e) => {
        e.preventDefault();
        verifyForm.post('/aktivasi-lisensi/verifikasi-kode');
    };

    const handleLogout = () => {
        router.post('/keluar');
    };

    const hasRequested = Boolean(outletInfo?.activation_requested_at_label);

    return (
        <div className="relative flex min-h-dvh w-full items-center justify-center overflow-x-clip bg-gradient-to-br from-[#C89666] to-[#B07D4F] px-4 py-6 sm:px-6 lg:py-8">
            <div
                aria-hidden="true"
                className="pointer-events-none fixed -top-28 -right-24 hidden h-[125vh] w-[66vw] -rotate-12 rounded-l-[380px] bg-gradient-to-b from-[#EAD7C3] to-[#DFC3A5] md:block"
            />
            <Head title="Verifikasi Kode Lisensi" />

            <div className="relative z-10 mx-auto w-full max-w-[520px]">
                {/* Top Bar */}
                <div className="mb-5 flex items-center justify-between gap-3">
                    <div className="inline-flex items-center rounded-full border border-[#EADBC9] bg-white px-3.5 py-1.5 shadow-xs">
                        <BrandLogo size={20} textClassName="text-[13px]" />
                    </div>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="compact-control inline-flex h-[38px] items-center gap-1.5 rounded-xl border border-[#DFCBB6] bg-white px-3.5 text-[12.5px] font-bold text-[#5C3D24] shadow-xs transition hover:bg-[#FAF3EB]"
                    >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Keluar</span>
                    </button>
                </div>

                {/* Kartu Khusus Verifikasi Kode */}
                <div className="rounded-2xl border border-[#EADBC9] bg-white p-5 shadow-[0_14px_40px_rgba(92,58,28,0.09)] sm:p-7">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-3 py-1 text-[11px] font-extrabold text-[#15803D]">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Langkah 2 dari 2 · Verifikasi Kode</span>
                    </div>

                    <h1 className="mt-3 text-[23px] leading-tight font-extrabold text-[#26170F]">
                        Masukkan Kode Verifikasi
                    </h1>
                    <p className="mt-1 text-[13px] text-[#7C6350]">
                        Setelah bukti transfer selesai dicek secara manual, kode verifikasi dan tautan aktivasi akan dikirim ke email Anda.
                    </p>

                    {/* Ringkasan Singkat Outlet & Perangkat */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EFE5D8] bg-[#FCF9F5] px-3.5 py-2.5 text-[12.5px]">
                        <div className="flex items-center gap-1.5 font-extrabold text-[#26170F]">
                            <Store className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            <span>{outletInfo?.name}</span>
                            <span className="font-semibold text-[#7C6350]">· {licenseInfo?.short_label}</span>
                        </div>
                        <div className="flex items-center gap-1 font-mono text-[12px] font-bold text-[#4A3222] tabular-nums">
                            <Smartphone className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            <span>{outletInfo?.licensed_device_id}</span>
                        </div>
                    </div>

                    {/* Status Permintaan */}
                    <div
                        className={`mt-3 rounded-xl border p-3.5 ${
                            hasRequested ? 'border-[#BBF7D0] bg-[#ECFDF5]' : 'border-[#F3D19C] bg-[#FFF8EB]'
                        }`}
                    >
                        <div className="flex items-start gap-2.5">
                            {hasRequested ? (
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                            ) : (
                                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                            )}
                            <div className="text-[12.5px] leading-relaxed">
                                <div className={`font-extrabold ${hasRequested ? 'text-[#15803D]' : 'text-[#854D0E]'}`}>
                                    {hasRequested
                                        ? 'Bukti Pembayaran Diterima · Menunggu Pengecekan Manual'
                                        : 'Data & Bukti Pembayaran Belum Dikirim'}
                                </div>
                                {hasRequested ? (
                                    <div className="mt-1 space-y-1 text-[#166534]">
                                        <p>
                                            Dikirim pada <strong>{outletInfo.activation_requested_at_label}</strong>. Pengecekan bukti transfer dilakukan secara manual (estimasi <strong>15–60 menit</strong> pada jam 08.00–21.00 WIB, maksimal <strong>1×24 jam</strong>).
                                        </p>
                                        <p>
                                            Kode verifikasi dan tautan aktivasi akan dikirim ke email{' '}
                                            <strong className="underline">{outletInfo?.email}</strong>. Anda boleh menutup halaman ini dan masuk kembali setelah menerima email.
                                        </p>
                                    </div>
                                ) : (
                                    <p className="mt-0.5 text-[#92400E]">
                                        Silakan kembali ke halaman sebelumnya untuk memilih metode pembayaran dan mengunggah bukti transfer terlebih dahulu.
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Form Input Kode Verifikasi */}
                    <form onSubmit={handleSubmitCode} className="mt-4 space-y-3">
                        <div>
                            <label
                                htmlFor="activation_code"
                                className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-bold text-[#3B2417]"
                            >
                                <KeyRound className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                <span>Kode Verifikasi</span>
                            </label>
                            <input
                                id="activation_code"
                                type="text"
                                value={verifyForm.data.activation_code}
                                onChange={(e) => verifyForm.setData('activation_code', e.target.value.toUpperCase())}
                                placeholder="Contoh: ABCD1234"
                                className="h-[48px] w-full rounded-xl border border-[#D9C8B6] bg-white px-4 text-center font-mono text-[17px] font-extrabold tracking-[0.2em] text-[#26170F] uppercase outline-none placeholder:text-[13.5px] placeholder:font-medium placeholder:tracking-normal focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                            />
                            {verifyForm.errors.activation_code && (
                                <p className="mt-1.5 text-[12px] font-semibold text-[#DC2626]">
                                    {verifyForm.errors.activation_code}
                                </p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={verifyForm.processing}
                            className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#15803D] to-[#166534] text-[14px] font-extrabold text-white shadow-sm transition hover:from-[#166534] hover:to-[#14532D] disabled:opacity-60"
                        >
                            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                            <span>{verifyForm.processing ? 'Memverifikasi...' : 'Aktifkan Lisensi Sekarang'}</span>
                        </button>
                    </form>

                    <div className="mt-4 border-t border-[#F2E8DD] pt-3.5 text-center">
                        <Link
                            href="/aktivasi-lisensi"
                            className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#7C6350] hover:text-[#3B2417] hover:underline"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Kembali ke Data Outlet & Pembayaran</span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
