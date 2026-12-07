<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Menu;
use App\Services\MenuService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MenuManagementController extends Controller
{
    public function __construct(private readonly MenuService $menuService) {}

    public function index(Request $request): Response
    {
        $outlet = $request->user()->outlet;

        $categories = $this->menuService->listCategories($outlet)->map(fn (Category $cat) => [
            'id' => $cat->id,
            'name' => $cat->name,
            'menus_count' => $cat->menus_count,
        ]);

        $menus = $this->menuService->listMenus($outlet)->map(fn (Menu $menu) => [
            'id' => $menu->id,
            'category_id' => $menu->category_id,
            'category_name' => $menu->category?->name ?? '-',
            'name' => $menu->name,
            'price' => $menu->price,
            'is_active' => $menu->is_active,
            'track_stock' => $menu->track_stock,
            'stock_qty' => $menu->stock_qty,
            'low_stock_threshold' => $menu->low_stock_threshold,
            'is_low_stock' => $menu->isLowStock(),
        ]);

        return Inertia::render('Owner/Menus/Index', [
            'categories' => $categories,
            'menus' => $menus,
        ]);
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'category_name' => ['required', 'string', 'max:80'],
        ], [
            'category_name.required' => 'Nama kategori wajib diisi.',
            'category_name.max' => 'Nama kategori maksimal 80 karakter.',
        ]);

        $this->menuService->createCategory($request->user()->outlet, $validated['category_name']);

        return back()->with('success', 'Kategori baru berhasil ditambahkan.');
    }

    public function updateCategory(Request $request, Category $category): RedirectResponse
    {
        $validated = $request->validate([
            'category_name' => ['required', 'string', 'max:80'],
        ], [
            'category_name.required' => 'Nama kategori wajib diisi.',
            'category_name.max' => 'Nama kategori maksimal 80 karakter.',
        ]);

        $this->menuService->updateCategory($request->user()->outlet, $category, $validated['category_name']);

        return back()->with('success', 'Nama kategori berhasil diperbarui.');
    }

    public function destroyCategory(Request $request, Category $category): RedirectResponse
    {
        $this->menuService->deleteCategory($request->user()->outlet, $category);

        return back()->with('success', 'Kategori berhasil dihapus.');
    }

    public function storeMenu(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'category_id' => ['required', 'uuid'],
            'name' => ['required', 'string', 'max:120'],
            'price' => ['required', 'integer', 'min:0', 'max:100000000'],
            'is_active' => ['nullable', 'boolean'],
            'track_stock' => ['nullable', 'boolean'],
            'stock_qty' => ['nullable', 'integer', 'min:0', 'max:999999'],
            'low_stock_threshold' => ['nullable', 'integer', 'min:0', 'max:999999'],
        ], [
            'category_id.required' => 'Pilih kategori menu terlebih dahulu.',
            'name.required' => 'Nama menu wajib diisi.',
            'price.required' => 'Harga menu wajib diisi.',
            'price.integer' => 'Harga menu harus berupa angka Rupiah bulat.',
            'price.min' => 'Harga menu tidak boleh kurang dari Rp0.',
        ]);

        $this->menuService->createMenu($request->user()->outlet, $validated);

        return back()->with('success', 'Menu baru berhasil ditambahkan.');
    }

    public function updateMenu(Request $request, Menu $menu): RedirectResponse
    {
        $validated = $request->validate([
            'category_id' => ['required', 'uuid'],
            'name' => ['required', 'string', 'max:120'],
            'price' => ['required', 'integer', 'min:0', 'max:100000000'],
            'is_active' => ['nullable', 'boolean'],
            'track_stock' => ['nullable', 'boolean'],
            'stock_qty' => ['nullable', 'integer', 'min:0', 'max:999999'],
            'low_stock_threshold' => ['nullable', 'integer', 'min:0', 'max:999999'],
        ], [
            'category_id.required' => 'Pilih kategori menu terlebih dahulu.',
            'name.required' => 'Nama menu wajib diisi.',
            'price.required' => 'Harga menu wajib diisi.',
            'price.integer' => 'Harga menu harus berupa angka Rupiah bulat.',
            'price.min' => 'Harga menu tidak boleh kurang dari Rp0.',
        ]);

        $this->menuService->updateMenu($request->user()->outlet, $menu, $validated);

        return back()->with('success', 'Data menu berhasil diperbarui.');
    }

    public function toggleMenu(Request $request, Menu $menu): RedirectResponse
    {
        $updated = $this->menuService->toggleMenuStatus($request->user()->outlet, $menu);

        $statusLabel = $updated->is_active ? 'diaktifkan kembali' : 'dinonaktifkan sementara';

        return back()->with('success', "Menu {$updated->name} berhasil {$statusLabel}.");
    }

    public function destroyMenu(Request $request, Menu $menu): RedirectResponse
    {
        $name = $menu->name;
        $this->menuService->deleteMenu($request->user()->outlet, $menu);

        return back()->with('success', "Menu {$name} berhasil dihapus.");
    }
}
