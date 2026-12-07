import { useMemo, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { AlertTriangle, CheckCircle2, Package, PackagePlus, Search, SlidersHorizontal, X } from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { formatRupiah } from '../../../utils/format';
import { kasirSwal } from '../../../utils/swal';

const FILTERS = [
    { key: 'all', label: 'Semua Menu' },
    { key: 'tracked', label: 'Stok Dipantau' },
    { key: 'low', label: 'Menipis / Habis' },
    { key: 'untracked', label: 'Tanpa Pantau Stok' },
];

export default function StockIndex({ menus = [], summary }) {
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [editingMenu, setEditingMenu] = useState(null);

    const stockForm = useForm({
        track_stock: true,
        stock_qty: '0',
        low_stock_threshold: '5',
    });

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

    const openEditModal = (menu) => {
        setEditingMenu(menu);
        stockForm.setData({
            track_stock: Boolean(menu.track_stock),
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

    const handleQuickRestock = (menu) => {
        kasirSwal
            .fire({
                icon: 'question',
                iconColor: '#8B5A2B',
                title: `Tambah Stok: ${menu.name}`,
                html: `<p style="font-size:13.5px;color:#5C4636;">Stok saat ini: <strong>${menu.track_stock ? menu.stock_qty : 'Belum dipantau'}</strong>. Masukkan jumlah stok baru yang masuk:</p>`,
                input: 'number',
                inputAttributes: { min: '1', max: '99999', step: '1' },
                inputValue: '10',
                showCancelButton: true,
                confirmButtonText: 'Tambahkan Stok',
                cancelButtonText: 'Batal',
                preConfirm: (val) => {
                    const num = Number(val);
                    if (!Number.isInteger(num) || num < 1) {
                        kasirSwal.showValidationMessage('Masukkan angka bulat minimal 1.');
                        return false;
                    }
                    return num;
                },
            })
            .then((result) => {
                if (result.isConfirmed) {
                    router.post(`/stok/${menu.id}/tambah`, { added_qty: result.value }, { preserveScroll: true });
                }
            });
    };

    return (
        <AppLayout
            title="Stok Produk"
            subtitle="Fitur stok bersifat opsional: menu tanpa pantau stok tetap bisa dijual normal tanpa pengingat"
        >
            <Head title="Stok Produk" />

            <div className="space-y-5">
                {/* 4 Kartu Ringkasan Stok */}
                <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
                    <div className="rounded-2xl border border-[#EAE0D5] bg-white p-4 shadow-xs">
                        <div className="text-[11.5px] font-bold text-[#7C6350] uppercase">Stok Dipantau</div>
                        <div className="mt-2 text-[24px] font-extrabold tabular-nums text-[#26170F]">
                            {summary.tracked_count}
                        </div>
                        <div className="mt-0.5 text-[12px] text-[#7C6350]">Menu aktif dipantau</div>
                    </div>

                    <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 shadow-xs">
                        <div className="text-[11.5px] font-bold text-[#B45309] uppercase">Stok Menipis</div>
                        <div className="mt-2 text-[24px] font-extrabold tabular-nums text-[#B45309]">
                            {summary.low_stock_count}
                        </div>
                        <div className="mt-0.5 text-[12px] text-[#92400E]">Perlu segera diisi ulang</div>
                    </div>

                    <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 shadow-xs">
                        <div className="text-[11.5px] font-bold text-[#B91C1C] uppercase">Stok Habis</div>
                        <div className="mt-2 text-[24px] font-extrabold tabular-nums text-[#B91C1C]">
                            {summary.out_of_stock_count}
                        </div>
                        <div className="mt-0.5 text-[12px] text-[#991B1B]">Otomatis tertahan di kasir</div>
                    </div>

                    <div className="rounded-2xl border border-[#EAE0D5] bg-white p-4 shadow-xs">
                        <div className="text-[11.5px] font-bold text-[#7C6350] uppercase">Tanpa Pantau Stok</div>
                        <div className="mt-2 text-[24px] font-extrabold tabular-nums text-[#5C4332]">
                            {summary.untracked_count}
                        </div>
                        <div className="mt-0.5 text-[12px] text-[#7C6350]">Penjualan tanpa batas stok</div>
                    </div>
                </div>

                {/* Filter & Daftar Stok */}
                <div className="rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-xs">
                    <div className="mb-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                        <div className="flex flex-wrap gap-1.5">
                            {FILTERS.map((f) => (
                                <button
                                    key={f.key}
                                    type="button"
                                    onClick={() => setFilter(f.key)}
                                    className={`compact-control min-h-[38px] rounded-xl px-3.5 text-[12.5px] font-bold transition ${
                                        filter === f.key
                                            ? 'bg-[#8B5A2B] text-white'
                                            : 'border border-[#E5D6C5] bg-[#FAF6F1] text-[#543D2C] hover:bg-[#EFE4D6]'
                                    }`}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>

                        <div className="relative w-full lg:max-w-[300px]">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8D735F]"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama menu..."
                                className="h-[42px] w-full rounded-xl border border-[#D9C8B6] bg-[#FCF9F5] pr-3 pl-10 text-[13.5px] outline-none focus:border-[#8B5A2B] focus:bg-white"
                            />
                        </div>
                    </div>

                    {filteredMenus.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#DFD0BE] bg-[#FAF6F1] p-10 text-center">
                            <Package className="mx-auto h-10 w-10 text-[#B58253]" aria-hidden="true" />
                            <p className="mt-3 text-[14.5px] font-bold text-[#26170F]">Tidak ada menu pada filter ini</p>
                        </div>
                    ) : (
                        <div role="region" aria-label="Tabel stok produk" tabIndex={0} className="overflow-x-auto">
                            <table className="w-full min-w-[640px] border-collapse text-left text-[13.5px]">
                                <thead>
                                    <tr className="border-b border-[#EAE0D5] text-[11.5px] font-bold text-[#856D5B] uppercase">
                                        <th className="py-3 pr-3">Menu & Kategori</th>
                                        <th className="py-3 pr-3">Status Pantau</th>
                                        <th className="py-3 pr-3 text-right">Sisa Stok</th>
                                        <th className="py-3 pr-3 text-right">Batas Pengingat</th>
                                        <th className="py-3 text-right">Tindakan</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#F2E9DF]">
                                    {filteredMenus.map((menu) => (
                                        <tr key={menu.id} className="hover:bg-[#FCF9F5]">
                                            <td className="py-3.5 pr-3">
                                                <div className="font-extrabold text-[#26170F]">{menu.name}</div>
                                                <div className="text-[12px] text-[#7C6350] tabular-nums">
                                                    {menu.category_name} · {formatRupiah(menu.price)}
                                                </div>
                                            </td>
                                            <td className="py-3.5 pr-3">
                                                {!menu.track_stock ? (
                                                    <span className="rounded-full bg-[#F3EAE0] px-2.5 py-1 text-[11.5px] font-bold text-[#7C6350]">
                                                        Tidak Dipantau
                                                    </span>
                                                ) : menu.is_out_of_stock ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-2.5 py-1 text-[11.5px] font-bold text-[#B91C1C]">
                                                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                                        Stok Habis
                                                    </span>
                                                ) : menu.is_low_stock ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-1 text-[11.5px] font-bold text-[#B45309]">
                                                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                                        Menipis
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[11.5px] font-bold text-[#15803D]">
                                                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                        Stok Aman
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3.5 pr-3 text-right text-[15px] font-extrabold tabular-nums text-[#26170F]">
                                                {menu.track_stock ? menu.stock_qty : '-'}
                                            </td>
                                            <td className="py-3.5 pr-3 text-right font-semibold tabular-nums text-[#7C6350]">
                                                {menu.track_stock ? menu.low_stock_threshold : '-'}
                                            </td>
                                            <td className="py-3.5 text-right">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleQuickRestock(menu)}
                                                        className="compact-control inline-flex h-9 items-center gap-1 rounded-lg bg-[#8B5A2B] px-3 text-[12px] font-bold text-white hover:bg-[#6F451E]"
                                                    >
                                                        <PackagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                                                        <span>Tambah Stok</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(menu)}
                                                        className="compact-control inline-flex h-9 items-center gap-1 rounded-lg border border-[#DECBB6] bg-[#F6EFE7] px-3 text-[12px] font-bold text-[#4A3222] hover:bg-[#EFE4D6]"
                                                    >
                                                        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                                                        <span>Atur</span>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal Atur Stok Menu */}
            {editingMenu && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#26170F]/50 p-4 backdrop-blur-[1px]">
                    <div className="w-full max-w-[440px] rounded-2xl border border-[#EAE0D5] bg-white p-6 shadow-2xl">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h3 className="text-[17.5px] font-extrabold text-[#26170F]">Atur Stok Produk</h3>
                                <p className="text-[12.5px] text-[#7C6350]">{editingMenu.name}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingMenu(null)}
                                aria-label="Tutup jendela"
                                className="compact-control flex h-9 w-9 items-center justify-center rounded-lg text-[#7C6350] hover:bg-[#F5EBE0]"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveStock} className="space-y-4">
                            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#EAE0D5] bg-[#FAF6F1] p-3.5 text-[13.5px] font-bold text-[#26170F]">
                                <input
                                    type="checkbox"
                                    checked={stockForm.data.track_stock}
                                    onChange={(e) => stockForm.setData('track_stock', e.target.checked)}
                                    className="h-4 w-4 rounded accent-[#8B5A2B]"
                                />
                                <span>Aktifkan pemantauan stok untuk menu ini</span>
                            </label>

                            {stockForm.data.track_stock && (
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label
                                            htmlFor="edit_stock_qty"
                                            className="mb-1 block text-[12.5px] font-bold text-[#3D271A]"
                                        >
                                            Jumlah Stok Saat Ini
                                        </label>
                                        <input
                                            id="edit_stock_qty"
                                            type="text"
                                            inputMode="numeric"
                                            required
                                            value={stockForm.data.stock_qty}
                                            onChange={(e) =>
                                                stockForm.setData('stock_qty', e.target.value.replace(/\D/g, '').slice(0, 6))
                                            }
                                            className="h-[44px] w-full rounded-xl border border-[#D9C8B6] px-3.5 text-[15px] font-bold tabular-nums outline-none focus:border-[#8B5A2B]"
                                        />
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="edit_stock_threshold"
                                            className="mb-1 block text-[12.5px] font-bold text-[#3D271A]"
                                        >
                                            Batas Pengingat Menipis
                                        </label>
                                        <input
                                            id="edit_stock_threshold"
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
                                            className="h-[44px] w-full rounded-xl border border-[#D9C8B6] px-3.5 text-[15px] font-bold tabular-nums outline-none focus:border-[#8B5A2B]"
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="flex justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingMenu(null)}
                                    className="h-[44px] rounded-xl border border-[#DECBB6] bg-[#F6EFE7] px-4 text-[13.5px] font-bold text-[#4A3222]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={stockForm.processing}
                                    className="h-[44px] rounded-xl bg-gradient-to-b from-[#986333] to-[#7D4F25] px-5 text-[13.5px] font-bold text-white disabled:opacity-60"
                                >
                                    {stockForm.processing ? 'Menyimpan...' : 'Simpan Pengaturan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
