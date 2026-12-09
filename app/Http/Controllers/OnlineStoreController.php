<?php

namespace App\Http\Controllers;

use App\Models\DeliveryZone;
use App\Models\OnlineOrder;
use App\Services\OnlineStoreService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OnlineStoreController extends Controller
{
    public function __construct(private readonly OnlineStoreService $onlineStoreService) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $outlet = $user->outlet;

        $statusFilter = (string) $request->query('status', 'active');
        $tab = (string) $request->query('tab', 'orders');
        if (! $user->isOwner() && $tab === 'settings') {
            $tab = 'orders';
        }

        $ordersQuery = OnlineOrder::query()
            ->with(['items', 'handler:id,name'])
            ->where('outlet_id', $outlet->id)
            ->orderByDesc('ordered_at');

        if ($statusFilter === 'active') {
            $ordersQuery->whereIn('status', [
                OnlineOrder::STATUS_RECEIVED,
                OnlineOrder::STATUS_PROCESSING,
                OnlineOrder::STATUS_DELIVERING,
            ]);
        } elseif (in_array($statusFilter, [
            OnlineOrder::STATUS_RECEIVED,
            OnlineOrder::STATUS_PROCESSING,
            OnlineOrder::STATUS_DELIVERING,
            OnlineOrder::STATUS_COMPLETED,
            OnlineOrder::STATUS_CANCELLED,
        ], true)) {
            $ordersQuery->where('status', $statusFilter);
        }

        $orders = $ordersQuery->limit(50)->get()
            ->map(fn (OnlineOrder $order) => $this->onlineStoreService->formatOrder($order, $outlet))
            ->values();

        $counts = [
            'received' => OnlineOrder::query()->where('outlet_id', $outlet->id)->where('status', OnlineOrder::STATUS_RECEIVED)->count(),
            'processing' => OnlineOrder::query()->where('outlet_id', $outlet->id)->where('status', OnlineOrder::STATUS_PROCESSING)->count(),
            'delivering' => OnlineOrder::query()->where('outlet_id', $outlet->id)->where('status', OnlineOrder::STATUS_DELIVERING)->count(),
            'completed' => OnlineOrder::query()->where('outlet_id', $outlet->id)->where('status', OnlineOrder::STATUS_COMPLETED)->count(),
            'cancelled' => OnlineOrder::query()->where('outlet_id', $outlet->id)->where('status', OnlineOrder::STATUS_CANCELLED)->count(),
        ];

        $zones = $outlet->deliveryZones()->get()->map(fn (DeliveryZone $zone) => [
            'id' => $zone->id,
            'name' => $zone->name,
            'fee' => (int) $zone->fee,
            'distance_km' => $zone->distance_km,
            'is_active' => (bool) $zone->is_active,
        ])->values();

        return Inertia::render('OnlineStore/Index', [
            'storeUrl' => url('/'.$outlet->slug),
            'settings' => [
                'slug' => $outlet->slug,
                'latitude' => $outlet->latitude,
                'longitude' => $outlet->longitude,
                'address' => $outlet->address ?? '',
                'online_store_enabled' => (bool) $outlet->online_store_enabled,
                'online_store_whatsapp' => $outlet->online_store_whatsapp ?? '',
                'online_store_description' => $outlet->online_store_description ?? '',
                'delivery_fee_mode' => $outlet->delivery_fee_mode ?: OnlineStoreService::DELIVERY_FLAT,
                'delivery_flat_fee' => (int) ($outlet->delivery_flat_fee ?? 5000),
                'delivery_max_radius_km' => (float) ($outlet->delivery_max_radius_km ?? 5.0),
                'delivery_base_fee' => (int) ($outlet->delivery_base_fee ?? 3000),
                'delivery_per_km_fee' => (int) ($outlet->delivery_per_km_fee ?? 2000),
                'free_delivery_min_order' => $outlet->free_delivery_min_order !== null ? (string) $outlet->free_delivery_min_order : '',
                'online_order_fee_type' => $outlet->online_order_fee_type ?: 'none',
                'online_order_fee_value' => (int) ($outlet->online_order_fee_value ?? 0),
                'online_allow_cod' => (bool) ($outlet->online_allow_cod ?? true),
                'online_allow_transfer' => (bool) ($outlet->online_allow_transfer ?? true),
                'online_allow_qris' => (bool) ($outlet->online_allow_qris ?? true),
                'has_qris_image' => (bool) $outlet->qris_image_path,
                'active_accounts_count' => $outlet->activePaymentAccounts()->count(),
            ],
            'zones' => $zones,
            'orders' => $orders,
            'counts' => $counts,
            'filters' => [
                'status' => $statusFilter,
                'tab' => $tab,
            ],
        ]);
    }

    public function updateSettings(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'slug' => ['required', 'string', 'min:3', 'max:80'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'online_store_enabled' => ['required', 'boolean'],
            'online_store_whatsapp' => ['nullable', 'string', 'max:30'],
            'online_store_description' => ['nullable', 'string', 'max:255'],
            'delivery_fee_mode' => ['required', 'in:flat,zone,distance,manual'],
            'delivery_flat_fee' => ['required', 'integer', 'min:0', 'max:500000'],
            'delivery_max_radius_km' => ['nullable', 'numeric', 'min:0.5', 'max:50'],
            'delivery_base_fee' => ['nullable', 'integer', 'min:0', 'max:500000'],
            'delivery_per_km_fee' => ['nullable', 'integer', 'min:0', 'max:100000'],
            'free_delivery_min_order' => ['nullable', 'integer', 'min:0', 'max:10000000'],
            'online_order_fee_type' => ['required', 'in:none,nominal,percent'],
            'online_order_fee_value' => ['required', 'integer', 'min:0', 'max:500000'],
            'online_allow_cod' => ['required', 'boolean'],
            'online_allow_transfer' => ['required', 'boolean'],
            'online_allow_qris' => ['required', 'boolean'],
        ]);

        $this->onlineStoreService->updateSettings($request->user()->outlet, $validated);

        return redirect()
            ->route('online-store.index', ['tab' => 'settings'])
            ->with('success', 'Pengaturan Toko Online & Pengantaran berhasil diperbarui.');
    }

    public function toggleStatus(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'online_store_enabled' => ['required', 'boolean'],
        ]);

        $enabled = (bool) $validated['online_store_enabled'];
        $this->onlineStoreService->toggleStatus($request->user()->outlet, $enabled);

        return redirect()
            ->back()
            ->with(
                'success',
                $enabled
                    ? 'Toko Online kini aktif dan siap menerima pesanan pelanggan.'
                    : 'Toko Online ditutup sementara.'
            );
    }

    public function storeZone(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'fee' => ['required', 'integer', 'min:0', 'max:500000'],
            'distance_km' => ['nullable', 'numeric', 'min:0', 'max:100'],
        ], [
            'name.required' => 'Nama area atau kelurahan wajib diisi.',
            'fee.required' => 'Tarif ongkir zona wajib diisi.',
        ]);

        $this->onlineStoreService->createZone(
            $request->user()->outlet,
            $validated['name'],
            (int) $validated['fee'],
            isset($validated['distance_km']) ? (float) $validated['distance_km'] : null
        );

        return redirect()
            ->route('online-store.index', ['tab' => 'settings'])
            ->with('success', 'Zona pengantaran berhasil ditambahkan.');
    }

    public function updateZone(Request $request, DeliveryZone $zone): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'fee' => ['required', 'integer', 'min:0', 'max:500000'],
        ], [
            'name.required' => 'Nama area atau kelurahan wajib diisi.',
            'fee.required' => 'Tarif ongkir zona wajib diisi.',
        ]);

        $this->onlineStoreService->updateZone(
            $request->user()->outlet,
            $zone,
            $validated['name'],
            (int) $validated['fee']
        );

        return redirect()
            ->route('online-store.index', ['tab' => 'settings'])
            ->with('success', 'Zona pengantaran berhasil diperbarui.');
    }

    public function discoverZones(Request $request): JsonResponse
    {
        $outlet = $request->user()->outlet;
        $validated = $request->validate([
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'radius_km' => ['nullable', 'numeric', 'min:0.5', 'max:25'],
        ]);

        $lat = isset($validated['latitude']) ? (float) $validated['latitude'] : $outlet->latitude;
        $lng = isset($validated['longitude']) ? (float) $validated['longitude'] : $outlet->longitude;
        $radius = isset($validated['radius_km'])
            ? (float) $validated['radius_km']
            : (float) ($outlet->delivery_max_radius_km ?? 5.0);

        if ($lat === null || $lng === null) {
            return response()->json([
                'message' => 'Tentukan titik lokasi kedai di peta terlebih dahulu sebelum mendeteksi area sekitar.',
                'areas' => [],
            ], 422);
        }

        $areas = $this->onlineStoreService->discoverNearbyAreas($outlet, $lat, $lng, $radius);

        return response()->json([
            'areas' => $areas,
            'radius_km' => $radius,
        ]);
    }

    public function bulkStoreZones(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'zones' => ['required', 'array', 'min:1', 'max:30'],
            'zones.*.name' => ['required', 'string', 'min:2', 'max:100'],
            'zones.*.fee' => ['required', 'integer', 'min:0', 'max:500000'],
            'zones.*.distance_km' => ['nullable', 'numeric', 'min:0', 'max:100'],
        ]);

        $added = $this->onlineStoreService->bulkCreateZones($request->user()->outlet, $validated['zones']);

        return redirect()
            ->route('online-store.index', ['tab' => 'settings'])
            ->with('success', $added > 0
                ? "{$added} area sekitar berhasil ditambahkan ke daftar zona pengantaran."
                : 'Semua area yang dipilih sudah terdaftar sebelumnya.');
    }

    public function geocode(Request $request): JsonResponse
    {
        $query = (string) $request->query('q', '');
        $province = (string) $request->query('provinsi', '');

        return response()->json([
            'results' => $this->onlineStoreService->searchLocation($query, $province !== '' ? $province : null),
        ]);
    }

    public function reverseGeocode(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
        ]);

        return response()->json(
            $this->onlineStoreService->reverseGeocode((float) $validated['lat'], (float) $validated['lng'])
        );
    }

    public function updateLocation(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'delivery_max_radius_km' => ['required', 'numeric', 'min:0.5', 'max:50'],
        ], [
            'latitude.required' => 'Tentukan titik lokasi kedai di peta terlebih dahulu.',
            'longitude.required' => 'Tentukan titik lokasi kedai di peta terlebih dahulu.',
        ]);

        $request->user()->outlet->update([
            'latitude' => round((float) $validated['latitude'], 7),
            'longitude' => round((float) $validated['longitude'], 7),
            'delivery_max_radius_km' => max(0.5, min(50.0, round((float) $validated['delivery_max_radius_km'], 2))),
        ]);

        return redirect()
            ->route('online-store.index', ['tab' => 'settings'])
            ->with('success', 'Lokasi asli kedai dan radius jangkauan berhasil disimpan.');
    }

    public function destroyZone(Request $request, DeliveryZone $zone): RedirectResponse
    {
        $this->onlineStoreService->deleteZone($request->user()->outlet, $zone);

        return redirect()
            ->route('online-store.index', ['tab' => 'settings'])
            ->with('success', 'Zona pengantaran dihapus.');
    }

    public function updateOrderStatus(Request $request, OnlineOrder $order): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:processing,delivering,completed,cancelled'],
            'cancel_reason' => ['nullable', 'string', 'max:255'],
            'manual_delivery_fee' => ['nullable', 'integer', 'min:0', 'max:500000'],
        ]);

        $updated = $this->onlineStoreService->updateOrderStatus(
            $order,
            $request->user(),
            $validated['status'],
            $validated['cancel_reason'] ?? null,
            isset($validated['manual_delivery_fee']) && $validated['manual_delivery_fee'] !== ''
                ? (int) $validated['manual_delivery_fee']
                : null
        );

        $msg = match ($updated->status) {
            OnlineOrder::STATUS_PROCESSING => "Pesanan {$updated->order_code} mulai diproses.",
            OnlineOrder::STATUS_DELIVERING => "Pesanan {$updated->order_code} sedang diantar ke pelanggan.",
            OnlineOrder::STATUS_COMPLETED => "Pesanan {$updated->order_code} selesai dan otomatis tercatat di riwayat transaksi.",
            OnlineOrder::STATUS_CANCELLED => "Pesanan {$updated->order_code} telah dibatalkan.",
            default => 'Status pesanan diperbarui.',
        };

        return redirect()
            ->route('online-store.index', ['tab' => 'orders'])
            ->with('success', $msg);
    }
}
