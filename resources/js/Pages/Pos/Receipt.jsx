import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    Check,
    CheckCircle2,
    CreditCard,
    Download,
    Eye,
    FileText,
    Phone,
    Plus,
    Printer,
    ReceiptText,
    Share2,
    Store,
    User,
    UtensilsCrossed,
    Wallet,
    X,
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

function normalizeWaPhone(rawPhone) {
    const digits = String(rawPhone || '').replace(/\D/g, '');
    if (!digits) {
        return '';
    }
    if (digits.startsWith('0')) {
        return `62${digits.slice(1)}`;
    }
    return digits;
}

export default function Receipt({ receipt }) {
    const [sharingImage, setSharingImage] = useState(false);
    const [downloadingImage, setDownloadingImage] = useState(false);
    const [downloaded, setDownloaded] = useState(false);
    const [waPhoneInput, setWaPhoneInput] = useState(receipt.customer_phone || receipt.member_phone || '');
    const [showDetails, setShowDetails] = useState(false);
    const [showSharePanel, setShowSharePanel] = useState(false);
    const [showThermalModal, setShowThermalModal] = useState(false);

    const isVoid = receipt.status === 'void';
    const isUnpaid = receipt.status === 'unpaid';
    const isDebt = receipt.payment_method === 'debt';
    const totalQty = receipt.items.reduce((sum, item) => sum + item.qty, 0);
    const pngFileName = `Struk-${receipt.invoice_number}.png`;

    const handlePrint = () => {
        window.print();
    };

    const getWhatsAppTargetUrl = () => {
        const waPhone = normalizeWaPhone(waPhoneInput);
        if (waPhone) {
            return `https://wa.me/${waPhone}`;
        }
        return 'https://web.whatsapp.com/';
    };

    // Dijamin TIDAK pernah memicu unduh otomatis — langsung bagikan PNG
    const handleShareWhatsApp = async () => {
        if (sharingImage) {
            return;
        }

        setSharingImage(true);
        try {
            const blob = await generateReceiptPngBlob(receipt);
            const file = new File([blob], pngFileName, { type: 'image/png' });

            // HP / Tablet: langsung lampirkan berkas gambar PNG ke menu bagikan WhatsApp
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

            // Laptop / Desktop: langsung salin gambar PNG (tanpa unduh file) lalu buka WhatsApp
            let copiedImage = false;
            if (navigator.clipboard && typeof window.ClipboardItem !== 'undefined') {
                try {
                    await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
                    copiedImage = true;
                } catch {
                    copiedImage = false;
                }
            }

            const targetUrl = getWhatsAppTargetUrl();

            if (copiedImage) {
                const waWindow = window.open(targetUrl, '_blank', 'noopener,noreferrer');

                if (waWindow) {
                    kasirToast.fire({
                        icon: 'success',
                        iconColor: '#15803D',
                        title: 'Gambar struk PNG disalin. Tekan Ctrl + V di chat WhatsApp.',
                        timer: 4500,
                    });
                    return;
                }

                const result = await kasirSwal.fire({
                    icon: 'success',
                    title: 'Gambar Struk Siap Dikirim',
                    html: 'Gambar struk PNG sudah disalin tanpa diunduh. Buka WhatsApp lalu tekan <strong>Ctrl + V</strong> di chat pelanggan untuk langsung mengirim.',
                    showCancelButton: true,
                    confirmButtonText: 'Buka WhatsApp',
                    cancelButtonText: 'Tutup',
                });

                if (result.isConfirmed) {
                    window.open(targetUrl, '_blank', 'noopener,noreferrer');
                }
                return;
            }

            // Fallback bila browser menolak salin gambar (tetap tanpa unduh otomatis)
            await kasirSwal.fire({
                icon: 'info',
                title: 'Bagikan Langsung Belum Didukung Browser Ini',
                text: 'Browser ini belum mengizinkan kirim gambar langsung. Gunakan tombol Unduh Gambar (PNG) lalu lampirkan di WhatsApp.',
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
        <AppLayout
            title="Struk Transaksi"
            breadcrumbLabel="Struk Transaksi"
            subtitle={`${receipt.invoice_number} · ${receipt.date_time_label}`}
            headerActions={
                <div className="no-print flex flex-wrap items-center gap-2">
                    <Link
                        href="/riwayat"
                        className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-3.5 text-[13px] font-bold text-[#4A3222] shadow-2xs transition hover:bg-[#FAF6F0]"
                    >
                        <ReceiptText className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                        <span>Riwayat</span>
                    </Link>
                    <Link
                        href="/kasir"
                        className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-4 text-[13px] font-extrabold text-white shadow-xs transition hover:from-[#8B5A2B] hover:to-[#6F451E]"
                    >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Transaksi Baru</span>
                    </Link>
                </div>
            }
        >
            <Head title={`Struk ${receipt.invoice_number}`} />

            <div className="space-y-5">
                {/* Strip Alur 3 Langkah POS (Selesai) */}
                <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D9CA] bg-white px-4 py-3 shadow-2xs sm:px-5">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        <div className="inline-flex items-center gap-2 text-[12.5px] font-bold text-[#15803D]">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                            <span>1. Pilih Menu</span>
                        </div>

                        <span className="h-px w-6 bg-[#BBF7D0]" aria-hidden="true" />

                        <div className="inline-flex items-center gap-2 text-[12.5px] font-bold text-[#15803D]">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                            <span>2. Pembayaran</span>
                        </div>

                        <span className="h-px w-6 bg-[#D9C8B6]" aria-hidden="true" />

                        <div className="inline-flex items-center gap-2 rounded-full bg-[#FAF1E6] py-1 pr-3 pl-1.5 text-[12.5px] font-extrabold text-[#6F451E]">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8B5A2B] text-white">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                            <span>3. Struk 58 mm</span>
                        </div>
                    </div>

                    <div className="hidden items-center gap-3 text-[12px] font-semibold text-[#7A6250] md:flex">
                        <span className="inline-flex items-center gap-1.5">
                            <Store className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            <span>{receipt.outlet.name}</span>
                        </span>
                        <span className="text-[#D5C3B0]">·</span>
                        <span className="inline-flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            <span>{receipt.cashier_name}</span>
                        </span>
                    </div>
                </div>

                {/* Konten Utama Terpusat (1 Kartu Bersih) */}
                <div className="mx-auto max-w-[560px] print:max-w-none">
                    {/* Elemen Cetak Thermal 58 mm (tersembunyi di layar, aktif saat Print) */}
                    <section className="hidden print:block">
                        <div className="no-print mb-3 flex items-center gap-2 text-[11px] font-extrabold tracking-wider text-[#6E5644] uppercase">
                            <Printer className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            <span>Pratinjau Kertas Thermal 58 mm</span>
                        </div>

                        <div className="animate-pos-receipt w-full max-w-[300px] drop-shadow-[0_12px_24px_rgba(26,17,11,0.14)] print:max-w-none print:drop-shadow-none">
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
                                    {receipt.member_name && (
                                        <div className="flex justify-between gap-2">
                                            <span>Member</span>
                                            <span className="font-bold">{receipt.member_name}</span>
                                        </div>
                                    )}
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
                                    {(receipt.discount_amount > 0 ||
                                        receipt.voucher_discount_amount > 0 ||
                                        receipt.points_discount_amount > 0) && (
                                        <>
                                            <div className="flex justify-between">
                                                <span>Subtotal ({totalQty} item)</span>
                                                <span>{formatRupiah(receipt.subtotal_amount)}</span>
                                            </div>
                                            {receipt.discount_amount > 0 && (
                                                <div className="flex justify-between">
                                                    <span>
                                                        {receipt.discount_type === 'percent'
                                                            ? `Diskon (${receipt.discount_value}%)`
                                                            : 'Diskon'}
                                                    </span>
                                                    <span>-{formatRupiah(receipt.discount_amount)}</span>
                                                </div>
                                            )}
                                            {receipt.voucher_discount_amount > 0 && (
                                                <div className="flex justify-between">
                                                    <span>Voucher ({receipt.voucher_code})</span>
                                                    <span>-{formatRupiah(receipt.voucher_discount_amount)}</span>
                                                </div>
                                            )}
                                            {receipt.points_discount_amount > 0 && (
                                                <div className="flex justify-between">
                                                    <span>Tukar {receipt.points_redeemed} Poin</span>
                                                    <span>-{formatRupiah(receipt.points_discount_amount)}</span>
                                                </div>
                                            )}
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

                                    {receipt.member_name &&
                                        (receipt.points_earned > 0 || receipt.points_redeemed > 0) && (
                                            <div className="mt-2 space-y-0.5 border-t border-dashed border-[#111111]/40 pt-1.5 text-[10px]">
                                                {receipt.points_earned > 0 && (
                                                    <div className="flex justify-between">
                                                        <span>Poin Didapat</span>
                                                        <span className="font-bold">+{receipt.points_earned} poin</span>
                                                    </div>
                                                )}
                                                <div className="flex justify-between">
                                                    <span>Saldo Poin Member</span>
                                                    <span className="font-bold">
                                                        {receipt.member_points_balance ?? 0} poin
                                                    </span>
                                                </div>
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

                    {/* Kartu Utama Terpusat: Transaksi Berhasil + Aksi Cetak/Detail/Bagikan */}
                    <div className="no-print space-y-4">
                        <section className="animate-pos-modal overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-[0_12px_36px_rgba(92,58,28,0.08)]">
                            {/* Hero Sukses Terpusat */}
                            <div className="border-b border-[#EFE6DC] bg-gradient-to-b from-[#FCF9F5] to-white px-5 py-6 text-center sm:px-6">
                                <div
                                    className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
                                        isVoid
                                            ? 'bg-[#FEE2E2] text-[#DC2626]'
                                            : isUnpaid
                                              ? 'bg-[#FEF3C7] text-[#D97706]'
                                              : 'bg-[#DCFCE7] text-[#15803D]'
                                    }`}
                                >
                                    {isVoid || isUnpaid ? (
                                        <AlertTriangle className="h-7 w-7" aria-hidden="true" />
                                    ) : (
                                        <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                                    )}
                                </div>

                                <h2 className="mt-3 text-[21px] font-extrabold tracking-tight text-[#1A110B] sm:text-[23px]">
                                    {isVoid
                                        ? 'Transaksi Dibatalkan'
                                        : isUnpaid
                                          ? 'Kasbon Berhasil Dicatat'
                                          : 'Transaksi Berhasil'}
                                </h2>

                                <div className="mt-1.5 text-[28px] font-extrabold tracking-tight tabular-nums text-[#1A110B] sm:text-[32px]">
                                    {formatRupiah(receipt.total_amount)}
                                </div>

                                <p className="mt-1 text-[12.5px] font-medium text-[#6E5644]">
                                    {formatPaymentMethod(receipt.payment_method)} · {formatOrderType(receipt.order_type)} ·{' '}
                                    <span className="font-mono font-bold text-[#3D271A]">{receipt.invoice_number}</span>
                                </p>
                            </div>

                            {/* 3 Kartu Ringkasan Pembayaran */}
                            <div className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-3 sm:p-5">
                                <div className="rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-4">
                                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                        <CreditCard className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                        <span>Total Tagihan</span>
                                    </div>
                                    <div className="mt-1.5 text-[22px] font-extrabold tracking-tight tabular-nums text-[#1A110B]">
                                        {formatRupiah(receipt.total_amount)}
                                    </div>
                                    <div className="mt-1 text-[12px] font-semibold text-[#7A6250] tabular-nums">
                                        {totalQty} item pesanan
                                    </div>
                                </div>

                                <div className="rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-4">
                                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                        <UtensilsCrossed className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                        <span>Metode &amp; Tipe</span>
                                    </div>
                                    <div className="mt-1.5 text-[18px] font-extrabold text-[#1A110B]">
                                        {formatPaymentMethod(receipt.payment_method)}
                                    </div>
                                    <div className="mt-1 truncate text-[12px] font-semibold text-[#7A6250]">
                                        {formatOrderType(receipt.order_type)}
                                        {receipt.payment_account_info ? ` · ${receipt.payment_account_info}` : ''}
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
                                            <span>{isUnpaid ? 'Sisa Hutang' : 'Status Kasbon'}</span>
                                        </div>
                                        <div
                                            className={`mt-1.5 text-[22px] font-extrabold tracking-tight tabular-nums ${
                                                isUnpaid ? 'text-[#92400E]' : 'text-[#15803D]'
                                            }`}
                                        >
                                            {isUnpaid ? formatRupiah(receipt.due_amount) : 'Lunas'}
                                        </div>
                                        <div className="mt-1 truncate text-[12px] font-semibold text-[#5C4433]">
                                            {receipt.customer_name}
                                            {receipt.debt_due_date_label && isUnpaid
                                                ? ` · Tempo ${receipt.debt_due_date_label}`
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
                                            className={`mt-1.5 text-[22px] font-extrabold tracking-tight tabular-nums ${
                                                isVoid ? 'text-[#7A6250]' : 'text-[#15803D]'
                                            }`}
                                        >
                                            {receipt.change_amount > 0 ? formatRupiah(receipt.change_amount) : 'Uang Pas'}
                                        </div>
                                        <div className="mt-1 text-[12px] font-semibold text-[#4E6B57] tabular-nums">
                                            Diterima {formatRupiah(receipt.cash_received)}
                                        </div>
                                    </div>
                                ) : (
                                    <div
                                        className={`rounded-xl border p-4 ${
                                            isVoid
                                                ? 'border-[#FECACA] bg-[#FEF2F2]'
                                                : 'border-[#BBF7D0] bg-[#F0FDF4]'
                                        }`}
                                    >
                                        <div
                                            className={`flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider uppercase ${
                                                isVoid ? 'text-[#B91C1C]' : 'text-[#15803D]'
                                            }`}
                                        >
                                            {isVoid ? (
                                                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                            ) : (
                                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                            )}
                                            <span>Status Dana</span>
                                        </div>
                                        <div
                                            className={`mt-1.5 text-[20px] font-extrabold ${
                                                isVoid ? 'text-[#B91C1C]' : 'text-[#15803D]'
                                            }`}
                                        >
                                            {isVoid ? 'Dibatalkan' : 'Terkonfirmasi'}
                                        </div>
                                        <div
                                            className={`mt-1 text-[12px] font-semibold ${
                                                isVoid ? 'text-[#991B1B]' : 'text-[#4E6B57]'
                                            }`}
                                        >
                                            {isVoid ? 'Transaksi di-void (tidak masuk omzet)' : 'Pembayaran non-tunai lunas'}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Baris Aksi Utama: Cetak, Detail, Bagikan */}
                            <div className="grid grid-cols-1 gap-2.5 border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4 sm:grid-cols-3 sm:px-6">
                                <button
                                    type="button"
                                    onClick={handlePrint}
                                    className="flex h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-4 text-[13.5px] font-extrabold text-white shadow-[0_6px_18px_rgba(139,90,43,0.18)] transition hover:from-[#8B5A2B] hover:to-[#6F451E] active:scale-[0.99]"
                                >
                                    <Printer className="h-4 w-4" aria-hidden="true" />
                                    <span>Cetak Struk</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowDetails((prev) => !prev)}
                                    className={`flex h-[46px] items-center justify-center gap-2 rounded-xl border px-4 text-[13.5px] font-bold transition active:scale-[0.99] ${
                                        showDetails
                                            ? 'border-[#8B5A2B] bg-[#FAF1E6] text-[#6F451E]'
                                            : 'border-[#DFD1C2] bg-white text-[#3D271A] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                                    }`}
                                >
                                    <FileText className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                    <span>{showDetails ? 'Tutup Detail' : 'Detail'}</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowSharePanel((prev) => !prev)}
                                    className={`flex h-[46px] items-center justify-center gap-2 rounded-xl border px-4 text-[13.5px] font-bold transition active:scale-[0.99] ${
                                        showSharePanel
                                            ? 'border-[#15803D] bg-[#ECFDF5] text-[#15803D]'
                                            : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7]'
                                    }`}
                                >
                                    <Share2 className="h-4 w-4" aria-hidden="true" />
                                    <span>Bagikan</span>
                                </button>
                            </div>

                            {/* Panel Bagikan (WhatsApp & Unduh PNG) */}
                            {showSharePanel && (
                                <div className="space-y-3 border-t border-[#EFE6DC] bg-[#F9FDFB] px-5 py-4 sm:px-6">
                                    <div className="flex flex-col gap-2.5 sm:flex-row">
                                        <div className="relative flex-1">
                                            <Phone
                                                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8D735F]"
                                                aria-hidden="true"
                                            />
                                            <input
                                                type="tel"
                                                value={waPhoneInput}
                                                onChange={(e) =>
                                                    setWaPhoneInput(e.target.value.replace(/[^0-9+ -]/g, '').slice(0, 24))
                                                }
                                                placeholder="No. WhatsApp pelanggan (opsional, mis. 0812...)"
                                                className="h-[44px] w-full rounded-xl border border-[#DFD1C2] bg-white pr-3.5 pl-10 text-[13px] tabular-nums text-[#1A110B] placeholder-[#9A8472] outline-none focus:border-[#16A34A]"
                                            />
                                        </div>

                                        <button
                                            type="button"
                                            disabled={sharingImage}
                                            onClick={handleShareWhatsApp}
                                            className="flex h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 text-[13px] font-extrabold text-white shadow-2xs transition hover:bg-[#15803D] disabled:opacity-65"
                                        >
                                            <Share2 className="h-4 w-4" aria-hidden="true" />
                                            <span>{sharingImage ? 'Menyiapkan...' : 'Kirim ke WhatsApp'}</span>
                                        </button>
                                    </div>

                                    <button
                                        type="button"
                                        disabled={downloadingImage}
                                        onClick={handleDownloadImage}
                                        className="flex h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#3D271A] transition hover:border-[#C7A27E] hover:bg-[#FAF1E6] disabled:opacity-65"
                                    >
                                        {downloaded ? (
                                            <>
                                                <Check className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                                                <span className="text-[#15803D]">Gambar PNG Diunduh</span>
                                            </>
                                        ) : (
                                            <>
                                                <Download className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                                <span>{downloadingImage ? 'Mengunduh...' : 'Unduh Gambar Struk (PNG)'}</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}

                            {/* Rincian Pesanan Jelas Terbaca */}
                            {showDetails && (
                            <div className="border-t border-[#EFE6DC] px-5 py-4 sm:px-6">
                                <div className="mb-2.5 flex items-center justify-between">
                                    <span className="text-[11.5px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                        Rincian Item Pesanan
                                    </span>
                                    <span className="text-[12px] font-bold text-[#6F451E] tabular-nums">
                                        {totalQty} item
                                    </span>
                                </div>

                                <div className="divide-y divide-[#F3EAE0]">
                                    {receipt.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]"
                                        >
                                            <div className="min-w-0">
                                                <div className="font-bold text-[#1A110B]">
                                                    <span className="mr-1.5 inline-block rounded-md bg-[#FAF1E6] px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums text-[#8B5A2B]">
                                                        {item.qty}x
                                                    </span>
                                                    <span>{item.name}</span>
                                                </div>
                                                <div className="mt-0.5 text-[11.5px] text-[#856D5B] tabular-nums">
                                                    {formatRupiah(item.price)} / item
                                                    {item.notes ? ` · Catatan: ${item.notes}` : ''}
                                                </div>
                                            </div>
                                            <div className="shrink-0 font-extrabold tabular-nums text-[#1A110B]">
                                                {formatRupiah(item.subtotal)}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {(receipt.discount_amount > 0 ||
                                    receipt.voucher_discount_amount > 0 ||
                                    receipt.points_discount_amount > 0) && (
                                    <div className="mt-3 space-y-1.5 border-t border-dashed border-[#DFD0BE] pt-3 text-[13px] font-bold text-[#15803D] tabular-nums">
                                        {receipt.discount_amount > 0 && (
                                            <div className="flex items-center justify-between">
                                                <span>
                                                    {receipt.discount_type === 'percent'
                                                        ? `Diskon (${receipt.discount_value}%)`
                                                        : 'Diskon Nominal'}
                                                </span>
                                                <span>-{formatRupiah(receipt.discount_amount)}</span>
                                            </div>
                                        )}
                                        {receipt.voucher_discount_amount > 0 && (
                                            <div className="flex items-center justify-between">
                                                <span>Voucher ({receipt.voucher_code})</span>
                                                <span>-{formatRupiah(receipt.voucher_discount_amount)}</span>
                                            </div>
                                        )}
                                        {receipt.points_discount_amount > 0 && (
                                            <div className="flex items-center justify-between">
                                                <span>Tukar {receipt.points_redeemed} Poin Member</span>
                                                <span>-{formatRupiah(receipt.points_discount_amount)}</span>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {receipt.member_name && (
                                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7D8C7] bg-[#FCF7EF] px-3.5 py-2.5 text-[12.5px] tabular-nums">
                                        <div>
                                            <span className="font-bold text-[#6E5644]">Member: </span>
                                            <span className="font-extrabold text-[#1A110B]">{receipt.member_name}</span>
                                        </div>
                                        <div className="flex items-center gap-2 font-bold">
                                            {receipt.points_earned > 0 && (
                                                <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#15803D]">
                                                    +{receipt.points_earned} poin
                                                </span>
                                            )}
                                            <span className="text-[#8B5A2B]">
                                                Saldo: {receipt.member_points_balance ?? 0} poin
                                            </span>
                                        </div>
                                    </div>
                                )}

                                <div className="mt-3 flex justify-end">
                                    <button
                                        type="button"
                                        onClick={() => setShowThermalModal(true)}
                                        className="compact-control inline-flex items-center gap-1.5 rounded-lg border border-[#DFD1C2] bg-[#FCF9F5] px-3 py-1.5 text-[12px] font-bold text-[#6F451E] hover:border-[#8B5A2B]"
                                    >
                                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Lihat Pratinjau Struk 58 mm</span>
                                    </button>
                                </div>
                            </div>
                            )}
                        </section>

                        <Link
                            href="/kasir"
                            className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] text-[14px] font-extrabold text-white shadow-sm transition hover:from-[#8B5A2B] hover:to-[#6F451E]"
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>Transaksi Baru</span>
                        </Link>
                    </div>
                </div>
            </div>

            {/* Modal Pratinjau Struk 58 mm */}
            {showThermalModal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Pratinjau Struk 58 mm"
                    onClick={() => setShowThermalModal(false)}
                    className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="max-h-[90vh] w-full max-w-[360px] overflow-y-auto rounded-2xl bg-[#EDE6DC] p-4 shadow-2xl"
                    >
                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-[12px] font-extrabold tracking-wider text-[#5C3D24] uppercase">
                                Struk Thermal 58 mm
                            </span>
                            <button
                                type="button"
                                onClick={() => setShowThermalModal(false)}
                                aria-label="Tutup pratinjau struk"
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#5C3D24] hover:bg-[#FAF3EB]"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="mx-auto w-full max-w-[300px] drop-shadow-[0_10px_20px_rgba(26,17,11,0.14)]">
                            <ThermalTearEdge />
                            <div className="bg-white px-5 py-4 font-mono text-[11.5px] leading-relaxed text-[#111111]">
                                <div className="text-center">
                                    <div className="text-[14.5px] font-extrabold tracking-wide text-[#000000] uppercase">
                                        {receipt.outlet.name}
                                    </div>
                                    {receipt.outlet.address && (
                                        <div className="mt-1 text-[10.5px] leading-snug text-[#222222]">
                                            {receipt.outlet.address}
                                        </div>
                                    )}
                                </div>
                                <div className="my-2.5 border-t border-dashed border-[#111111]/60" />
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
                                </div>
                                <div className="my-2.5 border-t border-dashed border-[#111111]/60" />
                                <div className="space-y-1.5 text-[11px] tabular-nums">
                                    {receipt.items.map((item) => (
                                        <div key={item.id}>
                                            <div className="font-bold">{item.name}</div>
                                            <div className="flex justify-between text-[10.5px]">
                                                <span>
                                                    {item.qty} x {formatRupiah(item.price)}
                                                </span>
                                                <span className="font-bold">{formatRupiah(item.subtotal)}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="my-2.5 border-t border-[#111111] pt-1.5 flex justify-between text-[13px] font-extrabold tabular-nums">
                                    <span>TOTAL</span>
                                    <span>{formatRupiah(receipt.total_amount)}</span>
                                </div>
                                <p className="mt-2 text-center text-[10.5px] text-[#222222]">
                                    {receipt.outlet.receipt_footer || 'Terima kasih sudah berkunjung!'}
                                </p>
                            </div>
                            <ThermalTearEdge flip />
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
