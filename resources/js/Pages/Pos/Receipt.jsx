import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { Check, CheckCircle2, Copy, Plus, Printer, ReceiptText, Share2 } from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import { formatOrderType, formatPaymentMethod, formatRupiah } from '../../utils/format';

function buildWhatsAppReceiptText(receipt) {
    const lines = [
        `*${receipt.outlet.name}*`,
        receipt.outlet.address ? receipt.outlet.address : null,
        '--------------------------------',
        `No. Invoice : ${receipt.invoice_number}`,
        `Waktu       : ${receipt.date_time_label}`,
        `Kasir       : ${receipt.cashier_name}`,
        `Tipe        : ${formatOrderType(receipt.order_type)}`,
        receipt.status === 'void' ? 'Status      : DIBATALKAN (VOID)' : null,
        '--------------------------------',
    ].filter(Boolean);

    for (const item of receipt.items) {
        lines.push(`${item.name}`);
        lines.push(`  ${item.qty} x ${formatRupiah(item.price)} = ${formatRupiah(item.subtotal)}`);
        if (item.notes) {
            lines.push(`  Catatan: ${item.notes}`);
        }
    }

    lines.push('--------------------------------');
    if (receipt.discount_amount > 0) {
        const discountLabel =
            receipt.discount_type === 'percent' ? `Diskon (${receipt.discount_value}%)` : 'Diskon';
        lines.push(`Subtotal : ${formatRupiah(receipt.subtotal_amount)}`);
        lines.push(`${discountLabel} : -${formatRupiah(receipt.discount_amount)}`);
    }
    lines.push(`*TOTAL : ${formatRupiah(receipt.total_amount)}*`);
    lines.push(`Metode : ${formatPaymentMethod(receipt.payment_method)}`);

    if (receipt.payment_method === 'cash') {
        lines.push(`Tunai  : ${formatRupiah(receipt.cash_received)}`);
        lines.push(`Kembali: ${formatRupiah(receipt.change_amount)}`);
    } else if (receipt.payment_account_info) {
        lines.push(`Tujuan : ${receipt.payment_account_info}`);
    }

    if (receipt.outlet.receipt_footer) {
        lines.push('--------------------------------');
        lines.push(receipt.outlet.receipt_footer);
    }

    return lines.join('\n');
}

export default function Receipt({ receipt }) {
    const [copied, setCopied] = useState(false);

    const handlePrint = () => {
        window.print();
    };

    const handleShareWhatsApp = () => {
        const text = buildWhatsAppReceiptText(receipt);
        if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
            navigator
                .share({
                    title: `Struk ${receipt.invoice_number}`,
                    text,
                })
                .catch(() => {
                    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
                });
            return;
        }

        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    };

    const handleCopyText = () => {
        const text = buildWhatsAppReceiptText(receipt);
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    return (
        <AppLayout
            title="Struk Transaksi"
            subtitle={`${receipt.invoice_number} · ${receipt.date_time_label}`}
        >
            <Head title={`Struk ${receipt.invoice_number}`} />

            <div className="mx-auto flex max-w-[860px] flex-col items-center justify-center gap-6 py-2 lg:flex-row lg:items-start lg:gap-8">
                {/* Pratinjau Struk Thermal 58 mm (tercetak penuh saat window.print()) */}
                <div className="receipt-58mm w-full max-w-[320px] shrink-0 rounded-lg border-y-4 border-dashed border-[#DFD0BE] bg-white px-5 py-6 font-mono text-[12px] text-[#1F1610] shadow-md">
                    <div className="text-center">
                        {receipt.outlet.receipt_logo_url && (
                            <img
                                src={receipt.outlet.receipt_logo_url}
                                alt={`Logo ${receipt.outlet.name}`}
                                className="mx-auto mb-2 max-h-[54px] w-auto object-contain grayscale contrast-[1.35]"
                            />
                        )}
                        <div className="text-[16px] font-extrabold tracking-wide uppercase">
                            {receipt.outlet.name}
                        </div>
                        {receipt.outlet.address && (
                            <div className="mt-1 text-[11px] leading-snug text-[#4A3728]">{receipt.outlet.address}</div>
                        )}
                        {receipt.status === 'void' && (
                            <div className="mt-2 inline-block rounded border border-[#DC2626] px-2 py-0.5 text-[11px] font-extrabold text-[#DC2626]">
                                TRANSAKSI DIBATALKAN (VOID)
                            </div>
                        )}
                    </div>

                    <div className="my-3 border-t border-dashed border-[#9E8B7A]" />

                    <div className="space-y-1 text-[11.5px] tabular-nums">
                        <div className="flex justify-between gap-2">
                            <span>Invoice</span>
                            <span className="font-bold">{receipt.invoice_number}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                            <span>Waktu</span>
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

                    <div className="my-3 border-t border-dashed border-[#9E8B7A]" />

                    <div className="space-y-2.5 text-[12px] tabular-nums">
                        {receipt.items.map((item) => (
                            <div key={item.id}>
                                <div className="font-bold">{item.name}</div>
                                <div className="flex justify-between gap-2">
                                    <span>
                                        {item.qty} x {formatRupiah(item.price)}
                                    </span>
                                    <span>{formatRupiah(item.subtotal)}</span>
                                </div>
                                {item.notes && (
                                    <div className="text-[10.5px] text-[#5C4636]">*{item.notes}</div>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="my-3 border-t border-dashed border-[#9E8B7A]" />

                    <div className="space-y-1 text-[12px] tabular-nums">
                        {receipt.discount_amount > 0 && (
                            <>
                                <div className="flex justify-between">
                                    <span>Subtotal</span>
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
                        <div className="flex justify-between text-[14px] font-extrabold">
                            <span>TOTAL</span>
                            <span>{formatRupiah(receipt.total_amount)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Metode</span>
                            <span className="font-bold">{formatPaymentMethod(receipt.payment_method)}</span>
                        </div>
                        {receipt.payment_method === 'cash' && (
                            <>
                                <div className="flex justify-between">
                                    <span>Tunai</span>
                                    <span>{formatRupiah(receipt.cash_received)}</span>
                                </div>
                                <div className="flex justify-between font-bold">
                                    <span>Kembalian</span>
                                    <span>{formatRupiah(receipt.change_amount)}</span>
                                </div>
                            </>
                        )}
                        {receipt.payment_method === 'transfer' && receipt.payment_account_info && (
                            <div className="pt-1 text-[10.5px] text-[#4A3728]">
                                Tujuan: {receipt.payment_account_info}
                            </div>
                        )}
                    </div>

                    {receipt.outlet.receipt_footer && (
                        <>
                            <div className="my-3 border-t border-dashed border-[#9E8B7A]" />
                            <div className="text-center text-[11px] leading-relaxed text-[#3D271A]">
                                {receipt.outlet.receipt_footer}
                            </div>
                        </>
                    )}
                </div>

                {/* Panel Aksi Struk (disembunyikan saat cetak) */}
                <div className="no-print w-full max-w-[420px] rounded-2xl border border-[#EAE0D5] bg-white p-6 shadow-xs">
                    {receipt.status === 'void' ? (
                        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#FEE2E2] px-3 py-1 text-[12px] font-extrabold text-[#B91C1C]">
                            <span>Transaksi Dibatalkan oleh {receipt.voided_by_name || 'Owner'}</span>
                        </div>
                    ) : (
                        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-[12px] font-extrabold text-[#15803D]">
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            <span>Pembayaran Berhasil Dicatat</span>
                        </div>
                    )}

                    <h2 className="text-[22px] font-extrabold text-[#26170F]">Struk Siap Dibagikan</h2>
                    {receipt.payment_method === 'cash' && receipt.status !== 'void' ? (
                        <p className="mt-1 text-[13.5px] text-[#6E5644]">
                            Kembalian tunai untuk pelanggan:{' '}
                            <strong className="font-extrabold tabular-nums text-[#15803D]">
                                {formatRupiah(receipt.change_amount)}
                            </strong>
                        </p>
                    ) : (
                        <p className="mt-1 text-[13.5px] text-[#6E5644]">
                            Total pembayaran{' '}
                            <strong className="font-extrabold tabular-nums text-[#26170F]">
                                {formatRupiah(receipt.total_amount)}
                            </strong>{' '}
                            melalui {formatPaymentMethod(receipt.payment_method)}.
                        </p>
                    )}

                    <div className="mt-5 space-y-2.5">
                        <button
                            type="button"
                            onClick={handlePrint}
                            className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14px] font-extrabold text-white shadow-sm hover:from-[#8B5A2B] hover:to-[#6F451E]"
                        >
                            <Printer className="h-4 w-4" aria-hidden="true" />
                            <span>Cetak Struk Thermal (58 mm)</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleShareWhatsApp}
                            className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] text-[14px] font-extrabold text-white shadow-sm hover:bg-[#15803D]"
                        >
                            <Share2 className="h-4 w-4" aria-hidden="true" />
                            <span>Bagikan ke WhatsApp</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleCopyText}
                            className="flex h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#DECBB6] bg-[#F6EFE7] text-[13.5px] font-bold text-[#4A3222] hover:bg-[#EFE4D6]"
                        >
                            {copied ? (
                                <>
                                    <Check className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                                    <span>Teks Struk Disalin</span>
                                </>
                            ) : (
                                <>
                                    <Copy className="h-4 w-4" aria-hidden="true" />
                                    <span>Salin Teks Struk</span>
                                </>
                            )}
                        </button>
                    </div>

                    <div className="mt-5 flex flex-col gap-2.5 border-t border-[#EAE0D5] pt-5 sm:flex-row">
                        <Link
                            href="/kasir"
                            className="touch-target flex h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#26170F] px-4 text-[14px] font-extrabold text-white hover:bg-[#3D271A]"
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>Transaksi Baru</span>
                        </Link>
                        <Link
                            href="/riwayat"
                            className="touch-target flex h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[#DECBB6] bg-white px-4 text-[13.5px] font-bold text-[#4A3222] hover:bg-[#FAF6F1]"
                        >
                            <ReceiptText className="h-4 w-4" aria-hidden="true" />
                            <span>Riwayat</span>
                        </Link>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
