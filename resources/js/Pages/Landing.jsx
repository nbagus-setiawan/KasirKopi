import { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowUpRight,
    Check,
    ChevronDown,
    CreditCard,
    Menu as MenuIcon,
    Minus,
    Plus,
    QrCode,
    ReceiptText,
    RotateCcw,
    Wallet,
    X,
} from 'lucide-react';
import BrandLogo from '../Components/BrandLogo';
import { formatRupiah } from '../utils/format';

const DEMO_MENUS = [
    { id: 'aren', name: 'Es Kopi Susu Gula Aren', price: 18000 },
    { id: 'americano', name: 'Americano Dingin', price: 15000 },
    { id: 'matcha', name: 'Matcha Latte', price: 22000 },
    { id: 'croissant', name: 'Croissant Butter', price: 20000 },
];

const EDITORIAL_PILLARS = [
    {
        num: '01',
        title: 'Dana langsung masuk ke rekening kafe Anda',
        body: 'Unggah gambar QRIS statis milik outlet dan daftarkan rekening bank atau e-wallet pilihan sendiri. Kasir tinggal mengonfirmasi setelah notifikasi masuk — tanpa potongan per transaksi.',
    },
    {
        num: '02',
        title: 'Kerja bar terasa ringan di jam ramai',
        body: 'Antarmuka layar sentuh yang lapang untuk memilih menu, menandai Dine In atau Take Away, menulis catatan per gelas, dan menghitung kembalian otomatis di bawah 30 detik.',
    },
    {
        num: '03',
        title: 'Kendali penuh tetap di tangan pemilik',
        body: 'Karyawan kasir memiliki akun terpisah tanpa akses mengubah harga menu, melihat laporan omzet penuh, ataupun membatalkan transaksi secara sepihak.',
    },
];

const FEATURE_INDEX = [
    {
        label: 'Katalog & Harga Aman',
        title: 'Menu, kategori, dan stok opsional',
        detail: 'Ubah harga menu kapan saja tanpa memengaruhi riwayat laporan lama. Aktifkan pantauan stok hanya pada produk yang memang ingin Anda awasi.',
    },
    {
        label: 'Rekap Harian Jelas',
        title: 'Omzet, porsi bayar, dan 5 menu terlaris',
        detail: 'Lihat komposisi Tunai, QRIS, dan Transfer setiap hari tanpa perlu menghitung ulang bon kertas di akhir shift.',
    },
    {
        label: 'Siap Berkembang',
        title: 'Shift kasir, toko online, member, hingga KDS',
        detail: 'Semua fitur lanjutan sudah tertata rapi di dalam aplikasi dan langsung terbuka begitu kedai Anda naik paket.',
    },
    {
        label: 'Web & Android',
        title: 'Pakai lewat browser hari ini, siap Android berikutnya',
        detail: 'Buka langsung di tablet, HP, atau komputer. Terhubung ke pengembangan aplikasi Android dengan kunci PIN 6 digit dan pencatatan tetap jalan saat sinyal terganggu.',
    },
];

const PACKAGES = [
    {
        key: 'pemula',
        name: 'Pemula',
        tagline: 'Untuk kedai yang ingin segera beralih dari catatan kertas ke kasir digital yang rapi.',
        featured: false,
        users: '1 Pemilik Outlet',
        prices: {
            monthly: { main: 'Rp0', sub: 'Gratis selamanya · tanpa batas waktu' },
            semiannual: { main: 'Rp0', sub: 'Gratis selamanya · tanpa biaya tersembunyi' },
            annual: { main: 'Rp0', sub: 'Gratis selamanya · tanpa kartu kredit' },
        },
        cta: 'Mulai Gratis',
        features: [
            'Layar kasir lengkap (Dine In & Take Away)',
            'Tunai, QRIS statis, & Transfer rekening sendiri',
            'Cetak struk thermal 58 mm & kirim WhatsApp',
            'Riwayat transaksi penuh & void khusus pemilik',
            'Kelola menu & kategori tanpa batas',
            'Pusat Bantuan (FAQ & kirim masukan)',
        ],
    },
    {
        key: 'starter',
        name: 'Starter',
        tagline: 'Pilihan utama kedai aktif dengan kasir karyawan, diskon pelanggan, dan rekap harian.',
        featured: true,
        badge: 'Paling Diminati',
        users: '1 Pemilik + Akun Kasir',
        prices: {
            monthly: { main: 'Rp150.000', unit: '/bln', sub: 'Bulan pertama Rp135.000 (hemat 10%)' },
            semiannual: { main: 'Rp810.000', unit: '/6 bln', sub: 'Setara Rp135.000/bln (hemat 10%)' },
            annual: { main: 'Rp1.440.000', unit: '/thn', sub: 'Setara Rp120.000/bln (hemat 20%)' },
        },
        cta: 'Pilih Paket Starter',
        features: [
            'Seluruh fitur Paket Pemula',
            'Diskon transaksi (nominal atau persen)',
            'Logo outlet & teks ucapan di struk 58 mm',
            'Laporan harian & ekspor data (CSV, XML, XLSX)',
            'Stok produk opsional dengan pengingat menipis',
            'Shift kasir, impor menu, toko online & chat admin',
        ],
    },
    {
        key: 'bisnis',
        name: 'Bisnis',
        tagline: 'Untuk kafe bervolume tinggi dengan tim besar, laporan profit, dan pelanggan setia.',
        featured: false,
        users: '1 Pemilik + hingga 10 Kasir',
        prices: {
            monthly: { main: 'Rp250.000', unit: '/bln', sub: 'Bulan pertama Rp212.500 (hemat 15%)' },
            semiannual: { main: 'Rp1.350.000', unit: '/6 bln', sub: 'Setara Rp225.000/bln (hemat 10%)' },
            annual: { main: 'Rp2.400.000', unit: '/thn', sub: 'Setara Rp200.000/bln (hemat 20%)' },
        },
        cta: 'Pilih Paket Bisnis',
        features: [
            'Seluruh fitur Paket Starter',
            'Laporan mingguan, bulanan, & kinerja per kasir',
            'Harga modal produk (HPP) & laporan profit bersih',
            'Member pelanggan, poin belanja, & voucher promo',
            'Kitchen Display System (KDS) untuk bar & dapur',
            'Chat prioritas langsung dengan tim admin',
        ],
    },
];

const COMPARISON_ROWS = [
    { feature: 'Layar kasir, catatan per item, Dine In / Take Away', pemula: true, starter: true, bisnis: true },
    { feature: 'Pembayaran Tunai, QRIS statis, & Transfer', pemula: true, starter: true, bisnis: true },
    { feature: 'Cetak struk 58 mm & bagikan lewat WhatsApp', pemula: true, starter: true, bisnis: true },
    { feature: 'Riwayat transaksi penuh & pembatalan (void) pemilik', pemula: true, starter: true, bisnis: true },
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
        a: 'Ya. Paket Pemula dapat digunakan gratis selamanya tanpa batas masa percobaan dan tanpa kartu pembayaran. Anda bebas berpindah ke Starter atau Bisnis kapan saja saat kedai membutuhkan fitur tambahan.',
    },
    {
        q: 'Apakah dana pembayaran QRIS dan transfer ditahan oleh KasirKopi?',
        a: 'Tidak sama sekali. Anda mengunggah gambar QRIS statis outlet dan memasukkan rekening bank atau e-wallet milik kafe sendiri. Dana langsung masuk ke rekening Anda dengan potongan 0% dari KasirKopi.',
    },
    {
        q: 'Apakah kasir baru butuh waktu lama untuk belajar?',
        a: 'Tidak. Tampilan layar kasir disusun sederhana dengan tombol sentuh besar dalam Bahasa Indonesia yang jernih. Kasir baru biasanya sudah lancar mencatat pesanan dan menerima pembayaran dalam hitungan menit.',
    },
    {
        q: 'Apakah saya wajib mengisi jumlah stok untuk semua minuman?',
        a: 'Tidak wajib. Fitur stok bersifat opsional — Anda bisa menonaktifkannya atau mengaktifkannya hanya untuk produk tertentu seperti roti, kue, atau minuman botolan.',
    },
    {
        q: 'Bagaimana keamanan jika kedai memakai karyawan kasir bergantian?',
        a: 'Setiap kasir masuk memakai email dan password sendiri dengan hak akses terbatas. Hanya pemilik yang dapat mengubah menu, melihat laporan lengkap, dan membatalkan transaksi. Percobaan password salah 5 kali otomatis mengunci akun selama 5 menit.',
    },
];

export default function Landing() {
    const { auth } = usePage().props;
    const user = auth?.user;
    const appHref = user?.role === 'owner' ? '/dashboard' : '/kasir';

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [billingCycle, setBillingCycle] = useState('monthly');
    const [showComparison, setShowComparison] = useState(false);
    const [openFaq, setOpenFaq] = useState(0);

    // Mini simulasi POS + pratinjau struk 58 mm yang bersih di dalam kartu Bento
    const [demoOrderType, setDemoOrderType] = useState('dine_in');
    const [demoPayment, setDemoPayment] = useState('qris');
    const [demoCart, setDemoCart] = useState({ aren: 2, croissant: 1 });
    const [demoPaid, setDemoPaid] = useState(false);

    const adjustDemoQty = (id, delta) => {
        setDemoPaid(false);
        setDemoCart((prev) => {
            const next = (prev[id] || 0) + delta;
            if (next <= 0) {
                const updated = { ...prev };
                delete updated[id];
                return updated;
            }
            return { ...prev, [id]: Math.min(15, next) };
        });
    };

    const demoItems = DEMO_MENUS.filter((m) => (demoCart[m.id] || 0) > 0).map((m) => ({
        ...m,
        qty: demoCart[m.id],
        subtotal: m.price * demoCart[m.id],
    }));
    const demoTotal = demoItems.reduce((sum, i) => sum + i.subtotal, 0);
    const paymentLabel = demoPayment === 'cash' ? 'Tunai' : demoPayment === 'qris' ? 'QRIS' : 'Transfer';

    return (
        <div className="min-h-dvh bg-[#F8F4EE] text-[#1E120A]">
            <Head title="KasirKopi — Aplikasi Kasir Khusus Kafe & Kedai Kopi" />

            {/* Navigasi Atas Editorial */}
            <header className="sticky top-0 z-40 border-b border-[#E6DDD1]/80 bg-[#F8F4EE]/90 backdrop-blur-md">
                <div className="mx-auto flex h-[74px] max-w-[1220px] items-center justify-between gap-4 px-5 sm:px-8">
                    <Link href="/" className="inline-flex items-center focus:outline-none">
                        <BrandLogo size={27} textClassName="text-[19px]" />
                    </Link>

                    <nav
                        className="hidden items-center gap-8 text-[13.5px] font-medium text-[#5A4535] md:flex"
                        aria-label="Navigasi Utama"
                    >
                        <a href="#filosofi" className="transition hover:text-[#1E120A]">
                            Kenapa KasirKopi
                        </a>
                        <a href="#pengalaman" className="transition hover:text-[#1E120A]">
                            Alur Kasir
                        </a>
                        <a href="#paket" className="transition hover:text-[#1E120A]">
                            Harga Paket
                        </a>
                        <a href="#faq" className="transition hover:text-[#1E120A]">
                            Tanya Jawab
                        </a>
                    </nav>

                    <div className="hidden items-center gap-3 md:flex">
                        {user ? (
                            <Link
                                href={appHref}
                                className="inline-flex h-[42px] items-center gap-2 rounded-full bg-[#24150C] px-5 text-[13.5px] font-semibold text-[#FAF6F0] transition hover:bg-[#3A2416]"
                            >
                                <span>{user.role === 'owner' ? 'Buka Dashboard' : 'Buka Layar Kasir'}</span>
                                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/masuk"
                                    className="px-3 py-2 text-[13.5px] font-semibold text-[#3C281B] transition hover:text-[#8B5A2B]"
                                >
                                    Masuk
                                </Link>
                                <Link
                                    href="/daftar"
                                    className="inline-flex h-[42px] items-center gap-1.5 rounded-full bg-[#24150C] px-5 text-[13.5px] font-semibold text-[#FAF6F0] transition hover:bg-[#3A2416]"
                                >
                                    <span>Mulai Gratis</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen((prev) => !prev)}
                        aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
                        className="compact-control flex h-10 w-10 items-center justify-center rounded-full border border-[#DFD2C3] bg-white text-[#3C281B] md:hidden"
                    >
                        {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <MenuIcon className="h-5 w-5" aria-hidden="true" />}
                    </button>
                </div>

                {mobileMenuOpen && (
                    <div className="border-t border-[#E6DDD1] bg-[#FAF7F2] px-5 py-5 md:hidden">
                        <div className="flex flex-col space-y-1 text-[15px] font-medium text-[#3C281B]">
                            <a href="#filosofi" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-2.5 hover:bg-[#EFE7DC]">
                                Kenapa KasirKopi
                            </a>
                            <a href="#pengalaman" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-2.5 hover:bg-[#EFE7DC]">
                                Alur Kasir
                            </a>
                            <a href="#paket" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-2.5 hover:bg-[#EFE7DC]">
                                Harga Paket
                            </a>
                            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-2.5 hover:bg-[#EFE7DC]">
                                Tanya Jawab
                            </a>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#E6DDD1] pt-4">
                            {user ? (
                                <Link
                                    href={appHref}
                                    className="col-span-2 flex h-[44px] items-center justify-center gap-2 rounded-full bg-[#24150C] text-[14px] font-semibold text-white"
                                >
                                    <span>{user.role === 'owner' ? 'Buka Dashboard' : 'Buka Layar Kasir'}</span>
                                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href="/masuk"
                                        className="flex h-[44px] items-center justify-center rounded-full border border-[#D9C9B7] bg-white text-[14px] font-semibold text-[#24150C]"
                                    >
                                        Masuk
                                    </Link>
                                    <Link
                                        href="/daftar"
                                        className="flex h-[44px] items-center justify-center rounded-full bg-[#24150C] text-[14px] font-semibold text-white"
                                    >
                                        Mulai Gratis
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </header>

            <main>
                {/* HERO EDITORIAL — Atmosfer Kedai Kopi Nyata */}
                <section className="mx-auto max-w-[1220px] px-5 pt-10 pb-16 sm:px-8 sm:pt-14 sm:pb-24 lg:pt-16">
                    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
                        {/* Kiri: Tipografi Editorial Besar */}
                        <div className="lg:col-span-6">
                            <div className="flex items-center gap-3">
                                <span className="h-px w-8 bg-[#8B5A2B]" aria-hidden="true" />
                                <span className="text-[11.5px] font-bold tracking-[0.14em] text-[#8B5A2B] uppercase">
                                    Kasir Khusus Kedai Kopi Indonesia
                                </span>
                            </div>

                            <h1 className="mt-5 font-display text-[42px] leading-[1.06] font-semibold tracking-[-0.025em] text-[#1E120A] sm:text-[56px] lg:text-[62px]">
                                Cepat di meja bar,{' '}
                                <span className="italic text-[#8B5A2B]">tenang</span> di laporan harian.
                            </h1>

                            <p className="mt-6 max-w-[500px] text-[15.5px] leading-[1.7] text-[#5B4737] sm:text-[16.5px]">
                                Terima pesanan pelanggan, catat pembayaran Tunai, QRIS statis, dan Transfer langsung ke rekening kafe Anda sendiri, lalu cetak struk 58 mm atau kirim lewat WhatsApp — tanpa potongan transaksi.
                            </p>

                            <div className="mt-8 flex flex-wrap items-center gap-4">
                                <Link
                                    href={user ? appHref : '/daftar'}
                                    className="inline-flex h-[50px] items-center justify-center gap-2.5 rounded-full bg-[#24150C] px-7 text-[14.5px] font-semibold text-[#FAF6F0] transition hover:bg-[#3A2416]"
                                >
                                    <span>{user ? 'Lanjut ke Aplikasi' : 'Coba Gratis Selamanya'}</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                                <a
                                    href="#paket"
                                    className="inline-flex h-[50px] items-center gap-1.5 px-2 text-[14.5px] font-semibold text-[#6F451E] underline decoration-[#C9AA8A] decoration-2 underline-offset-8 transition hover:text-[#24150C] hover:decoration-[#24150C]"
                                >
                                    <span>Lihat rincian paket</span>
                                </a>
                            </div>

                            {/* Garis Fakta Editorial Ringkas */}
                            <div className="mt-12 grid grid-cols-3 gap-5 border-t border-[#E4D9CA] pt-7">
                                <div>
                                    <div className="font-display text-[26px] leading-none font-semibold tabular-nums text-[#1E120A] sm:text-[30px]">
                                        &lt; 30 dtk
                                    </div>
                                    <div className="mt-1.5 text-[12px] leading-snug text-[#735D4B]">
                                        Target selesai per transaksi
                                    </div>
                                </div>
                                <div>
                                    <div className="font-display text-[26px] leading-none font-semibold tabular-nums text-[#1E120A] sm:text-[30px]">
                                        0%
                                    </div>
                                    <div className="mt-1.5 text-[12px] leading-snug text-[#735D4B]">
                                        Potongan QRIS &amp; transfer
                                    </div>
                                </div>
                                <div>
                                    <div className="font-display text-[26px] leading-none font-semibold tabular-nums text-[#1E120A] sm:text-[30px]">
                                        58 mm
                                    </div>
                                    <div className="mt-1.5 text-[12px] leading-snug text-[#735D4B]">
                                        Cetak thermal &amp; WhatsApp
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Kanan: Fotografi Editorial Barista & POS + Kartu Transaksi Mengambang */}
                        <div className="lg:col-span-6">
                            <div className="relative">
                                <div className="overflow-hidden rounded-[28px] bg-[#E8DDD0] shadow-[0_30px_70px_rgba(36,21,12,0.14)]">
                                    <img
                                        src="/images/landing/hero-barista-pos.jpg"
                                        alt="Barista kedai kopi menuang latte art di samping meja kasir tablet dan printer struk thermal"
                                        className="aspect-[4/3] w-full object-cover"
                                    />
                                </div>

                                {/* Kartu Transaksi Mengambang Halus */}
                                <div className="mt-4 rounded-2xl border border-[#E6DACB] bg-white/95 p-4 shadow-[0_18px_40px_rgba(36,21,12,0.12)] backdrop-blur-md sm:absolute sm:right-5 sm:-bottom-6 sm:mt-0 sm:w-[320px]">
                                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#8A7360]">
                                        <span className="tabular-nums">INV-20261208-0042</span>
                                        <span className="inline-flex items-center gap-1.5 text-[#15803D]">
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                                            Lunas · QRIS
                                        </span>
                                    </div>
                                    <div className="mt-2 flex items-end justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="truncate text-[14px] font-bold text-[#1E120A]">
                                                2× Es Kopi Susu Gula Aren
                                            </div>
                                            <div className="mt-0.5 text-[12px] text-[#7D6654]">
                                                Dine In · Less sugar · Struk tercetak
                                            </div>
                                        </div>
                                        <div className="shrink-0 text-[16px] font-extrabold tabular-nums text-[#7A4B22]">
                                            Rp36.000
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* FILOSOFI / KENAPA KASIRKOPI — Garis Pemisah Editorial Tanpa Kotak Berulang */}
                <section id="filosofi" className="border-y border-[#E5DACB] bg-[#F1E9DE] py-16 sm:py-24">
                    <div className="mx-auto max-w-[1220px] px-5 sm:px-8">
                        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
                            <div className="lg:col-span-7">
                                <span className="text-[11.5px] font-bold tracking-[0.14em] text-[#8B5A2B] uppercase">
                                    Dibuat Untuk Realita Kafe
                                </span>
                                <h2 className="mt-3 font-display text-[32px] leading-[1.14] font-semibold tracking-[-0.02em] text-[#1E120A] sm:text-[42px]">
                                    Bukan aplikasi kasir generik yang penuh menu rumit.
                                </h2>
                            </div>
                            <p className="text-[15px] leading-[1.7] text-[#5B4737] lg:col-span-5">
                                Pemilik kedai kopi hanya butuh tiga hal setiap hari: antrean bar bergerak cepat, uang masuk cocok dengan mutasi, dan angka omzet terlihat jelas kapan saja.
                            </p>
                        </div>

                        <div className="mt-14 grid grid-cols-1 divide-y divide-[#DDD0BF] border-t border-[#DDD0BF] md:grid-cols-3 md:divide-x md:divide-y-0">
                            {EDITORIAL_PILLARS.map((pillar) => (
                                <div key={pillar.num} className="py-8 md:px-8 md:py-10 md:first:pl-0 md:last:pr-0">
                                    <span className="font-display text-[22px] italic text-[#9C6735]">
                                        {pillar.num}
                                    </span>
                                    <h3 className="mt-4 text-[19px] leading-snug font-bold text-[#1E120A]">
                                        {pillar.title}
                                    </h3>
                                    <p className="mt-3 text-[14.5px] leading-[1.7] text-[#5D4939]">
                                        {pillar.body}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* BENTO EDITORIAL — Fotografi Nyata + Simulasi Interaktif Elegan */}
                <section id="pengalaman" className="mx-auto max-w-[1220px] px-5 py-16 sm:px-8 sm:py-24">
                    <div className="max-w-[640px]">
                        <span className="text-[11.5px] font-bold tracking-[0.14em] text-[#8B5A2B] uppercase">
                            Pengalaman Nyata di Kedai
                        </span>
                        <h2 className="mt-3 font-display text-[32px] leading-[1.14] font-semibold tracking-[-0.02em] text-[#1E120A] sm:text-[42px]">
                            Rasakan ritme kerja dari pesanan pertama hingga tutup kedai.
                        </h2>
                    </div>

                    {/* Baris Bento 1: Foto Struk 58mm (7 col) + Tablet Mini POS Interaktif (5 col) */}
                    <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
                        {/* Kartu Fotografi Struk & Kopi */}
                        <div className="group flex flex-col overflow-hidden rounded-[26px] border border-[#E6DACB] bg-white lg:col-span-7">
                            <div className="relative flex-1 overflow-hidden bg-[#EAE0D5]">
                                <img
                                    src="/images/landing/receipt-thermal-craft.jpg"
                                    alt="Es kopi susu gula aren, croissant, dan printer thermal 58 mm mencetak struk pembayaran"
                                    className="h-full min-h-[280px] w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                                />
                            </div>
                            <div className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-end sm:p-8">
                                <div className="max-w-[420px]">
                                    <span className="text-[11px] font-bold tracking-[0.12em] text-[#8B5A2B] uppercase">
                                        Struk Thermal 58 mm &amp; WhatsApp
                                    </span>
                                    <h3 className="mt-1.5 font-display text-[24px] leading-snug font-semibold text-[#1E120A]">
                                        Transaksi tersimpan aman sebelum struk keluar.
                                    </h3>
                                    <p className="mt-2 text-[14px] leading-relaxed text-[#624E3E]">
                                        Cetak rapi ke kertas thermal 58 mm atau bagikan langsung ke WhatsApp pelanggan — lengkap dengan logo outlet dan kalimat penutup kedai Anda.
                                    </p>
                                </div>
                                <Link
                                    href={user ? appHref : '/daftar'}
                                    className="inline-flex shrink-0 items-center gap-1.5 text-[13.5px] font-semibold text-[#7A4B22] hover:text-[#24150C]"
                                >
                                    <span>Coba sekarang</span>
                                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            </div>
                        </div>

                        {/* Kartu Bingkai Tablet Kasir Interaktif */}
                        <div className="flex flex-col justify-between rounded-[26px] bg-[#24150C] p-6 text-[#FAF6F0] sm:p-7 lg:col-span-5">
                            <div>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <span className="text-[11px] font-semibold tracking-[0.12em] text-[#D7A36B] uppercase">
                                            Coba Langsung
                                        </span>
                                        <h3 className="mt-1 font-display text-[22px] font-semibold text-white">
                                            Simulasi Kasir Cepat
                                        </h3>
                                    </div>
                                    <div className="inline-flex rounded-full bg-white/10 p-1 text-[11px] font-semibold">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setDemoOrderType('dine_in');
                                                setDemoPaid(false);
                                            }}
                                            className={`compact-control rounded-full px-2.5 py-1 transition ${
                                                demoOrderType === 'dine_in' ? 'bg-[#FAF6F0] text-[#24150C]' : 'text-[#D8C6B4]'
                                            }`}
                                        >
                                            Dine In
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setDemoOrderType('take_away');
                                                setDemoPaid(false);
                                            }}
                                            className={`compact-control rounded-full px-2.5 py-1 transition ${
                                                demoOrderType === 'take_away' ? 'bg-[#FAF6F0] text-[#24150C]' : 'text-[#D8C6B4]'
                                            }`}
                                        >
                                            Take Away
                                        </button>
                                    </div>
                                </div>

                                {/* Layar Dalam Tablet */}
                                <div className="mt-5 rounded-2xl bg-[#FAF7F2] p-4 text-[#1E120A]">
                                    {demoPaid ? (
                                        <div className="py-2 text-center">
                                            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
                                                <Check className="h-5 w-5" aria-hidden="true" />
                                            </div>
                                            <div className="mt-2.5 text-[15px] font-bold text-[#1E120A]">
                                                Pembayaran Tercatat
                                            </div>
                                            <p className="mt-0.5 text-[12px] text-[#735D4B]">
                                                Struk 58 mm siap dicetak atau dibagikan
                                            </p>

                                            <div className="mx-auto mt-4 max-w-[230px] rounded-xl border border-dashed border-[#D6C5B2] bg-white px-4 py-3 text-left font-mono text-[11.5px] text-[#2B1B11]">
                                                <div className="text-center font-bold">KAFE PUTAK</div>
                                                <div className="my-2 border-t border-dashed border-[#D6C5B2]" />
                                                {demoItems.map((item) => (
                                                    <div key={item.id} className="flex justify-between gap-2 py-0.5">
                                                        <span className="truncate">
                                                            {item.qty}× {item.name}
                                                        </span>
                                                        <span className="shrink-0 tabular-nums">{formatRupiah(item.subtotal)}</span>
                                                    </div>
                                                ))}
                                                <div className="my-2 border-t border-dashed border-[#D6C5B2]" />
                                                <div className="flex justify-between font-bold">
                                                    <span>TOTAL ({paymentLabel})</span>
                                                    <span className="tabular-nums">{formatRupiah(demoTotal)}</span>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => setDemoPaid(false)}
                                                className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#7A4B22] hover:underline"
                                            >
                                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                                <span>Coba pesanan lain</span>
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="space-y-2">
                                                {DEMO_MENUS.map((menu) => {
                                                    const qty = demoCart[menu.id] || 0;
                                                    return (
                                                        <div
                                                            key={menu.id}
                                                            className="flex items-center justify-between gap-2 rounded-xl border border-[#EAE0D5] bg-white px-3 py-2.5"
                                                        >
                                                            <div className="min-w-0">
                                                                <div className="truncate text-[13px] font-semibold text-[#1E120A]">
                                                                    {menu.name}
                                                                </div>
                                                                <div className="text-[12px] font-bold tabular-nums text-[#8B5A2B]">
                                                                    {formatRupiah(menu.price)}
                                                                </div>
                                                            </div>
                                                            <div className="flex shrink-0 items-center gap-1.5">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => adjustDemoQty(menu.id, -1)}
                                                                    disabled={qty === 0}
                                                                    aria-label={`Kurangi ${menu.name}`}
                                                                    className="compact-control flex h-7 w-7 items-center justify-center rounded-full border border-[#E2D4C4] bg-[#FAF6F1] text-[#4F3929] disabled:opacity-35"
                                                                >
                                                                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                                                </button>
                                                                <span className="w-5 text-center text-[13px] font-bold tabular-nums text-[#1E120A]">
                                                                    {qty}
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => adjustDemoQty(menu.id, 1)}
                                                                    aria-label={`Tambah ${menu.name}`}
                                                                    className="compact-control flex h-7 w-7 items-center justify-center rounded-full bg-[#24150C] text-white hover:bg-[#3A2416]"
                                                                >
                                                                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            <div className="mt-3.5 grid grid-cols-3 gap-1.5">
                                                {[
                                                    { key: 'cash', label: 'Tunai', icon: Wallet },
                                                    { key: 'qris', label: 'QRIS', icon: QrCode },
                                                    { key: 'transfer', label: 'Transfer', icon: CreditCard },
                                                ].map((m) => {
                                                    const Icon = m.icon;
                                                    return (
                                                        <button
                                                            key={m.key}
                                                            type="button"
                                                            onClick={() => setDemoPayment(m.key)}
                                                            className={`compact-control flex items-center justify-center gap-1.5 rounded-lg border py-2 text-[11.5px] font-semibold transition ${
                                                                demoPayment === m.key
                                                                    ? 'border-[#8B5A2B] bg-[#F4EAE0] text-[#653D1B]'
                                                                    : 'border-[#E6DACB] bg-white text-[#6A5545]'
                                                            }`}
                                                        >
                                                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                                                            <span>{m.label}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            <div className="mt-4 flex items-center justify-between border-t border-[#EAE0D5] pt-3.5">
                                                <div>
                                                    <div className="text-[11px] font-medium text-[#7D6654]">
                                                        Total ({demoOrderType === 'dine_in' ? 'Dine In' : 'Take Away'})
                                                    </div>
                                                    <div className="text-[18px] font-extrabold tabular-nums text-[#1E120A]">
                                                        {formatRupiah(demoTotal)}
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    disabled={demoTotal === 0}
                                                    onClick={() => setDemoPaid(true)}
                                                    className="inline-flex h-[40px] items-center gap-1.5 rounded-full bg-[#8B5A2B] px-4 text-[13px] font-semibold text-white transition hover:bg-[#70461E] disabled:opacity-40"
                                                >
                                                    <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                                                    <span>Simulasi Bayar</span>
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>

                            <p className="mt-4 text-[12px] leading-relaxed text-[#C7B3A0]">
                                Ketuk tombol tambah atau kurangi, pilih metode bayar, lalu tekan <strong className="font-semibold text-[#FAF6F0]">Simulasi Bayar</strong> untuk melihat pratinjau struk thermal 58 mm.
                            </p>
                        </div>
                    </div>

                    {/* Baris Bento 2: Daftar Fitur Editorial (5 col) + Foto Pemilik Kafe Memantau Omzet (7 col) */}
                    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                        <div className="flex flex-col justify-between rounded-[26px] border border-[#E6DACB] bg-white p-6 sm:p-8 lg:col-span-5">
                            <div className="divide-y divide-[#EFE7DD]">
                                {FEATURE_INDEX.map((item) => (
                                    <div key={item.title} className="py-4 first:pt-0 last:pb-0">
                                        <span className="text-[11px] font-bold tracking-[0.1em] text-[#9A6836] uppercase">
                                            {item.label}
                                        </span>
                                        <h3 className="mt-1 text-[16px] font-bold text-[#1E120A]">{item.title}</h3>
                                        <p className="mt-1 text-[13.5px] leading-relaxed text-[#624E3E]">{item.detail}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="group relative overflow-hidden rounded-[26px] border border-[#E6DACB] bg-[#24150C] lg:col-span-7">
                            <img
                                src="/images/landing/owner-tablet-cafe.jpg"
                                alt="Pemilik kafe memantau laporan harian kedai kopi melalui tablet sambil menikmati kopi"
                                className="h-full min-h-[340px] w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                            />
                            <div
                                aria-hidden="true"
                                className="absolute inset-0 bg-gradient-to-t from-[#1E120A]/85 via-[#1E120A]/25 to-transparent"
                            />
                            <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
                                <span className="text-[11px] font-semibold tracking-[0.14em] text-[#E6BC8E] uppercase">
                                    Ketenangan Pemilik Kafe
                                </span>
                                <h3 className="mt-1.5 max-w-[460px] font-display text-[24px] leading-snug font-semibold sm:text-[28px]">
                                    Pantau omzet hari ini, porsi metode bayar, dan menu terlaris dari mana saja.
                                </h3>
                                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/20 pt-4 text-[12.5px] text-[#EDE2D6] tabular-nums">
                                    <span>Tunai, QRIS, &amp; Transfer terpisah rapi</span>
                                    <span aria-hidden="true" className="hidden text-white/35 sm:inline">
                                        &middot;
                                    </span>
                                    <span>Pembatalan (void) hanya dengan password pemilik</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* HARGA PAKET — Menu Harga Editorial (Bagian 8 PRD) */}
                <section id="paket" className="border-t border-[#E5DACB] bg-[#F1E9DE] py-16 sm:py-24">
                    <div className="mx-auto max-w-[1220px] px-5 sm:px-8">
                        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
                            <div className="max-w-[580px]">
                                <span className="text-[11.5px] font-bold tracking-[0.14em] text-[#8B5A2B] uppercase">
                                    Paket Langganan
                                </span>
                                <h2 className="mt-3 font-display text-[32px] leading-[1.12] font-semibold tracking-[-0.02em] text-[#1E120A] sm:text-[44px]">
                                    Mulai gratis, naik paket saat kedai semakin ramai.
                                </h2>
                                <p className="mt-3 text-[15px] text-[#5B4737]">
                                    Bebas dipakai di web maupun aplikasi Android tanpa batasan jumlah transaksi harian.
                                </p>
                            </div>

                            {/* Switch Periode Pembayaran */}
                            <div className="inline-flex rounded-full border border-[#DCD0C0] bg-[#FAF7F2] p-1 text-[13px] font-semibold">
                                {[
                                    { key: 'monthly', label: 'Bulanan' },
                                    { key: 'semiannual', label: '6 Bulan (-10%)' },
                                    { key: 'annual', label: '12 Bulan (-20%)' },
                                ].map((opt) => (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        onClick={() => setBillingCycle(opt.key)}
                                        className={`compact-control rounded-full px-4 py-2 transition ${
                                            billingCycle === opt.key
                                                ? 'bg-[#24150C] text-[#FAF6F0]'
                                                : 'text-[#5A4535] hover:text-[#1E120A]'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* 3 Kartu Paket */}
                        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
                            {PACKAGES.map((pkg) => {
                                const priceInfo = pkg.prices[billingCycle];
                                const dark = pkg.featured;

                                return (
                                    <div
                                        key={pkg.key}
                                        className={`flex flex-col justify-between rounded-[26px] p-7 sm:p-8 ${
                                            dark
                                                ? 'bg-[#24150C] text-[#FAF6F0] shadow-[0_24px_60px_rgba(36,21,12,0.22)]'
                                                : 'border border-[#E4D8C9] bg-[#FAF7F2] text-[#1E120A]'
                                        }`}
                                    >
                                        <div>
                                            <div className="flex items-center justify-between gap-2">
                                                <h3 className="font-display text-[26px] font-semibold">
                                                    {pkg.name}
                                                </h3>
                                                {pkg.badge && (
                                                    <span className="rounded-full bg-[#D7A36B]/20 px-3 py-1 text-[11px] font-bold tracking-wide text-[#E8BC8C]">
                                                        {pkg.badge}
                                                    </span>
                                                )}
                                            </div>
                                            <p
                                                className={`mt-2 text-[13.5px] leading-relaxed ${
                                                    dark ? 'text-[#D6C5B4]' : 'text-[#624E3E]'
                                                }`}
                                            >
                                                {pkg.tagline}
                                            </p>

                                            <div
                                                className={`mt-6 border-y py-6 ${
                                                    dark ? 'border-white/15' : 'border-[#E6DACB]'
                                                }`}
                                            >
                                                <div className="flex items-baseline gap-1">
                                                    <span className="font-display text-[38px] leading-none font-semibold tracking-tight tabular-nums">
                                                        {priceInfo.main}
                                                    </span>
                                                    {priceInfo.unit && (
                                                        <span
                                                            className={`text-[14px] font-medium ${
                                                                dark ? 'text-[#CBB8A6]' : 'text-[#7A6453]'
                                                            }`}
                                                        >
                                                            {priceInfo.unit}
                                                        </span>
                                                    )}
                                                </div>
                                                <p
                                                    className={`mt-2 text-[12.5px] font-medium ${
                                                        dark ? 'text-[#E8BC8C]' : 'text-[#8B5A2B]'
                                                    }`}
                                                >
                                                    {priceInfo.sub}
                                                </p>
                                                <p
                                                    className={`mt-1 text-[12px] font-semibold ${
                                                        dark ? 'text-[#D6C5B4]' : 'text-[#5A4535]'
                                                    }`}
                                                >
                                                    {pkg.users}
                                                </p>
                                            </div>

                                            <ul className="mt-6 space-y-3 text-[13.5px]">
                                                {pkg.features.map((feat) => (
                                                    <li key={feat} className="flex items-start gap-2.5">
                                                        <Check
                                                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                                                                dark ? 'text-[#E8BC8C]' : 'text-[#8B5A2B]'
                                                            }`}
                                                            aria-hidden="true"
                                                        />
                                                        <span className={dark ? 'text-[#F0E6DC]' : 'text-[#423023]'}>
                                                            {feat}
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>

                                        <Link
                                            href={user ? appHref : '/daftar'}
                                            className={`mt-8 flex h-[46px] w-full items-center justify-center rounded-full text-[14px] font-semibold transition ${
                                                dark
                                                    ? 'bg-[#D7A36B] text-[#1E120A] hover:bg-[#E2B481]'
                                                    : 'bg-[#24150C] text-[#FAF6F0] hover:bg-[#3A2416]'
                                            }`}
                                        >
                                            {pkg.cta}
                                        </Link>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Perbandingan Lengkap (Buka-Tutup) */}
                        <div className="mt-10 text-center">
                            <button
                                type="button"
                                onClick={() => setShowComparison((prev) => !prev)}
                                className="inline-flex items-center gap-2 rounded-full border border-[#D7C7B5] bg-[#FAF7F2] px-5 py-2.5 text-[13.5px] font-semibold text-[#3C281B] transition hover:bg-white"
                            >
                                <span>
                                    {showComparison ? 'Tutup Perbandingan Fitur' : 'Lihat Perbandingan Fitur Lengkap'}
                                </span>
                                <ChevronDown
                                    className={`h-4 w-4 transition-transform duration-150 ${
                                        showComparison ? 'rotate-180' : ''
                                    }`}
                                    aria-hidden="true"
                                />
                            </button>
                        </div>

                        {showComparison && (
                            <div
                                role="region"
                                aria-label="Perbandingan lengkap fitur paket KasirKopi"
                                tabIndex={0}
                                className="mt-6 overflow-x-auto rounded-[22px] border border-[#E4D8C9] bg-[#FAF7F2]"
                            >
                                <table className="w-full min-w-[620px] border-collapse text-left text-[13.5px]">
                                    <thead>
                                        <tr className="border-b border-[#E5DACB] text-[12px] font-bold tracking-wider text-[#7A6453] uppercase">
                                            <th className="px-6 py-4">Fitur</th>
                                            <th className="px-4 py-4 text-center">Pemula</th>
                                            <th className="px-4 py-4 text-center text-[#8B5A2B]">Starter</th>
                                            <th className="px-4 py-4 text-center">Bisnis</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#ECE2D6]">
                                        {COMPARISON_ROWS.map((row) => (
                                            <tr key={row.feature}>
                                                <td className="px-6 py-3.5 font-medium text-[#1E120A]">{row.feature}</td>
                                                {['pemula', 'starter', 'bisnis'].map((tier) => (
                                                    <td key={tier} className="px-4 py-3.5 text-center">
                                                        {row[tier] ? (
                                                            <Check
                                                                className="mx-auto h-4 w-4 text-[#15803D]"
                                                                aria-label="Termasuk"
                                                            />
                                                        ) : (
                                                            <span className="text-[12px] text-[#9E8B7B]">Terkunci</span>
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

                {/* TANYA JAWAB EDITORIAL — 2 Kolom Bersih Tanpa Kotak Luar */}
                <section id="faq" className="mx-auto max-w-[1220px] px-5 py-16 sm:px-8 sm:py-24">
                    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                        <div className="lg:col-span-4">
                            <div className="lg:sticky lg:top-24">
                                <span className="text-[11.5px] font-bold tracking-[0.14em] text-[#8B5A2B] uppercase">
                                    Tanya Jawab
                                </span>
                                <h2 className="mt-3 font-display text-[30px] leading-[1.15] font-semibold tracking-[-0.02em] text-[#1E120A] sm:text-[36px]">
                                    Hal yang paling sering ditanyakan pemilik kafe.
                                </h2>
                                <p className="mt-3 text-[14.5px] leading-relaxed text-[#624E3E]">
                                    Masih ragu memulai? Anda bisa langsung mencoba Paket Pemula secara gratis tanpa komitmen apa pun.
                                </p>
                            </div>
                        </div>

                        <div className="divide-y divide-[#E3D8CA] border-y border-[#E3D8CA] lg:col-span-8">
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
                                            <span className="text-[15.5px] font-bold text-[#1E120A] sm:text-[16.5px]">
                                                {item.q}
                                            </span>
                                            <ChevronDown
                                                className={`h-5 w-5 shrink-0 text-[#8B7665] transition-transform duration-150 ${
                                                    isOpen ? 'rotate-180 text-[#8B5A2B]' : ''
                                                }`}
                                                aria-hidden="true"
                                            />
                                        </button>
                                        {isOpen && (
                                            <p className="pb-6 pr-8 text-[14.5px] leading-[1.7] text-[#5B4737]">
                                                {item.a}
                                            </p>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* PENUTUP EDITORIAL */}
                <section className="mx-auto max-w-[1220px] px-5 pb-16 sm:px-8 sm:pb-24">
                    <div className="relative overflow-hidden rounded-[30px] bg-[#24150C] px-7 py-12 text-[#FAF6F0] sm:px-12 sm:py-16 lg:px-16">
                        <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                            <div className="max-w-[600px]">
                                <span className="text-[11.5px] font-bold tracking-[0.14em] text-[#D7A36B] uppercase">
                                    Siap Buka Kasir Hari Ini
                                </span>
                                <h2 className="mt-3 font-display text-[32px] leading-[1.12] font-semibold tracking-[-0.02em] sm:text-[42px]">
                                    Fokus menyeduh kopi terbaik. Biarkan pencatatan tetap{' '}
                                    <span className="italic text-[#E8BC8C]">terkendali</span>.
                                </h2>
                                <p className="mt-3 text-[15px] leading-relaxed text-[#D8C6B4]">
                                    Daftar akun outlet Anda dalam 3 langkah singkat dan mulai pakai Paket Pemula gratis selamanya.
                                </p>
                            </div>

                            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                                <Link
                                    href={user ? appHref : '/daftar'}
                                    className="inline-flex h-[50px] items-center justify-center gap-2 rounded-full bg-[#D7A36B] px-7 text-[14.5px] font-bold text-[#1E120A] transition hover:bg-[#E4B784]"
                                >
                                    <span>{user ? 'Buka Aplikasi' : 'Daftar Outlet Gratis'}</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                                {!user && (
                                    <Link
                                        href="/masuk"
                                        className="inline-flex h-[50px] items-center justify-center rounded-full border border-white/25 px-7 text-[14.5px] font-semibold text-white transition hover:bg-white/10"
                                    >
                                        Masuk
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            {/* Footer Ringkas & Bersih */}
            <footer className="border-t border-[#E5DACB] bg-[#F8F4EE] py-10">
                <div className="mx-auto flex max-w-[1220px] flex-col justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8">
                    <div>
                        <BrandLogo size={23} textClassName="text-[16.5px]" />
                        <p className="mt-2 max-w-[360px] text-[13px] text-[#7A6453]">
                            Aplikasi kasir kafe untuk kedai kopi Indonesia — cepat di meja bar, tenang di laporan harian.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-6 text-[13px] font-medium text-[#5A4535]">
                        <a href="#filosofi" className="hover:text-[#1E120A]">
                            Kenapa KasirKopi
                        </a>
                        <a href="#pengalaman" className="hover:text-[#1E120A]">
                            Alur Kasir
                        </a>
                        <a href="#paket" className="hover:text-[#1E120A]">
                            Harga Paket
                        </a>
                        <Link href="/masuk" className="hover:text-[#1E120A]">
                            Masuk
                        </Link>
                        <Link href="/daftar" className="font-semibold text-[#7A4B22] hover:underline">
                            Mulai Gratis
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
