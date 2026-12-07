<div align="center">

# KasirKopi

**Aplikasi Kasir (POS) Modern Khusus Kafe & Kedai Kopi — Cepat di Bawah 30 Detik, Ringan, dan Siap Berkembang dari Web hingga Android Offline-First.**

[![Laravel](https://img.shields.io/badge/Laravel-13-8B5A2B?style=for-the-badge&logo=laravel&logoColor=white)](https://laravel.com)
[![React](https://img.shields.io/badge/React-Inertia.js-6F451E?style=for-the-badge&logo=react&logoColor=white)](https://inertiajs.com)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-9C6735?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![MySQL](https://img.shields.io/badge/MySQL-8.4-5C3718?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com)
[![Phase](https://img.shields.io/badge/Fase_1-MVP_Web-26170F?style=for-the-badge)](#peta-jalan-pengembangan)

</div>

---

## Mengapa KasirKopi?

Sebagian besar aplikasi kasir terlalu rumit untuk kedai kopi skala 1 outlet, lambat saat jam ramai, atau membebani pemilik kafe dengan biaya besar sejak hari pertama.

**KasirKopi** dibangun khusus untuk operasional kedai kopi harian dengan tiga prinsip utama:
1. **Kecepatan Kasir Prioritas Utama** — Layar kasir terbuka kurang dari 2 detik, interaksi keranjang instan di sisi klien, dan satu transaksi selesai dalam waktu kurang dari 30 detik.
2. **Keandalan & Keamanan Data** — Setiap transaksi tersimpan aman terlebih dahulu sebelum struk tampil, dengan salinan snapshot nama dan harga menu agar perubahan harga di masa depan tidak pernah merusak laporan lama.
3. **Satu Fondasi untuk Web & Android** — Dibangun dengan arsitektur UUID sejak hari pertama dan Service layer terpusat di Laravel 13 agar mulus diperluas ke aplikasi Android React Native yang tahan gangguan sinyal (offline queue SQLite) pada Fase 2.

---

## Fitur Utama (Tahap 1 · MVP Web)

### Operasional Kasir (POS)
- **Katalog Cepat & Pencarian Instan:** Filter menu per kategori dengan pencarian langsung tanpa jeda muat ulang.
- **Keranjang Responsif:** Tambah/kurangi jumlah dengan area sentuh besar, catatan khusus per item (misalnya *less sugar* atau *es sedikit*), serta pilihan tipe pesanan **Dine In** atau **Take Away**.
- **Tiga Metode Pembayaran Praktis:**
  - **Tunai:** Input uang diterima dengan tombol nominal cepat dan perhitungan kembalian otomatis.
  - **QRIS Statis:** Menampilkan gambar QRIS outlet yang diunggah Owner dengan konfirmasi manual kasir.
  - **Transfer Bank & E-Wallet:** Mendukung banyak rekening tujuan sekaligus (BCA, SeaBank, DANA, dan lainnya) yang dapat diatur bebas oleh Owner.
- **Struk 58 mm & WhatsApp:** Pratinjau struk rapi dengan angka sejajar (`tabular-nums`), siap cetak ke printer thermal 58 mm lewat browser, serta bagikan struk langsung ke WhatsApp.

### Kendali Penuh Owner
- **Dashboard Owner & Laporan Harian:** Pantau total omzet bersih (tidak menghitung transaksi batal/void), jumlah transaksi, rincian per metode bayar (Tunai, QRIS, Transfer), dan **5 menu terlaris**.
- **Kelola Menu & Kategori:** Tambah, ubah harga bulat Rupiah, kelola kategori, dan aktif/nonaktifkan menu yang sedang habis secara instan.
- **Riwayat Transaksi & Void Aman:** Filter riwayat *Hari Ini*, *Kemarin*, dan *Bulan Ini*. Pembatalan transaksi (**Void**) hanya dapat dilakukan Owner dengan verifikasi password.
- **Manajemen Akun Kasir & Keamanan Login:** Pendaftaran outlet 3 langkah, manajemen akun kasir (termasuk reset password & PIN), proteksi salah password bertingkat 1–5 kali dengan penguncian 5 menit + hitung mundur, serta pemulihan akun melalui kode OTP email.
- **Pengaturan Outlet Lengkap:** Profil kepala struk, pilihan zona waktu tampilan (**WIB / WITA / WIT** dengan penyimpanan UTC), unggah QRIS statis, dan daftar rekening transfer.

---

## Paket Layanan yang Dirancang untuk Bertumbuh

| Paket | Biaya | Pengguna | Fokus Utama |
| :--- | :--- | :--- | :--- |
| **Pemula** | Gratis selamanya | 1 Owner | Kasir POS, Tunai/QRIS/Transfer, Struk 58 mm & WhatsApp, Kelola Menu, Riwayat & Void |
| **Starter** | Rp150.000/bulan *(diskon 10% bulan pertama)* | 1 Owner + 2 Kasir | Laporan harian, Diskon transaksi, Shift kasir, Stok produk opsional, Ekspor/Impor, Link Toko Online & Pesanan Antar |
| **Bisnis** | Rp250.000/bulan *(diskon 15% bulan pertama)* | 1 Owner + 10 Kasir | Laporan lengkap & profit (HPP), Member & Poin pelanggan, Kitchen Display System (KDS), Dukungan prioritas |

---

## Arsitektur & Teknologi

| Lapisan | Teknologi | Peran |
| :--- | :--- | :--- |
| **Backend & API** | Laravel 13 (PHP 8.5) | Web Inertia (Fase 1) sekaligus REST API untuk Android (Fase 2) |
| **Frontend Web** | Inertia.js + React + Tailwind CSS v4 | Antarmuka bertema coklat kopi terang, responsif alami untuk HP, Tablet, dan Desktop |
| **Komponen & Notifikasi** | `lucide-react`, SweetAlert2 | Ikon vektor bersih seragam dan dialog konfirmasi keamanan bertema KasirKopi |
| **Basis Data** | MySQL 8.4 (Primary Key UUID) | Nominal Rupiah disimpan bilangan bulat (`integer`), seluruh waktu disimpan dalam `UTC` |
| **Mobile (Fase 2)** | React Native + SQLite | Kunci PIN 6 digit harian, antrean transaksi saat sinyal putus, dan cetak printer Bluetooth ESC/POS |

---

## Peta Jalan Pengembangan

- **Fase 1 · Tahap 1 (Sedang Berjalan — MVP Web):** Autentikasi & pendaftaran 3 langkah, Dashboard Owner, Kelola Menu & Kategori, Layar Kasir POS, Pembayaran Tunai/QRIS/Transfer, Struk 58 mm & WhatsApp, Riwayat & Void Owner, Laporan Harian, Pengaturan Outlet, dan Kelola Akun Kasir.
- **Fase 2 (Aplikasi Android):** React Native menggunakan API Laravel yang sama, kunci harian PIN 6 digit, antrean transaksi offline SQLite, dan cetak langsung printer thermal Bluetooth.
- **Tahap 2:** Diskon transaksi, impor/ekspor CSV/XML/XLSX, logo struk, stok produk opsional, shift kasir, dan Pusat Bantuan.
- **Tahap 3 & 4:** Harga modal/HPP, member & poin, link toko online (`kasirkopi.com/nama-outlet`) & pesanan antar, sistem langganan otomatis dengan Bot Telegram Admin, serta Kitchen Display System (KDS).

---

## Instalasi Lokal (Pengembangan)

### Prasyarat
- PHP `>= 8.3` & Composer `>= 2.8`
- Node.js `>= 20` & NPM
- MySQL `>= 8.0`

### Langkah Menjalankan

```bash
# 1. Clone repositori
git clone https://github.com/nbagus-setiawan/KasirKopi.git
cd KasirKopi

# 2. Instal dependensi backend & frontend
composer install
npm install

# 3. Salin konfigurasi lingkungan & buat application key
cp .env.example .env
php artisan key:generate
```

Sesuaikan pengaturan database di `.env` (`DB_DATABASE=kasirkopi`, `DB_USERNAME=root`, dan password MySQL lokal Anda), lalu jalankan migrasi non-destruktif dan data uji coba awal:

```bash
# 4. Jalankan migrasi & seeder uji coba awal
php artisan migrate
php artisan db:seed
php artisan storage:link

# 5. Bangun aset frontend & jalankan aplikasi
npm run build
php artisan serve
```

### Akun Uji Coba Default (Hasil Seeder)
- **Owner:** `owner@kafeputak.com` / `password123`
- **Kasir:** `kasir@kafeputak.com` / `password123`

---

## Dokumentasi Proyek

- [KasirKopi-PRD.md](KasirKopi-PRD.md) — Dokumen kebutuhan produk dan alur bisnis lengkap.
- [AGENTS.md](AGENTS.md) — Standar pengembangan, UI/UX, responsivitas, dan keamanan data proyek.
- [todo.md](todo.md) — Daftar pekerjaan terstruktur berdasarkan peran **Owner**, **Kasir**, dan **Admin**.
