<?php

namespace App\Http\Controllers;

use App\Models\Menu;
use App\Services\AdvancedReportService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CostPriceController extends Controller
{
    public function __construct(
        private readonly AdvancedReportService $reportService,
    ) {}

    public function index(Request $request): Response
    {
        $outlet = $request->user()->outlet;
        $search = trim((string) $request->query('search', ''));
        $categoryId = (string) $request->query('category_id', 'all');
        $filter = (string) $request->query('filter', 'all');

        $paginator = $this->reportService->listMenusForHpp($outlet, $search, $categoryId, $filter, 15);
        $summary = $this->reportService->hppSummary($outlet);
        $categories = $outlet->categories()->orderBy('sort_order')->orderBy('name')->get(['id', 'name']);

        return Inertia::render('Owner/Hpp/Index', [
            'menus' => [
                'data' => collect($paginator->items())
                    ->map(fn (Menu $menu) => $this->reportService->formatMenuHpp($menu))
                    ->values()
                    ->all(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem() ?? 0,
                'to' => $paginator->lastItem() ?? 0,
            ],
            'categories' => $categories,
            'summary' => $summary,
            'filters' => [
                'search' => $search,
                'category_id' => $categoryId,
                'filter' => $filter,
            ],
        ]);
    }

    public function update(Request $request, Menu $menu): RedirectResponse
    {
        $validated = $request->validate([
            'cost_price' => ['nullable', 'integer', 'min:0', 'max:100000000'],
        ], [
            'cost_price.integer' => 'Harga modal harus berupa angka bulat Rupiah.',
            'cost_price.min' => 'Harga modal tidak boleh kurang dari 0.',
        ]);

        $updated = $this->reportService->updateMenuCostPrice(
            $request->user()->outlet,
            $menu,
            $validated['cost_price'] ?? null,
        );

        return back()->with('success', "Harga modal {$updated->name} berhasil disimpan.");
    }

    public function bulkUpdate(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.menu_id' => ['required', 'uuid'],
            'items.*.cost_price' => ['nullable', 'integer', 'min:0', 'max:100000000'],
        ]);

        $count = $this->reportService->bulkUpdateCostPrices(
            $request->user()->outlet,
            $validated['items'],
        );

        return back()->with(
            'success',
            $count > 0
                ? "{$count} harga modal menu berhasil diperbarui."
                : 'Tidak ada perubahan harga modal untuk disimpan.',
        );
    }
}
