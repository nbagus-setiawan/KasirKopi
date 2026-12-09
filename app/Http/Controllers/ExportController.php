<?php

namespace App\Http\Controllers;

use App\Models\Transaction;
use App\Services\ExportService;
use App\Support\OutletTime;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Inertia\Inertia;
use Inertia\Response;

class ExportController extends Controller
{
    public function __construct(private readonly ExportService $exportService) {}

    public function index(Request $request): Response
    {
        $outlet = $request->user()->outlet;
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $nowLocal = Carbon::now($tz);

        return Inertia::render('Owner/Export/Index', [
            'counts' => $this->exportService->getOutletDatasetCounts($outlet),
            'defaults' => [
                'today_date' => $nowLocal->format('Y-m-d'),
                'month_start' => $nowLocal->copy()->startOfMonth()->format('Y-m-d'),
            ],
        ]);
    }

    public function download(Request $request): HttpResponse
    {
        $validated = $request->validate([
            'dataset' => ['required', 'in:transactions,daily_report,menus,shifts'],
            'format' => ['required', 'in:xlsx,csv,xml'],
            'period' => ['nullable', 'in:today,yesterday,7days,month,last_month,custom,all'],
            'date_from' => ['nullable', 'date_format:Y-m-d'],
            'date_to' => ['nullable', 'date_format:Y-m-d'],
            'report_date' => ['nullable', 'date_format:Y-m-d'],
            'status' => ['nullable', 'in:all,'.Transaction::STATUS_COMPLETED.','.Transaction::STATUS_UNPAID.','.Transaction::STATUS_VOID],
        ], [
            'dataset.required' => 'Pilih jenis data yang ingin diekspor.',
            'dataset.in' => 'Jenis data ekspor tidak dikenali.',
            'format.required' => 'Pilih format file ekspor.',
            'format.in' => 'Format file hanya mendukung XLSX, CSV, atau XML.',
        ]);

        $outlet = $request->user()->outlet;
        $file = $this->exportService->generate($outlet, $validated);

        return response($file['content'], 200, [
            'Content-Type' => $file['content_type'],
            'Content-Disposition' => 'attachment; filename="'.$file['filename'].'"',
            'Cache-Control' => 'no-store, no-cache, must-revalidate',
        ]);
    }
}
