<?php

namespace App\Http\Controllers;

use App\Services\AdvancedReportService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdvancedReportController extends Controller
{
    public function __construct(
        private readonly AdvancedReportService $reportService,
    ) {}

    public function index(Request $request): Response
    {
        $outlet = $request->user()->outlet;
        $period = (string) $request->query('period', 'this_month');
        $startDate = $request->query('start_date');
        $endDate = $request->query('end_date');
        $cashierId = (string) $request->query('cashier_id', 'all');

        $report = $this->reportService->buildAdvancedReport(
            $outlet,
            $period,
            is_string($startDate) ? $startDate : null,
            is_string($endDate) ? $endDate : null,
            $cashierId !== 'all' ? $cashierId : null,
        );

        $cashiers = $outlet->users()
            ->orderBy('role')
            ->orderBy('name')
            ->get(['id', 'name', 'role']);

        return Inertia::render('Owner/Reports/Advanced', [
            'report' => $report,
            'cashiers' => $cashiers,
            'filters' => [
                'period' => $report['range']['period'],
                'start_date' => $report['range']['start_date'],
                'end_date' => $report['range']['end_date'],
                'cashier_id' => $cashierId,
            ],
        ]);
    }
}
