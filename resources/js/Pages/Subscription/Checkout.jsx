import { useEffect, useRef, useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    Building2,
    Check,
    CheckCircle2,
    Copy,
    Crown,
    Image as ImageIcon,
    Lock,
    Mail,
    Phone,
    ShieldCheck,
    Sparkles,
    Upload,
    User as UserIcon,
    X,
} from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import { formatRupiah } from '../../utils/format';
import { kasirToast } from '../../utils/swal';

const CYCLE_OPTIONS = [
    { key: 'monthly', label: '1 Bulan', badge: 'Promo Bln 1', months: 1 },
    { key: 'semiannual', label: '6 Bulan', badge: 'Hemat 10%', months: 6 },
    { key: 'annual', label: '12 Bulan', badge: 'Hemat 20%', months: 12 },
];

const PLAN_HIGHLIGHTS = {
    starter: [
        '1 Pemilik + Akun Kasir karyawan',
        'Diskon transaksi & logo di struk 58 mm',
        'Laporan harian, stok opsional, & shift kasir',
        'Ekspor/impor data (CSV, XML, XLSX) & chat admin',
    ],
    bisnis: [
        '1 Pemilik + hingga 10 Akun Kasir',
        'Seluruh fitur Starter + laporan profit (HPP)',
        'Member pelanggan, poin belanja, & voucher',
        'Kitchen Display System (KDS) & chat prioritas',
    ],
};

function splitRupiahWithUnique(totalAmount) {
    const formatted = formatRupiah(totalAmount);
    if (formatted.length <= 3) {
        return { prefix: '', tail: formatted };
    }
    return {
        prefix: formatted.slice(0, -3),
        tail: formatted.slice(-3),
    };
}

export default function SubscriptionCheckout({
    initialPlan = 'starter',
    initialCycle = 'monthly',
    suggestedUniqueCode = 123,
    channels = [],
    paidPackages = {},
}) {
    const { auth } = usePage().props;
    const user = auth?.user;
    const outlet = auth?.outlet;
    const isLoggedInOwner = Boolean(user && user.role === 'owner');

    const proofInputRef = useRef(null);
    const [step, setStep] = useState(1);
    const [stepError, setStepError] = useState('');
    const [proofError, setProofError] = useState('');
    const [proofPreview, setProofPreview] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [copiedField, setCopiedField] = useState(null);

    const { data, setData, post, processing, errors } = useForm({
        plan: initialPlan,
        billing_cycle: initialCycle,
        payment_channel: channels[0]?.key || 'dana',
        unique_code: suggestedUniqueCode,
        owner_name: user?.name || '',
        email: user?.email || '',
        buyer_phone: '',
        outlet_name: outlet?.name || '',
        proof_image: null,
    });

    // Jika validasi menemukan error di identitas pembeli, kembali otomatis ke Langkah 1
    useEffect(() => {
        if (errors.owner_name || errors.email || errors.buyer_phone || errors.outlet_name) {
            setStep(1);
        } else if (errors.proof_image || errors.payment_channel) {
            setStep(2);
        }
    }, [errors]);

    const activePackage = paidPackages[data.plan] || paidPackages.starter;
    const activeCycle = activePackage?.cycles?.[data.billing_cycle] || activePackage?.cycles?.monthly;
    const activeChannel = channels.find((c) => c.key === data.payment_channel) || channels[0];

    const normalAmount = activeCycle?.normal_price || 0;
    const promoAmount = activeCycle?.promo_price || 0;
    const discountAmount = Math.max(0, normalAmount - promoAmount);
    const uniqueCode = Number(data.unique_code || 0);
    const exactTotal = promoAmount + uniqueCode;
    const splitExact = splitRupiahWithUnique(exactTotal);
    const isBisnisSelected = data.plan === 'bisnis';

    const handleCopy = async (text, label, fieldKey) => {
        try {
            await navigator.clipboard.writeText(String(text));
            setCopiedField(fieldKey);
            setTimeout(() => setCopiedField((prev) => (prev === fieldKey ? null : prev)), 2000);
            kasirToast.fire({ icon: 'success', iconColor: '#15803D', title: `${label} berhasil disalin.` });
        } catch {
            kasirToast.fire({ icon: 'info', iconColor: '#8B5A2B', title: `Silakan salin manual: ${text}` });
        }
    };

    const handleContinueToPayment = () => {
        setStepError('');

        if (!data.owner_name.trim()) {
            setStepError('Masukkan nama lengkap pembeli terlebih dahulu.');
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
            setStepError('Masukkan alamat email aktif yang valid untuk menerima notifikasi aktivasi.');
            return;
        }
        if (data.buyer_phone.replace(/\D/g, '').length < 9) {
            setStepError('Masukkan nomor WhatsApp aktif minimal 9 digit.');
            return;
        }
        if (!data.outlet_name.trim()) {
            setStepError('Masukkan nama outlet atau kafe Anda.');
            return;
        }

        setStep(2);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const compressProofImage = (file) =>
        new Promise((resolve) => {
            if (file.size <= 1.2 * 1024 * 1024) {
                resolve(file);
                return;
            }

            const img = new Image();
            const objectUrl = URL.createObjectURL(file);
            img.onload = () => {
                URL.revokeObjectURL(objectUrl);
                const maxDim = 1600;
                let { width, height } = img;
                if (width > maxDim || height > maxDim) {
                    const ratio = Math.min(maxDim / width, maxDim / height);
                    width = Math.round(width * ratio);
                    height = Math.round(height * ratio);
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    resolve(file);
                    return;
                }
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob(
                    (blob) => {
                        if (!blob) {
                            resolve(file);
                            return;
                        }
                        const cleanName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
                        resolve(new File([blob], cleanName, { type: 'image/jpeg', lastModified: Date.now() }));
                    },
                    'image/jpeg',
                    0.82,
                );
            };
            img.onerror = () => {
                URL.revokeObjectURL(objectUrl);
                resolve(file);
            };
            img.src = objectUrl;
        });

    const processProofFile = async (file) => {
        if (!file) {
            return;
        }

        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            setProofError('Format gambar tidak didukung. Pilih foto bukti transfer berformat JPG, PNG, atau WebP.');
            return;
        }

        setProofError('');
        const readyFile = await compressProofImage(file);

        if (readyFile.size > 2 * 1024 * 1024) {
            setProofError('Ukuran foto bukti transfer masih melebihi 2 MB. Pilih gambar dengan ukuran lebih kecil.');
            return;
        }

        setData('proof_image', readyFile);
        setProofPreview(URL.createObjectURL(readyFile));
    };

    const handleSelectProof = async (e) => {
        const file = e.target.files?.[0];
        await processProofFile(file);
    };

    const handleDropProof = async (e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer?.files?.[0];
        await processProofFile(file);
    };

    const handleRemoveProof = (e) => {
        e.stopPropagation();
        setData('proof_image', null);
        setProofPreview(null);
        setProofError('');
        if (proofInputRef.current) {
            proofInputRef.current.value = '';
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (step === 1) {
            handleContinueToPayment();
            return;
        }

        if (!data.proof_image) {
            setProofError('Unggah foto bukti transfer terlebih dahulu sebelum mengonfirmasi pembayaran.');
            return;
        }

        setProofError('');
        post('/paket/bayar', {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    return (
        <div className="min-h-dvh bg-[#F7F4EF] text-[#1A110B]">
            <Head title={`Checkout Paket ${activePackage?.name || 'Starter'}`} />

            {/* Header Checkout Bersih & Elegan */}
            <header className="sticky top-0 z-30 border-b border-[#E5D9CA] bg-white/95 backdrop-blur-md">
                <div className="mx-auto flex h-[68px] max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
                    <Link href="/" className="inline-flex shrink-0 items-center focus:outline-none">
                        <BrandLogo size={25} textClassName="text-[18px]" />
                    </Link>

                    {/* Indikator 3 Tahapan Pembayaran Desktop */}
                    <ol className="hidden items-center gap-2.5 text-[12.5px] md:flex" aria-label="Tahapan pembayaran">
                        {[
                            { num: 1, label: 'Paket & Identitas' },
                            { num: 2, label: 'Transfer & Bukti' },
                            { num: 3, label: 'Konfirmasi' },
                        ].map((item, idx) => {
                            const done = step > item.num;
                            const active = step === item.num;
                            return (
                                <li key={item.num} className="flex items-center gap-2.5">
                                    <div
                                        className={`inline-flex items-center gap-2 rounded-full py-1 pr-3 pl-1.5 transition ${
                                            active
                                                ? 'bg-[#FAF1E6] text-[#6F451E]'
                                                : done
                                                  ? 'text-[#15803D]'
                                                  : 'text-[#968374]'
                                        }`}
                                    >
                                        <span
                                            className={`flex h-6 w-6 items-center justify-center rounded-full text-[11.5px] font-extrabold ${
                                                done
                                                    ? 'bg-[#DCFCE7] text-[#15803D]'
                                                    : active
                                                      ? 'bg-[#8B5A2B] text-white'
                                                      : 'bg-[#EFE6DC] text-[#8B7665]'
                                            }`}
                                        >
                                            {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : item.num}
                                        </span>
                                        <span className="font-bold">{item.label}</span>
                                    </div>
                                    {idx < 2 && (
                                        <span
                                            className={`h-px w-7 ${done ? 'bg-[#BBF7D0]' : 'bg-[#DFD2C3]'}`}
                                            aria-hidden="true"
                                        />
                                    )}
                                </li>
                            );
                        })}
                    </ol>

                    <Link
                        href={isLoggedInOwner ? '/dashboard' : '/'}
                        className="compact-control inline-flex h-[38px] items-center gap-1.5 rounded-xl border border-[#E5D9CA] bg-[#FCF9F5] px-3.5 text-[12.5px] font-bold text-[#4A3222] transition hover:border-[#C7A27E] hover:bg-[#FAF1E6]"
                    >
                        <ArrowLeft className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                        <span className="hidden sm:inline">{isLoggedInOwner ? 'Kembali ke Dashboard' : 'Beranda'}</span>
                    </Link>
                </div>

                {/* Indikator Tahapan Mobile */}
                <div className="flex items-center justify-center gap-2 border-t border-[#EFE6DC] bg-[#FCF9F5] px-4 py-2 text-[12px] font-bold md:hidden">
                    <span className={step === 1 ? 'text-[#8B5A2B]' : 'text-[#15803D]'}>1. Identitas</span>
                    <span className="text-[#C9B9A7]">&rarr;</span>
                    <span className={step === 2 ? 'text-[#8B5A2B]' : 'text-[#968374]'}>2. Transfer &amp; Bukti</span>
                    <span className="text-[#C9B9A7]">&rarr;</span>
                    <span className="text-[#968374]">3. Konfirmasi</span>
                </div>
            </header>

            <main className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-9">
                <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                    {/* PANEL KIRI (7 COL): LANGKAH AKTIF */}
                    <div className="space-y-5 lg:col-span-7">
                        {step === 1 ? (
                            <>
                                {/* Kartu Pilihan Paket & Durasi */}
                                <section className="animate-pos-item rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-[0_4px_20px_rgba(26,17,11,0.03)] sm:p-6">
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <h1 className="text-[19px] font-extrabold tracking-tight text-[#1A110B]">
                                                Paket &amp; Durasi Langganan
                                            </h1>
                                            <p className="mt-0.5 text-[13px] text-[#7A6250]">
                                                Pilih paket dan durasi berlangganan yang paling efisien untuk operasional kafe Anda.
                                            </p>
                                        </div>
                                        {isLoggedInOwner && (
                                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EEDCC7] bg-[#FAF1E6] px-3 py-1 text-[11.5px] font-extrabold text-[#7C4E23]">
                                                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                                                <span>Upgrade Outlet Aktif</span>
                                            </span>
                                        )}
                                    </div>

                                    {/* Kartu Pilih Starter vs Bisnis */}
                                    <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                        {['starter', 'bisnis'].map((planKey) => {
                                            const pkg = paidPackages[planKey];
                                            const selected = data.plan === planKey;
                                            const cyclePrice = pkg?.cycles?.[data.billing_cycle]?.promo_price || 0;
                                            const cycleNormal = pkg?.cycles?.[data.billing_cycle]?.normal_price || 0;
                                            const cycleSave = Math.max(0, cycleNormal - cyclePrice);
                                            const isBisnis = planKey === 'bisnis';
                                            const TierIcon = isBisnis ? Crown : Sparkles;

                                            return (
                                                <button
                                                    key={planKey}
                                                    type="button"
                                                    onClick={() => setData('plan', planKey)}
                                                    className={`relative flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition-all duration-200 ${
                                                        selected
                                                            ? 'border-[#8B5A2B] bg-gradient-to-b from-[#FFFDF9] to-[#FAF2E7] shadow-[0_10px_24px_-10px_rgba(139,90,43,0.28)]'
                                                            : 'border-[#EAE0D5] bg-white hover:border-[#CBB69E] hover:bg-[#FCF9F5]'
                                                    }`}
                                                >
                                                    <div>
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span
                                                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold ${
                                                                    isBisnis
                                                                        ? 'bg-[#FEF3C7] text-[#B45309]'
                                                                        : 'bg-[#FAF1E6] text-[#8B5A2B]'
                                                                }`}
                                                            >
                                                                <TierIcon className="h-3 w-3" aria-hidden="true" />
                                                                <span>{isBisnis ? 'Paling Lengkap' : 'Outlet Aktif'}</span>
                                                            </span>

                                                            <span
                                                                className={`flex h-5 w-5 items-center justify-center rounded-full border transition ${
                                                                    selected
                                                                        ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white'
                                                                        : 'border-[#D1C1B0] bg-white'
                                                                }`}
                                                            >
                                                                {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                                                            </span>
                                                        </div>

                                                        <div className="mt-2.5 text-[16.5px] font-extrabold text-[#1A110B]">
                                                            Paket {pkg?.name}
                                                        </div>
                                                        <p className="mt-1 text-[12px] leading-relaxed text-[#6E5644]">
                                                            {isBisnis
                                                                ? 'Hingga 10 akun kasir, laporan profit (HPP), member, & KDS'
                                                                : 'Akun kasir, laporan harian, stok opsional, & struk berlogo'}
                                                        </p>
                                                    </div>

                                                    <div className="mt-4 border-t border-[#EFE6DC] pt-3 tabular-nums">
                                                        <div className="flex flex-wrap items-baseline gap-2">
                                                            <span className="text-[20px] font-extrabold text-[#1A110B]">
                                                                {formatRupiah(cyclePrice)}
                                                            </span>
                                                            {cycleNormal > cyclePrice && (
                                                                <span className="text-[12px] font-semibold line-through text-[#9A8472]">
                                                                    {formatRupiah(cycleNormal)}
                                                                </span>
                                                            )}
                                                        </div>
                                                        {cycleSave > 0 && (
                                                            <div className="mt-0.5 text-[11px] font-extrabold text-[#15803D]">
                                                                Hemat {formatRupiah(cycleSave)}
                                                            </div>
                                                        )}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Pilih Durasi Langganan */}
                                    <div className="mt-5">
                                        <div className="mb-2 flex items-center justify-between">
                                            <span className="text-[12.5px] font-extrabold text-[#2B1C14]">
                                                Pilih Durasi Langganan
                                            </span>
                                            <span className="text-[11.5px] font-semibold text-[#856D5B]">
                                                Durasi lebih panjang lebih hemat
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-3 gap-2.5">
                                            {CYCLE_OPTIONS.map((opt) => {
                                                const active = data.billing_cycle === opt.key;
                                                const optCycle = activePackage?.cycles?.[opt.key];
                                                const perMonth = optCycle
                                                    ? Math.round((optCycle.promo_price || 0) / opt.months)
                                                    : 0;

                                                return (
                                                    <button
                                                        key={opt.key}
                                                        type="button"
                                                        onClick={() => setData('billing_cycle', opt.key)}
                                                        className={`flex flex-col items-center justify-center rounded-xl border-2 px-3 py-3 text-center transition-all ${
                                                            active
                                                                ? 'border-[#8B5A2B] bg-[#FAF1E6] text-[#6F451E] shadow-xs'
                                                                : 'border-[#EAE0D5] bg-[#FCF9F5] text-[#4A3425] hover:border-[#C7A27E] hover:bg-white'
                                                        }`}
                                                    >
                                                        <span className="text-[13.5px] font-extrabold">{opt.label}</span>
                                                        <span
                                                            className={`mt-1 rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${
                                                                active
                                                                    ? 'bg-[#8B5A2B] text-white'
                                                                    : 'bg-[#EFE6DC] text-[#7C4E23]'
                                                            }`}
                                                        >
                                                            {opt.badge}
                                                        </span>
                                                        {perMonth > 0 && (
                                                            <span className="mt-1 text-[11px] font-semibold text-[#856D5B] tabular-nums">
                                                                {formatRupiah(perMonth)}/bln
                                                            </span>
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </section>

                                {/* Kartu Identitas Pembeli */}
                                <section className="animate-pos-item rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-[0_4px_20px_rgba(26,17,11,0.03)] sm:p-6">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <h2 className="text-[17px] font-extrabold tracking-tight text-[#1A110B]">
                                                Data Identitas Pembeli
                                            </h2>
                                            <p className="mt-0.5 text-[12.5px] text-[#7A6250]">
                                                Digunakan untuk penerbitan tagihan dan pemberitahuan aktivasi via email.
                                            </p>
                                        </div>
                                        {isLoggedInOwner && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-extrabold text-[#15803D]">
                                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                <span>Terisi Otomatis</span>
                                            </span>
                                        )}
                                    </div>

                                    {stepError && (
                                        <div className="animate-pos-item mt-4 flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] font-semibold text-[#B91C1C]">
                                            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            <span>{stepError}</span>
                                        </div>
                                    )}

                                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label
                                                htmlFor="buyer_name"
                                                className="mb-1.5 block text-[12.5px] font-bold text-[#3D271A]"
                                            >
                                                Nama Lengkap Pembeli
                                            </label>
                                            <div className="relative">
                                                <UserIcon
                                                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9A8472]"
                                                    aria-hidden="true"
                                                />
                                                <input
                                                    id="buyer_name"
                                                    type="text"
                                                    required
                                                    value={data.owner_name}
                                                    onChange={(e) => setData('owner_name', e.target.value)}
                                                    placeholder="Contoh: Andi Pratama"
                                                    className="h-[46px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-3.5 pl-10 text-[14px] font-semibold text-[#1A110B] transition outline-none focus:border-[#8B5A2B] focus:bg-white focus:ring-2 focus:ring-[#8B5A2B]/12"
                                                />
                                            </div>
                                            {errors.owner_name && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                                    {errors.owner_name}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="buyer_email"
                                                className="mb-1.5 block text-[12.5px] font-bold text-[#3D271A]"
                                            >
                                                Alamat Email Aktif
                                            </label>
                                            <div className="relative">
                                                <Mail
                                                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9A8472]"
                                                    aria-hidden="true"
                                                />
                                                <input
                                                    id="buyer_email"
                                                    type="email"
                                                    required
                                                    readOnly={isLoggedInOwner}
                                                    value={data.email}
                                                    onChange={(e) => setData('email', e.target.value)}
                                                    placeholder="nama@gmail.com"
                                                    className={`h-[46px] w-full rounded-xl border border-[#DFD1C2] pr-3.5 pl-10 text-[14px] font-semibold transition outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/12 ${
                                                        isLoggedInOwner
                                                            ? 'bg-[#F4EFE9] text-[#6E5644]'
                                                            : 'bg-[#FCF9F5] text-[#1A110B] focus:bg-white'
                                                    }`}
                                                />
                                            </div>
                                            <p className="mt-1 text-[11.5px] text-[#856D5B]">
                                                {isLoggedInOwner
                                                    ? 'Terkunci ke email akun pemilik outlet aktif.'
                                                    : 'Notifikasi aktivasi & tautan login dikirim ke email ini.'}
                                            </p>
                                            {errors.email && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                                    {errors.email}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="buyer_phone"
                                                className="mb-1.5 block text-[12.5px] font-bold text-[#3D271A]"
                                            >
                                                Nomor WhatsApp Aktif
                                            </label>
                                            <div className="relative">
                                                <Phone
                                                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9A8472]"
                                                    aria-hidden="true"
                                                />
                                                <input
                                                    id="buyer_phone"
                                                    type="tel"
                                                    inputMode="tel"
                                                    required
                                                    value={data.buyer_phone}
                                                    onChange={(e) =>
                                                        setData(
                                                            'buyer_phone',
                                                            e.target.value.replace(/[^0-9+\-\s]/g, '').slice(0, 20),
                                                        )
                                                    }
                                                    placeholder="Contoh: 081234567890"
                                                    className="h-[46px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-3.5 pl-10 text-[14px] font-semibold tabular-nums text-[#1A110B] transition outline-none focus:border-[#8B5A2B] focus:bg-white focus:ring-2 focus:ring-[#8B5A2B]/12"
                                                />
                                            </div>
                                            {errors.buyer_phone && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                                    {errors.buyer_phone}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="buyer_outlet"
                                                className="mb-1.5 block text-[12.5px] font-bold text-[#3D271A]"
                                            >
                                                Nama Outlet / Kafe
                                            </label>
                                            <div className="relative">
                                                <Building2
                                                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9A8472]"
                                                    aria-hidden="true"
                                                />
                                                <input
                                                    id="buyer_outlet"
                                                    type="text"
                                                    required
                                                    value={data.outlet_name}
                                                    onChange={(e) => setData('outlet_name', e.target.value)}
                                                    placeholder="Contoh: Kafe Putak"
                                                    className="h-[46px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-3.5 pl-10 text-[14px] font-semibold text-[#1A110B] transition outline-none focus:border-[#8B5A2B] focus:bg-white focus:ring-2 focus:ring-[#8B5A2B]/12"
                                                />
                                            </div>
                                            {errors.outlet_name && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                                    {errors.outlet_name}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="mt-6 flex flex-col justify-between gap-3 border-t border-[#EFE6DC] pt-5 sm:flex-row sm:items-center">
                                        <p className="text-[12.5px] text-[#7A6250]">
                                            {isLoggedInOwner
                                                ? 'Paket outlet aktif Anda otomatis diperbarui begitu pembayaran dikonfirmasi.'
                                                : 'Tidak perlu membuat password sekarang. Akses login diaktifkan setelah verifikasi.'}
                                        </p>
                                        <button
                                            type="button"
                                            onClick={handleContinueToPayment}
                                            className="inline-flex h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-6 text-[14px] font-extrabold text-white shadow-[0_10px_24px_-8px_rgba(139,90,43,0.45)] transition hover:from-[#8B5A2B] hover:to-[#6F451E] active:scale-[0.99]"
                                        >
                                            <span>Lanjut ke Pembayaran</span>
                                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    </div>
                                </section>
                            </>
                        ) : (
                            <>
                                {/* Ringkasan Identitas Ringkas di Langkah 2 */}
                                <div className="animate-pos-item flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D9CA] bg-white px-5 py-4 shadow-2xs">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                            <Building2 className="h-5 w-5" aria-hidden="true" />
                                        </span>
                                        <div className="min-w-0 text-[13.5px]">
                                            <div className="truncate font-extrabold text-[#1A110B]">
                                                {data.owner_name} ·{' '}
                                                <span className="text-[#8B5A2B]">{data.outlet_name}</span>
                                            </div>
                                            <div className="mt-0.5 truncate text-[12px] font-medium text-[#7A6250] tabular-nums">
                                                {data.email} · WA {data.buyer_phone}
                                            </div>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setStep(1)}
                                        className="compact-control rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3.5 py-2 text-[12px] font-bold text-[#4A3222] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6]"
                                    >
                                        Ubah Data
                                    </button>
                                </div>

                                {/* Kartu Instruksi Transfer 3 Sub-Tahap */}
                                <section className="animate-pos-item space-y-6 rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-[0_4px_20px_rgba(26,17,11,0.03)] sm:p-6">
                                    <div>
                                        <h2 className="text-[19px] font-extrabold tracking-tight text-[#1A110B]">
                                            Transfer &amp; Unggah Bukti
                                        </h2>
                                        <p className="mt-0.5 text-[13px] text-[#7A6250]">
                                            Selesaikan 3 langkah singkat berikut untuk mengaktifkan paket Anda.
                                        </p>
                                    </div>

                                    {/* Sub-Tahap 1: Pilih Rekening Resmi */}
                                    <div>
                                        <div className="mb-2.5 flex items-center gap-2">
                                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FAF1E6] text-[11.5px] font-extrabold text-[#8B5A2B]">
                                                1
                                            </span>
                                            <span className="text-[13px] font-extrabold text-[#1A110B]">
                                                Pilih Rekening Tujuan Resmi KasirKopi
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                                            {channels.map((ch) => {
                                                const active = data.payment_channel === ch.key;
                                                const logoSrc = ch.logo || `/images/payments/${ch.key}.svg`;
                                                return (
                                                    <button
                                                        key={ch.key}
                                                        type="button"
                                                        onClick={() => setData('payment_channel', ch.key)}
                                                        className={`relative flex flex-row items-center justify-between rounded-xl border-2 px-4 py-3.5 text-left transition-all sm:flex-col sm:items-start ${
                                                            active
                                                                ? 'border-[#8B5A2B] bg-[#FFFBF6] shadow-[0_6px_16px_-6px_rgba(139,90,43,0.22)]'
                                                                : 'border-[#EAE0D5] bg-white hover:border-[#C7A27E] hover:bg-[#FCF9F5]'
                                                        }`}
                                                    >
                                                        <div className="flex h-[28px] items-center">
                                                            <img
                                                                src={logoSrc}
                                                                alt={`Logo ${ch.label}`}
                                                                className="h-[22px] w-auto max-w-[104px] object-contain object-left sm:h-[24px]"
                                                            />
                                                        </div>

                                                        <div className="flex items-center gap-2 sm:mt-2.5 sm:w-full sm:justify-between">
                                                            <span className="text-[11.5px] font-semibold text-[#7A6250]">
                                                                {ch.type}
                                                            </span>
                                                            <span
                                                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                                                    active
                                                                        ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white'
                                                                        : 'border-[#D1C1B0] bg-white'
                                                                }`}
                                                            >
                                                                {active && (
                                                                    <Check className="h-2.5 w-2.5" aria-hidden="true" />
                                                                )}
                                                            </span>
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Sub-Tahap 2: Salin Nomor & Nominal Persis */}
                                    {activeChannel && (
                                        <div>
                                            <div className="mb-2.5 flex items-center gap-2">
                                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FAF1E6] text-[11.5px] font-extrabold text-[#8B5A2B]">
                                                    2
                                                </span>
                                                <span className="text-[13px] font-extrabold text-[#1A110B]">
                                                    Transfer Sesuai Nominal Persis
                                                </span>
                                            </div>

                                            <div className="divide-y divide-[#EDE3D7] overflow-hidden rounded-2xl border border-[#E5D6C5] bg-gradient-to-b from-[#FCF9F5] to-[#FAF4EC]">
                                                <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <img
                                                                src={
                                                                    activeChannel.logo ||
                                                                    `/images/payments/${activeChannel.key}.svg`
                                                                }
                                                                alt={`Logo ${activeChannel.label}`}
                                                                className="h-[20px] w-auto max-w-[92px] object-contain"
                                                            />
                                                            <span className="text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                                                · {activeChannel.type}
                                                            </span>
                                                        </div>
                                                        <div className="mt-2 text-[22px] font-extrabold tracking-tight tabular-nums text-[#1A110B]">
                                                            {activeChannel.number}
                                                        </div>
                                                        <div className="text-[12.5px] font-semibold text-[#5C4433]">
                                                            a.n. {activeChannel.account_name}
                                                        </div>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleCopy(
                                                                activeChannel.number,
                                                                `Nomor ${activeChannel.label}`,
                                                                'account',
                                                            )
                                                        }
                                                        className={`compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border px-4 text-[12.5px] font-bold shadow-2xs transition ${
                                                            copiedField === 'account'
                                                                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                                                                : 'border-[#DFD1C2] bg-white text-[#3D271A] hover:border-[#8B5A2B] hover:bg-[#FAF1E6]'
                                                        }`}
                                                    >
                                                        {copiedField === 'account' ? (
                                                            <>
                                                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                                                <span>Tersalin</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                                                <span>Salin Nomor</span>
                                                            </>
                                                        )}
                                                    </button>
                                                </div>

                                                <div className="flex flex-wrap items-center justify-between gap-3 bg-white/60 p-4">
                                                    <div>
                                                        <div className="text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                                            Nominal Transfer Persis
                                                        </div>
                                                        <div className="mt-1.5 flex items-baseline text-[28px] leading-none font-extrabold tracking-tight tabular-nums text-[#1A110B]">
                                                            <span>{splitExact.prefix}</span>
                                                            <span className="ml-0.5 rounded-lg bg-[#FEF3C7] px-1.5 py-0.5 text-[#92400E] ring-1 ring-[#F59E0B]/40">
                                                                {splitExact.tail}
                                                            </span>
                                                        </div>
                                                        <p className="mt-2 text-[12px] font-medium text-[#7C4E23]">
                                                            Sertakan 3 angka terakhir agar verifikasi berjalan cepat.
                                                        </p>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleCopy(exactTotal, 'Nominal transfer persis', 'amount')
                                                        }
                                                        className={`compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl px-4 text-[12.5px] font-extrabold shadow-2xs transition ${
                                                            copiedField === 'amount'
                                                                ? 'bg-[#16A34A] text-white'
                                                                : 'bg-gradient-to-b from-[#9A6535] to-[#7D4F25] text-white hover:from-[#8B5A2B] hover:to-[#6F451E]'
                                                        }`}
                                                    >
                                                        {copiedField === 'amount' ? (
                                                            <>
                                                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                                                <span>Tersalin</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                                                <span>Salin Nominal</span>
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Sub-Tahap 3: Unggah Bukti Transfer (Drag & Drop) */}
                                    <div>
                                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FAF1E6] text-[11.5px] font-extrabold text-[#8B5A2B]">
                                                    3
                                                </span>
                                                <span className="text-[13px] font-extrabold text-[#1A110B]">
                                                    Unggah Bukti Transfer
                                                </span>
                                            </div>
                                            <span className="text-[11.5px] font-semibold text-[#856D5B]">
                                                JPG / PNG / WebP · Maks. 2 MB
                                            </span>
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
                                            onDragOver={(e) => {
                                                e.preventDefault();
                                                setIsDragging(true);
                                            }}
                                            onDragLeave={() => setIsDragging(false)}
                                            onDrop={handleDropProof}
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault();
                                                    proofInputRef.current?.click();
                                                }
                                            }}
                                            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
                                                isDragging
                                                    ? 'border-[#8B5A2B] bg-[#FAF1E6]'
                                                    : proofPreview
                                                      ? 'border-[#BBF7D0] bg-[#F7FDF9]'
                                                      : 'border-[#D9C7B4] bg-[#FCF9F5] hover:border-[#8B5A2B] hover:bg-[#FAF1E6]/60'
                                            }`}
                                        >
                                            {proofPreview ? (
                                                <div className="w-full space-y-3">
                                                    <img
                                                        src={proofPreview}
                                                        alt="Pratinjau bukti transfer"
                                                        className="mx-auto max-h-[210px] w-auto rounded-xl border border-[#E5D9CA] bg-white object-contain p-1 shadow-2xs"
                                                    />
                                                    <div className="flex flex-wrap items-center justify-center gap-2">
                                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3.5 py-1.5 text-[12px] font-extrabold text-[#15803D]">
                                                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                                                            <span>Ganti Foto Bukti</span>
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={handleRemoveProof}
                                                            className="compact-control inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-white px-3 py-1.5 text-[12px] font-bold text-[#B91C1C] hover:bg-[#FEF2F2]"
                                                        >
                                                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                                                            <span>Hapus</span>
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#EEDCC7] bg-[#FAF1E6] text-[#8B5A2B]">
                                                        <ImageIcon className="h-6 w-6" aria-hidden="true" />
                                                    </div>
                                                    <p className="mt-3 text-[14px] font-extrabold text-[#1A110B]">
                                                        Seret foto ke sini atau ketuk untuk memilih berkas
                                                    </p>
                                                    <p className="mt-1 text-[12px] text-[#7A6250]">
                                                        Pastikan tanggal, tujuan transfer, dan nominal persis terlihat jelas
                                                    </p>
                                                </>
                                            )}
                                        </div>

                                        {(proofError || errors.proof_image) && (
                                            <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[12.5px] font-semibold text-[#B91C1C]">
                                                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                                <span>{proofError || errors.proof_image}</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex flex-col-reverse gap-3 border-t border-[#EFE6DC] pt-5 sm:flex-row sm:items-center sm:justify-between">
                                        <button
                                            type="button"
                                            onClick={() => setStep(1)}
                                            className="inline-flex h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-5 text-[13.5px] font-bold text-[#4A3222] transition hover:bg-[#FAF1E6]"
                                        >
                                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                            <span>Kembali</span>
                                        </button>

                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="inline-flex h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-6 text-[14px] font-extrabold text-white shadow-[0_10px_24px_-8px_rgba(139,90,43,0.45)] transition hover:from-[#8B5A2B] hover:to-[#6F451E] active:scale-[0.99] disabled:opacity-60 sm:flex-initial"
                                        >
                                            <Check className="h-4 w-4" aria-hidden="true" />
                                            <span>
                                                {processing ? 'Mengirim Bukti...' : 'Konfirmasi & Kirim Bukti Pembayaran'}
                                            </span>
                                        </button>
                                    </div>
                                </section>
                            </>
                        )}
                    </div>

                    {/* PANEL KANAN (5 COL): RINGKASAN PESANAN PREMIUM TEMA COKLAT KOPI TERANG */}
                    <aside className="lg:sticky lg:top-[88px] lg:col-span-5">
                        <div className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-[0_12px_36px_rgba(26,17,11,0.06)]">
                            {/* Header Ringkasan Hangat Elegan (Tanpa Blok Hitam Gelap) */}
                            <div className="border-b border-[#EADBC9] bg-gradient-to-br from-[#FCF7F0] via-[#F7ECDE] to-[#F1DFC9] px-6 py-5">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-extrabold tracking-[0.12em] text-[#8B5A2B] uppercase">
                                        Ringkasan Pesanan
                                    </span>
                                    {activeCycle?.discount_label && (
                                        <span className="rounded-full bg-[#8B5A2B] px-2.5 py-0.5 text-[10.5px] font-extrabold text-white shadow-2xs">
                                            {activeCycle.discount_label}
                                        </span>
                                    )}
                                </div>

                                <div className="mt-3 flex items-center gap-3">
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E3CEB6] bg-white text-[#8B5A2B] shadow-2xs">
                                        {isBisnisSelected ? (
                                            <Crown className="h-5 w-5" aria-hidden="true" />
                                        ) : (
                                            <Sparkles className="h-5 w-5" aria-hidden="true" />
                                        )}
                                    </span>
                                    <div>
                                        <div className="text-[20px] leading-tight font-extrabold tracking-tight text-[#1A110B]">
                                            KasirKopi {activePackage?.name}
                                        </div>
                                        <div className="mt-0.5 text-[12.5px] font-semibold text-[#6E5644]">
                                            {activeCycle?.label}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Manfaat Paket */}
                            <div className="border-b border-[#EFE6DC] px-6 py-4">
                                <div className="mb-2.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                    Termasuk dalam paket ini
                                </div>
                                <ul className="space-y-2 text-[13px] font-medium text-[#3D271A]">
                                    {(PLAN_HIGHLIGHTS[data.plan] || PLAN_HIGHLIGHTS.starter).map((item) => (
                                        <li key={item} className="flex items-start gap-2.5">
                                            <CheckCircle2
                                                className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5A2B]"
                                                aria-hidden="true"
                                            />
                                            <span>{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {/* Rincian Biaya */}
                            <div className="px-6 py-5">
                                <dl className="space-y-2.5 text-[13.5px] tabular-nums">
                                    <div className="flex justify-between">
                                        <dt className="text-[#7A6250]">Harga Normal</dt>
                                        <dd className="font-semibold line-through text-[#9A8472]">
                                            {formatRupiah(normalAmount)}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-[#7A6250]">Potongan Promo</dt>
                                        <dd className="font-bold text-[#15803D]">-{formatRupiah(discountAmount)}</dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-[#7A6250]">Subtotal Paket</dt>
                                        <dd className="font-bold text-[#1A110B]">{formatRupiah(promoAmount)}</dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-[#7A6250]">Admin Fee</dt>
                                        <dd className="font-bold text-[#8B5A2B]">+{formatRupiah(uniqueCode)}</dd>
                                    </div>
                                </dl>

                                <div className="mt-4 flex items-baseline justify-between border-t border-dashed border-[#DFD0BE] pt-4">
                                    <span className="text-[14px] font-extrabold text-[#1A110B]">Total Transfer</span>
                                    <span className="text-[25px] font-extrabold tracking-tight tabular-nums text-[#8B5A2B]">
                                        {formatRupiah(exactTotal)}
                                    </span>
                                </div>

                                {/* Strip Jaminan Ringkas & Profesional */}
                                <div className="mt-5 grid grid-cols-1 gap-2 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-3.5 text-[12px] text-[#5C4433]">
                                    <div className="flex items-center gap-2.5">
                                        <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                                        <span>Verifikasi langsung dari mutasi rekening resmi KasirKopi</span>
                                    </div>
                                    <div className="flex items-center gap-2.5">
                                        <Mail className="h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                                        <span>
                                            {isLoggedInOwner
                                                ? 'Aktivasi otomatis ke outlet Anda + notifikasi email'
                                                : 'Notifikasi aktivasi & tautan login dikirim ke email'}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2.5">
                                        <Lock className="h-4 w-4 shrink-0 text-[#856D5B]" aria-hidden="true" />
                                        <span>Privasi identitas pembeli &amp; data outlet terjaga aman</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </aside>
                </form>
            </main>
        </div>
    );
}
