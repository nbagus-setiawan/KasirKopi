import { useMemo, useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import {
    BookOpen,
    CheckCircle2,
    ChevronDown,
    Clock,
    HelpCircle,
    Mail,
    MessageSquarePlus,
    Search,
    Send,
} from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';

const FEEDBACK_CATEGORIES = [
    { key: 'pertanyaan', label: 'Pertanyaan' },
    { key: 'kendala', label: 'Kendala' },
    { key: 'saran_fitur', label: 'Saran Fitur' },
    { key: 'langganan', label: 'Paket' },
];

export default function HelpCenterIndex({ faqs = [], recentFeedbacks = [] }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTopic, setSelectedTopic] = useState('Semua');
    const [openFaqId, setOpenFaqId] = useState(faqs[0]?.id || null);

    const feedbackForm = useForm({
        category: 'pertanyaan',
        subject: '',
        message: '',
        contact_phone: '',
    });

    const topics = useMemo(() => {
        const unique = Array.from(new Set(faqs.map((item) => item.topic)));
        return ['Semua', ...unique];
    }, [faqs]);

    const filteredFaqs = useMemo(() => {
        const keyword = searchQuery.trim().toLowerCase();
        return faqs.filter((item) => {
            const matchTopic = selectedTopic === 'Semua' || item.topic === selectedTopic;
            const matchSearch =
                keyword === '' ||
                item.question.toLowerCase().includes(keyword) ||
                item.answer.toLowerCase().includes(keyword) ||
                item.topic.toLowerCase().includes(keyword);
            return matchTopic && matchSearch;
        });
    }, [faqs, selectedTopic, searchQuery]);

    const handleSubmitFeedback = (e) => {
        e.preventDefault();
        feedbackForm.post('/bantuan/masukan', {
            preserveScroll: true,
            onSuccess: () => {
                feedbackForm.reset('subject', 'message');
            },
        });
    };

    return (
        <AppLayout
            title="Pusat Bantuan"
            breadcrumbLabel="Pusat Bantuan"
            subtitle="Temukan jawaban cepat seputar operasional KasirKopi atau kirim masukan langsung ke tim kami"
        >
            <Head title="Pusat Bantuan" />

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                {/* KOLOM KIRI (7/12): PENCARIAN + DAFTAR FAQ INTERAKTIF */}
                <div className="space-y-4 xl:col-span-7">
                    <section className="rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs">
                        <div className="flex items-center gap-2.5">
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#EEDCC7] bg-[#FAF1E6] text-[#8B5A2B]">
                                <BookOpen className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div>
                                <h2 className="text-[15.5px] font-extrabold text-[#1A110B]">
                                    Pertanyaan yang Sering Diajukan (FAQ)
                                </h2>
                                <p className="text-[12px] font-medium text-[#7A6250]">
                                    Panduan ringkas untuk pemilik kafe dan kasir baru
                                </p>
                            </div>
                        </div>

                        {/* Pencarian FAQ */}
                        <div className="relative mt-4">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E7663]"
                                aria-hidden="true"
                            />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari topik: struk, kasbon, impor menu, shift kasir, void..."
                                className="h-[44px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] pr-4 pl-10 text-[13px] font-semibold text-[#1A110B] placeholder:font-normal placeholder:text-[#A38E7C] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                            />
                        </div>

                        {/* Chip Topik */}
                        <div className="mt-3 flex flex-wrap gap-1.5">
                            {topics.map((topic) => {
                                const active = selectedTopic === topic;
                                return (
                                    <button
                                        key={topic}
                                        type="button"
                                        onClick={() => setSelectedTopic(topic)}
                                        className={`compact-control rounded-xl border px-3 py-1.5 text-[12px] font-bold transition ${
                                            active
                                                ? 'border-[#8B5A2B] bg-[#8B5A2B] text-white shadow-2xs'
                                                : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433] hover:border-[#C7A27E] hover:bg-[#FAF1E6]'
                                        }`}
                                    >
                                        {topic}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Daftar Accordion FAQ */}
                        <div className="mt-4 divide-y divide-[#F0E7DC] rounded-xl border border-[#EFE6DC]">
                            {filteredFaqs.length === 0 ? (
                                <div className="px-5 py-10 text-center">
                                    <HelpCircle
                                        className="mx-auto h-7 w-7 text-[#B09782]"
                                        aria-hidden="true"
                                    />
                                    <div className="mt-2 text-[13.5px] font-extrabold text-[#1A110B]">
                                        Topik tidak ditemukan
                                    </div>
                                    <p className="mt-1 text-[12.5px] text-[#7A6250]">
                                        Coba kata kunci lain atau kirim pertanyaan langsung melalui formulir di samping.
                                    </p>
                                </div>
                            ) : (
                                filteredFaqs.map((item) => {
                                    const expanded = openFaqId === item.id;
                                    return (
                                        <div key={item.id} className="bg-white">
                                            <button
                                                type="button"
                                                onClick={() => setOpenFaqId(expanded ? null : item.id)}
                                                aria-expanded={expanded}
                                                className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-[#FCF9F5]"
                                            >
                                                <div className="min-w-0">
                                                    <span className="inline-block rounded-md bg-[#FAF1E6] px-2 py-0.5 text-[10.5px] font-extrabold text-[#8B5A2B]">
                                                        {item.topic}
                                                    </span>
                                                    <div className="mt-1 text-[13.5px] font-extrabold text-[#1A110B]">
                                                        {item.question}
                                                    </div>
                                                </div>
                                                <ChevronDown
                                                    className={`mt-1 h-4 w-4 shrink-0 text-[#8B7564] transition-transform duration-150 ${
                                                        expanded ? 'rotate-180 text-[#8B5A2B]' : 'rotate-0'
                                                    }`}
                                                    aria-hidden="true"
                                                />
                                            </button>

                                            {expanded && (
                                                <div className="border-t border-[#F4EDE4] bg-[#FCF9F5] px-4 py-3.5 text-[13px] leading-relaxed text-[#4A3222]">
                                                    {item.answer}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </section>
                </div>

                {/* KOLOM KANAN (5/12): FORMULIR KIRIM MASUKAN + RIWAYAT TERBARU */}
                <div className="space-y-5 xl:col-span-5">
                    <section className="rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs">
                        <div className="flex items-center gap-2.5 border-b border-[#EFE6DC] pb-4">
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8B5A2B] text-white">
                                <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div>
                                <h2 className="text-[15.5px] font-extrabold text-[#1A110B]">
                                    Kirim Masukan &amp; Pertanyaan
                                </h2>
                                <p className="text-[12px] font-medium text-[#7A6250]">
                                    Diteruskan otomatis ke email tim dukungan KasirKopi
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmitFeedback} className="mt-4 space-y-4">
                            {/* Kategori Pesan */}
                            <div>
                                <div className="mb-1.5 text-[12.5px] font-bold text-[#3C2B20]">Kategori Pesan</div>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {FEEDBACK_CATEGORIES.map((cat) => {
                                        const active = feedbackForm.data.category === cat.key;
                                        return (
                                            <button
                                                key={cat.key}
                                                type="button"
                                                onClick={() => feedbackForm.setData('category', cat.key)}
                                                className={`compact-control rounded-xl border px-2.5 py-2 text-[12px] font-bold transition ${
                                                    active
                                                        ? 'border-[#8B5A2B] bg-[#FAF1E6] text-[#8B5A2B] ring-1 ring-[#8B5A2B]'
                                                        : 'border-[#E5D9CA] bg-[#FCF9F5] text-[#5C4433] hover:bg-white'
                                                }`}
                                            >
                                                {cat.label}
                                            </button>
                                        );
                                    })}
                                </div>
                                {feedbackForm.errors.category && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">
                                        {feedbackForm.errors.category}
                                    </p>
                                )}
                            </div>

                            {/* Judul */}
                            <div>
                                <label
                                    htmlFor="help_subject"
                                    className="block text-[12.5px] font-bold text-[#3C2B20]"
                                >
                                    Judul Singkat
                                </label>
                                <input
                                    id="help_subject"
                                    type="text"
                                    maxLength={140}
                                    value={feedbackForm.data.subject}
                                    onChange={(e) => feedbackForm.setData('subject', e.target.value)}
                                    placeholder="Contoh: Saran tambahan ukuran gelas di menu kasir"
                                    className="mt-1.5 h-[44px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3.5 text-[13px] font-semibold text-[#1A110B] placeholder:font-normal placeholder:text-[#A38E7C] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                />
                                {feedbackForm.errors.subject && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">
                                        {feedbackForm.errors.subject}
                                    </p>
                                )}
                            </div>

                            {/* Isi Pesan */}
                            <div>
                                <label
                                    htmlFor="help_message"
                                    className="block text-[12.5px] font-bold text-[#3C2B20]"
                                >
                                    Detail Pesan atau Masukan
                                </label>
                                <textarea
                                    id="help_message"
                                    rows={4}
                                    maxLength={2000}
                                    value={feedbackForm.data.message}
                                    onChange={(e) => feedbackForm.setData('message', e.target.value)}
                                    placeholder="Tuliskan pertanyaan, kendala yang dialami, atau ide fitur yang Anda harapkan..."
                                    className="mt-1.5 w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3.5 py-2.5 text-[13px] font-medium text-[#1A110B] placeholder:text-[#A38E7C] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                />
                                {feedbackForm.errors.message && (
                                    <p className="mt-1 text-[12px] font-semibold text-[#B91C1C]">
                                        {feedbackForm.errors.message}
                                    </p>
                                )}
                            </div>

                            {/* Kontak Opsional */}
                            <div>
                                <label
                                    htmlFor="help_phone"
                                    className="block text-[12.5px] font-bold text-[#3C2B20]"
                                >
                                    Nomor WhatsApp / Telepon{' '}
                                    <span className="font-medium text-[#8E7663]">(Opsional)</span>
                                </label>
                                <input
                                    id="help_phone"
                                    type="text"
                                    maxLength={30}
                                    value={feedbackForm.data.contact_phone}
                                    onChange={(e) => feedbackForm.setData('contact_phone', e.target.value)}
                                    placeholder="Contoh: 0812-xxxx-xxxx agar mudah dihubungi balik"
                                    className="mt-1.5 h-[42px] w-full rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] px-3.5 text-[13px] font-semibold text-[#1A110B] placeholder:font-normal placeholder:text-[#A38E7C] focus:border-[#8B5A2B] focus:bg-white focus:outline-none"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={feedbackForm.processing}
                                className="touch-target inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#8B5A2B] px-5 text-[13.5px] font-extrabold text-white shadow-sm transition hover:bg-[#734821] disabled:opacity-50"
                            >
                                <Send className="h-4 w-4" aria-hidden="true" />
                                <span>{feedbackForm.processing ? 'Mengirim Pesan...' : 'Kirim Masukan Sekarang'}</span>
                            </button>

                            <div className="flex items-start gap-2 rounded-xl border border-[#EEDCC7] bg-[#FAF6F0] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[#6E5644]">
                                <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                                <span>
                                    Setiap masukan tercatat di riwayat dan diteruskan otomatis ke email tim KasirKopi.
                                </span>
                            </div>
                        </form>
                    </section>

                    {/* Riwayat 5 Masukan Terbaru */}
                    {recentFeedbacks.length > 0 && (
                        <section className="rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs">
                            <div className="mb-3 flex items-center justify-between gap-2">
                                <h3 className="text-[14px] font-extrabold text-[#1A110B]">
                                    Masukan Terakhir Dikirim
                                </h3>
                                <span className="text-[11.5px] font-bold text-[#7A6250]">5 Terbaru</span>
                            </div>

                            <div className="space-y-2.5">
                                {recentFeedbacks.map((item) => (
                                    <div
                                        key={item.id}
                                        className="rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-3.5"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="rounded-md bg-[#FAF1E6] px-2 py-0.5 text-[10.5px] font-extrabold text-[#8B5A2B]">
                                                {item.category_label}
                                            </span>
                                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#15803D]">
                                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                                <span>Terkirim</span>
                                            </span>
                                        </div>
                                        <div className="mt-1.5 text-[13px] font-extrabold text-[#1A110B]">
                                            {item.subject}
                                        </div>
                                        <p className="mt-1 line-clamp-2 text-[12px] text-[#6E5644]">{item.message}</p>
                                        <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-[#8E7663] tabular-nums">
                                            <Clock className="h-3 w-3" aria-hidden="true" />
                                            <span>
                                                {item.sender_name} · {item.created_at_label}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
