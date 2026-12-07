<?php

namespace App\Http\Controllers;

use App\Services\ReportService;
use App\Support\OutletTime;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReportController extends Controller
{
    public function __construct(private readonly ReportService $reportService) {}

    public function daily(Request $request): Response
    {
        $outlet = $request->user()->outlet;
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $todayLocal = Carbon::now($tz)->format('Y-m-d');
        $yesterdayLocal = Carbon::now($tz)->subDay()->format('Y-m-d');

        $requestedDate = (string) $request->query('tanggal', $todayLocal);
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $requestedDate)) {
            $requestedDate = $todayLocal;
        }

        $report = $this->reportService->dailyReport($outlet, $requestedDate);

        return Inertia::render('Owner/Reports/Daily', [
            'report' => $report,
            'todayDate' => $todayLocal,
            'yesterdayDate' => $yesterdayLocal,
        ]);
    }
}
