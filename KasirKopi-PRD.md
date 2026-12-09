# PRD KasirKopi: MVP Aplikasi Kasir (POS) Kafe

Versi 0.2 · 6 Desember 2026 · Pembuat: solo developer · Target MVP: ±10 hari

## 1. Ringkasan

KasirKopi adalah aplikasi kasir untuk kafe 1 outlet, tersedia di web dan aplikasi Android. Fokus MVP: kasir bisa menerima pesanan, menerima pembayaran tunai, QRIS statis, dan transfer, mencetak/mengirim struk, dan melihat laporan harian. Versi web membutuhkan internet. Aplikasi Android (Fase 2) tahan gangguan sinyal: transaksi diantre dan dikirim ke server saat internet kembali.

**Strategi rilis: web dulu, lalu APK.**

- **Fase 1 (sekarang):** versi web KasirKopi dengan Laravel 13 dan MySQL, dipakai owner dan kasir lewat browser (tablet, HP, atau PC). Login dengan email dan password.
- **Fase 2 (setelah web production):** aplikasi Android React Native. Laravel yang sama menyediakan API untuk aplikasi, jadi satu backend punya dua pintu masuk: web dan API. PIN 6 digit dan antrean transaksi saat sinyal putus baru hadir di fase ini.
- Versi web membutuhkan internet. OTP email memakai SMTP saat web sudah production; selama pengembangan, email cukup ditulis ke log.

Model bisnis: tiga paket, yaitu Pemula (gratis), Starter, dan Bisnis (bulanan). Penagihan otomatis dan penguncian fitur per paket dibangun bersama pengaturan paket di Tahap 3; selama uji coba MVP semua fitur Tahap 1 terbuka.

## 2. Tujuan dan Bukan Tujuan

**Tujuan MVP**

- Satu kafe nyata bisa memakai aplikasi ini untuk operasional harian selama minimal 3 hari tanpa kendala besar.
- Satu transaksi selesai (pilih menu sampai bayar) dalam waktu kurang dari 30 detik.
- Data transaksi tersimpan aman dan tidak hilang.

**Bukan tujuan MVP**

- QRIS dinamis dan payment gateway
- Integrasi GoFood/GrabFood/ShopeeFood (tidak dipakai; diganti pesanan antar lewat link toko online)
- Stok produk, harga modal, dan HPP
- Kitchen Display System (KDS)
- Poin pelanggan dan membership
- Multi-outlet, link toko online, dan pesanan antar (Tahap 3)
- Penagihan otomatis, penguncian fitur per paket, dan role Admin (Tahap 3)

## 3. Target Pengguna

- **Owner kafe** (1 outlet): mengatur menu dan harga, melihat omzet harian.
- **Kasir/karyawan**: mencatat pesanan dan menerima pembayaran, biasanya memakai tablet Android.

* **Admin (pengelola KasirKopi)**: memantau dashboard total owner, membalas chat owner, dan mengonfirmasi pembayaran paket. Hanya di aplikasi Android.

Perangkat target: browser di tablet, HP, atau PC (Fase 1), dan tablet atau HP Android 8 ke atas (Fase 2).

## 4. Ruang Lingkup MVP (Wajib)

### 4.1 Kasir

- Daftar menu per kategori, pencarian menu.
- Keranjang: tambah/kurangi jumlah, catatan per item.
- Tipe pesanan: dine in atau take away.
- Diskon (nominal atau persen) pada total: dibangun di Tahap 2, paket Starter.

### 4.2 Pembayaran

- **Tunai:** input uang diterima, hitung kembalian otomatis.
- **QRIS statis:** tampilkan gambar QRIS outlet (diunggah owner), kasir mengonfirmasi manual setelah memeriksa notifikasi di HP/aplikasi bank. Transaksi dicatat dengan metode "QRIS".
- **Transfer:** pelanggan membayar lewat transfer bank atau e-wallet. Owner bebas mengisi bank atau e-wallet apa pun di Pengaturan (nama bank/e-wallet, nomor, dan nama pemilik), dan boleh lebih dari satu. Kasir memilih tujuan yang dipakai pelanggan, menampilkannya, lalu mengonfirmasi manual setelah dana masuk. Transaksi dicatat dengan metode "Transfer".
- **Kasbon / Hutang Pelanggan:** kasir mencatat pesanan pelanggan yang belum melunasi pembayaran (nama pelanggan wajib, nomor HP/WA opsional, DP/bayar sebagian opsional, tanggal jatuh tempo & catatan opsional). Transaksi tercatat dengan status "Belum Lunas" sehingga tidak langsung dihitung ke omzet kas masuk sebelum dilunasi. Pelunasan dapat dicatat dari Riwayat Transaksi (pilih metode Tunai, QRIS, atau Transfer).

### 4.3 Struk

- Tampilan struk di layar.
- Bagikan struk lewat WhatsApp/aplikasi lain (share teks atau gambar).
- Printer thermal ukuran 58 mm. Versi web: cetak lewat browser dengan tata letak struk 58 mm. Aplikasi React Native (Fase 2): cetak langsung ke printer thermal Bluetooth (ESC/POS) yang dipasangkan owner di Pengaturan.

### 4.4 Riwayat transaksi

- Daftar transaksi hari ini dengan nomor invoice, item, total, metode bayar, dan waktu.
- Filter: hari ini, kemarin, 7 hari terakhir, bulan ini, bulan lalu, dan kustom (rentang tanggal), serta pencarian nomor invoice atau nama pelanggan.
- Pelunasan transaksi kasbon (belum lunas -> lunas via Tunai, QRIS, atau Transfer).
- Batalkan transaksi (void): hanya owner, dengan konfirmasi password di web atau PIN di aplikasi Android.

### 4.5 Kelola menu (owner)

- Tambah, ubah, hapus menu: nama, harga, kategori, status aktif/nonaktif.
- Kelola kategori.

### 4.6 Laporan harian

- Total omzet, jumlah transaksi, rincian per metode bayar (tunai, QRIS, transfer).
- 5 menu terlaris.

### 4.7 Akun dan keamanan

- Pendaftaran (butuh internet): alamat email (contoh: nama@gmail.com), nama owner, alamat outlet, password, dan PIN 6 digit, dalam 3 langkah: lengkapi data, buat password, buat PIN. Di web, langkah PIN menampilkan pemberitahuan bahwa PIN hanya dipakai di aplikasi Android; owner membuat dan mengatur akun kasir (nama, alamat email yang wajib diisi, password, dan PIN). Tiga peran: Admin (pengelola KasirKopi), Owner, dan Kasir.
- Login dengan alamat email dan password (web). Di aplikasi React Native, setelah login aplikasi dibuka dengan PIN 6 digit. Kasir tidak bisa mengubah menu atau membatalkan transaksi.

### 4.8 Offline

- Aplikasi Android (Fase 2) tahan gangguan sinyal: jika internet putus, transaksi tetap bisa dicatat dan disimpan sementara di perangkat (antrean), lalu otomatis dikirim dan ditulis ke database server begitu internet kembali. Server tetap menjadi sumber data utama. Versi web full online dan tidak punya fitur ini.
- Sinkronisasi dan backup ke server dibangun bertahap (lihat bagian 9).

## 5. Kebutuhan Non-Fungsional

- **Kecepatan:** layar kasir terbuka kurang dari 2 detik, tambah item ke keranjang terasa instan.
- **Keandalan:** transaksi disimpan (ke server di web, ke database lokal di aplikasi Android) sebelum struk tampil. Tidak ada kehilangan data saat aplikasi atau browser ditutup paksa.
- **Kemudahan:** tombol besar, bisa dipakai orang yang baru pertama kali melihat aplikasi tanpa pelatihan panjang.
- **Bahasa:** Bahasa Indonesia. Tema tampilan: coklat kopi yang terang, tidak gelap.

## 6. Model Data (Garis Besar)

- **User:** id, outlet, nama, email (untuk login), hash password, hash PIN, peran (admin/owner/kasir)
- **Kategori:** id, nama
- **Menu:** id, nama, harga, kategori, aktif
- **Transaksi:** id, nomor invoice, waktu, tipe pesanan, diskon, total, metode bayar (tunai/QRIS/transfer/kasbon), uang diterima, kembalian, nama & nomor HP pelanggan (kasbon), nominal DP, sisa hutang, jatuh tempo, catatan & info pelunasan kasbon, status (selesai/belum lunas/batal), kasir
- **ItemTransaksi:** id, transaksi, menu, nama (salinan), harga (salinan), jumlah, catatan
- **PengaturanOutlet:** nama outlet, alamat, gambar QRIS, rekening transfer (bank/e-wallet, nomor, nama pemilik), logo dan teks footer struk
- **Langganan dan Tagihan:** paket, masa berlaku, nominal, kode unik, tujuan transfer, bukti pembayaran, status.
- **Member dan PesananAntar (Tahap 3):** nomor HP, poin, alamat, ongkir, biaya order, status pesanan.

Catatan: nama dan harga menu disalin ke ItemTransaksi supaya laporan lama tidak berubah saat harga menu diedit.

## 7. Alur Layar

1. Splash screen dan onboarding (Android), lalu pilih Masuk atau Daftar (Daftar diarahkan ke website untuk memilih paket)
2. Daftar 3 langkah: lengkapi data, buat password, buat PIN
3. Login dengan email dan password, lalu PIN (PIN hanya di aplikasi Android)
4. Kasir (menu + keranjang)
5. Pembayaran (tunai/QRIS/transfer)
6. Struk
7. Riwayat transaksi
8. Laporan harian
9. Kelola menu (owner)
10. Pengaturan (profil outlet, gambar QRIS, rekening transfer, printer, PIN)

## 8. Paket Langganan dan Fitur

Pengguna bebas memakai web atau aplikasi Android di semua paket. Fitur stok bersifat opsional: owner memilih mengisi atau tidak. Tanpa data stok, penjualan tetap berjalan normal dan pengingat stok tidak muncul. Fitur yang belum termasuk paket tetap tampil di menu dengan ikon gembok.

### Paket dan harga

| Paket | Harga | Diskon | Pengguna |
| --- | --- | --- | --- |
| Pemula | Gratis selamanya, tanpa trial dan tanpa pembayaran | Tidak ada | 1 owner | 
| Starter | Rp150.000/bulan | 10% di bulan pertama (Rp135.000), lalu harga normal | 1 owner + 3 kasir |
| Bisnis | Rp250.000/bulan | 15% di bulan pertama (Rp212.500), lalu harga normal | 1 owner + 10 kasir (usulan) |

### Daftar fitur per paket

| Fitur | Pemula | Starter | Bisnis |
| --- | --- | --- | --- |
| **Kasir dan pembayaran** |  |  |  |
| Layar kasir: menu, keranjang, catatan item, dine in/take away | Ya | Ya | Ya |
| Bayar tunai, QRIS statis, dan transfer | Ya | Ya | Ya |
| Diskon transaksi (nominal/persen) | Terkunci | Ya | Ya |
| Struk: tampil, cetak 58 mm, bagikan lewat WhatsApp | Ya | Ya | Ya |
| Logo dan teks footer di struk | Terkunci | Ya | Ya |
| Riwayat transaksi (terbuka penuh) dan void | Ya | Ya | Ya |
| **Menu** |  |  |  |
| Kelola menu dan kategori | Ya | Ya | Ya |
| Impor menu (CSV, XML, XLSX) | Terkunci | Ya | Ya |
| **Laporan** |  |  |  |
| Laporan harian | Terkunci | Ya | Ya |
| Ekspor data (CSV, XML, XLSX) | Terkunci | Ya | Ya |
| Laporan lengkap: mingguan, bulanan, per kasir, per menu, profit | Terkunci | Terkunci | Ya |
| **Akun dan perangkat** |  |  |  |
| Jumlah owner | 1 | 1 | 1 |
| Jumlah kasir | 0 | 2 | 10 (usulan) |
| Shift kasir (buka/tutup kas, selisih kas) | Terkunci | Ya | Ya |
| Web (full online) dan aplikasi Android (opsional) | Ya | Ya | Ya |
| Tahan gangguan sinyal (aplikasi Android): transaksi diantre lalu dikirim saat online | Ya | Ya | Ya |
| **Toko online** |  |  |  |
| Link toko online (kasirkopi.com/nama-outlet) | Terkunci | Ya | Ya |
| Pesanan antar, ongkir diatur owner, biaya order | Terkunci | Ya | Ya |
| **Pelanggan** |  |  |  |
| Member per outlet: daftar pelanggan, poin, tukar poin, riwayat belanja | Terkunci | Terkunci | Ya |
| Voucher dan promo | Terkunci | Terkunci | Ya (usulan) |
| **Operasional lanjutan** |  |  |  |
| Harga modal per produk dan laporan profit (HPP), opsional diisi owner | Terkunci | Terkunci | Ya |
| Kitchen Display System (KDS) | Terkunci | Terkunci | Ya |
| **Dukungan** |  |  |  |
| Pusat Bantuan: FAQ dan kirim masukan (diteruskan otomatis ke email admin) | Ya | Ya | Ya |
| Chat dengan admin lewat web atau aplikasi (bukan WhatsApp) | Terkunci | Ya | Ya, prioritas |
| Stok produk dengan pengingat stok menipis (opsional diisi owner) | Terkunci | Ya | Ya |

### Fitur terkunci

- Fitur yang belum termasuk paket tetap terlihat dengan ikon gembok.
- Saat ditekan, muncul popup (SweetAlert2 di web, dialog bergaya sama di aplikasi Android):
  - Judul: "Fitur terkunci"
  - Pesan: "Paket langganan Anda saat ini tidak mendukung akses ke (nama fitur). Silakan upgrade ke paket (nama paket yang mendukung)."
  - Tombol: "Lihat Paket" dan "Nanti saja"
- Untuk akun kasir, pesan diganti "Hubungi owner untuk upgrade paket" dengan tombol Mengerti, karena hanya owner yang bisa membeli paket.
- Nama paket di popup selalu paket terendah yang mendukung fitur itu (Starter atau Bisnis).

### Aturan langganan

- Pemula gratis selamanya, tanpa trial dan tanpa pembayaran.
- Diskon Starter (10%) dan Bisnis (15%) hanya berlaku di bulan pertama; bulan berikutnya harga normal. Bayar di muka: 6 bulan diskon 10% (Starter Rp810.000, Bisnis Rp1.350.000) dan 12 bulan diskon 20% (Starter Rp1.440.000, Bisnis Rp2.400.000). Diskon bayar di muka hanya berlaku di pembelian pertama; saat perpanjangan, harga kembali normal. Diskon ini tidak digabung dengan diskon bulan pertama (usulan).
- Jika Starter atau Bisnis tidak diperpanjang, akun turun ke Pemula. Data tetap aman, fitur di atas Pemula terkunci kembali, dan kasir yang melebihi batas dinonaktifkan sementara (usulan).

Untuk MVP: aktivasi dan penagihan dilakukan manual (owner dicatat sendiri, pembayaran lewat transfer ke DANA, SeaBank, atau BNI).

## 9. Tahap Pengembangan per Peran

Hanya Tahap 1 yang dikerjakan sekarang; tahap berikutnya disesuaikan dengan hasil uji coba di kafe.

Tahap menunjukkan urutan fitur, sedangkan Fase menunjukkan platform: Fase 1 adalah web, Fase 2 adalah aplikasi Android yang memakai API Laravel yang sama. Role Admin (dashboard, chat, konfirmasi pembayaran lewat Telegram) dibangun di Tahap 3, dan aplikasi admin hanya ada di Android.

| Tahap | Peran Owner | Peran Kasir |
| --- | --- | --- |
| 1 (MVP) | Daftar 3 langkah; buat dan atur akun kasir; kelola menu dan kategori; profil outlet dan gambar QRIS; lihat riwayat transaksi; void oleh owner; laporan harian; atur printer Bluetooth | Login email dan password (PIN di aplikasi Android); layar kasir dan keranjang; bayar tunai; bayar QRIS statis; bayar transfer; struk (tampil, WhatsApp, dan cetak printer Bluetooth); riwayat transaksi sendiri (tanpa void) |
| 2 | Aturan diskon; ekspor/impor CSV, XML, dan XLSX; logo struk; stok produk dengan pengingat stok menipis; Pusat Bantuan (FAQ dan kirim masukan); backup cloud (sinkron satu arah); laporan shift | Pakai diskon; buka/tutup shift dan hitung selisih kas |
| 3 | Harga modal per produk dan HPP; data member dan poin; atur link toko online, tarif ongkir, dan pesanan antar; atur paket langganan Starter/Bisnis; chat dengan admin | Pilih member di kasir; tukar poin; terima dan proses pesanan antar dari link toko online |
| 4 | Laporan lanjutan (profit, per kasir); penyesuaian pesanan antar | Kitchen Display System (KDS) |

### Member dan poin (Tahap 3)

Poin menempel ke member. Member didaftarkan dengan nama dan nomor HP (nomor HP sebagai ID). Di kasir cukup mengetik nomor HP; jika belum terdaftar, kasir mendaftarkannya saat itu juga.

### Link toko online dan pesanan antar (Tahap 3)

Setiap kafe punya halaman katalog pesan online dengan link unik (contoh: kasirkopi.com/namakafe). Link ini tampil di dashboard owner supaya mudah disalin dan dibagikan lewat WhatsApp atau bio Instagram.

- Pelanggan membuka link, memilih menu, mengisi nama, nomor HP, dan alamat, lalu mengirim pesanan.
- Owner memilih sendiri cara menghitung ongkir di pengaturan: tarif tetap, per jarak (tarif dasar + tarif per km), per zona/area (misalnya per kelurahan), ongkir manual yang dikonfirmasi lewat WhatsApp, atau gratis ongkir di atas minimal belanja. Owner juga bisa mengatur jarak maksimal pengantaran.
- Pembayaran: bayar di tempat (COD) atau transfer/QRIS statis dengan unggah bukti. Konfirmasi manual oleh kasir; tanpa payment gateway. Pesanan online bisa dikenai biaya order (bukan pajak) yang nominal atau persennya diatur owner; pesanan di kasir tidak dikenai biaya ini.
- Pesanan masuk ke aplikasi kasir sebagai tipe "Antar" dengan status: diterima, diproses, diantar, selesai.
- Fitur ini butuh server online. Layanan peta/geocoding hanya dibutuhkan untuk mode ongkir per jarak, sehingga mode tarif tetap, per zona, dan manual bisa dirilis lebih dulu. Ongkir per jarak memakai Google Routes: berbayar setelah kuota gratis 10.000 permintaan per bulan (sekitar $5 per 1.000 permintaan berikutnya), dan butuh penagihan aktif di akun Google Cloud.

### Online tetapi tetap bisa offline (offline-first dan sinkronisasi)

Semua transaksi disimpan dulu di database perangkat. Saat internet tersedia, aplikasi mengirim data ke server di latar belakang (sinkronisasi); saat internet putus, data menunggu dalam antrean.

- Web (Fase 1, mulai Tahap 1): full online, data langsung disimpan di server, tanpa mode offline.
- Aplikasi Android (Fase 2): transaksi disimpan di perangkat dulu, lalu dikirim ke server saat internet ada (satu arah, perangkat ke server).
- Tahap 3: server juga mengirim perubahan ke aplikasi (menu, harga, dan pesanan dari link toko online), sehingga sinkronisasi berjalan dua arah.

## 10. Rencana Kerja Tahap 1 Versi Web (±10 Hari)

| Hari | Target |
| --- | --- |
| 1 | Setup proyek Laravel, database MySQL, login email dan password, struktur halaman |
| 2 | Kelola menu dan kategori |
| 3 | Layar kasir dan keranjang |
| 4 | Pembayaran tunai, QRIS statis, dan transfer, simpan transaksi |
| 5 | Struk (tampil dan bagikan), riwayat transaksi, void |
| 6 | Laporan harian, pengaturan outlet (profil, QRIS, rekening transfer, cetak 58 mm) |
| 7 | Uji di browser tablet dan HP, perbaikan bug, uji coba di 1 kafe |
| 8–10 | Pendaftaran 3 langkah, OTP email, kelola akun kasir, pengujian akhir |

Jika terlambat, urutan yang dipangkas: OTP email (reset manual dulu), tata letak cetak 58 mm, lalu filter bulan.

## 11. Metrik Keberhasilan

- Kafe Putak (kafe uji coba pertama) memakai aplikasi minimal 3 hari berturut-turut.
- Tidak ada kehilangan data transaksi.
- Waktu rata-rata per transaksi di bawah 30 detik.
- Owner bersedia membayar setelah memakai paket Pemula (diuji lewat wawancara singkat).

## 12. Risiko

- **Waktu ±10 hari untuk satu orang sangat ketat, walau dibantu agen coding.** Mitigasi: potong fitur sesuai urutan di bagian 9, dan anggap versi ini prototipe yang diuji ke 1 kafe, bukan produk final.
- **Printer Bluetooth** (aplikasi Android) sering bermasalah antarmerek. Mitigasi: struk bisa dibagikan lewat WhatsApp sebagai alternatif.
- **QRIS statis** tidak otomatis terverifikasi, sehingga ada risiko salah konfirmasi. Mitigasi: kasir wajib memeriksa notifikasi bank sebelum menekan konfirmasi.
- **Server dan database tunggal.** Jika hosting atau database bermasalah, semua pengguna terdampak dan data bisa hilang. Mitigasi: backup database otomatis setiap hari dan uji pemulihan.
- **Web butuh internet.** Jika internet kafe putus, kasir tidak bisa bertransaksi di web. Mitigasi: aplikasi Android yang menahan transaksi saat sinyal putus (Fase 2); sementara itu siapkan pencatatan manual sebagai cadangan.

## 13. Pertanyaan Terbuka

- Logo KasirKopi (warna dasar coklat kopi yang terang), serta pengecekan nama, domain, akun media sosial, dan merek sebelum rilis.
- Layanan hosting untuk Laravel dan MySQL (VPS atau hosting biasa).
- Pilihan layanan SMTP untuk OTP saat web production.
- Ketersediaan domain kasirkopi.com (atau alternatif .id/.co.id) perlu dicek sebelum dibeli.
- Tampilan web Laravel: Blade + Livewire atau Inertia (Vue/React).
- Nomor dan nama pemilik rekening DANA, SeaBank, dan BNI untuk file .env.
- Kebijakan privasi dan syarat layanan: admin tidak mengakses data outlet; masih perlu ditentukan berapa lama data disimpan.
- Diskon bayar di muka tidak digabung dengan diskon bulan pertama (usulan): perlu dikonfirmasi.

## 14. Teknologi dan Aturan Teknis

| Lapisan | Pilihan |
| --- | --- |
| Aplikasi Android (Fase 2) | React Native |
| Database lokal di aplikasi React Native (Fase 2, antrean saat sinyal putus) | SQLite (misalnya lewat expo-sqlite) |
| Server: web (Fase 1) dan API untuk React Native (Fase 2) | Laravel 13 |
| Database server | MySQL |
| Pengembangan | Solo, dibantu tim agen coding; review kode dan uji di tablet nyata dilakukan sendiri |

### Pendaftaran dan login

- Data pendaftaran: alamat email (contoh: nama@gmail.com), nama owner, alamat outlet, password, dan PIN 6 digit (password dan PIN diketik dua kali untuk konfirmasi), dalam 3 langkah. Di web, langkah PIN menampilkan pemberitahuan bahwa PIN hanya dipakai di aplikasi Android. Nama outlet diisi owner di Pengaturan > profil outlet, dan dipakai di kepala struk.
- Pendaftaran dikirim ke server Laravel, jadi butuh internet. Web selalu online; aplikasi Android tetap bisa mencatat transaksi saat sinyal putus setelah login pertama, lalu mengirimnya saat internet kembali.
- Login memakai alamat email dan password, baik untuk owner maupun kasir. Di web cukup email dan password. PIN 6 digit hanya dipakai di aplikasi React Native sebagai kunci harian setelah login. Satu alamat email hanya untuk satu akun (unik secara global), sehingga login tidak perlu kode outlet.
- Password dan PIN disimpan sebagai hash, bukan teks biasa.
- Setelah 5 kali salah memasukkan PIN atau password, login dikunci selama 5 menit. Lupa PIN atau password: pengguna meminta kode OTP yang dikirim ke alamat emailnya (butuh internet), lalu membuat yang baru. Owner juga bisa mereset PIN atau password kasir lewat menu kelola kasir.
- Hanya tiga peran: Admin, Owner, dan Kasir.

### Pesan saat PIN atau password salah

Berlaku untuk PIN dan password (kata "PIN" diganti "password" saat yang salah adalah password). Tampil sebagai popup dialog.

| Percobaan | Judul | Pesan | Tombol |
| --- | --- | --- | --- |
| Salah ke-1 | PIN salah | Sisa 4 kesempatan lagi. | Coba lagi |
| Salah ke-2 | PIN salah | Sisa 3 kesempatan lagi. | Coba lagi |
| Salah ke-3 | PIN salah | Sisa 2 kesempatan lagi. | Coba lagi |
| Salah ke-4 | PIN salah | Sisa 1 kesempatan lagi. Lupa PIN? Anda bisa mengatur ulang sekarang. | Reset PIN, Coba lagi |
| Salah ke-5 | Terlalu banyak percobaan | Anda salah memasukkan PIN sebanyak 5 kali. Demi keamanan, akses dikunci selama 5 menit. Silakan reset PIN atau coba lagi nanti. | Reset PIN, Batalkan |

- Reset PIN membuka alur OTP: kode dikirim ke email akun yang bersangkutan (owner atau kasir), lalu pengguna membuat PIN baru.
- Batalkan menutup popup. Akun tetap terkunci sampai waktu kunci habis, dan layar menampilkan hitungan mundur.
- Kasir juga memakai email sendiri, jadi Reset PIN mengirim OTP ke email kasir. Owner tetap bisa mereset PIN kasir lewat menu kelola kasir.
- Hitungan salah di-reset setelah login berhasil.
- Di versi web (Fase 1), popup memakai SweetAlert2 dengan tombol Reset dan Batalkan. Di aplikasi React Native (Fase 2), popup memakai komponen dialog bergaya SweetAlert dari pustaka React Native.

### Aturan data

- Uang tampil dalam format rupiah dengan titik pemisah ribuan, misalnya Rp5.000, bukan 5000.
- Uang disimpan sebagai bilangan bulat (rupiah), bukan angka desimal.
- Semua tabel memakai ID unik (UUID) agar sinkronisasi di Tahap 2–3 tidak merombak database.
- Waktu disimpan dalam UTC dan ditampilkan dalam waktu setempat.

### Alamat link toko online

- Setiap outlet mendapat alamat kasirkopi.com/nama-outlet (berbentuk path, seperti link undangan digital). Laravel membaca nama outlet dari alamat untuk menampilkan katalog outlet yang tepat.
- Cukup satu sertifikat SSL biasa untuk kasirkopi.com. Tidak butuh wildcard DNS atau SSL wildcard, jadi hosting biasa pun bisa dipakai.
- Nama outlet di link dibuat otomatis dari nama outlet (huruf kecil, spasi menjadi tanda hubung) dan harus unik. Nama tertentu dicadangkan dan tidak boleh dipakai outlet, supaya tidak bentrok dengan halaman sistem, misalnya admin, api, login, daftar, logout, dashboard, app, mail, dan www.
- Fitur ini tersedia di paket Starter dan Bisnis.

## 15. Role Admin dan Konfirmasi Pembayaran

Admin adalah pengelola KasirKopi. Akun admin dibuat langsung oleh pengembang (tidak lewat pendaftaran publik), hanya dipakai di aplikasi Android (tidak ada akses admin di web), dan login dengan email dan password. Admin tidak dapat melihat aktivitas owner: menu, transaksi, laporan, pelanggan, dan stok milik outlet. Admin hanya melihat data langganan (nama owner, email, nama outlet, paket, masa berlaku), bukti pembayaran, dan chat. Admin, Owner, dan Kasir memakai satu aplikasi Android yang sama; menu admin hanya muncul untuk akun admin.

### Fitur Admin

- **Dashboard:** total owner, jumlah owner per paket, paket yang akan habis, dan pembayaran yang menunggu konfirmasi.
- **Chat:** membalas chat dari owner paket Starter dan Bisnis (Bisnis diprioritaskan).
- **Konfirmasi pembayaran paket:** melihat daftar pembayaran, bukti transfer, lalu mengonfirmasi atau menolak.

### Alur pembayaran paket

1. Owner memilih paket di web atau aplikasi. Sistem membuat tagihan sesuai harga paket (termasuk diskon bulan pertama), ditambah kode unik 3 digit di nominalnya (contoh: Rp135.347).
2. Owner memilih tujuan transfer (DANA, SeaBank, atau BNI), membayar sesuai nominal persis, lalu mengunggah bukti pembayaran. Status tagihan: "Menunggu konfirmasi".
3. Laravel mengirim pesan ke Telegram admin berisi nama outlet, nama owner, paket, nominal, waktu, dan foto bukti, dengan tombol **Konfirmasi** dan **Tolak**.
4. Admin mencocokkan bukti dengan mutasi rekening, lalu menekan tombol.
5. **Konfirmasi:** paket aktif dan masa berlaku dihitung, owner menerima email "aktivasi berhasil" otomatis dan notifikasi di web/aplikasi, dan pembayaran masuk ke riwayat.
6. **Tolak:** admin memilih atau menulis alasan, owner menerima email berisi alasan dan bisa mengunggah ulang bukti.

Konfirmasi dan penolakan juga bisa dilakukan dari aplikasi Android admin sebagai cadangan jika Telegram bermasalah. Sebelum aplikasi Android selesai (Fase 1), konfirmasi hanya lewat Telegram; jika Telegram bermasalah, aktivasi dilakukan manual lewat database.

### Aturan integrasi Telegram

- Bot Telegram dibuat lewat BotFather. Tombol Konfirmasi dan Tolak diterima Laravel lewat webhook.
- Webhook diamankan dengan token rahasia, dan hanya akun Telegram admin yang terdaftar yang boleh menekan tombol.
- Satu tagihan hanya bisa dikonfirmasi satu kali, sehingga tekan ganda tidak mengaktifkan paket dua kali.
- Setiap konfirmasi dan penolakan dicatat: siapa, kapan, dan alasannya.
- Dibangun di Tahap 3 bersama pengaturan paket. Sebelum itu, aktivasi dilakukan manual.

### Pusat Bantuan dan chat

- **Pusat Bantuan (semua paket):** FAQ dan formulir kirim masukan di web atau aplikasi. Masukan diteruskan otomatis ke email admin.
- **Chat dengan admin (Starter dan Bisnis):** dikirim lewat web atau aplikasi, bukan WhatsApp.

### Rekening tujuan pembayaran

- Pembayaran paket hanya lewat transfer ke tiga tujuan: DANA, SeaBank, dan BNI. Tidak ada metode lain.
- Nomor dan nama pemilik tiap tujuan disimpan di file .env (misalnya PAYMENT_DANA_NUMBER, PAYMENT_DANA_NAME, PAYMENT_SEABANK_NUMBER, PAYMENT_SEABANK_NAME, PAYMENT_BNI_NUMBER, PAYMENT_BNI_NAME), lalu dibaca lewat file config Laravel, bukan langsung memakai env() di kode.
- File .env tidak boleh masuk ke git. Jika nomor berubah, ubah .env lalu muat ulang cache konfigurasi.
- Layar pembayaran menampilkan nomor, nama pemilik, dan nominal persis (termasuk kode unik) untuk tujuan yang dipilih owner.

### Kode unik anti duplikat

- Setiap tagihan mendapat kode unik 3 digit (001 sampai 999) yang ditambahkan ke nominal. Contoh: Rp135.000 + 347 = Rp135.347.
- Tidak boleh ada dua tagihan berstatus menunggu dengan tujuan transfer dan nominal akhir yang sama, supaya satu transfer hanya cocok dengan satu tagihan.
- Dijaga di database: kolom kunci unik (gabungan tujuan dan nominal akhir) diisi saat tagihan menunggu dan dikosongkan (NULL) saat tagihan selesai, ditolak, atau kedaluwarsa. MySQL mengizinkan banyak NULL pada indeks unik.
- Pembuatan kode berjalan dalam transaksi database dan mengulang dengan kode acak lain jika bentrok.
- Tagihan kedaluwarsa setelah 24 jam (usulan); kodenya bisa dipakai lagi.
