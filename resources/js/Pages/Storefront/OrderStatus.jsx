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
    Receipt,
    Truck,
    XCircle,
} from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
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
    const isCompleted = order.status === 'completed';

    return (
        <div className="safe-bottom-bar min-h-screen overflow-x-hidden bg-[#F6F1EA] px-4 py-6 text-[#1A110B] sm:py-10">
            <Head title={`Status Pesanan ${order.order_code} - ${outlet.name}`} />

            <div className="mx-auto max-w-[600px] space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <Link
                        href={`/${outlet.slug}`}
                        className="tap-clean inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-[12.5px] font-extrabold text-[#8B5A2B] shadow-2xs ring-1 ring-[#E5D9CA] transition hover:bg-[#FAF1E6]"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Kembali ke {outlet.name}</span>
                    </Link>

                    {!isCancelled && !isCompleted && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-1 text-[11px] font-extrabold text-[#15803D]">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#16A34A]" />
                            <span>Pembaruan Otomatis</span>
                        </span>
                    )}
                </div>

                {/* Kartu Status Utama */}
                <section className="overflow-hidden rounded-3xl border border-[#E5D9CA] bg-white shadow-sm">
                    <div className="border-b border-[#EFE6DC] bg-gradient-to-b from-[#FCF8F2] to-[#FAF1E6]/60 px-5 py-6 text-center sm:px-6">
                        <div
                            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border shadow-2xs ${
                                isCancelled
                                    ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                                    : isCompleted
                                      ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                                      : 'border-[#E6CFAF] bg-white text-[#8B5A2B]'
                            }`}
                        >
                            {isCancelled ? (
                                <XCircle className="h-7 w-7" aria-hidden="true" />
                            ) : isCompleted ? (
                                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                            ) : (
                                <Truck className="h-7 w-7" aria-hidden="true" />
                            )}
                        </div>

                        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#E6D6C2] bg-white px-3 py-0.5 text-[11.5px] font-extrabold tracking-wider text-[#8B5A2B] uppercase tabular-nums">
                            <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{order.order_code}</span>
                        </div>

                        <h1 className="mt-2.5 text-[20px] font-extrabold text-[#1A110B] sm:text-[22px]">
                            {isCancelled
                                ? 'Pesanan Dibatalkan'
                                : isCompleted
                                  ? 'Pesanan Selesai Diantar'
                                  : order.status === 'delivering'
                                    ? 'Pesanan Sedang Diantar'
                                    : order.status === 'processing'
                                      ? 'Pesanan Sedang Disiapkan'
                                      : 'Pesanan Diterima Kedai'}
                        </h1>
                        <p className="mx-auto mt-1 max-w-[420px] text-[12.5px] leading-relaxed font-medium text-[#6E5644]">
                            {isCancelled
                                ? order.cancel_reason || 'Pesanan dibatalkan oleh pihak kedai.'
                                : 'Halaman ini memperbarui status pesanan secara otomatis. Simpan halaman ini untuk memantau pengantaran.'}
                        </p>
                    </div>

                    {/* 4-Step Tracker dengan Garis Penghubung */}
                    {!isCancelled && (
                        <div className="border-b border-[#EFE6DC] bg-white px-4 py-5 sm:px-6">
                            <div className="relative grid grid-cols-4 gap-1">
                                <div className="pointer-events-none absolute top-[19px] right-[12%] left-[12%] h-[3px] rounded-full bg-[#EFE6DC]">
                                    <div
                                        className="h-full rounded-full bg-[#8B5A2B] transition-all duration-500"
                                        style={{ width: `${(currentStepIdx / (STEPS.length - 1)) * 100}%` }}
                                    />
                                </div>

                                {STEPS.map((step, idx) => {
                                    const Icon = step.icon;
                                    const done = idx <= currentStepIdx;
                                    const isCurrent = idx === currentStepIdx;
                                    return (
                                        <div
                                            key={step.key}
                                            className="relative z-10 flex flex-col items-center text-center"
                                        >
                                            <span
                                                className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                                                    done
                                                        ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white shadow-2xs'
                                                        : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#A38E7C]'
                                                } ${isCurrent && !isCompleted ? 'ring-4 ring-[#8B5A2B]/15' : ''}`}
                                            >
                                                <Icon className="h-4 w-4" aria-hidden="true" />
                                            </span>
                                            <span
                                                className={`mt-2 text-[11px] font-extrabold sm:text-[12px] ${
                                                    done ? 'text-[#1A110B]' : 'text-[#9A8170]'
                                                }`}
                                            >
                                                {step.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Rincian Pesanan */}
                    <div className="space-y-4 p-5 text-[13px] sm:p-6">
                        <div className="flex items-start gap-3 rounded-2xl border border-[#EFE6DC] bg-[#FCF9F5] p-3.5">
                            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                <MapPin className="h-4 w-4" aria-hidden="true" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="font-extrabold text-[#1A110B]">
                                    {order.customer_name} ·{' '}
                                    <span className="font-bold text-[#6E5644] tabular-nums">
                                        {order.customer_phone}
                                    </span>
                                </div>
                                <div className="mt-0.5 text-[12.5px] leading-relaxed text-[#5C4433]">
                                    {order.delivery_address}
                                </div>
                                {order.delivery_zone_name && (
                                    <div className="mt-1 inline-block rounded-md bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#8B5A2B] ring-1 ring-[#EEDCC7]">
                                        Area: {order.delivery_zone_name}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="rounded-2xl border border-[#EFE6DC] bg-white p-4 tabular-nums">
                            <div className="mb-2.5 text-[11.5px] font-extrabold tracking-wide text-[#7A6250] uppercase">
                                Rincian Menu &amp; Pembayaran
                            </div>
                            <div className="space-y-2">
                                {order.items.map((item) => (
                                    <div key={item.id} className="flex items-center justify-between gap-2 text-[13px]">
                                        <span className="min-w-0 flex-1">
                                            <strong className="mr-1 text-[#8B5A2B]">{item.qty}x</strong>
                                            <span className="font-semibold text-[#1A110B]">{item.name}</span>
                                        </span>
                                        <span className="shrink-0 font-extrabold text-[#1A110B]">
                                            {formatRupiah(item.subtotal)}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-3 space-y-1.5 border-t border-dashed border-[#E5D9CA] pt-3 text-[12.5px] text-[#6E5644]">
                                <div className="flex justify-between">
                                    <span>Subtotal Menu</span>
                                    <span className="font-bold text-[#1A110B]">
                                        {formatRupiah(order.subtotal_amount)}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Ongkos Kirim</span>
                                    <span className="font-bold text-[#1A110B]">
                                        {order.delivery_fee === 0 && order.delivery_fee_mode === 'manual'
                                            ? 'Konfirmasi WhatsApp'
                                            : order.delivery_fee === 0
                                              ? 'Gratis'
                                              : formatRupiah(order.delivery_fee)}
                                    </span>
                                </div>
                                {order.order_fee > 0 && (
                                    <div className="flex justify-between">
                                        <span>Biaya Order Online</span>
                                        <span className="font-bold text-[#1A110B]">
                                            {formatRupiah(order.order_fee)}
                                        </span>
                                    </div>
                                )}
                                <div className="flex justify-between border-t border-[#EFE6DC] pt-2.5 text-[15px] font-extrabold text-[#1A110B]">
                                    <span>Total ({order.payment_method_label})</span>
                                    <span className="text-[#8B5A2B]">{formatRupiah(order.total_amount)}</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
                            {outlet.whatsapp_url && (
                                <a
                                    href={outlet.whatsapp_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="tap-clean touch-target inline-flex h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 text-[13px] font-extrabold text-white shadow-2xs transition hover:bg-[#166534]"
                                >
                                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                                    <span>Hubungi Kedai (WhatsApp)</span>
                                </a>
                            )}
                            <Link
                                href={`/${outlet.slug}`}
                                className="tap-clean touch-target inline-flex h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-extrabold text-[#4A3222] transition hover:bg-[#FAF1E6]"
                            >
                                <span>Pesan Menu Lainnya</span>
                            </Link>
                        </div>
                    </div>
                </section>

                <div className="pt-1 text-center">
                    <div className="inline-flex items-center gap-2 text-[11.5px] font-semibold text-[#8E7663]">
                        <span>Didukung oleh</span>
                        <BrandLogo size={16} showText textClassName="text-[12.5px]" />
                    </div>
                </div>
            </div>
        </div>
    );
}
