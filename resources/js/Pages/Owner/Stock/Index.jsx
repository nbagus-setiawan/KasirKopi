import { useEffect, useMemo, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    Check,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Coffee,
    Croissant,
    CupSoda,
    Minus,
    Package,
    PackageCheck,
    PackagePlus,
    PackageX,
    Plus,
    Search,
    SlidersHorizontal,
    Sparkles,
    X,
} from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { formatRupiah } from '../../../utils/format';

const PER_PAGE_OPTIONS = [5, 10, 25];

const RESTOCK_PRESETS = [5, 10, 20, 50];

function getCategoryVisual(categoryName = '') {
    const lower = String(categoryName).toLowerCase();
    if (lower.includes('es') || lower.includes('dingin') || lower.includes('ice')) {
        return {
            icon: CupSoda,
            iconBox: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE]',
        };
    }
    if (lower.includes('makan') || lower.includes('snack') || lower.includes('roti') || lower.includes('pastry')) {
        return {
            icon: Croissant,
            iconBox: 'bg-[#FFF7ED] text-[#C2410C] border-[#FFEDD5]',
        };
    }
    if (lower.includes('non') || lower.includes('teh') || lower.includes('matcha') || lower.includes('coklat')) {
        return {
            icon: Sparkles,
            iconBox: 'bg-[#F0FDF4] text-[#15803D] border-[#DCFCE7]',
        };
    }
    return {
        icon: Coffee,
        iconBox: 'bg-[#FAF1E6] text-[#8B5A2B] border-[#EEDCC7]',
    };
}

function buildPageItems(currentPage, lastPage) {
    if (lastPage <= 7) {
        return Array.from({ length: lastPage }, (_, i) => i + 1);
    }

    const pages = [1];
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(lastPage - 1, currentPage + 1);

    if (start > 2) {
        pages.push('ellipsis-left');
    }
    for (let p = start; p <= end; p += 1) {
        pages.push(p);
    }
    if (end < lastPage - 1) {
        pages.push('ellipsis-right');
    }
    pages.push(lastPage);

    return pages;
}

export default function StockIndex({ menus = [], summary }) {
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [perPage, setPerPage] = useState(5);

    const [editingMenu, setEditingMenu] = useState(null);
    const [restockMenu, setRestockMenu] = useState(null);
    const [restockQty, setRestockQty] = useState('10');
    const [restockSubmitting, setRestockSubmitting] = useState(false);

    const stockForm = useForm({
        track_stock: true,
        stock_qty: '0',
        low_stock_threshold: '5',
    });

    // Tutup modal dengan tombol Escape
    useEffect(() => {
        if (!editingMenu && !restockMenu) {
            return undefined;
        }
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                setEditingMenu(null);
                setRestockMenu(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [editingMenu, restockMenu]);

    const filterCounts = useMemo(() => {
        const tracked = menus.filter((m) => m.track_stock).length;
        const low = menus.filter((m) => m.track_stock && (m.is_low_stock || m.is_out_of_stock)).length;
        const untracked = menus.length - tracked;
        return {
            all: menus.length,
            tracked,
            low,
            untracked,
        };
    }, [menus]);

    const filters = useMemo(
        () => [
            { key: 'all', label: 'Semua Menu', count: filterCounts.all },
            { key: 'tracked', label: 'Stok Dipantau', count: filterCounts.tracked },
            { key: 'low', label: 'Menipis / Habis', count: filterCounts.low },
            { key: 'untracked', label: 'Tanpa Pantau', count: filterCounts.untracked },
        ],
        [filterCounts],
    );

    const filteredMenus = useMemo(() => {
        const kw = search.trim().toLowerCase();
        return menus.filter((m) => {
            const matchSearch =
                kw === '' || m.name.toLowerCase().includes(kw) || m.category_name.toLowerCase().includes(kw);
            if (!matchSearch) {
                return false;
            }
            if (filter === 'tracked') {
                return m.track_stock;
            }
            if (filter === 'untracked') {
                return !m.track_stock;
            }
            if (filter === 'low') {
                return m.track_stock && (m.is_low_stock || m.is_out_of_stock);
            }
            return true;
        });
    }, [menus, filter, search]);

    useEffect(() => {
        setCurrentPage(1);
    }, [filter, search, perPage]);

    const totalFiltered = filteredMenus.length;
    const lastPage = Math.max(1, Math.ceil(totalFiltered / perPage));
    const safePage = Math.min(currentPage, lastPage);
    const startIndex = (safePage - 1) * perPage;
    const paginatedMenus = useMemo(
        () => filteredMenus.slice(startIndex, startIndex + perPage),
        [filteredMenus, startIndex, perPage],
    );
    const fromRow = totalFiltered === 0 ? 0 : startIndex + 1;
    const toRow = Math.min(startIndex + perPage, totalFiltered);
    const pageItems = useMemo(() => buildPageItems(safePage, lastPage), [safePage, lastPage]);

    const openEditModal = (menu, forceEnable = false) => {
        setEditingMenu(menu);
        stockForm.setData({
            track_stock: forceEnable ? true : Boolean(menu.track_stock),
            stock_qty: menu.stock_qty !== null && menu.stock_qty !== undefined ? String(menu.stock_qty) : '20',
            low_stock_threshold:
                menu.low_stock_threshold !== null && menu.low_stock_threshold !== undefined
                    ? String(menu.low_stock_threshold)
                    : '5',
        });
        stockForm.clearErrors();
    };

    const handleSaveStock = (e) => {
        e.preventDefault();
        if (!editingMenu) {
            return;
        }
        stockForm.patch(`/stok/${editingMenu.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditingMenu(null),
        });
    };

    const openRestockModal = (menu) => {
        setRestockMenu(menu);
        setRestockQty('10');
    };

    const handleSubmitRestock = (e) => {
        e.preventDefault();
        if (!restockMenu || restockSubmitting) {
            return;
        }
        const added = Number(restockQty);
        if (!Number.isInteger(added) || added < 1) {
            return;
        }
        setRestockSubmitting(true);
        router.post(
            `/stok/${restockMenu.id}/tambah`,
            { added_qty: added },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRestockMenu(null);
                    setRestockSubmitting(false);
                },
                onError: () => setRestockSubmitting(false),
                onFinish: () => setRestockSubmitting(false),
            },
        );
    };

    const adjustFormField = (field, delta) => {
        const current = Number(stockForm.data[field]) || 0;
        const next = Math.max(0, Math.min(999999, current + delta));
        stockForm.setData(field, String(next));
    };

    const adjustRestockQty = (delta) => {
        const current = Number(restockQty) || 0;
        const next = Math.max(1, Math.min(99999, current + delta));
        setRestockQty(String(next));
    };

    const renderStatusBadge = (menu) => {
        if (!menu.track_stock) {
            return (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#EAE0D5] bg-[#FAF6F0] px-2.5 py-0.5 text-[11px] font-bold text-[#856D5B]">
                    Tidak Dipantau
                </span>
            );
        }
        if (menu.is_out_of_stock) {
            return (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-extrabold text-[#B91C1C]">
                    <PackageX className="h-3 w-3" aria-hidden="true" />
                    <span>Habis</span>
                </span>
            );
        }
        if (menu.is_low_stock) {
            return (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-extrabold text-[#B45309]">
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    <span>Menipis</span>
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-extrabold text-[#15803D]">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                <span>Aman</span>
            </span>
        );
    };

    return (
        <AppLayout
            title="Stok Produk"
            breadcrumbLabel="Stok Produk"
            subtitle="Pantau ketersediaan stok secara opsional — menu tanpa pantau stok tetap dijual normal di kasir"
        >
            <Head title="Stok Produk" />

            <div className="space-y-5">
                {/* 4 Kartu Ringkasan KPI Putih Bersih + Ikon */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <button
                        type="button"
                        onClick={() => setFilter('tracked')}
                        className={`rounded-2xl border bg-white p-4 text-left shadow-2xs transition hover:border-[#C7A27E] ${
                            filter === 'tracked' ? 'border-[#8B5A2B] ring-2 ring-[#8B5A2B]/15' : 'border-[#E5D9CA]'
                        }`}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Stok Dipantau</span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                <PackageCheck className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2 text-[22px] font-extrabold tracking-tight tabular-nums text-[#1A110B]">
                            {summary?.tracked_count ?? 0}
                            <span className="ml-1 text-[13px] font-bold text-[#7A6250]">menu</span>
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-medium text-[#856D5B]">
                            Otomatis berkurang saat terjual
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => setFilter('low')}
                        className={`rounded-2xl border bg-white p-4 text-left shadow-2xs transition hover:border-[#E7B764] ${
                            filter === 'low' ? 'border-[#D97706] ring-2 ring-[#D97706]/15' : 'border-[#E5D9CA]'
                        }`}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Stok Menipis</span>
                            <span
                                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                                    (summary?.low_stock_count ?? 0) > 0
                                        ? 'bg-[#FFF8EB] text-[#B45309]'
                                        : 'bg-[#F5EFE8] text-[#8D735F]'
                                }`}
                            >
                                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div
                            className={`mt-2 text-[22px] font-extrabold tracking-tight tabular-nums ${
                                (summary?.low_stock_count ?? 0) > 0 ? 'text-[#B45309]' : 'text-[#1A110B]'
                            }`}
                        >
                            {summary?.low_stock_count ?? 0}
                            <span className="ml-1 text-[13px] font-bold text-[#7A6250]">menu</span>
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-medium text-[#856D5B]">
                            Perlu segera diisi ulang
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => setFilter('low')}
                        className="rounded-2xl border border-[#E5D9CA] bg-white p-4 text-left shadow-2xs transition hover:border-[#FCA5A5]"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Stok Habis</span>
                            <span
                                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                                    (summary?.out_of_stock_count ?? 0) > 0
                                        ? 'bg-[#FEF2F2] text-[#B91C1C]'
                                        : 'bg-[#F5EFE8] text-[#8D735F]'
                                }`}
                            >
                                <PackageX className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div
                            className={`mt-2 text-[22px] font-extrabold tracking-tight tabular-nums ${
                                (summary?.out_of_stock_count ?? 0) > 0 ? 'text-[#B91C1C]' : 'text-[#1A110B]'
                            }`}
                        >
                            {summary?.out_of_stock_count ?? 0}
                            <span className="ml-1 text-[13px] font-bold text-[#7A6250]">menu</span>
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-medium text-[#856D5B]">
                            Otomatis tertahan di kasir
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => setFilter('untracked')}
                        className={`rounded-2xl border bg-white p-4 text-left shadow-2xs transition hover:border-[#C7A27E] ${
                            filter === 'untracked' ? 'border-[#8B5A2B] ring-2 ring-[#8B5A2B]/15' : 'border-[#E5D9CA]'
                        }`}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Tanpa Pantau</span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5EFE8] text-[#7C5A3C]">
                                <Package className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2 text-[22px] font-extrabold tracking-tight tabular-nums text-[#1A110B]">
                            {summary?.untracked_count ?? 0}
                            <span className="ml-1 text-[13px] font-bold text-[#7A6250]">menu</span>
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-medium text-[#856D5B]">
                            Dijual tanpa batas stok
                        </div>
                    </button>
                </div>

                {/* Toolbar Pencarian & Filter Status */}
                <div className="rounded-2xl border border-[#E5D9CA] bg-white p-3.5 shadow-2xs sm:p-4">
                    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                        <div className="relative w-full xl:max-w-[360px]">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8D735F]"
                                aria-hidden="true"
                            />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama menu atau kategori..."
                                className="h-[42px] w-full rounded-xl border border-[#E2D4C4] bg-[#FCF9F5] pr-9 pl-10 text-[13.5px] text-[#1A110B] placeholder-[#9A8472] transition outline-none focus:border-[#8B5A2B] focus:bg-white focus:ring-2 focus:ring-[#8B5A2B]/12"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={() => setSearch('')}
                                    aria-label="Hapus pencarian"
                                    className="compact-control absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#8D735F] hover:bg-[#EFE6DC] hover:text-[#1A110B]"
                                >
                                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                            {filters.map((f) => {
                                const active = filter === f.key;
                                return (
                                    <button
                                        key={f.key}
                                        type="button"
                                        onClick={() => setFilter(f.key)}
                                        className={`compact-control inline-flex h-[36px] items-center gap-2 rounded-full px-3.5 text-[12.5px] font-bold transition-all ${
                                            active
                                                ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                                : 'border border-[#E5D9CA] bg-[#FCF9F5] text-[#4A3425] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                                        }`}
                                    >
                                        <span>{f.label}</span>
                                        <span
                                            className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
                                                active ? 'bg-white/20 text-white' : 'bg-[#EFE6DC] text-[#6F451E]'
                                            }`}
                                        >
                                            {f.count}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Tabel Daftar Stok 100% Lebar Penuh dengan Pagination */}
                <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-3.5">
                        <div>
                            <h2 className="text-[15px] font-extrabold text-[#1A110B]">Daftar Stok Produk</h2>
                            <p className="text-[12px] text-[#7A6250]">
                                Aktifkan pemantauan stok hanya pada produk yang jumlahnya terbatas
                            </p>
                        </div>
                        <span className="rounded-full bg-[#F4ECE2] px-3 py-1 text-[12px] font-bold tabular-nums text-[#6F451E]">
                            {totalFiltered} menu
                        </span>
                    </div>

                    {paginatedMenus.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FAF4EB] text-[#B58253]">
                                <Package className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <p className="mt-3 text-[15px] font-extrabold text-[#1A110B]">
                                Tidak ada menu pada filter ini
                            </p>
                            <p className="mt-1 max-w-[320px] text-[12.5px] text-[#7A6250]">
                                Ubah filter status stok atau hapus kata kunci pencarian untuk melihat menu lainnya.
                            </p>
                            {(filter !== 'all' || search) && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setFilter('all');
                                        setSearch('');
                                    }}
                                    className="compact-control mt-4 h-[38px] rounded-xl border border-[#DFD1C2] bg-[#FAF6F0] px-4 text-[12.5px] font-bold text-[#4A3425] hover:bg-[#F2E9DD]"
                                >
                                    Tampilkan Semua Menu
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            {/* Kartu Responsif Khusus HP */}
                            <div className="space-y-2.5 p-3.5 md:hidden">
                                {paginatedMenus.map((menu) => {
                                    const visual = getCategoryVisual(menu.category_name);
                                    const CatIcon = visual.icon;

                                    return (
                                        <div
                                            key={menu.id}
                                            className="rounded-xl border border-[#EAE0D5] bg-[#FCF9F5] p-3.5"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <span
                                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${visual.iconBox}`}
                                                    >
                                                        <CatIcon className="h-4 w-4" aria-hidden="true" />
                                                    </span>
                                                    <div className="min-w-0">
                                                        <div className="truncate text-[14px] font-extrabold text-[#1A110B]">
                                                            {menu.name}
                                                        </div>
                                                        <div className="mt-0.5 text-[11.5px] text-[#7A6250] tabular-nums">
                                                            {menu.category_name} · {formatRupiah(menu.price)}
                                                        </div>
                                                    </div>
                                                </div>
                                                {renderStatusBadge(menu)}
                                            </div>

                                            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EFE6DC] pt-3">
                                                <div className="text-[12.5px] tabular-nums">
                                                    {menu.track_stock ? (
                                                        <span>
                                                            Sisa:{' '}
                                                            <strong
                                                                className={`text-[15px] font-extrabold ${
                                                                    menu.is_out_of_stock
                                                                        ? 'text-[#B91C1C]'
                                                                        : menu.is_low_stock
                                                                          ? 'text-[#B45309]'
                                                                          : 'text-[#1A110B]'
                                                                }`}
                                                            >
                                                                {menu.stock_qty}
                                                            </strong>{' '}
                                                            <span className="text-[11.5px] text-[#856D5B]">
                                                                (batas {menu.low_stock_threshold ?? '-'})
                                                            </span>
                                                        </span>
                                                    ) : (
                                                        <span className="text-[12px] font-medium text-[#856D5B]">
                                                            Tanpa batasan stok
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-1.5">
                                                    {menu.track_stock ? (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => openRestockModal(menu)}
                                                                className="compact-control inline-flex h-[34px] items-center gap-1 rounded-lg bg-[#8B5A2B] px-3 text-[12px] font-extrabold text-white"
                                                            >
                                                                <PackagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                                                                <span>Restok</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditModal(menu)}
                                                                className="compact-control inline-flex h-[34px] items-center gap-1 rounded-lg border border-[#DFD1C2] bg-white px-2.5 text-[12px] font-bold text-[#4A3222]"
                                                            >
                                                                <SlidersHorizontal
                                                                    className="h-3.5 w-3.5"
                                                                    aria-hidden="true"
                                                                />
                                                                <span>Atur</span>
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditModal(menu, true)}
                                                            className="compact-control inline-flex h-[34px] items-center gap-1 rounded-lg border border-[#DFD1C2] bg-white px-3 text-[12px] font-bold text-[#6F451E] hover:border-[#8B5A2B] hover:bg-[#FAF1E6]"
                                                        >
                                                            <SlidersHorizontal
                                                                className="h-3.5 w-3.5"
                                                                aria-hidden="true"
                                                            />
                                                            <span>Aktifkan Pantau</span>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Tabel Desktop & Tablet Lebar Penuh */}
                            <div
                                role="region"
                                aria-label="Tabel stok produk"
                                tabIndex={0}
                                className="hidden overflow-x-auto md:block"
                            >
                                <table className="w-full min-w-[720px] border-collapse text-left text-[13.5px]">
                                    <thead>
                                        <tr className="border-b border-[#EFE6DC] bg-white text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                            <th className="py-3 pr-3 pl-5">Menu &amp; Kategori</th>
                                            <th className="py-3 pr-3">Status Pantau</th>
                                            <th className="py-3 pr-3">Sisa Stok</th>
                                            <th className="py-3 pr-3 text-right">Batas Pengingat</th>
                                            <th className="py-3 pr-5 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#F3EAE0]">
                                        {paginatedMenus.map((menu) => {
                                            const visual = getCategoryVisual(menu.category_name);
                                            const CatIcon = visual.icon;
                                            const threshold = Math.max(1, Number(menu.low_stock_threshold) || 5);
                                            const barPct = menu.track_stock
                                                ? Math.min(100, Math.round(((menu.stock_qty ?? 0) / (threshold * 3)) * 100))
                                                : 0;

                                            return (
                                                <tr key={menu.id} className="transition-colors hover:bg-[#FCF9F5]">
                                                    <td className="py-3.5 pr-3 pl-5">
                                                        <div className="flex items-center gap-3">
                                                            <span
                                                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${visual.iconBox}`}
                                                            >
                                                                <CatIcon className="h-4 w-4" aria-hidden="true" />
                                                            </span>
                                                            <div className="min-w-0">
                                                                <div className="truncate font-extrabold text-[#1A110B]">
                                                                    {menu.name}
                                                                </div>
                                                                <div className="mt-0.5 text-[11.5px] font-medium text-[#7A6250] tabular-nums">
                                                                    {menu.category_name} · {formatRupiah(menu.price)}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    <td className="py-3.5 pr-3">{renderStatusBadge(menu)}</td>

                                                    <td className="py-3.5 pr-3 tabular-nums">
                                                        {menu.track_stock ? (
                                                            <div className="w-[140px]">
                                                                <div className="flex items-baseline justify-between">
                                                                    <span
                                                                        className={`text-[15px] font-extrabold ${
                                                                            menu.is_out_of_stock
                                                                                ? 'text-[#B91C1C]'
                                                                                : menu.is_low_stock
                                                                                  ? 'text-[#B45309]'
                                                                                  : 'text-[#1A110B]'
                                                                        }`}
                                                                    >
                                                                        {menu.stock_qty} unit
                                                                    </span>
                                                                </div>
                                                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE6DC]">
                                                                    <div
                                                                        className={`h-full rounded-full transition-all ${
                                                                            menu.is_out_of_stock
                                                                                ? 'bg-[#DC2626]'
                                                                                : menu.is_low_stock
                                                                                  ? 'bg-[#D97706]'
                                                                                  : 'bg-[#16A34A]'
                                                                        }`}
                                                                        style={{ width: `${Math.max(4, barPct)}%` }}
                                                                    />
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <span className="text-[12.5px] font-medium text-[#9A8472]">
                                                                Tanpa batas
                                                            </span>
                                                        )}
                                                    </td>

                                                    <td className="py-3.5 pr-3 text-right font-bold tabular-nums text-[#6E5644]">
                                                        {menu.track_stock ? `${menu.low_stock_threshold ?? 0} unit` : '—'}
                                                    </td>

                                                    <td className="py-3.5 pr-5 text-right">
                                                        {menu.track_stock ? (
                                                            <div className="inline-flex items-center justify-end gap-1.5">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openRestockModal(menu)}
                                                                    className="compact-control inline-flex h-8 items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-3 text-[12px] font-extrabold text-white shadow-2xs transition hover:from-[#8B5A2B] hover:to-[#6F451E]"
                                                                >
                                                                    <PackagePlus
                                                                        className="h-3.5 w-3.5"
                                                                        aria-hidden="true"
                                                                    />
                                                                    <span>Restok</span>
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openEditModal(menu)}
                                                                    className="compact-control inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2D4C4] bg-[#FCF9F5] px-2.5 text-[12px] font-bold text-[#4A3425] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6] hover:text-[#6F451E]"
                                                                >
                                                                    <SlidersHorizontal
                                                                        className="h-3.5 w-3.5"
                                                                        aria-hidden="true"
                                                                    />
                                                                    <span>Atur</span>
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditModal(menu, true)}
                                                                className="compact-control inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2D4C4] bg-white px-3 text-[12px] font-bold text-[#6F451E] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6]"
                                                            >
                                                                <SlidersHorizontal
                                                                    className="h-3.5 w-3.5 text-[#8B5A2B]"
                                                                    aria-hidden="true"
                                                                />
                                                                <span>Aktifkan Pantau</span>
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* Footer Pagination Modern */}
                            <div className="flex flex-col gap-3 border-t border-[#EFE6DC] bg-[#FCF9F5] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                                <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-start">
                                    <span className="text-[12.5px] font-medium text-[#6E5644] tabular-nums">
                                        Menampilkan{' '}
                                        <strong className="font-extrabold text-[#1A110B]">
                                            {fromRow}–{toRow}
                                        </strong>{' '}
                                        dari{' '}
                                        <strong className="font-extrabold text-[#1A110B]">{totalFiltered}</strong> menu
                                    </span>

                                    <div className="inline-flex items-center gap-1.5">
                                        <label
                                            htmlFor="stock_per_page"
                                            className="text-[12px] font-semibold text-[#7A6250]"
                                        >
                                            Tampilkan
                                        </label>
                                        <select
                                            id="stock_per_page"
                                            value={perPage}
                                            onChange={(e) => setPerPage(Number(e.target.value))}
                                            className="compact-control h-[34px] rounded-lg border border-[#DFD1C2] bg-white px-2 text-[12px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B]"
                                        >
                                            {PER_PAGE_OPTIONS.map((opt) => (
                                                <option key={opt} value={opt}>
                                                    {opt} / hal
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <nav
                                    aria-label="Navigasi halaman stok produk"
                                    className="flex items-center justify-between gap-1.5 sm:justify-end"
                                >
                                    <button
                                        type="button"
                                        disabled={safePage <= 1}
                                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                        className="compact-control inline-flex h-[36px] items-center gap-1 rounded-xl border border-[#DFD1C2] bg-white px-3 text-[12.5px] font-bold text-[#4A3425] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6] hover:text-[#6F451E] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-[#DFD1C2] disabled:hover:bg-white"
                                    >
                                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                        <span className="hidden sm:inline">Sebelumnya</span>
                                    </button>

                                    <div className="flex items-center gap-1">
                                        {pageItems.map((item) =>
                                            typeof item === 'string' ? (
                                                <span
                                                    key={item}
                                                    className="px-1.5 text-[12.5px] font-bold text-[#9A8472]"
                                                    aria-hidden="true"
                                                >
                                                    ...
                                                </span>
                                            ) : (
                                                <button
                                                    key={item}
                                                    type="button"
                                                    onClick={() => setCurrentPage(item)}
                                                    aria-current={item === safePage ? 'page' : undefined}
                                                    className={`compact-control flex h-[36px] min-w-[36px] items-center justify-center rounded-xl px-2 text-[12.5px] font-extrabold tabular-nums transition ${
                                                        item === safePage
                                                            ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                                            : 'border border-[#E5D9CA] bg-white text-[#4A3425] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                                                    }`}
                                                >
                                                    {item}
                                                </button>
                                            ),
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        disabled={safePage >= lastPage}
                                        onClick={() => setCurrentPage((p) => Math.min(lastPage, p + 1))}
                                        className="compact-control inline-flex h-[36px] items-center gap-1 rounded-xl border border-[#DFD1C2] bg-white px-3 text-[12.5px] font-bold text-[#4A3425] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6] hover:text-[#6F451E] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-[#DFD1C2] disabled:hover:bg-white"
                                    >
                                        <span className="hidden sm:inline">Selanjutnya</span>
                                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                </nav>
                            </div>
                        </>
                    )}
                </section>
            </div>

            {/* Modal Restok Cepat Modern */}
            {restockMenu && (() => {
                const currentQty = restockMenu.track_stock ? Number(restockMenu.stock_qty) || 0 : 0;
                const addAmount = Number(restockQty) || 0;
                const nextQty = currentQty + addAmount;

                return (
                    <div
                        className="animate-pos-fade fixed inset-0 z-50 flex items-end justify-center bg-[#1A110B]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
                        onClick={() => setRestockMenu(null)}
                        role="dialog"
                        aria-modal="true"
                        aria-label={`Restok ${restockMenu.name}`}
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="animate-pos-sheet sm:animate-pos-modal flex w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-w-[460px] sm:rounded-2xl sm:border sm:border-[#E5D9CA]"
                        >
                            <div className="flex justify-center bg-[#FCF9F5] pt-2.5 sm:hidden">
                                <span className="h-1 w-10 rounded-full bg-[#D8C8B6]" aria-hidden="true" />
                            </div>

                            <div className="flex items-center justify-between gap-3 border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EEDCC7] bg-[#FAF1E6] text-[#8B5A2B]">
                                        <PackagePlus className="h-5 w-5" aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0">
                                        <h3 className="truncate text-[16.5px] font-extrabold text-[#1A110B]">
                                            Tambah Stok Masuk
                                        </h3>
                                        <p className="truncate text-[12px] font-semibold text-[#7A6250]">
                                            {restockMenu.name}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setRestockMenu(null)}
                                    aria-label="Tutup jendela restok"
                                    className="compact-control flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#7A6250] hover:bg-[#EFE6DC] hover:text-[#1A110B]"
                                >
                                    <X className="h-5 w-5" aria-hidden="true" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmitRestock} className="space-y-4 px-5 py-5">
                                {/* Pratinjau Stok Sekarang -> Baru */}
                                <div className="flex items-center justify-between rounded-2xl border border-[#EFE6DC] bg-[#FCF9F5] px-4 py-3.5 tabular-nums">
                                    <div>
                                        <div className="text-[11px] font-bold tracking-wider text-[#856D5B] uppercase">
                                            Stok Sekarang
                                        </div>
                                        <div className="mt-0.5 text-[20px] font-extrabold text-[#5C4433]">
                                            {currentQty} unit
                                        </div>
                                    </div>
                                    <ArrowRight className="h-5 w-5 text-[#B58253]" aria-hidden="true" />
                                    <div className="text-right">
                                        <div className="text-[11px] font-bold tracking-wider text-[#15803D] uppercase">
                                            Setelah Restok
                                        </div>
                                        <div className="mt-0.5 text-[20px] font-extrabold text-[#15803D]">
                                            {nextQty} unit
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="restock_qty_input"
                                        className="mb-1.5 block text-[12.5px] font-extrabold text-[#2B1C14]"
                                    >
                                        Jumlah Stok Ditambahkan
                                    </label>
                                    <div className="flex items-center overflow-hidden rounded-xl border-2 border-[#8B5A2B] bg-white">
                                        <button
                                            type="button"
                                            onClick={() => adjustRestockQty(-1)}
                                            aria-label="Kurangi jumlah restok"
                                            className="compact-control flex h-[48px] w-12 items-center justify-center text-[#6F451E] hover:bg-[#FAF1E6]"
                                        >
                                            <Minus className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                        <input
                                            id="restock_qty_input"
                                            type="text"
                                            inputMode="numeric"
                                            required
                                            autoFocus
                                            value={restockQty}
                                            onChange={(e) => setRestockQty(e.target.value.replace(/\D/g, '').slice(0, 5))}
                                            className="h-[48px] w-full min-w-0 border-x border-[#EFE6DC] text-center text-[20px] font-extrabold tabular-nums text-[#1A110B] outline-none"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => adjustRestockQty(1)}
                                            aria-label="Tambah jumlah restok"
                                            className="compact-control flex h-[48px] w-12 items-center justify-center text-[#6F451E] hover:bg-[#FAF1E6]"
                                        >
                                            <Plus className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    </div>

                                    <div className="mt-2.5 grid grid-cols-4 gap-2">
                                        {RESTOCK_PRESETS.map((preset) => (
                                            <button
                                                key={preset}
                                                type="button"
                                                onClick={() => setRestockQty(String(preset))}
                                                className={`compact-control h-[36px] rounded-xl border text-[12.5px] font-extrabold tabular-nums transition ${
                                                    addAmount === preset
                                                        ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white'
                                                        : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                                                }`}
                                            >
                                                +{preset}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="safe-bottom-bar flex justify-end gap-2.5 border-t border-[#EFE6DC] pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setRestockMenu(null)}
                                        className="h-[44px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3222] hover:bg-[#FAF1E6]"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={restockSubmitting || addAmount < 1}
                                        className="inline-flex h-[44px] items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-5 text-[13.5px] font-extrabold text-white shadow-xs transition hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-55"
                                    >
                                        <Check className="h-4 w-4" aria-hidden="true" />
                                        <span>{restockSubmitting ? 'Menyimpan...' : 'Tambahkan Stok'}</span>
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                );
            })()}

            {/* Modal Atur Pemantauan Stok Modern */}
            {editingMenu && (
                <div
                    className="animate-pos-fade fixed inset-0 z-50 flex items-end justify-center bg-[#1A110B]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
                    onClick={() => setEditingMenu(null)}
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Atur Stok ${editingMenu.name}`}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="animate-pos-sheet sm:animate-pos-modal flex w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-w-[460px] sm:rounded-2xl sm:border sm:border-[#E5D9CA]"
                    >
                        <div className="flex justify-center bg-[#FCF9F5] pt-2.5 sm:hidden">
                            <span className="h-1 w-10 rounded-full bg-[#D8C8B6]" aria-hidden="true" />
                        </div>

                        <div className="flex items-center justify-between gap-3 border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4">
                            <div className="flex items-center gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EEDCC7] bg-[#FAF1E6] text-[#8B5A2B]">
                                    <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
                                </span>
                                <div className="min-w-0">
                                    <h3 className="truncate text-[16.5px] font-extrabold text-[#1A110B]">
                                        Pengaturan Stok
                                    </h3>
                                    <p className="truncate text-[12px] font-semibold text-[#7A6250]">
                                        {editingMenu.name} · {editingMenu.category_name}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingMenu(null)}
                                aria-label="Tutup pengaturan stok"
                                className="compact-control flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#7A6250] hover:bg-[#EFE6DC] hover:text-[#1A110B]"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveStock} className="space-y-4 px-5 py-5">
                            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#EFE6DC] bg-[#FCF9F5] px-4 py-3.5">
                                <div>
                                    <div className="text-[13.5px] font-extrabold text-[#1A110B]">
                                        Aktifkan Pemantauan Stok
                                    </div>
                                    <div className="text-[11.5px] text-[#7A6250]">
                                        Otomatis mengurangi stok setiap transaksi di kasir
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={stockForm.data.track_stock}
                                    onClick={() => stockForm.setData('track_stock', !stockForm.data.track_stock)}
                                    className={`compact-control relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                                        stockForm.data.track_stock ? 'bg-[#8B5A2B]' : 'bg-[#D6C7B8]'
                                    }`}
                                >
                                    <span
                                        className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                                            stockForm.data.track_stock ? 'translate-x-5.5' : 'translate-x-1'
                                        }`}
                                    />
                                </button>
                            </div>

                            {stockForm.data.track_stock ? (
                                <div className="animate-pos-item grid grid-cols-2 gap-3">
                                    <div>
                                        <label
                                            htmlFor="edit_stock_qty"
                                            className="mb-1.5 block text-[12px] font-extrabold text-[#3D271A]"
                                        >
                                            Sisa Stok Saat Ini
                                        </label>
                                        <div className="flex items-center overflow-hidden rounded-xl border border-[#DFD1C2] bg-white">
                                            <button
                                                type="button"
                                                onClick={() => adjustFormField('stock_qty', -1)}
                                                aria-label="Kurangi sisa stok"
                                                className="compact-control flex h-[42px] w-10 items-center justify-center text-[#6F451E] hover:bg-[#FAF1E6]"
                                            >
                                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                            </button>
                                            <input
                                                id="edit_stock_qty"
                                                type="text"
                                                inputMode="numeric"
                                                required
                                                value={stockForm.data.stock_qty}
                                                onChange={(e) =>
                                                    stockForm.setData(
                                                        'stock_qty',
                                                        e.target.value.replace(/\D/g, '').slice(0, 6),
                                                    )
                                                }
                                                className="h-[42px] w-full min-w-0 border-x border-[#EFE6DC] text-center text-[15px] font-extrabold tabular-nums text-[#1A110B] outline-none"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => adjustFormField('stock_qty', 1)}
                                                aria-label="Tambah sisa stok"
                                                className="compact-control flex h-[42px] w-10 items-center justify-center text-[#6F451E] hover:bg-[#FAF1E6]"
                                            >
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                            </button>
                                        </div>
                                        {stockForm.errors.stock_qty && (
                                            <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">
                                                {stockForm.errors.stock_qty}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="edit_low_stock_threshold"
                                            className="mb-1.5 block text-[12px] font-extrabold text-[#3D271A]"
                                        >
                                            Batas Pengingat
                                        </label>
                                        <div className="flex items-center overflow-hidden rounded-xl border border-[#DFD1C2] bg-white">
                                            <button
                                                type="button"
                                                onClick={() => adjustFormField('low_stock_threshold', -1)}
                                                aria-label="Kurangi batas pengingat"
                                                className="compact-control flex h-[42px] w-10 items-center justify-center text-[#6F451E] hover:bg-[#FAF1E6]"
                                            >
                                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                            </button>
                                            <input
                                                id="edit_low_stock_threshold"
                                                type="text"
                                                inputMode="numeric"
                                                required
                                                value={stockForm.data.low_stock_threshold}
                                                onChange={(e) =>
                                                    stockForm.setData(
                                                        'low_stock_threshold',
                                                        e.target.value.replace(/\D/g, '').slice(0, 6),
                                                    )
                                                }
                                                className="h-[42px] w-full min-w-0 border-x border-[#EFE6DC] text-center text-[15px] font-extrabold tabular-nums text-[#1A110B] outline-none"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => adjustFormField('low_stock_threshold', 1)}
                                                aria-label="Tambah batas pengingat"
                                                className="compact-control flex h-[42px] w-10 items-center justify-center text-[#6F451E] hover:bg-[#FAF1E6]"
                                            >
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                            </button>
                                        </div>
                                        {stockForm.errors.low_stock_threshold && (
                                            <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">
                                                {stockForm.errors.low_stock_threshold}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="rounded-xl border border-dashed border-[#DFD1C2] bg-[#FCF9F5] px-4 py-3 text-[12.5px] text-[#7A6250]">
                                    Menu ini akan dijual tanpa batas stok dan tidak memunculkan peringatan menipis.
                                </div>
                            )}

                            <div className="safe-bottom-bar flex justify-end gap-2.5 border-t border-[#EFE6DC] pt-4">
                                <button
                                    type="button"
                                    onClick={() => setEditingMenu(null)}
                                    className="h-[44px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3222] hover:bg-[#FAF1E6]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={stockForm.processing}
                                    className="inline-flex h-[44px] items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-5 text-[13.5px] font-extrabold text-white shadow-xs transition hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-60"
                                >
                                    <Check className="h-4 w-4" aria-hidden="true" />
                                    <span>{stockForm.processing ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
