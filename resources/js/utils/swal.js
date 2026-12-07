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

/**
 * Popup fitur terkunci sesuai Bagian 8 KasirKopi-PRD.md
 */
export function showLockedFeatureAlert({ featureName, requiredPlan, isKasir = false, onViewPackages }) {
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
            if (result.isConfirmed && typeof onViewPackages === 'function') {
                onViewPackages();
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
