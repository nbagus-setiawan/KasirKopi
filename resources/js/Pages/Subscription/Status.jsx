import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, CheckCircle2, Clock, Home, Mail, ShieldCheck, XCircle } from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import { formatRupiah } from '../../utils/format';

export default function SubscriptionStatus({ invoice }) {
    const { auth } = usePage().props;
    const user = auth?.user;
    const isConfirmed = invoice?.status === 'confirmed';
    const isRejected = invoice?.status === 'rejected';

    return (
        <div className="min-h-dvh bg-[#FAF6F1] text-[#23140C]">
            <Head title={`Status Pembayaran ${invoice?.invoice_number || ''}`} />

            <header className="border-b border-[#EAE0D5] bg-white">
                <div className="mx-auto flex h-[66px] max-w-[920px] items-center justify-between px-4 sm:px-6">
                    <Link href="/" className="inline-flex items-center focus:outline-none">
                        <BrandLogo size={26} textClassName="text-[18.5px]" />
                    </Link>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#5E4A3A] hover:text-[#23140C]"
                    >
                        <Home className="h-4 w-4" aria-hidden="true" />
                        <span>Beranda</span>
                    </Link>
                </div>
            </header>

            <main className="mx-auto max-w-[680px] px-4 py-10 sm:px-6 sm:py-14">
                <div className="overflow-hidden rounded-[24px] border border-[#EAE0D5] bg-white shadow-[0_18px_45px_rgba(35,20,12,0.08)]">
                    {/* Bagian Status Utama */}
                    <div className="border-b border-[#EFE6DC] bg-[#FCF8F3] px-6 py-8 text-center sm:px-10">
                        <div
                            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
                                isConfirmed
                                    ? 'bg-[#DCFCE7] text-[#15803D]'
                                    : isRejected
                                      ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                      : 'bg-[#FEF3C7] text-[#B45309]'
                            }`}
                        >
                            {isConfirmed ? (
                                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                            ) : isRejected ? (
                                <XCircle className="h-7 w-7" aria-hidden="true" />
                            ) : (
                                <Clock className="h-7 w-7" aria-hidden="true" />
                            )}
                        </div>

                        <span
                            className={`mt-4 inline-block rounded-full px-3.5 py-1 text-[12px] font-extrabold ${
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
                                  ? 'Pembayaran Ditolak'
                                  : 'Menunggu Konfirmasi Admin'}
                        </span>

                        <h1 className="mt-3 text-[24px] leading-tight font-extrabold text-[#23140C] sm:text-[28px]">
                            {isConfirmed
                                ? `Paket ${invoice.plan_name} Berhasil Diaktifkan`
                                : isRejected
                                  ? 'Bukti Pembayaran Belum Dapat Dikonfirmasi'
                                  : 'Bukti Pembayaran Berhasil Dikirim'}
                        </h1>
                        <p className="mx-auto mt-2 max-w-[500px] text-[14.5px] leading-relaxed text-[#624E3E]">
                            {isConfirmed
                                ? 'Akun dan paket outlet Anda sudah aktif. Silakan masuk untuk mulai menggunakan seluruh fitur paket.'
                                : isRejected
                                  ? 'Silakan periksa alasan di bawah ini lalu unggah ulang bukti pembayaran yang sesuai.'
                                  : 'Tim admin sedang mencocokkan bukti transfer Anda dengan mutasi rekening tujuan.'}
                        </p>
                    </div>

                    {/* Kotak Pemberitahuan Email / Alasan Penolakan */}
                    <div className="px-6 py-6 sm:px-10">
                        {isRejected ? (
                            <div className="flex items-start gap-3.5 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#B91C1C] shadow-2xs">
                                    <XCircle className="h-5 w-5" aria-hidden="true" />
                                </div>
                                <div className="text-[13.5px] leading-relaxed text-[#7F1D1D]">
                                    <div className="font-extrabold text-[#991B1B]">Alasan Penolakan</div>
                                    <p className="mt-1 font-medium">
                                        {invoice.rejection_reason || 'Bukti transfer belum sesuai mutasi rekening.'}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-start gap-3.5 rounded-2xl border border-[#E5D3BF] bg-[#FAF4EC] p-4">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#8B5A2B] shadow-2xs">
                                    <Mail className="h-5 w-5" aria-hidden="true" />
                                </div>
                                <div className="text-[13.5px] leading-relaxed text-[#4E3A2B]">
                                    <div className="font-extrabold text-[#23140C]">Notifikasi Aktivasi via Email</div>
                                    <p className="mt-1">
                                        Begitu pembayaran dikonfirmasi, kami akan mengirim email ke{' '}
                                        <strong className="font-extrabold text-[#7A4B22]">{invoice.email}</strong> berisi pemberitahuan aktivasi berhasil dan tautan{' '}
                                        <strong className="font-bold text-[#23140C]">Silakan login di sini</strong>.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Rincian Tagihan */}
                        <dl className="mt-6 divide-y divide-[#F2E9DF] text-[13.5px]">
                            <div className="flex justify-between gap-4 py-3">
                                <dt className="text-[#7A6453]">Nomor Tagihan</dt>
                                <dd className="font-extrabold tabular-nums text-[#23140C]">{invoice.invoice_number}</dd>
                            </div>
                            <div className="flex justify-between gap-4 py-3">
                                <dt className="text-[#7A6453]">Pembeli</dt>
                                <dd className="font-bold text-[#23140C]">{invoice.owner_name}</dd>
                            </div>
                            {invoice.buyer_phone && (
                                <div className="flex justify-between gap-4 py-3">
                                    <dt className="text-[#7A6453]">WhatsApp Pembeli</dt>
                                    <dd className="font-semibold tabular-nums text-[#23140C]">{invoice.buyer_phone}</dd>
                                </div>
                            )}
                            <div className="flex justify-between gap-4 py-3">
                                <dt className="text-[#7A6453]">Kedai / Outlet</dt>
                                <dd className="font-bold text-[#23140C]">{invoice.outlet_name}</dd>
                            </div>
                            <div className="flex justify-between gap-4 py-3">
                                <dt className="text-[#7A6453]">Paket &amp; Periode</dt>
                                <dd className="font-bold text-[#23140C]">
                                    {invoice.plan_name} · {invoice.cycle_label}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between gap-4 py-3">
                                <dt className="text-[#7A6453]">Tujuan Transfer</dt>
                                <dd className="flex flex-wrap items-center justify-end gap-2 text-right font-bold text-[#23140C]">
                                    {invoice.channel_logo && (
                                        <img
                                            src={invoice.channel_logo}
                                            alt={`Logo ${invoice.channel_label}`}
                                            className="h-[18px] w-auto max-w-[78px] object-contain"
                                        />
                                    )}
                                    <span className="tabular-nums">
                                        {invoice.channel_logo
                                            ? invoice.channel_number
                                            : `${invoice.channel_label} (${invoice.channel_number})`}
                                    </span>
                                </dd>
                            </div>
                            <div className="flex justify-between gap-4 py-3">
                                <dt className="text-[#7A6453]">Nominal Transfer Persis</dt>
                                <dd className="text-[16px] font-extrabold tabular-nums text-[#8B5A2B]">
                                    {formatRupiah(invoice.total_amount)}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-4 py-3">
                                <dt className="text-[#7A6453]">Waktu Kirim</dt>
                                <dd className="font-medium text-[#4E3A2B]">{invoice.created_at_label}</dd>
                            </div>
                        </dl>

                        {invoice.proof_image_url && (
                            <div className="mt-5 rounded-xl border border-[#EAE0D5] bg-[#FCF9F5] p-4">
                                <div className="mb-2.5 flex items-center gap-1.5 text-[12px] font-bold text-[#6E5847]">
                                    <ShieldCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                                    <span>Bukti Transfer Terlampir</span>
                                </div>
                                <img
                                    src={invoice.proof_image_url}
                                    alt="Bukti pembayaran yang diunggah"
                                    className="mx-auto max-h-[220px] w-auto rounded-lg border border-[#EAE0D5] bg-white object-contain p-1"
                                />
                            </div>
                        )}

                        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                            <Link
                                href={
                                    isRejected
                                        ? `/paket/bayar?paket=${invoice.plan}&periode=${invoice.billing_cycle || 'monthly'}`
                                        : user
                                          ? '/dashboard'
                                          : '/masuk'
                                }
                                className="inline-flex h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#8B5A2B] px-5 text-[14px] font-bold text-white transition hover:bg-[#6F451E]"
                            >
                                <span>
                                    {isRejected
                                        ? 'Unggah Ulang Bukti Pembayaran'
                                        : user
                                          ? 'Kembali ke Dashboard'
                                          : 'Ke Halaman Masuk'}
                                </span>
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                            <Link
                                href="/"
                                className="inline-flex h-[46px] items-center justify-center rounded-xl border border-[#DECBB6] bg-[#FAF6F1] px-5 text-[14px] font-bold text-[#4A3222] hover:bg-[#F3E8DC]"
                            >
                                Kembali ke Beranda
                            </Link>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
