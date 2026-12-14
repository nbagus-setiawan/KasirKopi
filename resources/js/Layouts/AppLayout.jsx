import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Bell,
    ChevronDown,
    Coffee,
    LayoutDashboard,
    LifeBuoy,
    Lock,
    LogOut,
    Menu as MenuIcon,
    MonitorSmartphone,
    PanelLeftClose,
    PanelLeftOpen,
    Settings,
    ShoppingBag,
    Sparkles,
    Store,
    X,
} from 'lucide-react';
import BrandLogo from '../Components/BrandLogo';
import { kasirSwal, kasirToast, showLockedFeatureAlert, showPackagesInfoAlert } from '../utils/swal';

const SIDEBAR_COLLAPSE_KEY = 'kasirkopi_sidebar_collapsed';

const LICENSE_LABELS = {
    offline_lifetime: 'Bayar Sekali (1 Pemilik)',
    online_subscription: 'Langganan (10 Kasir)',
};

function readInitialCollapsed() {
    if (typeof window === 'undefined') {
        return false;
    }
    try {
        return window.localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === '1';
    } catch {
        return false;
    }
}

export default function AppLayout({
    title,
    breadcrumbLabel,
    subtitle,
    headerActions,
    fullBleed = false,
    children,
}) {
    const { auth, flash } = usePage().props;
    const currentUrl = usePage().url;
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(readInitialCollapsed);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const profileMenuRef = useRef(null);

    const user = auth?.user;
    const outlet = auth?.outlet;
    const lowStockCount = auth?.low_stock_count || 0;
    const hasOpenShift = Boolean(auth?.has_open_shift);
    const isOwner = user?.role === 'owner';
    const isKasir = user?.role === 'kasir';

    const currentLicenseType = outlet?.license_type || 'offline_lifetime';
    const currentPlanLabel = LICENSE_LABELS[currentLicenseType] || 'Lisensi Aktif';
    const allowsCashiers = Boolean(outlet?.allows_cashiers);
    const allowsAdminChat = Boolean(outlet?.allows_admin_chat);

    useEffect(() => {
        if (flash?.success) {
            kasirToast.fire({ icon: 'success', iconColor: '#15803D', title: flash.success });
        } else if (flash?.error) {
            kasirToast.fire({ icon: 'error', iconColor: '#DC2626', title: flash.error });
        } else if (flash?.warning) {
            kasirToast.fire({ icon: 'warning', iconColor: '#D97706', title: flash.warning });
        }
    }, [flash]);

    useEffect(() => {
        if (!drawerOpen) {
            return;
        }
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setDrawerOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [drawerOpen]);

    useEffect(() => {
        if (!profileMenuOpen) {
            return;
        }
        const handleClickOutside = (event) => {
            if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
                setProfileMenuOpen(false);
            }
        };
        const handleEsc = (event) => {
            if (event.key === 'Escape') {
                setProfileMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        window.addEventListener('keydown', handleEsc);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.removeEventListener('keydown', handleEsc);
        };
    }, [profileMenuOpen]);

    const isActiveHref = (href) => {
        if (!href) {
            return false;
        }
        if (href === '/menu' && currentUrl.startsWith('/menu/impor')) {
            return false;
        }
        if (href === '/laporan' && currentUrl.startsWith('/laporan/lengkap')) {
            return false;
        }
        return currentUrl === href || currentUrl.startsWith(`${href}/`) || currentUrl.startsWith(`${href}?`);
    };

    const showHelpCenterInfo = () => {
        kasirSwal.fire({
            icon: 'info',
            iconColor: '#8B5A2B',
            title: 'Pusat Bantuan KasirKopi',
            text: 'Halaman panduan penggunaan (FAQ) dan formulir kirim masukan sedang disiapkan pada tahap berikutnya.',
            confirmButtonText: 'Mengerti',
        });
    };

    // Seluruh fitur PRD Bagian 8 terstruktur rapi per modul POS.
    const ownerGroups = useMemo(
        () => [
            {
                key: 'penjualan',
                label: 'Kasir & Penjualan',
                icon: MonitorSmartphone,
                items: [
                    { key: 'pos', label: 'Layar Kasir', href: '/kasir', requiredPlan: 'pemula', built: true },
                    { key: 'riwayat', label: 'Riwayat Transaksi', href: '/riwayat', requiredPlan: 'pemula', built: true },
                    {
                        key: 'shift',
                        label: 'Shift Kasir',
                        href: '/shift',
                        featureName: 'Shift Kasir (Buka/Tutup & Selisih Kas)',
                        requiredPlan: 'starter',
                        built: true,
                        enforcePlanLock: true,
                        liveDot: hasOpenShift,
                    },
                    {
                        key: 'kds',
                        label: 'Kitchen Display (KDS)',
                        href: '/kds',
                        featureName: 'Kitchen Display System (KDS)',
                        requiredPlan: 'bisnis',
                        built: true,
                        enforcePlanLock: true,
                    },
                ],
            },
            {
                key: 'katalog',
                label: 'Katalog & Stok',
                icon: Coffee,
                items: [
                    { key: 'menu', label: 'Menu & Kategori', href: '/menu', requiredPlan: 'pemula', built: true },
                    {
                        key: 'stok',
                        label: 'Stok Produk',
                        href: '/stok',
                        requiredPlan: 'starter',
                        built: true,
                        badgeCount: lowStockCount,
                    },
                    {
                        key: 'impor',
                        label: 'Impor Menu',
                        href: '/menu/impor',
                        featureName: 'Impor Menu (CSV, XML, XLSX)',
                        requiredPlan: 'starter',
                        built: true,
                        enforcePlanLock: true,
                    },
                    {
                        key: 'hpp',
                        label: 'Harga Modal & HPP',
                        href: '/hpp',
                        featureName: 'Harga Modal per Produk & HPP',
                        requiredPlan: 'bisnis',
                        built: true,
                        enforcePlanLock: true,
                    },
                ],
            },
            {
                key: 'laporan',
                label: 'Laporan & Data',
                icon: BarChart3,
                items: [
                    { key: 'laporan-harian', label: 'Laporan Harian', href: '/laporan', requiredPlan: 'starter', built: true },
                    {
                        key: 'laporan-lengkap',
                        label: 'Laporan Lengkap & Profit',
                        href: '/laporan/lengkap',
                        featureName: 'Laporan Lengkap (Mingguan, Bulanan, Per Kasir, Profit)',
                        requiredPlan: 'bisnis',
                        built: true,
                        enforcePlanLock: true,
                    },
                    {
                        key: 'ekspor',
                        label: 'Ekspor Data',
                        href: '/ekspor',
                        featureName: 'Ekspor Data (CSV, XML, XLSX)',
                        requiredPlan: 'starter',
                        built: true,
                        enforcePlanLock: true,
                    },
                ],
            },
            {
                key: 'pelanggan-promo',
                label: 'Pelanggan & Promo',
                icon: ShoppingBag,
                items: [
                    {
                        key: 'member',
                        label: 'Member & Poin',
                        href: '/member',
                        featureName: 'Member & Poin Pelanggan',
                        requiredPlan: 'bisnis',
                        built: true,
                        enforcePlanLock: true,
                    },
                    {
                        key: 'voucher',
                        label: 'Voucher & Promo',
                        href: '/voucher',
                        featureName: 'Voucher & Promo Pelanggan',
                        requiredPlan: 'bisnis',
                        built: true,
                        enforcePlanLock: true,
                    },
                ],
            },
            {
                key: 'outlet',
                label: 'Outlet & Tim',
                icon: Settings,
                items: [
                    {
                        key: 'kasir-akun',
                        label: 'Akun Kasir',
                        href: '/kasir-akun',
                        featureName: 'Kelola Akun Kasir (Hingga 10 Kasir)',
                        requiredPlan: 'cashiers',
                        built: true,
                        enforcePlanLock: true,
                    },
                    { key: 'pengaturan', label: 'Pengaturan Outlet', href: '/pengaturan', requiredPlan: 'active', built: true },
                    {
                        key: 'paket',
                        label: 'Lisensi & Langganan',
                        href: '/paket-langganan',
                        requiredPlan: 'active',
                        built: true,
                    },
                ],
            },
            {
                key: 'dukungan',
                label: 'Bantuan',
                icon: LifeBuoy,
                items: [
                    { key: 'bantuan', label: 'Pusat Bantuan', href: '/bantuan', requiredPlan: 'active', built: true },
                    {
                        key: 'chat-admin',
                        label: 'Chat dengan Admin',
                        href: '/chat-admin',
                        featureName: 'Chat Langsung dengan Admin',
                        requiredPlan: 'admin_chat',
                        built: true,
                        enforcePlanLock: true,
                    },
                ],
            },
        ],
        [lowStockCount, hasOpenShift],
    );

    const kasirGroups = useMemo(
        () => [
            {
                key: 'penjualan',
                label: 'Kasir & Penjualan',
                icon: MonitorSmartphone,
                items: [
                    { key: 'pos', label: 'Layar Kasir', href: '/kasir', requiredPlan: 'pemula', built: true },
                    { key: 'riwayat', label: 'Riwayat Transaksi', href: '/riwayat', requiredPlan: 'pemula', built: true },
                    {
                        key: 'shift',
                        label: 'Shift Kasir',
                        href: '/shift',
                        featureName: 'Shift Kasir (Buka/Tutup & Selisih Kas)',
                        requiredPlan: 'starter',
                        built: true,
                        enforcePlanLock: true,
                        liveDot: hasOpenShift,
                    },
                    {
                        key: 'kds',
                        label: 'Kitchen Display (KDS)',
                        href: '/kds',
                        featureName: 'Kitchen Display System (KDS)',
                        requiredPlan: 'bisnis',
                        built: true,
                        enforcePlanLock: true,
                    },
                ],
            },
            {
                key: 'pelanggan-promo',
                label: 'Pelanggan & Member',
                icon: ShoppingBag,
                items: [
                    {
                        key: 'member',
                        label: 'Member & Poin',
                        href: '/member',
                        featureName: 'Member & Poin Pelanggan',
                        requiredPlan: 'bisnis',
                        built: true,
                        enforcePlanLock: true,
                    },
                ],
            },
            {
                key: 'dukungan',
                label: 'Bantuan',
                icon: LifeBuoy,
                items: [{ key: 'bantuan', label: 'Pusat Bantuan', href: '/bantuan', requiredPlan: 'pemula', built: true }],
            },
        ],
        [hasOpenShift],
    );

    const navGroups = isOwner ? ownerGroups : kasirGroups;

    const activeGroupKey = useMemo(() => {
        for (const group of navGroups) {
            if (group.items.some((item) => isActiveHref(item.href))) {
                return group.key;
            }
        }
        return null;
    }, [navGroups, currentUrl]);

    const [openGroups, setOpenGroups] = useState(() => ({
        penjualan: true,
        katalog: true,
    }));

    useEffect(() => {
        if (activeGroupKey) {
            setOpenGroups((prev) => (prev[activeGroupKey] ? prev : { ...prev, [activeGroupKey]: true }));
        }
    }, [activeGroupKey]);

    const toggleGroup = (key) => {
        setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const toggleCollapse = () => {
        setCollapsed((prev) => {
            const next = !prev;
            try {
                window.localStorage.setItem(SIDEBAR_COLLAPSE_KEY, next ? '1' : '0');
            } catch {
                // Abaikan jika penyimpanan lokal tidak tersedia
            }
            return next;
        });
    };

    const handleCompactGroupClick = (groupKey) => {
        setCollapsed(false);
        try {
            window.localStorage.setItem(SIDEBAR_COLLAPSE_KEY, '0');
        } catch {
            // Abaikan
        }
        setOpenGroups((prev) => ({ ...prev, [groupKey]: true }));
    };

    const isLockedByPlan = (item) => {
        if (item.requiredPlan === 'cashiers') {
            return !allowsCashiers;
        }
        if (item.requiredPlan === 'admin_chat') {
            return !allowsAdminChat;
        }
        return false;
    };

    const isComingSoon = (item) => !item.built && !item.action && !isLockedByPlan(item);

    const handleItemClick = (item) => {
        setDrawerOpen(false);

        if (item.action === 'packages') {
            showPackagesInfoAlert({ currentPlan: currentLicenseType });
            return;
        }

        if (item.action === 'help') {
            showHelpCenterInfo();
            return;
        }

        if (isLockedByPlan(item)) {
            showLockedFeatureAlert({
                featureName: item.featureName || item.label,
                requiredPlan: 'Langganan (1 Pemilik + 10 Kasir)',
                isKasir,
                currentPlan: currentLicenseType,
                onViewPackages: () => router.visit('/paket-langganan'),
            });
            return;
        }

        kasirSwal.fire({
            icon: 'info',
            iconColor: '#8B5A2B',
            title: item.featureName || item.label,
            text: `Fitur ini sudah termasuk dalam lisensi ${currentPlanLabel} Anda.`,
            confirmButtonText: 'Mengerti',
        });
    };

    const handleLogout = () => {
        setProfileMenuOpen(false);
        router.post('/keluar');
    };

    const initials = (user?.name || 'KK')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();

    const dashboardActive = isActiveHref('/dashboard');

    const renderSidebarBody = ({ isCompact = false, isMobile = false }) => (
        <div className="flex h-full flex-col bg-white text-[#1A110B]">
            {/* Baris Logo (Tinggi 64px sejajar presisi dengan Top Navbar Global) */}
            <div
                className={`flex h-[64px] shrink-0 items-center border-b border-[#E6DACB] ${
                    isCompact ? 'justify-center px-2' : 'justify-between px-5'
                }`}
            >
                <Link
                    href={isOwner ? '/dashboard' : '/kasir'}
                    onClick={() => setDrawerOpen(false)}
                    className="inline-flex min-w-0 items-center focus:outline-none"
                    title="KasirKopi"
                >
                    <BrandLogo size={26} showText={!isCompact} textClassName="text-[18.5px]" />
                </Link>

                {isMobile ? (
                    <button
                        type="button"
                        onClick={() => setDrawerOpen(false)}
                        aria-label="Tutup navigasi"
                        className="compact-control flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6DACB] bg-[#FAF6F0] text-[#4A3324] transition hover:bg-[#F1E6D8] hover:text-[#1A110B]"
                    >
                        <X className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                ) : (
                    !isCompact && (
                        <button
                            type="button"
                            onClick={toggleCollapse}
                            aria-label="Ringkas menu samping"
                            title="Ringkas menu samping"
                            className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] transition hover:bg-[#F5ECE2] hover:text-[#1A110B]"
                        >
                            <PanelLeftClose className="h-[17px] w-[17px]" aria-hidden="true" />
                        </button>
                    )
                )}
            </div>

            {/* Kartu Outlet & Paket Aktif (Terang & Kontras Tegas) */}
            {outlet && !isCompact && (
                <div className="shrink-0 px-3.5 pt-3.5 pb-2">
                    <div className="rounded-xl border border-[#E2D3C0] bg-[#FAF5EE] p-3">
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#8B5A2B] text-white shadow-2xs">
                                <Store className="h-[17px] w-[17px]" aria-hidden="true" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="truncate text-[13.5px] font-extrabold text-[#1A110B]">
                                    {outlet.name}
                                </div>
                                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#6E5644]">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
                                    <span>Aktif · {outlet.timezone_short || 'WIB'}</span>
                                </div>
                            </div>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#E8DACA] pt-2.5">
                            <span className="text-[11px] font-bold tracking-wide text-[#7A6250] uppercase">
                                Paket {currentPlanLabel}
                            </span>
                            {isOwner && (
                                <Link
                                    href="/paket-langganan"
                                    onClick={() => setDrawerOpen(false)}
                                    className="compact-control inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[11px] font-extrabold text-[#8B5A2B] ring-1 ring-[#DECBB6] transition hover:bg-[#8B5A2B] hover:text-white hover:ring-[#8B5A2B]"
                                >
                                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                                    <span>{currentLicenseType === 'offline_lifetime' ? 'Upgrade' : 'Kelola'}</span>
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Navigasi Utama */}
            <nav
                className={`sidebar-scroll flex-1 overflow-y-auto py-2.5 ${isCompact ? 'px-2' : 'px-3.5'}`}
                aria-label="Navigasi Utama"
            >
                {!isCompact && (
                    <div className="mb-1.5 px-2.5 text-[10.5px] font-extrabold tracking-[0.09em] text-[#8E7663] uppercase">
                        Menu Utama
                    </div>
                )}

                {/* Dashboard (Langsung untuk Owner) */}
                {isOwner && (
                    <div className="mb-1.5">
                        <Link
                            href="/dashboard"
                            onClick={() => setDrawerOpen(false)}
                            title={isCompact ? 'Dashboard' : undefined}
                            className={`touch-target flex min-h-[40px] items-center rounded-xl text-[13.5px] transition-all ${
                                isCompact ? 'justify-center px-2' : 'gap-2.5 px-3'
                            } ${
                                dashboardActive
                                    ? 'bg-[#8B5A2B] font-bold text-white shadow-[0_6px_16px_-6px_rgba(139,90,43,0.6)]'
                                    : 'font-semibold text-[#23150E] hover:bg-[#F5EDE3] hover:text-[#1A110B]'
                            }`}
                        >
                            <LayoutDashboard
                                className={`h-[17px] w-[17px] shrink-0 ${
                                    dashboardActive ? 'text-white' : 'text-[#8B5A2B]'
                                }`}
                                strokeWidth={dashboardActive ? 2.3 : 2}
                                aria-hidden="true"
                            />
                            {!isCompact && <span className="truncate">Dashboard</span>}
                        </Link>
                    </div>
                )}

                {/* Modul POS Berkelompok */}
                <div className="space-y-1">
                    {navGroups.map((group) => {
                        const GroupIcon = group.icon;
                        const isExpanded = Boolean(openGroups[group.key]);
                        const hasActiveChild = group.items.some((item) => isActiveHref(item.href));
                        const groupBadgeCount = group.items.reduce((sum, item) => sum + (item.badgeCount || 0), 0);

                        if (isCompact) {
                            return (
                                <button
                                    key={group.key}
                                    type="button"
                                    onClick={() => handleCompactGroupClick(group.key)}
                                    title={group.label}
                                    className={`compact-control relative flex h-[40px] w-full items-center justify-center rounded-xl transition ${
                                        hasActiveChild
                                            ? 'bg-[#8B5A2B] text-white shadow-sm'
                                            : 'text-[#6A5342] hover:bg-[#F5EDE3] hover:text-[#1A110B]'
                                    }`}
                                >
                                    <GroupIcon
                                        className="h-[18px] w-[18px]"
                                        strokeWidth={hasActiveChild ? 2.2 : 2}
                                        aria-hidden="true"
                                    />
                                    {groupBadgeCount > 0 && (
                                        <span className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-[#DC2626] ring-2 ring-white" />
                                    )}
                                </button>
                            );
                        }

                        return (
                            <div key={group.key}>
                                <button
                                    type="button"
                                    onClick={() => toggleGroup(group.key)}
                                    aria-expanded={isExpanded}
                                    className={`compact-control flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 text-[13.5px] transition ${
                                        hasActiveChild
                                            ? 'bg-[#F7EFE5] font-bold text-[#1A110B]'
                                            : 'font-semibold text-[#2B1C14] hover:bg-[#F6EFE7] hover:text-[#1A110B]'
                                    }`}
                                >
                                    <span className="flex min-w-0 items-center gap-2.5">
                                        <GroupIcon
                                            className={`h-[17px] w-[17px] shrink-0 ${
                                                hasActiveChild ? 'text-[#8B5A2B]' : 'text-[#7D5E47]'
                                            }`}
                                            strokeWidth={hasActiveChild ? 2.3 : 2}
                                            aria-hidden="true"
                                        />
                                        <span className="truncate">{group.label}</span>
                                    </span>

                                    <span className="flex shrink-0 items-center gap-1.5">
                                        {!isExpanded && groupBadgeCount > 0 && (
                                            <span className="rounded-full bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
                                                {groupBadgeCount}
                                            </span>
                                        )}
                                        <ChevronDown
                                            className={`h-4 w-4 text-[#8B7564] transition-transform duration-150 ${
                                                isExpanded ? 'rotate-0' : '-rotate-90'
                                            }`}
                                            aria-hidden="true"
                                        />
                                    </span>
                                </button>

                                {isExpanded && (
                                    <div className="mt-1 ml-[19px] space-y-0.5 border-l-2 border-[#EADFD2] pl-3 pb-1.5">
                                        {group.items.map((item) => {
                                            const active = isActiveHref(item.href);
                                            const locked = isLockedByPlan(item);
                                            const comingSoon = isComingSoon(item);
                                            const planLabel = LICENSE_LABELS[item.requiredLicense || item.requiredPlan] || 'Langganan';

                                            if (item.href && !locked) {
                                                return (
                                                    <Link
                                                        key={item.key}
                                                        href={item.href}
                                                        onClick={() => setDrawerOpen(false)}
                                                        className={`touch-target flex min-h-[36px] items-center justify-between gap-2 rounded-lg px-2.5 text-[13px] transition-all ${
                                                            active
                                                                ? 'bg-[#8B5A2B] font-bold text-white shadow-[0_4px_12px_-4px_rgba(139,90,43,0.55)]'
                                                                : 'font-semibold text-[#3C2B20] hover:bg-[#F5EDE3] hover:text-[#1A110B]'
                                                        }`}
                                                    >
                                                        <span className="truncate">{item.label}</span>
                                                        {item.badgeCount > 0 ? (
                                                            <span
                                                                className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
                                                                    active
                                                                        ? 'bg-white text-[#8B5A2B]'
                                                                        : 'bg-[#FEE2E2] text-[#B91C1C]'
                                                                }`}
                                                            >
                                                                {item.badgeCount}
                                                            </span>
                                                        ) : (
                                                            item.liveDot && (
                                                                <span
                                                                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                                                                        active
                                                                            ? 'bg-white/20 text-white'
                                                                            : 'bg-[#DCFCE7] text-[#15803D]'
                                                                    }`}
                                                                >
                                                                    <span
                                                                        className={`h-1.5 w-1.5 rounded-full ${
                                                                            active ? 'bg-white' : 'bg-[#16A34A]'
                                                                        }`}
                                                                    />
                                                                    <span>Aktif</span>
                                                                </span>
                                                            )
                                                        )}
                                                    </Link>
                                                );
                                            }

                                            return (
                                                <button
                                                    key={item.key}
                                                    type="button"
                                                    onClick={() => handleItemClick(item)}
                                                    className={`compact-control flex min-h-[36px] w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-[13px] transition ${
                                                        locked
                                                            ? 'font-medium text-[#6F5C4D] hover:bg-[#FAF5EE] hover:text-[#2B1C14]'
                                                            : 'font-semibold text-[#3C2B20] hover:bg-[#F5EDE3] hover:text-[#1A110B]'
                                                    }`}
                                                >
                                                    <span className="truncate">{item.label}</span>
                                                    {locked ? (
                                                        <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E5D7C6] bg-[#FAF6F0] px-1.5 py-0.5 text-[10px] font-bold text-[#7C5A3B]">
                                                            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                                                            <span>{planLabel}</span>
                                                        </span>
                                                    ) : (
                                                        comingSoon && (
                                                            <span className="inline-flex shrink-0 items-center rounded-md border border-[#EEDCC7] bg-[#FAF1E6] px-1.5 py-0.5 text-[10px] font-bold text-[#8B5A2B]">
                                                                Segera
                                                            </span>
                                                        )
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </nav>

            {/* Tombol Perlebar Saat Mode Ringkas */}
            {!isMobile && isCompact && (
                <div className="flex shrink-0 justify-center pb-2.5">
                    <button
                        type="button"
                        onClick={toggleCollapse}
                        aria-label="Perlebar menu samping"
                        title="Perlebar menu samping"
                        className="compact-control flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5D7C6] bg-[#FAF6F0] text-[#7A5431] transition hover:bg-[#8B5A2B] hover:text-white"
                    >
                        <PanelLeftOpen className="h-[17px] w-[17px]" aria-hidden="true" />
                    </button>
                </div>
            )}

            {/* Footer Akun Ringkas */}
            {user && (
                <div className={`shrink-0 border-t border-[#E6DACB] bg-[#FCF9F5] py-3 ${isCompact ? 'px-2' : 'px-3.5'}`}>
                    <div
                        className={`flex items-center ${
                            isCompact ? 'flex-col gap-2' : 'justify-between gap-2.5 px-1'
                        }`}
                    >
                        <div className="flex min-w-0 items-center gap-2.5">
                            <div
                                title={isCompact ? `${user.name} (${isOwner ? 'Pemilik Outlet' : 'Kasir'})` : undefined}
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#8B5A2B] text-[12px] font-extrabold text-white shadow-2xs"
                            >
                                {initials}
                            </div>
                            {!isCompact && (
                                <div className="min-w-0">
                                    <div className="truncate text-[13px] font-bold leading-tight text-[#1A110B]">
                                        {user.name}
                                    </div>
                                    <div className="mt-0.5 truncate text-[11px] font-semibold text-[#7A6250]">
                                        {isOwner ? 'Pemilik Outlet' : 'Kasir'}
                                    </div>
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            aria-label="Keluar dari akun"
                            title="Keluar"
                            className="compact-control flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-transparent text-[#7A6250] transition hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        >
                            <LogOut className="h-[16px] w-[16px]" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );

    return (
        <div className="min-h-dvh bg-[#F4EFE8] text-[#1A110B]">
            {/* Sidebar Desktop (Putih Tajam + Batas & Bayangan Terdefinisi) */}
            <aside
                className={`no-print fixed inset-y-0 left-0 z-30 hidden border-r border-[#E2D6C7] shadow-[2px_0_18px_-8px_rgba(31,20,14,0.10)] transition-[width] duration-200 ease-out lg:block ${
                    collapsed ? 'w-[74px]' : 'w-[264px]'
                }`}
            >
                {renderSidebarBody({ isCompact: collapsed, isMobile: false })}
            </aside>

            {/* Drawer Mobile & Tablet */}
            {drawerOpen && (
                <div className="no-print fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-[#1A110B]/35 backdrop-blur-[2px]"
                        onClick={() => setDrawerOpen(false)}
                        aria-hidden="true"
                    />
                    <div className="relative z-10 flex w-[280px] max-w-[85vw] flex-col shadow-[0_20px_50px_rgba(26,17,11,0.22)]">
                        {renderSidebarBody({ isCompact: false, isMobile: true })}
                    </div>
                </div>
            )}

            {/* Area Konten Utama */}
            <div
                className={`flex min-h-dvh flex-col transition-[padding-left] duration-200 ease-out ${
                    collapsed ? 'lg:pl-[74px]' : 'lg:pl-[264px]'
                }`}
            >
                {/* TOP NAVBAR GLOBAL (HANYA BREADCRUMB & UTILITAS AKUN) */}
                <header className="no-print sticky top-0 z-20 flex h-[64px] items-center justify-between gap-3 border-b border-[#E2D6C7] bg-white/95 px-4 shadow-[0_1px_10px_-6px_rgba(31,20,14,0.08)] backdrop-blur-md sm:px-7">
                    {/* Kiri: Tombol Drawer Mobile + Breadcrumb Ringkas */}
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setDrawerOpen(true)}
                            aria-label="Buka menu navigasi"
                            className="compact-control flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E2D6C7] bg-[#FAF6F0] text-[#2B1C14] transition hover:bg-[#F1E6D8] lg:hidden"
                        >
                            <MenuIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                        </button>

                        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[13px]">
                            {outlet?.name && (
                                <>
                                    <span className="hidden truncate font-semibold text-[#7A6250] sm:inline">
                                        {outlet.name}
                                    </span>
                                    <span className="hidden text-[#C9B6A2] sm:inline" aria-hidden="true">
                                        /
                                    </span>
                                </>
                            )}
                            <span className="truncate font-extrabold text-[#1A110B]">
                                {breadcrumbLabel || title || 'KasirKopi'}
                            </span>
                        </nav>
                    </div>

                    {/* Kanan: Utilitas Global Saja (Status Outlet, Notifikasi Stok, Profil Akun) */}
                    <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
                        {outlet && (
                            <div className="hidden items-center gap-1.5 rounded-full border border-[#E6DACB] bg-[#FAF6F0] px-3 py-1.5 text-[11.5px] font-bold text-[#5C4433] md:inline-flex">
                                <span className="h-2 w-2 rounded-full bg-[#16A34A]" aria-hidden="true" />
                                <span>{outlet.timezone_short || 'WIB'}</span>
                                <span className="text-[#C7B39E]">·</span>
                                <span className="text-[#7C4D25]">Paket {currentPlanLabel}</span>
                            </div>
                        )}

                        {/* Notifikasi Stok Menipis (Khusus Owner) */}
                        {isOwner && (
                            <Link
                                href="/stok"
                                title={
                                    lowStockCount > 0
                                        ? `${lowStockCount} menu stok menipis — klik untuk isi ulang`
                                        : 'Pantau stok produk'
                                }
                                aria-label="Notifikasi stok produk"
                                className="compact-control relative flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-[#E2D6C7] bg-[#FAF6F0] text-[#4A3425] transition hover:border-[#C9B196] hover:bg-[#F3E9DC] hover:text-[#1A110B]"
                            >
                                <Bell className="h-[17px] w-[17px]" aria-hidden="true" />
                                {lowStockCount > 0 && (
                                    <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-extrabold tabular-nums text-white ring-2 ring-white">
                                        {lowStockCount > 9 ? '9+' : lowStockCount}
                                    </span>
                                )}
                            </Link>
                        )}

                        {/* Dropdown Profil Akun */}
                        {user && (
                            <div className="relative" ref={profileMenuRef}>
                                <button
                                    type="button"
                                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                                    aria-expanded={profileMenuOpen}
                                    aria-haspopup="menu"
                                    className="compact-control flex h-[38px] items-center gap-2 rounded-xl border border-[#E2D6C7] bg-white px-2 pr-2.5 transition hover:border-[#C9B196] hover:bg-[#FAF6F0]"
                                >
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#8B5A2B] text-[10.5px] font-extrabold text-white">
                                        {initials}
                                    </span>
                                    <span className="hidden max-w-[120px] truncate text-[12.5px] font-bold text-[#1A110B] sm:inline">
                                        {user.name}
                                    </span>
                                    <ChevronDown
                                        className={`hidden h-3.5 w-3.5 text-[#7A6250] transition-transform sm:block ${
                                            profileMenuOpen ? 'rotate-180' : ''
                                        }`}
                                        aria-hidden="true"
                                    />
                                </button>

                                {profileMenuOpen && (
                                    <div
                                        role="menu"
                                        className="absolute right-0 mt-2 w-[230px] overflow-hidden rounded-2xl border border-[#E2D6C7] bg-white p-1.5 shadow-[0_16px_40px_-10px_rgba(26,17,11,0.18)]"
                                    >
                                        <div className="border-b border-[#F2E9DF] px-3 py-2.5">
                                            <div className="truncate text-[13px] font-extrabold text-[#1A110B]">
                                                {user.name}
                                            </div>
                                            <div className="truncate text-[11.5px] font-medium text-[#7A6250]">
                                                {outlet?.name} · Paket {currentPlanLabel}
                                            </div>
                                        </div>

                                        <div className="py-1">
                                            {isOwner && (
                                                <>
                                                    <Link
                                                        href="/pengaturan"
                                                        onClick={() => setProfileMenuOpen(false)}
                                                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#2B1C14] transition hover:bg-[#FAF5EE]"
                                                    >
                                                        <Settings className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                                        <span>Pengaturan Outlet</span>
                                                    </Link>
                                                    <Link
                                                        href="/paket-langganan"
                                                        onClick={() => setProfileMenuOpen(false)}
                                                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-semibold text-[#2B1C14] transition hover:bg-[#FAF5EE]"
                                                    >
                                                        <Sparkles className="h-4 w-4 text-[#D98A2B]" aria-hidden="true" />
                                                        <span>Paket &amp; Langganan</span>
                                                    </Link>
                                                </>
                                            )}
                                            <button
                                                type="button"
                                                onClick={handleLogout}
                                                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-bold text-[#DC2626] transition hover:bg-[#FEF2F2]"
                                            >
                                                <LogOut className="h-4 w-4" aria-hidden="true" />
                                                <span>Keluar dari Akun</span>
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </header>

                <main className={fullBleed ? 'flex-1' : 'flex-1 px-4 py-5 sm:px-7 sm:py-6'}>
                    {!fullBleed && (title || subtitle || headerActions) && (
                        <div className="no-print mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                            <div className="min-w-0">
                                {title && (
                                    <h1 className="text-[21px] leading-tight font-extrabold tracking-[-0.02em] text-[#1A110B] sm:text-[23px]">
                                        {title}
                                    </h1>
                                )}
                                {subtitle && (
                                    <p className="mt-1 text-[13px] font-medium text-[#6E5644]">{subtitle}</p>
                                )}
                            </div>
                            {headerActions && (
                                <div className="flex shrink-0 flex-wrap items-center gap-2">{headerActions}</div>
                            )}
                        </div>
                    )}
                    {children}
                </main>
            </div>
        </div>
    );
}
