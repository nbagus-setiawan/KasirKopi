import Swal from 'sweetalert2';

export const kasirSwal = Swal.mixin({
    buttonsStyling: false,
    customClass: {
        popup: 'kasirkopi-swal-popup',
        title: 'kasirkopi-swal-title',
        htmlContainer: 'kasirkopi-swal-html',
        confirmButton: 'kasirkopi-swal-confirm',
        cancelButton: 'kasirkopi-swal-cancel',
        actions: 'gap-3 mt-5',
    },
});

export const kasirToast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    customClass: {
        popup: 'kasirkopi-swal-popup !p-4 !text-left',
        title: '!text-[14px] !font-bold !text-[#26170F]',
    },
});

const PLAN_LABELS = {
    pemula: 'Pemula',
    starter: 'Starter',
    bisnis: 'Bisnis',
};

/**
 * Popup ringkasan paket langganan KasirKopi sesuai Bagian 8 KasirKopi-PRD.md
 */
export function showPackagesInfoAlert({ currentPlan = 'pemula' } = {}) {
    const activeKey = String(currentPlan || 'pemula').toLowerCase();
    const activeLabel = PLAN_LABELS[activeKey] || 'Pemula';

    const badge = (key) =>
        key === activeKey
            ? '<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#F5ECE2;color:#7A4B22;font-size:11px;font-weight:700;">Paket Aktif</span>'
            : '';

    const html = `
        <div style="text-align:left;font-size:13px;color:#4F3929;">
            <p style="margin:0 0 12px;color:#7A6352;">Paket outlet Anda saat ini: <strong style="color:#23140C;">${activeLabel}</strong>. Semua fitur tetap tampil dan terbuka sesuai paket yang aktif.</p>
            <div style="display:grid;gap:10px;">
                <div style="border:1px solid ${activeKey === 'pemula' ? '#8B5A2B' : '#EAE0D5'};border-radius:12px;padding:12px 14px;background:${activeKey === 'pemula' ? '#FCF8F3' : '#FFFFFF'};">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        <strong style="font-size:14px;color:#23140C;">Pemula · Gratis Selamanya</strong>
                        ${badge('pemula')}
                    </div>
                    <p style="margin:4px 0 0;font-size:12px;color:#6E5746;">1 Owner · Layar kasir, tunai/QRIS/transfer, struk 58 mm & WhatsApp, riwayat & void, menu & kategori, Pusat Bantuan.</p>
                </div>
                <div style="border:1px solid ${activeKey === 'starter' ? '#8B5A2B' : '#EAE0D5'};border-radius:12px;padding:12px 14px;background:${activeKey === 'starter' ? '#FCF8F3' : '#FFFFFF'};">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        <strong style="font-size:14px;color:#23140C;">Starter · Rp150.000/bulan</strong>
                        ${badge('starter')}
                    </div>
                    <p style="margin:4px 0 0;font-size:12px;color:#6E5746;">1 Owner + kasir · Diskon transaksi, logo & footer struk, laporan harian, stok produk, shift kasir, impor/ekspor data, toko online & pesan antar, chat admin.</p>
                </div>
                <div style="border:1px solid ${activeKey === 'bisnis' ? '#8B5A2B' : '#EAE0D5'};border-radius:12px;padding:12px 14px;background:${activeKey === 'bisnis' ? '#FCF8F3' : '#FFFFFF'};">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        <strong style="font-size:14px;color:#23140C;">Bisnis · Rp250.000/bulan</strong>
                        ${badge('bisnis')}
                    </div>
                    <p style="margin:4px 0 0;font-size:12px;color:#6E5746;">1 Owner + 10 kasir · Semua fitur Starter + laporan lengkap & profit (HPP), member & poin, voucher/promo, Kitchen Display (KDS), chat prioritas.</p>
                </div>
            </div>
        </div>
    `;

    return kasirSwal
        .fire({
            title: 'Paket Langganan KasirKopi',
            html,
            width: 560,
            showCancelButton: true,
            confirmButtonText: 'Upgrade Paket',
            cancelButtonText: 'Tutup',
        })
        .then((result) => {
            if (result.isConfirmed && typeof window !== 'undefined') {
                const targetPlan = activeKey === 'starter' ? 'bisnis' : 'starter';
                window.location.href = `/paket/bayar?paket=${targetPlan}`;
            }
        });
}

/**
 * Popup fitur terkunci sesuai Bagian 8 KasirKopi-PRD.md
 */
export function showLockedFeatureAlert({
    featureName,
    requiredPlan,
    isKasir = false,
    currentPlan = 'pemula',
    onViewPackages,
}) {
    if (isKasir) {
        return kasirSwal.fire({
            icon: 'info',
            iconColor: '#8B5A2B',
            title: 'Fitur terkunci',
            text: 'Hubungi owner untuk upgrade paket.',
            confirmButtonText: 'Mengerti',
        });
    }

    return kasirSwal
        .fire({
            icon: 'info',
            iconColor: '#8B5A2B',
            title: 'Fitur terkunci',
            text: `Paket langganan Anda saat ini tidak mendukung akses ke ${featureName}. Silakan upgrade ke paket ${requiredPlan}.`,
            showCancelButton: true,
            confirmButtonText: 'Lihat Paket',
            cancelButtonText: 'Nanti saja',
        })
        .then((result) => {
            if (result.isConfirmed) {
                if (typeof onViewPackages === 'function') {
                    onViewPackages();
                } else {
                    showPackagesInfoAlert({ currentPlan });
                }
            }
        });
}

/**
 * Popup peringatan salah password bertingkat 1-5x sesuai Bagian 14 KasirKopi-PRD.md
 */
export function showWrongPasswordAlert({ attempts, remainingAttempts, onResetPassword }) {
    if (attempts >= 5) {
        return kasirSwal
            .fire({
                icon: 'error',
                iconColor: '#DC2626',
                title: 'Terlalu banyak percobaan',
                text: 'Anda salah memasukkan password sebanyak 5 kali. Demi keamanan, akses dikunci selama 5 menit. Silakan reset password atau coba lagi nanti.',
                showCancelButton: true,
                confirmButtonText: 'Reset Password',
                cancelButtonText: 'Batalkan',
            })
            .then((result) => {
                if (result.isConfirmed && typeof onResetPassword === 'function') {
                    onResetPassword();
                }
            });
    }

    if (attempts === 4) {
        return kasirSwal
            .fire({
                icon: 'warning',
                iconColor: '#D97706',
                title: 'Password salah',
                text: 'Sisa 1 kesempatan lagi. Lupa password? Anda bisa mengatur ulang sekarang.',
                showCancelButton: true,
                confirmButtonText: 'Reset Password',
                cancelButtonText: 'Coba lagi',
            })
            .then((result) => {
                if (result.isConfirmed && typeof onResetPassword === 'function') {
                    onResetPassword();
                }
            });
    }

    return kasirSwal.fire({
        icon: 'warning',
        iconColor: '#D97706',
        title: 'Password salah',
        text: `Sisa ${remainingAttempts} kesempatan lagi.`,
        confirmButtonText: 'Coba lagi',
    });
}
