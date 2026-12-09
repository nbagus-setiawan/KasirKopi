<?php

namespace App\Http\Controllers;

use App\Models\DeliveryZone;
use App\Models\OnlineOrder;
use App\Models\Outlet;
use App\Models\OutletPaymentAccount;
use App\Services\OnlineStoreService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PublicStorefrontController extends Controller
{
    public function __construct(private readonly OnlineStoreService $onlineStoreService) {}

    private function resolvePublicOutlet(string $outletSlug): Outlet
    {
        $reserved = config('kasirkopi.reserved_slugs', []);
        if (in_array(strtolower($outletSlug), $reserved, true)) {
            abort(404);
        }

        $outlet = Outlet::query()->where('slug', $outletSlug)->first();
        if (! $outlet || ! $outlet->hasPlanAtLeast('starter')) {
            abort(404);
        }

        return $outlet;
    }

    public function show(string $outletSlug): Response
    {
        $outlet = $this->resolvePublicOutlet($outletSlug);

        $categories = $outlet->categories()->get(['id', 'name']);
        $menus = $outlet->menus()
            ->with('category:id,name')
            ->where('is_active', true)
            ->orderBy('name')
            ->get()
            ->map(fn ($menu) => [
                'id' => $menu->id,
                'category_id' => $menu->category_id,
                'category_name' => $menu->category?->name ?? 'Menu',
                'name' => $menu->name,
                'price' => (int) $menu->price,
                'track_stock' => (bool) $menu->track_stock,
                'stock_qty' => $menu->track_stock ? (int) ($menu->stock_qty ?? 0) : null,
                'is_sold_out' => (bool) $menu->track_stock && (int) ($menu->stock_qty ?? 0) <= 0,
            ])
            ->values();

        $zones = $outlet->deliveryZones()
            ->where('is_active', true)
            ->get()
            ->map(fn (DeliveryZone $zone) => [
                'id' => $zone->id,
                'name' => $zone->name,
                'fee' => (int) $zone->fee,
            ])
            ->values();

        $paymentAccounts = $outlet->activePaymentAccounts()
            ->get()
            ->map(fn (OutletPaymentAccount $acc) => [
                'id' => $acc->id,
                'provider_name' => $acc->provider_name,
                'account_number' => $acc->account_number,
                'account_holder' => $acc->account_holder,
            ])
            ->values();

        $waDigits = preg_replace('/\D/', '', (string) ($outlet->online_store_whatsapp ?? '')) ?: '';
        if (str_starts_with($waDigits, '0')) {
            $waDigits = '62'.substr($waDigits, 1);
        }

        return Inertia::render('Storefront/Show', [
            'outlet' => [
                'name' => $outlet->name,
                'slug' => $outlet->slug,
                'address' => $outlet->address,
                'latitude' => $outlet->latitude,
                'longitude' => $outlet->longitude,
                'timezone_short' => $outlet->timezoneShort(),
                'logo_url' => $outlet->receiptLogoUrl(),
                'qris_image_url' => $outlet->qrisImageUrl(),
                'online_store_enabled' => (bool) $outlet->online_store_enabled,
                'description' => $outlet->online_store_description,
                'whatsapp_url' => $waDigits !== '' ? "https://wa.me/{$waDigits}" : null,
                'delivery_fee_mode' => $outlet->delivery_fee_mode ?: OnlineStoreService::DELIVERY_FLAT,
                'delivery_flat_fee' => (int) ($outlet->delivery_flat_fee ?? 0),
                'delivery_max_radius_km' => (float) ($outlet->delivery_max_radius_km ?? 5.0),
                'delivery_base_fee' => (int) ($outlet->delivery_base_fee ?? 3000),
                'delivery_per_km_fee' => (int) ($outlet->delivery_per_km_fee ?? 2000),
                'free_delivery_min_order' => $outlet->free_delivery_min_order ? (int) $outlet->free_delivery_min_order : null,
                'online_order_fee_type' => $outlet->online_order_fee_type ?: 'none',
                'online_order_fee_value' => (int) ($outlet->online_order_fee_value ?? 0),
                'allow_cod' => (bool) ($outlet->online_allow_cod ?? true),
                'allow_transfer' => (bool) ($outlet->online_allow_transfer ?? true) && $paymentAccounts->count() > 0,
                'allow_qris' => (bool) ($outlet->online_allow_qris ?? true) && (bool) $outlet->qris_image_path,
            ],
            'categories' => $categories,
            'menus' => $menus,
            'zones' => $zones,
            'paymentAccounts' => $paymentAccounts,
        ]);
    }

    public function geocode(Request $request, string $outletSlug): JsonResponse
    {
        $this->resolvePublicOutlet($outletSlug);
        $query = (string) $request->query('q', '');
        $province = (string) $request->query('provinsi', '');

        return response()->json([
            'results' => $this->onlineStoreService->searchLocation($query, $province !== '' ? $province : null),
        ]);
    }

    public function reverseGeocode(Request $request, string $outletSlug): JsonResponse
    {
        $this->resolvePublicOutlet($outletSlug);
        $validated = $request->validate([
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
        ]);

        return response()->json(
            $this->onlineStoreService->reverseGeocode((float) $validated['lat'], (float) $validated['lng'])
        );
    }

    public function storeOrder(Request $request, string $outletSlug): RedirectResponse
    {
        $outlet = $this->resolvePublicOutlet($outletSlug);

        // Jika items dikirim sebagai JSON string via multipart/form-data (saat ada unggah bukti bayar)
        $rawItems = $request->input('items');
        if (is_string($rawItems)) {
            $decoded = json_decode($rawItems, true);
            if (is_array($decoded)) {
                $request->merge(['items' => $decoded]);
            }
        }

        $validated = $request->validate([
            'customer_name' => ['required', 'string', 'min:2', 'max:120'],
            'customer_phone' => ['required', 'string', 'min:8', 'max:30'],
            'delivery_address' => ['required', 'string', 'min:6', 'max:500'],
            'delivery_notes' => ['nullable', 'string', 'max:255'],
            'delivery_zone_id' => ['nullable', 'uuid'],
            'customer_latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'customer_longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'payment_method' => ['required', 'in:cod,transfer,qris'],
            'payment_account_id' => ['nullable', 'uuid'],
            'payment_proof' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.menu_id' => ['required', 'uuid'],
            'items.*.qty' => ['required', 'integer', 'min:1', 'max:99'],
            'items.*.notes' => ['nullable', 'string', 'max:255'],
        ], [
            'customer_name.required' => 'Nama pemesan wajib diisi.',
            'customer_phone.required' => 'Nomor WhatsApp aktif wajib diisi.',
            'delivery_address.required' => 'Alamat lengkap pengantaran wajib diisi.',
            'payment_proof.mimes' => 'Bukti pembayaran harus berupa gambar JPG, PNG, atau WEBP.',
            'payment_proof.max' => 'Ukuran gambar bukti pembayaran maksimal 5 MB.',
            'payment_proof.uploaded' => 'Bukti pembayaran gagal diunggah. Pastikan ukurannya di bawah 5 MB.',
            'items.required' => 'Pilih minimal 1 menu terlebih dahulu.',
        ]);

        $order = $this->onlineStoreService->placePublicOrder(
            $outlet,
            $validated,
            $request->file('payment_proof')
        );

        return redirect()
            ->route('storefront.order.status', [
                'outletSlug' => $outlet->slug,
                'orderCode' => $order->order_code,
            ])
            ->with('success', 'Pesanan Anda berhasil dikirim ke kedai.');
    }

    public function showOrderStatus(string $outletSlug, string $orderCode): Response
    {
        $outlet = $this->resolvePublicOutlet($outletSlug);
        $order = OnlineOrder::query()
            ->with(['items', 'handler:id,name'])
            ->where('outlet_id', $outlet->id)
            ->where('order_code', $orderCode)
            ->firstOrFail();

        $waDigits = preg_replace('/\D/', '', (string) ($outlet->online_store_whatsapp ?? '')) ?: '';
        if (str_starts_with($waDigits, '0')) {
            $waDigits = '62'.substr($waDigits, 1);
        }

        return Inertia::render('Storefront/OrderStatus', [
            'outlet' => [
                'name' => $outlet->name,
                'slug' => $outlet->slug,
                'address' => $outlet->address,
                'whatsapp_url' => $waDigits !== '' ? "https://wa.me/{$waDigits}" : null,
            ],
            'order' => $this->onlineStoreService->formatOrder($order, $outlet),
        ]);
    }

    public function checkOrderStatus(string $outletSlug, string $orderCode): JsonResponse
    {
        $outlet = $this->resolvePublicOutlet($outletSlug);
        $order = OnlineOrder::query()
            ->with(['items', 'handler:id,name'])
            ->where('outlet_id', $outlet->id)
            ->where('order_code', $orderCode)
            ->firstOrFail();

        return response()->json([
            'order' => $this->onlineStoreService->formatOrder($order, $outlet),
        ]);
    }
}
