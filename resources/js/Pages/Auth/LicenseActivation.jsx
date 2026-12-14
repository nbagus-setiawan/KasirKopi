import { useEffect } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    Copy,
    KeyRound,
    LogOut,
    MessageCircle,
    ShieldCheck,
    Smartphone,
    Store,
    User,
} from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import AuthSplitLayout from '../../Layouts/AuthSplitLayout';
import { getOrCreateDeviceId } from '../../utils/deviceId';
import { formatRupiah } from '../../utils/format';
import { kasirToast } from '../../utils/swal';

export default function LicenseActivation({ outletInfo, licenseInfo, paymentChannels = [], adminWhatsapp }) {
    const { data, setData, post, processing, errors } = useForm({
        activation_code: '',
        device_id: '',
    });

    useEffect(() => {
        setData('device_id', getOrCreateDeviceId());
    }, []);

    const activeDeviceId = outletInfo.licensed_device_id || data.device_id || '-';

    const handleCopyActivationRequest = () => {
        const text = [
            'Halo Admin KasirKopi, saya ingin aktivasi lisensi outlet:',
            `Nama Outlet: ${outletInfo.name}`,
            `Nama Pemilik: ${outletInfo.owner_name}`,
            `Email: ${outletInfo.email}`,
            `Lisensi: ${licenseInfo.name} (${formatRupiah(licenseInfo.promo_price)})`,
            `ID Perangkat: ${activeDeviceId}`,
        ].join('\n');

        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            kasirToast.fire({
                icon: 'success',
                iconColor: '#15803D',
                title: 'Data aktivasi disalin. Silakan kirim ke Admin.',
            });
        }
    };

    const whatsappUrl = (() => {
        const cleanWa = String(adminWhatsapp || '').replace(/\D/g, '');
        const msg = encodeURIComponent(
            `Halo Admin KasirKopi, mohon aktivasi lisensi outlet:\nNama Outlet: ${outletInfo.name}\nNama Pemilik: ${outletInfo.owner_name}\nEmail: ${outletInfo.email}\nLisensi: ${licenseInfo.name}\nID Perangkat: ${activeDeviceId}`,
        );
        return cleanWa ? `https://wa.me/${cleanWa}?text=${msg}` : null;
    })();

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/aktivasi-lisensi/verifikasi-kode');
    };

    return (
        <AuthSplitLayout>
            <Head title="Menunggu Aktivasi Lisensi" />

            <div className="mb-4 flex items-center justify-between gap-2">
                <Link
                    href="/"
                    className="inline-flex items-center rounded-full border border-[#EADBC9] bg-[#FAF3EB] px-3 py-1"
                >
                    <BrandLogo size={18} textClassName="text-[12.5px]" />
                </Link>
                <button
                    type="button"
                    onClick={() => router.post('/keluar')}
                    className="compact-control inline-flex items-center gap-1.5 rounded-lg border border-[#E5D9CA] bg-white px-3 py-1.5 text-[12px] font-bold text-[#5C4332] hover:border-[#8B5A2B]"
                >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Keluar</span>
                </button>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-[11px] font-extrabold text-[#B45309]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Menunggu Verifikasi Admin</span>
            </div>

            <h1 className="mt-2 text-[23px] leading-tight font-extrabold text-[#26170F]">
                Aktivasi Lisensi Outlet
            </h1>
            <p className="mt-1 text-[13px] leading-relaxed text-[#7C6350]">
                Kirimkan <strong>Nama Pemilik</strong> dan <strong>ID Perangkat</strong> Anda ke Admin untuk mendapatkan{' '}
                <strong>Kode Verifikasi</strong> atau <strong>Link Aktivasi</strong>.
            </p>

            {/* Ringkasan Identitas Perangkat & Outlet */}
            <div className="mt-4 space-y-2.5 rounded-2xl border border-[#E5D6C5] bg-[#FCF7EF] p-4">
                <div className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#7C6350]">
                        <Store className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                        <span>Nama Outlet</span>
                    </span>
                    <span className="font-extrabold text-[#1A110B]">{outletInfo.name}</span>
                </div>

                <div className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#7C6350]">
                        <User className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                        <span>Nama Pemilik</span>
                    </span>
                    <span className="font-extrabold text-[#1A110B]">{outletInfo.owner_name}</span>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#EADBC9] pt-2.5 text-[12.5px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#7C6350]">
                        <Smartphone className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                        <span>ID Perangkat</span>
                    </span>
                    <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-[12.5px] font-extrabold text-[#8B5A2B] shadow-2xs tabular-nums">
                        {activeDeviceId}
                    </span>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#EADBC9] pt-2.5 text-[12.5px]">
                    <span className="font-semibold text-[#7C6350]">Lisensi Dipilih</span>
                    <div className="text-right tabular-nums">
                        <div className="font-extrabold text-[#1A110B]">{licenseInfo.name}</div>
                        <div className="flex items-center justify-end gap-1.5 text-[11.5px]">
                            <span className="text-[#9A8472] line-through">
                                {formatRupiah(licenseInfo.normal_price)}
                            </span>
                            <span className="font-extrabold text-[#15803D]">
                                {formatRupiah(licenseInfo.promo_price)}
                            </span>
                            <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-extrabold text-[#15803D]">
                                Diskon {licenseInfo.discount_percent}%
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Info Rekening Pembayaran & Tombol Kirim ke Admin */}
            {paymentChannels.length > 0 && (
                <div className="mt-3 rounded-xl border border-[#EFE6DC] bg-white p-3.5 text-[12px]">
                    <div className="font-extrabold text-[#3B2417]">Rekening Pembayaran Resmi</div>
                    <div className="mt-1.5 space-y-1 text-[#6E5644] tabular-nums">
                        {paymentChannels.map((ch) => (
                            <div key={ch.key} className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[#1A110B]">{ch.label}</span>
                                <span>
                                    {ch.number} · {ch.account_name}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                    type="button"
                    onClick={handleCopyActivationRequest}
                    className="compact-control inline-flex h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#D9C8B6] bg-white px-3 text-[12.5px] font-bold text-[#3B2417] hover:border-[#8B5A2B]"
                >
                    <Copy className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                    <span>Salin Data ke Admin</span>
                </button>
                {whatsappUrl && (
                    <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="compact-control inline-flex h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3 text-[12.5px] font-extrabold text-white hover:bg-[#15803D]"
                    >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Kirim ke Admin</span>
                    </a>
                )}
            </div>

            {/* Form Masukkan Kode Verifikasi dari Admin */}
            <form onSubmit={handleSubmit} className="mt-5 space-y-3 border-t border-[#EFE6DC] pt-4">
                <div>
                    <label
                        htmlFor="activation_code"
                        className="mb-1 flex items-center gap-1.5 text-[12.5px] font-bold text-[#3B2417]"
                    >
                        <KeyRound className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                        <span>Masukkan Kode Verifikasi dari Admin</span>
                    </label>
                    <input
                        id="activation_code"
                        type="text"
                        required
                        value={data.activation_code}
                        onChange={(e) =>
                            setData('activation_code', e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20))
                        }
                        placeholder="Contoh: ABCD1234"
                        className="h-[46px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3.5 font-mono text-[15px] font-extrabold tracking-widest text-[#26170F] uppercase outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/15"
                    />
                    {errors.activation_code && (
                        <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.activation_code}</p>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14px] font-extrabold text-white shadow-sm transition hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-60"
                >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>{processing ? 'Memverifikasi...' : 'Aktifkan Lisensi Sekarang'}</span>
                </button>
            </form>
        </AuthSplitLayout>
    );
}
