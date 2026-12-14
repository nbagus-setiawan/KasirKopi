import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    Calendar,
    Check,
    CheckCircle2,
    Clock,
    ShieldCheck,
    Smartphone,
    Users,
    XCircle,
} from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { formatRupiah } from '../../../utils/format';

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

export default function SubscriptionManageIndex({ currentSubscription, licenses = {}, invoices = [] }) {
    const activeLicenseKey = currentSubscription?.plan || 'offline_lifetime';
    const lifetime = licenses?.offline_lifetime || {
        key: 'offline_lifetime',
        name: 'Bayar Sekali (1 Pemilik)',
        normal_price: 500000,
        promo_price: 249000,
        discount_percent: 50,
        discount_label: 'Diskon 50% · Hemat Rp251.000',
        period_label: 'Sekali bayar, aktif permanen',
    };
    const subscription = licenses?.online_subscription || {
        key: 'online_subscription',
        name: 'Langganan (1 Pemilik + 10 Kasir)',
        normal_price: 1000000,
        promo_price: 499000,
        discount_percent: 50,
        discount_label: 'Diskon 50% · Hemat Rp501.000',
        period_label: 'Per 2 bulan',
    };

    const licenseCards = [
        {
            ...lifetime,
            tagline: 'Khusus 1 akun Pemilik pada 1 perangkat terdaftar tanpa biaya perpanjangan.',
            features: [
                '1 Akun Pemilik Outlet (tanpa akun kasir tambahan)',
                'Terikat pada 1 ID Perangkat terdaftar',
                'Seluruh fitur Kasir, Struk 58 mm, Riwayat & Void',
                'Menu, Stok, Shift, HPP & Profit, Member & Poin, Voucher, KDS',
                'Sekali bayar seumur hidup tanpa tagihan bulanan',
            ],
            highlight: activeLicenseKey === 'offline_lifetime',
        },
        {
            ...subscription,
            tagline: 'Pilihan lengkap untuk outlet aktif bersama tim kasir dan dukungan Admin.',
            features: [
                '1 Akun Pemilik + hingga 10 Akun Kasir',
                'Bisa digunakan di banyak perangkat kasir & layar dapur',
                'Seluruh fitur Kasir, HPP & Profit, Member & Poin, Voucher, KDS',
                'Chat langsung dengan tim Admin KasirKopi',
                'Masa aktif 2 bulan per periode perpanjangan',
            ],
            highlight: activeLicenseKey === 'online_subscription',
        },
    ];

    return (
        <AppLayout
            title="Lisensi & Langganan"
            breadcrumbLabel="Lisensi & Langganan"
            subtitle="Status lisensi aktif, ID Perangkat terdaftar, dan rincian paket lisensi outlet."
        >
            <Head title="Lisensi & Langganan" />

            <div className="space-y-6">
                {/* Kartu Status Lisensi Aktif */}
                <section className="rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-[11px] font-extrabold text-[#15803D]">
                                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Lisensi Aktif</span>
                            </div>
                            <h2 className="mt-2.5 text-[20px] font-extrabold text-[#1A110B]">
                                {currentSubscription?.plan_name}
                            </h2>
                            <div className="mt-2 flex flex-wrap items-center gap-3 text-[12.5px] font-semibold text-[#6E5644]">
                                <span className="inline-flex items-center gap-1.5">
                                    <Users className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                    <span className="tabular-nums">
                                        {currentSubscription?.max_cashiers > 0
                                            ? `Akun Kasir: ${currentSubscription?.active_cashiers_count || 0} / ${currentSubscription?.max_cashiers}`
                                            : 'Khusus 1 Akun Pemilik'}
                                    </span>
                                </span>
                                {currentSubscription?.device_id && (
                                    <span className="inline-flex items-center gap-1.5">
                                        <Smartphone className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                        <span className="font-mono text-[12px] font-bold text-[#1A110B]">
                                            {currentSubscription.device_id}
                                        </span>
                                    </span>
                                )}
                                {currentSubscription?.expires_at_label ? (
                                    <span className="inline-flex items-center gap-1.5">
                                        <Calendar className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                        <span>Aktif sampai {currentSubscription.expires_at_label}</span>
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1.5 text-[#15803D]">
                                        <Check className="h-4 w-4" aria-hidden="true" />
                                        <span>Aktif Permanen</span>
                                    </span>
                                )}
                            </div>
                        </div>

                        <Link
                            href="/paket/bayar?paket=online_subscription"
                            className="compact-control inline-flex h-[42px] items-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-4 text-[13px] font-extrabold text-white shadow-sm transition hover:from-[#8B5A2B] hover:to-[#6F451E]"
                        >
                            <span>
                                {activeLicenseKey === 'online_subscription'
                                    ? 'Perpanjang Langganan'
                                    : 'Upgrade ke 10 Kasir'}
                            </span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    </div>
                </section>

                {/* 2 Pilihan Lisensi */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    {licenseCards.map((card) => {
                        const isCurrent = activeLicenseKey === card.key;
                        return (
                            <div
                                key={card.key}
                                className={`flex flex-col justify-between rounded-2xl border p-6 shadow-2xs ${
                                    isCurrent
                                        ? 'border-[#8B5A2B] bg-[#FCF7EF] ring-2 ring-[#8B5A2B]/15'
                                        : 'border-[#E5D9CA] bg-white'
                                }`}
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <h3 className="text-[17px] font-extrabold text-[#1A110B]">{card.name}</h3>
                                        {isCurrent ? (
                                            <span className="rounded-full bg-[#8B5A2B] px-3 py-0.5 text-[11px] font-extrabold text-white">
                                                Lisensi Saat Ini
                                            </span>
                                        ) : (
                                            <span className="rounded-full bg-[#DCFCE7] px-3 py-0.5 text-[11px] font-extrabold text-[#15803D]">
                                                Diskon {card.discount_percent}%
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-1.5 text-[13px] text-[#7A6250]">{card.tagline}</p>

                                    <div className="mt-4 flex items-baseline gap-2 tabular-nums">
                                        <span className="text-[14px] font-semibold text-[#9A8472] line-through">
                                            {formatRupiah(card.normal_price)}
                                        </span>
                                        <span className="text-[28px] font-extrabold text-[#8B5A2B]">
                                            {formatRupiah(card.promo_price)}
                                        </span>
                                        <span className="text-[12.5px] font-semibold text-[#7A6250]">
                                            {card.period_label}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-[12px] font-bold text-[#15803D]">{card.discount_label}</p>

                                    <ul className="mt-5 space-y-2.5 text-[13px] text-[#463325]">
                                        {card.features.map((feat) => (
                                            <li key={feat} className="flex items-start gap-2">
                                                <CheckCircle2
                                                    className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5A2B]"
                                                    aria-hidden="true"
                                                />
                                                <span>{feat}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="mt-6">
                                    <Link
                                        href={`/paket/bayar?paket=${card.key}`}
                                        className={`compact-control flex h-[44px] w-full items-center justify-center rounded-xl text-[13.5px] font-extrabold transition ${
                                            isCurrent
                                                ? 'border border-[#D9C8B6] bg-white text-[#4A3222] hover:border-[#8B5A2B]'
                                                : 'bg-[#8B5A2B] text-white hover:bg-[#70461E]'
                                        }`}
                                    >
                                        {isCurrent ? 'Perpanjang / Kelola' : `Pilih ${card.short_label || card.name}`}
                                    </Link>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Riwayat Pembayaran */}
                {invoices.length > 0 && (
                    <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                        <div className="border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-3.5">
                            <h3 className="text-[14px] font-extrabold text-[#1A110B]">Riwayat Tagihan Lisensi</h3>
                        </div>
                        <div className="divide-y divide-[#F3EAE0]">
                            {invoices.map((inv) => (
                                <div
                                    key={inv.id}
                                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-[13px]"
                                >
                                    <div>
                                        <div className="font-extrabold text-[#1A110B]">{inv.invoice_number}</div>
                                        <div className="text-[12px] text-[#7A6250]">
                                            {inv.plan_name} · {inv.created_at_label}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 tabular-nums">
                                        <span className="font-extrabold text-[#1A110B]">
                                            {formatRupiah(inv.total_amount)}
                                        </span>
                                        <InvoiceStatusBadge status={inv.status} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </AppLayout>
    );
}
