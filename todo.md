# Daftar Tugas (TODO) Pengembangan KasirKopi

Dokumen ini membagi seluruh tugas pengembangan berdasarkan 3 peran pengguna (**Owner**, **Kasir**, dan **Admin**) sesuai `KasirKopi-PRD.md` dan `AGENTS.md`.

**Aturan Fokus Pengerjaan:**
- **Sekarang (Fase 1 · Tahap 1 MVP Web):** Fokus menyelesaikan seluruh checklist berlabel `[Tahap 1 · Web]` untuk **Owner** dan **Kasir**.
- **Belum Dikerjakan Sekarang:** Checklist `[Fase 2 · Android]` dan `[Tahap 2 / 3 / 4]` hanya dicatat sebagai peta jalan agar arsitektur siap sejak awal (UUID, Service layer, hash PIN) dan tidak dikerjakan sebelum Tahap 1 selesai diuji.

---

## Persiapan Fondasi Bersama (Fase 1 · Tahap 1 Web)

- [x] **Inisialisasi Proyek & Lingkungan**
  - [x] Setup Laravel 13, Inertia.js, React, Tailwind CSS, SweetAlert2, dan `lucide-react`
  - [x] Konfigurasi koneksi MySQL (`kasirkopi`, user `root`) dan file `.env` (jangan di-commit ke Git)
  - [x] Buat global CSS anti-zoom teks (`html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; font-size: 16px; }`) dan font `Plus Jakarta Sans` dengan `tabular-nums`
  - [x] Buat helper format Rupiah (`Rp18.000`, integer bulat) dan helper konversi waktu UTC ke zona waktu outlet (`WIB`/`WITA`/`WIT`)
- [ ] **Skema Database Non-Destruktif (Semua Primary Key UUID)**
  - [x] Migrasi tabel `outlets`, `outlet_payment_accounts`, `users`, `otp_codes`, `categories`, `menus`, `transactions`, `transaction_items`
  - [x] Pastikan `transaction_items` menyalin nama menu & harga satuan saat transaksi dibuat
  - [x] Buat seeder data uji coba awal (1 outlet, 1 akun Owner, 1 akun Kasir, kategori, dan menu contoh)
  - [ ] Jalankan `php artisan migrate` dan `php artisan db:seed` setelah MySQL lokal dinyalakan
- [x] **Arsitektur Backend & Otorisasi**
  - [x] Pisahkan logika bisnis ke Service/Action class agar siap dipakai ulang oleh API Android di Fase 2
  - [x] Middleware & Policy pembeda peran (`owner` vs `kasir`) di sisi backend
  - [x] Standar pesan tampilan Bahasa Indonesia profesional tanpa istilah teknis internal dan tanpa emoji

---

## 1. Peran Owner

### A. Tahap 1 — MVP Web (Fokus Sekarang)

- [ ] **Pendaftaran Outlet 3 Langkah & Keamanan Akun**
  - [ ] Halaman Daftar Langkah 1: input nama owner, email unik global, nama outlet, zona waktu (`WIB`/`WITA`/`WIT`), dan alamat outlet
  - [ ] Halaman Daftar Langkah 2: buat password dan konfirmasi password (simpan sebagai hash)
  - [ ] Halaman Daftar Langkah 3: buat PIN 6 digit dan konfirmasi PIN + pemberitahuan bahwa PIN khusus dipakai di aplikasi Android
  - [ ] Halaman Masuk (Login) 2 kolom sesuai desain referensi (email + password)
  - [ ] Penghitung salah password 1–5 kali dengan popup SweetAlert2 bertingkat (salah ke-4 tombol Reset Password, salah ke-5 kunci 5 menit + hitung mundur di layar)
  - [ ] Alur Lupa/Reset Password memakai kode OTP 6 digit ke email (ditulis ke log aplikasi selama pengembangan lokal)
- [ ] **Dashboard Owner & Navigasi Lengkap**
  - [ ] Ringkasan hari ini: total omzet bersih (tanpa transaksi batal), jumlah transaksi selesai, rincian metode bayar (Tunai, QRIS, Transfer), grafik jam operasional, dan 5 menu terlaris
  - [ ] Daftar transaksi terbaru hari ini
  - [ ] Sidebar/navigasi adaptif (Desktop, Tablet, HP) memuat menu Tahap 1 dan menu fitur paket lanjutan (Diskon, Stok, Shift, Toko Online, Member) berikon gembok SVG
  - [ ] Popup SweetAlert2 "Fitur terkunci" saat menu bergembok ditekan (menampilkan paket terendah yang mendukung + tombol Lihat Paket & Nanti saja)
- [ ] **Kelola Menu & Kategori**
  - [ ] Tambah, ubah, dan hapus kategori menu (validasi nama kategori per outlet)
  - [ ] Tambah, ubah, dan hapus menu (nama, harga integer Rupiah, kategori, status aktif/nonaktif)
  - [ ] Pastikan perubahan harga/hapus menu tidak merusak data transaksi lama
- [ ] **Kelola Akun Kasir**
  - [ ] Tambah akun kasir baru (nama, email wajib unik global, password, dan PIN 6 digit untuk persiapan Android)
  - [ ] Aktifkan / nonaktifkan akun kasir
  - [ ] Reset password dan/atau reset PIN 6 digit kasir langsung oleh Owner
- [ ] **Pengaturan Outlet**
  - [ ] Ubah profil outlet (nama outlet kepala struk, alamat outlet, zona waktu tampilan, teks footer struk)
  - [ ] Unggah dan ganti gambar QRIS statis outlet
  - [ ] Tambah, ubah, aktifkan, dan hapus banyak rekening transfer bank atau e-wallet (nama bank/e-wallet, nomor rekening, nama pemilik)
  - [ ] Tata letak cetak struk thermal 58 mm via browser
- [ ] **Riwayat Transaksi & Pembatalan (Void)**
  - [ ] Daftar seluruh transaksi outlet dengan filter Hari Ini, Kemarin, dan Bulan Ini + cari nomor invoice
  - [ ] Lihat detail transaksi, cetak ulang struk 58 mm, atau bagikan ke WhatsApp
  - [ ] Fitur **Void (Batalkan Transaksi)** khusus Owner dengan popup konfirmasi password via SweetAlert2
- [ ] **Laporan Harian**
  - [ ] Pilih tanggal laporan
  - [ ] Total omzet bersih, jumlah transaksi selesai, rincian Tunai, QRIS, dan Transfer, serta 5 menu terlaris
- [ ] **Uji Responsivitas & Kesiapan Kafe Uji Coba**
  - [ ] Uji tampilan di HP (`360px+`), Tablet Portrait/Landscape (`768px–1024px`), dan Desktop (`1280px+`)
  - [ ] Pastikan tidak ada horizontal scroll, tombol minimal `44px–48px`, dan bebas error console/build

### B. Peta Jalan Owner (Setelah Tahap 1 Selesai)

- [ ] `[Fase 2 · Android]` Masuk & buka kunci aplikasi dengan PIN 6 digit, reset PIN via OTP, serta pairing printer thermal Bluetooth (ESC/POS)
- [ ] `[Tahap 2]` Aturan diskon (nominal/persen), ekspor/impor menu & data (CSV, XML, XLSX), logo pada struk, stok produk & pengingat stok menipis (opsional), Pusat Bantuan (FAQ & kirim masukan), backup cloud satu arah, dan laporan shift kasir
- [ ] `[Tahap 3]` Harga modal & laporan profit/HPP (Bisnis), data member & aturan poin (Bisnis), link toko online (`kasirkopi.com/nama-outlet`) dengan validasi nama cadangan sistem, pengaturan tarif ongkir & biaya order, pilih paket langganan (Starter/Bisnis) + transfer kode unik 3 digit + unggah bukti pembayaran, dan chat dengan Admin
- [ ] `[Tahap 4]` Laporan lanjutan (mingguan, bulanan, per kasir, per menu, profit lengkap) dan penyesuaian lanjutan pesanan antar

---

## 2. Peran Kasir

### A. Tahap 1 — MVP Web (Fokus Sekarang)

- [ ] **Login & Keamanan Akses Kasir**
  - [ ] Login memakai email & password yang dibuatkan oleh Owner
  - [ ] Penghitung salah password 1–5 kali dengan popup SweetAlert2 bertingkat, kunci 5 menit + hitung mundur, dan reset password via OTP ke email kasir sendiri
  - [ ] Pembatasan akses di backend & UI: Kasir dilarang mengakses Kelola Menu/Kategori, Kelola Akun Kasir, Pengaturan Outlet, Laporan Harian penuh, dan Void transaksi
  - [ ] Popup fitur terkunci khusus Kasir menampilkan pesan *"Hubungi owner untuk upgrade paket"* dengan tombol *"Mengerti"*
- [ ] **Layar Kasir (POS) Super Cepat (< 30 Detik / Transaksi)**
  - [ ] Katalog menu aktif dikelompokkan per kategori + kolom pencarian instan di sisi klien
  - [ ] Keranjang responsif tanpa loading per klik: tambah/kurangi jumlah, hapus item, dan input catatan per item
  - [ ] Pilihan tipe pesanan: `Dine In` atau `Take Away`
  - [ ] Tata letak adaptif: panel keranjang berdampingan di Tablet/Desktop, berubah menjadi ringkasan bawah + laci tarik (*slide-up sheet*) di layar HP
- [ ] **Pembayaran & Simpan Transaksi**
  - [ ] **Tunai:** input uang diterima, tombol pecahan cepat/uang pas, dan hitung kembalian otomatis
  - [ ] **QRIS Statis:** tampilkan gambar QRIS outlet + pengingat cek mutasi sebelum tombol konfirmasi ditekan
  - [ ] **Transfer:** pilih dari daftar rekening/e-wallet aktif milik outlet, tampilkan nomor & nama pemilik, lalu konfirmasi manual setelah dana masuk
  - [ ] Pastikan transaksi tersimpan aman lebih dulu sebelum halaman struk ditampilkan
- [ ] **Struk & Bagikan**
  - [ ] Tampilkan pratinjau struk rapi setelah transaksi tersimpan (dengan `tabular-nums`)
  - [ ] Cetak struk ke printer thermal ukuran 58 mm lewat browser (`@media print`)
  - [ ] Bagikan struk lewat WhatsApp (teks rapi / gambar struk)
- [ ] **Riwayat Transaksi Sendiri**
  - [ ] Lihat daftar transaksi yang dicatat oleh kasir yang bersangkutan (filter Hari Ini, Kemarin, Bulan Ini)
  - [ ] Lihat detail & cetak ulang/bagikan struk (tanpa tombol Void)

### B. Peta Jalan Kasir (Setelah Tahap 1 Selesai)

- [ ] `[Fase 2 · Android]` Kunci harian dengan PIN 6 digit, simpan transaksi ke antrean lokal SQLite saat sinyal putus, sinkronisasi otomatis ke server saat internet kembali, dan cetak langsung ke printer thermal Bluetooth (ESC/POS)
- [ ] `[Tahap 2]` Terapkan diskon transaksi saat pembayaran serta buka/tutup shift kasir dan hitung selisih kas
- [ ] `[Tahap 3]` Pilih atau daftarkan member (nama & nomor HP) di kasir, tukar poin, serta terima dan proses pesanan antar dari link toko online (`Diterima` -> `Diproses` -> `Diantar` -> `Selesai`)
- [ ] `[Tahap 4]` Tampilan Kitchen Display System (KDS) untuk antrean dapur/barista

---

## 3. Peran Admin (Pengelola KasirKopi)

> **Catatan Ruang Lingkup PRD:** Peran Admin **tidak tersedia di Web** dan **tidak dikerjakan pada Tahap 1**. Seluruh fitur Admin baru dibangun pada **Tahap 3** untuk aplikasi Android (menggunakan aplikasi Android yang sama dengan menu khusus Admin).

- [ ] `[Tahap 3 · Akun & Privasi]`
  - [ ] Pembuatan akun Admin langsung oleh pengembang (bukan lewat pendaftaran publik)
  - [ ] Login email & password di aplikasi Android
  - [ ] Terapkan pembatasan privasi data di API: Admin dilarang melihat menu, transaksi, laporan, pelanggan, dan stok milik outlet; Admin hanya mengakses data langganan, tagihan, bukti transfer, dan chat
- [ ] `[Tahap 3 · Dashboard Admin]`
  - [ ] Tampilkan total owner, jumlah owner per paket (Pemula/Starter/Bisnis), daftar paket yang akan habis masa berlakunya, dan daftar pembayaran menunggu konfirmasi
- [ ] `[Tahap 3 · Konfirmasi Pembayaran Paket & Telegram]`
  - [ ] Integrasi Bot Telegram Webhook (diamankan secret token & verifikasi akun Telegram Admin terdaftar)
  - [ ] Kirim pesan notifikasi ke Telegram Admin berisi nama outlet, nama owner, paket, nominal unik, waktu, foto bukti transfer, serta tombol **Konfirmasi** dan **Tolak**
  - [ ] Proses **Konfirmasi** (idempoten, hanya bisa 1x per tagihan): aktifkan paket, hitung masa berlaku, kirim email & notifikasi berhasil ke owner, catat log siapa & kapan
  - [ ] Proses **Tolak**: isi/pilih alasan penolakan, kirim email berisi alasan ke owner agar bisa unggah ulang bukti, catat log
  - [ ] Layar cadangan di aplikasi Android Admin untuk melihat daftar bukti transfer lalu mengonfirmasi atau menolak jika Telegram bermasalah
- [ ] `[Tahap 3 · Dukungan & Chat]`
  - [ ] Balas chat dari Owner paket Starter dan Bisnis lewat aplikasi Android (dengan penanda prioritas untuk paket Bisnis)
  - [ ] Terima masukan dari formulir Pusat Bantuan yang diteruskan otomatis ke email Admin
