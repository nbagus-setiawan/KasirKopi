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
     * @param  array{category_id: string, name: string, price: int, is_active?: bool}  $data
     */
    public function createMenu(Outlet $outlet, array $data): Menu
    {
        $category = Category::query()->find($data['category_id']);
        if (! $category || $category->outlet_id !== $outlet->id) {
            throw ValidationException::withMessages([
                'category_id' => 'Kategori yang dipilih tidak valid untuk outlet ini.',
            ]);
        }

        return Menu::query()->create([
            'outlet_id' => $outlet->id,
            'category_id' => $category->id,
            'name' => trim($data['name']),
            'price' => (int) $data['price'],
            'is_active' => (bool) ($data['is_active'] ?? true),
        ]);
    }

    /**
     * @param  array{category_id: string, name: string, price: int, is_active?: bool}  $data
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

        $menu->forceFill([
            'category_id' => $category->id,
            'name' => trim($data['name']),
            'price' => (int) $data['price'],
            'is_active' => (bool) ($data['is_active'] ?? $menu->is_active),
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
