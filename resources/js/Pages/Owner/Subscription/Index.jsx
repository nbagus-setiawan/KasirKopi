import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    Calendar,
    Check,
    CheckCircle2,
    Clock,
    ExternalLink,
    ReceiptText,
    Sparkles,
    Users,
    XCircle,
} from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { formatRupiah } from '../../../utils/format';

const CYCLES = [
    { key: 'monthly', label: '1 Bulan', badge: 'Promo Bln 1' },
    { key: 'semiannual', label: '6 Bulan', badge: 'Hemat 10%' },
    { key: 'annual', label: '12 Bulan', badge: 'Hemat 20%' },
];

const PLAN_FEATURES = {
    pemula: [
        '1 Akun Pemilik Outlet',
        'Layar Kasir Web & Android',
        'Tunai, QRIS statis, & Transfer',
        'Struk thermal 58 mm & WhatsApp',
        'Riwayat transaksi, void, & Pusat Bantuan',
    ],
    starter: [
        '1 Pemilik + hingga 2 Akun Kasir',
        'Diskon transaksi & logo di struk 58 mm',
        'Laporan harian, stok opsional, & shift kasir',
        'Link toko online, ekspor/impor data',
        'Chat langsung dengan tim admin',
    ],
    bisnis: [
        '1 Pemilik + hingga 10 Akun Kasir',
        'Seluruh fitur Starter + laporan profit (HPP)',
        'Member pelanggan, poin belanja, & voucher',
        'Kitchen Display System (KDS)',
        'Prioritas balasan chat admin',
    ],
};

function InvoiceStatusBadge({ status }) {
    if (status === 'confirmed') {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                <span>Lunas · Aktif</span>
            </span>
        );
    }
    if (status === 'rejected') {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-[11px] font-bold text-[#B91C1C]">
                <XCircle className="h-3 w-3" aria-hidden="true" />
                <span>Ditolak</span>
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-bold text-[#92400E]">
            <Clock className="h-3 w-3" aria-hidden="true" />
            <span>Diperiksa</span>
        </span>
    );
}

export default function SubscriptionManageIndex({ currentSubscription, paidPackages = {}, invoices = [] }) {
    const [cycle, setCycle] = useState('monthly');

    const activePlan = currentSubscription?.plan || 'pemula';
    const starterCycle = paidPackages?.starter?.cycles?.[cycle] || { normal_price: 150000, promo_price: 135000 };
    const bisnisCycle = paidPackages?.bisnis?.cycles?.[cycle] || { normal_price: 250000, promo_price: 212500 };

    const planCards = [
        {
            key: 'pemula',
            name: 'Pemula',
            tagline: 'Gratis selamanya untuk mulai mencatat transaksi',
            normalPrice: 0,
            promoPrice: 0,
            discountLabel: 'Gratis Selamanya',
            features: PLAN_FEATURES.pemula,
            highlight: false,
        },
        {
            key: 'starter',
            name: 'Starter',
            tagline: 'Paling populer untuk kedai aktif dengan kasir karyawan',
            normalPrice: starterCycle.normal_price,
            promoPrice: starterCycle.promo_price,
            discountLabel: starterCycle.discount_label || 'Hemat bulan pertama',
            features: PLAN_FEATURES.starter,
            highlight: true,
        },
        {
            key: 'bisnis',
            name: 'Bisnis',
            tagline: 'Lengkap untuk kafe ramai dengan HPP, member, & KDS',
            normalPrice: bisnisCycle.normal_price,
            promoPrice: bisnisCycle.promo_price,
            discountLabel: bisnisCycle.discount_label || 'Hemat maksimal',
            features: PLAN_FEATURES.bisnis,
            highlight: false,
        },
    ];

    return (
        <AppLayout
            title="Paket & Langganan"
            subtitle="Pantau paket aktif outlet Anda, perpanjang masa berlaku, atau upgrade kapan saja"
        >
            <Head title="Paket & Langganan" />

            <div className="space-y-6">
                {/* 1. Ringkasan Paket Aktif Saat Ini (Terang & Tegas) */}
                <section className="rounded-2xl border border-[#DFC9AE] bg-gradient-to-br from-white via-[#FFFDF9] to-[#FAF2E6] p-6 shadow-2xs">
                    <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                        <div>
                            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#8B5A2B] px-3 py-1 text-[11.5px] font-extrabold text-white">
                                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Paket Aktif Saat Ini</span>
                            </div>
                            <h2 className="mt-3 text-[24px] leading-tight font-extrabold tracking-tight text-[#1A110B]">
                                KasirKopi {currentSubscription?.plan_name || 'Pemula'}
                            </h2>
                            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] font-medium text-[#5C4433]">
                                <span className="inline-flex items-center gap-1.5">
                                    <Calendar className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                    {currentSubscription?.expires_at_label
                                        ? `Aktif hingga ${currentSubscription.expires_at_label}`
                                        : activePlan === 'pemula'
                                          ? 'Aktif selamanya (tanpa batas waktu)'
                                          : 'Status langganan aktif'}
                                </span>
                                <span className="inline-flex items-center gap-1.5 tabular-nums">
                                    <Users className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                    Kuota kasir: {currentSubscription?.active_cashiers_count || 0} /{' '}
                                    {currentSubscription?.max_cashiers || 0} akun
                                </span>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            {activePlan !== 'bisnis' && (
                                <Link
                                    href={`/paket/bayar?paket=${activePlan === 'pemula' ? 'starter' : 'bisnis'}&periode=${cycle}`}
                                    className="inline-flex h-[44px] items-center gap-2 rounded-xl bg-[#8B5A2B] px-5 text-[13.5px] font-extrabold text-white shadow-[0_6px_16px_-6px_rgba(139,90,43,0.55)] transition hover:bg-[#70461E]"
                                >
                                    <span>{activePlan === 'pemula' ? 'Upgrade ke Starter' : 'Upgrade ke Bisnis'}</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            )}
                            {activePlan !== 'pemula' && (
                                <Link
                                    href={`/paket/bayar?paket=${activePlan}&periode=${cycle}`}
                                    className="inline-flex h-[44px] items-center gap-2 rounded-xl border border-[#D8C4AD] bg-white px-4 text-[13px] font-bold text-[#3D271A] transition hover:bg-[#F5EFE8]"
                                >
                                    <span>Perpanjang {currentSubscription?.plan_name}</span>
                                </Link>
                            )}
                        </div>
                    </div>
                </section>

                {/* 2. Pilihan Paket & Periode Langganan */}
                <section className="rounded-2xl border border-[#E2D6C7] bg-white p-6 shadow-2xs">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                            <h3 className="text-[17px] font-extrabold text-[#1A110B]">Pilihan Paket KasirKopi</h3>
                            <p className="mt-0.5 text-[12.5px] text-[#7A6250]">
                                Pilih durasi langganan lebih panjang untuk potongan harga hingga 20%.
                            </p>
                        </div>

                        <div className="inline-flex rounded-xl border border-[#E5D7C6] bg-[#FAF6F0] p-1">
                            {CYCLES.map((opt) => {
                                const active = cycle === opt.key;
                                return (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        onClick={() => setCycle(opt.key)}
                                        className={`compact-control rounded-lg px-3 py-1.5 text-[12px] font-bold transition ${
                                            active
                                                ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                                : 'text-[#6E5644] hover:text-[#1A110B]'
                                        }`}
                                    >
                                        <span>{opt.label}</span>
                                        {opt.key !== 'monthly' && (
                                            <span
                                                className={`ml-1 hidden text-[10.5px] sm:inline ${
                                                    active ? 'text-[#FCE2C4]' : 'text-[#8B5A2B]'
                                                }`}
                                            >
                                                ({opt.badge})
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
                        {planCards.map((plan) => {
                            const isCurrent = activePlan === plan.key;
                            return (
                                <div
                                    key={plan.key}
                                    className={`flex flex-col justify-between rounded-2xl border-2 p-5 transition ${
                                        isCurrent
                                            ? 'border-[#8B5A2B] bg-[#FCF8F2]'
                                            : plan.highlight
                                              ? 'border-[#E2CEB6] bg-white'
                                              : 'border-[#EDE4D9] bg-white'
                                    }`}
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[17px] font-extrabold text-[#1A110B]">{plan.name}</span>
                                            {isCurrent ? (
                                                <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#15803D]">
                                                    Paket Aktif
                                                </span>
                                            ) : plan.highlight ? (
                                                <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#B45309]">
                                                    Terpopuler
                                                </span>
                                            ) : null}
                                        </div>
                                        <p className="mt-1 text-[12.5px] text-[#7A6250]">{plan.tagline}</p>

                                        <div className="mt-4 border-y border-[#F0E7DD] py-4">
                                            {plan.promoPrice === 0 ? (
                                                <div className="text-[26px] font-extrabold text-[#1A110B]">Gratis</div>
                                            ) : (
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[12.5px] line-through tabular-nums text-[#9B897A]">
                                                            {formatRupiah(plan.normalPrice)}
                                                        </span>
                                                        <span className="rounded-md bg-[#ECFDF5] px-2 py-0.5 text-[10.5px] font-extrabold text-[#15803D]">
                                                            {plan.discountLabel}
                                                        </span>
                                                    </div>
                                                    <div className="mt-1 text-[26px] leading-none font-extrabold tabular-nums text-[#1A110B]">
                                                        {formatRupiah(plan.promoPrice)}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <ul className="mt-4 space-y-2.5 text-[12.5px] text-[#3D271A]">
                                            {plan.features.map((feat) => (
                                                <li key={feat} className="flex items-start gap-2">
                                                    <Check
                                                        className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5A2B]"
                                                        aria-hidden="true"
                                                    />
                                                    <span>{feat}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div className="mt-6">
                                        {plan.key === 'pemula' ? (
                                            <div className="flex h-[42px] items-center justify-center rounded-xl border border-[#E5D7C6] bg-[#FAF6F0] text-[13px] font-bold text-[#7A6250]">
                                                {isCurrent ? 'Sedang Digunakan' : 'Paket Dasar Gratis'}
                                            </div>
                                        ) : (
                                            <Link
                                                href={`/paket/bayar?paket=${plan.key}&periode=${cycle}`}
                                                className={`inline-flex h-[42px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-[13px] font-extrabold transition ${
                                                    isCurrent
                                                        ? 'border border-[#8B5A2B] bg-white text-[#8B5A2B] hover:bg-[#FAF4EB]'
                                                        : 'bg-[#8B5A2B] text-white hover:bg-[#70461E]'
                                                }`}
                                            >
                                                <span>
                                                    {isCurrent ? `Perpanjang ${plan.name}` : `Pilih Paket ${plan.name}`}
                                                </span>
                                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* 3. Riwayat Tagihan Langganan Outlet */}
                <section className="overflow-hidden rounded-2xl border border-[#E2D6C7] bg-white shadow-2xs">
                    <div className="flex items-center gap-2.5 border-b border-[#EFE7DD] px-6 py-4">
                        <ReceiptText className="h-5 w-5 text-[#8B5A2B]" aria-hidden="true" />
                        <div>
                            <h3 className="text-[16px] font-extrabold text-[#1A110B]">Riwayat Tagihan Langganan</h3>
                            <p className="text-[12px] text-[#7A6250]">
                                Daftar seluruh invoice pembayaran paket yang pernah diajukan outlet Anda.
                            </p>
                        </div>
                    </div>

                    {invoices.length === 0 ? (
                        <div className="px-6 py-10 text-center text-[13px] text-[#7A6250]">
                            Belum ada riwayat tagihan langganan berbayar.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
                                <thead>
                                    <tr className="border-b border-[#EFE7DD] bg-[#FCF9F5] text-[11px] font-bold tracking-wider text-[#7A6250] uppercase">
                                        <th className="px-6 py-3">No. Invoice</th>
                                        <th className="px-4 py-3">Paket &amp; Periode</th>
                                        <th className="px-4 py-3">Metode</th>
                                        <th className="px-4 py-3 text-right">Total</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-6 py-3 text-right">Detail</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#F3ECE4]">
                                    {invoices.map((inv) => (
                                        <tr key={inv.id} className="transition hover:bg-[#FCF9F5]">
                                            <td className="px-6 py-3.5">
                                                <div className="font-extrabold tabular-nums text-[#1A110B]">
                                                    {inv.invoice_number}
                                                </div>
                                                <div className="text-[11.5px] text-[#8B7564]">{inv.created_at_label}</div>
                                            </td>
                                            <td className="px-4 py-3.5 font-semibold text-[#2B1C14]">
                                                {inv.plan_name} · {inv.cycle_label}
                                            </td>
                                            <td className="px-4 py-3.5 font-medium text-[#5C4433]">
                                                {inv.channel_label}
                                            </td>
                                            <td className="px-4 py-3.5 text-right font-extrabold tabular-nums text-[#1A110B]">
                                                {formatRupiah(inv.total_amount)}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <InvoiceStatusBadge status={inv.status} />
                                            </td>
                                            <td className="px-6 py-3.5 text-right">
                                                <a
                                                    href={inv.status_url}
                                                    className="compact-control inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2D6C7] bg-white px-2.5 text-[12px] font-bold text-[#7C4D25] transition hover:bg-[#FAF5EE]"
                                                >
                                                    <span>Invoice</span>
                                                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                                </a>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
