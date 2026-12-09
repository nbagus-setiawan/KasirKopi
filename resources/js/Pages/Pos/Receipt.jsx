import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Check,
    CheckCircle2,
    CreditCard,
    Download,
    Plus,
    Printer,
    ReceiptText,
    Share2,
    UtensilsCrossed,
    Wallet,
} from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import { formatOrderType, formatPaymentMethod, formatRupiah } from '../../utils/format';
import { generateReceiptPngBlob, triggerDownloadBlob } from '../../utils/receiptImage';
import { kasirSwal, kasirToast } from '../../utils/swal';

function ThermalTearEdge({ flip = false }) {
    return (
        <svg
            viewBox="0 0 300 10"
            preserveAspectRatio="none"
            className={`thermal-tear-edge block h-[9px] w-full ${flip ? 'rotate-180' : ''}`}
            aria-hidden="true"
        >
            <polygon
                fill="#FFFFFF"
                points="0,10 8,0 16,10 24,0 32,10 40,0 48,10 56,0 64,10 72,0 80,10 88,0 96,10 104,0 112,10 120,0 128,10 136,0 144,10 152,0 160,10 168,0 176,10 184,0 192,10 200,0 208,10 216,0 224,10 232,0 240,10 248,0 256,10 264,0 272,10 280,0 288,10 296,0 300,10"
            />
        </svg>
    );
}

export default function Receipt({ receipt }) {
    const [sharingImage, setSharingImage] = useState(false);
    const [downloadingImage, setDownloadingImage] = useState(false);
    const [downloaded, setDownloaded] = useState(false);

    const isVoid = receipt.status === 'void';
    const isUnpaid = receipt.status === 'unpaid';
    const isDebt = receipt.payment_method === 'debt';
    const totalQty = receipt.items.reduce((sum, item) => sum + item.qty, 0);
    const pngFileName = `Struk-${receipt.invoice_number}.png`;

    const handlePrint = () => {
        window.print();
    };

    const handleShareWhatsApp = async () => {
        if (sharingImage) {
            return;
        }

        setSharingImage(true);
        try {
            const blob = await generateReceiptPngBlob(receipt);
            const file = new File([blob], pngFileName, { type: 'image/png' });

            // HP / Tablet yang mendukung bagikan berkas gambar langsung ke WhatsApp
            if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
                try {
                    await navigator.share({
                        title: `Struk ${receipt.invoice_number}`,
                        files: [file],
                    });
                    return;
                } catch (err) {
                    if (err?.name === 'AbortError') {
                        return;
                    }
                }
            }

            // Laptop / Desktop: langsung salin gambar PNG (tanpa unduh) lalu buka WhatsApp Web
            let copiedImage = false;
            if (navigator.clipboard && typeof window.ClipboardItem !== 'undefined') {
                try {
                    await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
                    copiedImage = true;
                } catch {
                    copiedImage = false;
                }
            }

            if (copiedImage) {
                const waWindow = window.open('https://web.whatsapp.com/', '_blank', 'noopener,noreferrer');

                if (waWindow) {
                    kasirToast.fire({
                        icon: 'success',
                        iconColor: '#15803D',
                        title: 'Gambar struk disalin. Tekan Ctrl + V di chat WhatsApp.',
                        timer: 4500,
                    });
                    return;
                }

                const result = await kasirSwal.fire({
                    icon: 'success',
                    title: 'Gambar Struk Siap Dikirim',
                    html: 'Gambar struk sudah disalin. Buka WhatsApp Web lalu tekan <strong>Ctrl + V</strong> di chat pelanggan untuk langsung mengirim.',
                    showCancelButton: true,
                    confirmButtonText: 'Buka WhatsApp Web',
                    cancelButtonText: 'Tutup',
                });

                if (result.isConfirmed) {
                    window.open('https://web.whatsapp.com/', '_blank', 'noopener,noreferrer');
                }
                return;
            }

            // Fallback bila browser membatasi salin gambar (tetap tanpa unduh otomatis)
            await kasirSwal.fire({
                icon: 'info',
                title: 'Bagikan Langsung Tidak Didukung Browser Ini',
                text: 'Browser ini belum mendukung bagikan gambar langsung ke WhatsApp. Gunakan tombol Unduh Gambar Struk (PNG) lalu lampirkan di WhatsApp.',
                confirmButtonText: 'Mengerti',
            });
        } catch {
            kasirToast.fire({
                icon: 'error',
                iconColor: '#DC2626',
                title: 'Gagal menyiapkan gambar struk. Silakan coba lagi.',
            });
        } finally {
            setSharingImage(false);
        }
    };

    const handleDownloadImage = async () => {
        if (downloadingImage) {
            return;
        }

        setDownloadingImage(true);
        try {
            const blob = await generateReceiptPngBlob(receipt);
            triggerDownloadBlob(blob, pngFileName);
            setDownloaded(true);
            kasirToast.fire({
                icon: 'success',
                iconColor: '#15803D',
                title: 'Gambar struk PNG berhasil diunduh.',
            });
            setTimeout(() => setDownloaded(false), 2200);
        } catch {
            kasirToast.fire({
                icon: 'error',
                iconColor: '#DC2626',
                title: 'Gagal mengunduh gambar struk. Silakan coba lagi.',
            });
        } finally {
            setDownloadingImage(false);
        }
    };

    return (
        <AppLayout title="Struk Transaksi" breadcrumbLabel="Struk Transaksi">
            <Head title={`Struk ${receipt.invoice_number}`} />

            <div className="mx-auto max-w-[980px] space-y-5">
                {/* Baris Judul Ringkas (Disembunyikan Saat Cetak) */}
                <div className="no-print flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-[22px] font-extrabold tracking-tight text-[#1A110B]">
                            Struk Transaksi
                        </h1>
                        <p className="mt-0.5 text-[13px] font-medium text-[#7A6250] tabular-nums">
                            {receipt.invoice_number} · {receipt.date_time_label}
                        </p>
                    </div>

                    <Link
                        href="/kasir"
                        className="compact-control inline-flex h-[40px] items-center justify-center gap-1.5 self-start rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3222] shadow-2xs transition hover:bg-[#FAF6F0] sm:self-auto"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Kembali ke Layar Kasir</span>
                    </Link>
                </div>

                {/* Tata Letak 2 Kolom Seimbang: Kertas Struk Thermal 58 mm + Ringkasan & Aksi */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                    {/* Kolom Kiri (5 col): Panggung Kertas Struk Thermal 58 mm */}
                    <section className="flex flex-col items-center rounded-2xl border border-[#E5D9CA] bg-[#EDE6DC] px-4 py-6 sm:px-6 lg:col-span-5">
                        <div className="no-print mb-3 flex items-center gap-2 text-[11px] font-extrabold tracking-wider text-[#6E5644] uppercase">
                            <Printer className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            <span>Pratinjau Kertas Thermal 58 mm</span>
                        </div>

                        <div className="animate-pos-receipt w-full max-w-[300px] drop-shadow-[0_12px_24px_rgba(26,17,11,0.14)]">
                            <ThermalTearEdge />
                            <div className="receipt-58mm bg-white px-5 py-4 font-mono text-[11.5px] leading-relaxed text-[#111111]">
                                {/* Header Outlet & Logo Hitam Putih */}
                                <div className="text-center">
                                    {receipt.outlet.receipt_logo_url && (
                                        <img
                                            src={receipt.outlet.receipt_logo_url}
                                            alt={`Logo ${receipt.outlet.name}`}
                                            className="mx-auto mb-2.5 max-h-[54px] w-auto object-contain grayscale contrast-[1.45]"
                                        />
                                    )}
                                    <div className="text-[14.5px] font-extrabold tracking-wide text-[#000000] uppercase">
                                        {receipt.outlet.name}
                                    </div>
                                    {receipt.outlet.address && (
                                        <div className="mt-1 text-[10.5px] leading-snug text-[#222222]">
                                            {receipt.outlet.address}
                                        </div>
                                    )}
                                    {(isVoid || isUnpaid) && (
                                        <div className="mt-2 inline-block border border-[#111111] px-2 py-0.5 text-[10px] font-extrabold tracking-wide uppercase">
                                            {isVoid ? 'TRANSAKSI DIBATALKAN (VOID)' : 'BELUM LUNAS (KASBON)'}
                                        </div>
                                    )}
                                </div>

                                <div className="my-3 border-t border-dashed border-[#111111]/60" />

                                {/* Metadata Transaksi */}
                                <div className="space-y-0.5 text-[10.5px] tabular-nums">
                                    <div className="flex justify-between gap-2">
                                        <span>No</span>
                                        <span className="font-bold">{receipt.invoice_number}</span>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <span>Tgl</span>
                                        <span>{receipt.date_time_label}</span>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <span>Kasir</span>
                                        <span>{receipt.cashier_name}</span>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <span>Tipe</span>
                                        <span className="font-bold">{formatOrderType(receipt.order_type)}</span>
                                    </div>
                                </div>

                                <div className="my-3 border-t border-dashed border-[#111111]/60" />

                                {/* Daftar Item Pesanan */}
                                <div className="space-y-2 text-[11px] tabular-nums">
                                    {receipt.items.map((item) => (
                                        <div key={item.id}>
                                            <div className="font-bold text-[#000000]">{item.name}</div>
                                            <div className="flex justify-between gap-2">
                                                <span>
                                                    {item.qty} x {formatRupiah(item.price)}
                                                </span>
                                                <span className="font-bold">{formatRupiah(item.subtotal)}</span>
                                            </div>
                                            {item.notes && (
                                                <div className="text-[10px] italic text-[#333333]">* {item.notes}</div>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                <div className="my-3 border-t border-dashed border-[#111111]/60" />

                                {/* Rincian Total & Pembayaran */}
                                <div className="space-y-1 text-[11px] tabular-nums">
                                    {receipt.discount_amount > 0 && (
                                        <>
                                            <div className="flex justify-between">
                                                <span>Subtotal ({totalQty} item)</span>
                                                <span>{formatRupiah(receipt.subtotal_amount)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>
                                                    {receipt.discount_type === 'percent'
                                                        ? `Diskon (${receipt.discount_value}%)`
                                                        : 'Diskon'}
                                                </span>
                                                <span>-{formatRupiah(receipt.discount_amount)}</span>
                                            </div>
                                        </>
                                    )}

                                    <div className="mt-1.5 flex justify-between border-t border-[#111111] pt-1.5 text-[13.5px] font-extrabold text-[#000000]">
                                        <span>TOTAL</span>
                                        <span>{formatRupiah(receipt.total_amount)}</span>
                                    </div>

                                    <div className="flex justify-between pt-1 text-[10.5px]">
                                        <span>Metode</span>
                                        <span className="font-bold">{formatPaymentMethod(receipt.payment_method)}</span>
                                    </div>

                                    {receipt.payment_method === 'cash' && (
                                        <>
                                            <div className="flex justify-between text-[10.5px]">
                                                <span>Tunai</span>
                                                <span>{formatRupiah(receipt.cash_received)}</span>
                                            </div>
                                            <div className="flex justify-between text-[10.5px] font-bold">
                                                <span>Kembalian</span>
                                                <span>{formatRupiah(receipt.change_amount)}</span>
                                            </div>
                                        </>
                                    )}

                                    {isDebt && (
                                        <>
                                            {receipt.customer_name && (
                                                <div className="flex justify-between text-[10.5px]">
                                                    <span>Pelanggan</span>
                                                    <span className="font-bold">{receipt.customer_name}</span>
                                                </div>
                                            )}
                                            {receipt.paid_amount > 0 && (
                                                <div className="flex justify-between text-[10.5px]">
                                                    <span>{isUnpaid ? 'DP Dibayar' : 'Dibayar'}</span>
                                                    <span>{formatRupiah(receipt.paid_amount)}</span>
                                                </div>
                                            )}
                                            {isUnpaid ? (
                                                <>
                                                    <div className="flex justify-between text-[10.5px] font-bold">
                                                        <span>Sisa Hutang</span>
                                                        <span>{formatRupiah(receipt.due_amount)}</span>
                                                    </div>
                                                    {receipt.debt_due_date_label && (
                                                        <div className="flex justify-between text-[10.5px]">
                                                            <span>Jatuh Tempo</span>
                                                            <span>{receipt.debt_due_date_label}</span>
                                                        </div>
                                                    )}
                                                </>
                                            ) : (
                                                receipt.debt_settled_at_label && (
                                                    <div className="flex justify-between text-[10.5px] font-bold">
                                                        <span>Pelunasan</span>
                                                        <span>
                                                            {receipt.debt_settled_method
                                                                ? formatPaymentMethod(receipt.debt_settled_method)
                                                                : 'Lunas'}
                                                        </span>
                                                    </div>
                                                )
                                            )}
                                        </>
                                    )}

                                    {(receipt.payment_method === 'transfer' ||
                                        receipt.debt_settled_method === 'transfer') &&
                                        receipt.payment_account_info && (
                                            <div className="pt-1 text-[10px] leading-snug text-[#222222]">
                                                Tujuan: {receipt.payment_account_info}
                                            </div>
                                        )}
                                </div>

                                <div className="my-3 border-t border-dashed border-[#111111]/60" />

                                {/* Footer Ucapan */}
                                <p className="text-center text-[10.5px] leading-snug whitespace-pre-line text-[#111111]">
                                    {receipt.outlet.receipt_footer || 'Terima kasih sudah berkunjung!'}
                                </p>
                                <div className="mt-2.5 text-center text-[9.5px] tracking-widest text-[#444444] uppercase">
                                    -- KasirKopi --
                                </div>
                            </div>
                            <ThermalTearEdge flip />
                        </div>
                    </section>

                    {/* Kolom Kanan (7 col): Ringkasan Transaksi & Aksi Cepat Kasir */}
                    <section className="no-print animate-pos-modal rounded-2xl border border-[#E5D9CA] bg-white p-6 shadow-2xs lg:col-span-7">
                        {/* Status Pembayaran */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6DC] pb-4">
                            <div>
                                {isVoid ? (
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEE2E2] px-3 py-1 text-[12px] font-extrabold text-[#B91C1C]">
                                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Transaksi Dibatalkan ({receipt.voided_by_name || 'Pemilik'})</span>
                                    </span>
                                ) : isUnpaid ? (
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-[12px] font-extrabold text-[#B45309]">
                                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Kasbon Tercatat · Belum Lunas</span>
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-[12px] font-extrabold text-[#15803D]">
                                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Pembayaran Berhasil Dicatat</span>
                                    </span>
                                )}
                                <h2 className="mt-2.5 text-[21px] font-extrabold tracking-tight text-[#1A110B]">
                                    {isVoid
                                        ? 'Struk Transaksi Dibatalkan'
                                        : isUnpaid
                                          ? 'Nota Kasbon Siap Dibagikan'
                                          : 'Struk Siap Dicetak & Dibagikan'}
                                </h2>
                                <p className="mt-0.5 text-[13px] text-[#7A6250]">
                                    {totalQty} item · Dilayani oleh{' '}
                                    <strong className="font-bold text-[#3D271A]">{receipt.cashier_name}</strong>
                                </p>
                            </div>
                        </div>

                        {/* Ringkasan Nominal & Pembayaran */}
                        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-4">
                                <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                    <CreditCard className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                    <span>Total Tagihan</span>
                                </div>
                                <div className="mt-1.5 text-[24px] font-extrabold tracking-tight tabular-nums text-[#1A110B]">
                                    {formatRupiah(receipt.total_amount)}
                                </div>
                                <div className="mt-1 flex items-center gap-1.5 text-[12px] font-semibold text-[#6E5644]">
                                    <UtensilsCrossed className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                    <span>
                                        {formatPaymentMethod(receipt.payment_method)} ·{' '}
                                        {formatOrderType(receipt.order_type)}
                                    </span>
                                </div>
                            </div>

                            {isDebt ? (
                                <div
                                    className={`rounded-xl border p-4 ${
                                        isUnpaid
                                            ? 'border-[#F3D19C] bg-[#FFF8EB]'
                                            : 'border-[#BBF7D0] bg-[#F0FDF4]'
                                    }`}
                                >
                                    <div
                                        className={`flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider uppercase ${
                                            isUnpaid ? 'text-[#B45309]' : 'text-[#15803D]'
                                        }`}
                                    >
                                        <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>{isUnpaid ? 'Sisa Hutang Pelanggan' : 'Kasbon Sudah Lunas'}</span>
                                    </div>
                                    <div
                                        className={`mt-1.5 text-[24px] font-extrabold tracking-tight tabular-nums ${
                                            isUnpaid ? 'text-[#92400E]' : 'text-[#15803D]'
                                        }`}
                                    >
                                        {isUnpaid ? formatRupiah(receipt.due_amount) : 'Lunas'}
                                    </div>
                                    <div className="mt-1 text-[12px] font-semibold text-[#5C4433]">
                                        {receipt.customer_name}
                                        {receipt.debt_due_date_label && isUnpaid
                                            ? ` · Tempo ${receipt.debt_due_date_label}`
                                            : receipt.debt_settled_at_label
                                              ? ` · Dilunasi ${receipt.debt_settled_at_label}`
                                              : ''}
                                    </div>
                                </div>
                            ) : receipt.payment_method === 'cash' ? (
                                <div
                                    className={`rounded-xl border p-4 ${
                                        isVoid
                                            ? 'border-[#EFE6DC] bg-[#FCF9F5]'
                                            : 'border-[#BBF7D0] bg-[#F0FDF4]'
                                    }`}
                                >
                                    <div
                                        className={`flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider uppercase ${
                                            isVoid ? 'text-[#856D5B]' : 'text-[#15803D]'
                                        }`}
                                    >
                                        <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Kembalian Tunai</span>
                                    </div>
                                    <div
                                        className={`mt-1.5 text-[24px] font-extrabold tracking-tight tabular-nums ${
                                            isVoid ? 'text-[#7A6250]' : 'text-[#15803D]'
                                        }`}
                                    >
                                        {receipt.change_amount > 0 ? formatRupiah(receipt.change_amount) : 'Uang Pas'}
                                    </div>
                                    <div className="mt-1 text-[12px] font-semibold text-[#4E6B57] tabular-nums">
                                        Uang diterima {formatRupiah(receipt.cash_received)}
                                    </div>
                                </div>
                            ) : (
                                <div className="rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-4">
                                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                        <Wallet className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                        <span>Detail Non-Tunai</span>
                                    </div>
                                    <div className="mt-1.5 text-[15px] font-extrabold text-[#1A110B]">
                                        {formatPaymentMethod(receipt.payment_method)}
                                    </div>
                                    <div className="mt-1 text-[12px] font-medium text-[#6E5644]">
                                        {receipt.payment_account_info || 'Pembayaran non-tunai telah dikonfirmasi'}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Tombol Aksi Cetak & Bagikan Gambar PNG */}
                        <div className="mt-5 space-y-2.5">
                            <button
                                type="button"
                                onClick={handlePrint}
                                className="flex h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] text-[14.5px] font-extrabold text-white shadow-[0_6px_18px_rgba(139,90,43,0.22)] transition-all duration-200 hover:from-[#8B5A2B] hover:to-[#6F451E] active:scale-[0.99]"
                            >
                                <Printer className="h-4 w-4" aria-hidden="true" />
                                <span>Cetak Struk Thermal (58 mm)</span>
                            </button>

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                <button
                                    type="button"
                                    disabled={sharingImage}
                                    onClick={handleShareWhatsApp}
                                    className="flex h-[46px] items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 text-[13.5px] font-extrabold text-white shadow-2xs transition-all duration-200 hover:bg-[#15803D] active:scale-[0.99] disabled:cursor-wait disabled:opacity-65"
                                >
                                    <Share2 className="h-4 w-4" aria-hidden="true" />
                                    <span>
                                        {sharingImage ? 'Menyiapkan Gambar...' : 'Bagikan Struk ke WhatsApp'}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    disabled={downloadingImage}
                                    onClick={handleDownloadImage}
                                    className="flex h-[46px] items-center justify-center gap-2 rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-4 text-[13.5px] font-bold text-[#3D271A] transition hover:border-[#C7A27E] hover:bg-[#F5ECE1] active:scale-[0.99] disabled:cursor-wait disabled:opacity-65"
                                >
                                    {downloaded ? (
                                        <>
                                            <Check className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                                            <span className="text-[#15803D]">Gambar PNG Diunduh</span>
                                        </>
                                    ) : (
                                        <>
                                            <Download className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                            <span>
                                                {downloadingImage ? 'Mengunduh...' : 'Unduh Gambar Struk (PNG)'}
                                            </span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Navigasi Cepat Transaksi Selanjutnya */}
                        <div className="mt-6 flex flex-col gap-2.5 border-t border-[#EFE6DC] pt-5 sm:flex-row">
                            <Link
                                href="/kasir"
                                className="touch-target flex h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border-2 border-[#8B5A2B] bg-[#FAF4EC] px-4 text-[14px] font-extrabold text-[#6F451E] transition-all duration-200 hover:bg-[#8B5A2B] hover:text-white active:scale-[0.99]"
                            >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                <span>Transaksi Baru</span>
                            </Link>

                            <Link
                                href="/riwayat"
                                className="touch-target flex h-[48px] items-center justify-center gap-2 rounded-xl border border-[#DFD1C2] bg-white px-5 text-[13.5px] font-bold text-[#4A3222] transition hover:bg-[#FAF6F0]"
                            >
                                <ReceiptText className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                <span>Riwayat Transaksi</span>
                            </Link>
                        </div>
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
