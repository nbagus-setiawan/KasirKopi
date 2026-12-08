import { useEffect, useRef, useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Building2,
    Check,
    CheckCircle2,
    Copy,
    Image as ImageIcon,
    Lock,
    Mail,
    Phone,
    ShieldCheck,
    Upload,
    User as UserIcon,
} from 'lucide-react';
import BrandLogo from '../../Components/BrandLogo';
import { formatRupiah } from '../../utils/format';
import { kasirToast } from '../../utils/swal';

const CYCLE_OPTIONS = [
    { key: 'monthly', label: '1 Bulan', badge: 'Promo Bln 1' },
    { key: 'semiannual', label: '6 Bulan', badge: 'Hemat 10%' },
    { key: 'annual', label: '12 Bulan', badge: 'Hemat 20%' },
];

const PLAN_HIGHLIGHTS = {
    starter: [
        '1 Pemilik + Akun Kasir karyawan',
        'Diskon transaksi & logo di struk 58 mm',
        'Laporan harian, stok opsional, & shift kasir',
        'Link toko online, ekspor/impor, & chat admin',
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
    const [proofPreview, setProofPreview] = useState(null);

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

    // Jika backend mengembalikan error pada kolom identitas pembeli, kembali ke Langkah 1 otomatis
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

    const handleCopy = async (text, label) => {
        try {
            await navigator.clipboard.writeText(String(text));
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
            setStepError('Masukkan nama kedai atau kafe Anda.');
            return;
        }

        setStep(2);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const [proofError, setProofError] = useState('');

    const compressProofImage = (file) =>
        new Promise((resolve) => {
            // Jika sudah di bawah 1,2 MB, gunakan langsung tanpa ubah kualitas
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

    const handleSelectProof = async (e) => {
        const file = e.target.files?.[0];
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
        <div className="min-h-dvh bg-[#F6F4F0] text-[#1D130D]">
            <Head title={`Checkout Paket ${activePackage?.name || 'Starter'}`} />

            {/* Header Checkout Bersih dengan Indikator 3 Langkah */}
            <header className="sticky top-0 z-30 border-b border-[#E6DDD3] bg-white/95 backdrop-blur-md">
                <div className="mx-auto flex h-[68px] max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6">
                    <Link href="/" className="inline-flex shrink-0 items-center focus:outline-none">
                        <BrandLogo size={25} textClassName="text-[18px]" />
                    </Link>

                    {/* Indikator Langkah Desktop */}
                    <ol className="hidden items-center gap-3 text-[13px] md:flex" aria-label="Tahapan pembayaran">
                        {[
                            { num: 1, label: 'Identitas Pembeli' },
                            { num: 2, label: 'Transfer & Bukti' },
                            { num: 3, label: 'Konfirmasi' },
                        ].map((item, idx) => {
                            const done = step > item.num;
                            const active = step === item.num;
                            return (
                                <li key={item.num} className="flex items-center gap-3">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`flex h-6 w-6 items-center justify-center rounded-full text-[11.5px] font-bold ${
                                                done
                                                    ? 'bg-[#15803D] text-white'
                                                    : active
                                                      ? 'bg-[#7C4D25] text-white'
                                                      : 'bg-[#EDE6DD] text-[#8B7665]'
                                            }`}
                                        >
                                            {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : item.num}
                                        </span>
                                        <span
                                            className={`font-semibold ${
                                                active || done ? 'text-[#1D130D]' : 'text-[#968374]'
                                            }`}
                                        >
                                            {item.label}
                                        </span>
                                    </div>
                                    {idx < 2 && <span className="h-px w-8 bg-[#DDD2C5]" aria-hidden="true" />}
                                </li>
                            );
                        })}
                    </ol>

                    <Link
                        href={isLoggedInOwner ? '/dashboard' : '/'}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-semibold text-[#5E4A3A] transition hover:bg-[#F5EFE8] hover:text-[#1D130D]"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span className="hidden sm:inline">{isLoggedInOwner ? 'Dashboard' : 'Beranda'}</span>
                    </Link>
                </div>

                {/* Indikator Langkah Mobile */}
                <div className="flex items-center justify-center gap-2 border-t border-[#F0E8DF] bg-[#FCFBF9] px-4 py-2 text-[12px] font-semibold md:hidden">
                    <span className={step === 1 ? 'text-[#7C4D25]' : 'text-[#15803D]'}>1. Identitas</span>
                    <span className="text-[#C9B9A7]">&rarr;</span>
                    <span className={step === 2 ? 'text-[#7C4D25]' : 'text-[#968374]'}>2. Transfer &amp; Bukti</span>
                    <span className="text-[#C9B9A7]">&rarr;</span>
                    <span className="text-[#968374]">3. Konfirmasi</span>
                </div>
            </header>

            <main className="mx-auto max-w-[1160px] px-4 py-7 sm:px-6 sm:py-10">
                <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-start">
                    {/* PANEL KIRI (7 COL): LANGKAH AKTIF */}
                    <div className="space-y-5 lg:col-span-7">
                        {step === 1 ? (
                            <>
                                {/* Pilihan Paket & Durasi */}
                                <section className="rounded-2xl border border-[#E6DDD3] bg-white p-5 shadow-[0_2px_12px_rgba(29,19,13,0.03)] sm:p-6">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <h1 className="text-[18px] font-extrabold tracking-tight text-[#1D130D]">
                                                Paket &amp; Durasi Langganan
                                            </h1>
                                            <p className="mt-0.5 text-[13px] text-[#7A6453]">
                                                Pilih paket bisnis dan periode bayar yang paling hemat untuk kedai Anda.
                                            </p>
                                        </div>
                                        {isLoggedInOwner && (
                                            <span className="rounded-full bg-[#F5ECE2] px-3 py-1 text-[11.5px] font-bold text-[#7C4D25]">
                                                Upgrade Outlet Aktif
                                            </span>
                                        )}
                                    </div>

                                    {/* Kartu Pilih Starter vs Bisnis */}
                                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        {['starter', 'bisnis'].map((planKey) => {
                                            const pkg = paidPackages[planKey];
                                            const selected = data.plan === planKey;
                                            const cyclePrice = pkg?.cycles?.[data.billing_cycle]?.promo_price || 0;
                                            const cycleNormal = pkg?.cycles?.[data.billing_cycle]?.normal_price || 0;

                                            return (
                                                <button
                                                    key={planKey}
                                                    type="button"
                                                    onClick={() => setData('plan', planKey)}
                                                    className={`relative flex flex-col justify-between rounded-xl border-2 p-4 text-left transition ${
                                                        selected
                                                            ? 'border-[#7C4D25] bg-[#FCF8F3]'
                                                            : 'border-[#EAE2D9] bg-white hover:border-[#CFC0B0]'
                                                    }`}
                                                >
                                                    <div>
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="text-[16px] font-extrabold text-[#1D130D]">
                                                                Paket {pkg?.name}
                                                            </span>
                                                            <span
                                                                className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                                                                    selected
                                                                        ? 'border-[#7C4D25] bg-[#7C4D25] text-white'
                                                                        : 'border-[#CFC0B0]'
                                                                }`}
                                                            >
                                                                {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                                                            </span>
                                                        </div>
                                                        <p className="mt-1 text-[12px] text-[#6E5847]">
                                                            {planKey === 'starter'
                                                                ? 'Untuk kedai aktif dengan akun kasir & laporan harian'
                                                                : 'Untuk kafe ramai dengan hingga 10 kasir, HPP, & KDS'}
                                                        </p>
                                                    </div>

                                                    <div className="mt-3.5 flex items-baseline gap-2 border-t border-[#EFE7DD] pt-3">
                                                        <span className="text-[16px] font-extrabold tabular-nums text-[#7C4D25]">
                                                            {formatRupiah(cyclePrice)}
                                                        </span>
                                                        <span className="text-[12px] line-through tabular-nums text-[#9B897A]">
                                                            {formatRupiah(cycleNormal)}
                                                        </span>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Pilih Durasi */}
                                    <div className="mt-4">
                                        <div className="mb-2 text-[12.5px] font-bold text-[#4A3628]">Pilih Durasi</div>
                                        <div className="grid grid-cols-3 gap-2.5">
                                            {CYCLE_OPTIONS.map((opt) => {
                                                const active = data.billing_cycle === opt.key;
                                                return (
                                                    <button
                                                        key={opt.key}
                                                        type="button"
                                                        onClick={() => setData('billing_cycle', opt.key)}
                                                        className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2.5 text-center transition ${
                                                            active
                                                                ? 'border-[#7C4D25] bg-[#7C4D25] text-white shadow-xs'
                                                                : 'border-[#E4D8CA] bg-[#FAF7F2] text-[#3D271A] hover:bg-[#F2EAE0]'
                                                        }`}
                                                    >
                                                        <span className="text-[13.5px] font-bold">{opt.label}</span>
                                                        <span
                                                            className={`mt-0.5 text-[10.5px] font-semibold ${
                                                                active ? 'text-[#FCE2C4]' : 'text-[#8B5A2B]'
                                                            }`}
                                                        >
                                                            {opt.badge}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </section>

                                {/* Data Identitas Pembeli (Bukan Form Login/Password!) */}
                                <section className="rounded-2xl border border-[#E6DDD3] bg-white p-5 shadow-[0_2px_12px_rgba(29,19,13,0.03)] sm:p-6">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <h2 className="text-[18px] font-extrabold tracking-tight text-[#1D130D]">
                                                Data Identitas Pembeli
                                            </h2>
                                            <p className="mt-0.5 text-[13px] text-[#7A6453]">
                                                Digunakan untuk penerbitan invoice dan pengiriman notifikasi aktivasi ke email Anda.
                                            </p>
                                        </div>
                                        {isLoggedInOwner && (
                                            <span className="inline-flex items-center gap-1 rounded-md bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-bold text-[#15803D]">
                                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                Terisi Otomatis
                                            </span>
                                        )}
                                    </div>

                                    {stepError && (
                                        <div className="mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] font-semibold text-[#B91C1C]">
                                            {stepError}
                                        </div>
                                    )}

                                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label
                                                htmlFor="buyer_name"
                                                className="mb-1.5 block text-[12.5px] font-bold text-[#3A271B]"
                                            >
                                                Nama Lengkap Pembeli
                                            </label>
                                            <div className="relative">
                                                <UserIcon
                                                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9B8675]"
                                                    aria-hidden="true"
                                                />
                                                <input
                                                    id="buyer_name"
                                                    type="text"
                                                    required
                                                    value={data.owner_name}
                                                    onChange={(e) => setData('owner_name', e.target.value)}
                                                    placeholder="Contoh: Andi Pratama"
                                                    className="h-[46px] w-full rounded-xl border border-[#DCD0C3] bg-[#FCFBF9] pr-3.5 pl-10 text-[14px] font-medium text-[#1D130D] outline-none transition focus:border-[#7C4D25] focus:bg-white focus:ring-2 focus:ring-[#7C4D25]/15"
                                                />
                                            </div>
                                            {errors.owner_name && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.owner_name}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="buyer_email"
                                                className="mb-1.5 block text-[12.5px] font-bold text-[#3A271B]"
                                            >
                                                Alamat Email Aktif
                                            </label>
                                            <div className="relative">
                                                <Mail
                                                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9B8675]"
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
                                                    className={`h-[46px] w-full rounded-xl border border-[#DCD0C3] pr-3.5 pl-10 text-[14px] font-medium text-[#1D130D] outline-none transition focus:border-[#7C4D25] focus:ring-2 focus:ring-[#7C4D25]/15 ${
                                                        isLoggedInOwner ? 'bg-[#F5F1EC] text-[#6E5847]' : 'bg-[#FCFBF9] focus:bg-white'
                                                    }`}
                                                />
                                            </div>
                                            <p className="mt-1 text-[11.5px] text-[#8B7665]">
                                                Notifikasi aktivasi &amp; tautan login dikirim ke email ini.
                                            </p>
                                            {errors.email && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.email}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="buyer_phone"
                                                className="mb-1.5 block text-[12.5px] font-bold text-[#3A271B]"
                                            >
                                                Nomor WhatsApp Aktif
                                            </label>
                                            <div className="relative">
                                                <Phone
                                                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9B8675]"
                                                    aria-hidden="true"
                                                />
                                                <input
                                                    id="buyer_phone"
                                                    type="tel"
                                                    inputMode="tel"
                                                    required
                                                    value={data.buyer_phone}
                                                    onChange={(e) =>
                                                        setData('buyer_phone', e.target.value.replace(/[^0-9+\-\s]/g, '').slice(0, 20))
                                                    }
                                                    placeholder="Contoh: 081234567890"
                                                    className="h-[46px] w-full rounded-xl border border-[#DCD0C3] bg-[#FCFBF9] pr-3.5 pl-10 text-[14px] font-medium tabular-nums text-[#1D130D] outline-none transition focus:border-[#7C4D25] focus:bg-white focus:ring-2 focus:ring-[#7C4D25]/15"
                                                />
                                            </div>
                                            {errors.buyer_phone && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.buyer_phone}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="buyer_outlet"
                                                className="mb-1.5 block text-[12.5px] font-bold text-[#3A271B]"
                                            >
                                                Nama Kedai / Kafe
                                            </label>
                                            <div className="relative">
                                                <Building2
                                                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9B8675]"
                                                    aria-hidden="true"
                                                />
                                                <input
                                                    id="buyer_outlet"
                                                    type="text"
                                                    required
                                                    value={data.outlet_name}
                                                    onChange={(e) => setData('outlet_name', e.target.value)}
                                                    placeholder="Contoh: Kafe Putak"
                                                    className="h-[46px] w-full rounded-xl border border-[#DCD0C3] bg-[#FCFBF9] pr-3.5 pl-10 text-[14px] font-medium text-[#1D130D] outline-none transition focus:border-[#7C4D25] focus:bg-white focus:ring-2 focus:ring-[#7C4D25]/15"
                                                />
                                            </div>
                                            {errors.outlet_name && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{errors.outlet_name}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="mt-6 flex flex-col justify-between gap-3 border-t border-[#F0E8DF] pt-5 sm:flex-row sm:items-center">
                                        <p className="text-[12.5px] text-[#7A6453]">
                                            Tidak perlu membuat password sekarang. Akses login diaktifkan setelah verifikasi.
                                        </p>
                                        <button
                                            type="button"
                                            onClick={handleContinueToPayment}
                                            className="inline-flex h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1D130D] px-6 text-[14px] font-bold text-white transition hover:bg-[#35241A]"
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
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DDD3] bg-white px-5 py-4">
                                    <div className="min-w-0 text-[13.5px]">
                                        <div className="font-bold text-[#1D130D]">
                                            {data.owner_name} · <span className="text-[#7C4D25]">{data.outlet_name}</span>
                                        </div>
                                        <div className="mt-0.5 truncate text-[12.5px] text-[#7A6453]">
                                            {data.email} · WA {data.buyer_phone}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setStep(1)}
                                        className="compact-control rounded-lg border border-[#DFD2C4] bg-[#FAF7F2] px-3.5 py-1.5 text-[12.5px] font-bold text-[#5E4A3A] transition hover:bg-[#F0E7DC]"
                                    >
                                        Ubah Data
                                    </button>
                                </div>

                                {/* Kartu Instruksi Transfer Profesional */}
                                <section className="rounded-2xl border border-[#E6DDD3] bg-white p-5 shadow-[0_2px_12px_rgba(29,19,13,0.03)] sm:p-6">
                                    <h2 className="text-[18px] font-extrabold tracking-tight text-[#1D130D]">
                                        Instruksi Transfer Pembayaran
                                    </h2>
                                    <p className="mt-0.5 text-[13px] text-[#7A6453]">
                                        Pilih salah satu rekening resmi KasirKopi dan transfer sesuai nominal persis di bawah.
                                    </p>

                                    {/* Pilih Kanal Transfer (DANA, SeaBank, BNI) */}
                                    <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                                        {channels.map((ch) => {
                                            const active = data.payment_channel === ch.key;
                                            const logoSrc = ch.logo || `/images/payments/${ch.key}.svg`;
                                            return (
                                                <button
                                                    key={ch.key}
                                                    type="button"
                                                    onClick={() => setData('payment_channel', ch.key)}
                                                    className={`relative flex flex-row items-center justify-between rounded-xl border-2 px-4 py-3.5 text-left transition sm:flex-col sm:items-start sm:justify-between ${
                                                        active
                                                            ? 'border-[#7C4D25] bg-[#FCF8F3] shadow-[0_4px_14px_rgba(124,77,37,0.10)]'
                                                            : 'border-[#EAE2D9] bg-white hover:border-[#CFC0B0]'
                                                    }`}
                                                >
                                                    <div className="flex h-[30px] items-center">
                                                        <img
                                                            src={logoSrc}
                                                            alt={`Logo ${ch.label}`}
                                                            className="h-[22px] w-auto max-w-[104px] object-contain object-left sm:h-[24px]"
                                                        />
                                                    </div>

                                                    <div className="flex items-center gap-2 sm:mt-2.5 sm:w-full sm:justify-between">
                                                        <span className="text-[11.5px] font-semibold text-[#7A6453]">
                                                            {ch.type}
                                                        </span>
                                                        <span
                                                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                                                active
                                                                    ? 'border-[#7C4D25] bg-[#7C4D25] text-white'
                                                                    : 'border-[#D3C4B4] bg-white'
                                                            }`}
                                                        >
                                                            {active && <Check className="h-2.5 w-2.5" aria-hidden="true" />}
                                                        </span>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Detail Rekening + Nominal Persis */}
                                    {activeChannel && (
                                        <div className="mt-5 divide-y divide-[#ECE3D9] rounded-xl border border-[#E3D6C7] bg-[#FCF9F5]">
                                            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                                                <div>
                                                    <div className="flex items-center gap-2.5">
                                                        <img
                                                            src={
                                                                activeChannel.logo ||
                                                                `/images/payments/${activeChannel.key}.svg`
                                                            }
                                                            alt={`Logo ${activeChannel.label}`}
                                                            className="h-[20px] w-auto max-w-[92px] object-contain"
                                                        />
                                                        <span className="text-[11.5px] font-bold tracking-wide text-[#8B7665] uppercase">
                                                            · {activeChannel.type}
                                                        </span>
                                                    </div>
                                                    <div className="mt-2 text-[21px] font-extrabold tracking-tight tabular-nums text-[#1D130D]">
                                                        {activeChannel.number}
                                                    </div>
                                                    <div className="text-[13px] font-semibold text-[#5E4A3A]">
                                                        a.n. {activeChannel.account_name}
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleCopy(activeChannel.number, `Nomor ${activeChannel.label}`)
                                                    }
                                                    className="compact-control inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D8C8B6] bg-white px-3.5 text-[12.5px] font-bold text-[#3A271B] shadow-2xs transition hover:bg-[#F5EFE8]"
                                                >
                                                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                                    <span>Salin Nomor</span>
                                                </button>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                                                <div>
                                                    <div className="text-[11.5px] font-bold tracking-wide text-[#8B7665] uppercase">
                                                        Nominal Transfer Persis
                                                    </div>
                                                    <div className="mt-1 flex items-baseline text-[26px] leading-none font-extrabold tracking-tight tabular-nums text-[#1D130D]">
                                                        <span>{splitExact.prefix}</span>
                                                        <span className="ml-0.5 rounded-md bg-[#FEF3C7] px-1.5 py-0.5 text-[#92400E] ring-1 ring-[#F59E0B]/40">
                                                            {splitExact.tail}
                                                        </span>
                                                    </div>
                                                    <p className="mt-2 text-[12px] font-medium text-[#7C4D25]">
                                                        Transfer sesuai nominal persis di atas agar pembayaran langsung diproses.
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopy(exactTotal, 'Nominal transfer persis')}
                                                    className="compact-control inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#7C4D25] px-4 text-[12.5px] font-bold text-white transition hover:bg-[#663E1C]"
                                                >
                                                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                                    <span>Salin Nominal</span>
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {/* Unggah Bukti Pembayaran */}
                                    <div className="mt-6">
                                        <div className="mb-2 flex items-center justify-between">
                                            <span className="text-[13px] font-bold text-[#1D130D]">
                                                Unggah Bukti Transfer
                                            </span>
                                            <span className="text-[11.5px] font-medium text-[#8B7665]">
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
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault();
                                                    proofInputRef.current?.click();
                                                }
                                            }}
                                            className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D8C7B4] bg-[#FCFBF9] p-6 text-center transition hover:border-[#7C4D25] hover:bg-[#FAF5EE]"
                                        >
                                            {proofPreview ? (
                                                <>
                                                    <img
                                                        src={proofPreview}
                                                        alt="Pratinjau bukti transfer"
                                                        className="max-h-[210px] w-auto rounded-xl border border-[#EAE0D5] bg-white object-contain p-1"
                                                    />
                                                    <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-[12px] font-bold text-[#15803D]">
                                                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                                                        Ganti foto bukti transfer
                                                    </span>
                                                </>
                                            ) : (
                                                <>
                                                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F4EAE0] text-[#7C4D25]">
                                                        <ImageIcon className="h-6 w-6" aria-hidden="true" />
                                                    </div>
                                                    <p className="mt-3 text-[14px] font-bold text-[#1D130D]">
                                                        Ketuk untuk memilih foto bukti transfer
                                                    </p>
                                                    <p className="mt-1 text-[12.5px] text-[#7A6453]">
                                                        Pastikan tanggal, tujuan transfer, dan nominal persis terlihat jelas
                                                    </p>
                                                </>
                                            )}
                                        </div>

                                        {(proofError || errors.proof_image) && (
                                            <div className="mt-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[12.5px] font-semibold text-[#B91C1C]">
                                                {proofError || errors.proof_image}
                                            </div>
                                        )}
                                    </div>

                                    <div className="mt-6 flex flex-col-reverse gap-3 border-t border-[#F0E8DF] pt-5 sm:flex-row sm:items-center sm:justify-between">
                                        <button
                                            type="button"
                                            onClick={() => setStep(1)}
                                            className="inline-flex h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#DDD0C1] bg-white px-5 text-[13.5px] font-bold text-[#4A3628] hover:bg-[#FAF6F1]"
                                        >
                                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                            <span>Kembali</span>
                                        </button>

                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="inline-flex h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#7C4D25] px-6 text-[14.5px] font-extrabold text-white shadow-[0_10px_24px_-6px_rgba(124,77,37,0.45)] transition hover:bg-[#663E1C] disabled:opacity-60 sm:flex-initial"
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

                    {/* PANEL KANAN (5 COL): RINGKASAN PESANAN KOMERSIAL STICKY */}
                    <aside className="lg:sticky lg:top-[88px] lg:col-span-5">
                        <div className="overflow-hidden rounded-2xl border border-[#E6DDD3] bg-white shadow-[0_10px_34px_rgba(29,19,13,0.06)]">
                            {/* Header Ringkasan */}
                            <div className="border-b border-[#EFE7DD] bg-[#1D130D] px-6 py-5 text-white">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-bold tracking-[0.12em] text-[#E3B786] uppercase">
                                        Ringkasan Pesanan
                                    </span>
                                    <span className="rounded-md bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#F6E8D8]">
                                        {activeCycle?.discount_label}
                                    </span>
                                </div>
                                <div className="mt-2 text-[21px] font-extrabold tracking-tight">
                                    KasirKopi {activePackage?.name}
                                </div>
                                <div className="mt-0.5 text-[13px] text-[#D7C6B6]">{activeCycle?.label}</div>
                            </div>

                            {/* Manfaat Paket */}
                            <div className="border-b border-[#F0E8DF] px-6 py-4">
                                <div className="mb-2.5 text-[11.5px] font-bold tracking-wide text-[#8B7665] uppercase">
                                    Termasuk dalam paket ini
                                </div>
                                <ul className="space-y-2 text-[13px] text-[#463326]">
                                    {(PLAN_HIGHLIGHTS[data.plan] || PLAN_HIGHLIGHTS.starter).map((item) => (
                                        <li key={item} className="flex items-start gap-2">
                                            <CheckCircle2
                                                className="mt-0.5 h-4 w-4 shrink-0 text-[#7C4D25]"
                                                aria-hidden="true"
                                            />
                                            <span>{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {/* Rincian Nominal */}
                            <div className="px-6 py-5">
                                <dl className="space-y-2.5 text-[13.5px]">
                                    <div className="flex justify-between">
                                        <dt className="text-[#7A6453]">Harga Normal</dt>
                                        <dd className="font-semibold line-through tabular-nums text-[#9B897A]">
                                            {formatRupiah(normalAmount)}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-[#7A6453]">Potongan Promo</dt>
                                        <dd className="font-bold tabular-nums text-[#15803D]">
                                            -{formatRupiah(discountAmount)}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-[#7A6453]">Subtotal Paket</dt>
                                        <dd className="font-bold tabular-nums text-[#1D130D]">{formatRupiah(promoAmount)}</dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-[#7A6453]">Admin Fee</dt>
                                        <dd className="font-bold tabular-nums text-[#7C4D25]">
                                            +{formatRupiah(uniqueCode)}
                                        </dd>
                                    </div>
                                </dl>

                                <div className="mt-4 flex items-baseline justify-between border-t border-[#EFE7DD] pt-4">
                                    <span className="text-[14px] font-bold text-[#1D130D]">Total Transfer</span>
                                    <span className="text-[24px] font-extrabold tracking-tight tabular-nums text-[#1D130D]">
                                        {formatRupiah(exactTotal)}
                                    </span>
                                </div>

                                {/* Jaminan Alur Aktivasi Email */}
                                <div className="mt-5 space-y-2.5 rounded-xl bg-[#FAF7F2] p-4 text-[12.5px] leading-relaxed text-[#5E4A3A]">
                                    <div className="flex items-start gap-2.5">
                                        <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#7C4D25]" aria-hidden="true" />
                                        <span>
                                            Setelah pembayaran dikonfirmasi admin, notifikasi aktivasi beserta tautan{' '}
                                            <strong className="font-bold text-[#1D130D]">Silakan login di sini</strong> langsung dikirim ke email Anda.
                                        </span>
                                    </div>
                                    <div className="flex items-start gap-2.5">
                                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                                        <span>Konfirmasi langsung melalui pengecekan mutasi rekening resmi KasirKopi.</span>
                                    </div>
                                    <div className="flex items-start gap-2.5">
                                        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#8B7665]" aria-hidden="true" />
                                        <span>Data transaksi dan identitas outlet Anda dijaga kerahasiaannya.</span>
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
