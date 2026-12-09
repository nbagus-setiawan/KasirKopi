import { useMemo, useRef, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Coffee,
    Download,
    FileCode2,
    FileSpreadsheet,
    FileText,
    FolderPlus,
    RefreshCw,
    RotateCcw,
    Sparkles,
    Upload,
    UploadCloud,
    XCircle,
} from 'lucide-react';
import AppLayout from '../../../Layouts/AppLayout';
import { formatRupiah } from '../../../utils/format';
import { kasirSwal, kasirToast } from '../../../utils/swal';

const PREVIEW_PER_PAGE = 8;

const FILTER_TABS = [
    { key: 'all', label: 'Semua Baris' },
    { key: 'valid', label: 'Siap Impor' },
    { key: 'invalid', label: 'Perlu Diperbaiki' },
];

function getCsrfToken() {
    if (typeof document === 'undefined') {
        return '';
    }
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

export default function MenuImportPage({
    existingMenuCount = 0,
    existingCategoryCount = 0,
    maxRows = 500,
}) {
    const fileInputRef = useRef(null);
    const [dragOver, setDragOver] = useState(false);
    const [parsing, setParsing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [uploadError, setUploadError] = useState('');
    const [preview, setPreview] = useState(null);
    const [duplicateMode, setDuplicateMode] = useState('update');
    const [rowFilter, setRowFilter] = useState('all');
    const [page, setPage] = useState(1);

    const handleDownloadTemplate = (format) => {
        kasirToast.fire({
            icon: 'success',
            iconColor: '#15803D',
            title: `Mengunduh template ${format.toUpperCase()}...`,
        });
        window.location.href = `/menu/impor/template/${format}`;
    };

    const handleProcessFile = async (selectedFile) => {
        if (!selectedFile) {
            return;
        }

        const ext = selectedFile.name.split('.').pop()?.toLowerCase() || '';
        if (!['xlsx', 'csv', 'xml'].includes(ext)) {
            setUploadError('Format file harus berupa .xlsx, .csv, atau .xml.');
            return;
        }

        if (selectedFile.size > 5 * 1024 * 1024) {
            setUploadError('Ukuran file maksimal 5 MB.');
            return;
        }

        setUploadError('');
        setParsing(true);
        setPreview(null);
        setRowFilter('all');
        setPage(1);

        try {
            const formData = new FormData();
            formData.append('file', selectedFile);

            const response = await fetch('/menu/impor/pratinjau', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: formData,
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                const msg =
                    data?.errors?.file?.[0] ||
                    data?.message ||
                    'File belum bisa dibaca. Pastikan format kolom sesuai template lalu coba lagi.';
                setUploadError(msg);
                return;
            }

            setPreview(data);
        } catch {
            setUploadError('Gagal memeriksa file. Periksa koneksi internet Anda lalu coba lagi.');
        } finally {
            setParsing(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) {
            handleProcessFile(file);
        }
    };

    const validRowsToSave = useMemo(() => {
        if (!preview?.rows) {
            return [];
        }
        return preview.rows.filter((row) => {
            if (row.action === 'invalid') {
                return false;
            }
            if (duplicateMode === 'skip' && row.action === 'update') {
                return false;
            }
            return true;
        });
    }, [preview, duplicateMode]);

    const filteredRows = useMemo(() => {
        if (!preview?.rows) {
            return [];
        }
        return preview.rows.filter((row) => {
            if (rowFilter === 'valid') {
                return row.action !== 'invalid';
            }
            if (rowFilter === 'invalid') {
                return row.action === 'invalid';
            }
            return true;
        });
    }, [preview, rowFilter]);

    const lastPage = Math.max(1, Math.ceil(filteredRows.length / PREVIEW_PER_PAGE));
    const safePage = Math.min(page, lastPage);
    const paginatedRows = useMemo(() => {
        const start = (safePage - 1) * PREVIEW_PER_PAGE;
        return filteredRows.slice(start, start + PREVIEW_PER_PAGE);
    }, [filteredRows, safePage]);

    const handleConfirmImport = () => {
        if (validRowsToSave.length === 0 || saving) {
            return;
        }

        const newCount = validRowsToSave.filter((r) => r.action === 'create').length;
        const updateCount = validRowsToSave.filter((r) => r.action === 'update').length;

        const detailText =
            updateCount > 0 && newCount > 0
                ? `${newCount} menu baru akan ditambahkan dan ${updateCount} menu yang sudah ada akan diperbarui.`
                : updateCount > 0
                  ? `${updateCount} menu yang sudah ada akan diperbarui.`
                  : `${newCount} menu baru akan ditambahkan ke katalog outlet.`;

        kasirSwal
            .fire({
                icon: 'question',
                iconColor: '#8B5A2B',
                title: 'Simpan Hasil Impor Menu?',
                text: detailText,
                showCancelButton: true,
                confirmButtonText: 'Ya, Simpan Menu',
                cancelButtonText: 'Periksa Lagi',
            })
            .then((result) => {
                if (!result.isConfirmed) {
                    return;
                }

                setSaving(true);
                router.post(
                    '/menu/impor/simpan',
                    {
                        duplicate_mode: duplicateMode,
                        rows: validRowsToSave.map((r) => ({
                            category_name: r.category_name,
                            name: r.name,
                            price: r.price,
                            is_active: r.is_active,
                            track_stock: r.track_stock,
                            stock_qty: r.stock_qty,
                            low_stock_threshold: r.low_stock_threshold,
                        })),
                    },
                    {
                        onFinish: () => setSaving(false),
                        onError: () => {
                            kasirToast.fire({
                                icon: 'error',
                                iconColor: '#DC2626',
                                title: 'Sebagian data gagal disimpan. Periksa kembali file Anda.',
                            });
                        },
                    },
                );
            });
    };

    const handleReset = () => {
        setPreview(null);
        setUploadError('');
        setRowFilter('all');
        setPage(1);
    };

    return (
        <AppLayout
            title="Impor Menu"
            breadcrumbLabel="Impor Menu"
            subtitle="Tambahkan atau perbarui puluhan menu sekaligus dari file Excel (.xlsx), CSV, atau XML"
            headerActions={
                <Link
                    href="/menu"
                    className="compact-control inline-flex h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-white px-3.5 text-[12.5px] font-bold text-[#4A3222] shadow-2xs transition hover:border-[#C7A27E] hover:bg-[#FAF1E6]"
                >
                    <ArrowLeft className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                    <span>Kembali ke Menu</span>
                </Link>
            }
        >
            <Head title="Impor Menu" />

            <div className="space-y-5">
                {/* LANGKAH 1 & 2: TEMPLATE + ZONA UNGGAH */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {/* Kartu Template & Panduan (5 kolom) */}
                    <section className="flex flex-col justify-between rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs lg:col-span-5">
                        <div>
                            <span className="text-[11px] font-extrabold tracking-wider text-[#8B5A2B] uppercase">
                                Langkah 1 · Siapkan File
                            </span>
                            <h2 className="mt-0.5 text-[15.5px] font-extrabold text-[#1A110B]">
                                Unduh Template Contoh
                            </h2>
                            <p className="mt-1 text-[12.5px] leading-relaxed text-[#6E5644]">
                                Gunakan template agar urutan kolom langsung dikenali otomatis. Saat ini outlet Anda
                                memiliki <strong className="text-[#1A110B]">{existingMenuCount} menu</strong> di{' '}
                                <strong className="text-[#1A110B]">{existingCategoryCount} kategori</strong>.
                            </p>

                            <div className="mt-4 space-y-2">
                                <button
                                    type="button"
                                    onClick={() => handleDownloadTemplate('xlsx')}
                                    className="compact-control flex w-full items-center justify-between rounded-xl border border-[#E5D9CA] bg-[#FCF9F5] px-3.5 py-2.5 text-left transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6]"
                                >
                                    <span className="flex items-center gap-2.5">
                                        <FileSpreadsheet className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                                        <span className="text-[13px] font-bold text-[#1A110B]">
                                            Template Excel (.xlsx)
                                        </span>
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-[11.5px] font-extrabold text-[#8B5A2B]">
                                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Unduh</span>
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleDownloadTemplate('csv')}
                                    className="compact-control flex w-full items-center justify-between rounded-xl border border-[#E5D9CA] bg-[#FCF9F5] px-3.5 py-2.5 text-left transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6]"
                                >
                                    <span className="flex items-center gap-2.5">
                                        <FileText className="h-4 w-4 text-[#8B5A2B]" aria-hidden="true" />
                                        <span className="text-[13px] font-bold text-[#1A110B]">
                                            Template CSV (.csv)
                                        </span>
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-[11.5px] font-extrabold text-[#8B5A2B]">
                                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Unduh</span>
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleDownloadTemplate('xml')}
                                    className="compact-control flex w-full items-center justify-between rounded-xl border border-[#E5D9CA] bg-[#FCF9F5] px-3.5 py-2.5 text-left transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6]"
                                >
                                    <span className="flex items-center gap-2.5">
                                        <FileCode2 className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                                        <span className="text-[13px] font-bold text-[#1A110B]">
                                            Template XML (.xml)
                                        </span>
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-[11.5px] font-extrabold text-[#8B5A2B]">
                                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Unduh</span>
                                    </span>
                                </button>
                            </div>
                        </div>

                        <div className="mt-4 rounded-xl border border-[#EFE6DC] bg-[#FAF6F0] p-3.5 text-[12px] text-[#5C4433]">
                            <div className="font-extrabold text-[#3C2B20]">Aturan Singkat Kolom:</div>
                            <ul className="mt-1.5 list-disc space-y-1 pl-4">
                                <li>
                                    <strong>Wajib:</strong> Kategori, Nama Menu, Harga Jual (angka bulat Rupiah).
                                </li>
                                <li>
                                    <strong>Opsional:</strong> Status Aktif (Aktif/Nonaktif), Pantau Stok (Ya/Tidak),
                                    Sisa Stok, dan Batas Menipis.
                                </li>
                                <li>Kategori yang belum ada akan dibuat otomatis saat disimpan (maks. {maxRows} baris).</li>
                            </ul>
                        </div>
                    </section>

                    {/* Kartu Upload & Drag-Drop (7 kolom) */}
                    <section className="flex flex-col justify-between rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-2xs lg:col-span-7">
                        <div>
                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <span className="text-[11px] font-extrabold tracking-wider text-[#8B5A2B] uppercase">
                                        Langkah 2 · Unggah &amp; Periksa
                                    </span>
                                    <h2 className="mt-0.5 text-[15.5px] font-extrabold text-[#1A110B]">
                                        Unggah File Daftar Menu
                                    </h2>
                                </div>
                                {preview && (
                                    <button
                                        type="button"
                                        onClick={handleReset}
                                        className="compact-control inline-flex h-[34px] items-center gap-1.5 rounded-lg border border-[#DFD1C2] bg-[#FCF9F5] px-3 text-[12px] font-bold text-[#5C4433] transition hover:bg-[#FAF1E6]"
                                    >
                                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Ganti File</span>
                                    </button>
                                )}
                            </div>

                            <div
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setDragOver(true);
                                }}
                                onDragLeave={() => setDragOver(false)}
                                onDrop={handleDrop}
                                onClick={() => !parsing && fileInputRef.current?.click()}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        fileInputRef.current?.click();
                                    }
                                }}
                                className={`mt-4 flex min-h-[210px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                                    dragOver
                                        ? 'border-[#8B5A2B] bg-[#FAF1E6]'
                                        : 'border-[#DCCBB8] bg-[#FCF9F5] hover:border-[#8B5A2B] hover:bg-[#FAF6F0]'
                                }`}
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".xlsx,.csv,.xml"
                                    onChange={(e) => handleProcessFile(e.target.files?.[0])}
                                    className="hidden"
                                />

                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#EEDCC7] bg-white text-[#8B5A2B] shadow-2xs">
                                    {parsing ? (
                                        <RefreshCw className="h-6 w-6 animate-spin" aria-hidden="true" />
                                    ) : (
                                        <UploadCloud className="h-7 w-7" aria-hidden="true" />
                                    )}
                                </div>

                                <div className="mt-3.5 text-[14.5px] font-extrabold text-[#1A110B]">
                                    {parsing
                                        ? 'Sedang membaca dan memeriksa isi file...'
                                        : preview
                                          ? `File dimuat: ${preview.file_name}`
                                          : 'Tarik file ke sini atau klik untuk memilih'}
                                </div>
                                <p className="mt-1 max-w-[400px] text-[12.5px] text-[#6E5644]">
                                    Mendukung format <strong>Excel (.xlsx)</strong>, <strong>CSV (.csv)</strong>, dan{' '}
                                    <strong>XML (.xml)</strong> hingga 5 MB. Data tidak langsung disimpan sebelum Anda
                                    menyetujui pratinjau.
                                </p>

                                {!parsing && (
                                    <span className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#8B5A2B] px-4 py-2 text-[12.5px] font-bold text-white shadow-2xs">
                                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>{preview ? 'Pilih File Lain' : 'Pilih File dari Perangkat'}</span>
                                    </span>
                                )}
                            </div>

                            {uploadError && (
                                <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[12.5px] font-semibold text-[#B91C1C]">
                                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>{uploadError}</span>
                                </div>
                            )}
                        </div>

                        {preview && (
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-[12.5px] font-bold text-[#15803D]">
                                <span className="inline-flex items-center gap-2">
                                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>
                                        Pratinjau siap ({preview.file_format}) — {preview.summary.valid_count} dari{' '}
                                        {preview.summary.total_rows} baris valid.
                                    </span>
                                </span>
                                <span className="text-[11.5px] font-semibold">Gulir ke bawah untuk menyimpan</span>
                            </div>
                        )}
                    </section>
                </div>

                {/* LANGKAH 3: PRATINJAU HASIL PEMERIKSAAN & KONFIRMASI SIMPAN */}
                {preview && (
                    <section className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-2xs">
                        {/* Header & Ringkasan 4 Angka */}
                        <div className="border-b border-[#EFE6DC] bg-[#FCF8F2] p-5">
                            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                <div>
                                    <span className="text-[11px] font-extrabold tracking-wider text-[#8B5A2B] uppercase">
                                        Langkah 3 · Pratinjau &amp; Simpan
                                    </span>
                                    <h3 className="mt-0.5 text-[16px] font-extrabold text-[#1A110B]">
                                        Hasil Pemeriksaan File: {preview.file_name}
                                    </h3>
                                </div>

                                <button
                                    type="button"
                                    disabled={validRowsToSave.length === 0 || saving}
                                    onClick={handleConfirmImport}
                                    className="touch-target inline-flex h-[44px] items-center justify-center gap-2 rounded-xl bg-[#8B5A2B] px-5 text-[13.5px] font-extrabold text-white shadow-sm transition hover:bg-[#734821] disabled:cursor-not-allowed disabled:opacity-45"
                                >
                                    <Upload className="h-4 w-4" aria-hidden="true" />
                                    <span>
                                        {saving
                                            ? 'Menyimpan ke Katalog...'
                                            : `Simpan ${validRowsToSave.length} Menu Sekarang`}
                                    </span>
                                </button>
                            </div>

                            {/* 4 Kartu Ringkasan Pratinjau */}
                            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <div className="rounded-xl border border-[#E8DDD0] bg-white p-3.5">
                                    <div className="text-[11px] font-extrabold text-[#7A6250] uppercase">Total Baris</div>
                                    <div className="mt-1 text-[22px] font-extrabold text-[#1A110B] tabular-nums">
                                        {preview.summary.total_rows}
                                    </div>
                                </div>
                                <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5">
                                    <div className="text-[11px] font-extrabold text-[#15803D] uppercase">Menu Baru</div>
                                    <div className="mt-1 text-[22px] font-extrabold text-[#15803D] tabular-nums">
                                        {preview.summary.new_count}
                                    </div>
                                </div>
                                <div className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] p-3.5">
                                    <div className="text-[11px] font-extrabold text-[#0369A1] uppercase">
                                        Sudah Ada di Outlet
                                    </div>
                                    <div className="mt-1 text-[22px] font-extrabold text-[#0369A1] tabular-nums">
                                        {preview.summary.existing_count}
                                    </div>
                                </div>
                                <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5">
                                    <div className="text-[11px] font-extrabold text-[#B91C1C] uppercase">
                                        Perlu Diperbaiki
                                    </div>
                                    <div className="mt-1 text-[22px] font-extrabold text-[#B91C1C] tabular-nums">
                                        {preview.summary.invalid_count}
                                    </div>
                                </div>
                            </div>

                            {/* Opsi Duplikat & Info Kategori Baru */}
                            <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                {preview.summary.existing_count > 0 && (
                                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E5D9CA] bg-white px-3.5 py-2 text-[12.5px]">
                                        <span className="font-bold text-[#4A3222]">Jika nama menu sudah ada:</span>
                                        <button
                                            type="button"
                                            onClick={() => setDuplicateMode('update')}
                                            className={`compact-control rounded-lg px-3 py-1 text-[12px] font-bold transition ${
                                                duplicateMode === 'update'
                                                    ? 'bg-[#8B5A2B] text-white'
                                                    : 'bg-[#FAF6F0] text-[#5C4433] hover:bg-[#FAF1E6]'
                                            }`}
                                        >
                                            Perbarui Harga &amp; Data
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDuplicateMode('skip')}
                                            className={`compact-control rounded-lg px-3 py-1 text-[12px] font-bold transition ${
                                                duplicateMode === 'skip'
                                                    ? 'bg-[#8B5A2B] text-white'
                                                    : 'bg-[#FAF6F0] text-[#5C4433] hover:bg-[#FAF1E6]'
                                            }`}
                                        >
                                            Lewati Saja
                                        </button>
                                    </div>
                                )}

                                {preview.summary.new_categories?.length > 0 && (
                                    <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[#EEDCC7] bg-[#FAF1E6] px-3.5 py-2 text-[12px] font-bold text-[#7C4E23]">
                                        <FolderPlus className="h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                                        <span>Kategori baru otomatis dibuat:</span>
                                        <span>{preview.summary.new_categories.join(', ')}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Bar Filter Tab Pratinjau */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6DC] px-5 py-3">
                            <div className="inline-flex rounded-xl border border-[#E5D9CA] bg-[#FAF6F0] p-1">
                                {FILTER_TABS.map((tab) => {
                                    const active = rowFilter === tab.key;
                                    return (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            onClick={() => {
                                                setRowFilter(tab.key);
                                                setPage(1);
                                            }}
                                            className={`compact-control rounded-lg px-3 py-1 text-[12px] font-bold transition ${
                                                active
                                                    ? 'bg-[#8B5A2B] text-white'
                                                    : 'text-[#5C4433] hover:text-[#1A110B]'
                                            }`}
                                        >
                                            {tab.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <span className="text-[12px] font-semibold text-[#7A6250] tabular-nums">
                                Menampilkan {filteredRows.length} baris
                            </span>
                        </div>

                        {/* Tabel Pratinjau */}
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="border-b border-[#EFE6DC] bg-[#FCF9F5] text-[11px] font-extrabold tracking-wider text-[#7A6250] uppercase">
                                        <th className="px-4 py-3">Baris</th>
                                        <th className="px-4 py-3">Kategori</th>
                                        <th className="px-4 py-3">Nama Menu</th>
                                        <th className="px-4 py-3 text-right">Harga Jual</th>
                                        <th className="px-4 py-3 text-center">Stok</th>
                                        <th className="px-4 py-3">Status Pemeriksaan</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#F3ECE3] text-[13px]">
                                    {paginatedRows.map((row) => {
                                        const skippedUpdate = row.action === 'update' && duplicateMode === 'skip';
                                        return (
                                            <tr
                                                key={`${row.row_number}-${row.name}`}
                                                className={
                                                    row.action === 'invalid'
                                                        ? 'bg-[#FEF2F2]/60'
                                                        : skippedUpdate
                                                          ? 'opacity-55'
                                                          : 'hover:bg-[#FCF9F5]'
                                                }
                                            >
                                                <td className="px-4 py-3 font-bold text-[#7A6250] tabular-nums">
                                                    #{row.row_number}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-semibold text-[#3C2B20]">
                                                            {row.category_name}
                                                        </span>
                                                        {row.is_new_category && (
                                                            <span className="rounded bg-[#FAF1E6] px-1.5 py-0.5 text-[10px] font-extrabold text-[#8B5A2B]">
                                                                Baru
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 font-bold text-[#1A110B]">
                                                    <div className="flex items-center gap-1.5">
                                                        <Coffee
                                                            className="h-3.5 w-3.5 shrink-0 text-[#8B5A2B]"
                                                            aria-hidden="true"
                                                        />
                                                        <span>{row.name}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-right font-extrabold text-[#1A110B] tabular-nums">
                                                    {row.price > 0 ? formatRupiah(row.price) : '-'}
                                                    {row.existing_price !== null &&
                                                        row.existing_price !== row.price && (
                                                            <div className="text-[11px] font-medium text-[#7A6250]">
                                                                Lama: {formatRupiah(row.existing_price)}
                                                            </div>
                                                        )}
                                                </td>
                                                <td className="px-4 py-3 text-center text-[12px] font-semibold text-[#5C4433] tabular-nums">
                                                    {row.track_stock ? `${row.stock_qty} (min ${row.low_stock_threshold})` : 'Tanpa batas'}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {row.action === 'invalid' ? (
                                                        <div className="inline-flex items-start gap-1.5 text-[12px] font-bold text-[#B91C1C]">
                                                            <XCircle
                                                                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                                                                aria-hidden="true"
                                                            />
                                                            <span>{row.errors.join('; ')}</span>
                                                        </div>
                                                    ) : row.action === 'create' ? (
                                                        <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                                                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                                                            <span>Tambah Baru</span>
                                                        </span>
                                                    ) : skippedUpdate ? (
                                                        <span className="inline-flex items-center rounded-full border border-[#E5D9CA] bg-[#FAF6F0] px-2.5 py-0.5 text-[11px] font-bold text-[#7A6250]">
                                                            Dilewati
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 rounded-full border border-[#BAE6FD] bg-[#F0F9FF] px-2.5 py-0.5 text-[11px] font-bold text-[#0369A1]">
                                                            <RefreshCw className="h-3 w-3" aria-hidden="true" />
                                                            <span>Perbarui Menu</span>
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Paginasi Pratinjau */}
                        {lastPage > 1 && (
                            <div className="flex items-center justify-between border-t border-[#EFE6DC] bg-[#FCF9F5] px-5 py-3 text-[12.5px] font-semibold text-[#6E5644] tabular-nums">
                                <span>
                                    Halaman {safePage} dari {lastPage}
                                </span>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        disabled={safePage <= 1}
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                        aria-label="Halaman sebelumnya"
                                        className="compact-control flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[#DFD1C2] bg-white text-[#4A3222] transition hover:bg-[#FAF1E6] disabled:opacity-40"
                                    >
                                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                    <button
                                        type="button"
                                        disabled={safePage >= lastPage}
                                        onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                                        aria-label="Halaman berikutnya"
                                        className="compact-control flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[#DFD1C2] bg-white text-[#4A3222] transition hover:bg-[#FAF1E6] disabled:opacity-40"
                                    >
                                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </section>
                )}
            </div>
        </AppLayout>
    );
}
