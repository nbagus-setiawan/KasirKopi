import { useCallback, useEffect, useRef, useState } from 'react';
import { Head } from '@inertiajs/react';
import {
    AlertTriangle,
    Bell,
    BellOff,
    Check,
    CheckCircle2,
    Clock,
    Coffee,
    Flame,
    RefreshCw,
    RotateCcw,
    ShoppingBag,
    UtensilsCrossed,
} from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import { kasirToast } from '../../utils/swal';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function playNotificationChime() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) {
            return;
        }
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.18);
        gain.gain.setValueAtTime(0.14, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.26);
    } catch {
        // Abaikan bila audio belum diizinkan browser
    }
}

function KdsOrderCard({ order, busyId, onChangeStatus }) {
    const isBusy = busyId === order.id;

    const actionConfig = {
        queued: {
            next: 'preparing',
            label: 'Mulai Buat',
            buttonClass: 'bg-[#8B5A2B] text-white hover:bg-[#70461E]',
            prev: null,
        },
        preparing: {
            next: 'ready',
            label: 'Tandai Siap Saji',
            buttonClass: 'bg-[#15803D] text-white hover:bg-[#166534]',
            prev: 'queued',
        },
        ready: {
            next: 'served',
            label: 'Sudah Diambil',
            buttonClass: 'bg-[#3D271A] text-white hover:bg-[#24150D]',
            prev: 'preparing',
        },
        served: {
            next: null,
            label: null,
            buttonClass: '',
            prev: 'ready',
        },
    }[order.kitchen_status] || { next: null, prev: null };

    return (
        <article
            className={`overflow-hidden rounded-2xl border bg-white shadow-2xs transition ${
                order.is_urgent ? 'border-[#F59E0B] ring-2 ring-[#FEF3C7]' : 'border-[#E5D9CA]'
            }`}
        >
            {/* Header Tiket Pesanan */}
            <div
                className={`flex items-center justify-between gap-2 border-b px-4 py-3 ${
                    order.is_urgent
                        ? 'border-[#FDE68A] bg-[#FFFBEB]'
                        : order.kitchen_status === 'ready'
                          ? 'border-[#BBF7D0] bg-[#F0FDF4]'
                          : 'border-[#EFE6DC] bg-[#FCF9F5]'
                }`}
            >
                <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#1A110B] px-2.5 py-1 font-mono text-[13px] font-extrabold text-white tabular-nums">
                        {order.short_code}
                    </span>
                    <div>
                        <div className="flex items-center gap-1.5 text-[12px] font-extrabold text-[#1A110B]">
                            {order.order_type === 'dine_in' ? (
                                <UtensilsCrossed className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            ) : (
                                <ShoppingBag className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            )}
                            <span>{order.order_type === 'dine_in' ? 'Dine In' : 'Take Away'}</span>
                        </div>
                        <div className="text-[11px] font-semibold text-[#7A6250]">
                            {order.customer_name || order.invoice_number}
                        </div>
                    </div>
                </div>

                <div className="text-right tabular-nums">
                    <div
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                            order.is_urgent
                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                : 'bg-white text-[#6F451E] shadow-2xs'
                        }`}
                    >
                        {order.is_urgent ? (
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        ) : (
                            <Clock className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{order.elapsed_minutes} mnt</span>
                    </div>
                    <div className="mt-0.5 text-[10.5px] font-semibold text-[#856D5B]">{order.time_label}</div>
                </div>
            </div>

            {/* Daftar Item & Catatan Barista */}
            <div className="divide-y divide-[#F3EAE0] px-4 py-2.5">
                {order.items.map((item) => (
                    <div key={item.id} className="py-2 first:pt-1 last:pb-1">
                        <div className="flex items-start gap-2.5">
                            <span className="mt-0.5 flex h-6 min-w-[28px] shrink-0 items-center justify-center rounded-lg bg-[#FAF1E6] px-1.5 text-[12.5px] font-extrabold tabular-nums text-[#8B5A2B]">
                                {item.qty}x
                            </span>
                            <div className="min-w-0 flex-1">
                                <div className="text-[13.5px] font-extrabold leading-snug text-[#1A110B]">
                                    {item.name}
                                </div>
                                {item.notes && (
                                    <div className="mt-1 rounded-lg border border-[#F3D19C] bg-[#FFF8EB] px-2.5 py-1 text-[12px] font-bold text-[#92400E]">
                                        Catatan: {item.notes}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Tombol Aksi 1-Tap Besar untuk Barista */}
            <div className="flex items-center gap-2 border-t border-[#EFE6DC] bg-[#FCF9F5] px-4 py-3">
                {actionConfig.prev && (
                    <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onChangeStatus(order.id, actionConfig.prev)}
                        title="Kembalikan ke tahap sebelumnya"
                        aria-label="Kembalikan status sebelumnya"
                        className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border border-[#DFD1C2] bg-white text-[#5C4332] transition hover:border-[#8B5A2B] hover:text-[#1A110B] disabled:opacity-50"
                    >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    </button>
                )}

                {actionConfig.next ? (
                    <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onChangeStatus(order.id, actionConfig.next)}
                        className={`flex h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-[13px] font-extrabold shadow-2xs transition active:scale-[0.99] disabled:opacity-55 ${actionConfig.buttonClass}`}
                    >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>{isBusy ? 'Memproses...' : actionConfig.label}</span>
                    </button>
                ) : (
                    <div className="flex h-[44px] flex-1 items-center justify-center rounded-xl bg-[#F3EAE0] text-[12.5px] font-bold text-[#6E5644]">
                        Pesanan Sudah Diambil
                    </div>
                )}
            </div>
        </article>
    );
}

export default function KdsIndex({ initialBoard, categories = [], selectedCategoryId = 'all' }) {
    const [board, setBoard] = useState(initialBoard);
    const [categoryId, setCategoryId] = useState(selectedCategoryId);
    const [autoRefresh, setAutoRefresh] = useState(true);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [busyId, setBusyId] = useState(null);
    const [mobileTab, setMobileTab] = useState('queued');
    const [showServed, setShowServed] = useState(false);

    const prevQueuedIdsRef = useRef(new Set((initialBoard?.queued || []).map((o) => o.id)));

    const fetchQueue = useCallback(
        async (targetCategoryId = categoryId, silent = false) => {
            if (!silent) {
                setRefreshing(true);
            }
            try {
                const params = targetCategoryId && targetCategoryId !== 'all'
                    ? `?category_id=${encodeURIComponent(targetCategoryId)}`
                    : '';
                const res = await fetch(`/kds/antrean${params}`, {
                    headers: { Accept: 'application/json' },
                    credentials: 'same-origin',
                });
                if (!res.ok) {
                    return;
                }
                const data = await res.json();

                // Bunyikan lonceng lembut jika ada pesanan baru masuk ke antrean
                const currentIds = new Set((data.queued || []).map((o) => o.id));
                let hasNewOrder = false;
                for (const id of currentIds) {
                    if (!prevQueuedIdsRef.current.has(id)) {
                        hasNewOrder = true;
                        break;
                    }
                }
                prevQueuedIdsRef.current = currentIds;

                if (hasNewOrder && soundEnabled && silent) {
                    playNotificationChime();
                }

                setBoard(data);
            } catch {
                if (!silent) {
                    kasirToast.fire({
                        icon: 'error',
                        iconColor: '#DC2626',
                        title: 'Gagal memuat antrean dapur. Periksa koneksi internet Anda.',
                    });
                }
            } finally {
                if (!silent) {
                    setRefreshing(false);
                }
            }
        },
        [categoryId, soundEnabled],
    );

    useEffect(() => {
        if (!autoRefresh) {
            return;
        }
        const timer = setInterval(() => {
            fetchQueue(categoryId, true);
        }, 5000);
        return () => clearInterval(timer);
    }, [autoRefresh, categoryId, fetchQueue]);

    const handleCategoryChange = (nextCategory) => {
        setCategoryId(nextCategory);
        fetchQueue(nextCategory, false);
    };

    const handleChangeStatus = async (transactionId, nextStatus) => {
        setBusyId(transactionId);
        try {
            const res = await fetch(`/kds/${transactionId}/status`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                credentials: 'same-origin',
                body: JSON.stringify({
                    kitchen_status: nextStatus,
                    category_id: categoryId,
                }),
            });
            const data = await res.json();
            if (res.ok && data.board) {
                setBoard(data.board);
                prevQueuedIdsRef.current = new Set((data.board.queued || []).map((o) => o.id));
            } else {
                kasirToast.fire({
                    icon: 'error',
                    iconColor: '#DC2626',
                    title: data.message || 'Gagal memperbarui status pesanan.',
                });
            }
        } catch {
            kasirToast.fire({
                icon: 'error',
                iconColor: '#DC2626',
                title: 'Gagal memperbarui status pesanan. Coba lagi.',
            });
        } finally {
            setBusyId(null);
        }
    };

    const counts = board.counts || { queued: 0, preparing: 0, ready: 0, served_today: 0 };

    const columns = [
        {
            key: 'queued',
            label: 'Menunggu Dibuat',
            count: counts.queued,
            icon: Clock,
            badgeClass: 'bg-[#FEF3C7] text-[#B45309]',
            orders: board.queued || [],
            emptyText: 'Belum ada pesanan baru di antrean.',
        },
        {
            key: 'preparing',
            label: 'Sedang Dibuat',
            count: counts.preparing,
            icon: Flame,
            badgeClass: 'bg-[#FFEDD5] text-[#C2410C]',
            orders: board.preparing || [],
            emptyText: 'Belum ada pesanan yang sedang diracik.',
        },
        {
            key: 'ready',
            label: 'Siap Saji',
            count: counts.ready,
            icon: CheckCircle2,
            badgeClass: 'bg-[#DCFCE7] text-[#15803D]',
            orders: board.ready || [],
            emptyText: 'Belum ada pesanan yang menunggu diambil.',
        },
    ];

    return (
        <AppLayout
            title="Kitchen Display (KDS)"
            breadcrumbLabel="Kitchen Display (KDS)"
            subtitle={`Antrean dapur hari ini · Diperbarui ${board.updated_at_label || '-'}`}
            headerActions={
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setSoundEnabled((v) => !v)}
                        className={`compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border px-3 text-[12.5px] font-bold transition ${
                            soundEnabled
                                ? 'border-[#DFCBB5] bg-[#FAF1E6] text-[#6F451E]'
                                : 'border-[#E5D9CA] bg-white text-[#856D5B]'
                        }`}
                    >
                        {soundEnabled ? (
                            <Bell className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                        ) : (
                            <BellOff className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span className="hidden sm:inline">{soundEnabled ? 'Suara Aktif' : 'Suara Mati'}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setAutoRefresh((v) => !v)}
                        className={`compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border px-3 text-[12.5px] font-bold transition ${
                            autoRefresh
                                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                                : 'border-[#E5D9CA] bg-white text-[#856D5B]'
                        }`}
                    >
                        <span
                            className={`h-2 w-2 rounded-full ${autoRefresh ? 'bg-[#16A34A]' : 'bg-[#A89686]'}`}
                            aria-hidden="true"
                        />
                        <span>{autoRefresh ? 'Otomatis 5 dtk' : 'Manual'}</span>
                    </button>

                    <button
                        type="button"
                        disabled={refreshing}
                        onClick={() => fetchQueue(categoryId, false)}
                        className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-3.5 text-[12.5px] font-extrabold text-white transition hover:bg-[#70461E] disabled:opacity-60"
                    >
                        <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
                        <span>Muat Ulang</span>
                    </button>
                </div>
            }
        >
            <Head title="Kitchen Display (KDS)" />

            <div className="space-y-5">
                {/* Bar Filter Kategori & Ringkasan Selesai */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D9CA] bg-white px-4 py-3 shadow-2xs">
                    <div className="flex flex-wrap items-center gap-2">
                        <label htmlFor="kds-category" className="text-[12px] font-extrabold text-[#6E5644]">
                            Stasiun / Kategori:
                        </label>
                        <select
                            id="kds-category"
                            value={categoryId}
                            onChange={(e) => handleCategoryChange(e.target.value)}
                            className="h-[38px] rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[12.5px] font-bold text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                        >
                            <option value="all">Semua Kategori Menu</option>
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowServed((v) => !v)}
                        className="compact-control inline-flex h-[38px] items-center gap-2 rounded-xl border border-[#E5D9CA] bg-[#FCF9F5] px-3.5 text-[12.5px] font-bold text-[#4A3222] transition hover:border-[#8B5A2B]"
                    >
                        <Coffee className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                        <span className="tabular-nums">
                            {showServed ? 'Sembunyikan' : 'Lihat'} Selesai Hari Ini ({counts.served_today})
                        </span>
                    </button>
                </div>

                {/* Tab Pilihan Kolom Khusus Mobile */}
                <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#EFE6DC] p-1 lg:hidden">
                    {columns.map((col) => (
                        <button
                            key={col.key}
                            type="button"
                            onClick={() => setMobileTab(col.key)}
                            className={`compact-control flex h-[42px] items-center justify-center gap-1.5 rounded-xl text-[12px] font-extrabold transition ${
                                mobileTab === col.key
                                    ? 'bg-[#8B5A2B] text-white shadow-2xs'
                                    : 'text-[#4A3222]'
                            }`}
                        >
                            <span>{col.key === 'queued' ? 'Antre' : col.key === 'preparing' ? 'Dibuat' : 'Siap'}</span>
                            <span
                                className={`rounded-full px-1.5 py-0.5 text-[10.5px] tabular-nums ${
                                    mobileTab === col.key
                                        ? 'bg-white/20 text-white'
                                        : 'bg-white text-[#6F451E]'
                                }`}
                            >
                                {col.count}
                            </span>
                        </button>
                    ))}
                </div>

                {/* Papan 3 Kolom KDS (Desktop) / 1 Kolom Aktif (Mobile) */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:items-start">
                    {columns.map((col) => {
                        const Icon = col.icon;
                        const visibleOnMobile = mobileTab === col.key;
                        return (
                            <section
                                key={col.key}
                                className={`rounded-2xl border border-[#E5D9CA] bg-[#FAF6F1] p-3.5 ${
                                    visibleOnMobile ? 'block' : 'hidden lg:block'
                                }`}
                            >
                                <div className="mb-3 flex items-center justify-between px-1">
                                    <div className="flex items-center gap-2">
                                        <Icon className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                        <h2 className="text-[14px] font-extrabold text-[#1A110B]">{col.label}</h2>
                                    </div>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-extrabold tabular-nums ${col.badgeClass}`}
                                    >
                                        {col.count}
                                    </span>
                                </div>

                                {col.orders.length === 0 ? (
                                    <div className="rounded-xl border border-dashed border-[#DFD0BE] bg-white/70 px-4 py-10 text-center text-[12.5px] font-semibold text-[#856D5B]">
                                        {col.emptyText}
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {col.orders.map((order) => (
                                            <KdsOrderCard
                                                key={order.id}
                                                order={order}
                                                busyId={busyId}
                                                onChangeStatus={handleChangeStatus}
                                            />
                                        ))}
                                    </div>
                                )}
                            </section>
                        );
                    })}
                </div>

                {/* Riwayat Pesanan Selesai Hari Ini (Opsional, untuk Undo cepat) */}
                {showServed && (
                    <section className="rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs">
                        <div className="mb-3 flex items-center justify-between">
                            <div>
                                <h3 className="text-[15px] font-extrabold text-[#1A110B]">
                                    Baru Selesai Hari Ini (12 Terbaru)
                                </h3>
                                <p className="text-[12px] text-[#7A6250]">
                                    Tekan tombol kembalikan jika ada pesanan yang tidak sengaja ditandai selesai.
                                </p>
                            </div>
                        </div>

                        {(board.served || []).length === 0 ? (
                            <p className="py-6 text-center text-[13px] font-semibold text-[#856D5B]">
                                Belum ada pesanan yang selesai hari ini.
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                                {(board.served || []).map((order) => (
                                    <KdsOrderCard
                                        key={order.id}
                                        order={order}
                                        busyId={busyId}
                                        onChangeStatus={handleChangeStatus}
                                    />
                                ))}
                            </div>
                        )}
                    </section>
                )}
            </div>
        </AppLayout>
    );
}
