import { useEffect, useMemo, useRef, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Coffee,
    Croissant,
    CupSoda,
    FolderCog,
    Layers,
    Lock,
    Minus,
    Package,
    Pencil,
    Plus,
    Search,
    Sparkles,
    Trash2,
    Upload,
    UtensilsCrossed,
    X,
} from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { formatRupiah } from '../../../utils/format';
import { kasirSwal, showLockedFeatureAlert } from '../../../utils/swal';

const PER_PAGE_OPTIONS = [5, 10, 25];

const QUICK_PRICE_PRESETS = [15000, 18000, 20000, 25000, 30000];

const SUGGESTED_CATEGORIES = ['Manual Brew', 'Kopi Literan', 'Pastry', 'Teh & Matcha', 'Camilan'];

const STATUS_FILTERS = [
    { key: 'all', label: 'Semua' },
    { key: 'active', label: 'Aktif' },
    { key: 'inactive', label: 'Nonaktif' },
];

function formatThousands(rawDigits) {
    if (!rawDigits) {
        return '';
    }
    const num = Number(rawDigits);
    if (!Number.isFinite(num)) {
        return '';
    }
    return new Intl.NumberFormat('id-ID').format(num);
}

function getCategoryVisual(categoryName = '') {
    const lower = String(categoryName).toLowerCase();
    if (lower.includes('es') || lower.includes('dingin') || lower.includes('ice')) {
        return {
            icon: CupSoda,
            iconBox: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE]',
            badge: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE]',
        };
    }
    if (lower.includes('makan') || lower.includes('snack') || lower.includes('roti') || lower.includes('pastry')) {
        return {
            icon: Croissant,
            iconBox: 'bg-[#FFF7ED] text-[#C2410C] border-[#FFEDD5]',
            badge: 'bg-[#FFF7ED] text-[#C2410C] border-[#FFEDD5]',
        };
    }
    if (lower.includes('non') || lower.includes('teh') || lower.includes('matcha') || lower.includes('coklat')) {
        return {
            icon: Sparkles,
            iconBox: 'bg-[#F0FDF4] text-[#15803D] border-[#DCFCE7]',
            badge: 'bg-[#F0FDF4] text-[#15803D] border-[#DCFCE7]',
        };
    }
    return {
        icon: Coffee,
        iconBox: 'bg-[#FAF1E6] text-[#8B5A2B] border-[#EEDCC7]',
        badge: 'bg-[#FAF1E6] text-[#7C4E23] border-[#EEDCC7]',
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

export default function MenusIndex({ categories = [], menus = [] }) {
    const { auth } = usePage().props;
    const currentPlan = String(auth?.outlet?.subscription_plan || 'pemula').toLowerCase();
    const currentPlanLabel = currentPlan === 'bisnis' ? 'Bisnis' : currentPlan === 'starter' ? 'Starter' : 'Pemula';
    const hasStarterAccess = currentPlan === 'starter' || currentPlan === 'bisnis';

    const [selectedCategoryId, setSelectedCategoryId] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [perPage, setPerPage] = useState(5);

    const [menuModalOpen, setMenuModalOpen] = useState(false);
    const [editingMenu, setEditingMenu] = useState(null);
    const [menuCategoryDropdownOpen, setMenuCategoryDropdownOpen] = useState(false);
    const menuCategoryDropdownRef = useRef(null);
    const [categoryModalOpen, setCategoryModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);

    const categoryForm = useForm({
        category_name: '',
    });

    const editCategoryForm = useForm({
        category_name: '',
    });

    const menuForm = useForm({
        category_id: categories[0]?.id || '',
        name: '',
        price: '',
        is_active: true,
        track_stock: false,
        stock_qty: '20',
        low_stock_threshold: '5',
    });

    useEffect(() => {
        if (!menuModalOpen) {
            setMenuCategoryDropdownOpen(false);
        }
    }, [menuModalOpen]);

    useEffect(() => {
        if (!menuCategoryDropdownOpen) {
            return undefined;
        }
        const handleOutside = (e) => {
            if (menuCategoryDropdownRef.current && !menuCategoryDropdownRef.current.contains(e.target)) {
                setMenuCategoryDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, [menuCategoryDropdownOpen]);

    // Tutup modal dengan tombol Escape
    useEffect(() => {
        if (!menuModalOpen && !categoryModalOpen) {
            return undefined;
        }
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (menuCategoryDropdownOpen) {
                    setMenuCategoryDropdownOpen(false);
                    return;
                }
                setMenuModalOpen(false);
                setCategoryModalOpen(false);
                setEditingCategory(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [menuModalOpen, categoryModalOpen, menuCategoryDropdownOpen]);

    // Ringkasan KPI Katalog
    const catalogStats = useMemo(() => {
        const totalMenus = menus.length;
        const activeMenus = menus.filter((m) => m.is_active).length;
        const inactiveMenus = totalMenus - activeMenus;
        const trackedMenus = menus.filter((m) => m.track_stock).length;
        const lowStockMenus = menus.filter(
            (m) =>
                m.track_stock &&
                m.low_stock_threshold !== null &&
                m.low_stock_threshold !== undefined &&
                (m.stock_qty ?? 0) <= m.low_stock_threshold,
        ).length;

        return { totalMenus, activeMenus, inactiveMenus, trackedMenus, lowStockMenus };
    }, [menus]);

    const filteredMenus = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();
        return menus.filter((menu) => {
            const matchCategory = selectedCategoryId === 'all' || menu.category_id === selectedCategoryId;
            const matchStatus =
                statusFilter === 'all' ||
                (statusFilter === 'active' && menu.is_active) ||
                (statusFilter === 'inactive' && !menu.is_active);
            const matchSearch =
                keyword === '' ||
                menu.name.toLowerCase().includes(keyword) ||
                menu.category_name.toLowerCase().includes(keyword);
            return matchCategory && matchStatus && matchSearch;
        });
    }, [menus, selectedCategoryId, statusFilter, searchQuery]);

    // Reset halaman ke 1 saat filter / pencarian / jumlah baris berubah
    useEffect(() => {
        setCurrentPage(1);
    }, [selectedCategoryId, statusFilter, searchQuery, perPage]);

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

    const handleCreateCategory = (e) => {
        e.preventDefault();
        categoryForm.post('/kategori', {
            preserveScroll: true,
            onSuccess: () => categoryForm.reset(),
        });
    };

    const startEditCategory = (cat) => {
        setEditingCategory(cat);
        editCategoryForm.setData('category_name', cat.name);
        editCategoryForm.clearErrors();
    };

    const handleUpdateCategory = (e) => {
        e.preventDefault();
        if (!editingCategory) {
            return;
        }
        editCategoryForm.patch(`/kategori/${editingCategory.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditingCategory(null),
        });
    };

    const handleDeleteCategory = (cat) => {
        kasirSwal
            .fire({
                icon: 'warning',
                iconColor: '#D97706',
                title: 'Hapus Kategori?',
                text: `Kategori "${cat.name}" akan dihapus permanen. Pastikan tidak ada menu di dalam kategori ini.`,
                showCancelButton: true,
                confirmButtonText: 'Ya, Hapus',
                cancelButtonText: 'Batal',
            })
            .then((result) => {
                if (result.isConfirmed) {
                    router.delete(`/kategori/${cat.id}`, {
                        preserveScroll: true,
                        onSuccess: () => {
                            if (selectedCategoryId === cat.id) {
                                setSelectedCategoryId('all');
                            }
                        },
                        onError: (errors) => {
                            if (errors.category) {
                                kasirSwal.fire({
                                    icon: 'info',
                                    iconColor: '#8B5A2B',
                                    title: 'Kategori Belum Bisa Dihapus',
                                    text: errors.category,
                                    confirmButtonText: 'Mengerti',
                                });
                            }
                        },
                    });
                }
            });
    };

    const openCreateMenuModal = () => {
        if (categories.length === 0) {
            kasirSwal.fire({
                icon: 'info',
                iconColor: '#8B5A2B',
                title: 'Buat Kategori Dahulu',
                text: 'Tambahkan minimal satu kategori menu sebelum menambahkan menu baru.',
                confirmButtonText: 'Buka Kelola Kategori',
                showCancelButton: true,
                cancelButtonText: 'Tutup',
            }).then((res) => {
                if (res.isConfirmed) {
                    setCategoryModalOpen(true);
                }
            });
            return;
        }

        setEditingMenu(null);
        menuForm.setData({
            category_id: selectedCategoryId !== 'all' ? selectedCategoryId : categories[0].id,
            name: '',
            price: '',
            is_active: true,
            track_stock: false,
            stock_qty: '20',
            low_stock_threshold: '5',
        });
        menuForm.clearErrors();
        setMenuModalOpen(true);
    };

    const openEditMenuModal = (menu) => {
        setEditingMenu(menu);
        menuForm.setData({
            category_id: menu.category_id,
            name: menu.name,
            price: String(menu.price),
            is_active: menu.is_active,
            track_stock: Boolean(menu.track_stock),
            stock_qty: menu.stock_qty !== null && menu.stock_qty !== undefined ? String(menu.stock_qty) : '20',
            low_stock_threshold:
                menu.low_stock_threshold !== null && menu.low_stock_threshold !== undefined
                    ? String(menu.low_stock_threshold)
                    : '5',
        });
        menuForm.clearErrors();
        setMenuModalOpen(true);
    };

    const handleSaveMenu = (e) => {
        e.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setMenuModalOpen(false);
                setEditingMenu(null);
                menuForm.reset();
            },
        };

        if (editingMenu) {
            menuForm.patch(`/menu/${editingMenu.id}`, options);
        } else {
            menuForm.post('/menu', options);
        }
    };

    const handleToggleMenu = (menu) => {
        router.patch(`/menu/${menu.id}/status`, {}, { preserveScroll: true });
    };

    const handleDeleteMenu = (menu) => {
        kasirSwal
            .fire({
                icon: 'warning',
                iconColor: '#DC2626',
                title: 'Hapus Menu?',
                text: `Menu "${menu.name}" akan dihapus dari daftar kasir. Riwayat transaksi lama tetap aman.`,
                showCancelButton: true,
                confirmButtonText: 'Ya, Hapus Menu',
                cancelButtonText: 'Batal',
                customClass: {
                    confirmButton: 'kasirkopi-swal-danger',
                },
            })
            .then((result) => {
                if (result.isConfirmed) {
                    router.delete(`/menu/${menu.id}`, { preserveScroll: true });
                }
            });
    };

    const handleImportMenuClick = () => {
        if (hasStarterAccess) {
            kasirSwal.fire({
                icon: 'info',
                iconColor: '#8B5A2B',
                title: 'Impor Menu (CSV, XML, XLSX)',
                text: `Fitur ini sudah termasuk dalam Paket ${currentPlanLabel} Anda dan sedang disiapkan pada pembaruan berikutnya.`,
                confirmButtonText: 'Mengerti',
            });
            return;
        }

        showLockedFeatureAlert({
            featureName: 'Impor Menu (CSV, XML, XLSX)',
            requiredPlan: 'Starter',
            currentPlan,
            onViewPackages: () => router.visit('/paket-langganan'),
        });
    };

    return (
        <AppLayout
            title="Menu & Kategori"
            breadcrumbLabel="Menu & Kategori"
            subtitle="Atur katalog minuman, makanan, harga jual, dan ketersediaan menu di layar kasir"
            headerActions={
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={handleImportMenuClick}
                        className={`compact-control hidden h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-3.5 text-[12.5px] font-bold shadow-2xs transition sm:inline-flex ${
                            hasStarterAccess
                                ? 'text-[#4A3222] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                                : 'text-[#6E5644] hover:bg-[#FAF6F0]'
                        }`}
                    >
                        {hasStarterAccess ? (
                            <Upload className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                        ) : (
                            <Lock className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                        )}
                        <span>Impor Menu</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setEditingCategory(null);
                            setCategoryModalOpen(true);
                        }}
                        className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-3.5 text-[12.5px] font-bold text-[#4A3222] shadow-2xs transition hover:border-[#C7A27E] hover:bg-[#FAF1E6]"
                    >
                        <FolderCog className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                        <span>Kelola Kategori</span>
                    </button>

                    <button
                        type="button"
                        onClick={openCreateMenuModal}
                        className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-4 text-[13px] font-extrabold text-white shadow-xs transition hover:from-[#8B5A2B] hover:to-[#6F451E]"
                    >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Tambah Menu</span>
                    </button>
                </div>
            }
        >
            <Head title="Menu & Kategori" />

            <div className="space-y-5">
                {/* 4 Kartu Ringkasan Katalog */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Total Menu</span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2 text-[22px] font-extrabold tracking-tight tabular-nums text-[#1A110B]">
                            {catalogStats.totalMenus}
                            <span className="ml-1 text-[13px] font-bold text-[#7A6250]">menu</span>
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-medium text-[#856D5B] tabular-nums">
                            {catalogStats.inactiveMenus > 0
                                ? `${catalogStats.inactiveMenus} sedang nonaktif`
                                : 'Semua menu siap dijual'}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Aktif di Kasir</span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D]">
                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2 text-[22px] font-extrabold tracking-tight tabular-nums text-[#15803D]">
                            {catalogStats.activeMenus}
                            <span className="ml-1 text-[13px] font-bold text-[#7A6250]">menu</span>
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-medium text-[#856D5B]">
                            Tampil langsung di layar POS
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Kategori Menu</span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                                <Layers className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2 text-[22px] font-extrabold tracking-tight tabular-nums text-[#1A110B]">
                            {categories.length}
                            <span className="ml-1 text-[13px] font-bold text-[#7A6250]">kategori</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setEditingCategory(null);
                                setCategoryModalOpen(true);
                            }}
                            className="compact-control mt-0.5 text-[11.5px] font-bold text-[#8B5A2B] hover:underline"
                        >
                            + Tambah / ubah kategori
                        </button>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-bold text-[#7A6250]">Stok Terpantau</span>
                            <span
                                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                                    catalogStats.lowStockMenus > 0
                                        ? 'bg-[#FFF8EB] text-[#B45309]'
                                        : 'bg-[#F5EFE8] text-[#8D735F]'
                                }`}
                            >
                                <Package className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2 text-[22px] font-extrabold tracking-tight tabular-nums text-[#1A110B]">
                            {catalogStats.trackedMenus}
                            <span className="ml-1 text-[13px] font-bold text-[#7A6250]">menu</span>
                        </div>
                        <div
                            className={`mt-0.5 text-[11.5px] font-medium tabular-nums ${
                                catalogStats.lowStockMenus > 0 ? 'font-bold text-[#B45309]' : 'text-[#856D5B]'
                            }`}
                        >
                            {catalogStats.lowStockMenus > 0
                                ? `${catalogStats.lowStockMenus} menu stok menipis`
                                : 'Pemantauan stok aman'}
                        </div>
                    </div>
                </div>

                {/* Toolbar Kategori Horizontal + Pencarian + Filter Status */}
                <div className="space-y-3 rounded-2xl border border-[#E5D9CA] bg-white p-3.5 shadow-2xs sm:p-4">
                    {/* Baris 1: Tab Kategori Horizontal */}
                    <div className="flex flex-wrap items-center gap-1.5 border-b border-[#F2E9DF] pb-3">
                        <button
                            type="button"
                            onClick={() => setSelectedCategoryId('all')}
                            className={`compact-control inline-flex h-[36px] items-center gap-2 rounded-full px-3.5 text-[12.5px] font-bold transition-all ${
                                selectedCategoryId === 'all'
                                    ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                    : 'border border-[#E5D9CA] bg-[#FCF9F5] text-[#4A3425] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                            }`}
                        >
                            <span>Semua Kategori</span>
                            <span
                                className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
                                    selectedCategoryId === 'all'
                                        ? 'bg-white/20 text-white'
                                        : 'bg-[#EFE6DC] text-[#6F451E]'
                                }`}
                            >
                                {menus.length}
                            </span>
                        </button>

                        {categories.map((cat) => {
                            const active = selectedCategoryId === cat.id;
                            return (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => setSelectedCategoryId(cat.id)}
                                    className={`compact-control inline-flex h-[36px] items-center gap-2 rounded-full px-3.5 text-[12.5px] font-bold transition-all ${
                                        active
                                            ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                            : 'border border-[#E5D9CA] bg-[#FCF9F5] text-[#4A3425] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                                    }`}
                                >
                                    <span>{cat.name}</span>
                                    <span
                                        className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
                                            active ? 'bg-white/20 text-white' : 'bg-[#EFE6DC] text-[#6F451E]'
                                        }`}
                                    >
                                        {cat.menus_count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Baris 2: Pencarian & Filter Status */}
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="relative w-full sm:max-w-[360px]">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8D735F]"
                                aria-hidden="true"
                            />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari nama menu atau kategori..."
                                className="h-[42px] w-full rounded-xl border border-[#E2D4C4] bg-[#FCF9F5] pr-9 pl-10 text-[13.5px] text-[#1A110B] placeholder-[#9A8472] transition outline-none focus:border-[#8B5A2B] focus:bg-white focus:ring-2 focus:ring-[#8B5A2B]/12"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    aria-label="Hapus pencarian"
                                    className="compact-control absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#8D735F] hover:bg-[#EFE6DC] hover:text-[#1A110B]"
                                >
                                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                            )}
                        </div>

                        <div className="inline-flex self-start rounded-full border border-[#E5D9CA] bg-[#F5EFE8] p-0.5 sm:self-auto">
                            {STATUS_FILTERS.map((opt) => (
                                <button
                                    key={opt.key}
                                    type="button"
                                    onClick={() => setStatusFilter(opt.key)}
                                    className={`compact-control h-[30px] rounded-full px-3.5 text-[12px] font-bold transition-all ${
                                        statusFilter === opt.key
                                            ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                            : 'text-[#6E5644] hover:text-[#1A110B]'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Tabel Daftar Menu 100% Lebar Penuh dengan Pagination */}
                <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-3.5">
                        <div>
                            <h2 className="text-[15px] font-extrabold text-[#1A110B]">Daftar Menu</h2>
                            <p className="text-[12px] text-[#7A6250]">
                                Perubahan harga menu tidak memengaruhi laporan transaksi sebelumnya
                            </p>
                        </div>
                        <span className="rounded-full bg-[#F4ECE2] px-3 py-1 text-[12px] font-bold tabular-nums text-[#6F451E]">
                            {totalFiltered} menu
                        </span>
                    </div>

                    {paginatedMenus.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FAF4EB] text-[#B58253]">
                                <Coffee className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <p className="mt-3 text-[15px] font-extrabold text-[#1A110B]">
                                Tidak ada menu ditemukan
                            </p>
                            <p className="mt-1 max-w-[340px] text-[12.5px] text-[#7A6250]">
                                Coba pilih kategori lain, ubah filter status, atau tambahkan menu baru ke katalog Anda.
                            </p>
                            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                                {(selectedCategoryId !== 'all' || statusFilter !== 'all' || searchQuery) && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedCategoryId('all');
                                            setStatusFilter('all');
                                            setSearchQuery('');
                                        }}
                                        className="compact-control h-[38px] rounded-xl border border-[#DFD1C2] bg-[#FAF6F0] px-4 text-[12.5px] font-bold text-[#4A3425] hover:bg-[#F2E9DD]"
                                    >
                                        Reset Filter
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={openCreateMenuModal}
                                    className="compact-control inline-flex h-[38px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-extrabold text-white hover:bg-[#70461E]"
                                >
                                    <Plus className="h-4 w-4" aria-hidden="true" />
                                    <span>Tambah Menu</span>
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* Kartu Responsif untuk HP */}
                            <div className="space-y-2.5 p-3.5 md:hidden">
                                {paginatedMenus.map((menu) => {
                                    const visual = getCategoryVisual(menu.category_name);
                                    const CatIcon = visual.icon;
                                    const isLowStock =
                                        menu.track_stock &&
                                        menu.low_stock_threshold !== null &&
                                        (menu.stock_qty ?? 0) <= menu.low_stock_threshold;

                                    return (
                                        <div
                                            key={menu.id}
                                            className="rounded-xl border border-[#EAE0D5] bg-[#FCF9F5] p-3.5"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <span
                                                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${visual.iconBox}`}
                                                    >
                                                        <CatIcon className="h-4 w-4" aria-hidden="true" />
                                                    </span>
                                                    <div className="min-w-0">
                                                        <div className="truncate text-[14.5px] font-extrabold text-[#1A110B]">
                                                            {menu.name}
                                                        </div>
                                                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11.5px] font-semibold text-[#7A6250]">
                                                            <span>{menu.category_name}</span>
                                                            {menu.track_stock && (
                                                                <span
                                                                    className={`tabular-nums ${
                                                                        isLowStock ? 'font-bold text-[#B45309]' : ''
                                                                    }`}
                                                                >
                                                                    · Stok {menu.stock_qty ?? 0}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    role="switch"
                                                    aria-checked={menu.is_active}
                                                    aria-label={`Ubah status ${menu.name}`}
                                                    onClick={() => handleToggleMenu(menu)}
                                                    className={`compact-control relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                                                        menu.is_active ? 'bg-[#16A34A]' : 'bg-[#D6C7B8]'
                                                    }`}
                                                >
                                                    <span
                                                        className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                                                            menu.is_active ? 'translate-x-5.5' : 'translate-x-1'
                                                        }`}
                                                    />
                                                </button>
                                            </div>

                                            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EFE6DC] pt-3">
                                                <div className="text-[16px] font-extrabold tabular-nums text-[#8B5A2B]">
                                                    {formatRupiah(menu.price)}
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditMenuModal(menu)}
                                                        className="compact-control inline-flex h-[36px] items-center gap-1 rounded-lg border border-[#DFD1C2] bg-white px-3 text-[12px] font-bold text-[#4A3222]"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                        <span>Ubah</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteMenu(menu)}
                                                        aria-label={`Hapus ${menu.name}`}
                                                        className="compact-control inline-flex h-[36px] w-[36px] items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Tabel Desktop & Tablet Lebar Penuh */}
                            <div
                                role="region"
                                aria-label="Tabel daftar menu"
                                tabIndex={0}
                                className="hidden overflow-x-auto md:block"
                            >
                                <table className="w-full min-w-[720px] border-collapse text-left text-[13.5px]">
                                    <thead>
                                        <tr className="border-b border-[#EFE6DC] bg-white text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                            <th className="py-3 pr-3 pl-5">Menu</th>
                                            <th className="py-3 pr-3">Kategori</th>
                                            <th className="py-3 pr-3 text-right">Harga Jual</th>
                                            <th className="py-3 pr-3 text-center">Status di Kasir</th>
                                            <th className="py-3 pr-5 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#F3EAE0]">
                                        {paginatedMenus.map((menu) => {
                                            const visual = getCategoryVisual(menu.category_name);
                                            const CatIcon = visual.icon;
                                            const isLowStock =
                                                menu.track_stock &&
                                                menu.low_stock_threshold !== null &&
                                                (menu.stock_qty ?? 0) <= menu.low_stock_threshold;

                                            return (
                                                <tr
                                                    key={menu.id}
                                                    className={`transition-colors hover:bg-[#FCF9F5] ${
                                                        menu.is_active ? '' : 'opacity-70'
                                                    }`}
                                                >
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
                                                                <div className="mt-0.5 text-[11.5px] font-medium text-[#856D5B] tabular-nums">
                                                                    {menu.track_stock ? (
                                                                        <span
                                                                            className={
                                                                                isLowStock
                                                                                    ? 'font-bold text-[#B45309]'
                                                                                    : ''
                                                                            }
                                                                        >
                                                                            Stok tersisa: {menu.stock_qty ?? 0}
                                                                            {isLowStock ? ' (Menipis)' : ''}
                                                                        </span>
                                                                    ) : (
                                                                        'Tanpa batasan stok'
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    <td className="py-3.5 pr-3">
                                                        <span
                                                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px] font-bold ${visual.badge}`}
                                                        >
                                                            {menu.category_name}
                                                        </span>
                                                    </td>

                                                    <td className="py-3.5 pr-3 text-right font-extrabold tabular-nums text-[#1A110B]">
                                                        {formatRupiah(menu.price)}
                                                    </td>

                                                    <td className="py-3.5 pr-3 text-center">
                                                        <button
                                                            type="button"
                                                            role="switch"
                                                            aria-checked={menu.is_active}
                                                            onClick={() => handleToggleMenu(menu)}
                                                            className="compact-control inline-flex items-center gap-2 rounded-full px-2 py-1 transition hover:bg-[#F5EFE8]"
                                                        >
                                                            <span
                                                                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                                                                    menu.is_active ? 'bg-[#16A34A]' : 'bg-[#D6C7B8]'
                                                                }`}
                                                            >
                                                                <span
                                                                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-2xs transition-transform ${
                                                                        menu.is_active
                                                                            ? 'translate-x-4.5'
                                                                            : 'translate-x-1'
                                                                    }`}
                                                                />
                                                            </span>
                                                            <span
                                                                className={`text-[12px] font-bold ${
                                                                    menu.is_active
                                                                        ? 'text-[#15803D]'
                                                                        : 'text-[#7A6250]'
                                                                }`}
                                                            >
                                                                {menu.is_active ? 'Aktif' : 'Nonaktif'}
                                                            </span>
                                                        </button>
                                                    </td>

                                                    <td className="py-3.5 pr-5 text-right">
                                                        <div className="inline-flex items-center justify-end gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditMenuModal(menu)}
                                                                className="compact-control inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2D4C4] bg-[#FCF9F5] px-3 text-[12px] font-bold text-[#4A3425] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6] hover:text-[#6F451E]"
                                                            >
                                                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                                <span>Ubah</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteMenu(menu)}
                                                                className="compact-control inline-flex h-8 items-center gap-1 rounded-lg border border-[#FECACA] bg-white px-2.5 text-[12px] font-bold text-[#B91C1C] transition hover:bg-[#FEF2F2]"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                                <span>Hapus</span>
                                                            </button>
                                                        </div>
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
                                            htmlFor="menus_per_page"
                                            className="text-[12px] font-semibold text-[#7A6250]"
                                        >
                                            Tampilkan
                                        </label>
                                        <select
                                            id="menus_per_page"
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
                                    aria-label="Navigasi halaman daftar menu"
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

            {/* Modal Kelola Kategori (Lega, Saran Cepat, & Proteksi Kategori Terpakai) */}
            {categoryModalOpen && (() => {
                const existingLower = new Set(categories.map((c) => c.name.trim().toLowerCase()));
                const unusedSuggestions = SUGGESTED_CATEGORIES.filter(
                    (name) => !existingLower.has(name.toLowerCase()),
                );

                return (
                    <div
                        className="animate-pos-fade fixed inset-0 z-50 flex items-end justify-center bg-[#1A110B]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
                        onClick={() => {
                            setCategoryModalOpen(false);
                            setEditingCategory(null);
                        }}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Kelola Kategori Menu"
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="animate-pos-sheet sm:animate-pos-modal flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-w-[560px] sm:rounded-2xl sm:border sm:border-[#E5D9CA]"
                        >
                            {/* Pegangan Geser HP */}
                            <div className="flex justify-center bg-[#FCF9F5] pt-2.5 sm:hidden">
                                <span className="h-1 w-10 rounded-full bg-[#D8C8B6]" aria-hidden="true" />
                            </div>

                            {/* Header Berikon */}
                            <div className="flex items-center justify-between gap-3 border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4 sm:px-6">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EEDCC7] bg-[#FAF1E6] text-[#8B5A2B]">
                                        <Layers className="h-5 w-5" aria-hidden="true" />
                                    </span>
                                    <div>
                                        <h3 className="text-[17px] font-extrabold text-[#1A110B]">
                                            Kelola Kategori Menu
                                        </h3>
                                        <p className="text-[12px] text-[#7A6250]">
                                            Kelompokkan menu agar kasir lebih cepat mencari pesanan
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setCategoryModalOpen(false);
                                        setEditingCategory(null);
                                    }}
                                    aria-label="Tutup jendela kategori"
                                    className="compact-control flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#7A6250] transition hover:bg-[#EFE6DC] hover:text-[#1A110B]"
                                >
                                    <X className="h-5 w-5" aria-hidden="true" />
                                </button>
                            </div>

                            <div className="sidebar-scroll space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
                                {/* Form Tambah Kategori + Saran Cepat */}
                                <div className="rounded-2xl border border-[#EFE6DC] bg-[#FCF9F5] p-4">
                                    <form onSubmit={handleCreateCategory} className="space-y-2">
                                        <label
                                            htmlFor="new_category_name"
                                            className="block text-[12.5px] font-extrabold text-[#2B1C14]"
                                        >
                                            Tambah Kategori Baru
                                        </label>
                                        <div className="flex gap-2">
                                            <input
                                                id="new_category_name"
                                                type="text"
                                                required
                                                value={categoryForm.data.category_name}
                                                onChange={(e) => categoryForm.setData('category_name', e.target.value)}
                                                placeholder="Ketik nama kategori, mis. Kopi Literan"
                                                className="h-[44px] flex-1 rounded-xl border border-[#DFD1C2] bg-white px-3.5 text-[13.5px] font-semibold text-[#1A110B] placeholder-[#9A8472] transition outline-none focus:border-[#8B5A2B] focus:ring-2 focus:ring-[#8B5A2B]/12"
                                            />
                                            <button
                                                type="submit"
                                                disabled={categoryForm.processing}
                                                className="compact-control inline-flex h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-4 text-[13px] font-extrabold text-white shadow-xs transition hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-60"
                                            >
                                                <Plus className="h-4 w-4" aria-hidden="true" />
                                                <span>Tambah</span>
                                            </button>
                                        </div>
                                        {categoryForm.errors.category_name && (
                                            <p className="text-[12px] font-semibold text-[#DC2626]">
                                                {categoryForm.errors.category_name}
                                            </p>
                                        )}
                                    </form>

                                    {unusedSuggestions.length > 0 && (
                                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                            <span className="text-[11px] font-bold text-[#856D5B]">Saran cepat:</span>
                                            {unusedSuggestions.map((label) => (
                                                <button
                                                    key={label}
                                                    type="button"
                                                    onClick={() => categoryForm.setData('category_name', label)}
                                                    className="compact-control rounded-full border border-[#E2D4C4] bg-white px-2.5 py-1 text-[11.5px] font-bold text-[#5C4433] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6] hover:text-[#6F451E]"
                                                >
                                                    + {label}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Daftar Kategori Tersimpan */}
                                <div>
                                    <div className="mb-2.5 flex items-center justify-between text-[11.5px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                                        <span>Kategori Tersimpan</span>
                                        <span className="tabular-nums">{categories.length} kategori</span>
                                    </div>

                                    {categories.length === 0 ? (
                                        <div className="rounded-xl border border-dashed border-[#DFD1C2] bg-[#FCF9F5] px-4 py-8 text-center text-[13px] text-[#7A6250]">
                                            Belum ada kategori. Tambahkan kategori pertama Anda di atas.
                                        </div>
                                    ) : (
                                        <div className="divide-y divide-[#F3EAE0] overflow-hidden rounded-2xl border border-[#EFE6DC] bg-white">
                                            {categories.map((cat) => {
                                                const isEditing = editingCategory?.id === cat.id;
                                                const visual = getCategoryVisual(cat.name);
                                                const CatIcon = visual.icon;
                                                const hasMenus = (cat.menus_count || 0) > 0;

                                                return (
                                                    <div
                                                        key={cat.id}
                                                        className={`px-4 py-3 transition-colors ${
                                                            isEditing ? 'bg-[#FAF1E6]/70' : 'hover:bg-[#FCF9F5]'
                                                        }`}
                                                    >
                                                        {isEditing ? (
                                                            <form
                                                                onSubmit={handleUpdateCategory}
                                                                className="flex flex-col gap-2 sm:flex-row sm:items-center"
                                                            >
                                                                <input
                                                                    type="text"
                                                                    required
                                                                    autoFocus
                                                                    value={editCategoryForm.data.category_name}
                                                                    onChange={(e) =>
                                                                        editCategoryForm.setData(
                                                                            'category_name',
                                                                            e.target.value,
                                                                        )
                                                                    }
                                                                    className="h-[40px] flex-1 rounded-xl border-2 border-[#8B5A2B] bg-white px-3 text-[13.5px] font-bold text-[#1A110B] outline-none"
                                                                />
                                                                <div className="flex items-center gap-1.5">
                                                                    <button
                                                                        type="submit"
                                                                        disabled={editCategoryForm.processing}
                                                                        className="compact-control inline-flex h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 text-[12.5px] font-extrabold text-white transition hover:bg-[#15803D] sm:flex-none"
                                                                    >
                                                                        <Check className="h-4 w-4" aria-hidden="true" />
                                                                        <span>Simpan</span>
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setEditingCategory(null)}
                                                                        className="compact-control inline-flex h-[40px] items-center justify-center rounded-xl border border-[#DFD1C2] bg-white px-3 text-[12.5px] font-bold text-[#5C4433] hover:bg-[#FAF6F0]"
                                                                    >
                                                                        Batal
                                                                    </button>
                                                                </div>
                                                            </form>
                                                        ) : (
                                                            <div className="flex items-center justify-between gap-3">
                                                                <div className="flex min-w-0 items-center gap-3">
                                                                    <span
                                                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${visual.iconBox}`}
                                                                    >
                                                                        <CatIcon className="h-4 w-4" aria-hidden="true" />
                                                                    </span>
                                                                    <div className="min-w-0">
                                                                        <div className="truncate text-[14px] font-extrabold text-[#1A110B]">
                                                                            {cat.name}
                                                                        </div>
                                                                        <div className="mt-0.5 text-[11.5px] font-semibold text-[#856D5B] tabular-nums">
                                                                            {hasMenus
                                                                                ? `Digunakan ${cat.menus_count} menu`
                                                                                : 'Belum ada menu'}
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                <div className="flex shrink-0 items-center gap-1.5">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => startEditCategory(cat)}
                                                                        className="compact-control inline-flex h-[34px] items-center gap-1 rounded-lg border border-[#E2D4C4] bg-[#FCF9F5] px-2.5 text-[12px] font-bold text-[#4A3425] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6] hover:text-[#6F451E]"
                                                                    >
                                                                        <Pencil
                                                                            className="h-3.5 w-3.5"
                                                                            aria-hidden="true"
                                                                        />
                                                                        <span>Ubah</span>
                                                                    </button>

                                                                    {hasMenus ? (
                                                                        <span
                                                                            title="Pindahkan atau hapus menu di kategori ini terlebih dahulu untuk menghapus kategori"
                                                                            className="inline-flex h-[34px] items-center rounded-lg border border-[#EFE6DC] bg-[#FAF6F0] px-2.5 text-[11px] font-bold text-[#9A8472]"
                                                                        >
                                                                            Terpakai
                                                                        </span>
                                                                    ) : (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleDeleteCategory(cat)}
                                                                            className="compact-control inline-flex h-[34px] items-center gap-1 rounded-lg border border-[#FECACA] bg-white px-2.5 text-[12px] font-bold text-[#B91C1C] transition hover:bg-[#FEF2F2]"
                                                                        >
                                                                            <Trash2
                                                                                className="h-3.5 w-3.5"
                                                                                aria-hidden="true"
                                                                            />
                                                                            <span>Hapus</span>
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="safe-bottom-bar flex justify-end border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-3.5 sm:px-6">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setCategoryModalOpen(false);
                                        setEditingCategory(null);
                                    }}
                                    className="compact-control h-[40px] rounded-xl border border-[#DFD1C2] bg-white px-5 text-[13px] font-bold text-[#4A3222] transition hover:bg-[#FAF1E6]"
                                >
                                    Selesai
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* Modal Tambah / Ubah Menu (2 Kolom Modern dengan Visual Kategori, Preset Harga, Toggle Switch & Pratinjau Kartu Kasir) */}
            {menuModalOpen && (() => {
                const selectedCategoryObj =
                    categories.find((c) => c.id === menuForm.data.category_id) || categories[0] || null;
                const previewCategoryName = selectedCategoryObj?.name || 'Kategori';
                const previewVisual = getCategoryVisual(previewCategoryName);
                const PreviewCatIcon = previewVisual.icon;
                const previewPriceNumber = Number(menuForm.data.price) || 0;
                const previewStockQty = Number(menuForm.data.stock_qty) || 0;
                const previewLowThreshold = Number(menuForm.data.low_stock_threshold) || 0;
                const previewIsLowStock = menuForm.data.track_stock && previewStockQty <= previewLowThreshold;

                const adjustStockField = (field, delta) => {
                    const current = Number(menuForm.data[field]) || 0;
                    const next = Math.max(0, Math.min(999999, current + delta));
                    menuForm.setData(field, String(next));
                };

                return (
                    <div
                        className="animate-pos-fade fixed inset-0 z-50 flex items-end justify-center bg-[#1A110B]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
                        onClick={() => setMenuModalOpen(false)}
                        role="dialog"
                        aria-modal="true"
                        aria-label={editingMenu ? 'Ubah Data Menu' : 'Tambah Menu Baru'}
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="animate-pos-sheet sm:animate-pos-modal flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[88dvh] sm:max-w-[760px] sm:rounded-2xl sm:border sm:border-[#E5D9CA]"
                        >
                            {/* Pegangan Geser HP */}
                            <div className="flex justify-center bg-[#FCF9F5] pt-2.5 sm:hidden">
                                <span className="h-1 w-10 rounded-full bg-[#D8C8B6]" aria-hidden="true" />
                            </div>

                            {/* Header Berikon */}
                            <div className="flex items-center justify-between gap-3 border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4 sm:px-6">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EEDCC7] bg-[#FAF1E6] text-[#8B5A2B]">
                                        {editingMenu ? (
                                            <Pencil className="h-5 w-5" aria-hidden="true" />
                                        ) : (
                                            <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
                                        )}
                                    </span>
                                    <div>
                                        <h3 className="text-[17px] font-extrabold text-[#1A110B]">
                                            {editingMenu ? 'Ubah Data Menu' : 'Tambah Menu Baru'}
                                        </h3>
                                        <p className="text-[12px] text-[#7A6250]">
                                            Atur informasi menu, harga jual, dan tampilan kartu di layar kasir
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setMenuModalOpen(false)}
                                    aria-label="Tutup jendela menu"
                                    className="compact-control flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#7A6250] transition hover:bg-[#EFE6DC] hover:text-[#1A110B]"
                                >
                                    <X className="h-5 w-5" aria-hidden="true" />
                                </button>
                            </div>

                            {/* Isi Form 2 Kolom (Kiri Form, Kanan Live Preview POS) */}
                            <form onSubmit={handleSaveMenu} className="flex min-h-0 flex-1 flex-col">
                                <div className="sidebar-scroll grid grid-cols-1 gap-6 overflow-y-auto px-5 py-5 sm:px-6 md:grid-cols-12">
                                    {/* Kolom Kiri (7 col): Input Terstruktur */}
                                    <div className="space-y-4 md:col-span-7">
                                        <div>
                                            <label
                                                htmlFor="menu_name"
                                                className="mb-1.5 block text-[12.5px] font-extrabold text-[#2B1C14]"
                                            >
                                                Nama Menu
                                            </label>
                                            <input
                                                id="menu_name"
                                                type="text"
                                                required
                                                autoFocus
                                                value={menuForm.data.name}
                                                onChange={(e) => menuForm.setData('name', e.target.value)}
                                                placeholder="Contoh: Es Kopi Susu Gula Aren"
                                                className="h-[46px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3.5 text-[14px] font-semibold text-[#1A110B] placeholder-[#9A8472] transition outline-none focus:border-[#8B5A2B] focus:bg-white focus:ring-2 focus:ring-[#8B5A2B]/12"
                                            />
                                            {menuForm.errors.name && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                                    {menuForm.errors.name}
                                                </p>
                                            )}
                                        </div>

                                        {/* Dropdown Kustom Kategori Modern (Hemat Ruang & Rapi) */}
                                        <div ref={menuCategoryDropdownRef} className="relative">
                                            <label className="mb-1.5 block text-[12.5px] font-extrabold text-[#2B1C14]">
                                                Kategori Menu
                                            </label>
                                            <button
                                                type="button"
                                                aria-haspopup="listbox"
                                                aria-expanded={menuCategoryDropdownOpen}
                                                onClick={() => setMenuCategoryDropdownOpen((prev) => !prev)}
                                                className={`flex h-[46px] w-full items-center justify-between gap-2.5 rounded-xl border bg-[#FCF9F5] px-3.5 text-left transition outline-none ${
                                                    menuCategoryDropdownOpen
                                                        ? 'border-[#8B5A2B] bg-white ring-2 ring-[#8B5A2B]/12'
                                                        : 'border-[#DFD1C2] hover:border-[#C7A27E]'
                                                }`}
                                            >
                                                <span className="flex min-w-0 items-center gap-2.5">
                                                    <span
                                                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${previewVisual.iconBox}`}
                                                    >
                                                        <PreviewCatIcon className="h-3.5 w-3.5" aria-hidden="true" />
                                                    </span>
                                                    <span className="truncate text-[13.5px] font-bold text-[#1A110B]">
                                                        {selectedCategoryObj?.name || 'Pilih kategori'}
                                                    </span>
                                                </span>
                                                <ChevronDown
                                                    className={`h-4 w-4 shrink-0 text-[#7A6250] transition-transform duration-200 ${
                                                        menuCategoryDropdownOpen ? 'rotate-180 text-[#8B5A2B]' : ''
                                                    }`}
                                                    aria-hidden="true"
                                                />
                                            </button>

                                            {menuCategoryDropdownOpen && (
                                                <div
                                                    role="listbox"
                                                    className="animate-pos-item sidebar-scroll absolute right-0 left-0 z-30 mt-1.5 max-h-[216px] overflow-y-auto rounded-xl border border-[#DFD1C2] bg-white p-1.5 shadow-xl"
                                                >
                                                    {categories.map((cat) => {
                                                        const selected = menuForm.data.category_id === cat.id;
                                                        const visual = getCategoryVisual(cat.name);
                                                        const CatIcon = visual.icon;

                                                        return (
                                                            <button
                                                                key={cat.id}
                                                                type="button"
                                                                role="option"
                                                                aria-selected={selected}
                                                                onClick={() => {
                                                                    menuForm.setData('category_id', cat.id);
                                                                    setMenuCategoryDropdownOpen(false);
                                                                }}
                                                                className={`compact-control flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition ${
                                                                    selected
                                                                        ? 'bg-[#FAF1E6] text-[#6F451E]'
                                                                        : 'text-[#2B1C14] hover:bg-[#FCF9F5]'
                                                                }`}
                                                            >
                                                                <span className="flex min-w-0 items-center gap-2.5">
                                                                    <span
                                                                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${visual.iconBox}`}
                                                                    >
                                                                        <CatIcon
                                                                            className="h-3.5 w-3.5"
                                                                            aria-hidden="true"
                                                                        />
                                                                    </span>
                                                                    <span className="truncate text-[13px] font-bold">
                                                                        {cat.name}
                                                                    </span>
                                                                </span>
                                                                <span className="flex shrink-0 items-center gap-2">
                                                                    <span className="text-[11px] font-semibold text-[#856D5B] tabular-nums">
                                                                        {cat.menus_count} menu
                                                                    </span>
                                                                    {selected && (
                                                                        <Check
                                                                            className="h-4 w-4 text-[#8B5A2B]"
                                                                            aria-hidden="true"
                                                                        />
                                                                    )}
                                                                </span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            )}

                                            {menuForm.errors.category_id && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                                    {menuForm.errors.category_id}
                                                </p>
                                            )}
                                        </div>

                                        {/* Harga Jual + Preset Harga Cepat */}
                                        <div>
                                            <label
                                                htmlFor="menu_price"
                                                className="mb-1.5 block text-[12.5px] font-extrabold text-[#2B1C14]"
                                            >
                                                Harga Jual (Rupiah Bulat)
                                            </label>
                                            <div className="relative">
                                                <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[15px] font-extrabold text-[#856D5B]">
                                                    Rp
                                                </span>
                                                <input
                                                    id="menu_price"
                                                    type="text"
                                                    inputMode="numeric"
                                                    required
                                                    value={formatThousands(menuForm.data.price)}
                                                    onChange={(e) =>
                                                        menuForm.setData(
                                                            'price',
                                                            e.target.value.replace(/\D/g, '').slice(0, 9),
                                                        )
                                                    }
                                                    placeholder="18.000"
                                                    className="h-[48px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-4 pl-11 text-[18px] font-extrabold tabular-nums text-[#1A110B] placeholder-[#B09B88] transition outline-none focus:border-[#8B5A2B] focus:bg-white focus:ring-2 focus:ring-[#8B5A2B]/12"
                                                />
                                            </div>
                                            <div className="mt-2 flex flex-wrap gap-1.5">
                                                {QUICK_PRICE_PRESETS.map((preset) => {
                                                    const active = previewPriceNumber === preset;
                                                    return (
                                                        <button
                                                            key={preset}
                                                            type="button"
                                                            onClick={() => menuForm.setData('price', String(preset))}
                                                            className={`compact-control rounded-lg border px-2.5 py-1 text-[11.5px] font-bold tabular-nums transition ${
                                                                active
                                                                    ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white'
                                                                    : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                                                            }`}
                                                        >
                                                            {formatRupiah(preset)}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            {menuForm.errors.price && (
                                                <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                                    {menuForm.errors.price}
                                                </p>
                                            )}
                                        </div>

                                        {/* Saklar Tampilan & Pemantauan Stok Modern */}
                                        <div className="divide-y divide-[#EFE6DC] rounded-2xl border border-[#EFE6DC] bg-[#FCF9F5]">
                                            <div className="flex items-center justify-between gap-3 px-4 py-3">
                                                <div>
                                                    <div className="text-[13px] font-extrabold text-[#1A110B]">
                                                        Tampilkan di Layar Kasir
                                                    </div>
                                                    <div className="text-[11.5px] text-[#7A6250]">
                                                        Langsung tersedia untuk dipilih saat transaksi
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    role="switch"
                                                    aria-checked={menuForm.data.is_active}
                                                    onClick={() => menuForm.setData('is_active', !menuForm.data.is_active)}
                                                    className={`compact-control relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                                                        menuForm.data.is_active ? 'bg-[#16A34A]' : 'bg-[#D6C7B8]'
                                                    }`}
                                                >
                                                    <span
                                                        className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                                                            menuForm.data.is_active ? 'translate-x-5.5' : 'translate-x-1'
                                                        }`}
                                                    />
                                                </button>
                                            </div>

                                            <div className="px-4 py-3">
                                                <div className="flex items-center justify-between gap-3">
                                                    <div>
                                                        <div className="text-[13px] font-extrabold text-[#1A110B]">
                                                            Pantau Stok Produk
                                                        </div>
                                                        <div className="text-[11.5px] text-[#7A6250]">
                                                            Otomatis berkurang saat terjual &amp; beri tanda menipis
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        role="switch"
                                                        aria-checked={menuForm.data.track_stock}
                                                        onClick={() =>
                                                            menuForm.setData('track_stock', !menuForm.data.track_stock)
                                                        }
                                                        className={`compact-control relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                                                            menuForm.data.track_stock ? 'bg-[#8B5A2B]' : 'bg-[#D6C7B8]'
                                                        }`}
                                                    >
                                                        <span
                                                            className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                                                                menuForm.data.track_stock
                                                                    ? 'translate-x-5.5'
                                                                    : 'translate-x-1'
                                                            }`}
                                                        />
                                                    </button>
                                                </div>

                                                {menuForm.data.track_stock && (
                                                    <div className="animate-pos-item mt-3 grid grid-cols-2 gap-3 border-t border-[#EAE0D5] pt-3">
                                                        <div>
                                                            <label
                                                                htmlFor="menu_stock_qty"
                                                                className="mb-1 block text-[11.5px] font-bold text-[#5C4332]"
                                                            >
                                                                Stok Saat Ini
                                                            </label>
                                                            <div className="flex items-center overflow-hidden rounded-xl border border-[#DFD1C2] bg-white">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => adjustStockField('stock_qty', -1)}
                                                                    aria-label="Kurangi stok"
                                                                    className="compact-control flex h-[38px] w-9 items-center justify-center text-[#6F451E] hover:bg-[#FAF1E6]"
                                                                >
                                                                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                                                </button>
                                                                <input
                                                                    id="menu_stock_qty"
                                                                    type="text"
                                                                    inputMode="numeric"
                                                                    value={menuForm.data.stock_qty}
                                                                    onChange={(e) =>
                                                                        menuForm.setData(
                                                                            'stock_qty',
                                                                            e.target.value.replace(/\D/g, '').slice(0, 6),
                                                                        )
                                                                    }
                                                                    className="h-[38px] w-full min-w-0 border-x border-[#EFE6DC] text-center text-[13.5px] font-extrabold tabular-nums text-[#1A110B] outline-none"
                                                                />
                                                                <button
                                                                    type="button"
                                                                    onClick={() => adjustStockField('stock_qty', 1)}
                                                                    aria-label="Tambah stok"
                                                                    className="compact-control flex h-[38px] w-9 items-center justify-center text-[#6F451E] hover:bg-[#FAF1E6]"
                                                                >
                                                                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                                </button>
                                                            </div>
                                                        </div>

                                                        <div>
                                                            <label
                                                                htmlFor="menu_stock_threshold"
                                                                className="mb-1 block text-[11.5px] font-bold text-[#5C4332]"
                                                            >
                                                                Batas Menipis
                                                            </label>
                                                            <div className="flex items-center overflow-hidden rounded-xl border border-[#DFD1C2] bg-white">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        adjustStockField('low_stock_threshold', -1)
                                                                    }
                                                                    aria-label="Kurangi batas menipis"
                                                                    className="compact-control flex h-[38px] w-9 items-center justify-center text-[#6F451E] hover:bg-[#FAF1E6]"
                                                                >
                                                                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                                                </button>
                                                                <input
                                                                    id="menu_stock_threshold"
                                                                    type="text"
                                                                    inputMode="numeric"
                                                                    value={menuForm.data.low_stock_threshold}
                                                                    onChange={(e) =>
                                                                        menuForm.setData(
                                                                            'low_stock_threshold',
                                                                            e.target.value.replace(/\D/g, '').slice(0, 6),
                                                                        )
                                                                    }
                                                                    className="h-[38px] w-full min-w-0 border-x border-[#EFE6DC] text-center text-[13.5px] font-extrabold tabular-nums text-[#1A110B] outline-none"
                                                                />
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        adjustStockField('low_stock_threshold', 1)
                                                                    }
                                                                    aria-label="Tambah batas menipis"
                                                                    className="compact-control flex h-[38px] w-9 items-center justify-center text-[#6F451E] hover:bg-[#FAF1E6]"
                                                                >
                                                                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Kolom Kanan (5 col): Pratinjau Kartu Kasir Live */}
                                    <div className="md:col-span-5">
                                        <div className="flex h-full flex-col justify-between rounded-2xl border border-[#EAE0D5] bg-[#FAF6F0] p-4">
                                            <div>
                                                <div className="mb-3 flex items-center justify-between">
                                                    <span className="text-[11px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                                        Pratinjau di Layar Kasir
                                                    </span>
                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${
                                                            menuForm.data.is_active
                                                                ? 'bg-[#DCFCE7] text-[#15803D]'
                                                                : 'bg-[#EFE6DC] text-[#7A6250]'
                                                        }`}
                                                    >
                                                        {menuForm.data.is_active ? 'Aktif' : 'Nonaktif'}
                                                    </span>
                                                </div>

                                                {/* Replika Kartu Menu POS */}
                                                <div
                                                    className={`rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-sm transition-opacity ${
                                                        menuForm.data.is_active ? '' : 'opacity-55'
                                                    }`}
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <span
                                                            className={`flex h-11 w-11 items-center justify-center rounded-xl border ${previewVisual.iconBox}`}
                                                        >
                                                            <PreviewCatIcon className="h-5 w-5" aria-hidden="true" />
                                                        </span>
                                                        <span
                                                            className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${previewVisual.badge}`}
                                                        >
                                                            {previewCategoryName}
                                                        </span>
                                                    </div>

                                                    <div className="mt-3.5 min-h-[42px]">
                                                        <div className="line-clamp-2 text-[15px] leading-snug font-extrabold text-[#1A110B]">
                                                            {menuForm.data.name.trim() || 'Nama Menu Baru'}
                                                        </div>
                                                        {menuForm.data.track_stock && (
                                                            <div
                                                                className={`mt-1 text-[11px] font-bold tabular-nums ${
                                                                    previewIsLowStock
                                                                        ? 'text-[#B45309]'
                                                                        : 'text-[#7A6250]'
                                                                }`}
                                                            >
                                                                Stok tersedia: {previewStockQty}
                                                                {previewIsLowStock ? ' · Menipis' : ''}
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="mt-3 flex items-center justify-between border-t border-[#F3EAE0] pt-3">
                                                        <span className="text-[17px] font-extrabold tabular-nums text-[#8B5A2B]">
                                                            {formatRupiah(previewPriceNumber)}
                                                        </span>
                                                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                                            <Plus className="h-4 w-4" aria-hidden="true" />
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mt-4 space-y-1.5 rounded-xl border border-[#EAE0D5] bg-white/80 p-3 text-[11.5px] text-[#6E5644]">
                                                <div className="flex items-center justify-between">
                                                    <span>Status Kasir</span>
                                                    <strong className="font-extrabold text-[#1A110B]">
                                                        {menuForm.data.is_active ? 'Tampil di POS' : 'Disembunyikan'}
                                                    </strong>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span>Pemantauan Stok</span>
                                                    <strong className="font-extrabold text-[#1A110B] tabular-nums">
                                                        {menuForm.data.track_stock
                                                            ? `${previewStockQty} unit`
                                                            : 'Tanpa batas'}
                                                    </strong>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Footer Aksi Bersih */}
                                <div className="safe-bottom-bar flex items-center justify-end gap-2.5 border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4 sm:px-6">
                                    <button
                                        type="button"
                                        onClick={() => setMenuModalOpen(false)}
                                        className="h-[44px] rounded-xl border border-[#DFD1C2] bg-white px-5 text-[13px] font-bold text-[#4A3222] transition hover:bg-[#FAF1E6]"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={menuForm.processing}
                                        className="inline-flex h-[44px] items-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-6 text-[13.5px] font-extrabold text-white shadow-xs transition hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-60"
                                    >
                                        <Check className="h-4 w-4" aria-hidden="true" />
                                        <span>
                                            {menuForm.processing
                                                ? 'Menyimpan...'
                                                : editingMenu
                                                  ? 'Simpan Perubahan'
                                                  : 'Tambahkan Menu'}
                                        </span>
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                );
            })()}
        </AppLayout>
    );
}
