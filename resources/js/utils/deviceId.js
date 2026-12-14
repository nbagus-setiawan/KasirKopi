const STORAGE_KEY = 'kasirkopi_device_id';

export function getOrCreateDeviceId() {
    if (typeof window === 'undefined') {
        return 'KK-WEB-DEFAULT';
    }

    try {
        const existing = window.localStorage.getItem(STORAGE_KEY);
        if (existing && /^[A-Z0-9_-]{6,80}$/.test(existing)) {
            return existing;
        }

        const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const makeChunk = (len) => {
            let out = '';
            for (let i = 0; i < len; i++) {
                out += alphabet[Math.floor(Math.random() * alphabet.length)];
            }
            return out;
        };

        const generated = `KK-${makeChunk(4)}-${makeChunk(4)}-${makeChunk(4)}`;
        window.localStorage.setItem(STORAGE_KEY, generated);
        return generated;
    } catch {
        return 'KK-WEB-FALLBACK';
    }
}
