import { useCallback, useEffect, useRef, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    Clock,
    Headset,
    MessageSquare,
    Plus,
    RefreshCw,
    Send,
    ShieldCheck,
    X,
} from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { kasirToast } from '../../../utils/swal';

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

export default function OwnerChatIndex({ threads: initialThreads = [], activeDetail: initialDetail = null, isPriorityPlan }) {
    const [threads, setThreads] = useState(initialThreads);
    const [activeDetail, setActiveDetail] = useState(initialDetail);
    const [mobileShowChat, setMobileShowChat] = useState(Boolean(initialDetail));
    const [replyBody, setReplyBody] = useState('');
    const [sendingReply, setSendingReply] = useState(false);
    const [loadingThread, setLoadingThread] = useState(false);
    const [newModalOpen, setNewModalOpen] = useState(false);

    const messagesEndRef = useRef(null);

    const newThreadForm = useForm({
        subject: '',
        body: '',
    });

    useEffect(() => {
        setThreads(initialThreads);
        setActiveDetail(initialDetail);
    }, [initialThreads, initialDetail]);

    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [activeDetail?.messages?.length]);

    const activeThreadId = activeDetail?.thread?.id || null;

    const loadThreadMessages = useCallback(async (threadId, silent = false) => {
        if (!threadId) {
            return;
        }
        if (!silent) {
            setLoadingThread(true);
        }
        try {
            const res = await fetch(`/chat-admin/${threadId}/pesan`, {
                headers: { Accept: 'application/json' },
                credentials: 'same-origin',
            });
            if (!res.ok) {
                return;
            }
            const data = await res.json();
            if (data.thread) {
                setActiveDetail({ thread: data.thread, messages: data.messages || [] });
            }
            if (Array.isArray(data.threads)) {
                setThreads(data.threads);
            }
        } catch {
            if (!silent) {
                kasirToast.fire({
                    icon: 'error',
                    iconColor: '#DC2626',
                    title: 'Gagal memuat percakapan. Periksa koneksi internet Anda.',
                });
            }
        } finally {
            if (!silent) {
                setLoadingThread(false);
            }
        }
    }, []);

    // Live polling setiap 5 detik untuk balasan baru dari Admin
    useEffect(() => {
        if (!activeThreadId) {
            return;
        }
        const timer = setInterval(() => {
            loadThreadMessages(activeThreadId, true);
        }, 5000);
        return () => clearInterval(timer);
    }, [activeThreadId, loadThreadMessages]);

    const handleSelectThread = (thread) => {
        setMobileShowChat(true);
        loadThreadMessages(thread.id, false);
    };

    const handleSendReply = async (e) => {
        e.preventDefault();
        const trimmed = replyBody.trim();
        if (!trimmed || !activeThreadId || sendingReply) {
            return;
        }

        setSendingReply(true);
        try {
            const res = await fetch(`/chat-admin/${activeThreadId}/pesan`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                credentials: 'same-origin',
                body: JSON.stringify({ body: trimmed }),
            });
            const data = await res.json();
            if (res.ok && data.thread) {
                setActiveDetail({ thread: data.thread, messages: data.messages || [] });
                if (Array.isArray(data.threads)) {
                    setThreads(data.threads);
                }
                setReplyBody('');
            } else {
                const msg =
                    (data.errors ? Object.values(data.errors).flat()[0] : null) ||
                    data.message ||
                    'Gagal mengirim pesan.';
                kasirToast.fire({ icon: 'error', iconColor: '#DC2626', title: msg });
            }
        } catch {
            kasirToast.fire({
                icon: 'error',
                iconColor: '#DC2626',
                title: 'Gagal mengirim pesan. Periksa koneksi internet Anda.',
            });
        } finally {
            setSendingReply(false);
        }
    };

    const handleCreateThread = (e) => {
        e.preventDefault();
        newThreadForm.post('/chat-admin', {
            onSuccess: () => {
                setNewModalOpen(false);
                newThreadForm.reset();
                setMobileShowChat(true);
            },
        });
    };

    const handleToggleStatus = () => {
        if (!activeDetail?.thread) {
            return;
        }
        const nextStatus = activeDetail.thread.status === 'resolved' ? 'open' : 'resolved';
        router.patch(
            `/chat-admin/${activeDetail.thread.id}/status`,
            { status: nextStatus },
            { preserveScroll: true },
        );
    };

    return (
        <AppLayout
            title="Chat dengan Admin"
            breadcrumbLabel="Chat dengan Admin"
            subtitle={
                isPriorityPlan
                    ? 'Layanan dukungan Prioritas Paket Bisnis langsung bersama tim Admin KasirKopi.'
                    : 'Ruang obrolan langsung antara Pemilik Outlet dengan tim Admin KasirKopi.'
            }
            headerActions={
                <button
                    type="button"
                    onClick={() => {
                        newThreadForm.clearErrors();
                        setNewModalOpen(true);
                    }}
                    className="compact-control inline-flex h-[42px] items-center gap-2 rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-4 text-[13px] font-extrabold text-white shadow-sm transition hover:from-[#8B5A2B] hover:to-[#6F451E]"
                >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Percakapan Baru</span>
                </button>
            }
        >
            <Head title="Chat dengan Admin" />

            <div className="space-y-4">
                {isPriorityPlan && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E6D0B3] bg-[#FCF7EE] px-4 py-3 text-[12.5px] font-semibold text-[#6F451E]">
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                            <span>
                                Outlet Anda menggunakan <strong>Paket Bisnis</strong> — pesan Anda otomatis ditandai{' '}
                                <strong>Prioritas</strong> di antrean Admin.
                            </span>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs lg:h-[620px] lg:grid-cols-12">
                    {/* Kolom Kiri: Daftar Percakapan */}
                    <aside
                        className={`flex flex-col border-b border-[#EFE6DC] lg:col-span-4 lg:border-r lg:border-b-0 ${
                            mobileShowChat ? 'hidden lg:flex' : 'flex'
                        }`}
                    >
                        <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FCF9F5] px-4 py-3.5">
                            <div className="flex items-center gap-2">
                                <MessageSquare className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                <h2 className="text-[14px] font-extrabold text-[#1A110B]">
                                    Daftar Percakapan ({threads.length})
                                </h2>
                            </div>
                        </div>

                        <div className="sidebar-scroll flex-1 divide-y divide-[#F3EAE0] overflow-y-auto">
                            {threads.length === 0 ? (
                                <div className="px-5 py-12 text-center">
                                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FAF1E6] text-[#8B5A2B]">
                                        <Headset className="h-5 w-5" aria-hidden="true" />
                                    </div>
                                    <p className="mt-3 text-[13.5px] font-extrabold text-[#1A110B]">
                                        Belum ada percakapan
                                    </p>
                                    <p className="mt-1 text-[12px] text-[#7A6250]">
                                        Kirim pesan baru jika butuh bantuan pengaturan outlet atau kendala operasional.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setNewModalOpen(true)}
                                        className="compact-control mt-4 inline-flex h-[38px] items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-extrabold text-white hover:bg-[#70461E]"
                                    >
                                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Mulai Chat</span>
                                    </button>
                                </div>
                            ) : (
                                threads.map((t) => {
                                    const active = t.id === activeThreadId;
                                    return (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => handleSelectThread(t)}
                                            className={`w-full px-4 py-3.5 text-left transition ${
                                                active ? 'bg-[#FAF1E6]' : 'hover:bg-[#FCF9F5]'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        {t.is_priority && (
                                                            <span className="rounded-md bg-[#8B5A2B] px-1.5 py-0.5 text-[10px] font-extrabold text-white uppercase">
                                                                Prioritas
                                                            </span>
                                                        )}
                                                        <span
                                                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                                                                t.status === 'resolved'
                                                                    ? 'bg-[#DCFCE7] text-[#15803D]'
                                                                    : 'bg-[#FEF3C7] text-[#B45309]'
                                                            }`}
                                                        >
                                                            {t.status === 'resolved' ? 'Selesai' : 'Aktif'}
                                                        </span>
                                                    </div>
                                                    <div className="mt-1 truncate text-[13.5px] font-extrabold text-[#1A110B]">
                                                        {t.subject}
                                                    </div>
                                                    <p className="mt-0.5 truncate text-[12px] text-[#7A6250]">
                                                        {t.last_message_preview}
                                                    </p>
                                                </div>

                                                <div className="shrink-0 text-right">
                                                    <div className="text-[10.5px] font-semibold text-[#856D5B] tabular-nums">
                                                        {t.last_message_at_label}
                                                    </div>
                                                    {t.unread_admin_count > 0 && (
                                                        <span className="mt-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#15803D] px-1.5 text-[10.5px] font-extrabold text-white tabular-nums">
                                                            {t.unread_admin_count}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </aside>

                    {/* Kolom Kanan: Ruang Obrolan */}
                    <section
                        className={`flex flex-col bg-[#FCF9F5] lg:col-span-8 ${
                            mobileShowChat ? 'flex' : 'hidden lg:flex'
                        }`}
                    >
                        {!activeDetail ? (
                            <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#8B5A2B] shadow-2xs">
                                    <Headset className="h-7 w-7" aria-hidden="true" />
                                </div>
                                <h3 className="mt-4 text-[16px] font-extrabold text-[#1A110B]">
                                    Pilih atau Buat Percakapan Baru
                                </h3>
                                <p className="mt-1 max-w-[360px] text-[13px] leading-relaxed text-[#7A6250]">
                                    Tim Admin KasirKopi siap membantu pertanyaan seputar langganan, printer struk, atau
                                    operasional kedai Anda.
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Header Percakapan Aktif */}
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6DC] bg-white px-4 py-3.5 sm:px-5">
                                    <div className="flex min-w-0 items-center gap-2.5">
                                        <button
                                            type="button"
                                            onClick={() => setMobileShowChat(false)}
                                            className="compact-control flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] text-[#4A3222] lg:hidden"
                                            aria-label="Kembali ke daftar"
                                        >
                                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <h3 className="truncate text-[15px] font-extrabold text-[#1A110B]">
                                                    {activeDetail.thread.subject}
                                                </h3>
                                                {activeDetail.thread.is_priority && (
                                                    <span className="shrink-0 rounded-full bg-[#FAF1E6] px-2 py-0.5 text-[10.5px] font-extrabold text-[#8B5A2B]">
                                                        Prioritas
                                                    </span>
                                                )}
                                            </div>
                                            <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] font-semibold text-[#7A6250]">
                                                {activeDetail.thread.status === 'resolved' ? (
                                                    <>
                                                        <CheckCircle2
                                                            className="h-3.5 w-3.5 text-[#15803D]"
                                                            aria-hidden="true"
                                                        />
                                                        <span className="text-[#15803D]">Selesai</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Clock className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
                                                        <span>Menunggu / Dalam Penanganan</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => loadThreadMessages(activeDetail.thread.id, false)}
                                            className="compact-control flex h-9 w-9 items-center justify-center rounded-xl border border-[#DFD1C2] bg-white text-[#5C4332] hover:border-[#8B5A2B]"
                                            aria-label="Muat ulang pesan"
                                        >
                                            <RefreshCw
                                                className={`h-4 w-4 ${loadingThread ? 'animate-spin' : ''}`}
                                                aria-hidden="true"
                                            />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleToggleStatus}
                                            className={`compact-control h-9 rounded-xl border px-3 text-[12px] font-bold transition ${
                                                activeDetail.thread.status === 'resolved'
                                                    ? 'border-[#DFD1C2] bg-white text-[#4A3222] hover:border-[#8B5A2B]'
                                                    : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7]'
                                            }`}
                                        >
                                            {activeDetail.thread.status === 'resolved'
                                                ? 'Buka Kembali'
                                                : 'Tandai Selesai'}
                                        </button>
                                    </div>
                                </div>

                                {/* Daftar Balon Pesan */}
                                <div className="sidebar-scroll min-h-[300px] flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
                                    {(activeDetail.messages || []).map((msg) => {
                                        const isOwner = msg.sender_type === 'owner';
                                        return (
                                            <div
                                                key={msg.id}
                                                className={`flex flex-col ${isOwner ? 'items-end' : 'items-start'}`}
                                            >
                                                <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[#7A6250]">
                                                    <span>{isOwner ? msg.sender_name : `Admin · ${msg.sender_name}`}</span>
                                                    <span className="text-[#C7B4A0]">·</span>
                                                    <span className="tabular-nums">{msg.time_label}</span>
                                                </div>
                                                <div
                                                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-line shadow-2xs sm:max-w-[75%] ${
                                                        isOwner
                                                            ? 'rounded-tr-sm bg-[#8B5A2B] text-white'
                                                            : 'rounded-tl-sm border border-[#E5D9CA] bg-white text-[#1A110B]'
                                                    }`}
                                                >
                                                    {msg.body}
                                                </div>
                                            </div>
                                        );
                                    })}
                                    <div ref={messagesEndRef} />
                                </div>

                                {/* Kolom Balas Pesan */}
                                <form
                                    onSubmit={handleSendReply}
                                    className="border-t border-[#EFE6DC] bg-white p-3.5 sm:px-5"
                                >
                                    <div className="flex items-end gap-2">
                                        <textarea
                                            rows={2}
                                            value={replyBody}
                                            onChange={(e) => setReplyBody(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && !e.shiftKey) {
                                                    e.preventDefault();
                                                    handleSendReply(e);
                                                }
                                            }}
                                            placeholder="Tulis balasan untuk Admin KasirKopi... (Enter untuk kirim)"
                                            className="min-h-[44px] flex-1 resize-none rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3.5 py-2.5 text-[13px] font-medium text-[#1A110B] placeholder-[#9A8472] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                        />
                                        <button
                                            type="submit"
                                            disabled={!replyBody.trim() || sendingReply}
                                            className="compact-control flex h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 text-[13px] font-extrabold text-white transition hover:bg-[#70461E] disabled:opacity-50"
                                        >
                                            <Send className="h-4 w-4" aria-hidden="true" />
                                            <span>{sendingReply ? 'Kirim...' : 'Kirim'}</span>
                                        </button>
                                    </div>
                                </form>
                            </>
                        )}
                    </section>
                </div>
            </div>

            {/* Modal Percakapan Baru */}
            {newModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
                    <div className="w-full max-w-[480px] overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xl">
                        <div className="flex items-center justify-between border-b border-[#EFE6DC] bg-[#FCF9F5] px-5 py-4">
                            <div>
                                <h2 className="text-[16px] font-extrabold text-[#1A110B]">Mulai Chat dengan Admin</h2>
                                <p className="text-[12px] text-[#7A6250]">
                                    Sampaikan kendala atau pertanyaan Anda secara langsung.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setNewModalOpen(false)}
                                className="compact-control flex h-8 w-8 items-center justify-center rounded-lg text-[#7A6250] hover:bg-[#EFE6DC]"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateThread} className="space-y-4 p-5">
                            <div>
                                <label className="mb-1 block text-[12px] font-bold text-[#3D271A]">
                                    Topik / Judul Pertanyaan
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={newThreadForm.data.subject}
                                    onChange={(e) => newThreadForm.setData('subject', e.target.value)}
                                    placeholder="Mis. Bantuan hubungkan printer thermal 58 mm"
                                    className="h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[13px] font-semibold text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                />
                                {newThreadForm.errors.subject && (
                                    <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">
                                        {newThreadForm.errors.subject}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-[12px] font-bold text-[#3D271A]">
                                    Detail Pesan
                                </label>
                                <textarea
                                    rows={4}
                                    required
                                    value={newThreadForm.data.body}
                                    onChange={(e) => newThreadForm.setData('body', e.target.value)}
                                    placeholder="Ceritakan kendala atau pertanyaan Anda dengan jelas..."
                                    className="w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3 py-2.5 text-[13px] font-medium text-[#1A110B] outline-none focus:border-[#8B5A2B] focus:bg-white"
                                />
                                {newThreadForm.errors.body && (
                                    <p className="mt-1 text-[11.5px] font-semibold text-[#DC2626]">
                                        {newThreadForm.errors.body}
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-2 border-t border-[#EFE6DC] pt-4">
                                <button
                                    type="button"
                                    onClick={() => setNewModalOpen(false)}
                                    className="compact-control h-[42px] rounded-xl border border-[#DFD1C2] bg-white px-4 text-[13px] font-bold text-[#4A3222]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={newThreadForm.processing}
                                    className="compact-control h-[42px] rounded-xl bg-gradient-to-b from-[#9A6535] to-[#7D4F25] px-5 text-[13px] font-extrabold text-white shadow-xs hover:from-[#8B5A2B] hover:to-[#6F451E] disabled:opacity-60"
                                >
                                    {newThreadForm.processing ? 'Mengirim...' : 'Kirim ke Admin'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
