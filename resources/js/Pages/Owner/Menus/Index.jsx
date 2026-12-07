import { useMemo, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Check,
    Coffee,
    FolderPlus,
    Lock,
    Pencil,
    Plus,
    Power,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { formatRupiah } from '../../../utils/format';
import { kasirSwal, showLockedFeatureAlert } from '../../../utils/swal';

export default function MenusIndex({ categories = [], menus = [] }) {
    const [selectedCategoryId, setSelectedCategoryId] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [menuModalOpen, setMenuModalOpen] = useState(false);
    const [editingMenu, setEditingMenu] = useState(null);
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

    const filteredMenus = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();
        return menus.filter((menu) => {
            const matchCategory = selectedCategoryId === 'all' || menu.category_id === selectedCategoryId;
            const matchSearch =
                keyword === '' ||
                menu.name.toLowerCase().includes(keyword) ||
                menu.category_name.toLowerCase().includes(keyword);
            return matchCategory && matchSearch;
        });
    }, [menus, selectedCategoryId, searchQuery]);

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
                confirmButtonText: 'Mengerti',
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

    return (
        <AppLayout
            title="Menu & Kategori"
            subtitle="Atur katalog minuman, makanan, harga jual Rupiah bulat, dan status ketersediaan di kasir"
            headerActions={
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() =>
                            showLockedFeatureAlert({
                                featureName: 'Impor Menu (CSV, XML, XLSX)',
                                requiredPlan: 'Starter',
                            })
                        }
                        className="hidden min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E3D4C3] bg-[#F6EFE7] px-3.5 py-2 text-[13px] font-bold text-[#7C6350] hover:bg-[#EFE4D6] sm:inline-flex"
                    >
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Impor Menu</span>
                    </button>
                    <button
                        type="button"
                        onClick={openCreateMenuModal}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] px-4 py-2 text-[13.5px] font-bold text-white shadow-sm hover:from-[#8B5A2B] hover:to-[#6F451E]"
                    >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Tambah Menu</span>
                    </button>
                </div>
            }
        >
            <Head title="Menu & Kategori" />

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Panel Kelola Kategori */}
                <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs lg:col-span-4 xl:col-span-3">
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-[15.5px] font-extrabold text-[#26170F]">
                            Kategori ({categories.length})
                        </h2>
                    </div>

                    <div className="space-y-1.5">
                        <button
                            type="button"
                            onClick={() => setSelectedCategoryId('all')}
                            className={`flex min-h-[42px] w-full items-center justify-between rounded-xl px-3.5 py-2 text-[13.5px] font-bold transition ${
                                selectedCategoryId === 'all'
                                    ? 'bg-[#8B5A2B] text-white'
                                    : 'bg-[#FAF6F1] text-[#4A3222] hover:bg-[#F3EAE0]'
                            }`}
                        >
                            <span>Semua Kategori</span>
                            <span className="tabular-nums">{menus.length}</span>
                        </button>

                        {categories.map((cat) => {
                            const isSelected = selectedCategoryId === cat.id;
                            const isEditing = editingCategory?.id === cat.id;

                            if (isEditing) {
                                return (
                                    <form
                                        key={cat.id}
                                        onSubmit={handleUpdateCategory}
                                        className="rounded-xl border border-[#8B5A2B] bg-[#FFFDFB] p-2.5"
                                    >
                                        <input
                                            type="text"
                                            value={editCategoryForm.data.category_name}
                                            onChange={(e) => editCategoryForm.setData('category_name', e.target.value)}
                                            className="h-[38px] w-full rounded-lg border border-[#D9C8B6] px-2.5 text-[13px] outline-none focus:border-[#8B5A2B]"
                                            autoFocus
                                        />
                                        {editCategoryForm.errors.category_name && (
                                            <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">
                                                {editCategoryForm.errors.category_name}
                                            </p>
                                        )}
                                        <div className="mt-2 flex justify-end gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => setEditingCategory(null)}
                                                className="compact-control inline-flex h-8 items-center gap-1 rounded-lg bg-[#F3EAE0] px-2.5 text-[12px] font-bold text-[#4A3222]"
                                            >
                                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                                                Batal
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={editCategoryForm.processing}
                                                className="compact-control inline-flex h-8 items-center gap-1 rounded-lg bg-[#8B5A2B] px-2.5 text-[12px] font-bold text-white"
                                            >
                                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                                Simpan
                                            </button>
                                        </div>
                                    </form>
                                );
                            }

                            return (
                                <div
                                    key={cat.id}
                                    className={`flex min-h-[42px] items-center justify-between gap-2 rounded-xl border px-3 py-1.5 transition ${
                                        isSelected
                                            ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white'
                                            : 'border-[#EFE5DA] bg-[#FAF6F1] text-[#3D271A] hover:bg-[#F3EAE0]'
                                    }`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => setSelectedCategoryId(cat.id)}
                                        className="compact-control flex min-w-0 flex-1 items-center justify-between gap-2 py-1 text-left text-[13.5px] font-bold"
                                    >
                                        <span className="truncate">{cat.name}</span>
                                        <span
                                            className={`shrink-0 text-[12px] tabular-nums ${
                                                isSelected ? 'text-white/90' : 'text-[#8B5A2B]'
                                            }`}
                                        >
                                            {cat.menus_count}
                                        </span>
                                    </button>
                                    <div className="flex shrink-0 items-center gap-0.5">
                                        <button
                                            type="button"
                                            onClick={() => startEditCategory(cat)}
                                            aria-label={`Ubah kategori ${cat.name}`}
                                            className={`compact-control flex h-8 w-8 items-center justify-center rounded-lg ${
                                                isSelected ? 'text-white hover:bg-white/15' : 'text-[#7C6350] hover:bg-white'
                                            }`}
                                        >
                                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteCategory(cat)}
                                            aria-label={`Hapus kategori ${cat.name}`}
                                            className={`compact-control flex h-8 w-8 items-center justify-center rounded-lg ${
                                                isSelected
                                                    ? 'text-white hover:bg-white/15'
                                                    : 'text-[#B91C1C] hover:bg-[#FEE2E2]'
                                            }`}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Tambah Kategori Cepat */}
                    <form onSubmit={handleCreateCategory} className="mt-5 border-t border-[#EAE0D5] pt-4">
                        <label htmlFor="new_category" className="mb-1.5 block text-[12.5px] font-bold text-[#3D271A]">
                            Tambah Kategori Baru
                        </label>
                        <input
                            id="new_category"
                            type="text"
                            required
                            value={categoryForm.data.category_name}
                            onChange={(e) => categoryForm.setData('category_name', e.target.value)}
                            placeholder="Contoh: Kopi Literan"
                            className="h-[42px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] px-3 text-[13.5px] outline-none focus:border-[#8B5A2B] focus:bg-white"
                        />
                        {categoryForm.errors.category_name && (
                            <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                {categoryForm.errors.category_name}
                            </p>
                        )}
                        <button
                            type="submit"
                            disabled={categoryForm.processing}
                            className="mt-2.5 flex h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#DECBB6] bg-[#F6EFE7] text-[13px] font-bold text-[#4A3222] hover:bg-[#EFE4D6] disabled:opacity-60"
                        >
                            <FolderPlus className="h-4 w-4" aria-hidden="true" />
                            <span>{categoryForm.processing ? 'Menyimpan...' : 'Simpan Kategori'}</span>
                        </button>
                    </form>
                </div>

                {/* Daftar Menu */}
                <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs lg:col-span-8 xl:col-span-9">
                    <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="relative w-full sm:max-w-[340px]">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8D735F]"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari nama menu atau kategori..."
                                className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] pr-3.5 pl-10 text-[13.5px] outline-none focus:border-[#8B5A2B] focus:bg-white"
                            />
                        </div>
                        <p className="text-[12px] font-medium text-[#7C6350]">
                            Perubahan harga menu tidak memengaruhi laporan transaksi sebelumnya.
                        </p>
                    </div>

                    {filteredMenus.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#DFD0BE] bg-[#FAF6F1] p-10 text-center">
                            <Coffee className="mx-auto h-9 w-9 text-[#B58253]" aria-hidden="true" />
                            <p className="mt-3 text-[14.5px] font-bold text-[#26170F]">Tidak ada menu ditemukan</p>
                            <p className="mt-1 text-[13px] text-[#7C6350]">
                                Tambah menu baru atau ubah kata kunci pencarian Anda.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Tampilan Kartu Adaptif untuk HP */}
                            <div className="space-y-3 md:hidden">
                                {filteredMenus.map((menu) => (
                                    <div
                                        key={menu.id}
                                        className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F1] p-4"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="text-[15px] font-extrabold text-[#26170F]">{menu.name}</div>
                                                <div className="mt-0.5 text-[12px] font-semibold text-[#7C6350]">
                                                    {menu.category_name}
                                                </div>
                                            </div>
                                            <span
                                                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                                    menu.is_active
                                                        ? 'bg-[#DCFCE7] text-[#15803D]'
                                                        : 'bg-[#FEE2E2] text-[#B91C1C]'
                                                }`}
                                            >
                                                {menu.is_active ? 'Aktif' : 'Nonaktif'}
                                            </span>
                                        </div>
                                        <div className="mt-2 text-[16px] font-extrabold tabular-nums text-[#8B5A2B]">
                                            {formatRupiah(menu.price)}
                                        </div>
                                        <div className="mt-3 flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                onClick={() => handleToggleMenu(menu)}
                                                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#DECBB6] bg-white px-3 text-[12.5px] font-bold text-[#4A3222]"
                                            >
                                                <Power className="h-3.5 w-3.5" aria-hidden="true" />
                                                <span>{menu.is_active ? 'Nonaktifkan' : 'Aktifkan'}</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => openEditMenuModal(menu)}
                                                className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-[#DECBB6] bg-white px-3.5 text-[12.5px] font-bold text-[#4A3222]"
                                            >
                                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                <span>Ubah</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteMenu(menu)}
                                                aria-label={`Hapus ${menu.name}`}
                                                className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 text-[#B91C1C]"
                                            >
                                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Tampilan Tabel untuk Tablet & Desktop */}
                            <div
                                role="region"
                                aria-label="Tabel daftar menu"
                                tabIndex={0}
                                className="hidden overflow-x-auto md:block"
                            >
                                <table className="w-full min-w-[620px] border-collapse text-left text-[13.5px]">
                                    <thead>
                                        <tr className="border-b border-[#EAE0D5] text-[11.5px] font-bold text-[#856D5B] uppercase">
                                            <th className="py-3 pr-3">Nama Menu</th>
                                            <th className="py-3 pr-3">Kategori</th>
                                            <th className="py-3 pr-3 text-right">Harga</th>
                                            <th className="py-3 pr-3 text-center">Status di Kasir</th>
                                            <th className="py-3 text-right">Tindakan</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#F2E9DF]">
                                        {filteredMenus.map((menu) => (
                                            <tr key={menu.id} className="hover:bg-[#FCF9F5]">
                                                <td className="py-3.5 pr-3 font-extrabold text-[#26170F]">{menu.name}</td>
                                                <td className="py-3.5 pr-3">
                                                    <span className="rounded-full bg-[#F4E8DC] px-2.5 py-1 text-[12px] font-bold text-[#7C4E23]">
                                                        {menu.category_name}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 pr-3 text-right font-extrabold tabular-nums text-[#8B5A2B]">
                                                    {formatRupiah(menu.price)}
                                                </td>
                                                <td className="py-3.5 pr-3 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleMenu(menu)}
                                                        className={`compact-control inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold transition ${
                                                            menu.is_active
                                                                ? 'bg-[#DCFCE7] text-[#15803D] hover:bg-[#BBF7D0]'
                                                                : 'bg-[#FEE2E2] text-[#B91C1C] hover:bg-[#FECACA]'
                                                        }`}
                                                    >
                                                        <span
                                                            className={`h-1.5 w-1.5 rounded-full ${
                                                                menu.is_active ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                                                            }`}
                                                        />
                                                        {menu.is_active ? 'Aktif' : 'Nonaktif'}
                                                    </button>
                                                </td>
                                                <td className="py-3.5 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditMenuModal(menu)}
                                                            className="compact-control inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DECBB6] bg-[#F6EFE7] px-3 text-[12.5px] font-bold text-[#4A3222] hover:bg-[#EFE4D6]"
                                                        >
                                                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                            <span>Ubah</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteMenu(menu)}
                                                            className="compact-control inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-[12.5px] font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                            <span>Hapus</span>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Modal Tambah / Ubah Menu */}
            {menuModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#26170F]/50 p-4 backdrop-blur-[1px]">
                    <div className="w-full max-w-[460px] rounded-2xl border border-[#EAE0D5] bg-white p-6 shadow-2xl">
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-[18px] font-extrabold text-[#26170F]">
                                {editingMenu ? 'Ubah Data Menu' : 'Tambah Menu Baru'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setMenuModalOpen(false)}
                                aria-label="Tutup jendela"
                                className="compact-control flex h-9 w-9 items-center justify-center rounded-lg text-[#7C6350] hover:bg-[#F5EBE0]"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveMenu} className="space-y-4">
                            <div>
                                <label htmlFor="menu_name" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                    Nama Menu
                                </label>
                                <input
                                    id="menu_name"
                                    type="text"
                                    required
                                    value={menuForm.data.name}
                                    onChange={(e) => menuForm.setData('name', e.target.value)}
                                    placeholder="Contoh: Es Kopi Susu Gula Aren"
                                    className="h-[44px] w-full rounded-xl border border-[#D9C8B6] px-3.5 text-[14px] outline-none focus:border-[#8B5A2B]"
                                />
                                {menuForm.errors.name && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{menuForm.errors.name}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="menu_category" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                        Kategori
                                    </label>
                                    <select
                                        id="menu_category"
                                        required
                                        value={menuForm.data.category_id}
                                        onChange={(e) => menuForm.setData('category_id', e.target.value)}
                                        className="h-[44px] w-full rounded-xl border border-[#D9C8B6] bg-white px-3 text-[13.5px] font-medium outline-none focus:border-[#8B5A2B]"
                                    >
                                        {categories.map((cat) => (
                                            <option key={cat.id} value={cat.id}>
                                                {cat.name}
                                            </option>
                                        ))}
                                    </select>
                                    {menuForm.errors.category_id && (
                                        <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">
                                            {menuForm.errors.category_id}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label htmlFor="menu_price" className="mb-1 block text-[12.5px] font-bold text-[#3D271A]">
                                        Harga Jual (Rp)
                                    </label>
                                    <input
                                        id="menu_price"
                                        type="text"
                                        inputMode="numeric"
                                        required
                                        value={menuForm.data.price}
                                        onChange={(e) =>
                                            menuForm.setData('price', e.target.value.replace(/\D/g, '').slice(0, 9))
                                        }
                                        placeholder="18000"
                                        className="h-[44px] w-full rounded-xl border border-[#D9C8B6] px-3.5 text-[14px] font-bold tabular-nums outline-none focus:border-[#8B5A2B]"
                                    />
                                    {menuForm.data.price !== '' && (
                                        <p className="mt-1 text-[11.5px] font-bold text-[#8B5A2B] tabular-nums">
                                            Tampil: {formatRupiah(Number(menuForm.data.price))}
                                        </p>
                                    )}
                                    {menuForm.errors.price && (
                                        <p className="mt-1 text-[12px] font-semibold text-[#DC2626]">{menuForm.errors.price}</p>
                                    )}
                                </div>
                            </div>

                            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#EAE0D5] bg-[#FAF6F1] px-3.5 py-3 text-[13px] font-semibold text-[#3D271A]">
                                <input
                                    type="checkbox"
                                    checked={menuForm.data.is_active}
                                    onChange={(e) => menuForm.setData('is_active', e.target.checked)}
                                    className="h-4 w-4 rounded accent-[#8B5A2B]"
                                />
                                <span>Tampilkan langsung di layar kasir (Status Aktif)</span>
                            </label>

                            <div className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F1] p-3.5">
                                <label className="flex cursor-pointer items-center gap-2.5 text-[13px] font-bold text-[#3D271A]">
                                    <input
                                        type="checkbox"
                                        checked={menuForm.data.track_stock}
                                        onChange={(e) => menuForm.setData('track_stock', e.target.checked)}
                                        className="h-4 w-4 rounded accent-[#8B5A2B]"
                                    />
                                    <span>Pantau stok produk ini (Opsional)</span>
                                </label>
                                {menuForm.data.track_stock && (
                                    <div className="mt-3 grid grid-cols-2 gap-3">
                                        <div>
                                            <label
                                                htmlFor="menu_stock_qty"
                                                className="mb-1 block text-[12px] font-bold text-[#5C4332]"
                                            >
                                                Stok Awal / Saat Ini
                                            </label>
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
                                                className="h-[40px] w-full rounded-lg border border-[#D9C8B6] bg-white px-3 text-[13.5px] font-bold tabular-nums outline-none focus:border-[#8B5A2B]"
                                            />
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="menu_stock_threshold"
                                                className="mb-1 block text-[12px] font-bold text-[#5C4332]"
                                            >
                                                Batas Stok Menipis
                                            </label>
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
                                                className="h-[40px] w-full rounded-lg border border-[#D9C8B6] bg-white px-3 text-[13.5px] font-bold tabular-nums outline-none focus:border-[#8B5A2B]"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setMenuModalOpen(false)}
                                    className="h-[44px] rounded-xl border border-[#DECBB6] bg-[#F6EFE7] px-4 text-[13.5px] font-bold text-[#4A3222]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={menuForm.processing}
                                    className="h-[44px] rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] px-5 text-[13.5px] font-bold text-white disabled:opacity-60"
                                >
                                    {menuForm.processing ? 'Menyimpan...' : editingMenu ? 'Simpan Perubahan' : 'Tambahkan Menu'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
