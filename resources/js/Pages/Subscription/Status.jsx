import { useEffect, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Check,
    CheckCircle2,
    Copy,
    Eye,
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

    const isConfirmed = live.status === 'confirmed';
    const isRejected = live.status === 'rejected';
    const isWaiting = !isConfirmed && !isRejected;

    // Pengecekan otomatis setiap 3 detik tanpa perlu muat ulang halaman atau tombol perbarui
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
                            title: `Paket KasirKopi ${invoice.plan_name} Anda sudah aktif`,
                        });
                    } else if (data.status === 'rejected') {
                        kasirToast.fire({
                            icon: 'warning',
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

    const handleCopyInvoice = async () => {
        if (!invoice?.invoice_number) {
            return;
        }
        try {
            await navigator.clipboard.writeText(invoice.invoice_number);
            kasirToast.fire({
                icon: 'success',
                title: 'Nomor invoice berhasil disalin',
            });
        } catch {
            kasirToast.fire({
                icon: 'info',
                title: 'Salin nomor invoice secara manual',
            });
        }
    };

    const discountAmount = Math.max(0, (invoice?.normal_amount || 0) - (invoice?.base_amount || 0));

    return (
        <div className="min-h-dvh bg-[#F6F3EE] text-[#1D130D]">
            <Head title={`Invoice ${invoice?.invoice_number || ''}`} />

            {/* Header Ringkas & Bersih */}
            <header className="border-b border-[#E7DED4] bg-white/95 backdrop-blur-md print:hidden">
                <div className="mx-auto flex h-[64px] max-w-[780px] items-center justify-between px-4 sm:px-6">
                    <Link href="/" className="inline-flex items-center focus:outline-none">
                        <BrandLogo size={25} textClassName="text-[18px]" />
                    </Link>
                    <Link
                        href={user ? '/dashboard' : '/'}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-semibold text-[#5E4A3A] transition hover:bg-[#F5EFE8] hover:text-[#1D130D]"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>{user ? 'Dashboard' : 'Beranda'}</span>
                    </Link>
                </div>
            </header>

            <main className="mx-auto max-w-[780px] px-4 py-7 sm:px-6 sm:py-10">
                {/* SATU DOKUMEN INVOICE & KONFIRMASI UTUH */}
                <article className="overflow-hidden rounded-[22px] border border-[#E5DBD0] bg-white shadow-[0_18px_48px_-18px_rgba(29,19,13,0.14)]">
                    {/* 1. Banner Status Eksekutif */}
                    <div
                        className={`px-6 py-6 text-white transition-colors duration-500 sm:px-8 sm:py-7 ${
                            isConfirmed ? 'bg-[#14532D]' : isRejected ? 'bg-[#7F1D1D]' : 'bg-[#1E140E]'
                        }`}
                    >
                        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                            <div className="min-w-0">
                                <div className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-1 text-[11.5px] font-bold tracking-wide text-white/95">
                                    {isWaiting ? (
                                        <span className="relative flex h-2 w-2" aria-hidden="true">
                                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FBBF24] opacity-80" />
                                            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#F59E0B]" />
                                        </span>
                                    ) : isConfirmed ? (
                                        <CheckCircle2 className="h-3.5 w-3.5 text-[#86EFAC]" aria-hidden="true" />
                                    ) : (
                                        <XCircle className="h-3.5 w-3.5 text-[#FCA5A5]" aria-hidden="true" />
                                    )}
                                    <span>
                                        {isConfirmed
                                            ? 'LUNAS · PAKET AKTIF'
                                            : isRejected
                                              ? 'PERLU TINDAK LANJUT'
                                              : 'PEMERIKSAAN PEMBAYARAN'}
                                    </span>
                                </div>

                                <h1 className="mt-3 text-[22px] leading-snug font-extrabold tracking-tight text-white sm:text-[25px]">
                                    {isConfirmed
                                        ? `Paket KasirKopi ${invoice.plan_name} Sudah Aktif`
                                        : isRejected
                                          ? 'Pembayaran Belum Dapat Dikonfirmasi'
                                          : 'Pembayaran Anda Sedang Diperiksa'}
                                </h1>

                                <p className="mt-1.5 text-[13.5px] leading-relaxed text-white/78">
                                    {isConfirmed
                                        ? live.needs_account_setup
                                            ? 'Pembayaran telah diterima. Buat kata sandi akun Anda sekarang untuk mulai menggunakan KasirKopi.'
                                            : 'Pembayaran telah diterima dan paket outlet Anda sudah aktif digunakan.'
                                        : isRejected
                                          ? 'Mohon periksa catatan di bawah ini lalu unggah ulang bukti transfer yang sesuai.'
                                          : 'Bukti transfer sudah kami terima. Halaman ini akan diperbarui otomatis begitu selesai diperiksa.'}
                                </p>
                            </div>

                            <div className="shrink-0 sm:text-right">
                                <div className="text-[11px] font-bold tracking-[0.08em] text-white/60 uppercase">
                                    Total Pembayaran
                                </div>
                                <div className="mt-0.5 text-[28px] leading-none font-extrabold tracking-tight tabular-nums text-white">
                                    {formatRupiah(invoice.total_amount)}
                                </div>
                                <button
                                    type="button"
                                    onClick={handleCopyInvoice}
                                    className="compact-control mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-[12px] font-semibold tabular-nums text-white/90 transition hover:bg-white/18 print:hidden"
                                    title="Salin nomor invoice"
                                >
                                    <span>{invoice.invoice_number}</span>
                                    <Copy className="h-3 w-3 opacity-80" aria-hidden="true" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* 2. Progress Bar Horizontal 3 Tahap */}
                    <div className="border-b border-[#EFE7DD] bg-[#FCF9F5] px-6 py-4 sm:px-8">
                        <ol className="grid grid-cols-3 gap-2 text-[12px]">
                            {[
                                { label: 'Bukti Diterima', state: 'done' },
                                {
                                    label: isRejected ? 'Perlu Perbaikan' : 'Pemeriksaan',
                                    state: isConfirmed ? 'done' : isRejected ? 'error' : 'active',
                                },
                                { label: 'Paket Aktif', state: isConfirmed ? 'done' : 'pending' },
                            ].map((step, index) => (
                                <li key={step.label} className="flex items-center gap-2">
                                    <span
                                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold ${
                                            step.state === 'done'
                                                ? 'bg-[#15803D] text-white'
                                                : step.state === 'error'
                                                  ? 'bg-[#DC2626] text-white'
                                                  : step.state === 'active'
                                                    ? 'bg-[#7C4D25] text-white'
                                                    : 'border border-[#D5C7B6] bg-white text-[#9B897A]'
                                        }`}
                                    >
                                        {step.state === 'done' ? (
                                            <Check className="h-3 w-3" aria-hidden="true" />
                                        ) : step.state === 'error' ? (
                                            <X className="h-3 w-3" aria-hidden="true" />
                                        ) : (
                                            index + 1
                                        )}
                                    </span>
                                    <span
                                        className={`truncate font-bold ${
                                            step.state === 'pending' ? 'text-[#9B897A]' : 'text-[#1D130D]'
                                        }`}
                                    >
                                        {step.label}
                                    </span>
                                </li>
                            ))}
                        </ol>
                    </div>

                    {/* 3. Panel Aksi & Status Langsung (Otomatis Berubah Saat Dikonfirmasi) */}
                    <div className="border-b border-[#EFE7DD] px-6 py-5 sm:px-8">
                        {isConfirmed ? (
                            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 sm:flex-row sm:items-center sm:p-5">
                                <div className="flex items-start gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#15803D] text-white">
                                        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                                    </div>
                                    <div>
                                        <div className="text-[14.5px] font-extrabold text-[#14532D]">
                                            {live.needs_account_setup
                                                ? 'Langkah Terakhir: Buat Password Akun Anda'
                                                : 'Akun & Paket Anda Siap Digunakan'}
                                        </div>
                                        <p className="mt-0.5 text-[13px] leading-relaxed text-[#166534]">
                                            {live.needs_account_setup
                                                ? `Tautan aktivasi juga dikirim ke ${invoice.email}. Anda bisa langsung membuat password sekarang.`
                                                : `Konfirmasi aktivasi telah dikirim ke ${invoice.email}. Silakan masuk untuk mulai bertransaksi.`}
                                        </p>
                                    </div>
                                </div>

                                {live.needs_account_setup && live.activation_url ? (
                                    <a
                                        href={live.activation_url}
                                        className="inline-flex h-[46px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#15803D] px-5 text-[13.5px] font-extrabold text-white shadow-sm transition hover:bg-[#166534] sm:w-auto"
                                    >
                                        <span>Buat Password &amp; Masuk</span>
                                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                    </a>
                                ) : (
                                    <Link
                                        href={user ? '/dashboard' : '/masuk'}
                                        className="inline-flex h-[46px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#15803D] px-5 text-[13.5px] font-extrabold text-white shadow-sm transition hover:bg-[#166534] sm:w-auto"
                                    >
                                        <span>{user ? 'Buka Dashboard' : 'Masuk ke Akun'}</span>
                                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                    </Link>
                                )}
                            </div>
                        ) : isRejected ? (
                            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 sm:flex-row sm:items-center sm:p-5">
                                <div className="flex items-start gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DC2626] text-white">
                                        <XCircle className="h-5 w-5" aria-hidden="true" />
                                    </div>
                                    <div>
                                        <div className="text-[14px] font-extrabold text-[#991B1B]">
                                            Catatan Pemeriksaan
                                        </div>
                                        <p className="mt-0.5 text-[13px] font-medium text-[#7F1D1D]">
                                            {live.rejection_reason ||
                                                'Bukti transfer belum sesuai dengan nominal atau rekening tujuan.'}
                                        </p>
                                    </div>
                                </div>

                                <Link
                                    href={`/paket/bayar?paket=${invoice.plan}&periode=${invoice.billing_cycle || 'monthly'}`}
                                    className="inline-flex h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#B91C1C] px-5 text-[13.5px] font-bold text-white transition hover:bg-[#991B1B] sm:w-auto"
                                >
                                    <span>Unggah Ulang Bukti</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            </div>
                        ) : (
                            <div className="flex items-start gap-3.5 rounded-2xl border border-[#E8DACC] bg-[#FAF6F0] p-4">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#7C4D25] shadow-2xs">
                                    <Mail className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <div className="text-[13px] leading-relaxed text-[#5E4A3A]">
                                    <span className="font-bold text-[#1D130D]">
                                        Pembaruan otomatis aktif — Anda tidak perlu me-refresh halaman.
                                    </span>{' '}
                                    Begitu pembayaran selesai diperiksa, tombol masuk akan langsung muncul di sini dan
                                    dikirim ke <strong className="font-bold text-[#1D130D]">{invoice.email}</strong>.
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 4. Badan Invoice: 2 Kolom Meta + Tabel Layanan Resmi */}
                    <div className="px-6 py-6 sm:px-8">
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                            {/* Pemesan & Usaha */}
                            <div>
                                <div className="text-[11px] font-bold tracking-[0.08em] text-[#8B7665] uppercase">
                                    Ditagihkan Kepada
                                </div>
                                <div className="mt-2 text-[15px] font-extrabold text-[#1D130D]">
                                    {invoice.owner_name}
                                </div>
                                <div className="mt-0.5 text-[13.5px] font-semibold text-[#7C4D25]">
                                    {invoice.outlet_name}
                                </div>
                                <div className="mt-2 space-y-0.5 text-[13px] text-[#624E3E]">
                                    <div>{invoice.email}</div>
                                    {invoice.buyer_phone && <div className="tabular-nums">{invoice.buyer_phone}</div>}
                                </div>
                            </div>

                            {/* Metode & Lampiran Bukti */}
                            <div className="sm:border-l sm:border-[#F0E8DF] sm:pl-6">
                                <div className="text-[11px] font-bold tracking-[0.08em] text-[#8B7665] uppercase">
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
                                    <span className="text-[14px] font-bold tabular-nums text-[#1D130D]">
                                        {invoice.channel_number}
                                    </span>
                                </div>
                                {invoice.channel_account_name && (
                                    <div className="mt-0.5 text-[12.5px] text-[#624E3E]">
                                        a.n. {invoice.channel_account_name}
                                    </div>
                                )}
                                <div className="mt-1.5 text-[12.5px] tabular-nums text-[#8B7665]">
                                    Dikirim {invoice.created_at_label}
                                </div>

                                {invoice.proof_image_url && (
                                    <button
                                        type="button"
                                        onClick={() => setProofModalOpen(true)}
                                        className="compact-control mt-3 inline-flex items-center gap-2.5 rounded-xl border border-[#E3D6C7] bg-[#FCF9F5] p-1.5 pr-3 text-left transition hover:border-[#7C4D25] hover:bg-[#F7EFE5] print:hidden"
                                    >
                                        <img
                                            src={invoice.proof_image_url}
                                            alt="Pratinjau bukti transfer"
                                            className="h-9 w-9 rounded-lg border border-[#EAE0D5] bg-white object-cover"
                                        />
                                        <div>
                                            <div className="flex items-center gap-1 text-[12px] font-bold text-[#1D130D]">
                                                <Eye className="h-3.5 w-3.5 text-[#7C4D25]" aria-hidden="true" />
                                                <span>Lihat Bukti Transfer</span>
                                            </div>
                                            <div className="text-[11px] text-[#8B7665]">Klik untuk memperbesar</div>
                                        </div>
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Tabel Rincian Layanan */}
                        <div className="mt-7 overflow-hidden rounded-2xl border border-[#ECE3D9]">
                            <div className="grid grid-cols-12 border-b border-[#ECE3D9] bg-[#FAF7F2] px-4 py-2.5 text-[11px] font-bold tracking-[0.06em] text-[#7A6453] uppercase">
                                <div className="col-span-7 sm:col-span-8">Rincian Layanan</div>
                                <div className="col-span-5 text-right sm:col-span-4">Nominal</div>
                            </div>

                            <div className="divide-y divide-[#F3ECE4] px-4 text-[13.5px]">
                                <div className="grid grid-cols-12 items-center gap-2 py-3.5">
                                    <div className="col-span-7 sm:col-span-8">
                                        <div className="font-bold text-[#1D130D]">
                                            Langganan KasirKopi {invoice.plan_name}
                                        </div>
                                        <div className="text-[12px] text-[#7A6453]">{invoice.cycle_label}</div>
                                    </div>
                                    <div className="col-span-5 text-right sm:col-span-4">
                                        {discountAmount > 0 && (
                                            <div className="text-[11.5px] line-through tabular-nums text-[#9B897A]">
                                                {formatRupiah(invoice.normal_amount)}
                                            </div>
                                        )}
                                        <div className="font-bold tabular-nums text-[#1D130D]">
                                            {formatRupiah(invoice.base_amount)}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-12 items-center gap-2 py-3">
                                    <div className="col-span-7 text-[#624E3E] sm:col-span-8">Admin Fee</div>
                                    <div className="col-span-5 text-right font-semibold tabular-nums text-[#7C4D25] sm:col-span-4">
                                        +{formatRupiah(invoice.unique_code)}
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-baseline justify-between border-t border-[#E6DACB] bg-[#FAF6F0] px-4 py-3.5">
                                <span className="text-[13.5px] font-extrabold text-[#1D130D]">Total Pembayaran</span>
                                <span className="text-[20px] font-extrabold tracking-tight tabular-nums text-[#1D130D]">
                                    {formatRupiah(invoice.total_amount)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* 5. Footer Aksi Halus */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE7DD] bg-[#FCFBF9] px-6 py-4 sm:px-8 print:hidden">
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="compact-control inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DFD2C4] bg-white px-4 text-[13px] font-bold text-[#4A3222] transition hover:bg-[#F5EFE8]"
                        >
                            <Printer className="h-4 w-4" aria-hidden="true" />
                            <span>Cetak Invoice</span>
                        </button>

                        <div className="flex items-center gap-3">
                            {isWaiting && (
                                <Link
                                    href={user ? '/dashboard' : '/masuk'}
                                    className="text-[13px] font-semibold text-[#6E5847] transition hover:text-[#1D130D]"
                                >
                                    {user ? 'Ke Dashboard' : 'Sudah punya akun? Masuk'}
                                </Link>
                            )}
                            <Link
                                href="/"
                                className="inline-flex h-10 items-center justify-center rounded-xl border border-[#DFD2C4] bg-white px-4 text-[13px] font-bold text-[#4A3222] transition hover:bg-[#F5EFE8]"
                            >
                                Kembali ke Beranda
                            </Link>
                        </div>
                    </div>
                </article>
            </main>

            {/* Lightbox Pratinjau Bukti Pembayaran */}
            {proofModalOpen && invoice.proof_image_url && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
                    onClick={() => setProofModalOpen(false)}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Bukti pembayaran"
                >
                    <div
                        className="relative max-h-[90dvh] w-full max-w-[540px] overflow-hidden rounded-2xl bg-white p-3 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="mb-2 flex items-center justify-between px-1">
                            <span className="text-[13px] font-bold text-[#1D130D]">
                                Bukti Pembayaran · {invoice.invoice_number}
                            </span>
                            <button
                                type="button"
                                onClick={() => setProofModalOpen(false)}
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#5E4A3A] hover:bg-[#F5EFE8]"
                                aria-label="Tutup pratinjau"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>
                        <img
                            src={invoice.proof_image_url}
                            alt="Bukti pembayaran lengkap"
                            className="mx-auto max-h-[76dvh] w-auto rounded-xl object-contain"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
