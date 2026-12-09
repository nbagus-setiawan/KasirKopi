/**
 * Format angka bulat Rupiah menjadi "Rp18.000" (tanpa spasi setelah Rp).
 */
export function formatRupiah(amount) {
    const value = Math.round(Number(amount) || 0);
    const prefix = value < 0 ? '-Rp' : 'Rp';
    const formatted = Math.abs(value)
        .toString()
        .replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    return `${prefix}${formatted}`;
}

export function formatCountdown(totalSeconds) {
    const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const minutes = Math.floor(safe / 60);
    const seconds = safe % 60;

    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatPaymentMethod(method) {
    const map = {
        cash: 'Tunai',
        qris: 'QRIS',
        transfer: 'Transfer',
        debt: 'Kasbon',
    };

    return map[method] || method;
}

export function formatOrderType(type) {
    const map = {
        dine_in: 'Dine In',
        take_away: 'Take Away',
    };

    return map[type] || type;
}
