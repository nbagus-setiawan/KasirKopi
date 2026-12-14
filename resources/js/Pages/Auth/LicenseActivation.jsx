import { useEffect, useRef, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Clock,
    Copy,
    CreditCard,
    Image as ImageIcon,
    LogOut,
    Send,
    Smartphone,
    Store,
    UploadCloud,
    User,
    X,
    ZoomIn,
} from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import { getOrCreateDeviceId } from '../../utils/deviceId';
import { formatRupiah } from '../../utils/format';
import { kasirToast } from '../../utils/swal';

export default function LicenseActivation({ outletInfo, licenseInfo, paymentChannels = [] }) {
    const { flash } = usePage().props;
    const fileInputRef = useRef(null);
    const [deviceId, setDeviceId] = useState(outletInfo?.licensed_device_id || '');
    const [localPreviewUrl, setLocalPreviewUrl] = useState(outletInfo?.activation_proof_url || '');
    const [localFileName, setLocalFileName] = useState('');
    const [zoomOpen, setZoomOpen] = useState(false);

    const defaultChannel =
        outletInfo?.activation_payment_channel || (paymentChannels[0]?.key ?? 'dana');

    const requestForm = useForm({
        payment_channel: defaultChannel,
        proof_image: null,
        note: outletInfo?.activation_request_note || '',
    });

    const selectedChannel =
        paymentChannels.find((ch) => ch.key === requestForm.data.payment_channel) || paymentChannels[0] || null;

    useEffect(() => {
        setDeviceId(outletInfo?.licensed_device_id || getOrCreateDeviceId());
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

    useEffect(() => {
        return () => {
            if (localPreviewUrl && localPreviewUrl.startsWith('blob:')) {
                URL.revokeObjectURL(localPreviewUrl);
            }
        };
    }, [localPreviewUrl]);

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

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) {
            return;
        }
        if (localPreviewUrl && localPreviewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(localPreviewUrl);
        }
        setLocalPreviewUrl(URL.createObjectURL(file));
        setLocalFileName(file.name);
        requestForm.setData('proof_image', file);
    };

    const handleSendRequest = (e) => {
        e.preventDefault();
        requestForm.post('/aktivasi-lisensi/kirim-permintaan', {
            forceFormData: true,
        });
    };

    const handleLogout = () => {
        router.post('/keluar');
    };

    const hasProof = Boolean(localPreviewUrl);

    return (
        <div className="relative flex min-h-dvh w-full items-center justify-center overflow-x-clip bg-gradient-to-br from-[#C89666] to-[#B07D4F] px-4 py-6 sm:px-6 lg:py-8">
            <div
                aria-hidden="true"
                className="pointer-events-none fixed -top-28 -right-24 hidden h-[125vh] w-[66vw] -rotate-12 rounded-l-[380px] bg-gradient-to-b from-[#EAD7C3] to-[#DFC3A5] md:block"
            />
            <Head title="Aktivasi Lisensi Outlet" />

            <div className="relative z-10 mx-auto w-full max-w-[580px]">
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

                {/* Kartu Utama: Data Outlet & Pembayaran */}
                <div className="rounded-2xl border border-[#EADBC9] bg-white p-5 shadow-[0_14px_40px_rgba(92,58,28,0.09)] sm:p-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F3D19C] bg-[#FFF8EB] px-3 py-1 text-[11px] font-extrabold text-[#9A5B13]">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Langkah 1 dari 2 · Kirim Data Lisensi</span>
                        </div>
                        <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#15803D]">
                            Diskon {licenseInfo?.discount_percent ?? 50}%
                        </span>
                    </div>

                    <h1 className="mt-3 text-[23px] leading-tight font-extrabold text-[#26170F]">
                        Aktivasi Lisensi Outlet
                    </h1>
                    <p className="mt-1 text-[13px] text-[#7C6350]">
                        Periksa data outlet, pilih metode pembayaran, lalu unggah bukti transfer sebelum menekan Kirim.
                    </p>

                    {/* Ringkasan Identitas */}
                    <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div className="rounded-xl border border-[#EFE5D8] bg-[#FCF9F5] p-3">
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#7C6350]">
                                <Store className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                <span>Nama Outlet</span>
                            </div>
                            <div className="mt-0.5 text-[14px] font-extrabold text-[#26170F]">{outletInfo?.name}</div>
                        </div>

                        <div className="rounded-xl border border-[#EFE5D8] bg-[#FCF9F5] p-3">
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#7C6350]">
                                <User className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                <span>Nama Pemilik</span>
                            </div>
                            <div className="mt-0.5 text-[14px] font-extrabold text-[#26170F]">{outletInfo?.owner_name}</div>
                        </div>
                    </div>

                    {/* ID Perangkat */}
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5D6C5] bg-[#FAF1E6] px-3.5 py-2.5">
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
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EFE5D8] bg-[#FCF9F5] px-3.5 py-3">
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

                    {/* Form Metode Pembayaran + Bukti Transfer + Kirim */}
                    <form onSubmit={handleSendRequest} className="mt-4 space-y-3">
                        {/* Dropdown Metode Pembayaran */}
                        <div>
                            <label htmlFor="payment_channel" className="mb-1 flex items-center gap-1.5 text-[12px] font-bold text-[#3B2417]">
                                <CreditCard className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                <span>Metode Pembayaran</span>
                            </label>
                            <select
                                id="payment_channel"
                                value={requestForm.data.payment_channel}
                                onChange={(e) => requestForm.setData('payment_channel', e.target.value)}
                                className="h-[42px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3 text-[13.5px] font-semibold text-[#26170F] outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                            >
                                {paymentChannels.map((ch) => (
                                    <option key={ch.key} value={ch.key}>
                                        {ch.label} ({ch.type}) — {ch.account_name}
                                    </option>
                                ))}
                            </select>
                            {requestForm.errors.payment_channel && (
                                <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">
                                    {requestForm.errors.payment_channel}
                                </p>
                            )}

                            {/* Detail Rekening Terpilih */}
                            {selectedChannel && (
                                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EADBC9] bg-[#FCF9F5] px-3.5 py-2.5 text-[12.5px]">
                                    <div>
                                        <span className="font-extrabold text-[#26170F]">{selectedChannel.label}</span>
                                        <span className="ml-2 text-[#7C6350]">a.n. {selectedChannel.account_name}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleCopy(selectedChannel.number, `Nomor ${selectedChannel.label}`)}
                                        className="compact-control inline-flex items-center gap-1.5 rounded-lg border border-[#D9C8B6] bg-white px-2.5 py-1 font-mono text-[12.5px] font-extrabold text-[#8B5A2B] tabular-nums hover:border-[#8B5A2B]"
                                    >
                                        <span>{selectedChannel.number}</span>
                                        <Copy className="h-3 w-3" aria-hidden="true" />
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Upload Bukti Transfer (Ringkas, Klik untuk Zoom) */}
                        <div>
                            <label className="mb-1 block text-[12px] font-bold text-[#3B2417]">
                                Bukti Transfer (JPG / PNG / WebP, Maks. 2 MB)
                            </label>
                            <input
                                ref={fileInputRef}
                                id="proof_image"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleFileChange}
                                className="hidden"
                            />

                            {!hasProof ? (
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#C7B099] bg-[#FCF9F5] px-3 text-[13px] font-bold text-[#5C3D24] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6]"
                                >
                                    <UploadCloud className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                    <span>Pilih Foto Bukti Transfer</span>
                                </button>
                            ) : (
                                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] px-3 py-2">
                                    <div className="flex min-w-0 items-center gap-2">
                                        <ImageIcon className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                                        <span className="truncate text-[12.5px] font-bold text-[#166534]">
                                            {localFileName || 'Bukti transfer terunggah'}
                                        </span>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => setZoomOpen(true)}
                                            className="compact-control inline-flex h-[32px] items-center gap-1 rounded-lg border border-[#86EFAC] bg-white px-2.5 text-[11.5px] font-bold text-[#15803D] hover:bg-[#F0FDF4]"
                                        >
                                            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>Lihat</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="compact-control inline-flex h-[32px] items-center rounded-lg border border-[#D9C8B6] bg-white px-2.5 text-[11.5px] font-bold text-[#4A3222] hover:border-[#8B5A2B]"
                                        >
                                            Ganti
                                        </button>
                                    </div>
                                </div>
                            )}

                            {requestForm.errors.proof_image && (
                                <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">
                                    {requestForm.errors.proof_image}
                                </p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="request_note" className="mb-1 block text-[12px] font-bold text-[#3B2417]">
                                Catatan Pembayaran (Opsional)
                            </label>
                            <input
                                id="request_note"
                                type="text"
                                value={requestForm.data.note}
                                onChange={(e) => requestForm.setData('note', e.target.value)}
                                placeholder="Contoh: Transfer a.n. Andi Pratama"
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

                    <div className="mt-4 border-t border-[#F2E8DD] pt-3.5 text-center">
                        <Link
                            href="/aktivasi-lisensi/verifikasi"
                            className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#8B5A2B] hover:underline"
                        >
                            <span>Sudah punya kode verifikasi? Masukkan di sini</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </div>

            {/* Modal Zoom Bukti Transfer */}
            {zoomOpen && localPreviewUrl && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Pratinjau Bukti Transfer"
                    onClick={() => setZoomOpen(false)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative max-h-[90vh] w-full max-w-[540px] overflow-hidden rounded-2xl bg-white p-3 shadow-2xl"
                    >
                        <div className="mb-2 flex items-center justify-between px-1">
                            <span className="text-[13px] font-extrabold text-[#26170F]">Bukti Transfer</span>
                            <button
                                type="button"
                                onClick={() => setZoomOpen(false)}
                                aria-label="Tutup pratinjau"
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#5C3D24] hover:bg-[#FAF3EB]"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <img
                            src={localPreviewUrl}
                            alt="Pratinjau bukti transfer"
                            className="max-h-[75vh] w-full rounded-xl bg-[#FAF6F1] object-contain"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
