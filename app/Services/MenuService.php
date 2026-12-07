<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Menu;
use App\Models\Outlet;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class MenuService
{
    /**
     * @return Collection<int, Category>
     */
    public function listCategories(Outlet $outlet): Collection
    {
        return Category::query()
            ->where('outlet_id', $outlet->id)
            ->withCount('menus')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();
    }

    /**
     * @return Collection<int, Menu>
     */
    public function listMenus(Outlet $outlet): Collection
    {
        return Menu::query()
            ->where('outlet_id', $outlet->id)
            ->with('category:id,name')
            ->orderBy('name')
            ->get();
    }

    /**
     * Mengembalikan daftar menu yang dipantau stoknya dan sedang menipis/habis.
     *
     * @return Collection<int, Menu>
     */
    public function listLowStockMenus(Outlet $outlet): Collection
    {
        return Menu::query()
            ->where('outlet_id', $outlet->id)
            ->where('track_stock', true)
            ->whereNotNull('low_stock_threshold')
            ->whereColumn('stock_qty', '<=', 'low_stock_threshold')
            ->with('category:id,name')
            ->orderBy('stock_qty')
            ->orderBy('name')
            ->get();
    }

    public function createCategory(Outlet $outlet, string $name): Category
    {
        $cleanName = trim($name);
        $this->ensureUniqueCategoryName($outlet, $cleanName);

        $maxOrder = (int) Category::query()
            ->where('outlet_id', $outlet->id)
            ->max('sort_order');

        return Category::query()->create([
            'outlet_id' => $outlet->id,
            'name' => $cleanName,
            'sort_order' => $maxOrder + 1,
        ]);
    }

    public function updateCategory(Outlet $outlet, Category $category, string $name): Category
    {
        $this->ensureCategoryOwned($outlet, $category);
        $cleanName = trim($name);
        $this->ensureUniqueCategoryName($outlet, $cleanName, $category->id);

        $category->forceFill(['name' => $cleanName])->save();

        return $category;
    }

    public function deleteCategory(Outlet $outlet, Category $category): void
    {
        $this->ensureCategoryOwned($outlet, $category);

        if ($category->menus()->exists()) {
            throw ValidationException::withMessages([
                'category' => 'Kategori ini masih memiliki menu. Pindahkan atau hapus menunya terlebih dahulu.',
            ]);
        }

        $category->delete();
    }

    /**
     * @param  array{
     *     category_id: string,
     *     name: string,
     *     price: int,
     *     is_active?: bool,
     *     track_stock?: bool,
     *     stock_qty?: int|null,
     *     low_stock_threshold?: int|null
     * }  $data
     */
    public function createMenu(Outlet $outlet, array $data): Menu
    {
        $category = Category::query()->find($data['category_id']);
        if (! $category || $category->outlet_id !== $outlet->id) {
            throw ValidationException::withMessages([
                'category_id' => 'Kategori yang dipilih tidak valid untuk outlet ini.',
            ]);
        }

        $trackStock = (bool) ($data['track_stock'] ?? false);

        return Menu::query()->create([
            'outlet_id' => $outlet->id,
            'category_id' => $category->id,
            'name' => trim($data['name']),
            'price' => (int) $data['price'],
            'is_active' => (bool) ($data['is_active'] ?? true),
            'track_stock' => $trackStock,
            'stock_qty' => $trackStock ? max(0, (int) ($data['stock_qty'] ?? 0)) : null,
            'low_stock_threshold' => $trackStock ? max(0, (int) ($data['low_stock_threshold'] ?? 5)) : null,
        ]);
    }

    /**
     * @param  array{
     *     category_id: string,
     *     name: string,
     *     price: int,
     *     is_active?: bool,
     *     track_stock?: bool,
     *     stock_qty?: int|null,
     *     low_stock_threshold?: int|null
     * }  $data
     */
    public function updateMenu(Outlet $outlet, Menu $menu, array $data): Menu
    {
        $this->ensureMenuOwned($outlet, $menu);

        $category = Category::query()->find($data['category_id']);
        if (! $category || $category->outlet_id !== $outlet->id) {
            throw ValidationException::withMessages([
                'category_id' => 'Kategori yang dipilih tidak valid untuk outlet ini.',
            ]);
        }

        $trackStock = array_key_exists('track_stock', $data)
            ? (bool) $data['track_stock']
            : $menu->track_stock;

        $menu->forceFill([
            'category_id' => $category->id,
            'name' => trim($data['name']),
            'price' => (int) $data['price'],
            'is_active' => (bool) ($data['is_active'] ?? $menu->is_active),
            'track_stock' => $trackStock,
            'stock_qty' => $trackStock ? max(0, (int) ($data['stock_qty'] ?? $menu->stock_qty ?? 0)) : null,
            'low_stock_threshold' => $trackStock
                ? max(0, (int) ($data['low_stock_threshold'] ?? $menu->low_stock_threshold ?? 5))
                : null,
        ])->save();

        return $menu;
    }

    public function updateStockSettings(
        Outlet $outlet,
        Menu $menu,
        bool $trackStock,
        ?int $stockQty,
        ?int $lowStockThreshold
    ): Menu {
        $this->ensureMenuOwned($outlet, $menu);

        $menu->forceFill([
            'track_stock' => $trackStock,
            'stock_qty' => $trackStock ? max(0, (int) ($stockQty ?? 0)) : null,
            'low_stock_threshold' => $trackStock ? max(0, (int) ($lowStockThreshold ?? 5)) : null,
        ])->save();

        return $menu;
    }

    public function restockMenu(Outlet $outlet, Menu $menu, int $addedQty): Menu
    {
        $this->ensureMenuOwned($outlet, $menu);

        $current = (int) ($menu->stock_qty ?? 0);
        $menu->forceFill([
            'track_stock' => true,
            'stock_qty' => max(0, $current + $addedQty),
            'low_stock_threshold' => $menu->low_stock_threshold ?? 5,
        ])->save();

        return $menu;
    }

    public function toggleMenuStatus(Outlet $outlet, Menu $menu): Menu
    {
        $this->ensureMenuOwned($outlet, $menu);

        $menu->forceFill(['is_active' => ! $menu->is_active])->save();

        return $menu;
    }

    public function deleteMenu(Outlet $outlet, Menu $menu): void
    {
        $this->ensureMenuOwned($outlet, $menu);

        $menu->delete();
    }

    protected function ensureUniqueCategoryName(Outlet $outlet, string $name, ?string $ignoreId = null): void
    {
        $exists = Category::query()
            ->where('outlet_id', $outlet->id)
            ->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'category_name' => 'Nama kategori tersebut sudah tersedia di outlet Anda.',
            ]);
        }
    }

    protected function ensureCategoryOwned(Outlet $outlet, Category $category): void
    {
        if ($category->outlet_id !== $outlet->id) {
            throw new AccessDeniedHttpException('Anda tidak memiliki izin mengubah kategori ini.');
        }
    }

    protected function ensureMenuOwned(Outlet $outlet, Menu $menu): void
    {
        if ($menu->outlet_id !== $outlet->id) {
            throw new AccessDeniedHttpException('Anda tidak memiliki izin mengubah menu ini.');
        }
    }
}
