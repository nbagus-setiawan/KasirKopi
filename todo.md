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

- [x] **Pendaftaran Outlet 3 Langkah & Keamanan Akun**
  - [x] Halaman Daftar Langkah 1: input nama owner, email unik global, nama outlet, zona waktu (`WIB`/`WITA`/`WIT`), dan alamat outlet
  - [x] Halaman Daftar Langkah 2: buat password dan konfirmasi password (simpan sebagai hash)
  - [x] Halaman Daftar Langkah 3: buat PIN 6 digit dan konfirmasi PIN + pemberitahuan bahwa PIN khusus dipakai di aplikasi Android
  - [x] Halaman Masuk (Login) 2 kolom sesuai desain referensi (email + password)
  - [x] Penghitung salah password 1–5 kali dengan popup SweetAlert2 bertingkat (salah ke-4 tombol Reset Password, salah ke-5 kunci 5 menit + hitung mundur di layar)
  - [x] Alur Lupa/Reset Password memakai kode OTP 6 digit ke email (ditulis ke log aplikasi selama pengembangan lokal)
- [x] **Dashboard Owner & Navigasi Lengkap**
  - [x] Ringkasan hari ini: total omzet bersih (tanpa transaksi batal), jumlah transaksi selesai, rincian metode bayar (Tunai, QRIS, Transfer), dan 5 menu terlaris
  - [x] Daftar transaksi terbaru hari ini
  - [x] Sidebar/navigasi adaptif (Desktop, Tablet, HP) memuat menu Tahap 1 dan menu fitur paket lanjutan (Diskon, Stok, Shift, Member) berikon gembok SVG
  - [x] Popup SweetAlert2 "Fitur terkunci" saat menu bergembok ditekan (menampilkan paket terendah yang mendukung + tombol Lihat Paket & Nanti saja)
- [x] **Kelola Menu & Kategori**
  - [x] Tambah, ubah, dan hapus kategori menu (validasi nama kategori per outlet)
  - [x] Tambah, ubah, dan hapus menu (nama, harga integer Rupiah, kategori, status aktif/nonaktif)
  - [x] Pastikan perubahan harga/hapus menu tidak merusak data transaksi lama
- [x] **Kelola Akun Kasir**
  - [x] Tambah akun kasir baru (nama, email wajib unik global, password, dan PIN 6 digit untuk persiapan Android)
  - [x] Aktifkan / nonaktifkan akun kasir
  - [x] Reset password dan/atau reset PIN 6 digit kasir langsung oleh Owner
- [x] **Pengaturan Outlet**
  - [x] Ubah profil outlet (nama outlet kepala struk, alamat outlet, zona waktu tampilan, teks footer struk)
  - [x] Unggah dan ganti gambar QRIS statis outlet
  - [x] Tambah, ubah, aktifkan, dan hapus banyak rekening transfer bank atau e-wallet (nama bank/e-wallet, nomor rekening, nama pemilik)
  - [x] Tata letak cetak struk thermal 58 mm via browser
- [x] **Riwayat Transaksi & Pembatalan (Void)**
  - [x] Daftar seluruh transaksi outlet dengan filter Hari Ini, Kemarin, dan Bulan Ini + cari nomor invoice
  - [x] Lihat detail transaksi, cetak ulang struk 58 mm, atau bagikan ke WhatsApp
  - [x] Fitur **Void (Batalkan Transaksi)** khusus Owner dengan popup konfirmasi password via SweetAlert2
- [x] **Laporan Harian**
  - [x] Pilih tanggal laporan
  - [x] Total omzet bersih, jumlah transaksi selesai, rincian Tunai, QRIS, dan Transfer, serta 5 menu terlaris
- [ ] **Uji Responsivitas & Kesiapan Kafe Uji Coba**
  - [ ] Uji tampilan langsung di browser HP (`360px+`), Tablet Portrait/Landscape (`768px–1024px`), dan Desktop (`1280px+`)
  - [x] Pastikan tidak ada horizontal scroll, tombol minimal `44px–48px`, dan bebas error console/build

### B. Peta Jalan Owner (Setelah Tahap 1 Selesai)

- [x] `[Tahap 2A]` Aturan diskon (nominal/persen), logo pada struk 58 mm, serta stok produk & pengingat stok menipis (opsional)
- [x] `[Tahap 2B]` Laporan shift kasir (buka/tutup kas & selisih kas)
- [x] `[Tahap 2C]` Ekspor/impor menu & data (CSV, XML, XLSX) serta Pusat Bantuan (FAQ & kirim masukan)
- [ ] `[Fase 2 · Android]` Masuk & buka kunci aplikasi dengan PIN 6 digit, reset PIN via OTP, serta pairing printer thermal Bluetooth (ESC/POS)
- [ ] `[Tahap 3]` Harga modal & laporan profit/HPP (Bisnis), data member & aturan poin (Bisnis), pilih paket langganan (Starter/Bisnis) + transfer kode unik 3 digit + unggah bukti pembayaran, dan chat dengan Admin
- [ ] `[Tahap 4]` Laporan lanjutan (mingguan, bulanan, per kasir, per menu, profit lengkap)

---

## 2. Peran Kasir

### A. Tahap 1 — MVP Web (Fokus Sekarang)

- [x] **Login & Keamanan Akses Kasir**
  - [x] Login memakai email & password yang dibuatkan oleh Owner
  - [x] Penghitung salah password 1–5 kali dengan popup SweetAlert2 bertingkat, kunci 5 menit + hitung mundur, dan reset password via OTP ke email kasir sendiri
  - [x] Pembatasan akses di backend & UI: Kasir dilarang mengakses Kelola Menu/Kategori, Kelola Akun Kasir, Pengaturan Outlet, Laporan Harian penuh, dan Void transaksi
  - [x] Popup fitur terkunci khusus Kasir menampilkan pesan *"Hubungi owner untuk upgrade paket"* dengan tombol *"Mengerti"*
- [x] **Layar Kasir (POS) Super Cepat (< 30 Detik / Transaksi)**
  - [x] Katalog menu aktif dikelompokkan per kategori + kolom pencarian instan di sisi klien
  - [x] Keranjang responsif tanpa loading per klik: tambah/kurangi jumlah, hapus item, dan input catatan per item
  - [x] Pilihan tipe pesanan: `Dine In` atau `Take Away`
  - [x] Tata letak adaptif: panel keranjang berdampingan di Tablet/Desktop, berubah menjadi ringkasan bawah + laci tarik (*slide-up sheet*) di layar HP
- [x] **Pembayaran & Simpan Transaksi**
  - [x] **Tunai:** input uang diterima, tombol pecahan cepat/uang pas, dan hitung kembalian otomatis
  - [x] **QRIS Statis:** tampilkan gambar QRIS outlet + pengingat cek mutasi sebelum tombol konfirmasi ditekan
  - [x] **Transfer:** pilih dari daftar rekening/e-wallet aktif milik outlet, tampilkan nomor & nama pemilik, lalu konfirmasi manual setelah dana masuk
  - [x] Pastikan transaksi tersimpan aman lebih dulu sebelum halaman struk ditampilkan
- [x] **Struk & Bagikan**
  - [x] Tampilkan pratinjau struk rapi setelah transaksi tersimpan (dengan `tabular-nums`)
  - [x] Cetak struk ke printer thermal ukuran 58 mm lewat browser (`@media print`)
  - [x] Bagikan struk lewat WhatsApp (teks rapi / gambar struk)
- [x] **Riwayat Transaksi Sendiri**
  - [x] Lihat daftar transaksi yang dicatat oleh kasir yang bersangkutan (filter Hari Ini, Kemarin, Bulan Ini)
  - [x] Lihat detail & cetak ulang/bagikan struk (tanpa tombol Void)

### B. Peta Jalan Kasir (Setelah Tahap 1 Selesai)

- [x] `[Tahap 2A]` Terapkan diskon transaksi (nominal atau persen) saat pembayaran di layar kasir
- [x] `[Tahap 2B]` Buka/tutup shift kasir dan hitung selisih kas
- [ ] `[Fase 2 · Android]` Kunci harian dengan PIN 6 digit, simpan transaksi ke antrean lokal SQLite saat sinyal putus, sinkronisasi otomatis ke server saat internet kembali, dan cetak langsung ke printer thermal Bluetooth (ESC/POS)
- [ ] `[Tahap 3]` Pilih atau daftarkan member (nama & nomor HP) di kasir dan tukar poin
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

---

## Catatan Aturan Platform Lisensi (Wajib Diterapkan di Fase 2 / Android)

- [ ] **Pembatasan Akses Platform per Jenis Lisensi:**
  - **Bayar Sekali (1 Pemilik · `offline_lifetime`):** Hanya dapat digunakan di **Aplikasi Android** (1 perangkat terdaftar). Akses Web diblokir setelah aplikasi Android Fase 2 siap.
  - **Langganan (1 Pemilik + 10 Kasir · `online_subscription`):** Dapat digunakan di **keduanya (Web & Aplikasi Android)**.
  - *(Catatan sementara Fase 1: Selama aplikasi Android Fase 2 belum dibangun, akses Web untuk lisensi Bayar Sekali sengaja tetap dibuka agar fitur tetap dapat diuji dan digunakan.)*

