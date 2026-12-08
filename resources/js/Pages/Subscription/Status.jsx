import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Check,
    CheckCircle2,
    Clock,
    Copy,
    FileCheck2,
    Mail,
    RefreshCw,
    XCircle,
} from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import { formatRupiah } from '../../utils/format';
import { kasirToast } from '../../utils/swal';

export default function SubscriptionStatus({ invoice }) {
    const { auth } = usePage().props;
    const user = auth?.user;
    const [refreshing, setRefreshing] = useState(false);

    const isConfirmed = invoice?.status === 'confirmed';
    const isRejected = invoice?.status === 'rejected';
    const isWaiting = !isConfirmed && !isRejected;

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

    const handleRefreshStatus = () => {
        setRefreshing(true);
        router.reload({
            only: ['invoice'],
            preserveScroll: true,
            onFinish: () => {
                setRefreshing(false);
                kasirToast.fire({
                    icon: 'info',
                    title: 'Status tagihan telah diperbarui',
                });
            },
        });
    };

    const timelineSteps = [
        {
            title: 'Bukti pembayaran diterima',
            desc: `Tercatat pada ${invoice.created_at_label}`,
            state: 'done',
        },
        {
            title: isRejected
                ? 'Pengecekan memerlukan perbaikan'
                : isConfirmed
                  ? 'Pembayaran telah dikonfirmasi'
                  : 'Pengecekan pembayaran',
            desc: isRejected
                ? invoice.rejection_reason || 'Bukti pembayaran belum sesuai dengan tagihan.'
                : isConfirmed
                  ? 'Dana pembayaran sesuai dan tagihan dinyatakan lunas.'
                  : 'Tim kami sedang memastikan kesesuaian nominal transfer Anda.',
            state: isConfirmed ? 'done' : isRejected ? 'error' : 'active',
        },
        {
            title: 'Aktivasi paket & notifikasi email',
            desc: isConfirmed
                ? `Email aktivasi dan tautan masuk telah dikirim ke ${invoice.email}.`
                : `Notifikasi aktivasi beserta tautan masuk akan dikirim otomatis ke ${invoice.email}.`,
            state: isConfirmed ? 'done' : 'pending',
        },
    ];

    return (
        <div className="min-h-dvh bg-[#F6F4F0] text-[#1D130D]">
            <Head title={`Konfirmasi Tagihan ${invoice?.invoice_number || ''}`} />

            {/* Header 3 Langkah Seragam dengan Halaman Checkout */}
            <header className="sticky top-0 z-30 border-b border-[#E6DDD3] bg-white/95 backdrop-blur-md">
                <div className="mx-auto flex h-[68px] max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6">
                    <Link href="/" className="inline-flex shrink-0 items-center focus:outline-none">
                        <BrandLogo size={25} textClassName="text-[18px]" />
                    </Link>

                    <ol className="hidden items-center gap-3 text-[13px] md:flex" aria-label="Tahapan pembayaran">
                        {[
                            { num: 1, label: 'Identitas Pembeli', state: 'done' },
                            { num: 2, label: 'Transfer & Bukti', state: 'done' },
                            {
                                num: 3,
                                label: 'Konfirmasi',
                                state: isConfirmed ? 'done' : isRejected ? 'error' : 'active',
                            },
                        ].map((item, idx) => (
                            <li key={item.num} className="flex items-center gap-3">
                                <div className="flex items-center gap-2">
                                    <span
                                        className={`flex h-6 w-6 items-center justify-center rounded-full text-[11.5px] font-bold ${
                                            item.state === 'done'
                                                ? 'bg-[#15803D] text-white'
                                                : item.state === 'error'
                                                  ? 'bg-[#DC2626] text-white'
                                                  : 'bg-[#7C4D25] text-white'
                                        }`}
                                    >
                                        {item.state === 'done' ? (
                                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                        ) : (
                                            item.num
                                        )}
                                    </span>
                                    <span className="font-semibold text-[#1D130D]">{item.label}</span>
                                </div>
                                {idx < 2 && <span className="h-px w-8 bg-[#DDD2C5]" aria-hidden="true" />}
                            </li>
                        ))}
                    </ol>

                    <Link
                        href={user ? '/dashboard' : '/'}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-semibold text-[#5E4A3A] transition hover:bg-[#F5EFE8] hover:text-[#1D130D]"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span className="hidden sm:inline">{user ? 'Dashboard' : 'Beranda'}</span>
                    </Link>
                </div>

                {/* Indikator Langkah Mobile */}
                <div className="flex items-center justify-center gap-2 border-t border-[#F0E8DF] bg-[#FCFBF9] px-4 py-2 text-[12px] font-semibold md:hidden">
                    <span className="text-[#15803D]">1. Identitas</span>
                    <span className="text-[#C9B9A7]">&rarr;</span>
                    <span className="text-[#15803D]">2. Transfer &amp; Bukti</span>
                    <span className="text-[#C9B9A7]">&rarr;</span>
                    <span className={isConfirmed ? 'text-[#15803D]' : isRejected ? 'text-[#DC2626]' : 'text-[#7C4D25]'}>
                        3. Konfirmasi
                    </span>
                </div>
            </header>

            <main className="mx-auto max-w-[1160px] px-4 py-7 sm:px-6 sm:py-10">
                <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-start">
                    {/* KOLOM KIRI (7 COL): STATUS UTAMA & RINCIAN INVOICE */}
                    <div className="space-y-5 lg:col-span-7">
                        {/* Kartu Status Pembayaran */}
                        <section className="overflow-hidden rounded-2xl border border-[#E6DDD3] bg-white shadow-[0_2px_12px_rgba(29,19,13,0.03)]">
                            <div className="border-b border-[#EFE7DD] bg-[#FCF9F5] p-6 sm:p-7">
                                <div className="flex flex-wrap items-start gap-4">
                                    <div
                                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                                            isConfirmed
                                                ? 'bg-[#DCFCE7] text-[#15803D]'
                                                : isRejected
                                                  ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                                  : 'bg-[#FEF3C7] text-[#B45309]'
                                        }`}
                                    >
                                        {isConfirmed ? (
                                            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                                        ) : isRejected ? (
                                            <XCircle className="h-6 w-6" aria-hidden="true" />
                                        ) : (
                                            <Clock className="h-6 w-6" aria-hidden="true" />
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <span
                                            className={`inline-flex items-center rounded-full px-3 py-0.5 text-[11.5px] font-extrabold ${
                                                isConfirmed
                                                    ? 'bg-[#DCFCE7] text-[#15803D]'
                                                    : isRejected
                                                      ? 'bg-[#FEE2E2] text-[#991B1B]'
                                                      : 'bg-[#FEF3C7] text-[#92400E]'
                                            }`}
                                        >
                                            {isConfirmed
                                                ? 'Paket Aktif'
                                                : isRejected
                                                  ? 'Perlu Tindak Lanjut'
                                                  : 'Sedang Diproses'}
                                        </span>

                                        <h1 className="mt-2.5 text-[22px] leading-snug font-extrabold tracking-tight text-[#1D130D] sm:text-[24px]">
                                            {isConfirmed
                                                ? `Paket KasirKopi ${invoice.plan_name} Anda Sudah Aktif`
                                                : isRejected
                                                  ? 'Pembayaran Belum Dapat Diproses'
                                                  : 'Terima Kasih, Pembayaran Anda Sedang Diproses'}
                                        </h1>

                                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#624E3E]">
                                            {isConfirmed
                                                ? 'Pembayaran telah kami terima dan paket langganan Anda sudah aktif. Anda dapat langsung masuk untuk mulai menggunakan layanan.'
                                                : isRejected
                                                  ? 'Bukti pembayaran untuk invoice ini belum sesuai. Mohon periksa catatan di bawah lalu unggah ulang bukti transfer yang benar.'
                                                  : `Bukti pembayaran untuk invoice ${invoice.invoice_number} telah kami terima. Pengecekan berlangsung singkat pada jam operasional.`}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="p-6 sm:px-7">
                                {isRejected ? (
                                    <div className="flex items-start gap-3.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4">
                                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" aria-hidden="true" />
                                        <div className="text-[13.5px] leading-relaxed text-[#7F1D1D]">
                                            <div className="font-bold text-[#991B1B]">Catatan Pengecekan</div>
                                            <p className="mt-0.5">
                                                {invoice.rejection_reason ||
                                                    'Bukti pembayaran belum sesuai dengan nominal atau rekening tujuan.'}
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex items-start gap-3.5 rounded-xl border border-[#E7D8C7] bg-[#FAF6F0] p-4">
                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#7C4D25] shadow-2xs">
                                            <Mail className="h-4 w-4" aria-hidden="true" />
                                        </div>
                                        <div className="text-[13px] leading-relaxed text-[#5E4A3A]">
                                            <div className="font-bold text-[#1D130D]">
                                                {isConfirmed
                                                    ? 'Konfirmasi Terkirim ke Email Anda'
                                                    : 'Aktivasi Dikirim ke Email Anda'}
                                            </div>
                                            <p className="mt-0.5">
                                                {isConfirmed ? (
                                                    <>
                                                        Pemberitahuan aktivasi beserta tautan masuk telah dikirim ke{' '}
                                                        <strong className="font-bold text-[#1D130D]">
                                                            {invoice.email}
                                                        </strong>
                                                        .
                                                    </>
                                                ) : (
                                                    <>
                                                        Setelah pembayaran selesai diproses, pemberitahuan aktivasi
                                                        beserta tautan masuk ke akun KasirKopi akan dikirim otomatis ke{' '}
                                                        <strong className="font-bold text-[#1D130D]">
                                                            {invoice.email}
                                                        </strong>
                                                        .
                                                    </>
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* Kartu Rincian Invoice Resmi */}
                        <section className="rounded-2xl border border-[#E6DDD3] bg-white p-6 shadow-[0_2px_12px_rgba(29,19,13,0.03)] sm:p-7">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE7DD] pb-4">
                                <div>
                                    <h2 className="text-[17px] font-extrabold tracking-tight text-[#1D130D]">
                                        Rincian Invoice
                                    </h2>
                                    <p className="mt-0.5 text-[12.5px] text-[#7A6453]">
                                        Simpan nomor invoice sebagai referensi transaksi langganan Anda.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleCopyInvoice}
                                    className="compact-control inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DECBB6] bg-[#FAF7F2] px-3 text-[12px] font-bold text-[#4A3222] transition hover:bg-[#F2E8DC]"
                                >
                                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Salin No. Invoice</span>
                                </button>
                            </div>

                            <dl className="mt-2 divide-y divide-[#F3ECE4] text-[13.5px]">
                                <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                    <dt className="text-[#7A6453]">No. Invoice</dt>
                                    <dd className="font-extrabold tabular-nums text-[#1D130D]">
                                        {invoice.invoice_number}
                                    </dd>
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                    <dt className="text-[#7A6453]">Nama Pemesan</dt>
                                    <dd className="font-semibold text-[#1D130D]">{invoice.owner_name}</dd>
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                    <dt className="text-[#7A6453]">Email</dt>
                                    <dd className="font-semibold text-[#1D130D]">{invoice.email}</dd>
                                </div>
                                {invoice.buyer_phone && (
                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-[#7A6453]">No. WhatsApp</dt>
                                        <dd className="font-semibold tabular-nums text-[#1D130D]">
                                            {invoice.buyer_phone}
                                        </dd>
                                    </div>
                                )}
                                <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                    <dt className="text-[#7A6453]">Nama Usaha</dt>
                                    <dd className="font-semibold text-[#1D130D]">{invoice.outlet_name}</dd>
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                    <dt className="text-[#7A6453]">Paket Langganan</dt>
                                    <dd className="font-bold text-[#1D130D]">
                                        KasirKopi {invoice.plan_name} · {invoice.cycle_label}
                                    </dd>
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                    <dt className="text-[#7A6453]">Metode Pembayaran</dt>
                                    <dd className="flex flex-col items-end text-right">
                                        <div className="flex items-center gap-2">
                                            {invoice.channel_logo && (
                                                <img
                                                    src={invoice.channel_logo}
                                                    alt={`Logo ${invoice.channel_label}`}
                                                    className="h-[18px] w-auto max-w-[78px] object-contain"
                                                />
                                            )}
                                            <span className="font-bold tabular-nums text-[#1D130D]">
                                                {invoice.channel_number}
                                            </span>
                                        </div>
                                        {invoice.channel_account_name && (
                                            <span className="mt-0.5 text-[12px] text-[#7A6453]">
                                                a.n. {invoice.channel_account_name}
                                            </span>
                                        )}
                                    </dd>
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                    <dt className="text-[#7A6453]">Tanggal Transaksi</dt>
                                    <dd className="font-medium tabular-nums text-[#4E3A2B]">
                                        {invoice.created_at_label}
                                    </dd>
                                </div>
                                <div className="flex flex-wrap items-baseline justify-between gap-2 pt-4 pb-1">
                                    <dt className="text-[14px] font-bold text-[#1D130D]">Total Pembayaran</dt>
                                    <dd className="text-[22px] font-extrabold tracking-tight tabular-nums text-[#7C4D25]">
                                        {formatRupiah(invoice.total_amount)}
                                    </dd>
                                </div>
                            </dl>
                        </section>
                    </div>

                    {/* KOLOM KANAN (5 COL): PROGRES AKTIVASI, BUKTI & AKSI */}
                    <aside className="space-y-5 lg:sticky lg:top-[92px] lg:col-span-5">
                        {/* Tahapan Aktivasi */}
                        <section className="rounded-2xl border border-[#E6DDD3] bg-white p-6 shadow-[0_2px_12px_rgba(29,19,13,0.03)]">
                            <h2 className="text-[15.5px] font-extrabold text-[#1D130D]">Tahapan Aktivasi</h2>

                            <ol className="mt-4 space-y-4">
                                {timelineSteps.map((item, idx) => (
                                    <li key={item.title} className="relative flex items-start gap-3">
                                        {idx < timelineSteps.length - 1 && (
                                            <span
                                                className="absolute top-6 left-[11px] h-[calc(100%+4px)] w-px bg-[#E8DED3]"
                                                aria-hidden="true"
                                            />
                                        )}
                                        <span
                                            className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                                                item.state === 'done'
                                                    ? 'bg-[#15803D] text-white'
                                                    : item.state === 'error'
                                                      ? 'bg-[#DC2626] text-white'
                                                      : item.state === 'active'
                                                        ? 'bg-[#7C4D25] text-white'
                                                        : 'border border-[#D8CBB9] bg-[#FAF7F2] text-[#8B7665]'
                                            }`}
                                        >
                                            {item.state === 'done' ? (
                                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                            ) : item.state === 'error' ? (
                                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                            ) : (
                                                idx + 1
                                            )}
                                        </span>
                                        <div className="min-w-0">
                                            <div className="text-[13.5px] font-bold text-[#1D130D]">{item.title}</div>
                                            <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#7A6453]">
                                                {item.desc}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </section>

                        {/* Lampiran Bukti Pembayaran */}
                        {invoice.proof_image_url && (
                            <section className="rounded-2xl border border-[#E6DDD3] bg-white p-5 shadow-[0_2px_12px_rgba(29,19,13,0.03)]">
                                <div className="mb-3 flex items-center gap-2 text-[13px] font-bold text-[#1D130D]">
                                    <FileCheck2 className="h-4 w-4 text-[#7C4D25]" aria-hidden="true" />
                                    <span>Bukti Pembayaran</span>
                                </div>
                                <div className="overflow-hidden rounded-xl border border-[#EFE7DD] bg-[#FCF9F5] p-2">
                                    <img
                                        src={invoice.proof_image_url}
                                        alt="Bukti pembayaran"
                                        className="mx-auto max-h-[210px] w-auto rounded-lg object-contain"
                                    />
                                </div>
                            </section>
                        )}

                        {/* Tombol Aksi Utama */}
                        <section className="rounded-2xl border border-[#E6DDD3] bg-white p-5 shadow-[0_2px_12px_rgba(29,19,13,0.03)]">
                            <div className="flex flex-col gap-2.5">
                                {isWaiting && (
                                    <button
                                        type="button"
                                        onClick={handleRefreshStatus}
                                        disabled={refreshing}
                                        className="inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#1D130D] px-5 text-[14px] font-bold text-white transition hover:bg-[#35241A] disabled:opacity-60"
                                    >
                                        <RefreshCw
                                            className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
                                            aria-hidden="true"
                                        />
                                        <span>{refreshing ? 'Memeriksa Status...' : 'Perbarui Status Tagihan'}</span>
                                    </button>
                                )}

                                <Link
                                    href={
                                        isRejected
                                            ? `/paket/bayar?paket=${invoice.plan}&periode=${invoice.billing_cycle || 'monthly'}`
                                            : user
                                              ? '/dashboard'
                                              : '/masuk'
                                    }
                                    className={`inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-xl px-5 text-[14px] font-bold transition ${
                                        isWaiting
                                            ? 'border border-[#D8C8B6] bg-[#FAF7F2] text-[#3A271B] hover:bg-[#F2EAE0]'
                                            : 'bg-[#7C4D25] text-white hover:bg-[#663E1C]'
                                    }`}
                                >
                                    <span>
                                        {isRejected
                                            ? 'Unggah Ulang Bukti Pembayaran'
                                            : user
                                              ? 'Buka Dashboard'
                                              : 'Masuk ke Akun'}
                                    </span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>

                                <Link
                                    href="/"
                                    className="inline-flex h-[44px] w-full items-center justify-center rounded-xl text-[13.5px] font-semibold text-[#6E5847] transition hover:bg-[#FAF6F1] hover:text-[#1D130D]"
                                >
                                    Kembali ke Beranda
                                </Link>
                            </div>
                        </section>
                    </aside>
                </div>
            </main>
        </div>
    );
}
