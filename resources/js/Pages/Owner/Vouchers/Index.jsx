import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Calendar,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Copy,
    Pencil,
    Plus,
    Power,
    Search,
    Tag,
    Ticket,
    Trash2,
    X,
} from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { formatRupiah } from '../../../utils/format';
import { kasirSwal, kasirToast } from '../../../utils/swal';

const STATUS_BADGE = {
    active: 'bg-[#DCFCE7] text-[#15803D]',
    inactive: 'bg-[#F3EAE0] text-[#7A6250]',
    expired: 'bg-[#FEE2E2] text-[#B91C1C]',
    scheduled: 'bg-[#DBEAFE] text-[#1D4ED8]',
    exhausted: 'bg-[#FEF3C7] text-[#B45309]',
};

export default function OwnerVouchersIndex({ vouchers, summary, filters }) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || 'all');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingVoucher, setEditingVoucher] = useState(null);

    const form = useForm({
        code: '',
        name: '',
        discount_type: 'nominal',
        discount_value: '',
        min_order_amount: '0',
        max_discount_amount: '',
        usage_limit: '',
        starts_at: '',
        ends_at: '',
        is_active: true,
    });

    const applyFilter = (overrides = {}) => {
        const nextSearch = overrides.search !== undefined ? overrides.search : search;
        const nextStatus = overrides.status !== undefined ? overrides.status : status;

        router.get(
            '/voucher',
            {
                search: nextSearch || undefined,
                status: nextStatus !== 'all' ? nextStatus : undefined,
                page: overrides.page || 1,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const openCreateModal = () => {
        setEditingVoucher(null);
        form.clearErrors();
        form.setData({
            code: '',
            name: '',
            discount_type: 'nominal',
            discount_value: '',
            min_order_amount: '0',
            max_discount_amount: '',
            usage_limit: '',
            starts_at: '',
            ends_at: '',
            is_active: true,
        });
        setModalOpen(true);
    };

    const openEditModal = (voucher) => {
        setEditingVoucher(voucher);
        form.clearErrors();
        form.setData({
            code: voucher.code,
            name: voucher.name,
            discount_type: voucher.discount_type,
            discount_value: String(voucher.discount_value),
            min_order_amount: String(voucher.min_order_amount || 0),
            max_discount_amount: voucher.max_discount_amount ? String(voucher.max_discount_amount) : '',
            usage_limit: voucher.usage_limit ? String(voucher.usage_limit) : '',
            starts_at: voucher.starts_at_date || '',
            ends_at: voucher.ends_at_date || '',
            is_active: voucher.is_active,
        });
        setModalOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const payload = {
            ...form.data,
            discount_value: Number(form.data.discount_value || 0),
            min_order_amount: Number(form.data.min_order_amount || 0),
            max_discount_amount: form.data.max_discount_amount ? Number(form.data.max_discount_amount) : null,
            usage_limit: form.data.usage_limit ? Number(form.data.usage_limit) : null,
            starts_at: form.data.starts_at || null,
            ends_at: form.data.ends_at || null,
        };

        form.transform(() => payload);

        if (editingVoucher) {
            form.patch(`/voucher/${editingVoucher.id}`, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/voucher', {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    const handleToggle = (voucher) => {
        router.patch(`/voucher/${voucher.id}/status`, {}, { preserveScroll: true });
    };

    const handleDelete = async (voucher) => {
        const res = await kasirSwal.fire({
            icon: 'warning',
            title: `Hapus Voucher ${voucher.code}?`,
            text: 'Riwayat transaksi lama yang pernah memakai voucher ini tetap tersimpan aman.',
            showCancelButton: true,
            confirmButtonText: 'Ya, Hapus',
            cancelButtonText: 'Batal',
        });

        if (res.isConfirmed) {
            router.delete(`/voucher/${voucher.id}`, { preserveScroll: true });
        }
    };

    const handleCopyCode = (code) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(code);
            kasirToast.fire({
                icon: 'success',
                iconColor: '#15803D',
                title: `Kode ${code} disalin.`,
            });
        }
    };

    return (
        <AppLayout
            title="Voucher & Promo"
            breadcrumbLabel="Voucher & Promo"
            subtitle="Buat kode promo potongan nominal atau persen yang bisa langsung dipakai kasir saat pembayaran."
            headerActions={
                <button
                    type="button"
                    onClick={openCreateModal}
                    className="compact-control inline-flex h-[42px] items-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-4 text-[13px] font-extrabold text-white shadow-sm transition hover:from-[#8B5A2B] hover:to-[#6F451E]"
                >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Buat Voucher Baru</span>
                </button>
            }
        >
            <Head title="Voucher & Promo" />

            <div className="space-y-5">
                {/* 3 Kartu Ringkasan */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                            <Ticket className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            <span>Total Voucher</span>
                        </div>
                        <div className="mt-1.5 text-[24px] font-extrabold tabular-nums text-[#1A110B]">
                            {summary.total_vouchers}
                        </div>
                        <p className="mt-0.5 text-[11.5px] font-medium text-[#7A6250]">Semua promo terdaftar</p>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                            <span>Siap Dipakai</span>
                        </div>
                        <div className="mt-1.5 text-[24px] font-extrabold tabular-nums text-[#15803D]">
                            {summary.active_vouchers}
                        </div>
                        <p className="mt-0.5 text-[11.5px] font-medium text-[#7A6250]">Aktif &amp; masih berlaku</p>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#856D5B] uppercase">
                            <Tag className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            <span>Total Penukaran</span>
                        </div>
                        <div className="mt-1.5 text-[24px] font-extrabold tabular-nums text-[#8B5A2B]">
                            {summary.total_redemptions}x
                        </div>
                        <p className="mt-0.5 text-[11.5px] font-medium text-[#7A6250]">
                            Pemakaian pada transaksi kasir
                        </p>
                    </div>
                </div>

                {/* Filter Bar */}
                <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyFilter({ page: 1 });
                            }}
                            className="relative sm:col-span-8"
                        >
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8D735F]"
                                aria-hidden="true"
                            />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari kode atau nama promo lalu tekan Enter..."
                                className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-3.5 pl-10 text-[13px] font-medium text-[#1A110B] placeholder-[#9A8472] outline-none focus:border-[#8B5A2B] focus:bg-white"
                            />
                        </form>
                        <div className="sm:col-span-4">
                            <select
                                value={status}
                                onChange={(e) => {
                                    setStatus(e.target.value);
                                    applyFilter({ status: e.target.value, page: 1 });
                                }}
                                className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-semibold text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                            >
                                <option value="all">Semua Status</option>
                                <option value="active">Aktif</option>
                                <option value="inactive">Nonaktif</option>
                                <option value="expired">Kedaluwarsa</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Daftar Voucher */}
                <div className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                    {vouchers.data.length === 0 ? (
                        <div className="px-6 py-14 text-center">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FAF1E6] text-[#8B5A2B]">
                                <Ticket className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <h3 className="mt-3 text-[15px] font-extrabold text-[#1A110B]">Belum ada kode voucher</h3>
                            <p className="mt-1 text-[13px] text-[#7A6250]">
                                Buat voucher promo pertama Anda seperti NGOPISERU10 atau HEMAT5K.
                            </p>
                            <button
                                type="button"
                                onClick={openCreateModal}
                                className="compact-control mt-4 inline-flex h-[42px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[13px] font-extrabold text-white hover:bg-[#70461E]"
                            >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                <span>Buat Voucher</span>
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full text-left text-[13px]">
                                    <thead className="border-b border-[#EFE6DC] bg-[#FCF9F5] text-[11px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                        <tr>
                                            <th className="px-5 py-3.5">Kode &amp; Nama Promo</th>
                                            <th className="px-4 py-3.5">Potongan</th>
                                            <th className="px-4 py-3.5">Syarat &amp; Kuota</th>
                                            <th className="px-4 py-3.5">Masa Berlaku</th>
                                            <th className="px-4 py-3.5">Status</th>
                                            <th className="px-5 py-3.5 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#F3EAE0]">
                                        {vouchers.data.map((v) => (
                                            <tr key={v.id} className="hover:bg-[#FCF9F5]">
                                                <td className="px-5 py-3.5">
                                                    <div className="flex items-center gap-2">
                                                        <span className="rounded-lg border border-[#E5D6C5] bg-[#FAF1E6] px-2.5 py-0.5 font-mono text-[12.5px] font-extrabold tracking-wide text-[#6F451E]">
                                                            {v.code}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCopyCode(v.code)}
                                                            aria-label={`Salin kode ${v.code}`}
                                                            className="compact-control text-[#8D735F] hover:text-[#8B5A2B]"
                                                        >
                                                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </button>
                                                    </div>
                                                    <div className="mt-1 text-[12.5px] font-bold text-[#1A110B]">
                                                        {v.name}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5 tabular-nums">
                                                    <div className="font-extrabold text-[#15803D]">
                                                        {v.discount_type === 'percent'
                                                            ? `${v.discount_value}%`
                                                            : formatRupiah(v.discount_value)}
                                                    </div>
                                                    {v.discount_type === 'percent' && v.max_discount_amount && (
                                                        <div className="text-[11px] font-semibold text-[#856D5B]">
                                                            Maks. {formatRupiah(v.max_discount_amount)}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5 text-[12px] tabular-nums">
                                                    <div className="font-semibold text-[#4A3222]">
                                                        Min. {formatRupiah(v.min_order_amount)}
                                                    </div>
                                                    <div className="text-[#856D5B]">
                                                        Dipakai {v.used_count}
                                                        {v.usage_limit ? ` / ${v.usage_limit}` : ' (Tanpa batas)'}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5 text-[12px] text-[#5C4332]">
                                                    {v.starts_at_label || v.ends_at_label ? (
                                                        <span className="inline-flex items-center gap-1">
                                                            <Calendar className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                                            <span>
                                                                {v.starts_at_label || 'Sekarang'} s/d{' '}
                                                                {v.ends_at_label || 'Seterusnya'}
                                                            </span>
                                                        </span>
                                                    ) : (
                                                        <span className="text-[#856D5B]">Berlaku terus</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3.5">
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                                                            STATUS_BADGE[v.status_key] || STATUS_BADGE.inactive
                                                        }`}
                                                    >
                                                        {v.status_label}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleToggle(v)}
                                                            title={v.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                                            className="compact-control flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5D9CA] bg-white text-[#5C4332] hover:border-[#8B5A2B] hover:text-[#8B5A2B]"
                                                        >
                                                            <Power className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditModal(v)}
                                                            title="Edit voucher"
                                                            className="compact-control flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5D9CA] bg-white text-[#5C4332] hover:border-[#8B5A2B] hover:text-[#8B5A2B]"
                                                        >
                                                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(v)}
                                                            title="Hapus voucher"
                                                            className="compact-control flex h-8 w-8 items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Kartu Mobile */}
                            <div className="divide-y divide-[#F3EAE0] md:hidden">
                                {vouchers.data.map((v) => (
                                    <div key={v.id} className="space-y-2.5 p-4">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <span className="rounded-lg border border-[#E5D6C5] bg-[#FAF1E6] px-2.5 py-0.5 font-mono text-[12px] font-extrabold text-[#6F451E]">
                                                    {v.code}
                                                </span>
                                                <div className="mt-1 text-[14px] font-extrabold text-[#1A110B]">
                                                    {v.name}
                                                </div>
                                            </div>
                                            <span
                                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                                                    STATUS_BADGE[v.status_key] || STATUS_BADGE.inactive
                                                }`}
                                            >
                                                {v.status_label}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-3 text-[12px] tabular-nums">
                                            <span className="font-extrabold text-[#15803D]">
                                                Potongan{' '}
                                                {v.discount_type === 'percent'
                                                    ? `${v.discount_value}%`
                                                    : formatRupiah(v.discount_value)}
                                            </span>
                                            <span className="text-[#7A6250]">
                                                Min. {formatRupiah(v.min_order_amount)}
                                            </span>
                                            <span className="text-[#7A6250]">
                                                Dipakai {v.used_count}
                                                {v.usage_limit ? `/${v.usage_limit}` : ''}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-2 pt-1">
                                            <button
                                                type="button"
                                                onClick={() => handleToggle(v)}
                                                className="compact-control flex-1 rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] py-2 text-[12px] font-bold text-[#4A3222]"
                                            >
                                                {v.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => openEditModal(v)}
                                                className="compact-control flex-1 rounded-xl border border-[#DFD1C2] bg-white py-2 text-[12px] font-bold text-[#4A3222]"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(v)}
                                                className="compact-control rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px] font-bold text-[#B91C1C]"
                                            >
                                                Hapus
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {vouchers.last_page > 1 && (
                                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-3.5 text-[12.5px]">
                                    <span className="font-semibold text-[#7A6250] tabular-nums">
                                        Menampilkan {vouchers.from}-{vouchers.to} dari {vouchers.total} voucher
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            disabled={vouchers.current_page <= 1}
                                            onClick={() => applyFilter({ page: vouchers.current_page - 1 })}
                                            className="compact-control inline-flex h-[36px] items-center gap-1 rounded-lg border border-[#DFD1C2] bg-white px-3 font-bold text-[#4A3222] disabled:opacity-45"
                                        >
                                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                            <span>Sebelumnya</span>
                                        </button>
                                        <button
                                            type="button"
                                            disabled={vouchers.current_page >= vouchers.last_page}
                                            onClick={() => applyFilter({ page: vouchers.current_page + 1 })}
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

            {/* Modal Tambah / Edit Voucher */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
                    <div className="max-h-[92vh] w-full max-w-[540px] overflow-y-auto rounded-2xl border border-[#E5D9CA] bg-white shadow-2xl">
                        <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4">
                            <div>
                                <h2 className="text-[16px] font-extrabold text-[#1A110B]">
                                    {editingVoucher ? `Edit Voucher ${editingVoucher.code}` : 'Buat Voucher Promo Baru'}
                                </h2>
                                <p className="text-[12px] text-[#7A6250]">
                                    Kode voucher otomatis disimpan dalam huruf kapital tanpa spasi.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] hover:bg-[#EFE6DC]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4 p-5">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-[12px] font-bold text-[#3D271A]">
                                        Kode Voucher
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={form.data.code}
                                        onChange={(e) =>
                                            form.setData(
                                                'code',
                                                e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32),
                                            )
                                        }
                                        placeholder="MIS. NGOPI10"
                                        className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 font-mono text-[13px] font-extrabold text-[#1A110B] uppercase outline-none focus:border-[#8B5A2B] focus:bg-white"
                                    />
                                    {form.errors.code && (
                                        <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">
                                            {form.errors.code}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className="mb-1 block text-[12px] font-bold text-[#3D271A]">
                                        Nama Promo
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={form.data.name}
                                        onChange={(e) => form.setData('name', e.target.value)}
                                        placeholder="Promo Akhir Pekan"
                                        className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-semibold text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                    />
                                    {form.errors.name && (
                                        <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">
                                            {form.errors.name}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-[12px] font-bold text-[#3D271A]">
                                        Jenis Potongan
                                    </label>
                                    <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#EFE6DC] p-1">
                                        {[
                                            { key: 'nominal', label: 'Nominal (Rp)' },
                                            { key: 'percent', label: 'Persen (%)' },
                                        ].map((opt) => (
                                            <button
                                                key={opt.key}
                                                type="button"
                                                onClick={() => form.setData('discount_type', opt.key)}
                                                className={`compact-control h-[34px] rounded-lg text-[12px] font-extrabold transition ${
                                                    form.data.discount_type === opt.key
                                                        ? 'bg-[#8B5A2B] text-white'
                                                        : 'text-[#5C4332]'
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <label className="mb-1 block text-[12px] font-bold text-[#3D271A]">
                                        {form.data.discount_type === 'percent' ? 'Persentase (%)' : 'Nominal Potongan (Rp)'}
                                    </label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        required
                                        value={form.data.discount_value}
                                        onChange={(e) =>
                                            form.setData('discount_value', e.target.value.replace(/\D/g, '').slice(0, 9))
                                        }
                                        placeholder={form.data.discount_type === 'percent' ? '10' : '5000'}
                                        className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                    />
                                    {form.errors.discount_value && (
                                        <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">
                                            {form.errors.discount_value}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-[12px] font-bold text-[#3D271A]">
                                        Minimal Belanja (Rp)
                                    </label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        value={form.data.min_order_amount}
                                        onChange={(e) =>
                                            form.setData('min_order_amount', e.target.value.replace(/\D/g, '').slice(0, 9))
                                        }
                                        placeholder="0 (tanpa minimal)"
                                        className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                    />
                                </div>

                                {form.data.discount_type === 'percent' ? (
                                    <div>
                                        <label className="mb-1 block text-[12px] font-bold text-[#3D271A]">
                                            Maks. Potongan (Rp, opsional)
                                        </label>
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            value={form.data.max_discount_amount}
                                            onChange={(e) =>
                                                form.setData(
                                                    'max_discount_amount',
                                                    e.target.value.replace(/\D/g, '').slice(0, 9),
                                                )
                                            }
                                            placeholder="Kosongkan jika bebas"
                                            className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                        />
                                    </div>
                                ) : (
                                    <div>
                                        <label className="mb-1 block text-[12px] font-bold text-[#3D271A]">
                                            Batas Kuota Pemakaian (opsional)
                                        </label>
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            value={form.data.usage_limit}
                                            onChange={(e) =>
                                                form.setData('usage_limit', e.target.value.replace(/\D/g, '').slice(0, 7))
                                            }
                                            placeholder="Kosongkan jika tak terbatas"
                                            className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                        />
                                    </div>
                                )}
                            </div>

                            {form.data.discount_type === 'percent' && (
                                <div>
                                    <label className="mb-1 block text-[12px] font-bold text-[#3D271A]">
                                        Batas Kuota Pemakaian (opsional)
                                    </label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        value={form.data.usage_limit}
                                        onChange={(e) =>
                                            form.setData('usage_limit', e.target.value.replace(/\D/g, '').slice(0, 7))
                                        }
                                        placeholder="Kosongkan jika tak terbatas"
                                        className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-bold tabular-nums text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                    />
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-[12px] font-bold text-[#3D271A]">
                                        Mulai Berlaku (opsional)
                                    </label>
                                    <input
                                        type="date"
                                        value={form.data.starts_at}
                                        onChange={(e) => form.setData('starts_at', e.target.value)}
                                        className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-semibold text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[12px] font-bold text-[#3D271A]">
                                        Berakhir Pada (opsional)
                                    </label>
                                    <input
                                        type="date"
                                        value={form.data.ends_at}
                                        onChange={(e) => form.setData('ends_at', e.target.value)}
                                        className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-semibold text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                    />
                                    {form.errors.ends_at && (
                                        <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">
                                            {form.errors.ends_at}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 border-t border-[#EFE6DC] pt-4">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="compact-control h-[42px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3222]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="compact-control h-[42px] rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-5 text-[13px] font-extrabold text-white shadow-xs hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-60"
                                >
                                    {form.processing
                                        ? 'Menyimpan...'
                                        : editingVoucher
                                          ? 'Simpan Perubahan'
                                          : 'Simpan Voucher'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
