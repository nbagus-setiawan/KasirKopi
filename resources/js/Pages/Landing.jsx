import { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowUpRight,
    Check,
    ChevronDown,
    Lock,
    Menu as MenuIcon,
    X,
} from 'lucide-react';
import BrandLogo from '../Components/BrandLogo';

const VALUE_PILLARS = [
    {
        eyebrow: 'Pembayaran Langsung',
        title: 'Dana 100% masuk ke rekening kafe Anda.',
        description:
            'Unggah QRIS statis outlet dan daftarkan rekening bank atau e-wallet milik sendiri. Tidak ada dana ditahan dan 0% potongan per transaksi.',
    },
    {
        eyebrow: 'Kecepatan Layanan',
        title: 'Satu transaksi tuntas di bawah 30 detik.',
        description:
            'Antarmuka layar sentuh yang lega untuk Dine In, Take Away, catatan per gelas, kembalian tunai otomatis, serta struk 58 mm dan WhatsApp.',
    },
    {
        eyebrow: 'Kendali Pemilik',
        title: 'Aman saat operasional dijalankan kasir.',
        description:
            'Pemilik dan kasir memakai akun terpisah. Perubahan menu, laporan omzet penuh, dan pembatalan transaksi hanya dapat dilakukan pemilik.',
    },
];

const PACKAGES = [
    {
        key: 'pemula',
        name: 'Pemula',
        tagline: 'Gratis selamanya untuk kedai kopi yang ingin mulai mencatat penjualan dengan rapi.',
        featured: false,
        users: '1 Pemilik Outlet',
        prices: {
            monthly: { main: 'Rp0', sub: 'Gratis selamanya, tanpa masa percobaan' },
            semiannual: { main: 'Rp0', sub: 'Gratis selamanya, tanpa biaya tersembunyi' },
            annual: { main: 'Rp0', sub: 'Gratis selamanya, tanpa kartu pembayaran' },
        },
        cta: 'Mulai Gratis',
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
        tagline: 'Pilihan terbaik untuk kedai aktif dengan akun kasir, diskon, stok, dan laporan harian.',
        featured: true,
        badge: 'Rekomendasi',
        users: '1 Pemilik + Akun Kasir',
        prices: {
            monthly: { main: 'Rp150.000', unit: '/bln', sub: 'Bulan pertama Rp135.000 (diskon 10%)' },
            semiannual: { main: 'Rp810.000', unit: '/6 bln', sub: 'Setara Rp135.000/bln (hemat 10%)' },
            annual: { main: 'Rp1.440.000', unit: '/thn', sub: 'Setara Rp120.000/bln (hemat 20%)' },
        },
        cta: 'Pilih Paket Starter',
        features: [
            'Seluruh fitur di Paket Pemula',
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
        tagline: 'Untuk kafe ramai dengan tim lebih besar, analisa profit (HPP), member, dan KDS.',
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
            'Laporan mingguan, bulanan, & kinerja kasir',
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
        a: 'Ya. Paket Pemula gratis selamanya tanpa masa percobaan dan tanpa kartu pembayaran. Anda dapat langsung menggunakan layar kasir, mencatat pembayaran tunai, QRIS statis, transfer, serta mencetak struk 58 mm.',
    },
    {
        q: 'Apakah dana QRIS dan transfer pelanggan masuk ke KasirKopi lebih dulu?',
        a: 'Tidak. Anda mengunggah gambar QRIS statis milik outlet sendiri dan memasukkan rekening bank atau e-wallet pilihan kafe Anda. Dana pelanggan langsung masuk ke rekening Anda dengan potongan 0%.',
    },
    {
        q: 'Perangkat apa saja yang dapat dipakai untuk menjalankan KasirKopi?',
        a: 'Saat ini KasirKopi dapat langsung digunakan melalui browser di tablet, HP, maupun komputer. Pada fase berikutnya tersedia aplikasi Android dengan kunci PIN 6 digit, cetak printer Bluetooth, dan pencatatan tetap jalan saat sinyal terganggu.',
    },
    {
        q: 'Apakah saya wajib mengisi stok untuk semua menu?',
        a: 'Tidak wajib. Fitur stok bersifat opsional sehingga Anda bebas membiarkannya nonaktif atau mengaktifkannya hanya pada produk tertentu seperti pastry dan minuman botolan.',
    },
    {
        q: 'Bagaimana keamanan akun saat kedai dijalankan oleh karyawan kasir?',
        a: 'Pemilik dan kasir memakai akun terpisah. Kasir hanya dapat mengakses layar kasir serta riwayat transaksinya sendiri — tidak bisa mengubah menu, melihat laporan penuh, ataupun membatalkan transaksi. Lima kali salah password otomatis mengunci akun selama 5 menit.',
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

    return (
        <div className="min-h-dvh bg-white text-[#1C1410]">
            <Head title="KasirKopi — Sistem Kasir untuk Kedai Kopi Indonesia" />

            {/* Navigasi Atas Minimalis & Presisi */}
            <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-white/90 backdrop-blur-xl">
                <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-8">
                    <Link href="/" className="inline-flex items-center focus:outline-none">
                        <BrandLogo size={26} textClassName="text-[18px]" />
                    </Link>

                    <nav className="hidden items-center gap-8 text-[13.5px] font-medium text-stone-500 md:flex" aria-label="Navigasi Utama">
                        <a href="#keunggulan" className="transition hover:text-[#1C1410]">
                            Keunggulan
                        </a>
                        <a href="#operasional" className="transition hover:text-[#1C1410]">
                            Operasional
                        </a>
                        <a href="#paket" className="transition hover:text-[#1C1410]">
                            Harga Paket
                        </a>
                        <a href="#faq" className="transition hover:text-[#1C1410]">
                            Tanya Jawab
                        </a>
                    </nav>

                    <div className="hidden items-center gap-3 md:flex">
                        {user ? (
                            <Link
                                href={appHref}
                                className="inline-flex h-[40px] items-center gap-1.5 rounded-lg bg-[#1C1410] px-4 text-[13.5px] font-semibold text-white transition hover:bg-[#32241D]"
                            >
                                <span>{user.role === 'owner' ? 'Buka Dashboard' : 'Buka Layar Kasir'}</span>
                                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/masuk"
                                    className="inline-flex h-[40px] items-center px-3 text-[13.5px] font-semibold text-stone-600 transition hover:text-[#1C1410]"
                                >
                                    Masuk
                                </Link>
                                <Link
                                    href="/daftar"
                                    className="inline-flex h-[40px] items-center gap-1.5 rounded-lg bg-[#1C1410] px-4 text-[13.5px] font-semibold text-white transition hover:bg-[#32241D]"
                                >
                                    <span>Mulai Gratis</span>
                                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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
                    <div className="border-t border-stone-200 bg-white px-5 py-4 md:hidden">
                        <div className="flex flex-col space-y-1 text-[14.5px] font-medium text-stone-700">
                            <a href="#keunggulan" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-2.5 hover:bg-stone-50">
                                Keunggulan
                            </a>
                            <a href="#operasional" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-2.5 hover:bg-stone-50">
                                Operasional
                            </a>
                            <a href="#paket" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-2.5 hover:bg-stone-50">
                                Harga Paket
                            </a>
                            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-2.5 hover:bg-stone-50">
                                Tanya Jawab
                            </a>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-stone-100 pt-4">
                            {user ? (
                                <Link
                                    href={appHref}
                                    className="col-span-2 flex h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#1C1410] text-[14px] font-semibold text-white"
                                >
                                    <span>{user.role === 'owner' ? 'Buka Dashboard' : 'Buka Layar Kasir'}</span>
                                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href="/masuk"
                                        className="flex h-[44px] items-center justify-center rounded-lg border border-stone-300 bg-white text-[14px] font-semibold text-[#1C1410]"
                                    >
                                        Masuk
                                    </Link>
                                    <Link
                                        href="/daftar"
                                        className="flex h-[44px] items-center justify-center rounded-lg bg-[#1C1410] text-[14px] font-semibold text-white"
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
                {/* HERO SINEMATIK BERKELAS — Fotografi Penuh Karakter + Tipografi Presisi */}
                <section className="relative overflow-hidden bg-gradient-to-b from-[#FAF7F3] via-white to-white">
                    <div className="mx-auto max-w-[1200px] px-5 pt-12 pb-16 sm:px-8 sm:pt-16 sm:pb-24 lg:pt-20">
                        <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
                            <div className="lg:col-span-8">
                                <p className="text-[12px] font-semibold tracking-[0.14em] text-[#9A6838] uppercase">
                                    KasirKopi · Sistem Kasir Kafe Indonesia
                                </p>
                                <h1 className="mt-4 text-[38px] leading-[1.06] font-extrabold tracking-[-0.035em] text-[#1C1410] sm:text-[54px] lg:text-[62px]">
                                    Kasir kafe yang ringan di meja bar dan jernih di pembukuan.
                                </h1>
                            </div>

                            <div className="lg:col-span-4 lg:pb-1.5">
                                <p className="text-[15.5px] leading-[1.68] text-stone-600">
                                    Terima Tunai, QRIS statis, dan Transfer langsung ke rekening kafe Anda tanpa potongan transaksi. Cetak struk 58 mm atau kirim lewat WhatsApp dalam hitungan detik.
                                </p>
                                <div className="mt-6 flex flex-wrap items-center gap-3">
                                    <Link
                                        href={user ? appHref : '/daftar'}
                                        className="inline-flex h-[46px] items-center justify-center gap-2 rounded-lg bg-[#1C1410] px-5 text-[14px] font-semibold text-white transition hover:bg-[#32241D]"
                                    >
                                        <span>{user ? 'Lanjut ke Aplikasi' : 'Mulai Gratis'}</span>
                                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                    </Link>
                                    <a
                                        href="#paket"
                                        className="inline-flex h-[46px] items-center justify-center rounded-lg border border-stone-300 bg-white px-5 text-[14px] font-semibold text-[#1C1410] transition hover:border-stone-400 hover:bg-stone-50"
                                    >
                                        Lihat Paket
                                    </a>
                                </div>
                            </div>
                        </div>

                        {/* Bingkai Fotografi Sinematik Penuh */}
                        <div className="relative mt-10 overflow-hidden rounded-2xl bg-stone-900 shadow-[0_32px_70px_-24px_rgba(28,20,16,0.28)] sm:mt-14">
                            <img
                                src="/images/landing/hero-barista-pos.jpg"
                                alt="Barista kafe Indonesia menyajikan kopi di meja bar bersama perangkat kasir dan printer struk thermal"
                                className="aspect-[16/10] w-full object-cover object-center sm:aspect-[16/9] lg:aspect-[21/10]"
                            />
                            <div
                                aria-hidden="true"
                                className="absolute inset-0 bg-gradient-to-t from-[#160F0C]/80 via-[#160F0C]/15 to-transparent"
                            />
                            <div className="absolute inset-x-0 bottom-0 grid grid-cols-1 gap-4 p-6 text-white sm:grid-cols-3 sm:p-8 lg:px-10">
                                <div className="border-t border-white/25 pt-3">
                                    <div className="text-[22px] font-bold tracking-tight tabular-nums sm:text-[26px]">
                                        &lt; 30 detik
                                    </div>
                                    <div className="mt-0.5 text-[12.5px] text-stone-200">
                                        Target satu transaksi selesai di kasir
                                    </div>
                                </div>
                                <div className="border-t border-white/25 pt-3">
                                    <div className="text-[22px] font-bold tracking-tight tabular-nums sm:text-[26px]">
                                        0% potongan
                                    </div>
                                    <div className="mt-0.5 text-[12.5px] text-stone-200">
                                        QRIS statis &amp; transfer ke rekening sendiri
                                    </div>
                                </div>
                                <div className="border-t border-white/25 pt-3">
                                    <div className="text-[22px] font-bold tracking-tight tabular-nums sm:text-[26px]">
                                        Web &amp; Android
                                    </div>
                                    <div className="mt-0.5 text-[12.5px] text-stone-200">
                                        Struk thermal 58 mm &amp; bagikan WhatsApp
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* PILAR NILAI BISNIS — Arsitektur Garis Tipis Bersih */}
                <section id="keunggulan" className="border-y border-stone-200/80 bg-[#F8F6F2] py-16 sm:py-24">
                    <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
                        <div className="max-w-[620px]">
                            <p className="text-[12px] font-semibold tracking-[0.14em] text-[#9A6838] uppercase">
                                Logika Bisnis KasirKopi
                            </p>
                            <h2 className="mt-3 text-[28px] leading-[1.15] font-extrabold tracking-[-0.025em] text-[#1C1410] sm:text-[38px]">
                                Dibangun untuk menjaga ritme layanan dan kejelasan kas kedai setiap hari.
                            </h2>
                        </div>

                        <div className="mt-12 grid grid-cols-1 gap-8 border-t border-stone-300/70 pt-10 md:grid-cols-3 md:gap-10">
                            {VALUE_PILLARS.map((item) => (
                                <div key={item.eyebrow}>
                                    <p className="text-[11.5px] font-bold tracking-[0.1em] text-[#9A6838] uppercase">
                                        {item.eyebrow}
                                    </p>
                                    <h3 className="mt-3 text-[19px] leading-snug font-bold tracking-[-0.015em] text-[#1C1410]">
                                        {item.title}
                                    </h3>
                                    <p className="mt-2.5 text-[14.5px] leading-[1.7] text-stone-600">
                                        {item.description}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* CERITA OPERASIONAL — 2 Pasangan Fotografi Bersih & Elegan */}
                <section id="operasional" className="bg-white py-16 sm:py-28">
                    <div className="mx-auto max-w-[1200px] space-y-20 px-5 sm:px-8 lg:space-y-28">
                        {/* Cerita 1: Meja Bar, Pembayaran & Struk 58 mm */}
                        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
                            <div className="lg:col-span-6">
                                <div className="overflow-hidden rounded-2xl bg-stone-100 shadow-[0_24px_60px_-24px_rgba(28,20,16,0.2)]">
                                    <img
                                        src="/images/landing/receipt-thermal-craft.jpg"
                                        alt="Kopi susu gula aren, croissant, dan printer thermal 58 mm di meja kayu kafe"
                                        className="aspect-[4/3] w-full object-cover"
                                    />
                                </div>
                            </div>

                            <div className="lg:col-span-6">
                                <p className="text-[12px] font-semibold tracking-[0.14em] text-[#9A6838] uppercase">
                                    Meja Kasir &amp; Struk
                                </p>
                                <h2 className="mt-3 text-[28px] leading-[1.15] font-extrabold tracking-[-0.025em] text-[#1C1410] sm:text-[36px]">
                                    Dari pilihan menu sampai struk tercetak tanpa hambatan.
                                </h2>
                                <p className="mt-4 text-[15.5px] leading-[1.7] text-stone-600">
                                    Kasir baru langsung paham tanpa pelatihan panjang. Pilih menu per kategori, atur Dine In atau Take Away, tambahkan catatan per gelas, dan pilih metode bayar dalam beberapa sentuhan.
                                </p>

                                <dl className="mt-8 divide-y divide-stone-200 border-t border-stone-200">
                                    <div className="py-4">
                                        <dt className="text-[14.5px] font-bold text-[#1C1410]">
                                            Tunai, QRIS Statis, &amp; Banyak Rekening Transfer
                                        </dt>
                                        <dd className="mt-1 text-[13.5px] leading-relaxed text-stone-600">
                                            Kembalian tunai terhitung otomatis. Rekening bank atau e-wallet bisa lebih dari satu dan dipilih kasir saat menerima pembayaran.
                                        </dd>
                                    </div>
                                    <div className="py-4">
                                        <dt className="text-[14.5px] font-bold text-[#1C1410]">
                                            Cetak Thermal 58 mm &amp; Bagikan ke WhatsApp
                                        </dt>
                                        <dd className="mt-1 text-[13.5px] leading-relaxed text-stone-600">
                                            Data transaksi tersimpan lebih dulu sebelum struk tampil. Lengkap dengan logo outlet dan teks penutup di Paket Starter.
                                        </dd>
                                    </div>
                                    <div className="py-4">
                                        <dt className="text-[14.5px] font-bold text-[#1C1410]">
                                            Stok Produk Opsional
                                        </dt>
                                        <dd className="mt-1 text-[13.5px] leading-relaxed text-stone-600">
                                            Nyalakan pantauan stok hanya pada produk yang Anda inginkan. Pengingat muncul otomatis saat persediaan menipis.
                                        </dd>
                                    </div>
                                </dl>
                            </div>
                        </div>

                        {/* Cerita 2: Kendali Pemilik & Pertumbuhan */}
                        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
                            <div className="order-2 lg:order-1 lg:col-span-6">
                                <p className="text-[12px] font-semibold tracking-[0.14em] text-[#9A6838] uppercase">
                                    Laporan &amp; Pertumbuhan
                                </p>
                                <h2 className="mt-3 text-[28px] leading-[1.15] font-extrabold tracking-[-0.025em] text-[#1C1410] sm:text-[36px]">
                                    Pantau omzet dengan tenang, siap berkembang ke tahap berikutnya.
                                </h2>
                                <p className="mt-4 text-[15.5px] leading-[1.7] text-stone-600">
                                    Semua angka harian terangkum jernih — mulai dari porsi metode pembayaran hingga 5 menu terlaris — sementara perubahan harga menu tidak pernah mengubah riwayat laporan lama.
                                </p>

                                <dl className="mt-8 divide-y divide-stone-200 border-t border-stone-200">
                                    <div className="py-4">
                                        <dt className="text-[14.5px] font-bold text-[#1C1410]">
                                            Hak Akses Pemilik &amp; Kasir Terpisah
                                        </dt>
                                        <dd className="mt-1 text-[13.5px] leading-relaxed text-stone-600">
                                            Pembatalan transaksi (void) hanya dapat dilakukan pemilik dengan konfirmasi password, lengkap dengan catatan alasan.
                                        </dd>
                                    </div>
                                    <div className="py-4">
                                        <dt className="text-[14.5px] font-bold text-[#1C1410]">
                                            Satu Sistem dari Kedai Baru hingga Ramai
                                        </dt>
                                        <dd className="mt-1 text-[13.5px] leading-relaxed text-stone-600">
                                            Shift kasir, impor/ekspor data, link toko online pesan antar, member &amp; poin, laporan profit (HPP), hingga KDS tersedia sesuai paket.
                                        </dd>
                                    </div>
                                    <div className="py-4">
                                        <dt className="text-[14.5px] font-bold text-[#1C1410]">
                                            Web Hari Ini, Aplikasi Android Berikutnya
                                        </dt>
                                        <dd className="mt-1 text-[13.5px] leading-relaxed text-stone-600">
                                            Langsung pakai lewat browser di perangkat yang sudah ada, dan siap terhubung ke aplikasi Android dengan PIN 6 digit yang tahan gangguan sinyal.
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            <div className="order-1 lg:order-2 lg:col-span-6">
                                <div className="overflow-hidden rounded-2xl bg-stone-100 shadow-[0_24px_60px_-24px_rgba(28,20,16,0.2)]">
                                    <img
                                        src="/images/landing/owner-tablet-cafe.jpg"
                                        alt="Pemilik kafe memantau laporan harian kedai kopi melalui tablet"
                                        className="aspect-[16/10] w-full object-cover"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* HARGA PAKET ELEGAN (BAGIAN 8 PRD) */}
                <section id="paket" className="border-y border-stone-200/80 bg-[#F8F6F2] py-16 sm:py-24">
                    <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
                        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
                            <div className="max-w-[560px]">
                                <p className="text-[12px] font-semibold tracking-[0.14em] text-[#9A6838] uppercase">
                                    Harga Paket
                                </p>
                                <h2 className="mt-3 text-[28px] leading-[1.15] font-extrabold tracking-[-0.025em] text-[#1C1410] sm:text-[38px]">
                                    Mulai gratis selamanya, tingkatkan sesuai skala kedai.
                                </h2>
                                <p className="mt-3 text-[15px] text-stone-600">
                                    Bebas dipakai lewat web maupun aplikasi Android tanpa batasan jumlah transaksi.
                                </p>
                            </div>

                            <div className="inline-flex rounded-lg border border-stone-200 bg-white p-1 text-[13px] font-semibold">
                                {[
                                    { key: 'monthly', label: 'Bulanan' },
                                    { key: 'semiannual', label: '6 Bulan (-10%)' },
                                    { key: 'annual', label: '12 Bulan (-20%)' },
                                ].map((opt) => (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        onClick={() => setBillingCycle(opt.key)}
                                        className={`compact-control rounded-md px-3.5 py-2 transition ${
                                            billingCycle === opt.key
                                                ? 'bg-[#1C1410] text-white'
                                                : 'text-stone-600 hover:text-[#1C1410]'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
                            {PACKAGES.map((pkg) => {
                                const priceInfo = pkg.prices[billingCycle];
                                return (
                                    <div
                                        key={pkg.key}
                                        className={`flex flex-col justify-between rounded-2xl bg-white p-7 sm:p-8 ${
                                            pkg.featured
                                                ? 'border border-[#1C1410] shadow-[0_24px_60px_-24px_rgba(28,20,16,0.2)] ring-1 ring-[#1C1410]/10'
                                                : 'border border-stone-200/90'
                                        }`}
                                    >
                                        <div>
                                            <div className="flex items-center justify-between gap-2">
                                                <h3 className="text-[20px] font-bold tracking-tight text-[#1C1410]">
                                                    {pkg.name}
                                                </h3>
                                                {pkg.badge && (
                                                    <span className="rounded-md bg-[#F5EDE4] px-2.5 py-1 text-[11px] font-semibold text-[#8B5A2B]">
                                                        {pkg.badge}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-2.5 text-[13.5px] leading-relaxed text-stone-600">
                                                {pkg.tagline}
                                            </p>

                                            <div className="mt-6 border-y border-stone-100 py-6">
                                                <div className="flex items-baseline gap-1">
                                                    <span className="text-[34px] leading-none font-extrabold tracking-[-0.03em] tabular-nums text-[#1C1410]">
                                                        {priceInfo.main}
                                                    </span>
                                                    {priceInfo.unit && (
                                                        <span className="text-[13.5px] font-medium text-stone-500">
                                                            {priceInfo.unit}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="mt-2 text-[12.5px] font-medium text-[#9A6838]">
                                                    {priceInfo.sub}
                                                </p>
                                                <p className="mt-1 text-[12px] font-medium text-stone-500">
                                                    {pkg.users}
                                                </p>
                                            </div>

                                            <ul className="mt-6 space-y-3 text-[13.5px] text-stone-700">
                                                {pkg.features.map((feat) => (
                                                    <li key={feat} className="flex items-start gap-2.5">
                                                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6838]" aria-hidden="true" />
                                                        <span>{feat}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>

                                        <Link
                                            href={user ? appHref : '/daftar'}
                                            className={`mt-8 flex h-[44px] w-full items-center justify-center rounded-lg text-[14px] font-semibold transition ${
                                                pkg.featured
                                                    ? 'bg-[#1C1410] text-white hover:bg-[#32241D]'
                                                    : 'border border-stone-300 bg-white text-[#1C1410] hover:border-stone-400 hover:bg-stone-50'
                                            }`}
                                        >
                                            {pkg.cta}
                                        </Link>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="mt-10 text-center">
                            <button
                                type="button"
                                onClick={() => setShowComparison((prev) => !prev)}
                                className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-stone-700 underline decoration-stone-300 underline-offset-8 transition hover:text-[#1C1410] hover:decoration-[#1C1410]"
                            >
                                <span>
                                    {showComparison ? 'Sembunyikan perbandingan fitur' : 'Lihat perbandingan fitur lengkap'}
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
                                className="mt-8 overflow-x-auto rounded-2xl border border-stone-200 bg-white"
                            >
                                <table className="w-full min-w-[620px] border-collapse text-left text-[13.5px]">
                                    <thead>
                                        <tr className="border-b border-stone-200 text-[12px] font-semibold tracking-wider text-stone-500 uppercase">
                                            <th className="px-6 py-4">Fitur</th>
                                            <th className="px-4 py-4 text-center">Pemula</th>
                                            <th className="px-4 py-4 text-center text-[#1C1410]">Starter</th>
                                            <th className="px-4 py-4 text-center">Bisnis</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-stone-100">
                                        {COMPARISON_ROWS.map((row) => (
                                            <tr key={row.feature}>
                                                <td className="px-6 py-3.5 font-medium text-stone-800">{row.feature}</td>
                                                {['pemula', 'starter', 'bisnis'].map((tier) => (
                                                    <td key={tier} className="px-4 py-3.5 text-center">
                                                        {row[tier] ? (
                                                            <Check className="mx-auto h-4 w-4 text-[#1C1410]" aria-label="Termasuk" />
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

                {/* TANYA JAWAB BERSIH */}
                <section id="faq" className="bg-white py-16 sm:py-24">
                    <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-10 px-5 sm:px-8 lg:grid-cols-12">
                        <div className="lg:col-span-4">
                            <p className="text-[12px] font-semibold tracking-[0.14em] text-[#9A6838] uppercase">
                                Tanya Jawab
                            </p>
                            <h2 className="mt-3 text-[28px] leading-[1.15] font-extrabold tracking-[-0.025em] text-[#1C1410] sm:text-[32px]">
                                Pertanyaan umum sebelum memulai.
                            </h2>
                            <p className="mt-3 text-[14.5px] leading-relaxed text-stone-600">
                                Anda dapat langsung mencoba Paket Pemula secara gratis tanpa komitmen apa pun.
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
                                            <span className="text-[15.5px] font-semibold text-[#1C1410]">{item.q}</span>
                                            <ChevronDown
                                                className={`h-5 w-5 shrink-0 text-stone-400 transition-transform duration-150 ${
                                                    isOpen ? 'rotate-180 text-[#1C1410]' : ''
                                                }`}
                                                aria-hidden="true"
                                            />
                                        </button>
                                        {isOpen && (
                                            <p className="pb-6 pr-8 text-[14.5px] leading-[1.7] text-stone-600">
                                                {item.a}
                                            </p>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* AJAKAN PENUTUP BERSIH & ELEGAN */}
                <section className="border-t border-stone-200/80 bg-[#1C1410] py-16 text-white sm:py-20">
                    <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-8 px-5 sm:px-8 lg:flex-row lg:items-center">
                        <div className="max-w-[580px]">
                            <p className="text-[12px] font-semibold tracking-[0.14em] text-[#D7A36B] uppercase">
                                Siap Digunakan Hari Ini
                            </p>
                            <h2 className="mt-3 text-[28px] leading-[1.15] font-extrabold tracking-[-0.025em] sm:text-[36px]">
                                Mulai rapikan operasional kasir kedai kopi Anda sekarang.
                            </h2>
                            <p className="mt-3 text-[15px] leading-relaxed text-stone-300">
                                Daftar outlet Anda dalam 3 langkah singkat dan mulai gratis selamanya di Paket Pemula.
                            </p>
                        </div>

                        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                            <Link
                                href={user ? appHref : '/daftar'}
                                className="inline-flex h-[48px] items-center justify-center gap-2 rounded-lg bg-white px-6 text-[14.5px] font-semibold text-[#1C1410] transition hover:bg-stone-100"
                            >
                                <span>{user ? 'Buka Aplikasi' : 'Daftar Outlet Gratis'}</span>
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                            {!user && (
                                <Link
                                    href="/masuk"
                                    className="inline-flex h-[48px] items-center justify-center rounded-lg border border-white/25 px-6 text-[14.5px] font-semibold text-white transition hover:bg-white/10"
                                >
                                    Masuk
                                </Link>
                            )}
                        </div>
                    </div>
                </section>
            </main>

            {/* Footer Ringkas & Rapi */}
            <footer className="bg-white py-10">
                <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8">
                    <div>
                        <BrandLogo size={23} textClassName="text-[16.5px]" />
                        <p className="mt-2 text-[13px] text-stone-500">
                            Sistem kasir khusus kafe dan kedai kopi Indonesia.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-6 text-[13px] font-medium text-stone-600">
                        <a href="#keunggulan" className="hover:text-[#1C1410]">
                            Keunggulan
                        </a>
                        <a href="#operasional" className="hover:text-[#1C1410]">
                            Operasional
                        </a>
                        <a href="#paket" className="hover:text-[#1C1410]">
                            Harga Paket
                        </a>
                        <Link href="/masuk" className="hover:text-[#1C1410]">
                            Masuk
                        </Link>
                        <Link href="/daftar" className="font-semibold text-[#1C1410] hover:underline">
                            Mulai Gratis
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
