import { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowUpRight,
    BarChart3,
    Check,
    ChevronDown,
    Coffee,
    CreditCard,
    Landmark,
    Lock,
    Menu as MenuIcon,
    MessageCircle,
    Minus,
    MonitorSmartphone,
    Package,
    Percent,
    Plus,
    Printer,
    QrCode,
    ReceiptText,
    ShieldCheck,
    Smartphone,
    Sparkles,
    Store,
    TrendingUp,
    Users,
    Wallet,
    X,
    Zap,
} from 'lucide-react';
import BrandLogo from '../Components/BrandLogo';
import { formatRupiah } from '../utils/format';

const DEMO_MENUS = [
    { id: 'aren', name: 'Es Kopi Susu Gula Aren', cat: 'Kopi Susu', price: 18000 },
    { id: 'americano', name: 'Americano Dingin', cat: 'Kopi Hitam', price: 15000 },
    { id: 'matcha', name: 'Matcha Latte', cat: 'Non-Kopi', price: 22000 },
    { id: 'croissant', name: 'Croissant Butter', cat: 'Pastry', price: 20000 },
    { id: 'v60', name: 'Manual Brew V60', cat: 'Single Origin', price: 25000 },
    { id: 'caramel', name: 'Caramel Macchiato', cat: 'Kopi Susu', price: 24000 },
];

const HERO_HOURS = [
    { hour: '09', val: 28 },
    { hour: '11', val: 56 },
    { hour: '13', val: 74 },
    { hour: '15', val: 92 },
    { hour: '17', val: 84 },
    { hour: '19', val: 100 },
    { hour: '21', val: 62 },
];

const SHOWCASE_TABS = [
    { key: 'pos', label: 'Layar Kasir', icon: MonitorSmartphone },
    { key: 'payment', label: 'QRIS & Transfer', icon: QrCode },
    { key: 'receipt', label: 'Struk 58 mm & WA', icon: Printer },
    { key: 'report', label: 'Laporan Pemilik', icon: BarChart3 },
];

const PACKAGES = [
    {
        key: 'pemula',
        name: 'Pemula',
        tagline: 'Gratis selamanya untuk kedai kopi baru yang ingin pencatatan langsung rapi.',
        featured: false,
        users: '1 Pemilik Outlet',
        prices: {
            monthly: { main: 'Rp0', sub: 'Gratis selamanya · tanpa masa percobaan' },
            semiannual: { main: 'Rp0', sub: 'Gratis selamanya · tanpa biaya tersembunyi' },
            annual: { main: 'Rp0', sub: 'Gratis selamanya · tanpa kartu pembayaran' },
        },
        cta: 'Daftar Gratis',
        features: [
            'Layar kasir lengkap (Dine In & Take Away)',
            'Pembayaran Tunai, QRIS statis, & Transfer',
            'Cetak struk thermal 58 mm & kirim WhatsApp',
            'Riwayat transaksi penuh & void khusus pemilik',
            'Kelola menu & kategori tanpa batas',
            'Pusat Bantuan (FAQ & kirim masukan)',
        ],
    },
    {
        key: 'starter',
        name: 'Starter',
        tagline: 'Pilihan utama kedai aktif dengan akun kasir, diskon, stok, dan laporan harian.',
        featured: true,
        badge: 'Paling Populer',
        users: '1 Pemilik + Akun Kasir',
        prices: {
            monthly: { main: 'Rp150.000', unit: '/bln', sub: 'Bulan pertama Rp135.000 (diskon 10%)' },
            semiannual: { main: 'Rp810.000', unit: '/6 bln', sub: 'Setara Rp135.000/bln (hemat 10%)' },
            annual: { main: 'Rp1.440.000', unit: '/thn', sub: 'Setara Rp120.000/bln (hemat 20%)' },
        },
        cta: 'Mulai dengan Starter',
        features: [
            'Seluruh fitur di Paket Pemula',
            'Diskon transaksi (nominal atau persen)',
            'Logo outlet & teks ucapan di struk 58 mm',
            'Laporan harian & ekspor data (CSV, XML, XLSX)',
            'Stok produk opsional + pengingat stok menipis',
            'Shift kasir, impor menu, toko online & chat admin',
        ],
    },
    {
        key: 'bisnis',
        name: 'Bisnis',
        tagline: 'Untuk kafe ramai dengan tim lebih besar, analisa profit (HPP), dan member.',
        featured: false,
        users: '1 Pemilik + hingga 10 Kasir',
        prices: {
            monthly: { main: 'Rp250.000', unit: '/bln', sub: 'Bulan pertama Rp212.500 (diskon 15%)' },
            semiannual: { main: 'Rp1.350.000', unit: '/6 bln', sub: 'Setara Rp225.000/bln (hemat 10%)' },
            annual: { main: 'Rp2.400.000', unit: '/thn', sub: 'Setara Rp200.000/bln (hemat 20%)' },
        },
        cta: 'Pilih Paket Bisnis',
        features: [
            'Seluruh fitur di Paket Starter',
            'Laporan mingguan, bulanan, & per kasir',
            'Harga modal produk (HPP) & laporan profit',
            'Member pelanggan, poin belanja, & voucher promo',
            'Kitchen Display System (KDS) untuk bar & dapur',
            'Dukungan chat prioritas dengan tim admin',
        ],
    },
];

const COMPARISON_ROWS = [
    { feature: 'Layar kasir, catatan per item, Dine In / Take Away', pemula: true, starter: true, bisnis: true },
    { feature: 'Pembayaran Tunai, QRIS statis, & Transfer', pemula: true, starter: true, bisnis: true },
    { feature: 'Cetak struk 58 mm & bagikan lewat WhatsApp', pemula: true, starter: true, bisnis: true },
    { feature: 'Riwayat transaksi penuh & void khusus pemilik', pemula: true, starter: true, bisnis: true },
    { feature: 'Diskon transaksi & logo di kepala struk', pemula: false, starter: true, bisnis: true },
    { feature: 'Stok produk opsional & pengingat menipis', pemula: false, starter: true, bisnis: true },
    { feature: 'Laporan harian, shift kasir, & impor/ekspor data', pemula: false, starter: true, bisnis: true },
    { feature: 'Link toko online & pesanan antar', pemula: false, starter: true, bisnis: true },
    { feature: 'Laporan lengkap, harga modal (HPP), & profit', pemula: false, starter: false, bisnis: true },
    { feature: 'Member & poin, voucher promo, & KDS', pemula: false, starter: false, bisnis: true },
];

const FAQS = [
    {
        q: 'Apakah Paket Pemula benar-benar gratis selamanya?',
        a: 'Ya. Paket Pemula gratis selamanya tanpa batas masa percobaan dan tanpa kartu pembayaran. Anda bisa langsung memakai layar kasir, menerima pembayaran tunai, QRIS statis, transfer, serta mencetak struk 58 mm.',
    },
    {
        q: 'Apakah dana pembayaran QRIS dan transfer masuk ke KasirKopi dulu?',
        a: 'Tidak. Anda mengunggah gambar QRIS statis milik outlet sendiri dan mengisi rekening bank atau e-wallet milik kafe. Dana pelanggan langsung masuk ke rekening Anda dengan potongan 0% dari KasirKopi.',
    },
    {
        q: 'Perangkat apa saja yang bisa dipakai untuk menjalankan KasirKopi?',
        a: 'Versi web bisa langsung dijalankan lewat browser di tablet, HP, maupun laptop/PC. Pada fase berikutnya, hadir aplikasi Android KasirKopi dengan kunci PIN 6 digit, cetak printer thermal Bluetooth, dan pencatatan tetap jalan saat sinyal terganggu.',
    },
    {
        q: 'Apakah fitur stok wajib diisi jika kedai tidak menghitung stok?',
        a: 'Tidak wajib. Fitur stok bersifat opsional — Anda bebas membiarkannya nonaktif atau menyalakannya hanya untuk produk tertentu seperti pastry dan minuman botolan.',
    },
    {
        q: 'Bagaimana keamanan jika dipakai karyawan kasir bergantian?',
        a: 'Pemilik dan kasir memiliki akun terpisah. Kasir hanya dapat mengakses layar kasir serta riwayat transaksinya sendiri — tidak bisa mengubah harga menu, melihat laporan omzet penuh, maupun membatalkan transaksi. Salah password 5 kali otomatis mengunci akun selama 5 menit.',
    },
];

export default function Landing() {
    const { auth } = usePage().props;
    const user = auth?.user;
    const appHref = user?.role === 'owner' ? '/dashboard' : '/kasir';

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('pos');
    const [billingCycle, setBillingCycle] = useState('monthly');
    const [showComparison, setShowComparison] = useState(false);
    const [openFaq, setOpenFaq] = useState(0);

    // State interaktif pada tab Layar Kasir
    const [demoOrderType, setDemoOrderType] = useState('dine_in');
    const [demoDiscount, setDemoDiscount] = useState(false);
    const [demoCart, setDemoCart] = useState({ aren: 2, croissant: 1 });

    const adjustDemoQty = (id, delta) => {
        setDemoCart((prev) => {
            const next = (prev[id] || 0) + delta;
            if (next <= 0) {
                const updated = { ...prev };
                delete updated[id];
                return updated;
            }
            return { ...prev, [id]: Math.min(20, next) };
        });
    };

    const demoItems = DEMO_MENUS.filter((m) => (demoCart[m.id] || 0) > 0).map((m) => ({
        ...m,
        qty: demoCart[m.id],
        subtotal: m.price * demoCart[m.id],
    }));
    const demoSubtotal = demoItems.reduce((sum, item) => sum + item.subtotal, 0);
    const demoDiscountAmount = demoDiscount ? Math.round(demoSubtotal * 0.1) : 0;
    const demoGrandTotal = Math.max(0, demoSubtotal - demoDiscountAmount);

    return (
        <div className="min-h-dvh bg-white text-[#18181B]">
            <Head title="KasirKopi — Aplikasi Kasir Modern Khusus Kafe & Kedai Kopi" />

            {/* Navbar Kaca Bersih */}
            <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/85 backdrop-blur-xl">
                <div className="mx-auto flex h-[68px] max-w-[1220px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                    <Link href="/" className="inline-flex items-center focus:outline-none">
                        <BrandLogo size={26} textClassName="text-[18.5px]" />
                    </Link>

                    <nav className="hidden items-center gap-7 text-[14px] font-medium text-stone-600 md:flex" aria-label="Navigasi Utama">
                        <a href="#produk" className="transition hover:text-stone-950">
                            Produk
                        </a>
                        <a href="#keunggulan" className="transition hover:text-stone-950">
                            Keunggulan
                        </a>
                        <a href="#paket" className="transition hover:text-stone-950">
                            Harga Paket
                        </a>
                        <a href="#faq" className="transition hover:text-stone-950">
                            Tanya Jawab
                        </a>
                    </nav>

                    <div className="hidden items-center gap-2.5 md:flex">
                        {user ? (
                            <Link
                                href={appHref}
                                className="inline-flex h-[40px] items-center gap-1.5 rounded-lg bg-[#7C4D25] px-4 text-[13.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_1px_3px_rgba(124,77,37,0.3)] transition hover:bg-[#693F1C]"
                            >
                                <span>{user.role === 'owner' ? 'Buka Dashboard' : 'Buka Layar Kasir'}</span>
                                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/masuk"
                                    className="inline-flex h-[40px] items-center rounded-lg px-3.5 text-[13.5px] font-semibold text-stone-700 transition hover:bg-stone-100 hover:text-stone-950"
                                >
                                    Masuk
                                </Link>
                                <Link
                                    href="/daftar"
                                    className="inline-flex h-[40px] items-center gap-1.5 rounded-lg bg-[#7C4D25] px-4 text-[13.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_1px_3px_rgba(124,77,37,0.3)] transition hover:bg-[#693F1C]"
                                >
                                    <span>Coba Gratis</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen((prev) => !prev)}
                        aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
                        className="compact-control flex h-10 w-10 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 md:hidden"
                    >
                        {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <MenuIcon className="h-5 w-5" aria-hidden="true" />}
                    </button>
                </div>

                {mobileMenuOpen && (
                    <div className="border-t border-stone-200 bg-white px-4 py-4 md:hidden">
                        <div className="flex flex-col space-y-1 text-[14.5px] font-medium text-stone-700">
                            <a href="#produk" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-stone-100">
                                Produk
                            </a>
                            <a href="#keunggulan" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-stone-100">
                                Keunggulan
                            </a>
                            <a href="#paket" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-stone-100">
                                Harga Paket
                            </a>
                            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-stone-100">
                                Tanya Jawab
                            </a>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-stone-100 pt-4">
                            {user ? (
                                <Link
                                    href={appHref}
                                    className="col-span-2 flex h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#7C4D25] text-[14px] font-semibold text-white"
                                >
                                    <span>{user.role === 'owner' ? 'Buka Dashboard' : 'Buka Layar Kasir'}</span>
                                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href="/masuk"
                                        className="flex h-[44px] items-center justify-center rounded-lg border border-stone-300 bg-white text-[14px] font-semibold text-stone-800"
                                    >
                                        Masuk
                                    </Link>
                                    <Link
                                        href="/daftar"
                                        className="flex h-[44px] items-center justify-center rounded-lg bg-[#7C4D25] text-[14px] font-semibold text-white"
                                    >
                                        Coba Gratis
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </header>

            <main>
                {/* HERO MODERN DENGAN CAHAYA HANGAT + GRID ARSITEKTURAL + PANGGUNG PRODUK BERLAPIS */}
                <section className="relative overflow-hidden border-b border-stone-200/80">
                    {/* Latar cahaya hangat modern + grid tipis yang memudar halus */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_-10%,rgba(196,141,87,0.18),rgba(255,255,255,0)_70%)]"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(28,25,23,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(28,25,23,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_75%_60%_at_50%_15%,#000_40%,transparent_100%)]"
                    />

                    <div className="relative mx-auto max-w-[1220px] px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:px-8 lg:pt-20">
                        {/* Kepala Hero Terpusat & Tajam */}
                        <div className="mx-auto max-w-[780px] text-center">
                            <div className="inline-flex items-center gap-2 rounded-full border border-[#E5D5C3] bg-white/90 px-3.5 py-1.5 text-[12px] font-semibold text-[#6F451E] shadow-xs">
                                <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
                                <span>POS Web &amp; Android · Khusus Kedai Kopi Indonesia</span>
                            </div>

                            <h1 className="mt-5 text-[36px] leading-[1.08] font-extrabold tracking-[-0.035em] text-stone-950 sm:text-[52px] lg:text-[60px]">
                                Kasir kafe modern yang{' '}
                                <span className="bg-gradient-to-r from-[#7C4D25] via-[#A0622D] to-[#C27D3E] bg-clip-text text-transparent">
                                    cepat di meja bar
                                </span>
                                , rapi di laporan harian.
                            </h1>

                            <p className="mx-auto mt-5 max-w-[620px] text-[15.5px] leading-[1.68] text-stone-600 sm:text-[17px]">
                                Catat pesanan pelanggan di bawah 30 detik, terima Tunai, QRIS statis, dan Transfer langsung ke rekening kafe Anda dengan potongan 0%, lalu cetak struk 58 mm atau bagikan lewat WhatsApp.
                            </p>

                            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                                <Link
                                    href={user ? appHref : '/daftar'}
                                    className="inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#7C4D25] px-6 text-[14.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_10px_24px_-6px_rgba(124,77,37,0.45)] transition hover:bg-[#683E1B] sm:w-auto"
                                >
                                    <span>{user ? 'Lanjut ke Aplikasi' : 'Mulai Gratis — Paket Pemula'}</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                                <a
                                    href="#produk"
                                    className="inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-6 text-[14.5px] font-semibold text-stone-800 shadow-xs transition hover:border-stone-400 hover:bg-stone-50 sm:w-auto"
                                >
                                    <span>Lihat Demo Interaktif</span>
                                </a>
                            </div>

                            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12.5px] font-medium text-stone-500">
                                <span className="inline-flex items-center gap-1.5">
                                    <Check className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                                    Gratis selamanya di Paket Pemula
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <Check className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                                    0% potongan QRIS &amp; transfer
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <Check className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                                    Siap cetak thermal 58 mm
                                </span>
                            </div>
                        </div>

                        {/* PANGGUNG VISUAL BERLAPIS: Antarmuka KasirKopi + Foto Suasana Kedai */}
                        <div className="mt-12 rounded-2xl border border-stone-200/90 bg-gradient-to-b from-[#FAF7F3] to-[#F3EDE6]/70 p-2.5 shadow-[0_30px_80px_-20px_rgba(28,25,23,0.16)] sm:p-4">
                            <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
                                {/* Sisi Kiri (7 col): Pratinjau Aplikasi KasirKopi yang Tajam */}
                                <div className="flex flex-col overflow-hidden rounded-xl border border-stone-200/90 bg-white shadow-sm lg:col-span-7">
                                    {/* Bar Jendela Aplikasi */}
                                    <div className="flex items-center justify-between border-b border-stone-100 bg-stone-50/80 px-4 py-2.5">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
                                            <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
                                            <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
                                            <span className="ml-2 text-[11.5px] font-semibold text-stone-500">
                                                KasirKopi · Kafe Putak (WIB)
                                            </span>
                                        </div>
                                        <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                            Kasir Aktif
                                        </span>
                                    </div>

                                    <div className="flex flex-1 flex-col justify-between p-5">
                                        {/* Angka Ringkasan Hari Ini */}
                                        <div className="grid grid-cols-3 gap-3">
                                            <div className="rounded-xl border border-stone-200/80 bg-[#FCFBF9] p-3.5">
                                                <div className="text-[11px] font-semibold text-stone-500">Omzet Hari Ini</div>
                                                <div className="mt-1 text-[18px] font-extrabold tracking-tight tabular-nums text-stone-950 sm:text-[21px]">
                                                    Rp2.480.000
                                                </div>
                                                <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                                                    <TrendingUp className="h-3 w-3" aria-hidden="true" />
                                                    <span>64 transaksi</span>
                                                </div>
                                            </div>
                                            <div className="rounded-xl border border-stone-200/80 bg-[#FCFBF9] p-3.5">
                                                <div className="text-[11px] font-semibold text-stone-500">QRIS &amp; Transfer</div>
                                                <div className="mt-1 text-[18px] font-extrabold tracking-tight tabular-nums text-[#7C4D25] sm:text-[21px]">
                                                    Rp1.390.000
                                                </div>
                                                <div className="mt-1 text-[11px] font-medium text-stone-500">56% non-tunai</div>
                                            </div>
                                            <div className="rounded-xl border border-stone-200/80 bg-[#FCFBF9] p-3.5">
                                                <div className="text-[11px] font-semibold text-stone-500">Rata-rata Proses</div>
                                                <div className="mt-1 text-[18px] font-extrabold tracking-tight tabular-nums text-stone-950 sm:text-[21px]">
                                                    18 detik
                                                </div>
                                                <div className="mt-1 text-[11px] font-medium text-stone-500">Struk 58 mm siap</div>
                                            </div>
                                        </div>

                                        {/* Grafik Jam Ramai */}
                                        <div className="mt-4 rounded-xl border border-stone-200/80 bg-white p-4">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[12px] font-bold text-stone-800">Ritme Transaksi per Jam</span>
                                                <span className="text-[11px] font-medium text-stone-500">Puncak 19:00 WIB</span>
                                            </div>
                                            <div className="mt-3.5 flex h-[96px] items-end gap-2">
                                                {HERO_HOURS.map((bar) => (
                                                    <div key={bar.hour} className="flex flex-1 flex-col items-center gap-1.5">
                                                        <div className="flex h-[74px] w-full items-end rounded-md bg-stone-100 p-0.5">
                                                            <div
                                                                style={{ height: `${bar.val}%` }}
                                                                className={`w-full rounded-[4px] transition-all ${
                                                                    bar.val >= 90
                                                                        ? 'bg-gradient-to-t from-[#7C4D25] to-[#B6763E]'
                                                                        : 'bg-[#D6B89A]'
                                                                }`}
                                                            />
                                                        </div>
                                                        <span className="text-[10.5px] font-semibold tabular-nums text-stone-500">
                                                            {bar.hour}:00
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* 2 Transaksi Terakhir */}
                                        <div className="mt-4 divide-y divide-stone-100 rounded-xl border border-stone-200/80 px-3.5">
                                            <div className="flex items-center justify-between py-2.5 text-[12.5px]">
                                                <div className="flex min-w-0 items-center gap-2.5">
                                                    <span className="rounded-md bg-[#F6EDE3] px-2 py-0.5 text-[11px] font-bold text-[#7C4D25]">
                                                        QRIS
                                                    </span>
                                                    <span className="truncate font-semibold text-stone-800">
                                                        2× Es Kopi Susu Gula Aren · Dine In
                                                    </span>
                                                </div>
                                                <span className="shrink-0 font-bold tabular-nums text-stone-950">Rp36.000</span>
                                            </div>
                                            <div className="flex items-center justify-between py-2.5 text-[12.5px]">
                                                <div className="flex min-w-0 items-center gap-2.5">
                                                    <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-bold text-stone-700">
                                                        Tunai
                                                    </span>
                                                    <span className="truncate font-semibold text-stone-800">
                                                        1× Matcha Latte, 1× Croissant · Take Away
                                                    </span>
                                                </div>
                                                <span className="shrink-0 font-bold tabular-nums text-stone-950">Rp42.000</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Sisi Kanan (5 col): Fotografi Kedai Kopi Presisi */}
                                <div className="relative overflow-hidden rounded-xl border border-stone-200/90 bg-stone-900 lg:col-span-5">
                                    <img
                                        src="/images/landing/hero-barista-pos.jpg"
                                        alt="Barista kafe Indonesia menyajikan kopi di meja bar bersama tablet kasir dan printer thermal"
                                        className="h-full min-h-[280px] w-full object-cover"
                                    />
                                    <div
                                        aria-hidden="true"
                                        className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-stone-950/15 to-transparent"
                                    />
                                    <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                                        <div className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md">
                                            <Coffee className="h-3.5 w-3.5 text-[#F1C492]" aria-hidden="true" />
                                            <span>Dibangun untuk operasional kafe harian</span>
                                        </div>
                                        <p className="mt-2.5 text-[15px] leading-snug font-bold">
                                            Satu perangkat di meja bar cukup untuk melayani Dine In, Take Away, hingga cetak struk 58 mm.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* SHOWCASE PRODUK INTERAKTIF — 4 TAB NYATA */}
                <section id="produk" className="border-b border-stone-200/80 bg-[#FAF9F7] py-16 sm:py-24">
                    <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8">
                        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
                            <div className="max-w-[480px]">
                                <span className="text-[12px] font-bold tracking-[0.08em] text-[#8B5A2B] uppercase">
                                    Eksplorasi Aplikasi
                                </span>
                                <h2 className="mt-2 text-[28px] leading-[1.15] font-extrabold tracking-[-0.025em] text-stone-950 sm:text-[34px]">
                                    Lihat langsung alur kerja KasirKopi sebelum mendaftar.
                                </h2>
                            </div>

                            {/* Tab Pemilih Modul */}
                            <div
                                role="tablist"
                                aria-label="Modul tampilan KasirKopi"
                                className="flex shrink-0 flex-wrap gap-1 rounded-xl border border-stone-200 bg-white p-1.5 shadow-xs lg:flex-nowrap"
                            >
                                {SHOWCASE_TABS.map((tab) => {
                                    const Icon = tab.icon;
                                    const active = activeTab === tab.key;
                                    return (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            role="tab"
                                            aria-selected={active}
                                            onClick={() => setActiveTab(tab.key)}
                                            className={`compact-control inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12.5px] font-semibold whitespace-nowrap transition ${
                                                active
                                                    ? 'bg-[#7C4D25] text-white shadow-xs'
                                                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-950'
                                            }`}
                                        >
                                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>{tab.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Panggung Konten Tab */}
                        <div className="mt-8 overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-[0_20px_50px_-20px_rgba(28,25,23,0.12)]">
                            {activeTab === 'pos' && (
                                <div className="grid grid-cols-1 divide-y divide-stone-200 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
                                    {/* Katalog Menu Interaktif */}
                                    <div className="p-5 sm:p-7 lg:col-span-7">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <h3 className="text-[16px] font-bold text-stone-950">Coba Ketuk Menu di Layar Kasir</h3>
                                                <p className="text-[13px] text-stone-500">
                                                    Tambah atau kurangi item secara instan tanpa jeda muat ulang.
                                                </p>
                                            </div>
                                            <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5 text-[12px] font-semibold">
                                                <button
                                                    type="button"
                                                    onClick={() => setDemoOrderType('dine_in')}
                                                    className={`compact-control rounded-md px-3 py-1.5 transition ${
                                                        demoOrderType === 'dine_in'
                                                            ? 'bg-white text-stone-950 shadow-xs'
                                                            : 'text-stone-500'
                                                    }`}
                                                >
                                                    Dine In
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDemoOrderType('take_away')}
                                                    className={`compact-control rounded-md px-3 py-1.5 transition ${
                                                        demoOrderType === 'take_away'
                                                            ? 'bg-white text-stone-950 shadow-xs'
                                                            : 'text-stone-500'
                                                    }`}
                                                >
                                                    Take Away
                                                </button>
                                            </div>
                                        </div>

                                        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                                            {DEMO_MENUS.map((menu) => {
                                                const qty = demoCart[menu.id] || 0;
                                                return (
                                                    <button
                                                        key={menu.id}
                                                        type="button"
                                                        onClick={() => adjustDemoQty(menu.id, 1)}
                                                        className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                                                            qty > 0
                                                                ? 'border-[#8B5A2B] bg-[#FCF8F3] ring-1 ring-[#8B5A2B]/20'
                                                                : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/60'
                                                        }`}
                                                    >
                                                        <div>
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-[11px] font-semibold text-stone-500">
                                                                    {menu.cat}
                                                                </span>
                                                                {qty > 0 && (
                                                                    <span className="rounded-md bg-[#7C4D25] px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums text-white">
                                                                        {qty}×
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="mt-1.5 text-[13.5px] font-bold leading-snug text-stone-900">
                                                                {menu.name}
                                                            </div>
                                                        </div>
                                                        <div className="mt-3 text-[13.5px] font-extrabold tabular-nums text-[#7C4D25]">
                                                            {formatRupiah(menu.price)}
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Keranjang Instan */}
                                    <div className="flex flex-col justify-between bg-[#FCFBF9] p-5 sm:p-7 lg:col-span-5">
                                        <div>
                                            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                                                <span className="text-[14px] font-bold text-stone-950">Keranjang Pesanan</span>
                                                <span className="rounded-md bg-[#F4EAE0] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#7C4D25]">
                                                    {demoOrderType === 'dine_in' ? 'Dine In' : 'Take Away'}
                                                </span>
                                            </div>

                                            {demoItems.length === 0 ? (
                                                <p className="py-10 text-center text-[13px] text-stone-500">
                                                    Ketuk menu di sebelah kiri untuk melihat respons keranjang instan.
                                                </p>
                                            ) : (
                                                <div className="mt-3 divide-y divide-stone-100">
                                                    {demoItems.map((item) => (
                                                        <div key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                                                            <div className="min-w-0 flex-1">
                                                                <div className="truncate text-[13.5px] font-semibold text-stone-900">
                                                                    {item.name}
                                                                </div>
                                                                <div className="text-[12px] font-medium tabular-nums text-stone-500">
                                                                    {formatRupiah(item.subtotal)}
                                                                </div>
                                                            </div>
                                                            <div className="flex shrink-0 items-center gap-1.5">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => adjustDemoQty(item.id, -1)}
                                                                    aria-label={`Kurangi ${item.name}`}
                                                                    className="compact-control flex h-7 w-7 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
                                                                >
                                                                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                                                </button>
                                                                <span className="w-5 text-center text-[13px] font-bold tabular-nums text-stone-900">
                                                                    {item.qty}
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => adjustDemoQty(item.id, 1)}
                                                                    aria-label={`Tambah ${item.name}`}
                                                                    className="compact-control flex h-7 w-7 items-center justify-center rounded-lg bg-[#7C4D25] text-white hover:bg-[#693F1C]"
                                                                >
                                                                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        <div className="mt-5 border-t border-stone-200 pt-4">
                                            <label className="mb-3 flex cursor-pointer items-center justify-between rounded-lg border border-stone-200 bg-white px-3 py-2 text-[12.5px]">
                                                <span className="inline-flex items-center gap-2 font-semibold text-stone-700">
                                                    <Percent className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                                    Simulasi Diskon 10% (Starter)
                                                </span>
                                                <input
                                                    type="checkbox"
                                                    checked={demoDiscount}
                                                    onChange={(e) => setDemoDiscount(e.target.checked)}
                                                    className="h-4 w-4 rounded accent-[#7C4D25]"
                                                />
                                            </label>

                                            {demoDiscountAmount > 0 && (
                                                <div className="mb-1.5 flex justify-between text-[12.5px] font-medium text-emerald-700 tabular-nums">
                                                    <span>Diskon 10%</span>
                                                    <span>-{formatRupiah(demoDiscountAmount)}</span>
                                                </div>
                                            )}

                                            <div className="flex items-center justify-between">
                                                <span className="text-[13.5px] font-semibold text-stone-600">Total Bayar</span>
                                                <span className="text-[20px] font-extrabold tabular-nums text-stone-950">
                                                    {formatRupiah(demoGrandTotal)}
                                                </span>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => setActiveTab('receipt')}
                                                className="mt-3.5 flex h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#7C4D25] text-[13.5px] font-semibold text-white transition hover:bg-[#683E1B]"
                                            >
                                                <ReceiptText className="h-4 w-4" aria-hidden="true" />
                                                <span>Lihat Hasil Struk 58 mm</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'payment' && (
                                <div className="grid grid-cols-1 gap-6 p-6 sm:p-8 lg:grid-cols-12">
                                    <div className="flex flex-col justify-center lg:col-span-5">
                                        <span className="text-[11.5px] font-bold tracking-wider text-[#8B5A2B] uppercase">
                                            0% Potongan Transaksi
                                        </span>
                                        <h3 className="mt-2 text-[22px] font-extrabold tracking-tight text-stone-950">
                                            Dana pelanggan langsung masuk ke rekening kafe Anda.
                                        </h3>
                                        <p className="mt-3 text-[14.5px] leading-relaxed text-stone-600">
                                            KasirKopi tidak menahan dana dan tidak memotong biaya per transaksi. Anda cukup mengunggah gambar QRIS statis outlet dan mendaftarkan rekening bank atau e-wallet milik kafe sendiri.
                                        </p>
                                        <ul className="mt-5 space-y-2.5 text-[13.5px] font-medium text-stone-700">
                                            <li className="flex items-center gap-2.5">
                                                <Check className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                                                <span>Tunai dengan pilihan uang cepat &amp; kembalian otomatis</span>
                                            </li>
                                            <li className="flex items-center gap-2.5">
                                                <Check className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                                                <span>QRIS statis outlet tampil jelas di layar kasir</span>
                                            </li>
                                            <li className="flex items-center gap-2.5">
                                                <Check className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                                                <span>Bebas tambah banyak rekening (BCA, BRI, SeaBank, DANA, GoPay)</span>
                                            </li>
                                        </ul>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                                        <div className="flex flex-col items-center justify-between rounded-xl border border-stone-200 bg-[#FCFBF9] p-5 text-center">
                                            <div className="w-full text-left text-[12px] font-bold text-stone-500 uppercase">
                                                QRIS Statis Outlet
                                            </div>
                                            <div className="my-4 flex h-36 w-36 items-center justify-center rounded-xl border border-stone-200 bg-white p-3 shadow-xs">
                                                <QrCode className="h-24 w-24 text-stone-900" strokeWidth={1.5} aria-hidden="true" />
                                            </div>
                                            <div className="text-[13.5px] font-bold text-stone-900">Kafe Putak · NMID Terdaftar</div>
                                            <div className="mt-1 text-[12px] text-stone-500">
                                                Konfirmasi manual setelah notifikasi masuk
                                            </div>
                                        </div>

                                        <div className="flex flex-col justify-between rounded-xl border border-stone-200 bg-[#FCFBF9] p-5">
                                            <div className="text-[12px] font-bold text-stone-500 uppercase">
                                                Tujuan Transfer Aktif
                                            </div>
                                            <div className="my-4 space-y-2.5">
                                                {[
                                                    { bank: 'BCA', no: '8291 0442 19', holder: 'a.n. Andi Pratama' },
                                                    { bank: 'SeaBank', no: '9012 8834 0012', holder: 'a.n. Kafe Putak' },
                                                    { bank: 'DANA', no: '0812 9900 4412', holder: 'a.n. Andi Pratama' },
                                                ].map((acc) => (
                                                    <div
                                                        key={acc.bank}
                                                        className="flex items-center justify-between rounded-lg border border-stone-200 bg-white px-3.5 py-2.5"
                                                    >
                                                        <div>
                                                            <div className="text-[12px] font-extrabold text-[#7C4D25]">{acc.bank}</div>
                                                            <div className="text-[13px] font-bold tabular-nums text-stone-900">{acc.no}</div>
                                                        </div>
                                                        <span className="text-[11px] font-medium text-stone-500">{acc.holder}</span>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="text-[12px] text-stone-500">
                                                Kasir memilih rekening tujuan dan menyalin nomor dalam satu ketukan.
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'receipt' && (
                                <div className="grid grid-cols-1 items-center gap-8 p-6 sm:p-8 lg:grid-cols-12">
                                    <div className="flex justify-center lg:col-span-5">
                                        {/* Pratinjau Struk Thermal 58 mm yang Realistis */}
                                        <div className="w-full max-w-[260px] rounded-xl border border-stone-200 bg-white p-5 font-mono text-[11.5px] text-stone-900 shadow-[0_14px_35px_rgba(28,25,23,0.1)]">
                                            <div className="text-center">
                                                <div className="mx-auto mb-1.5 flex h-9 w-9 items-center justify-center rounded-lg bg-[#F5ECE2] text-[#7C4D25]">
                                                    <Coffee className="h-5 w-5" aria-hidden="true" />
                                                </div>
                                                <div className="text-[13px] font-extrabold tracking-wide">KAFE PUTAK</div>
                                                <div className="text-[10.5px] text-stone-500">Jl. Melati No. 18, Bandung</div>
                                            </div>
                                            <div className="my-3 border-t border-dashed border-stone-300" />
                                            <div className="flex justify-between text-[10.5px] text-stone-600">
                                                <span>INV-20261208-0042</span>
                                                <span>14:22 WIB</span>
                                            </div>
                                            <div className="flex justify-between text-[10.5px] text-stone-600">
                                                <span>Kasir: Rina</span>
                                                <span>{demoOrderType === 'dine_in' ? 'Dine In' : 'Take Away'}</span>
                                            </div>
                                            <div className="my-3 border-t border-dashed border-stone-300" />
                                            <div className="space-y-1.5">
                                                {(demoItems.length > 0 ? demoItems : DEMO_MENUS.slice(0, 2).map((m) => ({ ...m, qty: 1, subtotal: m.price }))).map((item) => (
                                                    <div key={item.id} className="flex justify-between gap-2">
                                                        <span className="truncate">
                                                            {item.qty}× {item.name}
                                                        </span>
                                                        <span className="shrink-0 tabular-nums">{formatRupiah(item.subtotal)}</span>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="my-3 border-t border-dashed border-stone-300" />
                                            <div className="flex justify-between text-[12.5px] font-bold">
                                                <span>TOTAL</span>
                                                <span className="tabular-nums">
                                                    {formatRupiah(demoGrandTotal > 0 ? demoGrandTotal : 33000)}
                                                </span>
                                            </div>
                                            <div className="mt-1 flex justify-between text-[10.5px] text-stone-600">
                                                <span>Metode Bayar</span>
                                                <span>QRIS · Lunas</span>
                                            </div>
                                            <div className="my-3 border-t border-dashed border-stone-300" />
                                            <div className="text-center text-[10.5px] text-stone-500">
                                                Terima kasih sudah mampir!
                                            </div>
                                        </div>
                                    </div>

                                    <div className="lg:col-span-7">
                                        <span className="text-[11.5px] font-bold tracking-wider text-[#8B5A2B] uppercase">
                                            Siap Cetak &amp; Kirim Digital
                                        </span>
                                        <h3 className="mt-2 text-[22px] font-extrabold tracking-tight text-stone-950">
                                            Tata letak 58 mm presisi, atau kirim langsung lewat WhatsApp.
                                        </h3>
                                        <p className="mt-3 text-[14.5px] leading-relaxed text-stone-600">
                                            Transaksi selalu dipastikan tersimpan lebih dulu sebelum struk muncul. Jika printer thermal sedang habis kertas atau pelanggan tidak ingin kertas struk, bagikan rincian transaksi lewat WhatsApp dalam satu ketukan.
                                        </p>

                                        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            <div className="rounded-xl border border-stone-200 bg-[#FCFBF9] p-4">
                                                <Printer className="h-5 w-5 text-[#7C4D25]" aria-hidden="true" />
                                                <div className="mt-2.5 text-[14px] font-bold text-stone-900">Cetak Thermal 58 mm</div>
                                                <p className="mt-1 text-[12.5px] text-stone-600">
                                                    Otomatis menyesuaikan lebar kertas thermal 58 mm dari browser, dan Bluetooth ESC/POS di aplikasi Android.
                                                </p>
                                            </div>
                                            <div className="rounded-xl border border-stone-200 bg-[#FCFBF9] p-4">
                                                <MessageCircle className="h-5 w-5 text-[#15803D]" aria-hidden="true" />
                                                <div className="mt-2.5 text-[14px] font-bold text-stone-900">Bagikan via WhatsApp</div>
                                                <p className="mt-1 text-[12.5px] text-stone-600">
                                                    Format pesan rapi berisi nama kedai, nomor invoice, daftar menu, total, serta ucapan penutup outlet.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'report' && (
                                <div className="grid grid-cols-1 gap-6 p-6 sm:p-8 lg:grid-cols-12">
                                    <div className="flex flex-col justify-center lg:col-span-5">
                                        <span className="text-[11.5px] font-bold tracking-wider text-[#8B5A2B] uppercase">
                                            Laporan Harian &amp; Keamanan
                                        </span>
                                        <h3 className="mt-2 text-[22px] font-extrabold tracking-tight text-stone-950">
                                            Tutup kedai tanpa pusing menghitung ulang nota.
                                        </h3>
                                        <p className="mt-3 text-[14.5px] leading-relaxed text-stone-600">
                                            Pemilik langsung melihat total omzet bersih, pemisahan Tunai vs QRIS vs Transfer, 5 menu terlaris, serta daftar transaksi yang dibatalkan (void) dengan alasan tercatat.
                                        </p>
                                        <div className="mt-5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-[13px] font-medium text-amber-950">
                                            Perubahan harga menu di masa depan tidak pernah mengubah angka laporan transaksi lama karena harga saat jual disalin otomatis.
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-stone-200 bg-[#FCFBF9] p-5 lg:col-span-7">
                                        <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                                            <div>
                                                <div className="text-[12px] font-semibold text-stone-500">Rekap Harian · Hari Ini</div>
                                                <div className="text-[22px] font-extrabold tabular-nums text-stone-950">
                                                    Rp2.480.000
                                                </div>
                                            </div>
                                            <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[12px] font-bold text-emerald-700 tabular-nums">
                                                64 selesai · 0 batal
                                            </span>
                                        </div>

                                        <div className="mt-4">
                                            <div className="flex h-2.5 overflow-hidden rounded-full bg-stone-200">
                                                <div style={{ width: '44%' }} className="bg-[#7C4D25]" />
                                                <div style={{ width: '41%' }} className="bg-[#C2854B]" />
                                                <div style={{ width: '15%' }} className="bg-stone-500" />
                                            </div>
                                            <div className="mt-2.5 grid grid-cols-3 gap-2 text-[12px] tabular-nums">
                                                <div>
                                                    <span className="text-stone-500">Tunai (44%)</span>
                                                    <div className="font-bold text-stone-900">Rp1.090.000</div>
                                                </div>
                                                <div>
                                                    <span className="text-stone-500">QRIS (41%)</span>
                                                    <div className="font-bold text-stone-900">Rp1.018.000</div>
                                                </div>
                                                <div>
                                                    <span className="text-stone-500">Transfer (15%)</span>
                                                    <div className="font-bold text-stone-900">Rp372.000</div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="mt-5 border-t border-stone-200 pt-4">
                                            <div className="mb-2.5 text-[12px] font-bold text-stone-500 uppercase">
                                                Menu Terlaris Hari Ini
                                            </div>
                                            <div className="space-y-2 text-[13px]">
                                                {[
                                                    { name: 'Es Kopi Susu Gula Aren', qty: '34 cup', rev: 'Rp612.000' },
                                                    { name: 'Americano Dingin', qty: '21 cup', rev: 'Rp315.000' },
                                                    { name: 'Croissant Butter', qty: '16 pcs', rev: 'Rp320.000' },
                                                ].map((row, idx) => (
                                                    <div
                                                        key={row.name}
                                                        className="flex items-center justify-between rounded-lg border border-stone-200/80 bg-white px-3 py-2"
                                                    >
                                                        <div className="flex items-center gap-2.5">
                                                            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#F4EAE0] text-[11px] font-bold text-[#7C4D25]">
                                                                {idx + 1}
                                                            </span>
                                                            <span className="font-semibold text-stone-900">{row.name}</span>
                                                        </div>
                                                        <div className="flex items-center gap-3 tabular-nums">
                                                            <span className="text-[12px] text-stone-500">{row.qty}</span>
                                                            <span className="font-bold text-stone-900">{row.rev}</span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* KEUNGGULAN DENGAN FOTOGRAFI KAFE NYATA */}
                <section id="keunggulan" className="border-b border-stone-200/80 bg-white py-16 sm:py-24">
                    <div className="mx-auto max-w-[1220px] space-y-16 px-4 sm:px-6 lg:space-y-24 lg:px-8">
                        {/* Baris 1 */}
                        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
                            <div className="lg:col-span-6">
                                <div className="overflow-hidden rounded-2xl border border-stone-200/90 bg-stone-100 shadow-[0_20px_50px_-20px_rgba(28,25,23,0.16)]">
                                    <img
                                        src="/images/landing/receipt-thermal-craft.jpg"
                                        alt="Es kopi susu gula aren, croissant, dan printer thermal 58 mm di meja kayu kedai kopi"
                                        className="aspect-[4/3] w-full object-cover"
                                    />
                                </div>
                            </div>
                            <div className="lg:col-span-6">
                                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F6EDE3] px-2.5 py-1 text-[11.5px] font-bold text-[#7C4D25]">
                                    <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                                    Kecepatan Meja Bar
                                </span>
                                <h2 className="mt-3 text-[28px] leading-[1.16] font-extrabold tracking-[-0.025em] text-stone-950 sm:text-[34px]">
                                    Dirancang agar kasir baru langsung mahir tanpa pelatihan panjang.
                                </h2>
                                <p className="mt-3.5 text-[15px] leading-relaxed text-stone-600">
                                    Saat jam makan siang atau akhir pekan, setiap detik berarti. Antarmuka layar sentuh yang lapang menjaga antrean tetap bergerak tanpa salah pencatatan.
                                </p>

                                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div className="rounded-xl border border-stone-200/80 bg-[#FAF9F7] p-4">
                                        <div className="text-[14px] font-bold text-stone-900">Catatan per Gelas</div>
                                        <p className="mt-1 text-[13px] text-stone-600">
                                            Tulis permintaan pelanggan seperti less sugar, es terpisah, atau extra shot per item.
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-stone-200/80 bg-[#FAF9F7] p-4">
                                        <div className="text-[14px] font-bold text-stone-900">Stok Opsional Fleksibel</div>
                                        <p className="mt-1 text-[13px] text-stone-600">
                                            Aktifkan pantauan stok hanya pada produk tertentu; pengingat muncul otomatis saat menipis.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Baris 2 */}
                        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
                            <div className="order-2 lg:order-1 lg:col-span-6">
                                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F6EDE3] px-2.5 py-1 text-[11.5px] font-bold text-[#7C4D25]">
                                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                    Kendali &amp; Skalabilitas
                                </span>
                                <h2 className="mt-3 text-[28px] leading-[1.16] font-extrabold tracking-[-0.025em] text-stone-950 sm:text-[34px]">
                                    Aman saat didelegasikan ke kasir, siap tumbuh ke tahap berikutnya.
                                </h2>
                                <p className="mt-3.5 text-[15px] leading-relaxed text-stone-600">
                                    Anda tidak perlu selalu berada di balik meja kasir untuk memastikan operasional berjalan jujur dan rapi. Semua peran, pembatalan, dan fitur paket tertata jelas.
                                </p>

                                <div className="mt-6 space-y-3">
                                    {[
                                        {
                                            icon: Users,
                                            title: 'Peran Pemilik & Kasir Terpisah',
                                            desc: 'Kasir hanya mencatat transaksi; ubah menu, pengaturan, dan void khusus pemilik.',
                                        },
                                        {
                                            icon: Smartphone,
                                            title: 'Web Hari Ini, Android Tahan Sinyal Berikutnya',
                                            desc: 'Mulai lewat browser sekarang dan siap terhubung ke aplikasi Android dengan PIN 6 digit.',
                                        },
                                        {
                                            icon: Store,
                                            title: 'Siap Toko Online, Member & KDS',
                                            desc: 'Semua modul pertumbuhan sudah tersedia rapi sesuai kebutuhan paket kedai Anda.',
                                        },
                                    ].map((row) => {
                                        const Icon = row.icon;
                                        return (
                                            <div key={row.title} className="flex items-start gap-3.5">
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-[#FAF9F7] text-[#7C4D25]">
                                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                                </div>
                                                <div>
                                                    <div className="text-[14px] font-bold text-stone-900">{row.title}</div>
                                                    <div className="mt-0.5 text-[13px] text-stone-600">{row.desc}</div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="order-1 lg:order-2 lg:col-span-6">
                                <div className="overflow-hidden rounded-2xl border border-stone-200/90 bg-stone-100 shadow-[0_20px_50px_-20px_rgba(28,25,23,0.16)]">
                                    <img
                                        src="/images/landing/owner-tablet-cafe.jpg"
                                        alt="Pemilik kedai kopi memantau laporan harian kafe melalui tablet"
                                        className="aspect-[16/10] w-full object-cover"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* HARGA PAKET — Modern, Bersih, Berkontras Tajam (Sesuai Bagian 8 PRD) */}
                <section id="paket" className="border-b border-stone-200/80 bg-[#FAF9F7] py-16 sm:py-24">
                    <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8">
                        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
                            <div className="max-w-[580px]">
                                <span className="text-[12px] font-bold tracking-[0.08em] text-[#8B5A2B] uppercase">
                                    Harga Paket Transparan
                                </span>
                                <h2 className="mt-2 text-[28px] leading-[1.15] font-extrabold tracking-[-0.025em] text-stone-950 sm:text-[38px]">
                                    Mulai gratis selamanya, upgrade hanya saat dibutuhkan.
                                </h2>
                                <p className="mt-2.5 text-[15px] text-stone-600">
                                    Bebas dipakai lewat web maupun aplikasi Android tanpa batasan jumlah transaksi.
                                </p>
                            </div>

                            <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1 text-[13px] font-semibold shadow-xs">
                                {[
                                    { key: 'monthly', label: 'Bulanan' },
                                    { key: 'semiannual', label: '6 Bulan (-10%)' },
                                    { key: 'annual', label: '12 Bulan (-20%)' },
                                ].map((opt) => (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        onClick={() => setBillingCycle(opt.key)}
                                        className={`compact-control rounded-lg px-3.5 py-2 transition ${
                                            billingCycle === opt.key
                                                ? 'bg-stone-900 text-white'
                                                : 'text-stone-600 hover:text-stone-950'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
                            {PACKAGES.map((pkg) => {
                                const priceInfo = pkg.prices[billingCycle];
                                return (
                                    <div
                                        key={pkg.key}
                                        className={`relative flex flex-col justify-between overflow-hidden rounded-2xl bg-white p-6 sm:p-7 ${
                                            pkg.featured
                                                ? 'border-2 border-[#7C4D25] shadow-[0_24px_55px_-20px_rgba(124,77,37,0.25)]'
                                                : 'border border-stone-200/90 shadow-xs'
                                        }`}
                                    >
                                        {pkg.featured && (
                                            <div
                                                aria-hidden="true"
                                                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#7C4D25] via-[#B8763C] to-[#7C4D25]"
                                            />
                                        )}

                                        <div>
                                            <div className="flex items-center justify-between gap-2">
                                                <h3 className="text-[20px] font-extrabold text-stone-950">{pkg.name}</h3>
                                                {pkg.badge && (
                                                    <span className="rounded-md bg-[#F6EDE3] px-2.5 py-1 text-[11px] font-bold text-[#7C4D25]">
                                                        {pkg.badge}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-2 text-[13.5px] leading-relaxed text-stone-600">{pkg.tagline}</p>

                                            <div className="mt-5 border-y border-stone-100 py-5">
                                                <div className="flex items-baseline gap-1">
                                                    <span className="text-[34px] leading-none font-extrabold tracking-tight tabular-nums text-stone-950">
                                                        {priceInfo.main}
                                                    </span>
                                                    {priceInfo.unit && (
                                                        <span className="text-[13.5px] font-medium text-stone-500">
                                                            {priceInfo.unit}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="mt-1.5 text-[12.5px] font-semibold text-[#8B5A2B]">
                                                    {priceInfo.sub}
                                                </p>
                                                <p className="mt-1 text-[12px] font-medium text-stone-500">{pkg.users}</p>
                                            </div>

                                            <ul className="mt-5 space-y-2.5 text-[13.5px] text-stone-700">
                                                {pkg.features.map((feat) => (
                                                    <li key={feat} className="flex items-start gap-2.5">
                                                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7C4D25]" aria-hidden="true" />
                                                        <span>{feat}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>

                                        <Link
                                            href={user ? appHref : '/daftar'}
                                            className={`mt-7 flex h-[44px] w-full items-center justify-center rounded-xl text-[14px] font-semibold transition ${
                                                pkg.featured
                                                    ? 'bg-[#7C4D25] text-white shadow-[0_8px_20px_-6px_rgba(124,77,37,0.45)] hover:bg-[#683E1B]'
                                                    : 'border border-stone-300 bg-white text-stone-900 hover:bg-stone-50'
                                            }`}
                                        >
                                            {pkg.cta}
                                        </Link>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="mt-8 text-center">
                            <button
                                type="button"
                                onClick={() => setShowComparison((prev) => !prev)}
                                className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-[13.5px] font-semibold text-stone-700 shadow-xs transition hover:bg-stone-50"
                            >
                                <span>
                                    {showComparison ? 'Sembunyikan Perbandingan Fitur' : 'Lihat Perbandingan Fitur Lengkap'}
                                </span>
                                <ChevronDown
                                    className={`h-4 w-4 transition-transform duration-150 ${showComparison ? 'rotate-180' : ''}`}
                                    aria-hidden="true"
                                />
                            </button>
                        </div>

                        {showComparison && (
                            <div
                                role="region"
                                aria-label="Tabel perbandingan fitur paket KasirKopi"
                                tabIndex={0}
                                className="mt-6 overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-xs"
                            >
                                <table className="w-full min-w-[620px] border-collapse text-left text-[13.5px]">
                                    <thead>
                                        <tr className="border-b border-stone-200 bg-stone-50 text-[12px] font-bold tracking-wide text-stone-500 uppercase">
                                            <th className="px-5 py-3.5">Fitur KasirKopi</th>
                                            <th className="px-4 py-3.5 text-center">Pemula</th>
                                            <th className="px-4 py-3.5 text-center text-[#7C4D25]">Starter</th>
                                            <th className="px-4 py-3.5 text-center">Bisnis</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-stone-100">
                                        {COMPARISON_ROWS.map((row) => (
                                            <tr key={row.feature} className="hover:bg-stone-50/70">
                                                <td className="px-5 py-3 font-medium text-stone-800">{row.feature}</td>
                                                {['pemula', 'starter', 'bisnis'].map((tier) => (
                                                    <td key={tier} className="px-4 py-3 text-center">
                                                        {row[tier] ? (
                                                            <Check className="mx-auto h-4 w-4 text-emerald-600" aria-label="Termasuk" />
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 text-[12px] text-stone-400">
                                                                <Lock className="h-3 w-3" aria-hidden="true" />
                                                                Terkunci
                                                            </span>
                                                        )}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </section>

                {/* TANYA JAWAB (FAQ) */}
                <section id="faq" className="bg-white py-16 sm:py-24">
                    <div className="mx-auto grid max-w-[1220px] grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
                        <div className="lg:col-span-4">
                            <span className="text-[12px] font-bold tracking-[0.08em] text-[#8B5A2B] uppercase">
                                Tanya Jawab
                            </span>
                            <h2 className="mt-2 text-[28px] leading-[1.15] font-extrabold tracking-[-0.025em] text-stone-950 sm:text-[32px]">
                                Pertanyaan umum sebelum memulai.
                            </h2>
                            <p className="mt-3 text-[14.5px] leading-relaxed text-stone-600">
                                Masih ingin mencoba langsung? Paket Pemula bisa langsung Anda gunakan tanpa biaya apa pun.
                            </p>
                        </div>

                        <div className="divide-y divide-stone-200 border-y border-stone-200 lg:col-span-8">
                            {FAQS.map((item, idx) => {
                                const isOpen = openFaq === idx;
                                return (
                                    <div key={item.q}>
                                        <button
                                            type="button"
                                            onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                                            aria-expanded={isOpen}
                                            className="flex w-full items-center justify-between gap-4 py-5 text-left"
                                        >
                                            <span className="text-[15.5px] font-bold text-stone-900">{item.q}</span>
                                            <ChevronDown
                                                className={`h-5 w-5 shrink-0 text-stone-400 transition-transform duration-150 ${
                                                    isOpen ? 'rotate-180 text-[#7C4D25]' : ''
                                                }`}
                                                aria-hidden="true"
                                            />
                                        </button>
                                        {isOpen && (
                                            <p className="pb-5 pr-8 text-[14.5px] leading-relaxed text-stone-600">{item.a}</p>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* BANNER PENUTUP MODERN DENGAN CAHAYA AMBIEN HANGAT */}
                <section className="mx-auto max-w-[1220px] px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8">
                    <div className="relative overflow-hidden rounded-2xl bg-[#1A130F] px-6 py-12 text-white shadow-[0_24px_60px_-20px_rgba(26,19,15,0.45)] sm:px-12 sm:py-14">
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(201,138,75,0.38),transparent_70%)]"
                        />
                        <div className="relative z-10 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
                            <div className="max-w-[580px]">
                                <h2 className="text-[26px] leading-[1.15] font-extrabold tracking-[-0.025em] sm:text-[34px]">
                                    Siap membuat operasional kedai Anda lebih cepat dan terkendali?
                                </h2>
                                <p className="mt-2.5 text-[15px] leading-relaxed text-stone-300">
                                    Daftar akun outlet dalam 3 langkah singkat. Mulai gratis selamanya di Paket Pemula tanpa biaya pemasangan.
                                </p>
                            </div>
                            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                                <Link
                                    href={user ? appHref : '/daftar'}
                                    className="inline-flex h-[48px] items-center justify-center gap-2 rounded-xl bg-[#D49556] px-6 text-[14.5px] font-bold text-stone-950 transition hover:bg-[#E1A568]"
                                >
                                    <span>{user ? 'Buka Aplikasi' : 'Daftar Outlet Gratis'}</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                                {!user && (
                                    <Link
                                        href="/masuk"
                                        className="inline-flex h-[48px] items-center justify-center rounded-xl border border-white/20 bg-white/5 px-6 text-[14.5px] font-semibold text-white transition hover:bg-white/10"
                                    >
                                        Masuk
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            {/* Footer Terstruktur */}
            <footer className="border-t border-stone-200 bg-[#FAF9F7] py-12">
                <div className="mx-auto grid max-w-[1220px] grid-cols-1 gap-8 px-4 sm:px-6 md:grid-cols-12 lg:px-8">
                    <div className="md:col-span-5">
                        <BrandLogo size={24} textClassName="text-[17px]" />
                        <p className="mt-3 max-w-[340px] text-[13.5px] leading-relaxed text-stone-600">
                            Aplikasi kasir modern khusus kafe dan kedai kopi Indonesia — transaksi cepat di bawah 30 detik, dana langsung ke rekening kafe Anda.
                        </p>
                    </div>
                    <div className="md:col-span-3">
                        <div className="text-[12px] font-bold tracking-wider text-stone-900 uppercase">Produk</div>
                        <ul className="mt-3 space-y-2 text-[13.5px] text-stone-600">
                            <li>
                                <a href="#produk" className="hover:text-stone-950">
                                    Layar Kasir &amp; Keranjang
                                </a>
                            </li>
                            <li>
                                <a href="#keunggulan" className="hover:text-stone-950">
                                    QRIS Statis &amp; Transfer
                                </a>
                            </li>
                            <li>
                                <a href="#paket" className="hover:text-stone-950">
                                    Perbandingan Paket
                                </a>
                            </li>
                            <li>
                                <a href="#faq" className="hover:text-stone-950">
                                    Tanya Jawab
                                </a>
                            </li>
                        </ul>
                    </div>
                    <div className="md:col-span-4">
                        <div className="text-[12px] font-bold tracking-wider text-stone-900 uppercase">Mulai Menggunakan</div>
                        <p className="mt-3 text-[13.5px] text-stone-600">
                            Coba langsung di tablet, HP, atau komputer outlet Anda hari ini.
                        </p>
                        <div className="mt-4 flex items-center gap-3">
                            <Link
                                href="/daftar"
                                className="inline-flex h-[38px] items-center rounded-lg bg-[#7C4D25] px-4 text-[13px] font-semibold text-white hover:bg-[#683E1B]"
                            >
                                Daftar Gratis
                            </Link>
                            <Link
                                href="/masuk"
                                className="inline-flex h-[38px] items-center rounded-lg border border-stone-300 bg-white px-4 text-[13px] font-semibold text-stone-800 hover:bg-stone-50"
                            >
                                Masuk
                            </Link>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
