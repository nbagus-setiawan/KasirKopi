import { useEffect, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    Clock,
    Copy,
    KeyRound,
    Link2,
    LogOut,
    ShieldCheck,
    Smartphone,
    Store,
    X,
    ZoomIn,
} from 'lucide-react';
import BrandLogo from '../../../Components/BrandLogo';
import { kasirToast } from '../../../utils/swal';

export default function AdminLicensesIndex({ outlets = [], issuedActivation = null }) {
    const { flash } = usePage().props;
    const [zoomProof, setZoomProof] = useState(null);

    useEffect(() => {
        if (flash?.success) {
            kasirToast.fire({ icon: 'success', iconColor: '#15803D', title: flash.success });
        } else if (flash?.error) {
            kasirToast.fire({ icon: 'error', iconColor: '#DC2626', title: flash.error });
        }
    }, [flash]);

    const handleCopy = (text, label) => {
        if (navigator.clipboard && text) {
            navigator.clipboard.writeText(text);
            kasirToast.fire({ icon: 'success', iconColor: '#15803D', title: `${label} disalin.` });
        }
    };

    const handleIssue = (outletId) => {
        router.post(`/admin/lisensi/${outletId}/terbitkan`, {}, { preserveScroll: true });
    };

    const handleLogout = () => {
        router.post('/keluar');
    };

    return (
        <div className="min-h-dvh w-full bg-[#FBF7F2] px-4 py-6 sm:px-6 lg:px-10">
            <Head title="Verifikasi Lisensi Outlet" />

            <div className="mx-auto max-w-[1140px]">
                {/* Header */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="inline-flex items-center rounded-full border border-[#EADBC9] bg-white px-3.5 py-1.5 shadow-xs">
                            <BrandLogo size={20} textClassName="text-[13px]" />
                        </div>
                        <div>
                            <h1 className="text-[20px] font-extrabold text-[#26170F] sm:text-[22px]">
                                Verifikasi Lisensi Outlet
                            </h1>
                            <p className="text-[12.5px] text-[#7C6350]">
                                Terbitkan kode verifikasi dan link aktivasi untuk permintaan outlet masuk.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleLogout}
                        className="compact-control inline-flex h-[38px] items-center gap-1.5 rounded-xl border border-[#DFCBB6] bg-white px-3.5 text-[12.5px] font-bold text-[#5C3D24] hover:bg-[#FAF3EB]"
                    >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Keluar</span>
                    </button>
                </div>

                {/* Hasil Penerbitan Kode & Link */}
                {issuedActivation && (
                    <div className="mb-6 rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5] p-5 shadow-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-[#15803D]">
                                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                                <h2 className="text-[15px] font-extrabold">
                                    Kode & Link Aktivasi Diterbitkan — {issuedActivation.outlet_name} ({issuedActivation.owner_name})
                                </h2>
                            </div>
                            <span className="font-mono text-[12px] font-bold text-[#166534]">
                                {issuedActivation.device_id}
                            </span>
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#BBF7D0] bg-white px-3.5 py-2.5">
                                <div>
                                    <div className="text-[11px] font-bold text-[#7C6350]">Kode Verifikasi</div>
                                    <div className="font-mono text-[18px] font-extrabold tracking-widest text-[#26170F]">
                                        {issuedActivation.code}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleCopy(issuedActivation.code, 'Kode Verifikasi')}
                                    className="compact-control inline-flex h-[34px] items-center gap-1 rounded-lg border border-[#D9C8B6] bg-[#FCF9F5] px-3 text-[12px] font-bold text-[#4A3222] hover:border-[#8B5A2B]"
                                >
                                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Salin Kode</span>
                                </button>
                            </div>

                            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#BBF7D0] bg-white px-3.5 py-2.5">
                                <div className="min-w-0">
                                    <div className="text-[11px] font-bold text-[#7C6350]">Link Aktivasi</div>
                                    <div className="truncate font-mono text-[12px] font-semibold text-[#26170F]">
                                        {issuedActivation.verification_url}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleCopy(issuedActivation.verification_url, 'Link Aktivasi')}
                                    className="compact-control inline-flex h-[34px] shrink-0 items-center gap-1 rounded-lg border border-[#D9C8B6] bg-[#FCF9F5] px-3 text-[12px] font-bold text-[#4A3222] hover:border-[#8B5A2B]"
                                >
                                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Salin Link</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Daftar Outlet & Permintaan Aktivasi */}
                <div className="space-y-3">
                    {outlets.map((item) => {
                        const isActive = item.license_status === 'active';
                        return (
                            <div
                                key={item.id}
                                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#EADBC9] bg-white p-4 shadow-xs sm:p-5 lg:flex-row lg:items-center"
                            >
                                <div className="space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="inline-flex items-center gap-1.5 text-[15px] font-extrabold text-[#26170F]">
                                            <Store className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                            {item.outlet_name}
                                        </span>
                                        <span
                                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                                                isActive
                                                    ? 'bg-[#DCFCE7] text-[#15803D]'
                                                    : item.requested_at_label
                                                      ? 'bg-[#FEF3C7] text-[#B45309]'
                                                      : 'bg-[#F3EDE6] text-[#7C6350]'
                                            }`}
                                        >
                                            {isActive ? (
                                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                            ) : (
                                                <Clock className="h-3 w-3" aria-hidden="true" />
                                            )}
                                            <span>
                                                {isActive
                                                    ? 'Aktif'
                                                    : item.requested_at_label
                                                      ? `Permintaan Masuk (${item.requested_at_label})`
                                                      : 'Menunggu Permintaan'}
                                            </span>
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[#6B5340]">
                                        <span>
                                            Pemilik: <strong className="text-[#26170F]">{item.owner_name}</strong> ({item.owner_email})
                                        </span>
                                        <span className="inline-flex items-center gap-1 font-mono font-bold text-[#4A3222]">
                                            <Smartphone className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                            {item.device_id}
                                        </span>
                                        <span>
                                            Lisensi: <strong className="text-[#8B5A2B]">{item.license_label}</strong>
                                        </span>
                                        {item.payment_channel_label && (
                                            <span>
                                                Metode: <strong className="text-[#26170F]">{item.payment_channel_label}</strong>
                                            </span>
                                        )}
                                    </div>

                                    {item.request_note && (
                                        <div className="rounded-lg border border-[#F2E8DD] bg-[#FCF9F5] px-3 py-1.5 text-[12px] text-[#5C3D24]">
                                            Catatan: {item.request_note}
                                        </div>
                                    )}
                                </div>

                                <div className="flex shrink-0 flex-wrap items-center gap-2">
                                    {item.proof_url && (
                                        <button
                                            type="button"
                                            onClick={() => setZoomProof(item)}
                                            className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[12.5px] font-bold text-[#4A3222] hover:border-[#8B5A2B]"
                                        >
                                            <ZoomIn className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                            <span>Lihat Bukti</span>
                                        </button>
                                    )}
                                    {!isActive && (
                                        <button
                                            type="button"
                                            onClick={() => handleIssue(item.id)}
                                            className="inline-flex h-[42px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] px-4 text-[13px] font-extrabold text-white shadow-sm hover:from-[#8B5A2B] hover:to-[#6F451E]"
                                        >
                                            <KeyRound className="h-4 w-4" aria-hidden="true" />
                                            <span>Terbitkan Kode & Link</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {outlets.length === 0 && (
                        <div className="rounded-2xl border border-[#EADBC9] bg-white p-8 text-center text-[13.5px] text-[#7C6350]">
                            Belum ada outlet terdaftar.
                        </div>
                    )}
                </div>
            </div>

            {/* Modal Zoom Bukti Transfer */}
            {zoomProof && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Bukti Transfer"
                    onClick={() => setZoomProof(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative max-h-[90vh] w-full max-w-[560px] overflow-hidden rounded-2xl bg-white p-3.5 shadow-2xl"
                    >
                        <div className="mb-2 flex items-center justify-between px-1">
                            <div>
                                <div className="text-[13.5px] font-extrabold text-[#26170F]">
                                    Bukti Transfer — {zoomProof.outlet_name}
                                </div>
                                <div className="text-[11.5px] text-[#7C6350]">
                                    {zoomProof.owner_name} · {zoomProof.payment_channel_label || '-'}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setZoomProof(null)}
                                aria-label="Tutup pratinjau"
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#5C3D24] hover:bg-[#FAF3EB]"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <img
                            src={zoomProof.proof_url}
                            alt={`Bukti transfer ${zoomProof.outlet_name}`}
                            className="max-h-[75vh] w-full rounded-xl bg-[#FAF6F1] object-contain"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
