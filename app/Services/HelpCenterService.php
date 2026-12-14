<?php

namespace App\Services;

use App\Mail\SupportFeedbackMail;
use App\Models\Outlet;
use App\Models\SupportFeedback;
use App\Models\User;
use App\Support\OutletTime;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class HelpCenterService
{
    /**
     * Daftar pertanyaan yang sering diajukan (FAQ) khusus operasional kafe KasirKopi.
     *
     * @return array<int, array{id: string, topic: string, question: string, answer: string}>
     */
    public function getFaqItems(): array
    {
        return [
            [
                'id' => 'pos-cepat',
                'topic' => 'Kasir & Struk',
                'question' => 'Bagaimana cara mencatat pesanan hingga cetak atau kirim struk?',
                'answer' => 'Buka menu Layar Kasir, ketuk menu yang dipesan pelanggan untuk masuk ke keranjang, pilih Dine In atau Take Away, lalu tekan Lanjut Pembayaran. Pilih metode Tunai, QRIS, Transfer, atau Kasbon, kemudian tekan Selesaikan Pembayaran. Setelah tersimpan, struk 58 mm siap dicetak atau dibagikan langsung ke WhatsApp pelanggan sebagai gambar.',
            ],
            [
                'id' => 'struk-logo-footer',
                'topic' => 'Kasir & Struk',
                'question' => 'Bagaimana cara memasang logo outlet dan catatan bawah pada struk?',
                'answer' => 'Buka menu Pengaturan Outlet pada bagian Profil & Tampilan Struk. Unggah logo berformat PNG (maksimal 5 MB) yang otomatis dikonversi menjadi pratinjau hitam-putih agar tajam di printer thermal 58 mm, lalu isi teks footer seperti kata sandi Wi-Fi atau akun media sosial outlet.',
            ],
            [
                'id' => 'kasbon-pelunasan',
                'topic' => 'Kasir & Struk',
                'question' => 'Bagaimana cara mencatat dan melunasi transaksi kasbon (hutang)?',
                'answer' => 'Saat checkout di Layar Kasir, pilih metode pembayaran Kasbon, isi nama pelanggan dan uang muka (opsional), lalu simpan. Tagihan akan berstatus Belum Lunas di halaman Riwayat Transaksi. Saat pelanggan membayar, buka detail transaksi tersebut dan klik Lunasi Tagihan dengan memilih metode pelunasan Tunai, QRIS, atau Transfer.',
            ],
            [
                'id' => 'menu-impor',
                'topic' => 'Menu & Stok',
                'question' => 'Apakah saya bisa memasukkan banyak menu sekaligus tanpa mengetik satu per satu?',
                'answer' => 'Ya. Pengguna Paket Starter dan Bisnis dapat membuka menu Impor Menu, mengunduh file template Excel (.xlsx), CSV, atau XML, mengisi daftar menu beserta harga dan stoknya, lalu mengunggah kembali. Anda akan melihat pratinjau pemeriksaan data terlebih dahulu sebelum benar-benar disimpan.',
            ],
            [
                'id' => 'stok-opsional',
                'topic' => 'Menu & Stok',
                'question' => 'Apakah semua menu wajib diisi jumlah stoknya?',
                'answer' => 'Tidak wajib. Pengaturan Pantau Stok bersifat opsional per menu. Anda cukup mengaktifkannya pada produk yang jumlahnya terbatas (seperti pastry, roti, atau botol minuman). Jika sisa stok mencapai batas menipis, pengingat akan otomatis muncul di Dashboard dan menu Stok Produk.',
            ],
            [
                'id' => 'shift-kasir',
                'topic' => 'Shift & Laporan',
                'question' => 'Bagaimana cara kerja Shift Kasir dan perhitungan selisih kas laci?',
                'answer' => 'Sebelum mulai berjualan, kasir membuka shift di menu Shift Kasir dengan mencatat modal uang awal di laci. Selama shift berlangsung, seluruh transaksi tunai ditambahkan otomatis ke hitungan kas seharusnya di laci (QRIS dan Transfer dipisahkan karena tidak masuk laci tunai). Saat tutup shift, kasir menghitung uang fisik dan sistem langsung menampilkan apakah kas Pas, Lebih, atau Kurang.',
            ],
            [
                'id' => 'ekspor-laporan',
                'topic' => 'Shift & Laporan',
                'question' => 'Bagaimana cara mengunduh laporan penjualan ke Excel?',
                'answer' => 'Buka menu Ekspor Data untuk memilih data Transaksi Penjualan, Laporan Harian, Katalog Menu, atau Riwayat Shift Kasir sesuai periode yang diinginkan, lalu pilih format Excel (.xlsx), CSV, atau XML. Anda juga bisa mengunduh langsung dari tombol Ekspor Data di halaman Laporan Harian.',
            ],
            [
                'id' => 'void-transaksi',
                'topic' => 'Akun & Keamanan',
                'question' => 'Siapa yang boleh membatalkan (void) transaksi yang sudah selesai?',
                'answer' => 'Hanya Pemilik Outlet yang dapat melakukan pembatalan (void) transaksi melalui halaman Riwayat Transaksi dengan memasukkan konfirmasi password pemilik. Akun kasir tidak memiliki akses void untuk menjaga keamanan pembukuan. Transaksi yang dibatalkan otomatis dikecualikan dari omzet laporan harian dan mengembalikan stok produk yang dipantau.',
            ],
            [
                'id' => 'lupa-password',
                'topic' => 'Akun & Keamanan',
                'question' => 'Apa yang harus dilakukan jika kasir atau pemilik lupa kata sandi?',
                'answer' => 'Jika kasir lupa kata sandi atau PIN, Pemilik Outlet dapat langsung mengatur ulang melalui menu Akun Kasir. Jika Pemilik Outlet lupa kata sandi, gunakan tautan Lupa Password di halaman Masuk untuk menerima kode verifikasi 6 digit melalui email terdaftar.',
            ],
            [
                'id' => 'upgrade-paket',
                'topic' => 'Paket Langganan',
                'question' => 'Bagaimana cara upgrade dari Paket Pemula ke Starter atau Bisnis?',
                'answer' => 'Buka menu Paket & Langganan, pilih paket serta durasi berlangganan (1, 6, atau 12 bulan), lalu lakukan transfer sesuai nominal persis ke rekening resmi KasirKopi (DANA, SeaBank, atau BNI) dan unggah bukti transfer. Setelah diverifikasi tim admin, paket outlet otomatis aktif tanpa perlu memasukkan ulang data menu maupun transaksi lama.',
            ],
        ];
    }

    /**
     * Menyimpan masukan pengguna dan meneruskannya otomatis ke email admin KasirKopi.
     *
     * @param  array{category: string, subject: string, message: string, contact_phone?: ?string}  $data
     */
    public function submitFeedback(Outlet $outlet, User $user, array $data): SupportFeedback
    {
        $adminEmail = trim((string) config('kasirkopi.support.admin_email', 'admin@kasirkopi.id'));

        $feedback = SupportFeedback::query()->create([
            'outlet_id' => $outlet->id,
            'user_id' => $user->id,
            'category' => $data['category'],
            'subject' => trim($data['subject']),
            'message' => trim($data['message']),
            'contact_phone' => isset($data['contact_phone']) && trim((string) $data['contact_phone']) !== ''
                ? trim((string) $data['contact_phone'])
                : null,
            'status' => 'sent',
            'emailed_to' => $adminEmail,
        ]);

        $feedback->load(['outlet', 'user']);

        if ($adminEmail !== '') {
            try {
                Mail::to($adminEmail)->send(new SupportFeedbackMail($feedback));
                $feedback->update(['emailed_at' => now('UTC')]);
            } catch (Throwable $e) {
                Log::warning('Gagal meneruskan email masukan Pusat Bantuan.', [
                    'feedback_id' => $feedback->id,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        return $feedback;
    }

    /**
     * Mengambil 5 riwayat masukan terbaru secara terisolasi per outlet (dan per pengguna untuk Kasir).
     *
     * @return array<int, array<string, mixed>>
     */
    public function getRecentFeedbacks(Outlet $outlet, User $user): array
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $tzShort = $outlet->timezoneShort();

        $query = SupportFeedback::query()
            ->with('user:id,name,role')
            ->where('outlet_id', $outlet->id)
            ->orderByDesc('created_at')
            ->limit(5);

        if ($user->isKasir()) {
            $query->where('user_id', $user->id);
        }

        return $query->get()
            ->map(function (SupportFeedback $item) use ($tz, $tzShort): array {
                $localTime = Carbon::parse($item->created_at, 'UTC')->setTimezone($tz);

                return [
                    'id' => $item->id,
                    'category' => $item->category,
                    'category_label' => $item->categoryLabel(),
                    'subject' => $item->subject,
                    'message' => $item->message,
                    'sender_name' => $item->user?->name ?? 'Pengguna',
                    'created_at_label' => $localTime->format('d/m/Y H:i').' '.$tzShort,
                ];
            })
            ->values()
            ->all();
    }
}
