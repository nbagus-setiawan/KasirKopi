import { useEffect, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Check,
    CheckCircle2,
    Clock,
    Copy,
    Eye,
    FileCheck2,
    Mail,
    Printer,
    ShieldCheck,
    X,
    XCircle,
} from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import { formatRupiah } from '../../utils/format';
import { kasirToast } from '../../utils/swal';

export default function SubscriptionStatus({ invoice }) {
    const { auth } = usePage().props;
    const user = auth?.user;

    const [live, setLive] = useState({
        status: invoice?.status || 'waiting_confirmation',
        rejection_reason: invoice?.rejection_reason || null,
        needs_account_setup: Boolean(invoice?.needs_account_setup),
        activation_url: invoice?.activation_url || null,
        confirmed_at_label: invoice?.confirmed_at_label || null,
    });
    const [proofModalOpen, setProofModalOpen] = useState(false);
    const [copiedInvoice, setCopiedInvoice] = useState(false);

    const isConfirmed = live.status === 'confirmed';
    const isRejected = live.status === 'rejected';
    const isWaiting = !isConfirmed && !isRejected;

    // Pengecekan otomatis setiap 3 detik tanpa perlu muat ulang halaman
    useEffect(() => {
        if (!isWaiting || !invoice?.check_url) {
            return undefined;
        }

        let cancelled = false;
        const pollStatus = async () => {
            try {
                const res = await fetch(invoice.check_url, {
                    headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                    credentials: 'same-origin',
                    cache: 'no-store',
                });
                if (!res.ok || cancelled) {
                    return;
                }
                const data = await res.json();
                if (cancelled || !data?.status) {
                    return;
                }
                if (data.status !== live.status) {
                    setLive({
                        status: data.status,
                        rejection_reason: data.rejection_reason || null,
                        needs_account_setup: Boolean(data.needs_account_setup),
                        activation_url: data.activation_url || null,
                        confirmed_at_label: data.confirmed_at_label || null,
                    });

                    if (data.status === 'confirmed') {
                        kasirToast.fire({
                            icon: 'success',
                            iconColor: '#15803D',
                            title: `Paket KasirKopi ${invoice.plan_name} Anda sudah aktif`,
                        });
                    } else if (data.status === 'rejected') {
                        kasirToast.fire({
                            icon: 'warning',
                            iconColor: '#D97706',
                            title: 'Pembayaran memerlukan tindak lanjut',
                        });
                    }
                }
            } catch {
                // Abaikan gangguan jaringan sesaat; lanjut cek pada siklus berikutnya
            }
        };

        const timer = window.setInterval(pollStatus, 3000);
        return () => {
            cancelled = true;
            window.clearInterval(timer);
        };
    }, [isWaiting, invoice?.check_url, invoice?.plan_name, live.status]);

    // Tutup lightbox dengan Escape
    useEffect(() => {
        if (!proofModalOpen) {
            return undefined;
        }
        const onKey = (e) => {
            if (e.key === 'Escape') {
                setProofModalOpen(false);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [proofModalOpen]);

    const handleCopyInvoice = async () => {
        if (!invoice?.invoice_number) {
            return;
        }
        try {
            await navigator.clipboard.writeText(invoice.invoice_number);
            setCopiedInvoice(true);
            setTimeout(() => setCopiedInvoice(false), 2000);
            kasirToast.fire({
                icon: 'success',
                iconColor: '#15803D',
                title: 'Nomor invoice berhasil disalin.',
            });
        } catch {
            kasirToast.fire({
                icon: 'info',
                iconColor: '#8B5A2B',
                title: 'Salin nomor invoice secara manual.',
            });
        }
    };

    const discountAmount = Math.max(0, (invoice?.normal_amount || 0) - (invoice?.base_amount || 0));

    const headerBannerClass = isConfirmed
        ? 'border-[#BBF7D0] bg-gradient-to-br from-[#F0FDF4] via-[#ECFDF5] to-[#DCFCE7]'
        : isRejected
          ? 'border-[#FECACA] bg-gradient-to-br from-[#FEF2F2] via-[#FFF5F5] to-[#FEE2E2]'
          : 'border-[#EADBC9] bg-gradient-to-br from-[#FCF7F0] via-[#F7ECDE] to-[#F1DFC9]';

    const timelineSteps = [
        {
            title: 'Bukti Transfer Diterima',
            desc: `Dikirim pada ${invoice.created_at_label}`,
            state: 'done',
        },
        {
            title: isRejected ? 'Perlu Unggah Ulang Bukti' : 'Pemeriksaan Mutasi Rekening',
            desc: isConfirmed
                ? `Terkonfirmasi${live.confirmed_at_label ? ` pada ${live.confirmed_at_label}` : ''}`
                : isRejected
                  ? live.rejection_reason || 'Nominal atau rekening tujuan belum sesuai.'
                  : 'Tim admin mencocokkan transfer Anda secara langsung.',
            state: isConfirmed ? 'done' : isRejected ? 'error' : 'active',
        },
        {
            title: 'Paket Aktif & Siap Dipakai',
            desc: isConfirmed
                ? `Paket KasirKopi ${invoice.plan_name} sudah aktif.`
                : `Notifikasi otomatis akan dikirim ke ${invoice.email}.`,
            state: isConfirmed ? 'done' : 'pending',
        },
    ];

    return (
        <div className="min-h-dvh bg-[#F7F4EF] text-[#1A110B]">
            <Head title={`Invoice ${invoice?.invoice_number || ''}`} />

            {/* Header Bersih Seragam dengan Halaman Checkout */}
            <header className="sticky top-0 z-30 border-b border-[#E5D9CA] bg-white/95 backdrop-blur-md print:hidden">
                <div className="mx-auto flex h-[68px] max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
                    <Link href="/" className="inline-flex shrink-0 items-center focus:outline-none">
                        <BrandLogo size={25} textClassName="text-[18px]" />
                    </Link>

                    {/* Indikator 3 Tahapan Desktop */}
                    <ol className="hidden items-center gap-2.5 text-[12.5px] md:flex" aria-label="Tahapan pembayaran">
                        <li className="flex items-center gap-2.5">
                            <span className="inline-flex items-center gap-2 text-[#15803D]">
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
                                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                </span>
                                <span className="font-bold">Paket &amp; Identitas</span>
                            </span>
                            <span className="h-px w-7 bg-[#BBF7D0]" aria-hidden="true" />
                        </li>
                        <li className="flex items-center gap-2.5">
                            <span className="inline-flex items-center gap-2 text-[#15803D]">
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
                                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                </span>
                                <span className="font-bold">Transfer &amp; Bukti</span>
                            </span>
                            <span
                                className={`h-px w-7 ${isConfirmed ? 'bg-[#BBF7D0]' : 'bg-[#DFD2C3]'}`}
                                aria-hidden="true"
                            />
                        </li>
                        <li>
                            <span
                                className={`inline-flex items-center gap-2 rounded-full py-1 pr-3 pl-1.5 font-bold ${
                                    isConfirmed
                                        ? 'bg-[#DCFCE7] text-[#15803D]'
                                        : isRejected
                                          ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                          : 'bg-[#FAF1E6] text-[#6F451E]'
                                }`}
                            >
                                <span
                                    className={`flex h-6 w-6 items-center justify-center rounded-full text-[11.5px] font-extrabold text-white ${
                                        isConfirmed ? 'bg-[#16A34A]' : isRejected ? 'bg-[#DC2626]' : 'bg-[#8B5A2B]'
                                    }`}
                                >
                                    {isConfirmed ? (
                                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                    ) : isRejected ? (
                                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                                    ) : (
                                        3
                                    )}
                                </span>
                                <span>{isConfirmed ? 'Paket Aktif' : 'Konfirmasi'}</span>
                            </span>
                        </li>
                    </ol>

                    <Link
                        href={user ? '/dashboard' : '/'}
                        className="compact-control inline-flex h-[38px] items-center gap-1.5 rounded-xl border border-[#E5D9CA] bg-[#FCF9F5] px-3.5 text-[12.5px] font-bold text-[#4A3222] transition hover:border-[#C7A27E] hover:bg-[#FAF1E6]"
                    >
                        <ArrowLeft className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                        <span className="hidden sm:inline">{user ? 'Kembali ke Dashboard' : 'Beranda'}</span>
                    </Link>
                </div>
            </header>

            <main className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-9">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                    {/* KOLOM KIRI (7 COL): DOKUMEN INVOICE RESMI */}
                    <article className="animate-pos-item overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-[0_8px_30px_rgba(26,17,11,0.05)] lg:col-span-7">
                        {/* 1. Banner Status Hangat Elegan (Tanpa Blok Hitam Gelap) */}
                        <div className={`border-b px-6 py-6 transition-colors duration-500 sm:px-7 ${headerBannerClass}`}>
                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                <div className="min-w-0">
                                    <div
                                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-extrabold tracking-wide ${
                                            isConfirmed
                                                ? 'border-[#86EFAC] bg-white text-[#15803D]'
                                                : isRejected
                                                  ? 'border-[#FCA5A5] bg-white text-[#B91C1C]'
                                                  : 'border-[#E3CEB6] bg-white text-[#8B5A2B]'
                                        }`}
                                    >
                                        {isWaiting ? (
                                            <span className="relative flex h-2 w-2" aria-hidden="true">
                                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#F59E0B] opacity-80" />
                                                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#D97706]" />
                                            </span>
                                        ) : isConfirmed ? (
                                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                        ) : (
                                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                        )}
                                        <span>
                                            {isConfirmed
                                                ? 'LUNAS · PAKET AKTIF'
                                                : isRejected
                                                  ? 'PERLU TINDAK LANJUT'
                                                  : 'PEMERIKSAAN PEMBAYARAN'}
                                        </span>
                                    </div>

                                    <h1 className="mt-3 text-[22px] leading-snug font-extrabold tracking-tight text-[#1A110B] sm:text-[24px]">
                                        {isConfirmed
                                            ? `Paket KasirKopi ${invoice.plan_name} Sudah Aktif`
                                            : isRejected
                                              ? 'Pembayaran Belum Dapat Dikonfirmasi'
                                              : 'Pembayaran Anda Sedang Diperiksa'}
                                    </h1>

                                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#5C4433]">
                                        {isConfirmed
                                            ? live.needs_account_setup
                                                ? 'Pembayaran telah diterima. Buat kata sandi akun Anda sekarang untuk mulai menggunakan KasirKopi.'
                                                : 'Pembayaran telah diterima dan paket outlet Anda sudah aktif digunakan.'
                                            : isRejected
                                              ? 'Mohon periksa catatan pemeriksaan lalu unggah ulang bukti transfer yang sesuai.'
                                              : 'Bukti transfer sudah kami terima. Halaman ini akan diperbarui otomatis begitu selesai diperiksa.'}
                                    </p>
                                </div>

                                <div className="shrink-0 sm:text-right">
                                    <div className="text-[11px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                        Total Pembayaran
                                    </div>
                                    <div
                                        className={`mt-1 text-[27px] leading-none font-extrabold tracking-tight tabular-nums ${
                                            isConfirmed
                                                ? 'text-[#15803D]'
                                                : isRejected
                                                  ? 'text-[#B91C1C]'
                                                  : 'text-[#8B5A2B]'
                                        }`}
                                    >
                                        {formatRupiah(invoice.total_amount)}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleCopyInvoice}
                                        className={`compact-control mt-2.5 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[12px] font-bold tabular-nums shadow-2xs transition print:hidden ${
                                            copiedInvoice
                                                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                                                : 'border-[#DFD1C2] bg-white text-[#3D271A] hover:border-[#8B5A2B]'
                                        }`}
                                        title="Salin nomor invoice"
                                    >
                                        <span>{copiedInvoice ? 'Tersalin' : invoice.invoice_number}</span>
                                        {copiedInvoice ? (
                                            <Check className="h-3 w-3" aria-hidden="true" />
                                        ) : (
                                            <Copy className="h-3 w-3 text-[#8B5A2B]" aria-hidden="true" />
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* 2. Panel Pemberitahuan Status Otomatis */}
                        <div className="border-b border-[#EFE6DC] px-6 py-4 sm:px-7">
                            {isConfirmed ? (
                                <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 sm:flex-row sm:items-center">
                                    <div className="flex items-start gap-3">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16A34A] text-white">
                                            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                                        </span>
                                        <div>
                                            <div className="text-[14px] font-extrabold text-[#14532D]">
                                                {live.needs_account_setup
                                                    ? 'Langkah Terakhir: Buat Password Akun Anda'
                                                    : 'Akun & Paket Anda Siap Digunakan'}
                                            </div>
                                            <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#166534]">
                                                {live.needs_account_setup
                                                    ? `Tautan aktivasi juga dikirim ke ${invoice.email}. Anda bisa langsung membuat password sekarang.`
                                                    : `Konfirmasi aktivasi telah dikirim ke ${invoice.email}. Silakan langsung lanjut ke dashboard.`}
                                            </p>
                                        </div>
                                    </div>

                                    {live.needs_account_setup && live.activation_url ? (
                                        <a
                                            href={live.activation_url}
                                            className="inline-flex h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 text-[13px] font-extrabold text-white shadow-xs transition hover:bg-[#15803D] sm:w-auto"
                                        >
                                            <span>Buat Password &amp; Masuk</span>
                                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                        </a>
                                    ) : (
                                        <Link
                                            href={user ? '/dashboard' : '/masuk'}
                                            className="inline-flex h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 text-[13px] font-extrabold text-white shadow-xs transition hover:bg-[#15803D] sm:w-auto"
                                        >
                                            <span>{user ? 'Buka Dashboard' : 'Masuk ke Akun'}</span>
                                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                        </Link>
                                    )}
                                </div>
                            ) : isRejected ? (
                                <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 sm:flex-row sm:items-center">
                                    <div className="flex items-start gap-3">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DC2626] text-white">
                                            <XCircle className="h-5 w-5" aria-hidden="true" />
                                        </span>
                                        <div>
                                            <div className="text-[14px] font-extrabold text-[#991B1B]">
                                                Catatan Pemeriksaan
                                            </div>
                                            <p className="mt-0.5 text-[12.5px] font-medium text-[#7F1D1D]">
                                                {live.rejection_reason ||
                                                    'Bukti transfer belum sesuai dengan nominal atau rekening tujuan.'}
                                            </p>
                                        </div>
                                    </div>

                                    <Link
                                        href={`/paket/bayar?paket=${invoice.plan}&periode=${invoice.billing_cycle || 'monthly'}`}
                                        className="inline-flex h-[42px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#B91C1C] px-4 text-[13px] font-bold text-white transition hover:bg-[#991B1B] sm:w-auto"
                                    >
                                        <span>Unggah Ulang Bukti</span>
                                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                    </Link>
                                </div>
                            ) : (
                                <div className="flex items-start gap-3 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-3.5">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#EEDCC7] bg-[#FAF1E6] text-[#8B5A2B]">
                                        <Mail className="h-4 w-4" aria-hidden="true" />
                                    </span>
                                    <div className="text-[12.5px] leading-relaxed text-[#5C4433]">
                                        <strong className="font-extrabold text-[#1A110B]">
                                            Pembaruan otomatis aktif — tidak perlu refresh halaman.
                                        </strong>{' '}
                                        Begitu pembayaran terkonfirmasi, akses paket langsung aktif di halaman ini dan
                                        notifikasi dikirim ke <strong className="text-[#1A110B]">{invoice.email}</strong>.
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* 3. Detail Pembeli, Rekening Tujuan & Rincian Layanan */}
                        <div className="px-6 py-6 sm:px-7">
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                <div>
                                    <div className="text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                        Ditagihkan Kepada
                                    </div>
                                    <div className="mt-2 text-[15px] font-extrabold text-[#1A110B]">
                                        {invoice.owner_name}
                                    </div>
                                    <div className="mt-0.5 text-[13.5px] font-bold text-[#8B5A2B]">
                                        {invoice.outlet_name}
                                    </div>
                                    <div className="mt-1.5 space-y-0.5 text-[12.5px] text-[#6E5644]">
                                        <div>{invoice.email}</div>
                                        {invoice.buyer_phone && (
                                            <div className="tabular-nums">{invoice.buyer_phone}</div>
                                        )}
                                    </div>
                                </div>

                                <div className="sm:border-l sm:border-[#EFE6DC] sm:pl-6">
                                    <div className="text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                        Detail Pembayaran
                                    </div>
                                    <div className="mt-2 flex items-center gap-2.5">
                                        {invoice.channel_logo && (
                                            <img
                                                src={invoice.channel_logo}
                                                alt={`Logo ${invoice.channel_label}`}
                                                className="h-[20px] w-auto max-w-[84px] object-contain"
                                            />
                                        )}
                                        <span className="text-[14px] font-extrabold tabular-nums text-[#1A110B]">
                                            {invoice.channel_number}
                                        </span>
                                    </div>
                                    {invoice.channel_account_name && (
                                        <div className="mt-0.5 text-[12.5px] font-medium text-[#5C4433]">
                                            a.n. {invoice.channel_account_name}
                                        </div>
                                    )}
                                    <div className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] font-medium tabular-nums text-[#856D5B]">
                                        <Clock className="h-3.5 w-3.5 text-[#9A8472]" aria-hidden="true" />
                                        <span>Dikirim {invoice.created_at_label}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Tabel Rincian Layanan */}
                            <div className="mt-6 overflow-hidden rounded-2xl border border-[#EFE6DC]">
                                <div className="grid grid-cols-12 border-b border-[#EFE6DC] bg-[#FCF9F5] px-4 py-2.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                    <div className="col-span-7 sm:col-span-8">Rincian Layanan</div>
                                    <div className="col-span-5 text-right sm:col-span-4">Nominal</div>
                                </div>

                                <div className="divide-y divide-[#F3EAE0] px-4 text-[13.5px]">
                                    <div className="grid grid-cols-12 items-center gap-2 py-3.5">
                                        <div className="col-span-7 sm:col-span-8">
                                            <div className="font-extrabold text-[#1A110B]">
                                                Langganan KasirKopi {invoice.plan_name}
                                            </div>
                                            <div className="text-[12px] font-medium text-[#7A6250]">
                                                {invoice.cycle_label}
                                            </div>
                                        </div>
                                        <div className="col-span-5 text-right sm:col-span-4">
                                            {discountAmount > 0 && (
                                                <div className="text-[11.5px] line-through tabular-nums text-[#9A8472]">
                                                    {formatRupiah(invoice.normal_amount)}
                                                </div>
                                            )}
                                            <div className="font-extrabold tabular-nums text-[#1A110B]">
                                                {formatRupiah(invoice.base_amount)}
                                            </div>
                                        </div>
                                    </div>

                                    {discountAmount > 0 && (
                                        <div className="grid grid-cols-12 items-center gap-2 py-3 text-[13px]">
                                            <div className="col-span-7 font-medium text-[#5C4433] sm:col-span-8">
                                                Potongan Promo
                                            </div>
                                            <div className="col-span-5 text-right font-bold tabular-nums text-[#15803D] sm:col-span-4">
                                                -{formatRupiah(discountAmount)}
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-12 items-center gap-2 py-3 text-[13px]">
                                        <div className="col-span-7 font-medium text-[#5C4433] sm:col-span-8">
                                            Admin Fee
                                        </div>
                                        <div className="col-span-5 text-right font-bold tabular-nums text-[#8B5A2B] sm:col-span-4">
                                            +{formatRupiah(invoice.unique_code)}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-baseline justify-between border-t border-dashed border-[#DFD0BE] bg-[#FCF9F5] px-4 py-3.5">
                                    <span className="text-[13.5px] font-extrabold text-[#1A110B]">
                                        Total Pembayaran
                                    </span>
                                    <span className="text-[21px] font-extrabold tracking-tight tabular-nums text-[#8B5A2B]">
                                        {formatRupiah(invoice.total_amount)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* 4. Footer Cetak Invoice */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE6DC] bg-[#FCF9F5] px-6 py-4 sm:px-7 print:hidden">
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="compact-control inline-flex h-[40px] items-center gap-2 rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3222] shadow-2xs transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6]"
                            >
                                <Printer className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                <span>Cetak Invoice</span>
                            </button>

                            {!user && (
                                <Link
                                    href="/masuk"
                                    className="text-[13px] font-bold text-[#8B5A2B] transition hover:underline"
                                >
                                    Sudah punya akun? Masuk di sini
                                </Link>
                            )}
                        </div>
                    </article>

                    {/* KOLOM KANAN (5 COL): ALUR VERIFIKASI LIVE & LAMPIRAN BUKTI */}
                    <aside className="space-y-5 lg:sticky lg:top-[88px] lg:col-span-5 print:hidden">
                        {/* Kartu Timeline Verifikasi 3 Langkah */}
                        <section className="animate-pos-item rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-[0_8px_30px_rgba(26,17,11,0.04)] sm:p-6">
                            <div className="flex items-center gap-2.5">
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                    <FileCheck2 className="h-4.5 w-4.5" aria-hidden="true" />
                                </span>
                                <div>
                                    <h2 className="text-[15px] font-extrabold text-[#1A110B]">Progres Verifikasi</h2>
                                    <p className="text-[12px] text-[#7A6250]">
                                        Status diperbarui langsung secara otomatis
                                    </p>
                                </div>
                            </div>

                            <ol className="mt-5 space-y-4">
                                {timelineSteps.map((item, idx) => {
                                    const isLast = idx === timelineSteps.length - 1;
                                    return (
                                        <li key={item.title} className="relative flex gap-3.5">
                                            {!isLast && (
                                                <span
                                                    className={`absolute top-7 left-[13px] h-[calc(100%-8px)] w-0.5 ${
                                                        item.state === 'done' ? 'bg-[#BBF7D0]' : 'bg-[#EFE6DC]'
                                                    }`}
                                                    aria-hidden="true"
                                                />
                                            )}

                                            <span
                                                className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11.5px] font-extrabold ${
                                                    item.state === 'done'
                                                        ? 'bg-[#DCFCE7] text-[#15803D]'
                                                        : item.state === 'error'
                                                          ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                                          : item.state === 'active'
                                                            ? 'bg-[#8B5A2B] text-white ring-4 ring-[#FAF1E6]'
                                                            : 'border border-[#DFD1C2] bg-[#FCF9F5] text-[#9A8472]'
                                                }`}
                                            >
                                                {item.state === 'done' ? (
                                                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                                ) : item.state === 'error' ? (
                                                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                                                ) : (
                                                    idx + 1
                                                )}
                                            </span>

                                            <div className="min-w-0 pb-1">
                                                <div
                                                    className={`text-[13.5px] font-extrabold ${
                                                        item.state === 'pending'
                                                            ? 'text-[#9A8472]'
                                                            : item.state === 'error'
                                                              ? 'text-[#B91C1C]'
                                                              : 'text-[#1A110B]'
                                                    }`}
                                                >
                                                    {item.title}
                                                </div>
                                                <p className="mt-0.5 text-[12px] leading-relaxed text-[#7A6250]">
                                                    {item.desc}
                                                </p>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ol>
                        </section>

                        {/* Kartu Pratinjau Langsung Bukti Transfer */}
                        {invoice.proof_image_url && (
                            <section className="animate-pos-item overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-[0_8px_30px_rgba(26,17,11,0.04)]">
                                <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-3.5">
                                    <span className="text-[13px] font-extrabold text-[#1A110B]">
                                        Bukti Transfer Terlampir
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setProofModalOpen(true)}
                                        className="compact-control inline-flex items-center gap-1 text-[12px] font-bold text-[#8B5A2B] hover:underline"
                                    >
                                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Perbesar</span>
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setProofModalOpen(true)}
                                    className="group relative block w-full bg-[#FAF6F0] p-4 text-left focus:outline-none"
                                >
                                    <img
                                        src={invoice.proof_image_url}
                                        alt="Bukti transfer terlampir"
                                        className="mx-auto max-h-[220px] w-auto rounded-xl border border-[#E5D9CA] bg-white object-contain p-1 shadow-2xs transition duration-200 group-hover:scale-[1.01]"
                                    />
                                    <span className="mt-2.5 block text-center text-[11.5px] font-semibold text-[#7A6250]">
                                        Klik foto untuk melihat ukuran penuh
                                    </span>
                                </button>
                            </section>
                        )}
                    </aside>
                </div>
            </main>

            {/* Lightbox Pratinjau Bukti Pembayaran */}
            {proofModalOpen && invoice.proof_image_url && (
                <div
                    className="animate-pos-fade fixed inset-0 z-50 flex items-center justify-center bg-[#1A110B]/60 p-4 backdrop-blur-[2px]"
                    onClick={() => setProofModalOpen(false)}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Bukti pembayaran"
                >
                    <div
                        className="animate-pos-modal relative max-h-[90dvh] w-full max-w-[560px] overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FCF9F5] px-4 py-3">
                            <span className="text-[13px] font-extrabold text-[#1A110B] tabular-nums">
                                Bukti Transfer · {invoice.invoice_number}
                            </span>
                            <button
                                type="button"
                                onClick={() => setProofModalOpen(false)}
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] hover:bg-[#EFE6DC] hover:text-[#1A110B]"
                                aria-label="Tutup pratinjau"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>
                        <div className="bg-[#FAF6F0] p-4">
                            <img
                                src={invoice.proof_image_url}
                                alt="Bukti pembayaran lengkap"
                                className="mx-auto max-h-[75dvh] w-auto rounded-xl border border-[#E5D9CA] bg-white object-contain p-1"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
