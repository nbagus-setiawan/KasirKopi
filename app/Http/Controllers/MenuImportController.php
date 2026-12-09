<?php

namespace App\Http\Controllers;

use App\Services\MenuImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Inertia\Inertia;
use Inertia\Response;

class MenuImportController extends Controller
{
    public function __construct(private readonly MenuImportService $importService) {}

    public function index(Request $request): Response
    {
        $outlet = $request->user()->outlet;

        return Inertia::render('Owner/Menus/Import', [
            'existingMenuCount' => $outlet->menus()->count(),
            'existingCategoryCount' => $outlet->categories()->count(),
            'maxRows' => MenuImportService::MAX_IMPORT_ROWS,
        ]);
    }

    public function downloadTemplate(string $format): HttpResponse
    {
        $fmt = strtolower($format);
        if (! in_array($fmt, ['xlsx', 'csv', 'xml'], true)) {
            abort(404);
        }

        $file = $this->importService->generateTemplate($fmt);

        return response($file['content'], 200, [
            'Content-Type' => $file['content_type'],
            'Content-Disposition' => 'attachment; filename="'.$file['filename'].'"',
            'Cache-Control' => 'no-store, no-cache, must-revalidate',
        ]);
    }

    public function preview(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'file' => ['required', 'file', 'max:5120'],
        ], [
            'file.required' => 'Pilih file menu (.xlsx, .csv, atau .xml) terlebih dahulu.',
            'file.file' => 'File yang diunggah tidak valid.',
            'file.max' => 'Ukuran file maksimal 5 MB.',
            'file.uploaded' => 'File gagal diunggah. Pastikan ukuran file tidak melebihi 5 MB lalu coba lagi.',
        ]);

        $preview = $this->importService->previewFile(
            $request->user()->outlet,
            $validated['file']
        );

        return response()->json($preview);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'duplicate_mode' => ['required', 'in:update,skip'],
            'rows' => ['required', 'array', 'min:1', 'max:'.MenuImportService::MAX_IMPORT_ROWS],
            'rows.*.category_name' => ['required', 'string', 'max:80'],
            'rows.*.name' => ['required', 'string', 'max:120'],
            'rows.*.price' => ['required', 'integer', 'min:1', 'max:100000000'],
            'rows.*.is_active' => ['required', 'boolean'],
            'rows.*.track_stock' => ['required', 'boolean'],
            'rows.*.stock_qty' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'rows.*.low_stock_threshold' => ['nullable', 'integer', 'min:0', 'max:1000000'],
        ], [
            'rows.required' => 'Tidak ada baris menu valid yang siap disimpan.',
            'rows.min' => 'Minimal 1 menu valid diperlukan untuk melakukan impor.',
        ]);

        $result = $this->importService->commitImport(
            $request->user()->outlet,
            $validated['rows'],
            $validated['duplicate_mode']
        );

        $parts = [];
        if ($result['created'] > 0) {
            $parts[] = "{$result['created']} menu baru ditambahkan";
        }
        if ($result['updated'] > 0) {
            $parts[] = "{$result['updated']} menu diperbarui";
        }
        if ($result['skipped'] > 0) {
            $parts[] = "{$result['skipped']} dilewati";
        }
        if ($result['categories_created'] > 0) {
            $parts[] = "{$result['categories_created']} kategori baru dibuat otomatis";
        }

        $summaryText = count($parts) > 0
            ? 'Impor berhasil: '.implode(', ', $parts).'.'
            : 'Impor selesai tanpa perubahan menu baru.';

        return redirect()
            ->route('menus.index')
            ->with('success', $summaryText);
    }
}
