import { useRef, useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Check,
    CheckCircle2,
    Copy,
    CreditCard,
    Eye,
    EyeOff,
    Image as ImageIcon,
    Info,
    Landmark,
    Mail,
    ShieldCheck,
    Upload,
    Wallet,
} from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import { formatRupiah } from '../../utils/format';
import { kasirToast } from '../../utils/swal';

const CYCLE_OPTIONS = [
    { key: 'monthly', label: 'Bulanan' },
    { key: 'semiannual', label: '6 Bulan (-10%)' },
    { key: 'annual', label: '12 Bulan (-20%)' },
];

export default function SubscriptionCheckout({
    initialPlan = 'starter',
    initialCycle = 'monthly',
    suggestedUniqueCode = 123,
    channels = [],
    paidPackages = {},
}) {
    const { auth, timezones } = usePage().props;
    const user = auth?.user;
    const outlet = auth?.outlet;
    const isLoggedInOwner = Boolean(user && user.role === 'owner');

    const proofInputRef = useRef(null);
    const [proofPreview, setProofPreview] = useState(null);
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        plan: initialPlan,
        billing_cycle: initialCycle,
        payment_channel: channels[0]?.key || 'dana',
        unique_code: suggestedUniqueCode,
        proof_image: null,
        owner_name: user?.name || '',
        email: user?.email || '',
        outlet_name: outlet?.name || '',
        outlet_address: outlet?.address || '',
        timezone: outlet?.timezone || 'Asia/Jakarta',
        password: '',
        password_confirmation: '',
        pin: '',
        pin_confirmation: '',
    });

    const activePackage = paidPackages[data.plan] || paidPackages.starter;
    const activeCycle = activePackage?.cycles?.[data.billing_cycle] || activePackage?.cycles?.monthly;
    const activeChannel = channels.find((c) => c.key === data.payment_channel) || channels[0];

    const normalAmount = activeCycle?.normal_price || 0;
    const promoAmount = activeCycle?.promo_price || 0;
    const discountAmount = Math.max(0, normalAmount - promoAmount);
    const uniqueCode = Number(data.unique_code || 0);
    const exactTotal = promoAmount + uniqueCode;

    const handleCopy = async (text, label) => {
        try {
            await navigator.clipboard.writeText(String(text));
            kasirToast.fire({ icon: 'success', iconColor: '#15803D', title: `${label} berhasil disalin.` });
        } catch {
            kasirToast.fire({ icon: 'info', iconColor: '#8B5A2B', title: `Silakan salin manual: ${text}` });
        }
    };

    const handleSelectProof = (e) => {
        const file = e.target.files?.[0];
        if (!file) {
            return;
        }
        setData('proof_image', file);
        setProofPreview(URL.createObjectURL(file));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/paket/bayar', {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    return (
        <div className="min-h-dvh bg-[#FAF6F1] text-[#23140C]">
            <Head title={`Pembayaran Paket ${activePackage?.name || 'Starter'}`} />

            {/* Header Ringkas */}
            <header className="sticky top-0 z-30 border-b border-[#EAE0D5] bg-white/95 backdrop-blur-md">
                <div className="mx-auto flex h-[66px] max-w-[1140px] items-center justify-between gap-4 px-4 sm:px-6">
                    <Link href="/" className="inline-flex items-center gap-2 focus:outline-none">
                        <BrandLogo size={26} textClassName="text-[18.5px]" />
                    </Link>

                    <div className="flex items-center gap-3">
                        <Link
                            href={isLoggedInOwner ? '/dashboard' : '/'}
                            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13.5px] font-semibold text-[#5E4A3A] transition hover:bg-[#FAF4EC] hover:text-[#23140C]"
                        >
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                            <span>{isLoggedInOwner ? 'Kembali ke Dashboard' : 'Kembali ke Beranda'}</span>
                        </Link>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-[1140px] px-4 py-7 sm:px-6 sm:py-10">
                <div className="mb-6">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4E8DC] px-3 py-1 text-[11.5px] font-bold text-[#7A4B22]">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isLoggedInOwner ? 'Upgrade Paket Outlet' : 'Pendaftaran & Aktivasi Paket Berbayar'}</span>
                    </span>
                    <h1 className="mt-2.5 text-[24px] leading-tight font-extrabold tracking-[-0.02em] text-[#23140C] sm:text-[30px]">
                        Pembayaran Paket {activePackage?.name}
                    </h1>
                    <p className="mt-1 text-[14px] text-[#6E5847]">
                        Transfer sesuai nominal persis beserta kode unik 3 digit, lalu unggah bukti transfer. Setelah dikonfirmasi admin, notifikasi tautan login akan dikirim ke email Anda.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                    {/* KOLOM KIRI: Langkah Pengisian & Transfer */}
                    <div className="space-y-5 lg:col-span-7">
                        {/* 1. Pilih Paket & Periode */}
                        <section className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-2xs sm:p-6">
                            <h2 className="text-[16px] font-extrabold text-[#23140C]">1. Pilih Paket &amp; Periode</h2>

                            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {['starter', 'bisnis'].map((planKey) => {
                                    const pkg = paidPackages[planKey];
                                    const selected = data.plan === planKey;
                                    const monthlyPromo = pkg?.cycles?.monthly?.promo_price || 0;
                                    return (
                                        <button
                                            key={planKey}
                                            type="button"
                                            onClick={() => setData('plan', planKey)}
                                            className={`flex flex-col rounded-xl border-2 p-4 text-left transition ${
                                                selected
                                                    ? 'border-[#8B5A2B] bg-[#FCF8F3]'
                                                    : 'border-[#ECE2D6] bg-white hover:border-[#D5C2AE]'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[16px] font-extrabold text-[#23140C]">{pkg?.name}</span>
                                                <span
                                                    className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                                                        selected
                                                            ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white'
                                                            : 'border-[#D5C2AE]'
                                                    }`}
                                                >
                                                    {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                                                </span>
                                            </div>
                                            <span className="mt-1 text-[12.5px] font-medium text-[#6E5847]">
                                                {planKey === 'starter'
                                                    ? '1 Pemilik + Akun Kasir · Diskon, Struk Logo, Stok, Toko Online'
                                                    : '1 Pemilik + 10 Kasir · Semua Starter + HPP Profit, Member, KDS'}
                                            </span>
                                            <span className="mt-2.5 text-[14px] font-extrabold tabular-nums text-[#8B5A2B]">
                                                Mulai {formatRupiah(monthlyPromo)}/bln pertama
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="mt-4">
                                <div className="mb-2 text-[12.5px] font-bold text-[#4F3929]">Periode Langganan</div>
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                    {CYCLE_OPTIONS.map((opt) => {
                                        const active = data.billing_cycle === opt.key;
                                        return (
                                            <button
                                                key={opt.key}
                                                type="button"
                                                onClick={() => setData('billing_cycle', opt.key)}
                                                className={`h-[42px] rounded-xl border text-[13px] font-bold transition ${
                                                    active
                                                        ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white'
                                                        : 'border-[#E2D4C4] bg-[#FAF6F1] text-[#4E3A2B] hover:bg-[#F3EAE0]'
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </section>

                        {/* 2. Data Outlet & Email Penerima Notifikasi */}
                        <section className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-2xs sm:p-6">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h2 className="text-[16px] font-extrabold text-[#23140C]">
                                    2. {isLoggedInOwner ? 'Data Outlet Anda' : 'Data Akun & Outlet Baru'}
                                </h2>
                                {!isLoggedInOwner && (
                                    <Link
                                        href="/masuk"
                                        className="text-[12.5px] font-bold text-[#8B5A2B] underline underline-offset-4 hover:text-[#6F451E]"
                                    >
                                        Sudah punya akun? Masuk untuk upgrade
                                    </Link>
                                )}
                            </div>

                            {isLoggedInOwner ? (
                                <div className="mt-4 rounded-xl border border-[#E6DACB] bg-[#FAF6F1] p-4">
                                    <div className="flex items-start gap-3">
                                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" aria-hidden="true" />
                                        <div className="text-[13.5px]">
                                            <div className="font-extrabold text-[#23140C]">{outlet?.name}</div>
                                            <div className="mt-0.5 text-[#5E4A3A]">
                                                Pemilik: <strong className="font-bold">{user?.name}</strong> ({user?.email})
                                            </div>
                                            <div className="mt-1 text-[12px] text-[#7A6453]">
                                                Notifikasi aktivasi paket akan dikirim ke <strong>{user?.email}</strong>.
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="mt-4 space-y-3.5">
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label htmlFor="owner_name" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                                Nama Pemilik
                                            </label>
                                            <input
                                                id="owner_name"
                                                type="text"
                                                required
                                                value={data.owner_name}
                                                onChange={(e) => setData('owner_name', e.target.value)}
                                                placeholder="Contoh: Andi Pratama"
                                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                            />
                                            {errors.owner_name && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.owner_name}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label htmlFor="email" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                                Email Aktif (Notifikasi Login)
                                            </label>
                                            <input
                                                id="email"
                                                type="email"
                                                required
                                                value={data.email}
                                                onChange={(e) => setData('email', e.target.value)}
                                                placeholder="nama@gmail.com"
                                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                            />
                                            {errors.email && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.email}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label htmlFor="outlet_name" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                                Nama Kafe / Outlet
                                            </label>
                                            <input
                                                id="outlet_name"
                                                type="text"
                                                required
                                                value={data.outlet_name}
                                                onChange={(e) => setData('outlet_name', e.target.value)}
                                                placeholder="Contoh: Kafe Putak"
                                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                            />
                                            {errors.outlet_name && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.outlet_name}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label htmlFor="timezone" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                                Zona Waktu Outlet
                                            </label>
                                            <select
                                                id="timezone"
                                                value={data.timezone}
                                                onChange={(e) => setData('timezone', e.target.value)}
                                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3 text-[13.5px] font-medium outline-none focus:border-[#8B5A2B] focus:bg-white"
                                            >
                                                {Object.entries(timezones || {}).map(([tzKey, tzMeta]) => (
                                                    <option key={tzKey} value={tzKey}>
                                                        {tzMeta.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label htmlFor="outlet_address" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                            Alamat Outlet
                                        </label>
                                        <input
                                            id="outlet_address"
                                            type="text"
                                            required
                                            value={data.outlet_address}
                                            onChange={(e) => setData('outlet_address', e.target.value)}
                                            placeholder="Jl. Melati No. 18, Bandung"
                                            className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                        />
                                        {errors.outlet_address && (
                                            <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.outlet_address}</p>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label htmlFor="password" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                                Password Akun (Min. 8 Karakter)
                                            </label>
                                            <div className="relative">
                                                <input
                                                    id="password"
                                                    type={showPassword ? 'text' : 'password'}
                                                    required
                                                    value={data.password}
                                                    onChange={(e) => setData('password', e.target.value)}
                                                    placeholder="Buat password"
                                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] pr-11 pl-3.5 text-[14px] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword((prev) => !prev)}
                                                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                                                    className="compact-control absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-[#7C6553]"
                                                >
                                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                </button>
                                            </div>
                                            {errors.password && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.password}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="password_confirmation"
                                                className="mb-1 block text-[12.5px] font-bold text-[#3D271A]"
                                            >
                                                Ulangi Password
                                            </label>
                                            <input
                                                id="password_confirmation"
                                                type={showPassword ? 'text' : 'password'}
                                                required
                                                value={data.password_confirmation}
                                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                                placeholder="Ketik ulang password"
                                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label htmlFor="pin" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                                PIN 6 Digit (Untuk Aplikasi Android)
                                            </label>
                                            <input
                                                id="pin"
                                                type="password"
                                                inputMode="numeric"
                                                maxLength={6}
                                                required
                                                value={data.pin}
                                                onChange={(e) => setData('pin', e.target.value.replace(/\D/g, '').slice(0, 6))}
                                                placeholder="6 angka"
                                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] tracking-widest tabular-nums outline-none focus:border-[#8B5A2B] focus:bg-white"
                                            />
                                            {errors.pin && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.pin}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="pin_confirmation"
                                                className="mb-1 block text-[12.5px] font-bold text-[#3D271A]"
                                            >
                                                Ulangi PIN 6 Digit
                                            </label>
                                            <input
                                                id="pin_confirmation"
                                                type="password"
                                                inputMode="numeric"
                                                maxLength={6}
                                                required
                                                value={data.pin_confirmation}
                                                onChange={(e) =>
                                                    setData('pin_confirmation', e.target.value.replace(/\D/g, '').slice(0, 6))
                                                }
                                                placeholder="Ketik ulang 6 angka"
                                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3.5 text-[14px] tracking-widest tabular-nums outline-none focus:border-[#8B5A2B] focus:bg-white"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-2 rounded-xl border border-[#EFE5DA] bg-[#FAF6F1] p-3 text-[12px] text-[#5E4A3A]">
                                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                                        <span>PIN 6 digit digunakan sebagai kunci harian saat Anda memakai aplikasi KasirKopi Android.</span>
                                    </div>
                                </div>
                            )}
                        </section>

                        {/* 3. Tujuan Transfer Resmi (DANA, SeaBank, BNI) & Unggah Bukti */}
                        <section className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-2xs sm:p-6">
                            <h2 className="text-[16px] font-extrabold text-[#23140C]">
                                3. Pilih Tujuan Transfer &amp; Unggah Bukti
                            </h2>
                            <p className="mt-1 text-[13px] text-[#6E5847]">
                                Pembayaran paket hanya melalui transfer ke salah satu tujuan resmi berikut.
                            </p>

                            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                                {channels.map((ch) => {
                                    const active = data.payment_channel === ch.key;
                                    const Icon = ch.key === 'dana' ? Wallet : ch.key === 'seabank' ? CreditCard : Landmark;
                                    return (
                                        <button
                                            key={ch.key}
                                            type="button"
                                            onClick={() => setData('payment_channel', ch.key)}
                                            className={`flex flex-col items-start rounded-xl border-2 p-3.5 text-left transition ${
                                                active
                                                    ? 'border-[#8B5A2B] bg-[#FCF8F3]'
                                                    : 'border-[#ECE2D6] bg-white hover:border-[#D5C2AE]'
                                            }`}
                                        >
                                            <Icon className="h-5 w-5 text-[#8B5A2B]" aria-hidden="true" />
                                            <span className="mt-2 text-[14.5px] font-extrabold text-[#23140C]">{ch.label}</span>
                                            <span className="text-[11.5px] font-medium text-[#7C6553]">{ch.type}</span>
                                        </button>
                                    );
                                })}
                            </div>

                            {activeChannel && (
                                <div className="mt-4 rounded-xl border border-[#E5D6C5] bg-[#FAF6F1] p-4">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <div className="text-[11.5px] font-bold tracking-wide text-[#8B5A2B] uppercase">
                                                Tujuan Transfer ({activeChannel.label})
                                            </div>
                                            <div className="mt-1 text-[19px] font-extrabold tracking-tight tabular-nums text-[#23140C]">
                                                {activeChannel.number}
                                            </div>
                                            <div className="text-[13px] font-semibold text-[#5E4A3A]">
                                                a.n. {activeChannel.account_name}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleCopy(activeChannel.number, `Nomor ${activeChannel.label}`)}
                                            className="compact-control inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D8C6B2] bg-white px-3.5 text-[12.5px] font-bold text-[#4A3222] hover:bg-[#F3EAE0]"
                                        >
                                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>Salin Nomor</span>
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Upload Bukti Transfer */}
                            <div className="mt-5">
                                <div className="mb-2 text-[12.5px] font-bold text-[#3D271A]">
                                    Unggah Foto Bukti Transfer (JPG/PNG/WebP maks. 2 MB)
                                </div>

                                <input
                                    ref={proofInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleSelectProof}
                                    className="hidden"
                                />

                                <div
                                    onClick={() => proofInputRef.current?.click()}
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            proofInputRef.current?.click();
                                        }
                                    }}
                                    className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D8C5B0] bg-[#FCF9F5] p-6 text-center transition hover:border-[#8B5A2B] hover:bg-[#FAF4EC]"
                                >
                                    {proofPreview ? (
                                        <>
                                            <img
                                                src={proofPreview}
                                                alt="Pratinjau bukti transfer"
                                                className="max-h-[200px] w-auto rounded-xl border border-[#EAE0D5] bg-white object-contain p-1"
                                            />
                                            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-[12px] font-bold text-[#15803D]">
                                                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                                                Ketuk untuk mengganti foto bukti
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <ImageIcon className="h-10 w-10 text-[#B07D4F]" aria-hidden="true" />
                                            <p className="mt-2.5 text-[14px] font-bold text-[#23140C]">
                                                Pilih Foto Bukti Transfer
                                            </p>
                                            <p className="mt-1 text-[12.5px] text-[#7C6553]">
                                                Pastikan nominal transfer beserta 3 digit kode unik terlihat jelas
                                            </p>
                                        </>
                                    )}
                                </div>

                                {errors.proof_image && (
                                    <p className="mt-1.5 text-[12.5px] font-semibold text-[#DC2626]">{errors.proof_image}</p>
                                )}
                            </div>
                        </section>
                    </div>

                    {/* KOLOM KANAN: Ringkasan Tagihan Sticky */}
                    <aside className="lg:sticky lg:top-[84px] lg:col-span-5">
                        <div className="overflow-hidden rounded-2xl border border-[#E5D6C5] bg-white shadow-[0_14px_40px_rgba(35,20,12,0.08)]">
                            <div className="bg-gradient-to-br from-[#6F451E] to-[#986333] p-5 text-white">
                                <div className="text-[11.5px] font-bold tracking-wider text-[#FBE4C8] uppercase">
                                    Ringkasan Pembayaran
                                </div>
                                <div className="mt-1 text-[20px] font-extrabold">
                                    Paket {activePackage?.name} · {activeCycle?.label}
                                </div>
                                <div className="mt-0.5 text-[12.5px] text-white/85">{activeCycle?.discount_label}</div>
                            </div>

                            <div className="p-5">
                                <dl className="space-y-2.5 text-[13.5px]">
                                    <div className="flex justify-between">
                                        <dt className="text-[#6E5847]">Harga Normal</dt>
                                        <dd className="font-semibold line-through tabular-nums text-[#9A8574]">
                                            {formatRupiah(normalAmount)}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-[#6E5847]">Potongan Promo</dt>
                                        <dd className="font-bold tabular-nums text-[#15803D]">
                                            -{formatRupiah(discountAmount)}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-[#6E5847]">Subtotal Paket</dt>
                                        <dd className="font-bold tabular-nums text-[#23140C]">{formatRupiah(promoAmount)}</dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-[#6E5847]">Kode Unik Verifikasi</dt>
                                        <dd className="font-extrabold tabular-nums text-[#8B5A2B]">
                                            +{String(uniqueCode).padStart(3, '0')}
                                        </dd>
                                    </div>
                                </dl>

                                <div className="mt-4 rounded-xl border border-[#E6D4BF] bg-[#FCF8F3] p-4">
                                    <div className="flex items-center justify-between gap-2">
                                        <div>
                                            <div className="text-[11.5px] font-bold text-[#7A6453] uppercase">
                                                Nominal Transfer Persis
                                            </div>
                                            <div className="mt-1 text-[26px] leading-none font-extrabold tracking-tight tabular-nums text-[#23140C]">
                                                {formatRupiah(exactTotal)}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleCopy(exactTotal, 'Nominal transfer persis')}
                                            className="compact-control inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D8C6B2] bg-white px-3 text-[12px] font-bold text-[#4A3222] hover:bg-[#F3EAE0]"
                                        >
                                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>Salin</span>
                                        </button>
                                    </div>
                                    <p className="mt-2 text-[11.5px] font-medium text-[#8B5A2B]">
                                        Mohon transfer tepat hingga 3 digit terakhir agar konfirmasi berjalan cepat.
                                    </p>
                                </div>

                                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#EAE0D5] bg-[#FAF6F1] p-3.5 text-[12.5px] leading-relaxed text-[#5E4A3A]">
                                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                                    <span>
                                        Setelah transfer dikonfirmasi admin, kami akan mengirim email berisi pemberitahuan aktivasi dan tautan{' '}
                                        <strong className="font-bold text-[#23140C]">Silakan login di sini</strong>.
                                    </span>
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="mt-5 flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] text-[14.5px] font-extrabold text-white shadow-sm transition hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-60"
                                >
                                    <Check className="h-4 w-4" aria-hidden="true" />
                                    <span>{processing ? 'Mengirim Bukti...' : 'Kirim Bukti Pembayaran'}</span>
                                </button>
                            </div>
                        </div>
                    </aside>
                </form>
            </main>
        </div>
    );
}
