import { useEffect, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BarChart3,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Coffee,
    CreditCard,
    Lock,
    Menu as MenuIcon,
    MonitorSmartphone,
    PlusCircle,
    QrCode,
    ReceiptText,
    ShieldCheck,
    ShoppingBag,
    Smartphone,
    Zap,
    X,
} from 'lucide-react';
import BrandLogo from '../Components/BrandLogo';
import { showLockedFeatureAlert } from '../utils/swal';

const HERO_SLIDES = [
    {
        id: 'slide-1',
        eyebrow: 'Aplikasi Kasir Digital Khusus Kafe',
        title: 'Kasir Cepat, Usaha Kedai Kopi Tetap Maju',
        subtitle:
            'Layani pesanan di bawah 30 detik, terima Tunai, QRIS statis, dan Transfer tanpa potongan transaksi, serta cetak struk 58 mm atau kirim lewat WhatsApp.',
        stats: [
            { icon: Zap, text: 'Transaksi < 30 Detik' },
            { icon: ShieldCheck, text: '0% Potongan QRIS & Transfer' },
        ],
        ctaPrimary: 'Mulai Gratis Sekarang',
        ctaSecondary: 'Lihat Harga Paket',
        image: '/images/landing/hero-barista-pos.jpg',
        imageAlt: 'Barista kedai kopi melayani pesanan bersama perangkat kasir dan printer struk',
    },
    {
        id: 'slide-2',
        eyebrow: 'Pembayaran Fleksibel & Transparan',
        title: 'Dana Pembayaran Langsung Masuk ke Rekening Anda',
        subtitle:
            'Unggah QRIS statis outlet dan daftarkan rekening bank atau e-wallet pilihan sendiri (BCA, BRI, SeaBank, DANA, GoPay). Kasir konfirmasi setelah dana masuk.',
        stats: [
            { icon: QrCode, text: 'QRIS Statis Milik Outlet' },
            { icon: CreditCard, text: 'Multi-Rekening Transfer' },
        ],
        ctaPrimary: 'Daftar Outlet Gratis',
        ctaSecondary: 'Pelajari Fitur',
        image: '/images/landing/feature-qris.jpg',
        imageAlt: 'Pelanggan membayar pesanan kafe menggunakan ponsel di meja kasir',
    },
    {
        id: 'slide-3',
        eyebrow: 'Web Hari Ini · Android Berikutnya',
        title: 'Pantau Omzet Harian Kedai Kapan Saja & Di Mana Saja',
        subtitle:
            'Buka langsung dari browser tablet, HP, atau komputer outlet. Terhubung ke pengembangan aplikasi Android dengan kunci PIN 6 digit yang tahan gangguan sinyal.',
        stats: [
            { icon: BarChart3, text: 'Laporan Harian & Menu Terlaris' },
            { icon: Smartphone, text: 'Siap Aplikasi Android' },
        ],
        ctaPrimary: 'Coba Paket Pemula',
        ctaSecondary: 'Bandingkan Paket',
        image: '/images/landing/owner-tablet-cafe.jpg',
        imageAlt: 'Pemilik kafe memantau laporan penjualan harian menggunakan tablet',
    },
];

const FEATURE_CARDS = [
    {
        title: 'Point of Sales (Kasir Cepat)',
        description:
            'Pilih menu per kategori, tambah atau kurangi pesanan secara instan, tandai Dine In atau Take Away, dan tambahkan catatan per gelas tanpa salah catat.',
        image: '/images/landing/hero-barista-pos.jpg',
        imageAlt: 'Barista kafe mengoperasikan layar kasir tablet di meja bar',
        tag: 'Semua Paket',
        href: '#modul',
        tabKey: 'kasir',
    },
    {
        title: 'Pembayaran Tunai, QRIS & Transfer',
        description:
            'Kembalian tunai dihitung otomatis. Unggah gambar QRIS statis kafe dan tambahkan banyak rekening bank atau e-wallet dengan potongan 0% per transaksi.',
        image: '/images/landing/feature-qris.jpg',
        imageAlt: 'Pembayaran QRIS dan transfer digital di meja kasir kedai kopi',
        tag: '0% Potongan',
        href: '#modul',
        tabKey: 'kasir',
    },
    {
        title: 'Struk Thermal 58 mm & WhatsApp',
        description:
            'Transaksi dipastikan tersimpan lebih dulu sebelum struk muncul. Cetak langsung ke printer thermal 58 mm atau bagikan struk rapi lewat WhatsApp.',
        image: '/images/landing/receipt-thermal-craft.jpg',
        imageAlt: 'Printer struk thermal 58 mm mencetak struk di samping es kopi susu',
        tag: '58 mm & WA',
        href: '#modul',
        tabKey: 'struk',
    },
    {
        title: 'Kelola Menu, Kategori & Stok Opsional',
        description:
            'Ubah harga menu kapan saja tanpa merusak laporan lama. Aktifkan pantauan stok hanya pada produk tertentu lengkap dengan pengingat stok menipis.',
        image: '/images/landing/feature-stock.jpg',
        imageAlt: 'Biji kopi sangrai dan persediaan bahan baku kedai kopi',
        tag: 'Stok Fleksibel',
        href: '#modul',
        tabKey: 'katalog',
    },
    {
        title: 'Laporan Harian & Kendali Pemilik',
        description:
            'Pantau total omzet, rincian Tunai, QRIS, dan Transfer, serta 5 menu terlaris. Pembatalan transaksi (void) hanya dapat dilakukan pemilik dengan password.',
        image: '/images/landing/feature-report.jpg',
        imageAlt: 'Grafik laporan penjualan dan omzet harian kedai kopi pada layar laptop',
        tag: 'Kontrol Penuh',
        href: '#modul',
        tabKey: 'laporan',
    },
    {
        title: 'Toko Online, Member & KDS',
        description:
            'Saat kedai berkembang, buka shift kasir, link toko online pesan antar, program member & poin pelanggan, laporan profit (HPP), hingga layar dapur (KDS).',
        image: '/images/landing/feature-online.jpg',
        imageAlt: 'Suasana kedai kopi modern yang melayani pelanggan di tempat dan pesan antar',
        tag: 'Starter & Bisnis',
        href: '#modul',
        tabKey: 'toko',
    },
];

const CAFE_SEGMENTS = [
    {
        title: 'Coffee Shop & Kafe',
        subtitle: 'Dine In, Take Away, dan catatan per gelas rapi',
        image: '/images/landing/seg-coffeeshop.jpg',
    },
    {
        title: 'Coffee Bar & Latte',
        subtitle: 'Proses antrean cepat di bawah 30 detik per pelanggan',
        image: '/images/landing/seg-grabgo.jpg',
    },
    {
        title: 'Kafe & Bakery / Pastry',
        subtitle: 'Pantau stok roti dan kue harian dengan pengingat menipis',
        image: '/images/landing/seg-bakery.jpg',
    },
    {
        title: 'Kedai Kopi Susu',
        subtitle: 'Terima QRIS statis dan transfer e-wallet tanpa potongan',
        image: '/images/landing/seg-kopisusu.jpg',
    },
    {
        title: 'Roastery & Slow Bar',
        subtitle: 'Atur katalog manual brew, biji kopi, dan laporan harian',
        image: '/images/landing/seg-roastery.jpg',
    },
];

const HOTSPOTS = [
    {
        id: 'kasir',
        label: 'Layar Kasir',
        position: 'top-[22%] left-[10%]',
        title: 'Layar Kasir Instan',
        description: 'Pilih menu per kategori, atur Dine In/Take Away, catatan item, dan proses bayar kurang dari 30 detik.',
        plan: 'Tersedia di Semua Paket',
    },
    {
        id: 'pembayaran',
        label: 'QRIS & Transfer',
        position: 'top-[54%] left-[18%]',
        title: 'QRIS Statis & Multi-Rekening',
        description: 'Gunakan QRIS statis dan rekening bank/e-wallet milik outlet sendiri tanpa potongan transaksi.',
        plan: 'Tersedia di Semua Paket',
    },
    {
        id: 'stok',
        label: 'Stok Opsional',
        position: 'top-[24%] left-[48%]',
        title: 'Pantau Stok Sesuai Kebutuhan',
        description: 'Aktifkan stok hanya untuk menu tertentu dan dapatkan pengingat otomatis saat persediaan menipis.',
        plan: 'Paket Starter & Bisnis',
    },
    {
        id: 'tim',
        label: 'Akun Kasir & Shift',
        position: 'top-[58%] left-[56%]',
        title: 'Akun Kasir Terpisah & Shift Kas',
        description: 'Buat akun khusus karyawan kasir dengan hak akses aman serta pencatatan buka/tutup shift kasir.',
        plan: 'Paket Starter & Bisnis',
    },
    {
        id: 'tumbuh',
        label: 'Toko Online & KDS',
        position: 'top-[30%] right-[8%]',
        title: 'Toko Online, Member & KDS',
        description: 'Terima pesanan antar lewat link kedai sendiri, kelola member & poin, hingga Kitchen Display System.',
        plan: 'Starter & Bisnis',
    },
];

const MODULE_TABS = [
    {
        key: 'kasir',
        label: 'Kasir & Pembayaran',
        icon: MonitorSmartphone,
        image: '/images/landing/feature-qris.jpg',
        title: 'Catat pesanan dan terima pembayaran tanpa antrean menumpuk',
        points: [
            'Daftar menu per kategori dan pencarian instan di sisi layar kasir',
            'Tipe pesanan Dine In atau Take Away beserta catatan khusus per item',
            'Tunai dengan hitung kembalian otomatis, QRIS statis, dan banyak rekening transfer',
            'Diskon transaksi nominal atau persen dengan batas maksimal yang diatur pemilik',
        ],
        badge: 'Inti Operasional',
    },
    {
        key: 'struk',
        label: 'Struk & Riwayat',
        icon: ReceiptText,
        image: '/images/landing/receipt-thermal-craft.jpg',
        title: 'Struk thermal 58 mm yang rapi dan riwayat transaksi aman',
        points: [
            'Transaksi dipastikan tersimpan lebih dulu sebelum struk muncul di layar',
            'Cetak langsung ke kertas thermal 58 mm lewat browser atau kirim lewat WhatsApp',
            'Tambahkan logo outlet dan kalimat ucapan penutup di bagian bawah struk',
            'Filter riwayat Hari Ini, Kemarin, Bulan Ini, dan pembatalan (void) khusus pemilik',
        ],
        badge: 'Thermal 58 mm & WA',
    },
    {
        key: 'katalog',
        label: 'Menu & Stok',
        icon: Coffee,
        image: '/images/landing/feature-android.jpg',
        title: 'Kelola daftar menu, harga jual, dan stok produk secara fleksibel',
        points: [
            'Tambah, ubah, aktif/nonaktifkan menu dan kategori kapan saja dengan mudah',
            'Nama dan harga saat transaksi disalin otomatis agar laporan lama tetap akurat',
            'Fitur stok bersifat opsional — aktifkan hanya untuk produk yang perlu diawasi',
            'Dukungan impor menu massal (CSV, XML, XLSX) dan harga modal (HPP) di paket lanjutan',
        ],
        badge: 'Katalog Outlet',
    },
    {
        key: 'laporan',
        label: 'Laporan & Kasir',
        icon: BarChart3,
        image: '/images/landing/feature-report.jpg',
        title: 'Laporan harian jernih dan pengaturan akun karyawan yang aman',
        points: [
            'Ringkasan total omzet, jumlah transaksi, dan rincian Tunai, QRIS, serta Transfer',
            'Daftar 5 menu terlaris harian untuk membantu keputusan stok dan promo kedai',
            'Akun kasir terpisah tanpa akses mengubah menu, pengaturan, maupun void transaksi',
            'Keamanan login terkunci otomatis 5 menit jika salah password 5 kali berturut-turut',
        ],
        badge: 'Khusus Pemilik',
    },
    {
        key: 'toko',
        label: 'Toko Online & Member',
        icon: ShoppingBag,
        image: '/images/landing/feature-online.jpg',
        title: 'Perluas jangkauan pelanggan tanpa potongan aplikasi pesan antar',
        points: [
            'Link toko online khusus kedai (kasirkopi.com/nama-outlet) siap dibagikan ke bio',
            'Pesanan antar dengan pengaturan ongkir dan biaya order milik kafe sendiri',
            'Program member pelanggan dengan nomor HP, kumpul poin, tukar poin, dan voucher',
            'Kitchen Display System (KDS) dan laporan profit bersih (HPP) untuk kafe ramai',
        ],
        badge: 'Starter & Bisnis',
    },
    {
        key: 'platform',
        label: 'Web & Android',
        icon: Smartphone,
        image: '/images/landing/owner-tablet-cafe.jpg',
        title: 'Mulai langsung di browser hari ini, siap aplikasi Android berikutnya',
        points: [
            'Versi web dapat langsung dijalankan di tablet, HP, maupun laptop tanpa instalasi',
            'Tampilan responsif alami untuk layar sentuh kasir maupun layar lebar pemilik',
            'Aplikasi Android (Fase 2) mendukung PIN 6 digit harian dan cetak Bluetooth ESC/POS',
            'Antrean transaksi otomatis di aplikasi Android agar kasir tetap jalan saat sinyal putus',
        ],
        badge: 'Lintas Perangkat',
    },
];

const PACKAGES = [
    {
        key: 'pemula',
        name: 'Pemula',
        tierTag: 'Gratis Selamanya',
        tagline: 'Cocok untuk kedai baru yang ingin langsung rapi mencatat penjualan harian.',
        theme: 'light',
        users: '1 Pemilik Outlet',
        prices: {
            monthly: { main: 'Rp0', sub: 'Tanpa masa percobaan & tanpa pembayaran' },
            semiannual: { main: 'Rp0', sub: 'Gratis selamanya tanpa biaya tersembunyi' },
            annual: { main: 'Rp0', sub: 'Gratis selamanya tanpa kartu pembayaran' },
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
        tierTag: 'Paling Populer',
        tagline: 'Pilihan utama kedai aktif dengan kasir karyawan, diskon, stok, & laporan harian.',
        theme: 'coffee',
        users: '1 Pemilik + Akun Kasir',
        prices: {
            monthly: {
                original: 'Rp150.000',
                saveBadge: 'Diskon 10%',
                main: 'Rp135.000',
                unit: '/bln pertama',
                sub: 'Bulan berikutnya harga normal Rp150.000/bln',
            },
            semiannual: {
                original: 'Rp900.000',
                saveBadge: 'Hemat Rp90.000',
                main: 'Rp810.000',
                unit: '/6 bln',
                sub: 'Setara Rp135.000/bln · perpanjangan normal Rp900.000',
            },
            annual: {
                original: 'Rp1.800.000',
                saveBadge: 'Hemat Rp360.000',
                main: 'Rp1.440.000',
                unit: '/12 bln',
                sub: 'Setara Rp120.000/bln · perpanjangan normal Rp1.800.000',
            },
        },
        cta: 'Pilih Paket Starter',
        features: [
            'Seluruh fitur di Paket Pemula',
            'Diskon transaksi (nominal atau persen)',
            'Logo outlet & teks ucapan di struk 58 mm',
            'Laporan harian & ekspor data (CSV, XML, XLSX)',
            'Stok produk opsional + pengingat menipis',
            'Shift kasir, impor menu, toko online & chat admin',
        ],
    },
    {
        key: 'bisnis',
        name: 'Bisnis',
        tierTag: 'Skala Penuh',
        tagline: 'Untuk kafe ramai dengan tim lebih besar, analisa profit (HPP), member, & KDS.',
        theme: 'espresso',
        users: '1 Pemilik + hingga 10 Kasir',
        prices: {
            monthly: {
                original: 'Rp250.000',
                saveBadge: 'Diskon 15%',
                main: 'Rp212.500',
                unit: '/bln pertama',
                sub: 'Bulan berikutnya harga normal Rp250.000/bln',
            },
            semiannual: {
                original: 'Rp1.500.000',
                saveBadge: 'Hemat Rp150.000',
                main: 'Rp1.350.000',
                unit: '/6 bln',
                sub: 'Setara Rp225.000/bln · perpanjangan normal Rp1.500.000',
            },
            annual: {
                original: 'Rp3.000.000',
                saveBadge: 'Hemat Rp600.000',
                main: 'Rp2.400.000',
                unit: '/12 bln',
                sub: 'Setara Rp200.000/bln · perpanjangan normal Rp3.000.000',
            },
        },
        cta: 'Pilih Paket Bisnis',
        features: [
            'Seluruh fitur di Paket Starter',
            'Laporan lengkap: mingguan, bulanan, & per kasir',
            'Harga modal produk (HPP) & laporan profit',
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
        a: 'Ya. Paket Pemula gratis selamanya tanpa masa percobaan dan tanpa kartu pembayaran. Anda dapat langsung memakai layar kasir, pembayaran tunai, QRIS statis, transfer, serta cetak struk 58 mm.',
    },
    {
        q: 'Apakah uang QRIS dan transfer pelanggan masuk ke KasirKopi lebih dulu?',
        a: 'Tidak. Anda mengunggah gambar QRIS statis milik outlet sendiri dan memasukkan rekening bank atau e-wallet milik kafe. Dana pelanggan langsung masuk ke rekening Anda dengan potongan 0%.',
    },
    {
        q: 'Perangkat apa saja yang bisa dipakai untuk menjalankan KasirKopi?',
        a: 'Versi web bisa langsung dibuka lewat browser di tablet, HP, maupun laptop/PC. Pada fase berikutnya hadir aplikasi Android dengan kunci PIN 6 digit, cetak printer Bluetooth, dan antrean transaksi saat sinyal terganggu.',
    },
    {
        q: 'Apakah fitur stok wajib diisi jika kedai tidak menghitung stok?',
        a: 'Tidak wajib. Fitur stok bersifat opsional — Anda bebas membiarkannya nonaktif atau mengaktifkannya hanya untuk produk tertentu seperti roti dan minuman botolan.',
    },
    {
        q: 'Bagaimana keamanan jika dipakai karyawan kasir bergantian?',
        a: 'Pemilik dan kasir memakai akun email dan password terpisah. Kasir tidak bisa mengubah menu, melihat laporan penuh, ataupun melakukan void transaksi. Lima kali salah password otomatis mengunci akun selama 5 menit.',
    },
];

export default function Landing() {
    const { auth } = usePage().props;
    const user = auth?.user;
    const appHref = user?.role === 'owner' ? '/dashboard' : '/kasir';

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null);
    const [slideIndex, setSlideIndex] = useState(0);
    const [activeHotspot, setActiveHotspot] = useState('kasir');
    const [activeModule, setActiveModule] = useState('kasir');
    const [billingCycle, setBillingCycle] = useState('monthly');
    const [showComparison, setShowComparison] = useState(false);
    const [openFaq, setOpenFaq] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => {
            setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
        }, 7000);
        return () => clearInterval(timer);
    }, []);

    const currentSlide = HERO_SLIDES[slideIndex];
    const currentModule = MODULE_TABS.find((m) => m.key === activeModule) || MODULE_TABS[0];
    const currentHotspotObj = HOTSPOTS.find((h) => h.id === activeHotspot) || HOTSPOTS[0];

    const goPrevSlide = () => setSlideIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
    const goNextSlide = () => setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);

    return (
        <div className="min-h-dvh bg-white text-[#23140C]" onClick={() => openDropdown && setOpenDropdown(null)}>
            <Head title="KasirKopi — Aplikasi Kasir Digital untuk Kafe & Kedai Kopi Indonesia" />

            {/* NAVBAR STICKY */}
            <header className="sticky top-0 z-40 border-b border-[#EFE6DC] bg-white/95 shadow-[0_2px_12px_rgba(35,20,12,0.05)] backdrop-blur-md">
                <div className="mx-auto flex h-[72px] max-w-[1220px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                    <Link href="/" className="inline-flex shrink-0 items-center focus:outline-none">
                        <BrandLogo size={28} textClassName="text-[20px]" />
                    </Link>

                    <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi Utama">
                        <div className="relative" onClick={(e) => e.stopPropagation()}>
                            <button
                                type="button"
                                onClick={() => setOpenDropdown((prev) => (prev === 'fitur' ? null : 'fitur'))}
                                className="compact-control inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[14px] font-semibold text-[#4E3A2B] transition hover:bg-[#FAF5EE] hover:text-[#7A4B22]"
                            >
                                <span>Fitur Lengkap</span>
                                <ChevronDown
                                    className={`h-4 w-4 transition-transform ${openDropdown === 'fitur' ? 'rotate-180' : ''}`}
                                    aria-hidden="true"
                                />
                            </button>
                            {openDropdown === 'fitur' && (
                                <div className="absolute top-full left-0 mt-2 w-[260px] rounded-2xl border border-[#EFE5DA] bg-white p-2.5 shadow-[0_18px_45px_rgba(35,20,12,0.14)]">
                                    {[
                                        { label: 'Point of Sales (Kasir)', href: '#fitur', tab: 'kasir' },
                                        { label: 'QRIS Statis & Transfer', href: '#modul', tab: 'kasir' },
                                        { label: 'Struk Thermal 58 mm & WA', href: '#modul', tab: 'struk' },
                                        { label: 'Menu & Stok Opsional', href: '#modul', tab: 'katalog' },
                                        { label: 'Laporan Harian & Void', href: '#modul', tab: 'laporan' },
                                        { label: 'Toko Online, Member & KDS', href: '#modul', tab: 'toko' },
                                    ].map((item) => (
                                        <a
                                            key={item.label}
                                            href={item.href}
                                            onClick={() => {
                                                setActiveModule(item.tab);
                                                setOpenDropdown(null);
                                            }}
                                            className="block rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium text-[#4E3A2B] transition hover:bg-[#FAF4EC] hover:text-[#7A4B22]"
                                        >
                                            {item.label}
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="relative" onClick={(e) => e.stopPropagation()}>
                            <button
                                type="button"
                                onClick={() => setOpenDropdown((prev) => (prev === 'solusi' ? null : 'solusi'))}
                                className="compact-control inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[14px] font-semibold text-[#4E3A2B] transition hover:bg-[#FAF5EE] hover:text-[#7A4B22]"
                            >
                                <span>Untuk Kafe</span>
                                <ChevronDown
                                    className={`h-4 w-4 transition-transform ${openDropdown === 'solusi' ? 'rotate-180' : ''}`}
                                    aria-hidden="true"
                                />
                            </button>
                            {openDropdown === 'solusi' && (
                                <div className="absolute top-full left-0 mt-2 w-[240px] rounded-2xl border border-[#EFE5DA] bg-white p-2.5 shadow-[0_18px_45px_rgba(35,20,12,0.14)]">
                                    {CAFE_SEGMENTS.map((seg) => (
                                        <a
                                            key={seg.title}
                                            href="#segmen"
                                            onClick={() => setOpenDropdown(null)}
                                            className="block rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium text-[#4E3A2B] transition hover:bg-[#FAF4EC] hover:text-[#7A4B22]"
                                        >
                                            {seg.title}
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>

                        <a
                            href="#ekosistem"
                            className="rounded-lg px-3.5 py-2 text-[14px] font-semibold text-[#4E3A2B] transition hover:bg-[#FAF5EE] hover:text-[#7A4B22]"
                        >
                            Ekosistem
                        </a>
                        <a
                            href="#paket"
                            className="rounded-lg px-3.5 py-2 text-[14px] font-semibold text-[#4E3A2B] transition hover:bg-[#FAF5EE] hover:text-[#7A4B22]"
                        >
                            Harga Paket
                        </a>
                        <a
                            href="#faq"
                            className="rounded-lg px-3.5 py-2 text-[14px] font-semibold text-[#4E3A2B] transition hover:bg-[#FAF5EE] hover:text-[#7A4B22]"
                        >
                            FAQ
                        </a>
                    </nav>

                    <div className="hidden items-center gap-2.5 lg:flex">
                        {user ? (
                            <Link
                                href={appHref}
                                className="inline-flex h-[42px] items-center gap-2 rounded-lg bg-[#8B5A2B] px-5 text-[13.5px] font-bold tracking-wide text-white uppercase shadow-xs transition hover:bg-[#6F451E]"
                            >
                                <span>{user.role === 'owner' ? 'Buka Dashboard' : 'Buka Layar Kasir'}</span>
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/daftar"
                                    className="inline-flex h-[40px] items-center justify-center rounded-lg bg-[#8B5A2B] px-5 text-[13px] font-bold tracking-wider text-white uppercase shadow-xs transition hover:bg-[#6F451E]"
                                >
                                    Daftar
                                </Link>
                                <Link
                                    href="/masuk"
                                    className="inline-flex h-[40px] items-center justify-center rounded-lg bg-[#D98A2B] px-5 text-[13px] font-bold tracking-wider text-white uppercase shadow-xs transition hover:bg-[#BF7620]"
                                >
                                    Masuk
                                </Link>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen((prev) => !prev)}
                        aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
                        className="compact-control inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E5D6C5] bg-[#FAF6F1] px-3 text-[13px] font-extrabold text-[#7A4B22] lg:hidden"
                    >
                        {mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <MenuIcon className="h-4 w-4" aria-hidden="true" />}
                        <span>MENU</span>
                    </button>
                </div>

                {mobileMenuOpen && (
                    <div className="border-t border-[#EFE6DC] bg-white px-4 py-4 shadow-lg lg:hidden">
                        <div className="flex flex-col space-y-1 text-[14.5px] font-semibold text-[#3D271A]">
                            <a href="#fitur" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-[#FAF5EE]">
                                Fitur Lengkap
                            </a>
                            <a href="#segmen" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-[#FAF5EE]">
                                Konsep Kedai Kopi
                            </a>
                            <a href="#ekosistem" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-[#FAF5EE]">
                                Ekosistem KasirKopi
                            </a>
                            <a href="#modul" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-[#FAF5EE]">
                                Modul Operasional
                            </a>
                            <a href="#paket" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-[#FAF5EE]">
                                Harga Paket
                            </a>
                            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-[#FAF5EE]">
                                Tanya Jawab
                            </a>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#F0E6DC] pt-4">
                            {user ? (
                                <Link
                                    href={appHref}
                                    className="col-span-2 flex h-[44px] items-center justify-center gap-2 rounded-lg bg-[#8B5A2B] text-[13.5px] font-bold text-white uppercase"
                                >
                                    <span>{user.role === 'owner' ? 'Buka Dashboard' : 'Buka Layar Kasir'}</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href="/daftar"
                                        className="flex h-[44px] items-center justify-center rounded-lg bg-[#8B5A2B] text-[13.5px] font-bold text-white uppercase"
                                    >
                                        Daftar
                                    </Link>
                                    <Link
                                        href="/masuk"
                                        className="flex h-[44px] items-center justify-center rounded-lg bg-[#D98A2B] text-[13.5px] font-bold text-white uppercase"
                                    >
                                        Masuk
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </header>

            <main>
                {/* 1. HERO BANNER SLIDER PENUH */}
                <section className="relative overflow-hidden bg-gradient-to-br from-[#5B3517] via-[#7A4A21] to-[#9E6837] text-white">
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-24 -right-24 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(255,228,196,0.22),transparent_68%)]"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-32 -left-24 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(35,19,10,0.35),transparent_70%)]"
                    />

                    <div className="relative mx-auto max-w-[1220px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
                        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                            <div className="lg:col-span-6">
                                <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-[12px] font-bold tracking-wide text-[#FBE9D4] backdrop-blur-xs">
                                    <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>{currentSlide.eyebrow}</span>
                                </span>

                                <h1 className="mt-5 text-[34px] leading-[1.12] font-extrabold tracking-[-0.025em] text-white sm:text-[44px] lg:text-[48px]">
                                    {currentSlide.title}
                                </h1>

                                <p className="mt-4 max-w-[540px] text-[15.5px] leading-[1.68] text-[#F5E6D6] sm:text-[16.5px]">
                                    {currentSlide.subtitle}
                                </p>

                                <div className="mt-6 flex flex-wrap items-center gap-5 text-[14px] font-semibold text-white">
                                    {currentSlide.stats.map((st) => {
                                        const Icon = st.icon;
                                        return (
                                            <div key={st.text} className="inline-flex items-center gap-2">
                                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[#FBD3A4]">
                                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                                </span>
                                                <span>{st.text}</span>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                                    <Link
                                        href={user ? appHref : '/daftar'}
                                        className="inline-flex h-[48px] items-center justify-center gap-2 rounded-full bg-white px-7 text-[15px] font-extrabold text-[#7A4B22] shadow-[0_10px_28px_rgba(24,12,5,0.24)] transition hover:bg-[#FDF6EE]"
                                    >
                                        <span>{user ? 'Buka Aplikasi' : currentSlide.ctaPrimary}</span>
                                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                    </Link>
                                    <a
                                        href="#paket"
                                        className="inline-flex h-[48px] items-center justify-center gap-2 rounded-full border border-white/45 bg-white/10 px-7 text-[15px] font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
                                    >
                                        <span>{currentSlide.ctaSecondary}</span>
                                    </a>
                                </div>
                            </div>

                            <div className="lg:col-span-6">
                                <div className="relative overflow-hidden rounded-[26px] border-4 border-white/20 bg-[#3B2110] shadow-[0_28px_65px_rgba(24,12,5,0.38)]">
                                    <img
                                        key={currentSlide.id}
                                        src={currentSlide.image}
                                        alt={currentSlide.imageAlt}
                                        className="aspect-[4/3] w-full object-cover"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="mt-10 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                {HERO_SLIDES.map((s, idx) => (
                                    <button
                                        key={s.id}
                                        type="button"
                                        onClick={() => setSlideIndex(idx)}
                                        aria-label={`Tampilkan slide ${idx + 1}`}
                                        className={`compact-control h-2.5 rounded-full transition-all ${
                                            idx === slideIndex ? 'w-9 bg-white' : 'w-2.5 bg-white/40 hover:bg-white/70'
                                        }`}
                                    />
                                ))}
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={goPrevSlide}
                                    aria-label="Slide sebelumnya"
                                    className="compact-control flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white transition hover:bg-white/20"
                                >
                                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                </button>
                                <button
                                    type="button"
                                    onClick={goNextSlide}
                                    aria-label="Slide berikutnya"
                                    className="compact-control flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white transition hover:bg-white/20"
                                >
                                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                </button>
                            </div>
                        </div>
                    </div>
                </section>

                {/* PITA KEUNGGULAN */}
                <section className="border-b border-[#EFE6DC] bg-[#FAF6F1]">
                    <div className="mx-auto grid max-w-[1220px] grid-cols-2 gap-4 px-4 py-5 text-center sm:px-6 md:grid-cols-4 lg:px-8">
                        {[
                            { title: 'Gratis Selamanya', desc: 'Paket Pemula tanpa batas waktu' },
                            { title: '0% Biaya Transaksi', desc: 'QRIS & transfer langsung ke Anda' },
                            { title: 'Struk 58 mm & WA', desc: 'Cetak thermal atau kirim digital' },
                            { title: 'Aman Multi-Peran', desc: 'Akses Pemilik & Kasir terpisah' },
                        ].map((item) => (
                            <div key={item.title} className="px-2">
                                <div className="text-[14.5px] font-extrabold text-[#6F451E]">{item.title}</div>
                                <div className="mt-0.5 text-[12px] font-medium text-[#7C6553]">{item.desc}</div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* 2. GRID 6 KARTU FITUR UTAMA — SETIAP KARTU MEMILIKI FOTO UNIK SESUAI TOPIKNYA */}
                <section id="fitur" className="bg-white py-16 sm:py-20">
                    <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8">
                        <div className="mx-auto max-w-[700px] text-center">
                            <h2 className="text-[28px] leading-tight font-extrabold tracking-[-0.02em] text-[#23140C] sm:text-[34px]">
                                Fitur Yang Mengintegrasikan Seluruh Operasional Kafe Anda
                            </h2>
                            <p className="mt-3 text-[15px] text-[#6D5746]">
                                Dirancang sederhana agar kasir baru langsung paham dalam hitungan menit tanpa pelatihan panjang.
                            </p>
                        </div>

                        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {FEATURE_CARDS.map((card) => (
                                <div
                                    key={card.title}
                                    className="group flex flex-col overflow-hidden rounded-[20px] border border-[#EFE5DA] bg-white shadow-[0_8px_28px_rgba(35,20,12,0.06)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_18px_42px_rgba(122,75,34,0.14)]"
                                >
                                    {/* Foto Penuh Sesuai Fitur */}
                                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EFE6DC]">
                                        <img
                                            src={card.image}
                                            alt={card.imageAlt}
                                            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                                        />
                                        <span className="absolute top-3.5 right-3.5 rounded-full bg-white/95 px-3 py-1 text-[11.5px] font-bold text-[#7A4B22] shadow-sm backdrop-blur-xs">
                                            {card.tag}
                                        </span>
                                    </div>

                                    {/* Isi Kartu */}
                                    <div className="flex flex-1 flex-col justify-between p-6">
                                        <div>
                                            <h3 className="text-[19px] leading-snug font-extrabold text-[#23140C]">
                                                {card.title}
                                            </h3>
                                            <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#624E3E]">
                                                {card.description}
                                            </p>
                                        </div>

                                        <div className="mt-5 pt-2">
                                            <a
                                                href={card.href}
                                                onClick={() => setActiveModule(card.tabKey)}
                                                className="inline-flex items-center gap-2 text-[14.5px] font-bold text-[#8B5A2B] transition group-hover:gap-3 hover:text-[#6F451E]"
                                            >
                                                <span>Pelajari Selengkapnya</span>
                                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-12 text-center">
                            <Link
                                href={user ? appHref : '/daftar'}
                                className="inline-flex h-[48px] min-w-[240px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#8B5A2B] to-[#A86F38] px-8 text-[15px] font-bold text-white shadow-[0_10px_26px_rgba(139,90,43,0.28)] transition hover:from-[#7A4B22] hover:to-[#8B5A2B]"
                            >
                                <span>{user ? 'Masuk ke Aplikasi' : 'Coba Semua Fitur Gratis'}</span>
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        </div>
                    </div>
                </section>

                {/* 3. COCOK UNTUK BERBAGAI KONSEP KEDAI KOPI — KARTU BERFOTO PENUH */}
                <section id="segmen" className="border-y border-[#EFE6DC] bg-[#FAF6F1] py-16 sm:py-20">
                    <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8">
                        <div className="mx-auto max-w-[680px] text-center">
                            <h2 className="text-[28px] leading-tight font-extrabold tracking-[-0.02em] text-[#23140C] sm:text-[34px]">
                                Cocok Untuk Berbagai Konsep Kedai Kopi
                            </h2>
                            <p className="mt-2.5 text-[15px] text-[#6D5746]">
                                Baik kedai kopi rumahan, coffee bar cepat saji, maupun kafe dengan tempat duduk dan pastry.
                            </p>
                        </div>

                        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                            {CAFE_SEGMENTS.map((seg) => (
                                <div
                                    key={seg.title}
                                    className="group relative flex min-h-[240px] flex-col justify-end overflow-hidden rounded-[20px] bg-[#23140C] p-5 text-white shadow-[0_10px_28px_rgba(35,20,12,0.12)] transition duration-200 hover:-translate-y-1"
                                >
                                    <img
                                        src={seg.image}
                                        alt={seg.title}
                                        className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                    />
                                    <div
                                        aria-hidden="true"
                                        className="absolute inset-0 bg-gradient-to-t from-[#1A0F09]/90 via-[#1A0F09]/35 to-transparent"
                                    />
                                    <div className="relative z-10">
                                        <h3 className="text-[17px] leading-snug font-extrabold text-white">{seg.title}</h3>
                                        <p className="mt-1 text-[12.5px] leading-relaxed text-[#EFE3D7]">{seg.subtitle}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* 4. VISUAL HOTSPOT INTERAKTIF ("BERKEMBANG BERSAMA KASIRKOPI") */}
                <section id="ekosistem" className="bg-white py-16 sm:py-20">
                    <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8">
                        <div className="mx-auto max-w-[680px] text-center">
                            <h2 className="text-[28px] leading-tight font-extrabold tracking-[-0.02em] text-[#23140C] sm:text-[34px]">
                                Berkembang Bersama KasirKopi
                            </h2>
                            <p className="mt-2.5 text-[15px] text-[#6D5746]">
                                Klik titik fitur pada tampilan kedai di bawah untuk melihat bagaimana setiap modul saling terhubung.
                            </p>
                        </div>

                        <div className="relative mt-10 hidden overflow-hidden rounded-[26px] border border-[#EAE0D5] bg-[#23140C] shadow-[0_24px_60px_rgba(35,20,12,0.16)] md:block">
                            <img
                                src="/images/landing/feature-pos.jpg"
                                alt="Tampak depan kedai kopi modern yang menggunakan ekosistem KasirKopi"
                                className="aspect-[16/9] w-full object-cover opacity-90"
                            />
                            <div
                                aria-hidden="true"
                                className="absolute inset-0 bg-gradient-to-t from-[#1E120A]/80 via-[#1E120A]/20 to-transparent"
                            />

                            {HOTSPOTS.map((spot) => {
                                const isActive = activeHotspot === spot.id;
                                return (
                                    <button
                                        key={spot.id}
                                        type="button"
                                        onClick={() => setActiveHotspot(spot.id)}
                                        className={`compact-control absolute ${spot.position} inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[13.5px] font-bold shadow-[0_10px_25px_rgba(24,12,5,0.28)] transition ${
                                            isActive
                                                ? 'scale-105 bg-[#8B5A2B] text-white ring-4 ring-white/40'
                                                : 'bg-white/95 text-[#7A4B22] hover:bg-white'
                                        }`}
                                    >
                                        <PlusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        <span>{spot.label}</span>
                                    </button>
                                );
                            })}

                            <div className="absolute right-6 bottom-6 left-6 flex flex-col justify-between gap-4 rounded-2xl border border-white/20 bg-white/95 p-5 shadow-xl backdrop-blur-md lg:flex-row lg:items-center">
                                <div className="max-w-[700px]">
                                    <span className="inline-block rounded-full bg-[#F5EAE0] px-2.5 py-0.5 text-[11px] font-bold text-[#7A4B22]">
                                        {currentHotspotObj.plan}
                                    </span>
                                    <h3 className="mt-1.5 text-[18px] font-extrabold text-[#23140C]">
                                        {currentHotspotObj.title}
                                    </h3>
                                    <p className="mt-1 text-[14px] text-[#5D4939]">{currentHotspotObj.description}</p>
                                </div>
                                <a
                                    href="#paket"
                                    className="inline-flex h-[42px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#8B5A2B] px-5 text-[13.5px] font-bold text-white transition hover:bg-[#6F451E]"
                                >
                                    <span>Lihat Paket</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </a>
                            </div>
                        </div>

                        <div className="mt-8 space-y-3 md:hidden">
                            <div className="overflow-hidden rounded-2xl border border-[#EAE0D5]">
                                <img
                                    src="/images/landing/feature-pos.jpg"
                                    alt="Suasana kedai kopi modern"
                                    className="aspect-[16/10] w-full object-cover"
                                />
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {HOTSPOTS.map((spot) => (
                                    <button
                                        key={spot.id}
                                        type="button"
                                        onClick={() => setActiveHotspot(spot.id)}
                                        className={`compact-control rounded-full px-3.5 py-2 text-[12.5px] font-bold transition ${
                                            activeHotspot === spot.id
                                                ? 'bg-[#8B5A2B] text-white'
                                                : 'border border-[#E5D7C7] bg-[#FAF6F1] text-[#5C4432]'
                                        }`}
                                    >
                                        {spot.label}
                                    </button>
                                ))}
                            </div>
                            <div className="rounded-2xl border border-[#EAE0D5] bg-[#FAF6F1] p-4">
                                <span className="text-[11px] font-bold text-[#8B5A2B]">{currentHotspotObj.plan}</span>
                                <h3 className="mt-1 text-[16px] font-extrabold text-[#23140C]">{currentHotspotObj.title}</h3>
                                <p className="mt-1 text-[13.5px] text-[#5D4939]">{currentHotspotObj.description}</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 5. TAB MODUL BERBENTUK PILL — SETIAP TAB PUNYA FOTO BERBEDA & RELEVAN */}
                <section id="modul" className="border-t border-[#EFE6DC] bg-[#FAF6F1] py-16 sm:py-20">
                    <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8">
                        <div className="mx-auto max-w-[720px] text-center">
                            <h2 className="text-[28px] leading-tight font-extrabold tracking-[-0.02em] text-[#23140C] sm:text-[34px]">
                                Aplikasi Kasir Yang Didesain Untuk Setiap Aspek Kafe
                            </h2>
                            <p className="mt-2.5 text-[15px] text-[#6D5746]">
                                Pilih modul di bawah untuk melihat rincian manfaat bagi operasional harian kedai Anda.
                            </p>
                        </div>

                        <div
                            role="tablist"
                            aria-label="Aspek aplikasi KasirKopi"
                            className="mt-9 flex flex-wrap justify-center gap-2 rounded-2xl border border-[#EAE0D5] bg-white p-2 shadow-xs"
                        >
                            {MODULE_TABS.map((tab) => {
                                const active = activeModule === tab.key;
                                return (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() => setActiveModule(tab.key)}
                                        className={`compact-control rounded-full px-5 py-2.5 text-[13.5px] font-bold transition ${
                                            active
                                                ? 'bg-[#8B5A2B] text-white shadow-sm'
                                                : 'text-[#5C4635] hover:bg-[#FAF4EC] hover:text-[#23140C]'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="mt-8 grid grid-cols-1 items-center gap-8 rounded-[24px] border border-[#EAE0D5] bg-white p-6 shadow-[0_12px_36px_rgba(35,20,12,0.06)] sm:p-8 lg:grid-cols-12 lg:p-10">
                            <div className="lg:col-span-6">
                                <div className="overflow-hidden rounded-[20px] bg-[#EFE6DC]">
                                    <img
                                        key={currentModule.key}
                                        src={currentModule.image}
                                        alt={currentModule.title}
                                        className="aspect-[16/11] w-full object-cover"
                                    />
                                </div>
                            </div>

                            <div className="lg:col-span-6">
                                <span className="inline-flex items-center gap-2 rounded-full bg-[#F6EDE3] px-3 py-1 text-[12px] font-bold text-[#7A4B22]">
                                    <currentModule.icon className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>{currentModule.badge}</span>
                                </span>
                                <h3 className="mt-3 text-[23px] leading-snug font-extrabold text-[#23140C] sm:text-[26px]">
                                    {currentModule.title}
                                </h3>

                                <ul className="mt-5 space-y-3.5">
                                    {currentModule.points.map((pt) => (
                                        <li key={pt} className="flex items-start gap-3 text-[15px] text-[#554132]">
                                            <CheckCircle2
                                                className="mt-0.5 h-5 w-5 shrink-0 text-[#8B5A2B]"
                                                aria-hidden="true"
                                            />
                                            <span>{pt}</span>
                                        </li>
                                    ))}
                                </ul>

                                <div className="mt-7">
                                    <Link
                                        href={user ? appHref : '/daftar'}
                                        className="inline-flex items-center gap-2 text-[15px] font-bold text-[#8B5A2B] hover:text-[#6F451E]"
                                    >
                                        <span>Mulai gunakan sekarang</span>
                                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                    </Link>
                                </div>
                            </div>
                        </div>

                        {/* Banner Penawaran */}
                        <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-[24px] border border-[#E5D3BF] bg-gradient-to-r from-[#F3E4D2] via-[#F8EFE4] to-[#EFE0CE] p-7 sm:p-9 lg:flex-row lg:items-center">
                            <div>
                                <h3 className="text-[22px] font-extrabold text-[#23140C] sm:text-[25px]">
                                    Lihat Penawaran Terbaik Paket KasirKopi
                                </h3>
                                <p className="mt-1.5 text-[15px] text-[#5F4938]">
                                    Diskon bulan pertama hingga 15% atau hemat 20% dengan pembayaran 12 bulan di muka.
                                </p>
                            </div>
                            <a
                                href="#paket"
                                className="inline-flex h-[48px] shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#8B5A2B] to-[#A66D36] px-7 text-[15px] font-bold text-white shadow-sm transition hover:from-[#7A4B22] hover:to-[#8B5A2B]"
                            >
                                <span>Lihat Penawaran</span>
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </a>
                        </div>
                    </div>
                </section>

                {/* 6. HARGA PAKET DENGAN HEADER BERTINGKAT YANG TEGAS & RAPI */}
                <section id="paket" className="bg-white py-16 sm:py-20">
                    <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8">
                        <div className="flex flex-col items-center justify-between gap-5 text-center lg:flex-row lg:items-end lg:text-left">
                            <div className="max-w-[580px]">
                                <h2 className="text-[28px] leading-tight font-extrabold tracking-[-0.02em] text-[#23140C] sm:text-[34px]">
                                    Pilih Paket Sesuai Kebutuhan Kafe Anda
                                </h2>
                                <p className="mt-2.5 text-[15px] text-[#6D5746]">
                                    Semua paket dapat dipakai di web maupun aplikasi Android tanpa batasan jumlah transaksi.
                                </p>
                            </div>

                            <div className="inline-flex rounded-full border border-[#E5D6C5] bg-[#FAF6F1] p-1 text-[13px] font-bold">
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
                                                ? 'bg-[#8B5A2B] text-white shadow-xs'
                                                : 'text-[#5C4635] hover:text-[#23140C]'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-stretch">
                            {PACKAGES.map((pkg) => {
                                const priceInfo = pkg.prices[billingCycle];
                                const isCoffee = pkg.theme === 'coffee';
                                const isEspresso = pkg.theme === 'espresso';

                                const headerStyle = isCoffee
                                    ? 'bg-gradient-to-br from-[#6F451E] to-[#9B6636] text-white'
                                    : isEspresso
                                      ? 'bg-gradient-to-br from-[#2B190F] to-[#4A2E1B] text-white'
                                      : 'bg-[#FAF4EC] text-[#23140C] border-b border-[#EFE4D7]';

                                return (
                                    <div
                                        key={pkg.key}
                                        className={`flex flex-col overflow-hidden rounded-[24px] bg-white transition ${
                                            isCoffee
                                                ? 'border-2 border-[#8B5A2B] shadow-[0_24px_55px_rgba(122,75,34,0.20)] lg:-translate-y-2'
                                                : 'border border-[#E7DCD0] shadow-[0_8px_28px_rgba(35,20,12,0.06)]'
                                        }`}
                                    >
                                        {/* Header Kartu Berkontras */}
                                        <div className={`p-7 ${headerStyle}`}>
                                            <div className="flex items-center justify-between gap-2">
                                                <h3 className="text-[22px] font-extrabold">{pkg.name}</h3>
                                                <span
                                                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                                                        isCoffee
                                                            ? 'bg-white text-[#7A4B22]'
                                                            : isEspresso
                                                              ? 'bg-[#E5B47E]/20 text-[#F3CA9B]'
                                                              : 'bg-white text-[#7A4B22] ring-1 ring-[#E6D6C4]'
                                                    }`}
                                                >
                                                    {pkg.tierTag}
                                                </span>
                                            </div>
                                            <p
                                                className={`mt-2 text-[13.5px] leading-relaxed ${
                                                    isCoffee || isEspresso ? 'text-white/85' : 'text-[#6A5545]'
                                                }`}
                                            >
                                                {pkg.tagline}
                                            </p>

                                            <div className="mt-5 min-h-[26px]">
                                                {priceInfo.original ? (
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-[14.5px] font-semibold line-through tabular-nums text-white/60">
                                                            {priceInfo.original}
                                                        </span>
                                                        <span
                                                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                                                isCoffee
                                                                    ? 'bg-[#FCE2C4]/25 text-[#FFF2E2]'
                                                                    : 'bg-[#E5B47E]/25 text-[#F8D6AC]'
                                                            }`}
                                                        >
                                                            {priceInfo.saveBadge}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-[12.5px] font-bold text-[#8B5A2B]">
                                                        Harga tetap tanpa biaya langganan
                                                    </span>
                                                )}
                                            </div>

                                            <div className="mt-1.5 flex items-baseline gap-1.5">
                                                <span className="text-[36px] leading-none font-extrabold tracking-tight tabular-nums">
                                                    {priceInfo.main}
                                                </span>
                                                {priceInfo.unit && (
                                                    <span
                                                        className={`text-[13.5px] font-semibold ${
                                                            isCoffee || isEspresso ? 'text-white/80' : 'text-[#7C6553]'
                                                        }`}
                                                    >
                                                        {priceInfo.unit}
                                                    </span>
                                                )}
                                            </div>
                                            <p
                                                className={`mt-2 text-[12.5px] font-semibold ${
                                                    isCoffee
                                                        ? 'text-[#FCE2C4]'
                                                        : isEspresso
                                                          ? 'text-[#E8BC8C]'
                                                          : 'text-[#8B5A2B]'
                                                }`}
                                            >
                                                {priceInfo.sub}
                                            </p>
                                        </div>

                                        {/* Daftar Fitur & Tombol */}
                                        <div className="flex flex-1 flex-col justify-between p-7">
                                            <div>
                                                <div className="mb-4 inline-flex items-center gap-2 rounded-lg bg-[#FAF5EE] px-3 py-1.5 text-[12.5px] font-bold text-[#6F451E]">
                                                    <span>{pkg.users}</span>
                                                </div>

                                                <ul className="space-y-3 text-[14px] text-[#463325]">
                                                    {pkg.features.map((feat) => (
                                                        <li key={feat} className="flex items-start gap-2.5">
                                                            <CheckCircle2
                                                                className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5A2B]"
                                                                aria-hidden="true"
                                                            />
                                                            <span>{feat}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>

                                            {pkg.key === 'pemula' ? (
                                                <Link
                                                    href={user ? appHref : '/masuk'}
                                                    className="mt-7 flex h-[46px] w-full items-center justify-center rounded-full border-2 border-[#8B5A2B] bg-white text-[14.5px] font-bold text-[#8B5A2B] transition hover:bg-[#8B5A2B] hover:text-white"
                                                >
                                                    {user ? 'Masuk ke Aplikasi' : pkg.cta}
                                                </Link>
                                            ) : user?.role === 'kasir' ? (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        showLockedFeatureAlert({
                                                            featureName: `Paket ${pkg.name}`,
                                                            requiredPlan: pkg.name,
                                                            isKasir: true,
                                                        })
                                                    }
                                                    className={`mt-7 flex h-[46px] w-full items-center justify-center rounded-full text-[14.5px] font-bold transition ${
                                                        isCoffee
                                                            ? 'bg-gradient-to-r from-[#8B5A2B] to-[#A66D36] text-white shadow-sm hover:from-[#7A4B22] hover:to-[#8B5A2B]'
                                                            : 'bg-[#2B190F] text-white hover:bg-[#3F2618]'
                                                    }`}
                                                >
                                                    {pkg.cta}
                                                </button>
                                            ) : (
                                                <Link
                                                    href={`/paket/bayar?paket=${pkg.key}&periode=${billingCycle}`}
                                                    className={`mt-7 flex h-[46px] w-full items-center justify-center rounded-full text-[14.5px] font-bold transition ${
                                                        isCoffee
                                                            ? 'bg-gradient-to-r from-[#8B5A2B] to-[#A66D36] text-white shadow-sm hover:from-[#7A4B22] hover:to-[#8B5A2B]'
                                                            : 'bg-[#2B190F] text-white hover:bg-[#3F2618]'
                                                    }`}
                                                >
                                                    {pkg.cta}
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="mt-10 text-center">
                            <button
                                type="button"
                                onClick={() => setShowComparison((prev) => !prev)}
                                className="inline-flex items-center gap-2 rounded-full border border-[#DFCEBC] bg-[#FAF6F1] px-6 py-2.5 text-[13.5px] font-bold text-[#6F451E] transition hover:bg-[#F3E8DC]"
                            >
                                <span>
                                    {showComparison ? 'Sembunyikan Perbandingan Fitur' : 'Lihat Perbandingan Fitur Lengkap'}
                                </span>
                                <ChevronDown
                                    className={`h-4 w-4 transition-transform ${showComparison ? 'rotate-180' : ''}`}
                                    aria-hidden="true"
                                />
                            </button>
                        </div>

                        {showComparison && (
                            <div
                                role="region"
                                aria-label="Tabel perbandingan fitur paket KasirKopi"
                                tabIndex={0}
                                className="mt-6 overflow-x-auto rounded-[20px] border border-[#EAE0D5] bg-white shadow-xs"
                            >
                                <table className="w-full min-w-[620px] border-collapse text-left text-[13.5px]">
                                    <thead>
                                        <tr className="border-b border-[#EAE0D5] bg-[#FAF6F1] text-[12px] font-bold text-[#6E5847] uppercase">
                                            <th className="px-6 py-4">Fitur KasirKopi</th>
                                            <th className="px-4 py-4 text-center">Pemula</th>
                                            <th className="px-4 py-4 text-center text-[#8B5A2B]">Starter</th>
                                            <th className="px-4 py-4 text-center">Bisnis</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#F2E9DF]">
                                        {COMPARISON_ROWS.map((row) => (
                                            <tr key={row.feature} className="hover:bg-[#FCF9F5]">
                                                <td className="px-6 py-3.5 font-semibold text-[#23140C]">{row.feature}</td>
                                                {['pemula', 'starter', 'bisnis'].map((tier) => (
                                                    <td key={tier} className="px-4 py-3.5 text-center">
                                                        {row[tier] ? (
                                                            <Check className="mx-auto h-4 w-4 text-[#15803D]" aria-label="Termasuk" />
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 text-[12px] text-[#9A8574]">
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

                {/* 7. TANYA JAWAB (FAQ) */}
                <section id="faq" className="border-t border-[#EFE6DC] bg-[#FAF6F1] py-16 sm:py-20">
                    <div className="mx-auto max-w-[880px] px-4 sm:px-6 lg:px-8">
                        <div className="text-center">
                            <h2 className="text-[28px] leading-tight font-extrabold tracking-[-0.02em] text-[#23140C] sm:text-[34px]">
                                Pertanyaan Yang Sering Diajukan
                            </h2>
                            <p className="mt-2.5 text-[15px] text-[#6D5746]">
                                Jawaban singkat mengenai paket gratis, pembayaran, perangkat, dan keamanan akun.
                            </p>
                        </div>

                        <div className="mt-10 space-y-3">
                            {FAQS.map((item, idx) => {
                                const isOpen = openFaq === idx;
                                return (
                                    <div
                                        key={item.q}
                                        className="overflow-hidden rounded-2xl border border-[#EAE0D5] bg-white shadow-2xs"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                                            aria-expanded={isOpen}
                                            className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                                        >
                                            <span className="text-[15px] font-bold text-[#23140C] sm:text-[16px]">
                                                {item.q}
                                            </span>
                                            <ChevronDown
                                                className={`h-5 w-5 shrink-0 text-[#8B5A2B] transition-transform duration-150 ${
                                                    isOpen ? 'rotate-180' : ''
                                                }`}
                                                aria-hidden="true"
                                            />
                                        </button>
                                        {isOpen && (
                                            <div className="border-t border-[#F3EAE0] px-6 py-4 text-[14.5px] leading-relaxed text-[#5E4A3A]">
                                                {item.a}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* 8. BANNER AJAKAN BAWAH */}
                <section className="relative overflow-hidden bg-gradient-to-r from-[#F4E6D6] via-[#FAF3EA] to-[#EEDAC4] py-16 sm:py-20">
                    <div className="mx-auto grid max-w-[1220px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
                        <div className="lg:col-span-6">
                            <h2 className="text-[32px] leading-[1.15] font-extrabold tracking-[-0.02em] text-[#23140C] sm:text-[40px]">
                                Mulai Bisnis Kafe Lebih Rapi Bersama KasirKopi
                            </h2>
                            <p className="mt-4 text-[16px] leading-relaxed text-[#5B4535]">
                                Jalankan operasional kasir lebih cepat dan terkendali. Daftar akun outlet Anda dan gunakan Paket Pemula <strong>gratis selamanya</strong> tanpa syarat.
                            </p>
                            <div className="mt-7 flex flex-wrap items-center gap-3.5">
                                <Link
                                    href={user ? appHref : '/daftar'}
                                    className="inline-flex h-[50px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#8B5A2B] to-[#A86F38] px-8 text-[15.5px] font-bold text-white shadow-[0_12px_28px_rgba(139,90,43,0.3)] transition hover:from-[#7A4B22] hover:to-[#8B5A2B]"
                                >
                                    <span>{user ? 'Buka Aplikasi' : 'Coba Gratis Sekarang'}</span>
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                                {!user && (
                                    <Link
                                        href="/masuk"
                                        className="inline-flex h-[50px] items-center justify-center rounded-full border border-[#8B5A2B] bg-white px-7 text-[15px] font-bold text-[#8B5A2B] transition hover:bg-[#8B5A2B] hover:text-white"
                                    >
                                        Masuk Akun
                                    </Link>
                                )}
                            </div>
                        </div>

                        <div className="lg:col-span-6">
                            <div className="overflow-hidden rounded-[24px] border-4 border-white shadow-[0_22px_50px_rgba(35,20,12,0.14)]">
                                <img
                                    src="/images/landing/receipt-thermal-craft.jpg"
                                    alt="Es kopi susu gula aren dan printer struk thermal 58 mm KasirKopi"
                                    className="aspect-[16/10] w-full object-cover"
                                />
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            {/* 9. FOOTER COKLAT KOPI MULTI-KOLOM */}
            <footer className="bg-[#5C3718] text-white">
                <div className="mx-auto max-w-[1220px] px-4 py-14 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
                        <div className="lg:col-span-4">
                            <BrandLogo size={28} textClassName="text-[20px]" inverted />
                            <p className="mt-4 max-w-[320px] text-[13.5px] leading-relaxed text-[#EAD8C5]">
                                Aplikasi kasir (POS) khusus kafe dan kedai kopi Indonesia — cepat di meja bar, dana langsung ke rekening Anda, dan laporan harian selalu jelas.
                            </p>
                        </div>

                        <div className="lg:col-span-2">
                            <h3 className="text-[14.5px] font-bold text-white">KasirKopi</h3>
                            <ul className="mt-3.5 space-y-2.5 text-[13.5px] text-[#E6D2BC]">
                                <li>
                                    <a href="#fitur" className="transition hover:text-white">
                                        Fitur Lengkap
                                    </a>
                                </li>
                                <li>
                                    <a href="#segmen" className="transition hover:text-white">
                                        Untuk Kedai Kopi
                                    </a>
                                </li>
                                <li>
                                    <a href="#ekosistem" className="transition hover:text-white">
                                        Ekosistem
                                    </a>
                                </li>
                                <li>
                                    <a href="#faq" className="transition hover:text-white">
                                        Tanya Jawab
                                    </a>
                                </li>
                            </ul>
                        </div>

                        <div className="lg:col-span-3">
                            <h3 className="text-[14.5px] font-bold text-white">Modul Utama</h3>
                            <ul className="mt-3.5 space-y-2.5 text-[13.5px] text-[#E6D2BC]">
                                <li>
                                    <a href="#modul" onClick={() => setActiveModule('kasir')} className="transition hover:text-white">
                                        Layar Kasir &amp; Keranjang
                                    </a>
                                </li>
                                <li>
                                    <a href="#modul" onClick={() => setActiveModule('struk')} className="transition hover:text-white">
                                        Struk Thermal 58 mm &amp; WhatsApp
                                    </a>
                                </li>
                                <li>
                                    <a href="#modul" onClick={() => setActiveModule('katalog')} className="transition hover:text-white">
                                        Menu, Kategori &amp; Stok Opsional
                                    </a>
                                </li>
                                <li>
                                    <a href="#modul" onClick={() => setActiveModule('toko')} className="transition hover:text-white">
                                        Toko Online, Member &amp; KDS
                                    </a>
                                </li>
                            </ul>
                        </div>

                        <div className="lg:col-span-3">
                            <h3 className="text-[14.5px] font-bold text-white">Mulai Sekarang</h3>
                            <p className="mt-3.5 text-[13.5px] leading-relaxed text-[#E6D2BC]">
                                Paket Pemula gratis selamanya. Siap dipakai di browser HP, tablet, maupun komputer.
                            </p>
                            <div className="mt-4 flex flex-wrap gap-2.5">
                                <Link
                                    href="/daftar"
                                    className="inline-flex h-[40px] items-center rounded-full bg-white px-5 text-[13px] font-extrabold text-[#5C3718] transition hover:bg-[#FDF6EE]"
                                >
                                    Daftar Gratis
                                </Link>
                                <Link
                                    href="/masuk"
                                    className="inline-flex h-[40px] items-center rounded-full border border-white/40 px-5 text-[13px] font-bold text-white transition hover:bg-white/10"
                                >
                                    Masuk
                                </Link>
                            </div>
                        </div>
                    </div>

                    <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/15 pt-6 text-[13px] text-[#DEC7B0] sm:flex-row">
                        <p>Hak Cipta &copy; 2026 KasirKopi. Dirancang untuk kafe dan kedai kopi Indonesia.</p>
                        <p>Web (Fase 1) &middot; Aplikasi Android (Fase 2)</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
