import { Landmark } from 'lucide-react';

export const PAYMENT_PROVIDERS = [
    {
        code: 'bca',
        name: 'BCA',
        type: 'bank',
        logo: '/images/payments/bca.svg',
        aliases: ['bank central asia', 'bank bca', 'bca'],
    },
    {
        code: 'bri',
        name: 'BRI',
        type: 'bank',
        logo: '/images/payments/bri.svg',
        aliases: ['bank rakyat indonesia', 'bank bri', 'bri'],
    },
    {
        code: 'mandiri',
        name: 'Mandiri',
        type: 'bank',
        logo: '/images/payments/mandiri.svg',
        aliases: ['bank mandiri', 'mandiri', 'livin'],
    },
    {
        code: 'bni',
        name: 'BNI',
        type: 'bank',
        logo: '/images/payments/bni.svg',
        aliases: ['bank negara indonesia', 'bank bni', 'bni'],
    },
    {
        code: 'bsi',
        name: 'BSI',
        type: 'bank',
        logo: '/images/payments/bsi.svg',
        aliases: ['bank syariah indonesia', 'bank bsi', 'bsi'],
    },
    {
        code: 'seabank',
        name: 'SeaBank',
        type: 'bank',
        logo: '/images/payments/seabank.svg',
        aliases: ['seabank indonesia', 'seabank', 'sea bank'],
    },
    {
        code: 'jago',
        name: 'Bank Jago',
        type: 'bank',
        logo: '/images/payments/jago.svg',
        aliases: ['bank jago', 'jago'],
    },
    {
        code: 'cimb',
        name: 'CIMB Niaga',
        type: 'bank',
        logo: '/images/payments/cimb.svg',
        aliases: ['bank cimb niaga', 'cimb niaga', 'cimb'],
    },
    {
        code: 'permata',
        name: 'Permata Bank',
        type: 'bank',
        logo: '/images/payments/permata.svg',
        aliases: ['permata bank', 'bank permata', 'permatabank', 'permata'],
    },
    {
        code: 'btn',
        name: 'BTN',
        type: 'bank',
        logo: '/images/payments/btn.svg',
        aliases: ['bank tabungan negara', 'bank btn', 'btn'],
    },
    {
        code: 'danamon',
        name: 'Danamon',
        type: 'bank',
        logo: '/images/payments/danamon.svg',
        aliases: ['bank danamon', 'danamon'],
    },
    {
        code: 'ocbc',
        name: 'OCBC',
        type: 'bank',
        logo: '/images/payments/ocbc.svg',
        aliases: ['bank ocbc nisp', 'ocbc nisp', 'bank ocbc', 'ocbc'],
    },
    {
        code: 'blu',
        name: 'blu by BCA',
        type: 'bank',
        logo: '/images/payments/blu.svg',
        aliases: ['blu by bca digital', 'blu by bca', 'bca digital', 'bank digital bca', 'blu'],
    },
    {
        code: 'dana',
        name: 'DANA',
        type: 'ewallet',
        logo: '/images/payments/dana.svg',
        aliases: ['dana'],
    },
    {
        code: 'gopay',
        name: 'GoPay',
        type: 'ewallet',
        logo: '/images/payments/gopay.svg',
        aliases: ['gopay', 'go-pay', 'go pay'],
    },
    {
        code: 'ovo',
        name: 'OVO',
        type: 'ewallet',
        logo: '/images/payments/ovo.svg',
        aliases: ['ovo'],
    },
    {
        code: 'shopeepay',
        name: 'ShopeePay',
        type: 'ewallet',
        logo: '/images/payments/shopeepay.svg',
        aliases: ['shopeepay', 'shopee pay'],
    },
    {
        code: 'linkaja',
        name: 'LinkAja',
        type: 'ewallet',
        logo: '/images/payments/linkaja.svg',
        aliases: ['linkaja', 'link aja'],
    },
];

// Urutkan alias dari yang terpanjang agar 'blu by bca' / 'bca digital' dicocokkan sebelum 'bca'
const SORTED_ALIAS_ENTRIES = PAYMENT_PROVIDERS.flatMap((provider) =>
    provider.aliases.map((alias) => ({ alias, provider })),
).sort((a, b) => b.alias.length - a.alias.length);

export function resolvePaymentProvider(providerName) {
    if (!providerName || typeof providerName !== 'string') {
        return null;
    }

    const normalized = providerName
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    if (!normalized) {
        return null;
    }

    // 1. Kecocokan persis (prioritas tertinggi)
    for (const entry of SORTED_ALIAS_ENTRIES) {
        if (normalized === entry.alias) {
            return entry.provider;
        }
    }

    // 2. Kecocokan batas kata / kata kunci di dalam nama penyedia
    for (const entry of SORTED_ALIAS_ENTRIES) {
        const escaped = entry.alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(^|\\s|-)${escaped}($|\\s|-)`, 'i');
        if (regex.test(normalized)) {
            return entry.provider;
        }
    }

    return null;
}

const SIZE_CLASSES = {
    xs: 'h-7 w-[54px] rounded-lg px-1.5 py-1',
    sm: 'h-8 w-[64px] rounded-lg px-2 py-1',
    md: 'h-11 w-[82px] rounded-xl px-2.5 py-1.5',
    lg: 'h-12 w-[92px] rounded-xl px-2.5 py-2',
};

export default function BankLogoBadge({ providerName, size = 'md', className = '' }) {
    const provider = resolvePaymentProvider(providerName);
    const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

    if (provider) {
        return (
            <div
                className={`flex shrink-0 items-center justify-center overflow-hidden border border-[#E5D8C9] bg-white shadow-2xs ${sizeClass} ${className}`}
                title={provider.name}
            >
                <img
                    src={provider.logo}
                    alt={`Logo ${provider.name}`}
                    loading="lazy"
                    className="max-h-full max-w-full object-contain"
                />
            </div>
        );
    }

    return (
        <div
            className={`flex shrink-0 items-center justify-center border border-[#E5D8C9] bg-[#FAF4EC] text-[#8B5A2B] ${sizeClass} ${className}`}
            title={providerName || 'Bank / E-Wallet'}
        >
            <Landmark className={size === 'xs' || size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} aria-hidden="true" />
        </div>
    );
}
