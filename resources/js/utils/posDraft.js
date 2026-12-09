const STORAGE_PREFIX = 'kasirkopi_pos_draft_';

const EMPTY_DRAFT = {
    cart: [],
    orderType: 'dine_in',
    discountType: 'none',
    discountValueRaw: '',
};

function storageKey(outletId) {
    return `${STORAGE_PREFIX}${outletId || 'default'}`;
}

export function loadPosDraft(outletId) {
    if (typeof window === 'undefined' || !window.sessionStorage) {
        return { ...EMPTY_DRAFT };
    }

    try {
        const raw = window.sessionStorage.getItem(storageKey(outletId));
        if (!raw) {
            return { ...EMPTY_DRAFT };
        }
        const parsed = JSON.parse(raw);
        return {
            cart: Array.isArray(parsed.cart) ? parsed.cart : [],
            orderType: parsed.orderType === 'take_away' ? 'take_away' : 'dine_in',
            discountType: ['none', 'nominal', 'percent'].includes(parsed.discountType)
                ? parsed.discountType
                : 'none',
            discountValueRaw: typeof parsed.discountValueRaw === 'string' ? parsed.discountValueRaw : '',
        };
    } catch {
        return { ...EMPTY_DRAFT };
    }
}

export function savePosDraft(outletId, draft) {
    if (typeof window === 'undefined' || !window.sessionStorage) {
        return;
    }

    try {
        window.sessionStorage.setItem(
            storageKey(outletId),
            JSON.stringify({
                cart: Array.isArray(draft.cart) ? draft.cart : [],
                orderType: draft.orderType === 'take_away' ? 'take_away' : 'dine_in',
                discountType: ['none', 'nominal', 'percent'].includes(draft.discountType)
                    ? draft.discountType
                    : 'none',
                discountValueRaw: typeof draft.discountValueRaw === 'string' ? draft.discountValueRaw : '',
            }),
        );
    } catch {
        // Abaikan jika penyimpanan sesi tidak tersedia
    }
}

export function clearPosDraft(outletId) {
    if (typeof window === 'undefined' || !window.sessionStorage) {
        return;
    }

    try {
        window.sessionStorage.removeItem(storageKey(outletId));
    } catch {
        // Abaikan
    }
}
