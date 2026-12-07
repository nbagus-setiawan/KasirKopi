import { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BarChart3,
    Check,
    ChevronDown,
    Coffee,
    CreditCard,
    Layers,
    Menu as MenuIcon,
    Minus,
    MonitorSmartphone,
    Plus,
    Printer,
    QrCode,
    ReceiptText,
    ShieldCheck,
    Smartphone,
    Store,
    Users,
    Wallet,
    X,
    Zap,
} from 'lucide-react';
import BrandLogo from '../Components/BrandLogo';
import { formatRupiah } from '../utils/format';

const DEMO_MENUS = [
    { id: 'aren', name: 'Es Kopi Susu Gula Aren', category: 'Kopi Susu', price: 18000 },
    { id: 'americano', name: 'Americano Dingin', category: 'Kopi Hitam', price: 15000 },
    { id: 'matcha', name: 'Matcha Latte', category: 'Non-Kopi', price: 22000 },
    { id: 'croissant', name: 'Croissant Butter', category: 'Roti & Kudapan', price: 20000 },
];

const CORE_FEATURES = [
    {
        icon: Zap,
        title: 'Kasir Instan di Bawah 30 Detik',
        description:
            'Pilih menu per kategori, atur jumlah, tandai Dine In atau Take Away, dan tambahkan catatan per gelas tanpa jeda tunggu.',
    },
    {
        icon: QrCode,
        title: 'Tunai, QRIS Statis, & Transfer',
        description:
            'Kembalian tunai terhitung otomatis. QRIS statis dan daftar rekening bank atau e-wallet langsung milik kedai Anda sendiri.',
    },
    {
        icon: Printer,
        title: 'Struk Thermal 58 mm & WhatsApp',
        description:
            'Tampilkan struk langsung setelah transaksi tersimpan, cetak ke printer thermal 58 mm, atau bagikan ke WhatsApp pelanggan.',
    },
    {
        icon: Layers,
        title: 'Menu, Kategori, & Stok Opsional',
        description:
            'Ubah harga dan status aktif menu kapan saja tanpa mengubah riwayat lama. Aktifkan pantauan stok hanya pada produk yang Anda mau.',
    },
    {
        icon: BarChart3,
        title: 'Laporan Harian & Kontrol Pemilik',
        description:
            'Pantau omzet bersih, komposisi pembayaran, dan 5 menu terlaris. Pembatalan transaksi (void) hanya bisa dilakukan pemilik.',
    },
    {
        icon: Store,
        title: 'Siap Tumbuh Bersama Kafe Anda',
        description:
            'Saat bisnis berkembang, buka shift kasir, link toko online pesan antar, member & poin pelanggan, hingga Kitchen Display (KDS).',
    },
];

const HOW_IT_WORKS = [
    {
        step: '01',
        title: 'Daftar Akun dalam 3 Langkah',
        description:
            'Isi data pemilik dan nama kedai, buat password aman, lalu siapkan PIN 6 digit untuk aplikasi kasir Android.',
    },
    {
        step: '02',
        title: 'Atur Menu, QRIS, & Rekening',
        description:
            'Masukkan daftar minuman dan makanan dengan harga Rupiah bulat, unggah QRIS statis outlet, serta rekening tujuan transfer.',
    },
    {
        step: '03',
        title: 'Layani Pelanggan & Pantau Omzet',
        description:
            'Buka Layar Kasir di tablet, HP, atau komputer. Setiap transaksi langsung tercatat rapi dan bisa dipantau dari dashboard pemilik.',
    },
];

const PACKAGES = [
    {
        key: 'pemula',
        name: 'Pemula',
        tagline: 'Cocok untuk kedai baru yang ingin langsung rapi mencatat penjualan.',
        highlight: false,
        users: '1 Pemilik Outlet',
        prices: {
            monthly: { main: 'Rp0', sub: 'Gratis selamanya, tanpa masa percobaan' },
            semiannual: { main: 'Rp0', sub: 'Gratis selamanya, tanpa biaya tersembunyi' },
            annual: { main: 'Rp0', sub: 'Gratis selamanya, tanpa kartu kredit' },
        },
        cta: 'Mulai Gratis',
        features: [
            'Layar kasir lengkap (Dine In & Take Away)',
            'Pembayaran Tunai, QRIS statis, & Transfer',
            'Cetak struk 58 mm & bagikan lewat WhatsApp',
            'Riwayat transaksi penuh & void khusus pemilik',
            'Kelola menu & kategori tanpa batas',
            'Pusat Bantuan (FAQ & kirim masukan)',
        ],
    },
    {
        key: 'starter',
        name: 'Starter',
        tagline: 'Untuk kedai aktif dengan karyawan kasir, diskon, dan laporan harian.',
        highlight: true,
        badge: 'Paling Populer',
        users: '1 Pemilik + Akun Kasir',
        prices: {
            monthly: { main: 'Rp150.000', unit: '/bulan', sub: 'Bulan pertama Rp135.000 (hemat 10%)' },
            semiannual: { main: 'Rp810.000', unit: '/6 bulan', sub: 'Setara Rp135.000/bulan (hemat 10%)' },
            annual: { main: 'Rp1.440.000', unit: '/tahun', sub: 'Setara Rp120.000/bulan (hemat 20%)' },
        },
        cta: 'Pilih Paket Starter',
        features: [
            'Semua fitur di Paket Pemula',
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
        tagline: 'Untuk kafe ramai dengan tim lebih besar, analisa profit, dan member.',
        highlight: false,
        users: '1 Pemilik + hingga 10 Kasir',
        prices: {
            monthly: { main: 'Rp250.000', unit: '/bulan', sub: 'Bulan pertama Rp212.500 (hemat 15%)' },
            semiannual: { main: 'Rp1.350.000', unit: '/6 bulan', sub: 'Setara Rp225.000/bulan (hemat 10%)' },
            annual: { main: 'Rp2.400.000', unit: '/tahun', sub: 'Setara Rp200.000/bulan (hemat 20%)' },
        },
        cta: 'Pilih Paket Bisnis',
        features: [
            'Semua fitur di Paket Starter',
            'Laporan lengkap (mingguan, bulanan, per kasir)',
            'Harga modal produk (HPP) & laporan profit',
            'Member pelanggan, poin belanja, & voucher promo',
            'Kitchen Display System (KDS) untuk dapur/bar',
            'Dukungan chat prioritas dengan tim admin',
        ],
    },
];

const COMPARISON_ROWS = [
    { feature: 'Layar kasir, catatan item, Dine In / Take Away', pemula: 'Ya', starter: 'Ya', bisnis: 'Ya' },
    { feature: 'Pembayaran Tunai, QRIS statis, & Transfer', pemula: 'Ya', starter: 'Ya', bisnis: 'Ya' },
    { feature: 'Cetak struk 58 mm & bagikan lewat WhatsApp', pemula: 'Ya', starter: 'Ya', bisnis: 'Ya' },
    { feature: 'Riwayat transaksi & pembatalan (void) oleh pemilik', pemula: 'Ya', starter: 'Ya', bisnis: 'Ya' },
    { feature: 'Diskon transaksi & logo di kepala struk', pemula: 'Terkunci', starter: 'Ya', bisnis: 'Ya' },
    { feature: 'Stok produk opsional & pengingat stok menipis', pemula: 'Terkunci', starter: 'Ya', bisnis: 'Ya' },
    { feature: 'Laporan harian, shift kasir, & impor/ekspor data', pemula: 'Terkunci', starter: 'Ya', bisnis: 'Ya' },
    { feature: 'Link toko online & pesanan antar', pemula: 'Terkunci', starter: 'Ya', bisnis: 'Ya' },
    { feature: 'Laporan lengkap, harga modal (HPP), & profit', pemula: 'Terkunci', starter: 'Terkunci', bisnis: 'Ya' },
    { feature: 'Member & poin, voucher promo, & KDS', pemula: 'Terkunci', starter: 'Terkunci', bisnis: 'Ya' },
];

const FAQS = [
    {
        q: 'Apakah Paket Pemula benar-benar gratis selamanya?',
        a: 'Ya. Paket Pemula gratis selamanya tanpa batas masa percobaan dan tanpa kewajiban mendaftarkan kartu pembayaran. Anda bisa langsung memakai layar kasir, mencatat pembayaran tunai, QRIS statis, transfer, serta mencetak struk 58 mm.',
    },
    {
        q: 'Apakah dana QRIS dan transfer pelanggan masuk ke KasirKopi dulu?',
        a: 'Tidak. Anda mengunggah gambar QRIS statis milik kafe Anda sendiri dan mengisi rekening bank atau e-wallet milik kafe. Dana pelanggan langsung masuk ke rekening Anda tanpa potongan biaya transaksi dari KasirKopi.',
    },
    {
        q: 'Perangkat apa saja yang bisa digunakan untuk menjalankan KasirKopi?',
        a: 'Saat ini KasirKopi dapat langsung dibuka lewat browser di tablet, HP, maupun komputer/laptop. Pada fase berikutnya, tersedia pula aplikasi Android yang mendukung kunci harian PIN 6 digit, cetak printer Bluetooth, dan pencatatan tetap jalan saat sinyal terganggu.',
    },
    {
        q: 'Apakah fitur stok wajib diisi jika kedai saya tidak menghitung stok?',
        a: 'Tidak wajib. Fitur stok bersifat opsional — Anda bisa membiarkannya nonaktif atau mengaktifkannya hanya untuk produk tertentu seperti roti atau minuman botolan. Penjualan tetap berjalan normal tanpa peringatan yang mengganggu.',
    },
    {
        q: 'Bagaimana keamanan akun jika dipakai oleh karyawan kasir?',
        a: 'Pemilik dan kasir memakai akun email dan password terpisah. Kasir hanya dapat mengakses layar kasir dan riwayat transaksinya sendiri — tidak bisa mengubah harga menu, melihat laporan omzet penuh, ataupun membatalkan transaksi. Salah password 5 kali akan mengunci akun sementara selama 5 menit demi keamanan.',
    },
];

export default function Landing() {
    const { auth } = usePage().props;
    const user = auth?.user;
    const dashboardHref = user?.role === 'owner' ? '/dashboard' : '/kasir';

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [billingCycle, setBillingCycle] = useState('monthly');
    const [showComparison, setShowComparison] = useState(false);
    const [openFaqIndex, setOpenFaqIndex] = useState(0);

    // State pratinjau kasir interaktif di Hero agar pengunjung bisa langsung merasakan kecepatan KasirKopi
    const [demoOrderType, setDemoOrderType] = useState('dine_in');
    const [demoPayment, setDemoPayment] = useState('qris');
    const [demoCart, setDemoCart] = useState({ aren: 2, croissant: 1 });

    const adjustDemoQty = (id, delta) => {
        setDemoCart((prev) => {
            const nextQty = (prev[id] || 0) + delta;
            if (nextQty <= 0) {
                const updated = { ...prev };
                delete updated[id];
                return updated;
            }
            return { ...prev, [id]: Math.min(20, nextQty) };
        });
    };

    const demoItems = DEMO_MENUS.filter((m) => (demoCart[m.id] || 0) > 0).map((m) => ({
        ...m,
        qty: demoCart[m.id],
        subtotal: m.price * demoCart[m.id],
    }));
    const demoTotalItems = demoItems.reduce((sum, item) => sum + item.qty, 0);
    const demoTotalAmount = demoItems.reduce((sum, item) => sum + item.subtotal, 0);

    return (
        <div className="min-h-dvh bg-[#FAF7F2] text-[#23140C]">
            <Head title="Aplikasi Kasir (POS) Khusus Kafe & Kedai Kopi" />

            {/* Navigasi Atas */}
            <header className="sticky top-0 z-40 border-b border-[#EAE0D5]/90 bg-[#FAF7F2]/90 backdrop-blur-md">
                <div className="mx-auto flex h-[68px] max-w-[1180px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                    <Link href="/" className="inline-flex items-center focus:outline-none">
                        <BrandLogo size={28} textClassName="text-[19px]" />
                    </Link>

                    <nav className="hidden items-center gap-7 text-[14px] font-medium text-[#5A4535] md:flex" aria-label="Navigasi Halaman Depan">
                        <a href="#keunggulan" className="transition hover:text-[#23140C]">
                            Keunggulan
                        </a>
                        <a href="#fitur" className="transition hover:text-[#23140C]">
                            Fitur
                        </a>
                        <a href="#cara-kerja" className="transition hover:text-[#23140C]">
                            Cara Kerja
                        </a>
                        <a href="#paket" className="transition hover:text-[#23140C]">
                            Harga Paket
                        </a>
                        <a href="#faq" className="transition hover:text-[#23140C]">
                            Tanya Jawab
                        </a>
                    </nav>

                    <div className="hidden items-center gap-2.5 md:flex">
                        {user ? (
                            <Link
                                href={dashboardHref}
                                className="inline-flex h-[40px] items-center gap-2 rounded-lg bg-[#7A4B22] px-4 text-[13.5px] font-semibold text-white transition hover:bg-[#653D1B]"
                            >
                                <span>{user.role === 'owner' ? 'Buka Dashboard' : 'Buka Layar Kasir'}</span>
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/masuk"
                                    className="inline-flex h-[40px] items-center rounded-lg px-4 text-[13.5px] font-semibold text-[#4A3425] transition hover:bg-[#EFE7DD] hover:text-[#23140C]"
                                >
                                    Masuk
                                </Link>
                                <Link
                                    href="/daftar"
                                    className="inline-flex h-[40px] items-center gap-1.5 rounded-lg bg-[#7A4B22] px-4 text-[13.5px] font-semibold text-white transition hover:bg-[#653D1B]"
                                >
                                    <span>Daftar Gratis</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen((prev) => !prev)}
                        aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
                        className="compact-control flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5D7C7] bg-white text-[#4A3425] md:hidden"
                    >
                        {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <MenuIcon className="h-5 w-5" aria-hidden="true" />}
                    </button>
                </div>

                {/* Menu Mobile */}
                {mobileMenuOpen && (
                    <div className="border-t border-[#EAE0D5] bg-white px-4 py-4 md:hidden">
                        <div className="flex flex-col space-y-1 text-[14px] font-medium text-[#4A3425]">
                            <a href="#keunggulan" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-[#FAF6F1]">
                                Keunggulan
                            </a>
                            <a href="#fitur" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-[#FAF6F1]">
                                Fitur
                            </a>
                            <a href="#cara-kerja" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-[#FAF6F1]">
                                Cara Kerja
                            </a>
                            <a href="#paket" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-[#FAF6F1]">
                                Harga Paket
                            </a>
                            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-[#FAF6F1]">
                                Tanya Jawab
                            </a>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#EFE7DD] pt-4">
                            {user ? (
                                <Link
                                    href={dashboardHref}
                                    className="col-span-2 flex h-[44px] items-center justify-center gap-2 rounded-lg bg-[#7A4B22] text-[14px] font-semibold text-white"
                                >
                                    <span>{user.role === 'owner' ? 'Buka Dashboard' : 'Buka Layar Kasir'}</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href="/masuk"
                                        className="flex h-[44px] items-center justify-center rounded-lg border border-[#DECBB6] bg-[#FAF6F1] text-[14px] font-semibold text-[#3D271A]"
                                    >
                                        Masuk
                                    </Link>
                                    <Link
                                        href="/daftar"
                                        className="flex h-[44px] items-center justify-center rounded-lg bg-[#7A4B22] text-[14px] font-semibold text-white"
                                    >
                                        Daftar Gratis
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </header>

            <main>
                {/* Hero Section */}
                <section className="relative overflow-hidden border-b border-[#EAE0D5] bg-[#FAF7F2]">
                    <div className="mx-auto grid max-w-[1180px] grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
                        {/* Kolom Teks Utama */}
                        <div className="lg:col-span-6">
                            <div className="inline-flex items-center gap-2 rounded-full border border-[#E5D6C4] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#7A4B22]">
                                <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Dirancang khusus untuk kafe &amp; kedai kopi Indonesia</span>
                            </div>

                            <h1 className="mt-5 text-[34px] font-extrabold leading-[1.15] tracking-[-0.025em] text-[#1F130B] sm:text-[44px] lg:text-[48px]">
                                Kasir kafe cepat, rapi, dan tanpa potongan transaksi.
                            </h1>

                            <p className="mt-4 max-w-[540px] text-[15.5px] leading-[1.68] text-[#5E4A3A] sm:text-[16.5px]">
                                Terima pesanan pelanggan, catat pembayaran <strong>Tunai, QRIS statis, dan Transfer</strong> langsung ke rekening kafe Anda, cetak struk thermal 58 mm, serta pantau omzet harian dari satu tempat.
                            </p>

                            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                                <Link
                                    href={user ? dashboardHref : '/daftar'}
                                    className="inline-flex h-[48px] items-center justify-center gap-2 rounded-xl bg-[#7A4B22] px-6 text-[14.5px] font-semibold text-white shadow-[0_6px_20px_rgba(122,75,34,0.22)] transition hover:bg-[#653D1B]"
                                >
                                    <span>{user ? 'Lanjut ke Aplikasi' : 'Mulai Gratis — Paket Pemula'}</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                                <a
                                    href="#paket"
                                    className="inline-flex h-[48px] items-center justify-center rounded-xl border border-[#DFCEBC] bg-white px-6 text-[14.5px] font-semibold text-[#3A2518] transition hover:bg-[#F4ECE3]"
                                >
                                    Lihat Harga Paket
                                </a>
                            </div>

                            <div className="mt-8 grid grid-cols-1 gap-3 border-t border-[#E8DED2] pt-6 text-[13px] font-medium text-[#5A4535] sm:grid-cols-3">
                                <div className="flex items-center gap-2">
                                    <Check className="h-4 w-4 shrink-0 text-[#7A4B22]" aria-hidden="true" />
                                    <span>Transaksi &lt; 30 detik</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Check className="h-4 w-4 shrink-0 text-[#7A4B22]" aria-hidden="true" />
                                    <span>0% potongan QRIS/Transfer</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Check className="h-4 w-4 shrink-0 text-[#7A4B22]" aria-hidden="true" />
                                    <span>Struk 58 mm &amp; WhatsApp</span>
                                </div>
                            </div>
                        </div>

                        {/* Kolom Kanan: Pratinjau Interaktif Layar Kasir */}
                        <div className="lg:col-span-6">
                            <div className="overflow-hidden rounded-2xl border border-[#E4D6C6] bg-white shadow-[0_24px_60px_rgba(45,27,14,0.10)]">
                                {/* Bilah Atas Pratinjau */}
                                <div className="flex items-center justify-between border-b border-[#EFE7DD] bg-[#FAF6F1] px-4 py-3">
                                    <div className="flex items-center gap-2">
                                        <span className="h-2.5 w-2.5 rounded-full bg-[#D9B99B]" />
                                        <span className="text-[12.5px] font-bold text-[#23140C]">Coba Simulasi Layar Kasir</span>
                                    </div>
                                    <span className="rounded-md bg-[#F2E6D8] px-2 py-0.5 text-[11px] font-semibold text-[#7A4B22]">
                                        Interaktif
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 divide-y divide-[#EFE7DD] sm:grid-cols-12 sm:divide-x sm:divide-y-0">
                                    {/* Sisi Kiri: Daftar Menu Contoh */}
                                    <div className="p-4 sm:col-span-7">
                                        <div className="mb-3 flex items-center justify-between">
                                            <span className="text-[12px] font-semibold text-[#7A6453]">Ketuk menu untuk menambah</span>
                                            <div className="inline-flex rounded-lg bg-[#F5EFE8] p-0.5 text-[11px] font-semibold">
                                                <button
                                                    type="button"
                                                    onClick={() => setDemoOrderType('dine_in')}
                                                    className={`compact-control rounded-md px-2 py-1 transition ${
                                                        demoOrderType === 'dine_in'
                                                            ? 'bg-white text-[#23140C] shadow-xs'
                                                            : 'text-[#7A6453]'
                                                    }`}
                                                >
                                                    Dine In
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDemoOrderType('take_away')}
                                                    className={`compact-control rounded-md px-2 py-1 transition ${
                                                        demoOrderType === 'take_away'
                                                            ? 'bg-white text-[#23140C] shadow-xs'
                                                            : 'text-[#7A6453]'
                                                    }`}
                                                >
                                                    Take Away
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2.5">
                                            {DEMO_MENUS.map((menu) => {
                                                const qty = demoCart[menu.id] || 0;
                                                return (
                                                    <button
                                                        key={menu.id}
                                                        type="button"
                                                        onClick={() => adjustDemoQty(menu.id, 1)}
                                                        className={`flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                                                            qty > 0
                                                                ? 'border-[#8B5A2B] bg-[#FCF8F3]'
                                                                : 'border-[#ECE3D8] bg-white hover:border-[#D4BFA8]'
                                                        }`}
                                                    >
                                                        <div>
                                                            <div className="flex items-start justify-between gap-1.5">
                                                                <span className="text-[11px] font-medium text-[#8B7665]">
                                                                    {menu.category}
                                                                </span>
                                                                {qty > 0 && (
                                                                    <span className="rounded-full bg-[#7A4B22] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
                                                                        {qty}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="mt-1 text-[13px] font-bold leading-snug text-[#23140C]">
                                                                {menu.name}
                                                            </div>
                                                        </div>
                                                        <div className="mt-2.5 text-[13px] font-bold tabular-nums text-[#7A4B22]">
                                                            {formatRupiah(menu.price)}
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Sisi Kanan: Ringkasan Keranjang Contoh */}
                                    <div className="flex flex-col justify-between bg-[#FDFBF8] p-4 sm:col-span-5">
                                        <div>
                                            <div className="flex items-center justify-between border-b border-[#EFE7DD] pb-2.5">
                                                <span className="text-[12.5px] font-bold text-[#23140C]">
                                                    Pesanan ({demoTotalItems})
                                                </span>
                                                <span className="text-[11px] font-semibold text-[#8B7665]">
                                                    {demoOrderType === 'dine_in' ? 'Dine In' : 'Take Away'}
                                                </span>
                                            </div>

                                            {demoItems.length === 0 ? (
                                                <p className="py-6 text-center text-[12px] text-[#8B7665]">
                                                    Ketuk menu di sebelah kiri untuk mencoba keranjang.
                                                </p>
                                            ) : (
                                                <div className="mt-2.5 space-y-2">
                                                    {demoItems.map((item) => (
                                                        <div key={item.id} className="flex items-center justify-between gap-2 text-[12px]">
                                                            <div className="min-w-0 flex-1">
                                                                <div className="truncate font-semibold text-[#23140C]">{item.name}</div>
                                                                <div className="tabular-nums text-[#8B7665]">{formatRupiah(item.subtotal)}</div>
                                                            </div>
                                                            <div className="flex shrink-0 items-center gap-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => adjustDemoQty(item.id, -1)}
                                                                    aria-label={`Kurangi ${item.name}`}
                                                                    className="compact-control flex h-6 w-6 items-center justify-center rounded-md border border-[#E5D7C7] bg-white text-[#5A4535] hover:bg-[#F5EFE8]"
                                                                >
                                                                    <Minus className="h-3 w-3" aria-hidden="true" />
                                                                </button>
                                                                <span className="w-5 text-center font-bold tabular-nums text-[#23140C]">
                                                                    {item.qty}
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => adjustDemoQty(item.id, 1)}
                                                                    aria-label={`Tambah ${item.name}`}
                                                                    className="compact-control flex h-6 w-6 items-center justify-center rounded-md border border-[#E5D7C7] bg-white text-[#5A4535] hover:bg-[#F5EFE8]"
                                                                >
                                                                    <Plus className="h-3 w-3" aria-hidden="true" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        <div className="mt-4 border-t border-[#EFE7DD] pt-3">
                                            <div className="mb-2.5 grid grid-cols-3 gap-1">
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
                                                            className={`compact-control flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-semibold transition ${
                                                                demoPayment === m.key
                                                                    ? 'border-[#7A4B22] bg-[#F5ECE2] text-[#653D1B]'
                                                                    : 'border-[#EAE0D5] bg-white text-[#6E5949]'
                                                            }`}
                                                        >
                                                            <Icon className="h-3 w-3" aria-hidden="true" />
                                                            <span>{m.label}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            <div className="flex items-center justify-between text-[13px]">
                                                <span className="font-medium text-[#6E5949]">Total</span>
                                                <span className="text-[16px] font-extrabold tabular-nums text-[#23140C]">
                                                    {formatRupiah(demoTotalAmount)}
                                                </span>
                                            </div>

                                            <Link
                                                href={user ? dashboardHref : '/daftar'}
                                                className="mt-2.5 flex h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#2C1A10] text-[12.5px] font-semibold text-white transition hover:bg-[#1F120A]"
                                            >
                                                <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                                                <span>Coba di Kafe Anda</span>
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Logika Bisnis & Keunggulan Nyata */}
                <section id="keunggulan" className="border-b border-[#EAE0D5] bg-white py-16 sm:py-20">
                    <div className="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
                        <div className="max-w-[660px]">
                            <p className="text-[12.5px] font-bold tracking-[0.04em] text-[#8B5A2B] uppercase">
                                Kenapa KasirKopi
                            </p>
                            <h2 className="mt-2 text-[26px] font-extrabold tracking-[-0.02em] text-[#1F130B] sm:text-[32px]">
                                Dibangun mengikuti alur kerja nyata di meja kasir kedai kopi.
                            </h2>
                            <p className="mt-3 text-[15px] leading-relaxed text-[#614D3D]">
                                Tidak ada menu membingungkan atau biaya potongan yang menggerus margin kopi Anda. Semua fokus pada kecepatan layanan dan kejelasan pencatatan uang masuk.
                            </p>
                        </div>

                        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
                            <div className="rounded-2xl border border-[#ECE3D8] bg-[#FAF7F2] p-6">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#7A4B22] ring-1 ring-[#EAE0D5]">
                                    <Wallet className="h-5 w-5" aria-hidden="true" />
                                </div>
                                <h3 className="mt-4 text-[17px] font-bold text-[#1F130B]">
                                    Uang langsung masuk ke rekening Anda
                                </h3>
                                <p className="mt-2 text-[14px] leading-relaxed text-[#5E4A3A]">
                                    Unggah QRIS statis outlet dan daftarkan rekening bank atau e-wallet pilihan Anda sendiri. Kasir tinggal konfirmasi manual setelah notifikasi dana masuk — tanpa potongan per transaksi.
                                </p>
                            </div>

                            <div className="rounded-2xl border border-[#ECE3D8] bg-[#FAF7F2] p-6">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#7A4B22] ring-1 ring-[#EAE0D5]">
                                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                                </div>
                                <h3 className="mt-4 text-[17px] font-bold text-[#1F130B]">
                                    Hak akses Pemilik &amp; Kasir terpisah jelas
                                </h3>
                                <p className="mt-2 text-[14px] leading-relaxed text-[#5E4A3A]">
                                    Karyawan kasir punya akun sendiri untuk melayani pesanan tanpa bisa mengubah harga menu, mengutak-atik pengaturan, atau membatalkan transaksi secara diam-diam.
                                </p>
                            </div>

                            <div className="rounded-2xl border border-[#ECE3D8] bg-[#FAF7F2] p-6">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#7A4B22] ring-1 ring-[#EAE0D5]">
                                    <Smartphone className="h-5 w-5" aria-hidden="true" />
                                </div>
                                <h3 className="mt-4 text-[17px] font-bold text-[#1F130B]">
                                    Mulai lewat web, siap ke Android
                                </h3>
                                <p className="mt-2 text-[14px] leading-relaxed text-[#5E4A3A]">
                                    Langsung dipakai lewat browser di tablet, HP, atau laptop hari ini. Terhubung dengan pengembangan aplikasi Android KasirKopi yang tetap bisa mencatat saat sinyal terganggu.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Fitur Lengkap */}
                <section id="fitur" className="border-b border-[#EAE0D5] bg-[#FAF7F2] py-16 sm:py-20">
                    <div className="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
                        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                            <div className="max-w-[600px]">
                                <p className="text-[12.5px] font-bold tracking-[0.04em] text-[#8B5A2B] uppercase">
                                    Fitur Lengkap
                                </p>
                                <h2 className="mt-2 text-[26px] font-extrabold tracking-[-0.02em] text-[#1F130B] sm:text-[32px]">
                                    Dari transaksi pertama sampai kedai semakin ramai.
                                </h2>
                            </div>
                            <p className="max-w-[380px] text-[14px] text-[#614D3D]">
                                Setiap modul dirancang agar kasir baru bisa langsung paham dalam hitungan menit tanpa pelatihan panjang.
                            </p>
                        </div>

                        <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                            {CORE_FEATURES.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <div key={item.title} className="flex items-start gap-4">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5D7C7] bg-white text-[#7A4B22]">
                                            <Icon className="h-5 w-5" aria-hidden="true" />
                                        </div>
                                        <div>
                                            <h3 className="text-[15.5px] font-bold text-[#1F130B]">{item.title}</h3>
                                            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#614D3D]">
                                                {item.description}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Cara Kerja 3 Langkah */}
                <section id="cara-kerja" className="border-b border-[#EAE0D5] bg-white py-16 sm:py-20">
                    <div className="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
                        <div className="max-w-[600px]">
                            <p className="text-[12.5px] font-bold tracking-[0.04em] text-[#8B5A2B] uppercase">
                                Mulai Cepat
                            </p>
                            <h2 className="mt-2 text-[26px] font-extrabold tracking-[-0.02em] text-[#1F130B] sm:text-[32px]">
                                Siap melayani transaksi pertama dalam hitungan menit.
                            </h2>
                        </div>

                        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
                            {HOW_IT_WORKS.map((item) => (
                                <div key={item.step} className="relative rounded-2xl border border-[#ECE3D8] bg-[#FCF9F5] p-6">
                                    <span className="text-[12px] font-extrabold tracking-[0.08em] tabular-nums text-[#8B5A2B]">
                                        LANGKAH {item.step}
                                    </span>
                                    <h3 className="mt-2 text-[17px] font-bold text-[#1F130B]">{item.title}</h3>
                                    <p className="mt-2 text-[14px] leading-relaxed text-[#5E4A3A]">{item.description}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Harga Paket (Bagian 8 PRD) */}
                <section id="paket" className="border-b border-[#EAE0D5] bg-[#FAF7F2] py-16 sm:py-20">
                    <div className="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
                        <div className="flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-end">
                            <div className="max-w-[600px]">
                                <p className="text-[12.5px] font-bold tracking-[0.04em] text-[#8B5A2B] uppercase">
                                    Harga Transparan
                                </p>
                                <h2 className="mt-2 text-[26px] font-extrabold tracking-[-0.02em] text-[#1F130B] sm:text-[32px]">
                                    Mulai gratis selamanya, upgrade hanya saat dibutuhkan.
                                </h2>
                                <p className="mt-2 text-[14.5px] text-[#614D3D]">
                                    Semua paket dapat digunakan lewat web maupun aplikasi Android tanpa batasan jumlah transaksi.
                                </p>
                            </div>

                            {/* Pemilih Periode Bayar */}
                            <div className="inline-flex rounded-xl border border-[#E4D6C6] bg-white p-1 text-[13px] font-semibold">
                                {[
                                    { key: 'monthly', label: 'Bulanan' },
                                    { key: 'semiannual', label: '6 Bulan (-10%)' },
                                    { key: 'annual', label: '12 Bulan (-20%)' },
                                ].map((option) => (
                                    <button
                                        key={option.key}
                                        type="button"
                                        onClick={() => setBillingCycle(option.key)}
                                        className={`compact-control rounded-lg px-3.5 py-2 transition ${
                                            billingCycle === option.key
                                                ? 'bg-[#7A4B22] text-white'
                                                : 'text-[#5A4535] hover:text-[#1F130B]'
                                        }`}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* 3 Kartu Paket */}
                        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
                            {PACKAGES.map((pkg) => {
                                const priceInfo = pkg.prices[billingCycle];
                                return (
                                    <div
                                        key={pkg.key}
                                        className={`flex flex-col justify-between rounded-2xl p-6 sm:p-7 ${
                                            pkg.highlight
                                                ? 'border-2 border-[#7A4B22] bg-white shadow-[0_18px_45px_rgba(122,75,34,0.12)]'
                                                : 'border border-[#E5D9CA] bg-white'
                                        }`}
                                    >
                                        <div>
                                            <div className="flex items-center justify-between gap-2">
                                                <h3 className="text-[20px] font-extrabold text-[#1F130B]">{pkg.name}</h3>
                                                {pkg.badge && (
                                                    <span className="rounded-full bg-[#F5ECE2] px-3 py-1 text-[11.5px] font-bold text-[#7A4B22]">
                                                        {pkg.badge}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-2 text-[13.5px] leading-relaxed text-[#614D3D]">{pkg.tagline}</p>

                                            <div className="mt-5 border-y border-[#F0E7DD] py-5">
                                                <div className="flex items-baseline gap-1">
                                                    <span className="text-[32px] font-extrabold tracking-tight tabular-nums text-[#1F130B]">
                                                        {priceInfo.main}
                                                    </span>
                                                    {priceInfo.unit && (
                                                        <span className="text-[13.5px] font-medium text-[#7A6453]">
                                                            {priceInfo.unit}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="mt-1 text-[12.5px] font-medium text-[#8B5A2B]">{priceInfo.sub}</p>
                                                <div className="mt-2.5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#5A4535]">
                                                    <Users className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                                    <span>{pkg.users}</span>
                                                </div>
                                            </div>

                                            <ul className="mt-5 space-y-2.5 text-[13.5px] text-[#4A372A]">
                                                {pkg.features.map((feat) => (
                                                    <li key={feat} className="flex items-start gap-2.5">
                                                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7A4B22]" aria-hidden="true" />
                                                        <span>{feat}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>

                                        <Link
                                            href={user ? dashboardHref : '/daftar'}
                                            className={`mt-7 flex h-[44px] w-full items-center justify-center rounded-xl text-[14px] font-semibold transition ${
                                                pkg.highlight
                                                    ? 'bg-[#7A4B22] text-white hover:bg-[#653D1B]'
                                                    : 'border border-[#DECBB6] bg-[#FAF6F1] text-[#2C1A10] hover:bg-[#F1E7DB]'
                                            }`}
                                        >
                                            {pkg.cta}
                                        </Link>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Toggle Tabel Perbandingan Lengkap */}
                        <div className="mt-8 text-center">
                            <button
                                type="button"
                                onClick={() => setShowComparison((prev) => !prev)}
                                className="inline-flex items-center gap-2 rounded-lg border border-[#E2D4C3] bg-white px-4 py-2.5 text-[13.5px] font-semibold text-[#4A3425] transition hover:bg-[#F5EFE8]"
                            >
                                <span>{showComparison ? 'Sembunyikan Perbandingan Fitur' : 'Lihat Perbandingan Fitur Lengkap'}</span>
                                <ChevronDown
                                    className={`h-4 w-4 transition-transform duration-150 ${showComparison ? 'rotate-180' : ''}`}
                                    aria-hidden="true"
                                />
                            </button>
                        </div>

                        {showComparison && (
                            <div
                                role="region"
                                aria-label="Tabel perbandingan fitur per paket"
                                tabIndex={0}
                                className="mt-6 overflow-x-auto rounded-2xl border border-[#E5D9CA] bg-white"
                            >
                                <table className="w-full min-w-[620px] border-collapse text-left text-[13.5px]">
                                    <thead>
                                        <tr className="border-b border-[#EAE0D5] bg-[#FAF6F1] text-[12px] font-bold text-[#6E5746] uppercase">
                                            <th className="px-5 py-3.5">Fitur KasirKopi</th>
                                            <th className="px-4 py-3.5 text-center">Pemula</th>
                                            <th className="px-4 py-3.5 text-center text-[#7A4B22]">Starter</th>
                                            <th className="px-4 py-3.5 text-center">Bisnis</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#F2E9DF]">
                                        {COMPARISON_ROWS.map((row) => (
                                            <tr key={row.feature} className="hover:bg-[#FCF9F5]">
                                                <td className="px-5 py-3 font-medium text-[#23140C]">{row.feature}</td>
                                                {['pemula', 'starter', 'bisnis'].map((tier) => (
                                                    <td key={tier} className="px-4 py-3 text-center">
                                                        {row[tier] === 'Ya' ? (
                                                            <span className="inline-flex items-center gap-1 font-semibold text-[#15803D]">
                                                                <Check className="h-4 w-4" aria-hidden="true" />
                                                                <span>Termasuk</span>
                                                            </span>
                                                        ) : (
                                                            <span className="text-[12.5px] text-[#9A8574]">Terkunci</span>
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

                {/* Tanya Jawab (FAQ) */}
                <section id="faq" className="border-b border-[#EAE0D5] bg-white py-16 sm:py-20">
                    <div className="mx-auto max-w-[820px] px-4 sm:px-6 lg:px-8">
                        <div className="text-center">
                            <p className="text-[12.5px] font-bold tracking-[0.04em] text-[#8B5A2B] uppercase">
                                Tanya Jawab
                            </p>
                            <h2 className="mt-2 text-[26px] font-extrabold tracking-[-0.02em] text-[#1F130B] sm:text-[32px]">
                                Hal yang paling sering ditanyakan pemilik kedai
                            </h2>
                        </div>

                        <div className="mt-10 divide-y divide-[#ECE3D8] rounded-2xl border border-[#ECE3D8] bg-[#FCF9F5]">
                            {FAQS.map((item, idx) => {
                                const isOpen = openFaqIndex === idx;
                                return (
                                    <div key={item.q}>
                                        <button
                                            type="button"
                                            onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                                            aria-expanded={isOpen}
                                            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6"
                                        >
                                            <span className="text-[14.5px] font-bold text-[#1F130B] sm:text-[15.5px]">
                                                {item.q}
                                            </span>
                                            <ChevronDown
                                                className={`h-5 w-5 shrink-0 text-[#8B7665] transition-transform duration-150 ${
                                                    isOpen ? 'rotate-180 text-[#7A4B22]' : ''
                                                }`}
                                                aria-hidden="true"
                                            />
                                        </button>
                                        {isOpen && (
                                            <div className="px-5 pb-5 text-[14px] leading-relaxed text-[#5E4A3A] sm:px-6">
                                                {item.a}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Ajakan Daftar Penutup */}
                <section className="bg-[#FAF7F2] py-14 sm:py-16">
                    <div className="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
                        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-[#2B190F] px-6 py-10 text-white sm:px-10 lg:flex-row lg:items-center lg:px-14 lg:py-12">
                            <div className="max-w-[600px]">
                                <h2 className="text-[24px] font-extrabold tracking-[-0.02em] sm:text-[30px]">
                                    Siap membuat operasional kasir kedai Anda jauh lebih tenang?
                                </h2>
                                <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#E2D3C4]">
                                    Daftar akun outlet Anda sekarang dengan Paket Pemula gratis selamanya. Tanpa biaya pemasangan dan bisa langsung digunakan hari ini.
                                </p>
                            </div>
                            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                                <Link
                                    href={user ? dashboardHref : '/daftar'}
                                    className="inline-flex h-[48px] items-center justify-center gap-2 rounded-xl bg-[#C28A52] px-6 text-[14.5px] font-bold text-[#1F120A] transition hover:bg-[#D19B64]"
                                >
                                    <span>{user ? 'Buka Aplikasi' : 'Daftar Outlet Gratis'}</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                                {!user && (
                                    <Link
                                        href="/masuk"
                                        className="inline-flex h-[48px] items-center justify-center rounded-xl border border-white/25 px-6 text-[14.5px] font-semibold text-white transition hover:bg-white/10"
                                    >
                                        Sudah Punya Akun
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="border-t border-[#EAE0D5] bg-white py-10">
                <div className="mx-auto flex max-w-[1180px] flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
                    <div>
                        <BrandLogo size={24} textClassName="text-[17px]" />
                        <p className="mt-2 max-w-[360px] text-[13px] text-[#7A6453]">
                            Aplikasi kasir khusus kafe dan kedai kopi Indonesia — cepat di meja kasir, jelas di laporan pemilik.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-5 text-[13px] font-medium text-[#5A4535]">
                        <a href="#keunggulan" className="hover:text-[#1F130B]">
                            Keunggulan
                        </a>
                        <a href="#fitur" className="hover:text-[#1F130B]">
                            Fitur
                        </a>
                        <a href="#paket" className="hover:text-[#1F130B]">
                            Harga Paket
                        </a>
                        <Link href="/masuk" className="hover:text-[#1F130B]">
                            Masuk
                        </Link>
                        <Link href="/daftar" className="font-semibold text-[#7A4B22] hover:underline">
                            Daftar Gratis
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
