<?php

namespace App\Http\Controllers;

use App\Models\Menu;
use App\Services\MenuService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StockController extends Controller
{
    public function __construct(private readonly MenuService $menuService) {}

    public function index(Request $request): Response
    {
        $outlet = $request->user()->outlet;
        $menus = $this->menuService->listMenus($outlet);

        $formattedMenus = $menus->map(fn (Menu $m) => [
            'id' => $m->id,
            'name' => $m->name,
            'category_name' => $m->category?->name ?? '-',
            'price' => $m->price,
            'is_active' => $m->is_active,
            'track_stock' => $m->track_stock,
            'stock_qty' => $m->stock_qty,
            'low_stock_threshold' => $m->low_stock_threshold,
            'is_low_stock' => $m->isLowStock(),
            'is_out_of_stock' => $m->isOutOfStock(),
        ])->values();

        return Inertia::render('Owner/Stock/Index', [
            'menus' => $formattedMenus,
            'summary' => [
                'tracked_count' => $menus->where('track_stock', true)->count(),
                'untracked_count' => $menus->where('track_stock', false)->count(),
                'low_stock_count' => $menus->filter(fn (Menu $m) => $m->isLowStock() && ! $m->isOutOfStock())->count(),
                'out_of_stock_count' => $menus->filter(fn (Menu $m) => $m->isOutOfStock())->count(),
            ],
        ]);
    }

    public function update(Request $request, Menu $menu): RedirectResponse
    {
        $validated = $request->validate([
            'track_stock' => ['required', 'boolean'],
            'stock_qty' => ['nullable', 'integer', 'min:0', 'max:999999'],
            'low_stock_threshold' => ['nullable', 'integer', 'min:0', 'max:999999'],
        ], [
            'stock_qty.integer' => 'Jumlah stok harus berupa angka bulat.',
            'stock_qty.min' => 'Jumlah stok tidak boleh kurang dari 0.',
            'low_stock_threshold.integer' => 'Batas pengingat stok harus berupa angka bulat.',
            'low_stock_threshold.min' => 'Batas pengingat stok tidak boleh kurang dari 0.',
        ]);

        $this->menuService->updateStockSettings(
            $request->user()->outlet,
            $menu,
            (bool) $validated['track_stock'],
            isset($validated['stock_qty']) ? (int) $validated['stock_qty'] : null,
            isset($validated['low_stock_threshold']) ? (int) $validated['low_stock_threshold'] : null,
        );

        return back()->with('success', "Pengaturan stok untuk {$menu->name} berhasil diperbarui.");
    }

    public function restock(Request $request, Menu $menu): RedirectResponse
    {
        $validated = $request->validate([
            'added_qty' => ['required', 'integer', 'min:1', 'max:99999'],
        ], [
            'added_qty.required' => 'Masukkan jumlah penambahan stok.',
            'added_qty.integer' => 'Jumlah stok tambahan harus berupa angka bulat.',
            'added_qty.min' => 'Minimal tambah 1 stok.',
        ]);

        $updated = $this->menuService->restockMenu(
            $request->user()->outlet,
            $menu,
            (int) $validated['added_qty'],
        );

        return back()->with('success', "Stok {$updated->name} bertambah menjadi {$updated->stock_qty}.");
    }
}
