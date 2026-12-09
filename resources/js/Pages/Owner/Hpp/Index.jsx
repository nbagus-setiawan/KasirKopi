import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    Calculator,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Coffee,
    Percent,
    Save,
    Search,
    TrendingUp,
} from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { formatRupiah } from '../../../utils/format';

function formatThousands(raw) {
    if (raw === '' || raw === null || raw === undefined) {
        return '';
    }
    const digits = String(raw).replace(/\D/g, '');
    if (!digits) {
        return '';
    }
    return new Intl.NumberFormat('id-ID').format(Number(digits));
}

export default function OwnerHppIndex({ menus, categories = [], summary, filters }) {
    const [search, setSearch] = useState(filters.search || '');
    const [categoryId, setCategoryId] = useState(filters.category_id || 'all');
    const [filter, setFilter] = useState(filters.filter || 'all');

    // Draft nilai HPP lokal untuk simpan cepat per baris atau massal
    const [draftCosts, setDraftCosts] = useState({});
    const [savingBulk, setSavingBulk] = useState(false);
    const [savingMenuId, setSavingMenuId] = useState(null);

    useEffect(() => {
        const nextDraft = {};
        for (const item of menus.data || []) {
            nextDraft[item.id] = item.cost_price !== null && item.cost_price !== undefined ? String(item.cost_price) : '';
        }
        setDraftCosts(nextDraft);
    }, [menus.data]);

    const applyFilters = (overrides = {}) => {
        const nextSearch = overrides.search !== undefined ? overrides.search : search;
        const nextCategory = overrides.category_id !== undefined ? overrides.category_id : categoryId;
        const nextFilter = overrides.filter !== undefined ? overrides.filter : filter;

        router.get(
            '/hpp',
            {
                search: nextSearch || undefined,
                category_id: nextCategory !== 'all' ? nextCategory : undefined,
                filter: nextFilter !== 'all' ? nextFilter : undefined,
                page: overrides.page || 1,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const changedItems = useMemo(() => {
        const rows = [];
        for (const item of menus.data || []) {
            const raw = draftCosts[item.id];
            const parsed = raw === '' || raw === undefined ? null : Number(raw);
            const original = item.cost_price !== null && item.cost_price !== undefined ? Number(item.cost_price) : null;
            if (parsed !== original) {
                rows.push({
                    menu_id: item.id,
                    cost_price: parsed,
                });
            }
        }
        return rows;
    }, [menus.data, draftCosts]);

    const handleSaveSingle = (menu) => {
        const raw = draftCosts[menu.id];
        const parsed = raw === '' || raw === undefined ? null : Number(raw);
        setSavingMenuId(menu.id);
        router.patch(
            `/hpp/${menu.id}`,
            { cost_price: parsed },
            {
                preserveScroll: true,
                onFinish: () => setSavingMenuId(null),
            },
        );
    };

    const handleBulkSave = () => {
        if (changedItems.length === 0 || savingBulk) {
            return;
        }
        setSavingBulk(true);
        router.post(
            '/hpp/simpan-massal',
            { items: changedItems },
            {
                preserveScroll: true,
                onFinish: () => setSavingBulk(false),
            },
        );
    };

    const getRowPreview = (menu) => {
        const raw = draftCosts[menu.id];
        const cost = raw === '' || raw === undefined ? null : Number(raw);
        if (cost === null) {
            return { cost: null, profit: null, margin: null };
        }
        const profit = menu.price - cost;
        const margin = menu.price > 0 ? Math.round(((profit / menu.price) * 100) * 10) / 10 : 0;
        return { cost, profit, margin };
    };

    return (
        <AppLayout
            title="Harga Modal & HPP"
            breadcrumbLabel="Harga Modal & HPP"
            subtitle="Isi harga pokok penjualan (modal) per menu agar perhitungan laba bersih pada laporan otomatis akurat."
            headerActions={
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href="/laporan/lengkap"
                        className="compact-control inline-flex h-[42px] items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3222] transition hover:border-[#8B5A2B] hover:bg-[#FAF4EC]"
                    >
                        <TrendingUp className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                        <span>Lihat Laporan Profit</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    {changedItems.length > 0 && (
                        <button
                            type="button"
                            disabled={savingBulk}
                            onClick={handleBulkSave}
                            className="compact-control inline-flex h-[42px] items-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-4 text-[13px] font-extrabold text-white shadow-sm transition hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-60"
                        >
                            <Save className="h-4 w-4" aria-hidden="true" />
                            <span>
                                {savingBulk
                                    ? 'Menyimpan...'
                                    : `Simpan ${changedItems.length} Perubahan`}
                            </span>
                        </button>
                    )}
                </div>
            }
        >
            <Head title="Harga Modal & HPP" />

            <div className="space-y-5">
                {/* 4 Kartu Ringkasan HPP */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                            <Coffee className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            <span>Menu Terisi HPP</span>
                        </div>
                        <div className="mt-1.5 text-[22px] font-extrabold tabular-nums text-[#1A110B]">
                            {summary.filled_count}
                            <span className="text-[14px] font-bold text-[#856D5B]"> / {summary.total_menus}</span>
                        </div>
                        <p className="mt-0.5 text-[11.5px] font-medium text-[#7A6250]">
                            Menu dengan data harga modal
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                            <Calculator className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                            <span>Belum Diisi</span>
                        </div>
                        <div className="mt-1.5 text-[22px] font-extrabold tabular-nums text-[#B45309]">
                            {summary.empty_count}
                        </div>
                        <p className="mt-0.5 text-[11.5px] font-medium text-[#7A6250]">
                            Perlu diisi agar profit tepat
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                            <Percent className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                            <span>Rata-rata Margin</span>
                        </div>
                        <div className="mt-1.5 text-[22px] font-extrabold tabular-nums text-[#15803D]">
                            {summary.avg_margin_percent}%
                        </div>
                        <p className="mt-0.5 text-[11.5px] font-medium text-[#7A6250]">
                            Dari menu yang sudah ber-HPP
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                            <AlertTriangle className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                            <span>Margin Tipis (&lt;30%)</span>
                        </div>
                        <div className="mt-1.5 text-[22px] font-extrabold tabular-nums text-[#B91C1C]">
                            {summary.low_margin_count}
                        </div>
                        <p className="mt-0.5 text-[11.5px] font-medium text-[#7A6250]">
                            Disarankan evaluasi harga jual
                        </p>
                    </div>
                </div>

                {/* Filter Bar */}
                <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyFilters({ page: 1 });
                            }}
                            className="relative md:col-span-5"
                        >
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8D735F]"
                                aria-hidden="true"
                            />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama menu lalu tekan Enter..."
                                className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-3.5 pl-10 text-[13px] font-medium text-[#1A110B] placeholder-[#9A8472] outline-none focus:border-[#8B5A2B] focus:bg-white"
                            />
                        </form>

                        <div className="md:col-span-3">
                            <select
                                value={categoryId}
                                onChange={(e) => {
                                    setCategoryId(e.target.value);
                                    applyFilters({ category_id: e.target.value, page: 1 });
                                }}
                                className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-semibold text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                            >
                                <option value="all">Semua Kategori</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="md:col-span-4">
                            <select
                                value={filter}
                                onChange={(e) => {
                                    setFilter(e.target.value);
                                    applyFilters({ filter: e.target.value, page: 1 });
                                }}
                                className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-semibold text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                            >
                                <option value="all">Semua Status HPP</option>
                                <option value="empty">Belum Diisi Modal</option>
                                <option value="filled">Sudah Diisi Modal</option>
                                <option value="low_margin">Margin Tipis (&lt;30%)</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Daftar Menu & Input Harga Modal */}
                <div className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                    {menus.data.length === 0 ? (
                        <div className="px-6 py-12 text-center">
                            <p className="text-[14px] font-bold text-[#4A3222]">
                                Tidak ada menu yang sesuai filter pencarian.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Tabel Desktop */}
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full text-left text-[13px]">
                                    <thead className="border-b border-[#EFE6DC] bg-[#FCF9F5] text-[11px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                        <tr>
                                            <th className="px-5 py-3.5">Menu &amp; Kategori</th>
                                            <th className="px-4 py-3.5 text-right">Harga Jual</th>
                                            <th className="px-4 py-3.5">Harga Modal (HPP)</th>
                                            <th className="px-4 py-3.5 text-right">Laba / Porsi</th>
                                            <th className="px-4 py-3.5 text-right">Margin</th>
                                            <th className="px-5 py-3.5 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#F3EAE0]">
                                        {menus.data.map((menu) => {
                                            const preview = getRowPreview(menu);
                                            const original = menu.cost_price !== null ? String(menu.cost_price) : '';
                                            const isDirty = (draftCosts[menu.id] ?? '') !== original;

                                            return (
                                                <tr key={menu.id} className="transition hover:bg-[#FCF9F5]">
                                                    <td className="px-5 py-3.5">
                                                        <div className="font-extrabold text-[#1A110B]">{menu.name}</div>
                                                        <div className="text-[11.5px] font-semibold text-[#856D5B]">
                                                            {menu.category_name}
                                                            {!menu.is_active ? ' · Nonaktif' : ''}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-right font-bold tabular-nums text-[#2B1C14]">
                                                        {formatRupiah(menu.price)}
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <div className="relative w-[165px]">
                                                            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[12px] font-bold text-[#856D5B]">
                                                                Rp
                                                            </span>
                                                            <input
                                                                type="text"
                                                                inputMode="numeric"
                                                                value={formatThousands(draftCosts[menu.id] ?? '')}
                                                                onChange={(e) => {
                                                                    const digits = e.target.value
                                                                        .replace(/\D/g, '')
                                                                        .slice(0, 9);
                                                                    setDraftCosts((prev) => ({
                                                                        ...prev,
                                                                        [menu.id]: digits,
                                                                    }));
                                                                }}
                                                                placeholder="Belum diisi"
                                                                className={`h-[38px] w-full rounded-xl border pr-3 pl-9 text-[13px] font-bold tabular-nums text-[#1A110B] outline-none ${
                                                                    isDirty
                                                                        ? 'border-[#8B5A2B] bg-[#FFFDF9] ring-2 ring-[#8B5A2B]/15'
                                                                        : 'border-[#DFD1C2] bg-white focus:border-[#8B5A2B]'
                                                                }`}
                                                            />
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-right font-extrabold tabular-nums">
                                                        {preview.profit === null ? (
                                                            <span className="text-[#9A8472]">-</span>
                                                        ) : (
                                                            <span
                                                                className={
                                                                    preview.profit < 0
                                                                        ? 'text-[#DC2626]'
                                                                        : 'text-[#15803D]'
                                                                }
                                                            >
                                                                {formatRupiah(preview.profit)}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3.5 text-right tabular-nums">
                                                        {preview.margin === null ? (
                                                            <span className="rounded-full bg-[#F3EAE0] px-2.5 py-0.5 text-[11px] font-bold text-[#856D5B]">
                                                                Belum diisi
                                                            </span>
                                                        ) : (
                                                            <span
                                                                className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-extrabold ${
                                                                    preview.margin < 30
                                                                        ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                                                        : preview.margin < 50
                                                                          ? 'bg-[#FEF3C7] text-[#B45309]'
                                                                          : 'bg-[#DCFCE7] text-[#15803D]'
                                                                }`}
                                                            >
                                                                {preview.margin}%
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-3.5 text-right">
                                                        <button
                                                            type="button"
                                                            disabled={!isDirty || savingMenuId === menu.id}
                                                            onClick={() => handleSaveSingle(menu)}
                                                            className={`compact-control inline-flex h-[36px] items-center gap-1.5 rounded-xl px-3.5 text-[12px] font-bold transition ${
                                                                isDirty
                                                                    ? 'bg-[#8B5A2B] text-white hover:bg-[#70461E]'
                                                                    : 'border border-[#E5D9CA] bg-[#FCF9F5] text-[#9A8472] opacity-70'
                                                            }`}
                                                        >
                                                            {isDirty ? (
                                                                <>
                                                                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                                                                    <span>
                                                                        {savingMenuId === menu.id
                                                                            ? 'Menyimpan...'
                                                                            : 'Simpan'}
                                                                    </span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <CheckCircle2
                                                                        className="h-3.5 w-3.5"
                                                                        aria-hidden="true"
                                                                    />
                                                                    <span>Tersimpan</span>
                                                                </>
                                                            )}
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* Kartu Mobile */}
                            <div className="divide-y divide-[#F3EAE0] md:hidden">
                                {menus.data.map((menu) => {
                                    const preview = getRowPreview(menu);
                                    const original = menu.cost_price !== null ? String(menu.cost_price) : '';
                                    const isDirty = (draftCosts[menu.id] ?? '') !== original;

                                    return (
                                        <div key={menu.id} className="space-y-3 p-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="text-[14px] font-extrabold text-[#1A110B]">
                                                        {menu.name}
                                                    </div>
                                                    <div className="text-[11.5px] font-semibold text-[#856D5B]">
                                                        {menu.category_name} · Jual {formatRupiah(menu.price)}
                                                    </div>
                                                </div>
                                                {preview.margin !== null && (
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                                                            preview.margin < 30
                                                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                                                : 'bg-[#DCFCE7] text-[#15803D]'
                                                        }`}
                                                    >
                                                        Margin {preview.margin}%
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <div className="relative flex-1">
                                                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[12px] font-bold text-[#856D5B]">
                                                        Rp
                                                    </span>
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        value={formatThousands(draftCosts[menu.id] ?? '')}
                                                        onChange={(e) => {
                                                            const digits = e.target.value.replace(/\D/g, '').slice(0, 9);
                                                            setDraftCosts((prev) => ({ ...prev, [menu.id]: digits }));
                                                        }}
                                                        placeholder="Harga modal per porsi"
                                                        className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-3 pl-9 text-[13px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                                    />
                                                </div>
                                                <button
                                                    type="button"
                                                    disabled={!isDirty || savingMenuId === menu.id}
                                                    onClick={() => handleSaveSingle(menu)}
                                                    className="compact-control h-[42px] shrink-0 rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-extrabold text-white transition hover:bg-[#70461E] disabled:opacity-45"
                                                >
                                                    {savingMenuId === menu.id ? '...' : 'Simpan'}
                                                </button>
                                            </div>

                                            {preview.profit !== null && (
                                                <div className="text-[12px] font-bold text-[#15803D] tabular-nums">
                                                    Estimasi laba per porsi: {formatRupiah(preview.profit)}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Paginasi */}
                            {menus.last_page > 1 && (
                                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-3.5 text-[12.5px]">
                                    <span className="font-semibold text-[#7A6250] tabular-nums">
                                        Menampilkan {menus.from}-{menus.to} dari {menus.total} menu
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            disabled={menus.current_page <= 1}
                                            onClick={() => applyFilters({ page: menus.current_page - 1 })}
                                            className="compact-control inline-flex h-[36px] items-center gap-1 rounded-lg border border-[#DFD1C2] bg-white px-3 font-bold text-[#4A3222] disabled:opacity-45"
                                        >
                                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                            <span>Sebelumnya</span>
                                        </button>
                                        <span className="px-2 font-extrabold text-[#1A110B] tabular-nums">
                                            {menus.current_page} / {menus.last_page}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={menus.current_page >= menus.last_page}
                                            onClick={() => applyFilters({ page: menus.current_page + 1 })}
                                            className="compact-control inline-flex h-[36px] items-center gap-1 rounded-lg border border-[#DFD1C2] bg-white px-3 font-bold text-[#4A3222] disabled:opacity-45"
                                        >
                                            <span>Berikutnya</span>
                                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
