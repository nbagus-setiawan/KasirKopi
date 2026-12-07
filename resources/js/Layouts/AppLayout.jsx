import { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    Award,
    BarChart3,
    ChevronDown,
    Clock,
    Coffee,
    LayoutDashboard,
    Lock,
    LogOut,
    Menu as MenuIcon,
    MonitorSmartphone,
    Package,
    PanelLeftClose,
    PanelLeftOpen,
    ReceiptText,
    Settings,
    Store,
    Users,
    X,
} from 'lucide-react';
import BrandLogo from '../Components/BrandLogo';
import { kasirToast, showLockedFeatureAlert } from '../utils/swal';

const LOCKED_PACKAGE_MENUS = [
    { key: 'shift', label: 'Shift Kasir', featureName: 'Shift Kasir', requiredPlan: 'Starter', icon: Clock },
    { key: 'toko', label: 'Toko Online', featureName: 'Link Toko Online & Pesanan Antar', requiredPlan: 'Starter', icon: Store },
    { key: 'member', label: 'Member & Poin', featureName: 'Member & Poin Pelanggan', requiredPlan: 'Bisnis', icon: Award },
];

const SIDEBAR_COLLAPSE_KEY = 'kasirkopi_sidebar_collapsed';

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
    const [lockedOpen, setLockedOpen] = useState(true);

    const user = auth?.user;
    const outlet = auth?.outlet;
    const lowStockCount = auth?.low_stock_count || 0;
    const isOwner = user?.role === 'owner';
    const isKasir = user?.role === 'kasir';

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

    const overviewMenus = isOwner
        ? [
              { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
              { label: 'Riwayat Transaksi', href: '/riwayat', icon: ReceiptText },
              { label: 'Laporan Harian', href: '/laporan', icon: BarChart3 },
          ]
        : [{ label: 'Riwayat Transaksi', href: '/riwayat', icon: ReceiptText }];

    const outletMenus = isOwner
        ? [
              { label: 'Menu & Kategori', href: '/menu', icon: Coffee },
              { label: 'Stok Produk', href: '/stok', icon: Package, badgeCount: lowStockCount },
              { label: 'Akun Kasir', href: '/kasir-akun', icon: Users },
              { label: 'Pengaturan', href: '/pengaturan', icon: Settings },
          ]
        : [];

    const isActive = (href) => currentUrl === href || currentUrl.startsWith(`${href}/`) || currentUrl.startsWith(`${href}?`);
    const isPosActive = isActive('/kasir');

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

    const outletInitial = (outlet?.name || 'K').trim().charAt(0).toUpperCase();

    const renderNavLink = (item, isCompact) => {
        const Icon = item.icon;
        const active = isActive(item.href);

        return (
            <Link
                key={item.href}
                href={item.href}
                title={isCompact ? item.label : undefined}
                onClick={() => setDrawerOpen(false)}
                className={`touch-target group relative flex min-h-[40px] items-center rounded-[10px] text-[13.5px] transition-all duration-150 ${
                    isCompact ? 'justify-center px-2' : 'justify-between gap-2.5 px-3'
                } ${
                    active
                        ? 'bg-white font-semibold text-[#23140C] shadow-[0_1px_2px_rgba(35,20,12,0.06)] ring-1 ring-[#E6DACB]'
                        : 'font-medium text-[#5E4939] hover:bg-[#EAE1D5]/70 hover:text-[#23140C]'
                }`}
            >
                {active && (
                    <span
                        aria-hidden="true"
                        className="absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-[#8B5A2B]"
                    />
                )}

                <span className={`flex min-w-0 items-center ${isCompact ? 'justify-center' : 'gap-2.5'}`}>
                    <Icon
                        className={`h-[17px] w-[17px] shrink-0 transition-colors ${
                            active ? 'text-[#8B5A2B]' : 'text-[#8B7564] group-hover:text-[#4F3929]'
                        }`}
                        strokeWidth={active ? 2.2 : 1.9}
                        aria-hidden="true"
                    />
                    {!isCompact && <span className="truncate">{item.label}</span>}
                </span>

                {item.badgeCount > 0 && (
                    <span
                        className={
                            isCompact
                                ? 'absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#DC2626] ring-2 ring-[#F3ECE3]'
                                : 'shrink-0 rounded-md bg-[#FEE2E2] px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-[#B91C1C]'
                        }
                    >
                        {!isCompact && item.badgeCount}
                    </span>
                )}
            </Link>
        );
    };

    const renderSidebarBody = ({ isCompact = false, isMobile = false }) => (
        <div className="flex h-full flex-col bg-[#F3ECE3] text-[#23140C]">
            {/* Baris Merek & Tombol Ringkas */}
            <div
                className={`flex h-[60px] shrink-0 items-center border-b border-[#E6DACB]/80 ${
                    isCompact ? 'justify-center px-2' : 'justify-between px-4'
                }`}
            >
                <Link
                    href={isOwner ? '/dashboard' : '/kasir'}
                    onClick={() => setDrawerOpen(false)}
                    className="inline-flex min-w-0 items-center focus:outline-none"
                    title="KasirKopi"
                >
                    <BrandLogo size={26} showText={!isCompact} textClassName="text-[17.5px]" />
                </Link>

                {isMobile ? (
                    <button
                        type="button"
                        onClick={() => setDrawerOpen(false)}
                        aria-label="Tutup navigasi"
                        className="compact-control flex h-9 w-9 items-center justify-center rounded-lg text-[#6B5443] transition hover:bg-[#E8DDD0] hover:text-[#23140C]"
                    >
                        <X className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                ) : (
                    !isCompact && (
                        <button
                            type="button"
                            onClick={toggleCollapse}
                            aria-label="Ringkas bilah samping"
                            title="Ringkas bilah samping"
                            className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#87705E] transition hover:bg-[#E8DDD0] hover:text-[#23140C]"
                        >
                            <PanelLeftClose className="h-[17px] w-[17px]" aria-hidden="true" />
                        </button>
                    )
                )}
            </div>

            {/* Identitas Outlet Ringkas */}
            {outlet && (
                <div className={`shrink-0 pt-3.5 ${isCompact ? 'px-2.5' : 'px-3.5'}`}>
                    <div
                        title={isCompact ? `${outlet.name} · ${outlet.timezone_short || 'WIB'}` : undefined}
                        className={`flex items-center ${
                            isCompact
                                ? 'justify-center py-1'
                                : 'gap-2.5 rounded-[10px] px-2 py-1.5 transition hover:bg-[#EBE2D6]/70'
                        }`}
                    >
                        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2E1B11] text-[13px] font-bold text-[#F7EFE6]">
                            {outletInitial}
                            <span
                                aria-hidden="true"
                                className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full bg-[#16A34A] ring-2 ring-[#F3ECE3]"
                            />
                        </div>
                        {!isCompact && (
                            <div className="min-w-0 flex-1">
                                <div className="truncate text-[13px] font-bold leading-tight text-[#23140C]">
                                    {outlet.name}
                                </div>
                                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-[#826C5B]">
                                    <span>Paket Pemula</span>
                                    <span aria-hidden="true" className="text-[#C7B5A2]">
                                        &middot;
                                    </span>
                                    <span>{outlet.timezone_short || 'WIB'}</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Tombol Cepat Layar Kasir */}
            <div className={`shrink-0 pt-3 pb-2 ${isCompact ? 'px-2.5' : 'px-3.5'}`}>
                <Link
                    href="/kasir"
                    onClick={() => setDrawerOpen(false)}
                    title={isCompact ? 'Buka Layar Kasir' : undefined}
                    className={`touch-target group flex min-h-[42px] items-center rounded-[10px] text-[13.5px] font-semibold transition-all duration-150 ${
                        isCompact ? 'justify-center px-2' : 'justify-between px-3'
                    } ${
                        isPosActive
                            ? 'bg-[#2C1A10] text-[#FBF7F2] shadow-[0_2px_8px_rgba(44,26,16,0.18)]'
                            : 'bg-[#7F5027] text-white shadow-[0_1px_3px_rgba(127,80,39,0.2)] hover:bg-[#6E441F]'
                    }`}
                >
                    <span className="flex min-w-0 items-center gap-2.5">
                        <MonitorSmartphone className="h-[17px] w-[17px] shrink-0" strokeWidth={2.1} aria-hidden="true" />
                        {!isCompact && <span className="truncate">Layar Kasir</span>}
                    </span>
                    {!isCompact && (
                        <ArrowUpRight
                            className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                                isPosActive ? 'text-[#E3C6A8]' : 'text-white/80'
                            }`}
                            aria-hidden="true"
                        />
                    )}
                </Link>
            </div>

            {/* Daftar Navigasi */}
            <nav
                className={`sidebar-scroll flex-1 overflow-y-auto pt-2 pb-4 ${isCompact ? 'px-2.5' : 'px-3.5'}`}
                aria-label="Navigasi Utama"
            >
                {/* Grup 1: Operasional & Laporan */}
                {!isCompact && (
                    <div className="px-3 pb-1.5 text-[11px] font-semibold tracking-[0.03em] text-[#947E6C]">
                        {isOwner ? 'Operasional' : 'Aktivitas'}
                    </div>
                )}
                <div className="space-y-0.5">{overviewMenus.map((item) => renderNavLink(item, isCompact))}</div>

                {/* Grup 2: Kelola Outlet (Khusus Owner) */}
                {outletMenus.length > 0 && (
                    <div className={isCompact ? 'mt-3 border-t border-[#E5D8C8] pt-3' : 'mt-5'}>
                        {!isCompact && (
                            <div className="px-3 pb-1.5 text-[11px] font-semibold tracking-[0.03em] text-[#947E6C]">
                                Kelola Outlet
                            </div>
                        )}
                        <div className="space-y-0.5">{outletMenus.map((item) => renderNavLink(item, isCompact))}</div>
                    </div>
                )}

                {/* Grup 3: Fitur Paket Lanjutan (Ringkas & Dapat Dilipat) */}
                <div className={isCompact ? 'mt-3 border-t border-[#E5D8C8] pt-3' : 'mt-5 border-t border-[#E5D8C8]/90 pt-3.5'}>
                    {!isCompact && (
                        <button
                            type="button"
                            onClick={() => setLockedOpen((prev) => !prev)}
                            className="compact-control mb-1 flex w-full items-center justify-between rounded-lg px-3 py-1 text-[11px] font-semibold tracking-[0.03em] text-[#947E6C] transition hover:text-[#5E4939]"
                        >
                            <span>Paket Lanjutan</span>
                            <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                                    lockedOpen ? 'rotate-0' : '-rotate-90'
                                }`}
                                aria-hidden="true"
                            />
                        </button>
                    )}

                    {(isCompact || lockedOpen) && (
                        <div className="space-y-0.5">
                            {LOCKED_PACKAGE_MENUS.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <button
                                        key={item.key}
                                        type="button"
                                        title={
                                            isCompact
                                                ? `${item.label} (Paket ${item.requiredPlan})`
                                                : `Tersedia di Paket ${item.requiredPlan}`
                                        }
                                        onClick={() => {
                                            setDrawerOpen(false);
                                            showLockedFeatureAlert({
                                                featureName: item.featureName,
                                                requiredPlan: item.requiredPlan,
                                                isKasir,
                                            });
                                        }}
                                        className={`compact-control group flex min-h-[36px] w-full items-center rounded-[9px] text-[12.5px] font-medium text-[#8C7664] transition hover:bg-[#EAE1D5]/65 hover:text-[#4F3929] ${
                                            isCompact ? 'justify-center px-2' : 'justify-between gap-2 px-3'
                                        }`}
                                    >
                                        <span className="flex min-w-0 items-center gap-2.5">
                                            <Icon className="h-[15px] w-[15px] shrink-0 text-[#A08A78]" aria-hidden="true" />
                                            {!isCompact && <span className="truncate">{item.label}</span>}
                                        </span>
                                        {!isCompact && (
                                            <span className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-semibold text-[#9C8470]">
                                                <Lock className="h-3 w-3" aria-hidden="true" />
                                                <span>{item.requiredPlan}</span>
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </nav>

            {/* Tombol Buka Lebar Saat Mode Ringkas */}
            {!isMobile && isCompact && (
                <div className="flex shrink-0 justify-center pb-2">
                    <button
                        type="button"
                        onClick={toggleCollapse}
                        aria-label="Perlebar bilah samping"
                        title="Perlebar bilah samping"
                        className="compact-control flex h-9 w-9 items-center justify-center rounded-lg text-[#7C6553] transition hover:bg-[#E8DDD0] hover:text-[#23140C]"
                    >
                        <PanelLeftOpen className="h-[17px] w-[17px]" aria-hidden="true" />
                    </button>
                </div>
            )}

            {/* Footer Akun Pengguna */}
            {user && (
                <div
                    className={`shrink-0 border-t border-[#E6DACB]/90 py-3 ${
                        isCompact ? 'px-2.5' : 'px-3.5'
                    }`}
                >
                    <div
                        className={`flex items-center ${
                            isCompact ? 'flex-col gap-2' : 'justify-between gap-2.5 px-1'
                        }`}
                    >
                        <div className="flex min-w-0 items-center gap-2.5">
                            <div
                                title={isCompact ? `${user.name} (${isOwner ? 'Pemilik Outlet' : 'Kasir'})` : undefined}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#3D2618] text-[11.5px] font-bold text-[#F7EFE6]"
                            >
                                {initials}
                            </div>
                            {!isCompact && (
                                <div className="min-w-0">
                                    <div className="truncate text-[13px] font-semibold leading-tight text-[#23140C]">
                                        {user.name}
                                    </div>
                                    <div className="mt-0.5 truncate text-[11px] font-medium text-[#826C5B]">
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
                            className="compact-control flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#8A7260] transition hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                        >
                            <LogOut className="h-[16px] w-[16px]" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );

    return (
        <div className="min-h-dvh bg-[#FBF9F6] text-[#23140C]">
            {/* Sidebar Desktop */}
            <aside
                className={`no-print fixed inset-y-0 left-0 z-30 hidden border-r border-[#E6DACB] transition-[width] duration-200 ease-out lg:block ${
                    collapsed ? 'w-[74px]' : 'w-[244px]'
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
                    <div className="relative z-10 flex w-[272px] max-w-[84vw] flex-col shadow-[0_20px_50px_rgba(35,20,12,0.22)]">
                        {renderSidebarBody({ isCompact: false, isMobile: true })}
                    </div>
                </div>
            )}

            {/* Area Konten Utama */}
            <div
                className={`flex min-h-dvh flex-col transition-[padding-left] duration-200 ease-out ${
                    collapsed ? 'lg:pl-[74px]' : 'lg:pl-[244px]'
                }`}
            >
                <header className="no-print sticky top-0 z-20 flex h-[60px] items-center justify-between gap-3 border-b border-[#ECE3D8] bg-[#FBF9F6]/90 px-4 backdrop-blur-md sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setDrawerOpen(true)}
                            aria-label="Buka menu navigasi"
                            className="compact-control flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E6DACB] bg-white text-[#4F3929] transition hover:bg-[#F3ECE3] lg:hidden"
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
                                <p className="hidden truncate text-[12px] font-medium text-[#85705E] sm:block">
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
