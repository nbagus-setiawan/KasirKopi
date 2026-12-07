# AGENTS.md — Aturan Kerja & Standar Pengembangan KasirKopi

Dokumen ini adalah aturan wajib yang harus dipatuhi agen AI di setiap sesi pengembangan **KasirKopi**.
selalu susun git yang rapi dan push ke github yang terhubung sekarang

---

## 1. Alur Kerja & Komunikasi (Vibe Coding)

1. **Urutan Pemahaman Wajib (`PRD -> AGENTS.md`):**
   - Selalu baca dan jadikan `KasirKopi-PRD.md` sebagai sumber kebenaran fitur/bisnis, lalu terapkan seluruh aturan teknis dan UI/UX di `AGENTS.md` ini.
   - Dilarang menambah fitur di luar tahap/fase yang sedang dikerjakan atau mengarang alur bisnis yang bertentangan dengan PRD.
2. **Rencana di Chat Sebelum Koding:**
   - **Dilarang langsung membuat atau mengubah kode aplikasi** sebelum menuliskan rencana singkat langsung di **chat** dan mendapat konfirmasi pengguna.
   - **Jangan membuat file dokumen/artifact rencana terpisah** kecuali diminta secara eksplisit; tulis rencana langsung di pesan chat.
3. **Gaya Komunikasi To-The-Point:**
   - Dilarang berbasa-basi atau bertele-tele. Sampaikan langsung inti rencana, perubahan, atau pertanyaan konfirmasi secara singkat, padat, dan jelas.
4. **Pengerjaan Bertahap & Terverifikasi:**
   - Bangun fitur per tahap kecil (milestone) yang langsung bisa dijalankan dan diuji sebelum lanjut ke tahap berikutnya.
   - Sebelum menyatakan tugas selesai, pastikan tidak ada error build, error console, route putus, atau tombol mati.

---

## 2. Standar UI, UX & Bahasa Tampilan

1. **Dilarang Keras Menggunakan Emoji:**
   - **Dilarang memakai karakter emoji apa pun** di seluruh kode tampilan, ikon menu, tombol, badge, struk, placeholder, alert, maupun pesan notifikasi.
   - Wajib menggunakan ikon vektor SVG yang bersih, seragam, dan profesional (gunakan `lucide-react` atau SVG kustom yang rapi).
2. **Bahasa Indonesia Profesional (Tanpa Istilah Teknis Internal):**
   - Seluruh teks antarmuka wajib menggunakan Bahasa Indonesia yang sopan, ringkas, profesional, dan langsung dipahami pemilik kafe maupun kasir baru.
   - **Dilarang keras menampilkan kata teknis internal** kepada pengguna seperti: *database*, *server*, *backend*, *API*, *query*, *payload*, *UUID*, *hash*, *exception*, *null*, atau pesan error mentah sistem.
   - Contoh pengganti yang benar:
     - Salah: *"Transaksi berhasil disimpan ke database server"* -> Benar: *"Pembayaran berhasil dicatat"*
     - Salah: *"Gagal mengambil data dari server API"* -> Benar: *"Gagal memuat data. Periksa koneksi internet Anda lalu coba lagi."*
3. **Tema Visual & Kenyamanan UX Kasir:**
   - Gunakan tema **coklat kopi terang** (light warm coffee theme, bukan dark mode) dengan kontras teks yang tajam, ruang napas (whitespace) rapi, dan komponen modern.
   - UI Dashboard Owner dan susunan menu harus mencerminkan produk POS bisnis yang matang sesuai fitur di PRD (termasuk menampilkan menu fitur paket lanjutan dengan ikon gembok SVG dan popup informasi paket sesuai Bagian 8 PRD).
   - Kecepatan operasional kasir adalah prioritas utama: interaksi keranjang wajib instan di sisi klien tanpa jeda loading per klik, ukuran area sentuh tombol minimal `44px–48px`, sehingga 1 transaksi selesai di bawah 30 detik.
   - Gunakan **SweetAlert2** yang disesuaikan dengan tema KasirKopi untuk popup penting (peringatan salah password/PIN bertingkat 1–5x, fitur terkunci, dan konfirmasi pembatalan/void transaksi).

---

## 3. Responsivitas Sejati & Ketahanan Tipografi

1. **Responsif Alami (Bukan Dipaksa Responsif):**
   - Setiap halaman wajib dirancang secara adaptif untuk **HP (`360px+`)**, **Tablet Kasir Portrait & Landscape (`768px–1024px`)**, dan **Desktop (`1280px+`)**.
   - Dilarang sekadar mengecilkan ukuran komponen, menumpuk elemen hingga sempit/berantakan, atau membiarkan *horizontal scroll* liar.
   - Gunakan pola adaptif yang tepat guna: misalnya sidebar penuh di desktop berubah menjadi navigasi ringkas/drawer di tablet & HP; panel keranjang kasir berdampingan di layar lebar dan berubah menjadi *bottom summary bar + slide-up sheet* yang nyaman di layar HP.
2. **Font Konsisten & Kebal Pengaturan Skala Font HP:**
   - Gunakan font modern yang tajam dan nyaman dibaca (seperti `Plus Jakarta Sans` atau `Inter`) serta aktifkan `font-variant-numeric: tabular-nums` untuk seluruh nominal harga, kuantitas, laporan, dan struk agar angka sejajar lurus.
   - Ukuran teks dan tata letak **tidak boleh pecah atau membesar mengikuti pengaturan ukuran font sistem/aksesibilitas di HP pengguna**:
     - Wajib menerapkan `html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; font-size: 16px; }` di CSS global.
     - Gunakan ukuran `px` yang terukur pada elemen UI kritis (kartu menu POS, tombol, badge, tabel, dan struk thermal 58 mm).
     - Pada aplikasi React Native (Fase 2), wajib menerapkan `allowFontScaling={false}` pada komponen `Text` dan `TextInput` tata letak utama.

---

## 4. Keamanan Database & Larangan Penghapusan Data

1. **Dilarang Menjalankan `migrate:fresh` atau Perintah Perusak Data:**
   - **DILARANG KERAS** menjalankan `php artisan migrate:fresh`, `migrate:refresh`, `migrate:reset`, `db:wipe`, `DROP TABLE`, `TRUNCATE`, atau penghapusan massal tanpa persetujuan eksplisit dari pengguna.
   - Setiap perubahan skema wajib dibuat melalui file migrasi baru yang bersifat non-destruktif (`php artisan make:migration ...` lalu `php artisan migrate`) agar data yang sudah ada tetap aman.
2. **Aturan Skema & Integritas Data KasirKopi:**
   - **UUID Wajib:** Seluruh tabel wajib memakai `UUID` sebagai Primary Key agar siap untuk sinkronisasi offline Fase 2 tanpa merombak struktur tabel.
   - **Nominal Rupiah Bulat:** Semua nilai uang disimpan sebagai `integer` (tanpa desimal/float) dan diformat konsisten sebagai `Rp18.000` (tanpa spasi setelah `Rp`, titik sebagai pemisah ribuan).
   - **Snapshot Item Transaksi:** Nama menu dan harga satuan saat transaksi wajib disalin ke item transaksi agar perubahan harga menu di masa depan tidak mengubah laporan lama.
   - **Urutan Simpan Transaksi:** Data transaksi wajib dipastikan tersimpan lebih dulu sebelum struk ditampilkan di layar.
   - **Zona Waktu:** Semua waktu disimpan dalam **UTC** dan ditampilkan sesuai zona waktu outlet (`WIB` / `WITA` / `WIT`, default `WIB`).

---

## 5. Arsitektur, Keamanan Akses & Kerapian Kode

1. **Stack Resmi Proyek:**
   - **Fase 1 (Web):** Laravel 13, MySQL (`kasirkopi`), Inertia.js, React, Tailwind CSS, SweetAlert2, `lucide-react`.
   - **Fase 2 (Android):** React Native + SQLite offline queue yang terhubung ke API Laravel yang sama (tulis logika bisnis di Service/Action class Laravel agar bisa dipakai bersama oleh Web Inertia dan API Mobile tanpa duplikasi kode).
2. **Keamanan Autentikasi & Otorisasi Peran:**
   - Password dan PIN 6 digit wajib disimpan dalam bentuk hash.
   - Batas percobaan salah login/PIN maksimal 5 kali dengan penguncian 5 menit, hitung mundur waktu kunci, dan alur OTP email sesuai tabel di PRD (selama tahap pengembangan lokal, OTP ditulis ke log aplikasi).
   - Pembatasan hak akses (`Owner` vs `Kasir`) wajib ditegakkan di sisi backend (Middleware/Policy/FormRequest), bukan sekadar menyembunyikan menu atau tombol di frontend. Kasir dilarang mengubah menu/kategori, pengaturan outlet, kelola kasir, maupun melakukan void transaksi.
3. **Konfigurasi & Kerahasiaan:**
   - Jangan pernah memanggil `env()` langsung di luar folder `config/`; selalu baca melalui `config('...')`.
   - Jangan pernah menaruh kredensial rahasia di kode frontend atau meng-commit `.env` ke repositori Git.
