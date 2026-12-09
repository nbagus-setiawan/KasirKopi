import { useEffect, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    Clock,
    Coffee,
    MapPin,
    MessageCircle,
    PackageCheck,
    Truck,
    XCircle,
} from 'lucide-react';
import { formatRupiah } from '../../utils/format';

const STEPS = [
    { key: 'received', label: 'Diterima', icon: Clock },
    { key: 'processing', label: 'Diproses', icon: Coffee },
    { key: 'delivering', label: 'Diantar', icon: Truck },
    { key: 'completed', label: 'Selesai', icon: PackageCheck },
];

const STEP_INDEX = {
    received: 0,
    processing: 1,
    delivering: 2,
    completed: 3,
};

export default function StorefrontOrderStatus({ outlet, order: initialOrder }) {
    const [order, setOrder] = useState(initialOrder);

    // Polling otomatis setiap 5 detik selama pesanan masih berjalan
    useEffect(() => {
        if (['completed', 'cancelled'].includes(order.status)) {
            return undefined;
        }

        const timer = setInterval(async () => {
            try {
                const res = await fetch(`/${outlet.slug}/pesanan/${order.order_code}/cek`, {
                    headers: { Accept: 'application/json' },
                });
                if (!res.ok) return;
                const data = await res.json();
                if (data?.order) {
                    setOrder(data.order);
                }
            } catch {
                // Abaikan gangguan jaringan sementara
            }
        }, 5000);

        return () => clearInterval(timer);
    }, [outlet.slug, order.order_code, order.status]);

    const currentStepIdx = STEP_INDEX[order.status] ?? 0;
    const isCancelled = order.status === 'cancelled';

    return (
        <div className="min-h-screen bg-[#F6F1EA] px-4 py-8 text-[#1A110B]">
            <Head title={`Status Pesanan ${order.order_code} - ${outlet.name}`} />

            <div className="mx-auto max-w-[640px] space-y-5">
                <div className="flex items-center justify-between gap-2">
                    <Link
                        href={`/${outlet.slug}`}
                        className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#8B5A2B] hover:underline"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Kembali ke Katalog {outlet.name}</span>
                    </Link>
                </div>

                {/* Kartu Status Utama */}
                <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                    <div className="border-b border-[#EFE6DC] bg-[#FCF8F2] px-6 py-5 text-center">
                        <div
                            className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border ${
                                isCancelled
                                    ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                                    : order.status === 'completed'
                                      ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                                      : 'border-[#EEDCC7] bg-[#FAF1E6] text-[#8B5A2B]'
                            }`}
                        >
                            {isCancelled ? (
                                <XCircle className="h-6 w-6" aria-hidden="true" />
                            ) : order.status === 'completed' ? (
                                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                            ) : (
                                <Truck className="h-6 w-6" aria-hidden="true" />
                            )}
                        </div>

                        <div className="mt-3 text-[12px] font-extrabold tracking-wider text-[#8B5A2B] uppercase tabular-nums">
                            {order.order_code}
                        </div>
                        <h1 className="mt-1 text-[20px] font-extrabold text-[#1A110B]">
                            {isCancelled
                                ? 'Pesanan Dibatalkan'
                                : order.status === 'completed'
                                  ? 'Pesanan Selesai Diantar'
                                  : order.status === 'delivering'
                                    ? 'Pesanan Sedang Diantar'
                                    : order.status === 'processing'
                                      ? 'Pesanan Sedang Disiapkan'
                                      : 'Pesanan Diterima Kedai'}
                        </h1>
                        <p className="mt-1 text-[12.5px] font-medium text-[#6E5644]">
                            {isCancelled
                                ? order.cancel_reason || 'Pesanan dibatalkan oleh pihak kedai.'
                                : 'Status diperbarui otomatis tanpa perlu memuat ulang halaman.'}
                        </p>
                    </div>

                    {/* 4-Step Tracker */}
                    {!isCancelled && (
                        <div className="grid grid-cols-4 gap-2 border-b border-[#EFE6DC] px-4 py-4">
                            {STEPS.map((step, idx) => {
                                const Icon = step.icon;
                                const done = idx <= currentStepIdx;
                                return (
                                    <div key={step.key} className="flex flex-col items-center text-center">
                                        <span
                                            className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                                                done
                                                    ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white'
                                                    : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#A38E7C]'
                                            }`}
                                        >
                                            <Icon className="h-4 w-4" aria-hidden="true" />
                                        </span>
                                        <span
                                            className={`mt-1.5 text-[11.5px] font-extrabold ${
                                                done ? 'text-[#1A110B]' : 'text-[#9A8170]'
                                            }`}
                                        >
                                            {step.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Rincian Pesanan */}
                    <div className="space-y-4 p-6 text-[13px]">
                        <div className="flex items-start gap-2.5 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-3.5">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                            <div>
                                <div className="font-extrabold text-[#1A110B]">
                                    {order.customer_name} · <span className="tabular-nums">{order.customer_phone}</span>
                                </div>
                                <div className="mt-0.5 text-[#5C4433]">{order.delivery_address}</div>
                                {order.delivery_zone_name && (
                                    <div className="mt-0.5 text-[11.5px] font-bold text-[#8B5A2B]">
                                        Area: {order.delivery_zone_name}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-2 border-t border-[#EFE6DC] pt-3 tabular-nums">
                            {order.items.map((item) => (
                                <div key={item.id} className="flex items-center justify-between gap-2">
                                    <span>
                                        <strong className="text-[#8B5A2B]">{item.qty}x</strong> {item.name}
                                    </span>
                                    <span className="font-bold text-[#1A110B]">{formatRupiah(item.subtotal)}</span>
                                </div>
                            ))}

                            <div className="space-y-1 border-t border-dashed border-[#E5D9CA] pt-2.5 text-[12.5px] text-[#6E5644]">
                                <div className="flex justify-between">
                                    <span>Subtotal</span>
                                    <span className="font-bold text-[#1A110B]">
                                        {formatRupiah(order.subtotal_amount)}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Ongkos Kirim</span>
                                    <span className="font-bold text-[#1A110B]">
                                        {order.delivery_fee === 0 && order.delivery_fee_mode === 'manual'
                                            ? 'Dikonfirmasi WhatsApp'
                                            : formatRupiah(order.delivery_fee)}
                                    </span>
                                </div>
                                {order.order_fee > 0 && (
                                    <div className="flex justify-between">
                                        <span>Biaya Order</span>
                                        <span className="font-bold text-[#1A110B]">
                                            {formatRupiah(order.order_fee)}
                                        </span>
                                    </div>
                                )}
                                <div className="flex justify-between border-t border-[#EFE6DC] pt-2 text-[15px] font-extrabold text-[#1A110B]">
                                    <span>Total ({order.payment_method_label})</span>
                                    <span className="text-[#8B5A2B]">{formatRupiah(order.total_amount)}</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
                            {outlet.whatsapp_url && (
                                <a
                                    href={outlet.whatsapp_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="touch-target inline-flex h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 text-[13px] font-extrabold text-white transition hover:bg-[#166534]"
                                >
                                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                                    <span>Hubungi Kedai (WhatsApp)</span>
                                </a>
                            )}
                            <Link
                                href={`/${outlet.slug}`}
                                className="touch-target inline-flex h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3222] transition hover:bg-[#FAF1E6]"
                            >
                                <span>Pesan Menu Lainnya</span>
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}
