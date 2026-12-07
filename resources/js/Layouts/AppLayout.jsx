import { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    Award,
    BarChart3,
    Clock,
    Coffee,
    LayoutGrid,
    Lock,
    LogOut,
    Menu as MenuIcon,
    MonitorSmartphone,
    Package,
    ReceiptText,
    Settings,
    Store,
    Tag,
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

export default function AppLayout({ title, subtitle, headerActions, fullBleed = false, children }) {
    const { auth, flash } = usePage().props;
    const currentUrl = usePage().url;
    const [drawerOpen, setDrawerOpen] = useState(false);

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

    const mainMenus = isOwner
        ? [
              { label: 'Dashboard Owner', href: '/dashboard', icon: LayoutGrid },
              { label: 'Layar Kasir', href: '/kasir', icon: MonitorSmartphone },
              { label: 'Riwayat Transaksi', href: '/riwayat', icon: ReceiptText },
              { label: 'Laporan Harian', href: '/laporan', icon: BarChart3 },
          ]
        : [
              { label: 'Layar Kasir', href: '/kasir', icon: MonitorSmartphone },
              { label: 'Riwayat Transaksi', href: '/riwayat', icon: ReceiptText },
          ];

    const manageMenus = isOwner
        ? [
              { label: 'Menu & Kategori', href: '/menu', icon: Coffee },
              { label: 'Stok Produk', href: '/stok', icon: Package, badgeCount: lowStockCount },
              { label: 'Kelola Akun Kasir', href: '/kasir-akun', icon: Users },
              { label: 'Pengaturan Outlet', href: '/pengaturan', icon: Settings },
          ]
        : [];

    const isActive = (href) => currentUrl === href || currentUrl.startsWith(`${href}/`) || currentUrl.startsWith(`${href}?`);

    const handleLogout = () => {
        router.post('/keluar');
    };

    const initials = (user?.name || 'KK')
        .split(' ')
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();

    const SidebarContent = () => (
        <div className="flex h-full flex-col bg-white px-3.5 py-4">
            <div className="flex items-center justify-between border-b border-[#F0E7DD] px-2 pb-3.5">
                <BrandLogo size={28} textClassName="text-[19px]" />
                <span className="rounded-md border border-[#E5D3BF] bg-[#F5EBE0] px-2 py-0.5 text-[11px] font-extrabold text-[#8B5A2B]">
                    Pemula
                </span>
            </div>

            {outlet && (
                <div className="mt-3 mb-2 rounded-xl border border-[#EAE0D5] bg-[#FAF6F1] px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                            <div className="truncate text-[13px] font-extrabold text-[#26170F]">{outlet.name}</div>
                            <div className="text-[11px] font-semibold text-[#876E5B]">
                                Zona {outlet.timezone_short || 'WIB'}
                            </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                            Aktif
                        </span>
                    </div>
                </div>
            )}

            <nav className="mt-1 flex-1 space-y-0.5 overflow-y-auto pr-0.5" aria-label="Navigasi Utama">
                <div className="px-2.5 pt-2 pb-1 text-[11px] font-extrabold tracking-wider text-[#9B8370] uppercase">
                    Menu Utama
                </div>
                {mainMenus.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setDrawerOpen(false)}
                            className={`touch-target flex min-h-[42px] items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] transition ${
                                active
                                    ? 'bg-[#8B5A2B] font-bold text-white shadow-sm'
                                    : 'font-semibold text-[#543D2C] hover:bg-[#FAF4EC]'
                            }`}
                        >
                            <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                            <span className="truncate">{item.label}</span>
                        </Link>
                    );
                })}

                {manageMenus.length > 0 && (
                    <>
                        <div className="px-2.5 pt-4 pb-1 text-[11px] font-extrabold tracking-wider text-[#9B8370] uppercase">
                            Kelola Outlet
                        </div>
                        {manageMenus.map((item) => {
                            const Icon = item.icon;
                            const active = isActive(item.href);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setDrawerOpen(false)}
                                    className={`touch-target flex min-h-[42px] items-center justify-between gap-2 rounded-xl px-3 py-2 text-[13.5px] transition ${
                                        active
                                            ? 'bg-[#8B5A2B] font-bold text-white shadow-sm'
                                            : 'font-semibold text-[#543D2C] hover:bg-[#FAF4EC]'
                                    }`}
                                >
                                    <span className="flex min-w-0 items-center gap-2.5">
                                        <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                                        <span className="truncate">{item.label}</span>
                                    </span>
                                    {item.badgeCount > 0 && (
                                        <span
                                            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                                                active
                                                    ? 'bg-white/20 text-white'
                                                    : 'bg-[#FEE2E2] text-[#B91C1C]'
                                            }`}
                                        >
                                            {item.badgeCount}
                                        </span>
                                    )}
                                </Link>
                            );
                        })}
                    </>
                )}

                <div className="px-2.5 pt-4 pb-1 text-[11px] font-extrabold tracking-wider text-[#9B8370] uppercase">
                    Fitur Paket Lanjutan
                </div>
                {LOCKED_PACKAGE_MENUS.map((item) => {
                    const Icon = item.icon;
                    return (
                        <button
                            key={item.key}
                            type="button"
                            onClick={() => {
                                setDrawerOpen(false);
                                showLockedFeatureAlert({
                                    featureName: item.featureName,
                                    requiredPlan: item.requiredPlan,
                                    isKasir,
                                });
                            }}
                            className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-semibold text-[#9A8473] transition hover:bg-[#FAF6F1]"
                        >
                            <span className="flex min-w-0 items-center gap-2.5">
                                <Icon className="h-[17px] w-[17px] shrink-0 text-[#A48E7C]" aria-hidden="true" />
                                <span className="truncate">{item.label}</span>
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#F6EFE7] px-1.5 py-0.5 text-[10px] font-bold text-[#9A7B5C]">
                                <Lock className="h-3 w-3" aria-hidden="true" />
                                {item.requiredPlan}
                            </span>
                        </button>
                    );
                })}
            </nav>

            {user && (
                <div className="mt-3 border-t border-[#F0E7DD] pt-3">
                    <div className="flex items-center gap-2.5 px-1.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6F451E] text-[12px] font-extrabold text-white">
                            {initials}
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="truncate text-[13px] font-extrabold text-[#26170F]">{user.name}</div>
                            <div className="text-[11px] font-bold text-[#8B5A2B]">
                                {isOwner ? 'Owner Outlet' : 'Kasir'}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleLogout}
                            aria-label="Keluar dari akun"
                            title="Keluar"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#B91C1C] transition hover:bg-[#FEE2E2]"
                        >
                            <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );

    return (
        <div className="min-h-dvh bg-[#F7F3EE] text-[#26170F]">
            {/* Sidebar Desktop */}
            <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-[256px] border-r border-[#EAE0D5] lg:block">
                <SidebarContent />
            </aside>

            {/* Drawer Mobile & Tablet */}
            {drawerOpen && (
                <div className="no-print fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-[#26170F]/45 backdrop-blur-[1px]"
                        onClick={() => setDrawerOpen(false)}
                        aria-hidden="true"
                    />
                    <div className="relative z-10 flex w-[280px] max-w-[85vw] flex-col bg-white shadow-2xl">
                        <button
                            type="button"
                            onClick={() => setDrawerOpen(false)}
                            aria-label="Tutup navigasi"
                            className="absolute top-3 right-3 z-20 flex h-10 w-10 items-center justify-center rounded-lg text-[#543D2C] hover:bg-[#F5EDE3]"
                        >
                            <X className="h-5 w-5" aria-hidden="true" />
                        </button>
                        <SidebarContent />
                    </div>
                </div>
            )}

            {/* Area Konten Utama */}
            <div className="flex min-h-dvh flex-col lg:pl-[256px]">
                <header className="no-print sticky top-0 z-20 flex min-h-[64px] items-center justify-between gap-3 border-b border-[#EAE0D5] bg-white px-4 py-2.5 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setDrawerOpen(true)}
                            aria-label="Buka menu navigasi"
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E5D6C5] bg-[#FAF6F1] text-[#543D2C] lg:hidden"
                        >
                            <MenuIcon className="h-5 w-5" aria-hidden="true" />
                        </button>
                        <div className="min-w-0">
                            {title && <h1 className="truncate text-[17px] font-extrabold text-[#26170F] sm:text-[19px]">{title}</h1>}
                            {subtitle && <p className="hidden truncate text-[12.5px] font-medium text-[#856D5B] sm:block">{subtitle}</p>}
                        </div>
                    </div>

                    {headerActions && <div className="flex shrink-0 items-center gap-2">{headerActions}</div>}
                </header>

                <main className={fullBleed ? 'flex-1' : 'flex-1 p-4 sm:p-6'}>{children}</main>
            </div>
        </div>
    );
}
