import { useEffect, useMemo, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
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
    X,
} from 'lucide-react';
import BrandLogo from '../Components/BrandLogo';
import { kasirSwal, kasirToast, showLockedFeatureAlert, showPackagesInfoAlert } from '../utils/swal';

const SIDEBAR_COLLAPSE_KEY = 'kasirkopi_sidebar_collapsed';

const PLAN_RANK = {
    pemula: 0,
    starter: 1,
    bisnis: 2,
};

const PLAN_LABELS = {
    pemula: 'Pemula',
    starter: 'Starter',
    bisnis: 'Bisnis',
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

export default function AppLayout({ title, subtitle, headerActions, fullBleed = false, children }) {
    const { auth, flash } = usePage().props;
    const currentUrl = usePage().url;
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(readInitialCollapsed);

    const user = auth?.user;
    const outlet = auth?.outlet;
    const lowStockCount = auth?.low_stock_count || 0;
    const isOwner = user?.role === 'owner';
    const isKasir = user?.role === 'kasir';

    const currentPlanKey = String(outlet?.subscription_plan || 'pemula').toLowerCase();
    const currentPlanLabel = PLAN_LABELS[currentPlanKey] || 'Pemula';
    const currentPlanRank = PLAN_RANK[currentPlanKey] ?? 0;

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

    const isActiveHref = (href) => {
        if (!href) {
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
    // Fitur yang sudah selesai pada uji coba MVP langsung dapat dibuka; fitur di atas paket aktif tampil dengan ikon gembok.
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
                        featureName: 'Shift Kasir (Buka/Tutup & Selisih Kas)',
                        requiredPlan: 'starter',
                        built: false,
                    },
                    {
                        key: 'kds',
                        label: 'Kitchen Display (KDS)',
                        featureName: 'Kitchen Display System (KDS)',
                        requiredPlan: 'bisnis',
                        built: false,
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
                        featureName: 'Impor Menu (CSV, XML, XLSX)',
                        requiredPlan: 'starter',
                        built: false,
                    },
                    {
                        key: 'hpp',
                        label: 'Harga Modal & HPP',
                        featureName: 'Harga Modal per Produk & HPP',
                        requiredPlan: 'bisnis',
                        built: false,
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
                        featureName: 'Laporan Lengkap (Mingguan, Bulanan, Per Kasir, Profit)',
                        requiredPlan: 'bisnis',
                        built: false,
                    },
                    {
                        key: 'ekspor',
                        label: 'Ekspor Data',
                        featureName: 'Ekspor Data (CSV, XML, XLSX)',
                        requiredPlan: 'starter',
                        built: false,
                    },
                ],
            },
            {
                key: 'toko-pelanggan',
                label: 'Toko & Pelanggan',
                icon: ShoppingBag,
                items: [
                    {
                        key: 'toko-online',
                        label: 'Toko Online & Antar',
                        featureName: 'Link Toko Online & Pesanan Antar',
                        requiredPlan: 'starter',
                        built: false,
                    },
                    {
                        key: 'member',
                        label: 'Member & Poin',
                        featureName: 'Member & Poin Pelanggan',
                        requiredPlan: 'bisnis',
                        built: false,
                    },
                    {
                        key: 'voucher',
                        label: 'Voucher & Promo',
                        featureName: 'Voucher & Promo Pelanggan',
                        requiredPlan: 'bisnis',
                        built: false,
                    },
                ],
            },
            {
                key: 'outlet',
                label: 'Outlet & Tim',
                icon: Settings,
                items: [
                    { key: 'kasir-akun', label: 'Akun Kasir', href: '/kasir-akun', requiredPlan: 'starter', built: true },
                    { key: 'pengaturan', label: 'Pengaturan Outlet', href: '/pengaturan', requiredPlan: 'pemula', built: true },
                    {
                        key: 'paket',
                        label: 'Paket & Langganan',
                        action: 'packages',
                        requiredPlan: 'pemula',
                        built: true,
                    },
                ],
            },
            {
                key: 'dukungan',
                label: 'Bantuan',
                icon: LifeBuoy,
                items: [
                    { key: 'bantuan', label: 'Pusat Bantuan', action: 'help', requiredPlan: 'pemula', built: true },
                    {
                        key: 'chat-admin',
                        label: 'Chat dengan Admin',
                        featureName: 'Chat Langsung dengan Admin',
                        requiredPlan: 'starter',
                        built: false,
                    },
                ],
            },
        ],
        [lowStockCount],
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
                        featureName: 'Shift Kasir',
                        requiredPlan: 'starter',
                        built: false,
                    },
                    {
                        key: 'kds',
                        label: 'Kitchen Display (KDS)',
                        featureName: 'Kitchen Display System (KDS)',
                        requiredPlan: 'bisnis',
                        built: false,
                    },
                ],
            },
            {
                key: 'toko-pelanggan',
                label: 'Pesanan & Member',
                icon: ShoppingBag,
                items: [
                    {
                        key: 'toko-online',
                        label: 'Pesanan Antar',
                        featureName: 'Pesanan Antar dari Toko Online',
                        requiredPlan: 'starter',
                        built: false,
                    },
                    {
                        key: 'member',
                        label: 'Member & Poin',
                        featureName: 'Member & Poin Pelanggan',
                        requiredPlan: 'bisnis',
                        built: false,
                    },
                ],
            },
            {
                key: 'dukungan',
                label: 'Bantuan',
                icon: LifeBuoy,
                items: [{ key: 'bantuan', label: 'Pusat Bantuan', action: 'help', requiredPlan: 'pemula', built: true }],
            },
        ],
        [],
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

    const isItemLocked = (item) => {
        if (item.built) {
            return false;
        }
        const neededRank = PLAN_RANK[item.requiredPlan] ?? 0;
        return currentPlanRank < neededRank || !item.built;
    };

    const handleItemClick = (item) => {
        setDrawerOpen(false);

        if (item.action === 'packages') {
            showPackagesInfoAlert({ currentPlan: currentPlanKey });
            return;
        }

        if (item.action === 'help') {
            showHelpCenterInfo();
            return;
        }

        const planName = PLAN_LABELS[item.requiredPlan] || 'Starter';
        showLockedFeatureAlert({
            featureName: item.featureName || item.label,
            requiredPlan: planName,
            isKasir,
            currentPlan: currentPlanKey,
        });
    };

    const handleLogout = () => {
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
        <div className="flex h-full flex-col bg-white text-[#23140C]">
            {/* Baris Logo */}
            <div
                className={`flex h-[60px] shrink-0 items-center border-b border-[#EFE8DF] ${
                    isCompact ? 'justify-center px-2' : 'justify-between px-4'
                }`}
            >
                <Link
                    href={isOwner ? '/dashboard' : '/kasir'}
                    onClick={() => setDrawerOpen(false)}
                    className="inline-flex min-w-0 items-center focus:outline-none"
                    title="KasirKopi"
                >
                    <BrandLogo size={25} showText={!isCompact} textClassName="text-[17px]" />
                </Link>

                {isMobile ? (
                    <button
                        type="button"
                        onClick={() => setDrawerOpen(false)}
                        aria-label="Tutup navigasi"
                        className="compact-control flex h-9 w-9 items-center justify-center rounded-lg text-[#786252] transition hover:bg-[#F5EFE8] hover:text-[#23140C]"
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
                            className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#947E6C] transition hover:bg-[#F5EFE8] hover:text-[#23140C]"
                        >
                            <PanelLeftClose className="h-[16px] w-[16px]" aria-hidden="true" />
                        </button>
                    )
                )}
            </div>

            {/* Baris Outlet & Paket Aktif */}
            {outlet && !isCompact && (
                <div className="shrink-0 border-b border-[#F3ECE3] px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                            <div className="truncate text-[13.5px] font-bold text-[#23140C]">{outlet.name}</div>
                            <div className="mt-0.5 text-[11.5px] font-medium text-[#8B7665]">
                                Zona {outlet.timezone_short || 'WIB'}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => showPackagesInfoAlert({ currentPlan: currentPlanKey })}
                            title="Lihat perbandingan paket langganan"
                            className="compact-control shrink-0 rounded-full border border-[#E6D6C3] bg-[#FAF5EE] px-2.5 py-1 text-[11px] font-semibold text-[#7A4B22] transition hover:border-[#CFAF8B] hover:bg-[#F4EAE0]"
                        >
                            {currentPlanLabel}
                        </button>
                    </div>
                </div>
            )}

            {/* Navigasi Utama */}
            <nav
                className={`sidebar-scroll flex-1 overflow-y-auto py-3 ${isCompact ? 'px-2' : 'px-3'}`}
                aria-label="Navigasi Utama"
            >
                {/* Dashboard (Langsung untuk Owner) */}
                {isOwner && (
                    <div className="mb-1">
                        <Link
                            href="/dashboard"
                            onClick={() => setDrawerOpen(false)}
                            title={isCompact ? 'Dashboard' : undefined}
                            className={`touch-target flex min-h-[38px] items-center rounded-lg text-[13.5px] transition ${
                                isCompact ? 'justify-center px-2' : 'gap-2.5 px-3'
                            } ${
                                dashboardActive
                                    ? 'bg-[#F5ECE2] font-semibold text-[#6A3E18]'
                                    : 'font-medium text-[#4A372A] hover:bg-[#FAF6F1] hover:text-[#23140C]'
                            }`}
                        >
                            <LayoutDashboard
                                className={`h-[17px] w-[17px] shrink-0 ${
                                    dashboardActive ? 'text-[#8B5A2B]' : 'text-[#8B7564]'
                                }`}
                                strokeWidth={dashboardActive ? 2.2 : 1.9}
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
                                    className={`compact-control relative flex h-[40px] w-full items-center justify-center rounded-lg transition ${
                                        hasActiveChild
                                            ? 'bg-[#F5ECE2] text-[#8B5A2B]'
                                            : 'text-[#8B7564] hover:bg-[#FAF6F1] hover:text-[#23140C]'
                                    }`}
                                >
                                    <GroupIcon className="h-[18px] w-[18px]" strokeWidth={hasActiveChild ? 2.2 : 1.9} aria-hidden="true" />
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
                                    className={`compact-control flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg px-3 text-[13.5px] transition ${
                                        hasActiveChild
                                            ? 'font-semibold text-[#23140C]'
                                            : 'font-medium text-[#4A372A] hover:bg-[#FAF6F1] hover:text-[#23140C]'
                                    }`}
                                >
                                    <span className="flex min-w-0 items-center gap-2.5">
                                        <GroupIcon
                                            className={`h-[17px] w-[17px] shrink-0 ${
                                                hasActiveChild ? 'text-[#8B5A2B]' : 'text-[#8B7564]'
                                            }`}
                                            strokeWidth={hasActiveChild ? 2.2 : 1.9}
                                            aria-hidden="true"
                                        />
                                        <span className="truncate">{group.label}</span>
                                    </span>

                                    <span className="flex shrink-0 items-center gap-1.5">
                                        {!isExpanded && groupBadgeCount > 0 && (
                                            <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
                                        )}
                                        <ChevronDown
                                            className={`h-4 w-4 text-[#A48F7E] transition-transform duration-150 ${
                                                isExpanded ? 'rotate-0' : '-rotate-90'
                                            }`}
                                            aria-hidden="true"
                                        />
                                    </span>
                                </button>

                                {isExpanded && (
                                    <div className="mt-0.5 ml-[20px] space-y-0.5 border-l border-[#EDE4D9] pl-2.5 pb-1">
                                        {group.items.map((item) => {
                                            const active = isActiveHref(item.href);
                                            const locked = isItemLocked(item);
                                            const planLabel = PLAN_LABELS[item.requiredPlan];

                                            if (item.href && !locked) {
                                                return (
                                                    <Link
                                                        key={item.key}
                                                        href={item.href}
                                                        onClick={() => setDrawerOpen(false)}
                                                        className={`touch-target flex min-h-[35px] items-center justify-between gap-2 rounded-lg px-2.5 text-[13px] transition ${
                                                            active
                                                                ? 'bg-[#F5ECE2] font-semibold text-[#6A3E18]'
                                                                : 'font-medium text-[#5E4A3B] hover:bg-[#FAF6F1] hover:text-[#23140C]'
                                                        }`}
                                                    >
                                                        <span className="truncate">{item.label}</span>
                                                        {item.badgeCount > 0 && (
                                                            <span className="shrink-0 rounded-md bg-[#FEE2E2] px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums text-[#B91C1C]">
                                                                {item.badgeCount}
                                                            </span>
                                                        )}
                                                    </Link>
                                                );
                                            }

                                            return (
                                                <button
                                                    key={item.key}
                                                    type="button"
                                                    onClick={() => handleItemClick(item)}
                                                    className={`compact-control flex min-h-[35px] w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-[13px] transition ${
                                                        locked
                                                            ? 'font-normal text-[#968374] hover:bg-[#FAF6F1] hover:text-[#66503F]'
                                                            : 'font-medium text-[#5E4A3B] hover:bg-[#FAF6F1] hover:text-[#23140C]'
                                                    }`}
                                                >
                                                    <span className="truncate">{item.label}</span>
                                                    {locked && (
                                                        <span className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-medium text-[#A38C78]">
                                                            <Lock className="h-3 w-3" aria-hidden="true" />
                                                            <span>{planLabel}</span>
                                                        </span>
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
                <div className="flex shrink-0 justify-center pb-2">
                    <button
                        type="button"
                        onClick={toggleCollapse}
                        aria-label="Perlebar menu samping"
                        title="Perlebar menu samping"
                        className="compact-control flex h-9 w-9 items-center justify-center rounded-lg text-[#8B7564] transition hover:bg-[#F5EFE8] hover:text-[#23140C]"
                    >
                        <PanelLeftOpen className="h-[17px] w-[17px]" aria-hidden="true" />
                    </button>
                </div>
            )}

            {/* Footer Akun */}
            {user && (
                <div className={`shrink-0 border-t border-[#EFE8DF] py-3 ${isCompact ? 'px-2' : 'px-3.5'}`}>
                    <div
                        className={`flex items-center ${
                            isCompact ? 'flex-col gap-2' : 'justify-between gap-2.5 px-1'
                        }`}
                    >
                        <div className="flex min-w-0 items-center gap-2.5">
                            <div
                                title={isCompact ? `${user.name} (${isOwner ? 'Pemilik Outlet' : 'Kasir'})` : undefined}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F4EAE0] text-[11.5px] font-bold text-[#7A4B22]"
                            >
                                {initials}
                            </div>
                            {!isCompact && (
                                <div className="min-w-0">
                                    <div className="truncate text-[13px] font-semibold leading-tight text-[#23140C]">
                                        {user.name}
                                    </div>
                                    <div className="mt-0.5 truncate text-[11px] font-medium text-[#8B7665]">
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
                            className="compact-control flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#947E6C] transition hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                        >
                            <LogOut className="h-[16px] w-[16px]" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );

    return (
        <div className="min-h-dvh bg-[#F7F4EF] text-[#23140C]">
            {/* Sidebar Desktop */}
            <aside
                className={`no-print fixed inset-y-0 left-0 z-30 hidden border-r border-[#ECE4DA] transition-[width] duration-200 ease-out lg:block ${
                    collapsed ? 'w-[72px]' : 'w-[260px]'
                }`}
            >
                {renderSidebarBody({ isCompact: collapsed, isMobile: false })}
            </aside>

            {/* Drawer Mobile & Tablet */}
            {drawerOpen && (
                <div className="no-print fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-[#23140C]/40 backdrop-blur-[2px]"
                        onClick={() => setDrawerOpen(false)}
                        aria-hidden="true"
                    />
                    <div className="relative z-10 flex w-[276px] max-w-[85vw] flex-col shadow-[0_20px_50px_rgba(35,20,12,0.22)]">
                        {renderSidebarBody({ isCompact: false, isMobile: true })}
                    </div>
                </div>
            )}

            {/* Area Konten Utama */}
            <div
                className={`flex min-h-dvh flex-col transition-[padding-left] duration-200 ease-out ${
                    collapsed ? 'lg:pl-[72px]' : 'lg:pl-[260px]'
                }`}
            >
                <header className="no-print sticky top-0 z-20 flex h-[60px] items-center justify-between gap-3 border-b border-[#ECE4DA] bg-white/90 px-4 backdrop-blur-md sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setDrawerOpen(true)}
                            aria-label="Buka menu navigasi"
                            className="compact-control flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E6DACB] bg-[#FAF6F1] text-[#4F3929] transition hover:bg-[#F3EAE0] lg:hidden"
                        >
                            <MenuIcon className="h-[19px] w-[19px]" aria-hidden="true" />
                        </button>
                        <div className="min-w-0">
                            {title && (
                                <h1 className="truncate text-[16.5px] font-bold tracking-[-0.015em] text-[#23140C] sm:text-[18px]">
                                    {title}
                                </h1>
                            )}
                            {subtitle && (
                                <p className="hidden truncate text-[12px] font-medium text-[#8B7665] sm:block">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    </div>

                    {headerActions && <div className="flex shrink-0 items-center gap-2">{headerActions}</div>}
                </header>

                <main className={fullBleed ? 'flex-1' : 'flex-1 px-4 py-5 sm:px-7 sm:py-6'}>{children}</main>
            </div>
        </div>
    );
}
