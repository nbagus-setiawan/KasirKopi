import { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    Award,
    ChevronLeft,
    ChevronRight,
    Clock,
    Gift,
    History,
    Loader2,
    Pencil,
    Phone,
    Plus,
    Search,
    Settings,
    SlidersHorizontal,
    UserPlus,
    Users,
    X,
} from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import { formatRupiah } from '../../utils/format';

export default function MembersIndex({
    members,
    summary = { total_members: 0, total_points: 0, active_this_month: 0 },
    filters = { search: '' },
    pointRules = { points_earn_amount: 10000, point_redeem_value: 500 },
}) {
    const { auth } = usePage().props;
    const isOwner = auth?.user?.role === 'owner';

    const [searchText, setSearchText] = useState(filters.search || '');
    const [showMemberModal, setShowMemberModal] = useState(false);
    const [editingMember, setEditingMember] = useState(null);
    const [showRulesModal, setShowRulesModal] = useState(false);
    const [adjustingMember, setAdjustingMember] = useState(null);
    const [historyModal, setHistoryModal] = useState({ open: false, loading: false, data: null, tab: 'transactions' });

    const memberForm = useForm({ name: '', phone: '' });
    const rulesForm = useForm({
        points_earn_amount: String(pointRules.points_earn_amount ?? 10000),
        point_redeem_value: String(pointRules.point_redeem_value ?? 500),
    });
    const adjustForm = useForm({
        mode: 'add',
        amount: '',
        description: '',
    });

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        router.get('/member', { search: searchText.trim() || undefined }, { preserveState: true, replace: true });
    };

    const openCreateModal = () => {
        setEditingMember(null);
        memberForm.setData({ name: '', phone: '' });
        memberForm.clearErrors();
        setShowMemberModal(true);
    };

    const openEditModal = (member) => {
        setEditingMember(member);
        memberForm.setData({ name: member.name, phone: member.phone });
        memberForm.clearErrors();
        setShowMemberModal(true);
    };

    const handleSaveMember = (e) => {
        e.preventDefault();
        if (editingMember) {
            memberForm.patch(`/member/${editingMember.id}`, {
                preserveScroll: true,
                onSuccess: () => setShowMemberModal(false),
            });
        } else {
            memberForm.post('/member', {
                preserveScroll: true,
                onSuccess: () => {
                    setShowMemberModal(false);
                    memberForm.reset();
                },
            });
        }
    };

    const handleSaveRules = (e) => {
        e.preventDefault();
        rulesForm.transform((data) => ({
            points_earn_amount: Number(String(data.points_earn_amount).replace(/\D/g, '')) || 10000,
            point_redeem_value: Number(String(data.point_redeem_value).replace(/\D/g, '')) || 500,
        }));
        rulesForm.patch('/member/pengaturan-poin', {
            preserveScroll: true,
            onSuccess: () => setShowRulesModal(false),
        });
    };

    const openAdjustModal = (member) => {
        setAdjustingMember(member);
        adjustForm.setData({ mode: 'add', amount: '', description: '' });
        adjustForm.clearErrors();
    };

    const handleSaveAdjust = (e) => {
        e.preventDefault();
        if (!adjustingMember) return;
        const absVal = Math.max(0, Number(String(adjustForm.data.amount).replace(/\D/g, '')) || 0);
        const signed = adjustForm.data.mode === 'subtract' ? -absVal : absVal;
        adjustForm.transform((data) => ({
            points_change: signed,
            description: data.description,
        }));
        adjustForm.post(`/member/${adjustingMember.id}/poin`, {
            preserveScroll: true,
            onSuccess: () => setAdjustingMember(null),
        });
    };

    const openHistoryModal = async (member) => {
        setHistoryModal({ open: true, loading: true, data: null, tab: 'transactions' });
        try {
            const res = await fetch(`/member/${member.id}/riwayat`, {
                headers: { Accept: 'application/json' },
            });
            const data = await res.json();
            setHistoryModal({ open: true, loading: false, data, tab: 'transactions' });
        } catch {
            setHistoryModal({ open: true, loading: false, data: null, tab: 'transactions' });
        }
    };

    const rows = members?.data || [];

    return (
        <AppLayout
            title="Member & Poin Pelanggan"
            breadcrumbLabel="Member & Poin"
            subtitle="Kelola pelanggan setia outlet Anda, pantau perolehan poin otomatis, dan lihat riwayat belanja member"
            headerActions={
                <div className="flex flex-wrap items-center gap-2">
                    {isOwner && (
                        <button
                            type="button"
                            onClick={() => {
                                rulesForm.setData({
                                    points_earn_amount: String(pointRules.points_earn_amount),
                                    point_redeem_value: String(pointRules.point_redeem_value),
                                });
                                rulesForm.clearErrors();
                                setShowRulesModal(true);
                            }}
                            className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-3.5 text-[12.5px] font-bold text-[#4A3222] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6]"
                        >
                            <Settings className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                            <span>Aturan Poin</span>
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-extrabold text-white shadow-2xs transition hover:bg-[#734821]"
                    >
                        <UserPlus className="h-4 w-4" aria-hidden="true" />
                        <span>Tambah Member</span>
                    </button>
                </div>
            }
        >
            <Head title="Member & Poin Pelanggan" />

            <div className="space-y-5">
                {/* RINGKASAN KPI */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-bold text-[#7A6250]">Total Member</span>
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF1E6] text-[#8B5A2B]">
                                <Users className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2 text-[22px] font-extrabold text-[#1A110B] tabular-nums">
                            {summary.total_members}
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-medium text-[#7A6250]">
                            Aktif bulan ini: <strong className="text-[#1A110B]">{summary.active_this_month}</strong>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-bold text-[#7A6250]">Total Poin Beredar</span>
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                                <Award className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2 text-[22px] font-extrabold text-[#8B5A2B] tabular-nums">
                            {summary.total_points.toLocaleString('id-ID')} poin
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-medium text-[#7A6250] tabular-nums">
                            Setara {formatRupiah(summary.total_points * pointRules.point_redeem_value)}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-bold text-[#7A6250]">Aturan Kumpul Poin</span>
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0FDF4] text-[#15803D]">
                                <Gift className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2 text-[19px] font-extrabold text-[#1A110B] tabular-nums">
                            1 Poin / {formatRupiah(pointRules.points_earn_amount)}
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-medium text-[#7A6250]">
                            Otomatis bertambah setiap transaksi lunas
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E5D9CA] bg-white p-4 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[12px] font-bold text-[#7A6250]">Nilai Tukar Poin</span>
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>
                        <div className="mt-2 text-[19px] font-extrabold text-[#1A110B] tabular-nums">
                            1 Poin = {formatRupiah(pointRules.point_redeem_value)}
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-medium text-[#7A6250]">
                            Langsung memotong total di layar kasir
                        </div>
                    </div>
                </section>

                {/* DAFTAR MEMBER + PENCARIAN */}
                <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                    <div className="flex flex-col gap-3 border-b border-[#EFE6DC] bg-[#FCF8F2] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <div>
                            <h2 className="text-[15.5px] font-extrabold text-[#1A110B]">Daftar Member Outlet</h2>
                            <p className="text-[12px] text-[#6E5644]">
                                Nomor HP menjadi identitas utama member saat bertransaksi di kasir
                            </p>
                        </div>

                        <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 sm:w-auto">
                            <div className="relative flex-1 sm:w-[270px]">
                                <Search
                                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8E7663]"
                                    aria-hidden="true"
                                />
                                <input
                                    type="text"
                                    value={searchText}
                                    onChange={(e) => setSearchText(e.target.value)}
                                    placeholder="Cari nama atau nomor HP..."
                                    className="h-[40px] w-full rounded-xl border border-[#DFD1C2] bg-white pr-3 pl-9 text-[13px] font-semibold text-[#1A110B] focus:border-[#8B5A2B] focus:outline-none"
                                />
                            </div>
                            <button
                                type="submit"
                                className="compact-control inline-flex h-[40px] items-center rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-bold text-white hover:bg-[#734821]"
                            >
                                Cari
                            </button>
                        </form>
                    </div>

                    {rows.length === 0 ? (
                        <div className="px-5 py-14 text-center">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FAF1E6] text-[#8B5A2B]">
                                <Users className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <h3 className="mt-3 text-[15px] font-extrabold text-[#1A110B]">
                                {filters.search ? 'Member tidak ditemukan' : 'Belum ada member terdaftar'}
                            </h3>
                            <p className="mx-auto mt-1 max-w-[420px] text-[12.5px] text-[#7A6250]">
                                {filters.search
                                    ? 'Periksa kembali kata kunci nama atau nomor HP yang Anda masukkan.'
                                    : 'Daftarkan pelanggan setia sekarang atau langsung saat melayani di layar pembayaran kasir.'}
                            </p>
                            {!filters.search && (
                                <button
                                    type="button"
                                    onClick={openCreateModal}
                                    className="mt-4 inline-flex h-[42px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[13px] font-extrabold text-white"
                                >
                                    <Plus className="h-4 w-4" aria-hidden="true" />
                                    <span>Daftarkan Member Pertama</span>
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            {/* Tampilan Desktop */}
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full text-left text-[13px]">
                                    <thead className="border-b border-[#EFE6DC] bg-[#FCF9F5] text-[11.5px] font-extrabold text-[#7A6250] uppercase">
                                        <tr>
                                            <th className="px-5 py-3">Member</th>
                                            <th className="px-4 py-3">Nomor HP</th>
                                            <th className="px-4 py-3 text-right">Saldo Poin</th>
                                            <th className="px-4 py-3 text-right">Kunjungan</th>
                                            <th className="px-4 py-3 text-right">Total Belanja</th>
                                            <th className="px-4 py-3">Kunjungan Terakhir</th>
                                            <th className="px-5 py-3 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#F3EAE0]">
                                        {rows.map((m) => (
                                            <tr key={m.id} className="transition hover:bg-[#FCF9F5]">
                                                <td className="px-5 py-3.5">
                                                    <div className="font-extrabold text-[#1A110B]">{m.name}</div>
                                                    <div className="text-[11px] font-medium text-[#8E7663]">
                                                        Bergabung {m.joined_label}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5 font-bold text-[#4A3222] tabular-nums">
                                                    {m.phone}
                                                </td>
                                                <td className="px-4 py-3.5 text-right tabular-nums">
                                                    <span className="inline-flex items-center gap-1 rounded-full border border-[#EEDCC7] bg-[#FAF1E6] px-2.5 py-0.5 text-[12px] font-extrabold text-[#8B5A2B]">
                                                        <Award className="h-3 w-3" aria-hidden="true" />
                                                        {m.points_balance.toLocaleString('id-ID')} poin
                                                    </span>
                                                    <div className="mt-0.5 text-[11px] text-[#7A6250]">
                                                        {formatRupiah(m.points_value_rupiah)}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5 text-right font-bold text-[#1A110B] tabular-nums">
                                                    {m.visits_count}x
                                                </td>
                                                <td className="px-4 py-3.5 text-right font-extrabold text-[#1A110B] tabular-nums">
                                                    {formatRupiah(m.total_spent)}
                                                </td>
                                                <td className="px-4 py-3.5 text-[12px] font-medium text-[#6E5644] tabular-nums">
                                                    {m.last_visit_label}
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => openHistoryModal(m)}
                                                            className="compact-control inline-flex h-[32px] items-center gap-1 rounded-lg border border-[#DFD1C2] bg-white px-2.5 text-[11.5px] font-bold text-[#4A3222] hover:border-[#8B5A2B] hover:bg-[#FAF1E6]"
                                                        >
                                                            <History className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                                            <span>Riwayat</span>
                                                        </button>
                                                        {isOwner && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openAdjustModal(m)}
                                                                    title="Sesuaikan poin"
                                                                    className="compact-control inline-flex h-[32px] items-center gap-1 rounded-lg border border-[#EEDCC7] bg-[#FAF6F0] px-2.5 text-[11.5px] font-bold text-[#8B5A2B] hover:bg-[#FAF1E6]"
                                                                >
                                                                    <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                                                                    <span>Poin</span>
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openEditModal(m)}
                                                                    title="Ubah data member"
                                                                    aria-label={`Ubah ${m.name}`}
                                                                    className="compact-control flex h-[32px] w-[32px] items-center justify-center rounded-lg text-[#7A6250] hover:bg-[#FAF1E6] hover:text-[#8B5A2B]"
                                                                >
                                                                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Tampilan Kartu Mobile */}
                            <div className="divide-y divide-[#F0E7DC] md:hidden">
                                {rows.map((m) => (
                                    <div key={m.id} className="space-y-2.5 p-4">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="text-[14px] font-extrabold text-[#1A110B]">{m.name}</div>
                                                <div className="mt-0.5 flex items-center gap-1 text-[12px] font-semibold text-[#6E5644] tabular-nums">
                                                    <Phone className="h-3 w-3 text-[#8B5A2B]" aria-hidden="true" />
                                                    <span>{m.phone}</span>
                                                </div>
                                            </div>
                                            <span className="inline-flex items-center gap-1 rounded-full border border-[#EEDCC7] bg-[#FAF1E6] px-2.5 py-0.5 text-[12px] font-extrabold text-[#8B5A2B] tabular-nums">
                                                <Award className="h-3 w-3" aria-hidden="true" />
                                                {m.points_balance} poin
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FCF9F5] px-3 py-2 text-[12px] tabular-nums">
                                            <span className="text-[#6E5644]">
                                                Belanja: <strong className="text-[#1A110B]">{formatRupiah(m.total_spent)}</strong> ({m.visits_count}x)
                                            </span>
                                            <span className="text-[11px] text-[#7A6250]">{m.last_visit_label}</span>
                                        </div>

                                        <div className="flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openHistoryModal(m)}
                                                className="compact-control inline-flex h-[36px] flex-1 items-center justify-center gap-1 rounded-xl border border-[#DFD1C2] bg-white px-3 text-[12px] font-bold text-[#4A3222]"
                                            >
                                                <History className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                                                <span>Riwayat</span>
                                            </button>
                                            {isOwner && (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => openAdjustModal(m)}
                                                        className="compact-control inline-flex h-[36px] items-center justify-center gap-1 rounded-xl border border-[#EEDCC7] bg-[#FAF6F0] px-3 text-[12px] font-bold text-[#8B5A2B]"
                                                    >
                                                        <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                                                        <span>Poin</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(m)}
                                                        className="compact-control inline-flex h-[36px] items-center justify-center gap-1 rounded-xl border border-[#DFD1C2] bg-white px-3 text-[12px] font-bold text-[#5C4433]"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                        <span>Ubah</span>
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Pagination */}
                            {members?.last_page > 1 && (
                                <div className="flex items-center justify-between border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-3 text-[12.5px]">
                                    <span className="font-semibold text-[#6E5644] tabular-nums">
                                        Halaman {members.current_page} dari {members.last_page} ({members.total} member)
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        {members.prev_page_url && (
                                            <Link
                                                href={members.prev_page_url}
                                                preserveScroll
                                                className="compact-control inline-flex h-[34px] items-center gap-1 rounded-lg border border-[#DFD1C2] bg-white px-3 font-bold text-[#4A3222] hover:bg-[#FAF1E6]"
                                            >
                                                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                                <span>Sebelumnya</span>
                                            </Link>
                                        )}
                                        {members.next_page_url && (
                                            <Link
                                                href={members.next_page_url}
                                                preserveScroll
                                                className="compact-control inline-flex h-[34px] items-center gap-1 rounded-lg border border-[#DFD1C2] bg-white px-3 font-bold text-[#4A3222] hover:bg-[#FAF1E6]"
                                            >
                                                <span>Berikutnya</span>
                                                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </section>
            </div>

            {/* MODAL TAMBAH / UBAH MEMBER */}
            {showMemberModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A110B]/50 p-4"
                    onClick={() => setShowMemberModal(false)}
                >
                    <div
                        className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FCF8F2] px-5 py-4">
                            <h3 className="text-[15.5px] font-extrabold text-[#1A110B]">
                                {editingMember ? 'Ubah Data Member' : 'Tambah Member Baru'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowMemberModal(false)}
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] hover:bg-[#FAF1E6]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveMember} className="space-y-4 p-5">
                            <div>
                                <label className="block text-[12.5px] font-bold text-[#3C2B20]">Nama Member</label>
                                <input
                                    type="text"
                                    required
                                    value={memberForm.data.name}
                                    onChange={(e) => memberForm.setData('name', e.target.value)}
                                    placeholder="Contoh: Rina Kartika"
                                    className="mt-1.5 h-[44px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3.5 text-[13.5px] font-semibold text-[#1A110B] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                />
                                {memberForm.errors.name && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">
                                        {memberForm.errors.name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-[12.5px] font-bold text-[#3C2B20]">
                                    Nomor HP / WhatsApp (ID Member)
                                </label>
                                <input
                                    type="tel"
                                    required
                                    value={memberForm.data.phone}
                                    onChange={(e) => memberForm.setData('phone', e.target.value)}
                                    placeholder="Contoh: 081234567890"
                                    className="mt-1.5 h-[44px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3.5 text-[13.5px] font-bold text-[#1A110B] tabular-nums focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                />
                                {memberForm.errors.phone && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">
                                        {memberForm.errors.phone}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowMemberModal(false)}
                                    className="h-[42px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#5C4433]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={memberForm.processing}
                                    className="h-[42px] rounded-xl bg-[#8B5A2B] px-5 text-[13px] font-extrabold text-white hover:bg-[#734821] disabled:opacity-50"
                                >
                                    {memberForm.processing ? 'Menyimpan...' : 'Simpan Member'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL ATURAN POIN (KHUSUS OWNER) */}
            {showRulesModal && isOwner && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A110B]/50 p-4"
                    onClick={() => setShowRulesModal(false)}
                >
                    <div
                        className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FCF8F2] px-5 py-4">
                            <h3 className="text-[15.5px] font-extrabold text-[#1A110B]">Pengaturan Aturan Poin</h3>
                            <button
                                type="button"
                                onClick={() => setShowRulesModal(false)}
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] hover:bg-[#FAF1E6]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveRules} className="space-y-4 p-5">
                            <div>
                                <label className="block text-[12.5px] font-bold text-[#3C2B20]">
                                    Nominal Belanja untuk Mendapat 1 Poin
                                </label>
                                <div className="relative mt-1.5">
                                    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[13.5px] font-extrabold text-[#7A6250]">
                                        Rp
                                    </span>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        required
                                        value={
                                            rulesForm.data.points_earn_amount
                                                ? Number(
                                                      String(rulesForm.data.points_earn_amount).replace(/\D/g, '') || 0,
                                                  ).toLocaleString('id-ID')
                                                : ''
                                        }
                                        onChange={(e) => {
                                            const digits = e.target.value.replace(/\D/g, '');
                                            rulesForm.setData('points_earn_amount', digits);
                                        }}
                                        placeholder="10.000"
                                        className="h-[44px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-3.5 pl-10 text-[14px] font-bold text-[#1A110B] tabular-nums focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                    />
                                </div>
                                <p className="mt-1 text-[11.5px] text-[#7A6250]">
                                    Contoh: {formatRupiah(Number(String(rulesForm.data.points_earn_amount).replace(/\D/g, '') || 10000))} berarti belanja{' '}
                                    {formatRupiah((Number(String(rulesForm.data.points_earn_amount).replace(/\D/g, '') || 10000)) * 3)} otomatis mendapat 3 poin.
                                </p>
                                {rulesForm.errors.points_earn_amount && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">
                                        {rulesForm.errors.points_earn_amount}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-[12.5px] font-bold text-[#3C2B20]">
                                    Nilai Potongan per 1 Poin Saat Ditukar
                                </label>
                                <div className="relative mt-1.5">
                                    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[13.5px] font-extrabold text-[#7A6250]">
                                        Rp
                                    </span>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        required
                                        value={
                                            rulesForm.data.point_redeem_value
                                                ? Number(
                                                      String(rulesForm.data.point_redeem_value).replace(/\D/g, '') || 0,
                                                  ).toLocaleString('id-ID')
                                                : ''
                                        }
                                        onChange={(e) => {
                                            const digits = e.target.value.replace(/\D/g, '');
                                            rulesForm.setData('point_redeem_value', digits);
                                        }}
                                        placeholder="1"
                                        className="h-[44px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-3.5 pl-10 text-[14px] font-bold text-[#1A110B] tabular-nums focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                    />
                                </div>
                                {(() => {
                                    const perPoint = Number(
                                        String(rulesForm.data.point_redeem_value).replace(/\D/g, '') || 0,
                                    );
                                    return (
                                        <p className="mt-1 text-[11.5px] text-[#7A6250] tabular-nums">
                                            Simulasi: 1 poin = {formatRupiah(perPoint)} · 10 poin ={' '}
                                            {formatRupiah(perPoint * 10)} · 10.000 poin ={' '}
                                            {formatRupiah(perPoint * 10000)}
                                        </p>
                                    );
                                })()}
                                {rulesForm.errors.point_redeem_value && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">
                                        {rulesForm.errors.point_redeem_value}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowRulesModal(false)}
                                    className="h-[42px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#5C4433]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={rulesForm.processing}
                                    className="h-[42px] rounded-xl bg-[#8B5A2B] px-5 text-[13px] font-extrabold text-white hover:bg-[#734821] disabled:opacity-50"
                                >
                                    {rulesForm.processing ? 'Menyimpan...' : 'Simpan Aturan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL PENYESUAIAN POIN MANUAL (KHUSUS OWNER) */}
            {adjustingMember && isOwner && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A110B]/50 p-4"
                    onClick={() => setAdjustingMember(null)}
                >
                    <div
                        className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FCF8F2] px-5 py-4">
                            <div>
                                <h3 className="text-[15.5px] font-extrabold text-[#1A110B]">Sesuaikan Poin Member</h3>
                                <p className="text-[12px] text-[#6E5644]">
                                    {adjustingMember.name} · Saldo saat ini:{' '}
                                    <strong>{adjustingMember.points_balance} poin</strong>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setAdjustingMember(null)}
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] hover:bg-[#FAF1E6]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveAdjust} className="space-y-4 p-5">
                            <div className="grid grid-cols-2 gap-2">
                                {[
                                    { key: 'add', label: 'Tambah Poin (+)' },
                                    { key: 'subtract', label: 'Kurangi Poin (-)' },
                                ].map((opt) => (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        onClick={() => adjustForm.setData('mode', opt.key)}
                                        className={`h-[40px] rounded-xl border text-[12.5px] font-extrabold transition ${
                                            adjustForm.data.mode === opt.key
                                                ? 'border-[#8B5A2B] bg-[#FAF1E6] text-[#8B5A2B]'
                                                : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433]'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>

                            <div>
                                <label className="block text-[12.5px] font-bold text-[#3C2B20]">Jumlah Poin</label>
                                <input
                                    type="number"
                                    min="1"
                                    required
                                    value={adjustForm.data.amount}
                                    onChange={(e) => adjustForm.setData('amount', e.target.value)}
                                    placeholder="Contoh: 10"
                                    className="mt-1.5 h-[44px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3.5 text-[14px] font-bold text-[#1A110B] tabular-nums focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                />
                                {adjustForm.errors.points_change && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">
                                        {adjustForm.errors.points_change}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-[12.5px] font-bold text-[#3C2B20]">Alasan / Catatan</label>
                                <input
                                    type="text"
                                    required
                                    value={adjustForm.data.description}
                                    onChange={(e) => adjustForm.setData('description', e.target.value)}
                                    placeholder="Contoh: Bonus ulang tahun member"
                                    className="mt-1.5 h-[44px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3.5 text-[13px] font-medium text-[#1A110B] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                />
                                {adjustForm.errors.description && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">
                                        {adjustForm.errors.description}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setAdjustingMember(null)}
                                    className="h-[42px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#5C4433]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={adjustForm.processing}
                                    className="h-[42px] rounded-xl bg-[#8B5A2B] px-5 text-[13px] font-extrabold text-white hover:bg-[#734821] disabled:opacity-50"
                                >
                                    {adjustForm.processing ? 'Memproses...' : 'Simpan Penyesuaian'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL RIWAYAT BELANJA & MUTASI POIN MEMBER */}
            {historyModal.open && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A110B]/50 p-4"
                    onClick={() => setHistoryModal((prev) => ({ ...prev, open: false }))}
                >
                    <div
                        className="flex max-h-[85vh] w-full max-w-[620px] flex-col overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FCF8F2] px-5 py-4">
                            <div>
                                <h3 className="text-[15.5px] font-extrabold text-[#1A110B]">
                                    {historyModal.data?.member?.name || 'Riwayat Member'}
                                </h3>
                                {historyModal.data?.member && (
                                    <p className="text-[12px] text-[#6E5644] tabular-nums">
                                        {historyModal.data.member.phone} · Saldo{' '}
                                        <strong className="text-[#8B5A2B]">
                                            {historyModal.data.member.points_balance} poin
                                        </strong>
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setHistoryModal((prev) => ({ ...prev, open: false }))}
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] hover:bg-[#FAF1E6]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <div className="flex gap-2 border-b border-[#EFE6DC] px-5 py-3">
                            {[
                                { key: 'transactions', label: 'Riwayat Belanja' },
                                { key: 'ledgers', label: 'Mutasi Poin' },
                            ].map((t) => (
                                <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => setHistoryModal((prev) => ({ ...prev, tab: t.key }))}
                                    className={`compact-control rounded-lg px-3.5 py-1.5 text-[12px] font-extrabold transition ${
                                        historyModal.tab === t.key
                                            ? 'bg-[#8B5A2B] text-white'
                                            : 'bg-[#FAF6F0] text-[#5C4433]'
                                    }`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>

                        <div className="flex-1 overflow-y-auto p-5">
                            {historyModal.loading ? (
                                <div className="flex items-center justify-center py-12 text-[#8B5A2B]">
                                    <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
                                </div>
                            ) : historyModal.tab === 'transactions' ? (
                                (historyModal.data?.transactions || []).length === 0 ? (
                                    <p className="py-10 text-center text-[13px] text-[#7A6250]">
                                        Belum ada riwayat transaksi untuk member ini.
                                    </p>
                                ) : (
                                    <div className="space-y-2.5">
                                        {historyModal.data.transactions.map((trx) => (
                                            <div
                                                key={trx.id}
                                                className="rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-3.5 text-[12.5px]"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-extrabold text-[#1A110B] tabular-nums">
                                                        {trx.invoice_number}
                                                    </span>
                                                    <span className="font-extrabold text-[#8B5A2B] tabular-nums">
                                                        {formatRupiah(trx.total_amount)}
                                                    </span>
                                                </div>
                                                <div className="mt-0.5 text-[11.5px] text-[#6E5644]">
                                                    {trx.items_summary}
                                                </div>
                                                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#7A6250] tabular-nums">
                                                    <span className="inline-flex items-center gap-1">
                                                        <Clock className="h-3 w-3" aria-hidden="true" />
                                                        {trx.date_label}
                                                    </span>
                                                    <div className="flex items-center gap-2">
                                                        {trx.points_earned > 0 && (
                                                            <span className="rounded bg-[#F0FDF4] px-2 py-0.5 font-extrabold text-[#15803D]">
                                                                +{trx.points_earned} poin
                                                            </span>
                                                        )}
                                                        {trx.points_redeemed > 0 && (
                                                            <span className="rounded bg-[#FEF3C7] px-2 py-0.5 font-extrabold text-[#92400E]">
                                                                -{trx.points_redeemed} poin
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )
                            ) : (historyModal.data?.ledgers || []).length === 0 ? (
                                <p className="py-10 text-center text-[13px] text-[#7A6250]">
                                    Belum ada mutasi poin untuk member ini.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {historyModal.data.ledgers.map((l) => (
                                        <div
                                            key={l.id}
                                            className="flex items-center justify-between gap-3 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] px-3.5 py-2.5 text-[12.5px]"
                                        >
                                            <div className="min-w-0">
                                                <div className="font-bold text-[#1A110B]">{l.description}</div>
                                                <div className="text-[11px] text-[#7A6250] tabular-nums">
                                                    {l.date_label} · {l.actor_name}
                                                </div>
                                            </div>
                                            <div className="shrink-0 text-right tabular-nums">
                                                <div
                                                    className={`font-extrabold ${
                                                        l.points_change >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                                                    }`}
                                                >
                                                    {l.points_change >= 0 ? `+${l.points_change}` : l.points_change}{' '}
                                                    poin
                                                </div>
                                                <div className="text-[11px] font-semibold text-[#7A6250]">
                                                    Saldo: {l.points_balance_after}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
