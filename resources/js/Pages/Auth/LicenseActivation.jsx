import { useEffect, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    Clock,
    Copy,
    CreditCard,
    KeyRound,
    LogOut,
    Send,
    ShieldCheck,
    Smartphone,
    Store,
    User,
} from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import { getOrCreateDeviceId } from '../../utils/deviceId';
import { formatRupiah } from '../../utils/format';
import { kasirToast } from '../../utils/swal';

export default function LicenseActivation({ outletInfo, licenseInfo, paymentChannels = [] }) {
    const { flash } = usePage().props;
    const [deviceId, setDeviceId] = useState(outletInfo?.licensed_device_id || '');

    const requestForm = useForm({
        note: outletInfo?.activation_request_note || '',
    });

    const verifyForm = useForm({
        activation_code: '',
        device_id: outletInfo?.licensed_device_id || '',
    });

    useEffect(() => {
        const resolved = outletInfo?.licensed_device_id || getOrCreateDeviceId();
        setDeviceId(resolved);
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

    const handleCopy = (text, label) => {
        if (navigator.clipboard && text) {
            navigator.clipboard.writeText(text);
            kasirToast.fire({
                icon: 'success',
                iconColor: '#15803D',
                title: `${label} berhasil disalin.`,
            });
        }
    };

    const handleSendRequest = (e) => {
        e.preventDefault();
        requestForm.post('/aktivasi-lisensi/kirim-permintaan', {
            preserveScroll: true,
        });
    };

    const handleSubmitCode = (e) => {
        e.preventDefault();
        verifyForm.post('/aktivasi-lisensi/verifikasi-kode');
    };

    const handleLogout = () => {
        router.post('/keluar');
    };

    const hasRequested = Boolean(outletInfo?.activation_requested_at_label);

    return (
        <div className="min-h-dvh w-full bg-gradient-to-br from-[#F7EFE6] via-[#FBF7F2] to-[#EFE1D1] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
            <Head title="Aktivasi Lisensi Outlet" />

            <div className="mx-auto max-w-[1060px]">
                {/* Top Bar */}
                <div className="mb-6 flex items-center justify-between gap-3">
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

                {/* Header Ringkas */}
                <div className="mb-6">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F3D19C] bg-[#FFF8EB] px-3 py-1 text-[11.5px] font-extrabold text-[#9A5B13]">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Menunggu Verifikasi Lisensi</span>
                    </div>
                    <h1 className="mt-2.5 text-[24px] leading-tight font-extrabold text-[#26170F] sm:text-[28px]">
                        Aktivasi Lisensi Outlet
                    </h1>
                    <p className="mt-1 text-[13.5px] text-[#7C6350]">
                        Kirimkan permintaan aktivasi beserta data perangkat Anda, lalu masukkan kode verifikasi untuk mulai menggunakan KasirKopi.
                    </p>
                </div>

                {/* Dua Kartu Terpisah & Proporsional */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {/* Kartu Kiri: Identitas, Pembayaran & Tombol Kirim */}
                    <section className="rounded-2xl border border-[#EADBC9] bg-white p-5 shadow-[0_12px_36px_rgba(92,58,28,0.08)] sm:p-6 lg:col-span-7">
                        <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#F2E8DD] pb-3">
                            <h2 className="text-[16px] font-extrabold text-[#26170F]">
                                1. Data Outlet & Pembayaran
                            </h2>
                            <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#15803D]">
                                Diskon {licenseInfo?.discount_percent ?? 50}%
                            </span>
                        </div>

                        {/* Ringkasan Identitas */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="rounded-xl border border-[#EFE5D8] bg-[#FCF9F5] p-3">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#7C6350]">
                                    <Store className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                    <span>Nama Outlet</span>
                                </div>
                                <div className="mt-1 text-[14px] font-extrabold text-[#26170F]">{outletInfo?.name}</div>
                            </div>

                            <div className="rounded-xl border border-[#EFE5D8] bg-[#FCF9F5] p-3">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#7C6350]">
                                    <User className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                    <span>Nama Pemilik</span>
                                </div>
                                <div className="mt-1 text-[14px] font-extrabold text-[#26170F]">{outletInfo?.owner_name}</div>
                            </div>
                        </div>

                        {/* ID Perangkat */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5D6C5] bg-[#FAF1E6] px-3.5 py-2.5">
                            <div className="flex min-w-0 items-center gap-2">
                                <Smartphone className="h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                                <div className="min-w-0">
                                    <div className="text-[10.5px] font-bold text-[#7C6350] uppercase">ID Perangkat</div>
                                    <div className="truncate font-mono text-[13.5px] font-extrabold text-[#26170F] tabular-nums">
                                        {deviceId}
                                    </div>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleCopy(deviceId, 'ID Perangkat')}
                                className="compact-control inline-flex h-[32px] items-center gap-1 rounded-lg border border-[#D9C8B6] bg-white px-2.5 text-[11.5px] font-bold text-[#4A3222] hover:border-[#8B5A2B]"
                            >
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Salin</span>
                            </button>
                        </div>

                        {/* Jenis Lisensi */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EFE5D8] bg-[#FCF9F5] px-3.5 py-3">
                            <div>
                                <div className="text-[11px] font-bold text-[#7C6350]">Lisensi Dipilih</div>
                                <div className="text-[14px] font-extrabold text-[#26170F]">{licenseInfo?.name}</div>
                                <div className="text-[11.5px] text-[#7C6350]">{licenseInfo?.period_label}</div>
                            </div>
                            <div className="text-right tabular-nums">
                                <div className="text-[11.5px] text-[#9A8472] line-through">
                                    {formatRupiah(licenseInfo?.normal_price)}
                                </div>
                                <div className="text-[18px] font-extrabold text-[#8B5A2B]">
                                    {formatRupiah(licenseInfo?.promo_price)}
                                </div>
                            </div>
                        </div>

                        {/* Rekening Pembayaran Resmi */}
                        <div className="mt-4 rounded-xl border border-[#EADBC9] bg-[#FFFDF9] p-3.5">
                            <div className="mb-2 flex items-center gap-1.5 text-[12px] font-extrabold text-[#3B2417]">
                                <CreditCard className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                <span>Rekening Pembayaran Resmi</span>
                            </div>
                            <div className="space-y-1.5">
                                {paymentChannels.map((ch) => (
                                    <div
                                        key={ch.key}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F2E8DD] bg-white px-3 py-2 text-[12px]"
                                    >
                                        <div>
                                            <span className="font-extrabold text-[#26170F]">{ch.label}</span>
                                            <span className="ml-2 text-[#7C6350]">{ch.account_name}</span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleCopy(ch.account_number, `Nomor ${ch.label}`)}
                                            className="compact-control inline-flex items-center gap-1.5 font-mono font-bold text-[#8B5A2B] tabular-nums hover:underline"
                                        >
                                            <span>{ch.account_number}</span>
                                            <Copy className="h-3 w-3" aria-hidden="true" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Form Kirim Permintaan */}
                        <form onSubmit={handleSendRequest} className="mt-4 space-y-2.5">
                            <div>
                                <label htmlFor="request_note" className="mb-1 block text-[12px] font-bold text-[#3B2417]">
                                    Catatan Pembayaran (Opsional)
                                </label>
                                <input
                                    id="request_note"
                                    type="text"
                                    value={requestForm.data.note}
                                    onChange={(e) => requestForm.setData('note', e.target.value)}
                                    placeholder="Contoh: Sudah transfer via SeaBank a.n. Andi"
                                    className="h-[42px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3 text-[13px] text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={requestForm.processing}
                                className="flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14px] font-extrabold text-white shadow-sm transition hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-60"
                            >
                                <Send className="h-4 w-4" aria-hidden="true" />
                                <span>{requestForm.processing ? 'Mengirim...' : 'Kirim'}</span>
                            </button>
                        </form>
                    </section>

                    {/* Kartu Kanan: Status Permintaan & Input Kode Verifikasi */}
                    <section className="flex flex-col justify-between rounded-2xl border border-[#EADBC9] bg-white p-5 shadow-[0_12px_36px_rgba(92,58,28,0.08)] sm:p-6 lg:col-span-5">
                        <div>
                            <div className="mb-4 border-b border-[#F2E8DD] pb-3">
                                <h2 className="text-[16px] font-extrabold text-[#26170F]">
                                    2. Verifikasi & Aktivasi
                                </h2>
                            </div>

                            {/* Status Permintaan */}
                            <div
                                className={`mb-4 rounded-xl border p-3.5 ${
                                    hasRequested
                                        ? 'border-[#BBF7D0] bg-[#ECFDF5]'
                                        : 'border-[#F3D19C] bg-[#FFF8EB]'
                                }`}
                            >
                                <div className="flex items-start gap-2.5">
                                    {hasRequested ? (
                                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                                    ) : (
                                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                                    )}
                                    <div className="text-[12.5px]">
                                        <div className={`font-extrabold ${hasRequested ? 'text-[#15803D]' : 'text-[#854D0E]'}`}>
                                            {hasRequested ? 'Permintaan Aktivasi Terkirim' : 'Permintaan Belum Dikirim'}
                                        </div>
                                        <p className={`mt-0.5 ${hasRequested ? 'text-[#166534]' : 'text-[#92400E]'}`}>
                                            {hasRequested
                                                ? `Dikirim pada ${outletInfo.activation_requested_at_label}. Masukkan kode verifikasi setelah Anda menerimanya.`
                                                : 'Tekan tombol Kirim pada panel di sebelah agar permintaan aktivasi Anda segera diproses.'}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Form Input Kode Verifikasi */}
                            <form onSubmit={handleSubmitCode} className="space-y-3">
                                <div>
                                    <label
                                        htmlFor="activation_code"
                                        className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-bold text-[#3B2417]"
                                    >
                                        <KeyRound className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                        <span>Masukkan Kode Verifikasi</span>
                                    </label>
                                    <input
                                        id="activation_code"
                                        type="text"
                                        value={verifyForm.data.activation_code}
                                        onChange={(e) =>
                                            verifyForm.setData('activation_code', e.target.value.toUpperCase())
                                        }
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
                                    <span>
                                        {verifyForm.processing ? 'Memverifikasi...' : 'Aktifkan Lisensi Sekarang'}
                                    </span>
                                </button>
                            </form>
                        </div>

                        <div className="mt-5 rounded-xl border border-[#F2E8DD] bg-[#FCF9F5] p-3.5 text-[12px] leading-relaxed text-[#7C6350]">
                            <span className="font-bold text-[#3B2417]">Info:</span> Selain menggunakan kode verifikasi, aktivasi juga dapat dilakukan langsung melalui tautan verifikasi yang Anda terima.
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}
