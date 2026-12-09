<?php

namespace App\Services;

use App\Models\CashierShift;
use App\Models\DeliveryZone;
use App\Models\Menu;
use App\Models\OnlineOrder;
use App\Models\OnlineOrderItem;
use App\Models\Outlet;
use App\Models\OutletPaymentAccount;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\User;
use App\Support\OutletTime;
use Carbon\Carbon;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Throwable;

class OnlineStoreService
{
    public const DELIVERY_FLAT = 'flat';

    public const DELIVERY_ZONE = 'zone';

    public const DELIVERY_DISTANCE = 'distance';

    public const DELIVERY_MANUAL = 'manual';

    /**
     * Memperbarui pengaturan toko online, koordinat lokasi asli outlet, radius/ongkir, biaya order, dan metode pembayaran.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateSettings(Outlet $outlet, array $data): Outlet
    {
        $rawSlug = trim((string) ($data['slug'] ?? $outlet->slug));
        $normalizedSlug = Str::slug($rawSlug);

        if ($normalizedSlug === '' || strlen($normalizedSlug) < 3) {
            throw ValidationException::withMessages([
                'slug' => 'Alamat link outlet minimal 3 karakter huruf atau angka.',
            ]);
        }

        $reserved = config('kasirkopi.reserved_slugs', []);
        if (in_array($normalizedSlug, $reserved, true)) {
            throw ValidationException::withMessages([
                'slug' => 'Alamat link tersebut tidak dapat digunakan. Pilih nama alamat lain.',
            ]);
        }

        $slugUsed = Outlet::query()
            ->where('slug', $normalizedSlug)
            ->where('id', '!=', $outlet->id)
            ->exists();

        if ($slugUsed) {
            throw ValidationException::withMessages([
                'slug' => 'Alamat link ini sudah digunakan outlet lain. Pilih nama alamat yang unik.',
            ]);
        }

        $allowCod = (bool) ($data['online_allow_cod'] ?? true);
        $allowTransfer = (bool) ($data['online_allow_transfer'] ?? true);
        $allowQris = (bool) ($data['online_allow_qris'] ?? true);

        if (! $allowCod && ! $allowTransfer && ! $allowQris) {
            throw ValidationException::withMessages([
                'online_allow_cod' => 'Aktifkan minimal satu metode pembayaran untuk pesanan online.',
            ]);
        }

        $deliveryMode = (string) ($data['delivery_fee_mode'] ?? self::DELIVERY_FLAT);
        $lat = isset($data['latitude']) && $data['latitude'] !== '' && $data['latitude'] !== null
            ? round((float) $data['latitude'], 7)
            : $outlet->latitude;
        $lng = isset($data['longitude']) && $data['longitude'] !== '' && $data['longitude'] !== null
            ? round((float) $data['longitude'], 7)
            : $outlet->longitude;

        if ($deliveryMode === self::DELIVERY_DISTANCE && ($lat === null || $lng === null)) {
            throw ValidationException::withMessages([
                'latitude' => 'Tentukan titik lokasi kedai di peta terlebih dahulu untuk mengaktifkan mode ongkir per jarak/radius.',
            ]);
        }

        $orderFeeType = (string) ($data['online_order_fee_type'] ?? 'none');
        $orderFeeValue = max(0, (int) ($data['online_order_fee_value'] ?? 0));
        if ($orderFeeType === 'percent' && $orderFeeValue > 50) {
            throw ValidationException::withMessages([
                'online_order_fee_value' => 'Biaya order dalam persen maksimal 50%.',
            ]);
        }
        if ($orderFeeType === 'none') {
            $orderFeeValue = 0;
        }

        $freeMin = isset($data['free_delivery_min_order']) && $data['free_delivery_min_order'] !== '' && $data['free_delivery_min_order'] !== null
            ? max(0, (int) $data['free_delivery_min_order'])
            : null;
        if ($freeMin === 0) {
            $freeMin = null;
        }

        $maxRadius = isset($data['delivery_max_radius_km']) && $data['delivery_max_radius_km'] !== ''
            ? max(0.5, min(50.0, round((float) $data['delivery_max_radius_km'], 2)))
            : (float) ($outlet->delivery_max_radius_km ?? 5.0);

        $outlet->update([
            'slug' => $normalizedSlug,
            'latitude' => $lat,
            'longitude' => $lng,
            'online_store_enabled' => (bool) ($data['online_store_enabled'] ?? false),
            'online_store_whatsapp' => trim((string) ($data['online_store_whatsapp'] ?? '')) ?: null,
            'online_store_description' => trim((string) ($data['online_store_description'] ?? '')) ?: null,
            'delivery_fee_mode' => $deliveryMode,
            'delivery_flat_fee' => max(0, (int) ($data['delivery_flat_fee'] ?? 0)),
            'delivery_max_radius_km' => $maxRadius,
            'delivery_base_fee' => max(0, (int) ($data['delivery_base_fee'] ?? 3000)),
            'delivery_per_km_fee' => max(0, (int) ($data['delivery_per_km_fee'] ?? 2000)),
            'free_delivery_min_order' => $freeMin,
            'online_order_fee_type' => $orderFeeType,
            'online_order_fee_value' => $orderFeeValue,
            'online_allow_cod' => $allowCod,
            'online_allow_transfer' => $allowTransfer,
            'online_allow_qris' => $allowQris,
        ]);

        return $outlet->fresh();
    }

    public function toggleStatus(Outlet $outlet, bool $enabled): Outlet
    {
        $outlet->update([
            'online_store_enabled' => $enabled,
        ]);

        return $outlet->fresh();
    }

    public function createZone(Outlet $outlet, string $name, int $fee, ?float $distanceKm = null): DeliveryZone
    {
        $cleanName = trim($name);
        if ($cleanName === '') {
            throw ValidationException::withMessages([
                'name' => 'Nama zona atau area pengantaran wajib diisi.',
            ]);
        }

        $nextOrder = (int) ($outlet->deliveryZones()->max('sort_order') ?? 0) + 1;

        return DeliveryZone::query()->create([
            'outlet_id' => $outlet->id,
            'name' => mb_substr($cleanName, 0, 100),
            'fee' => max(0, $fee),
            'distance_km' => $distanceKm !== null ? round(max(0, $distanceKm), 2) : null,
            'is_active' => true,
            'sort_order' => $nextOrder,
        ]);
    }

    public function updateZone(Outlet $outlet, DeliveryZone $zone, string $name, int $fee): DeliveryZone
    {
        if ($zone->outlet_id !== $outlet->id) {
            throw new AccessDeniedHttpException('Zona pengantaran ini bukan milik outlet Anda.');
        }

        $cleanName = trim($name);
        if ($cleanName === '') {
            throw ValidationException::withMessages([
                'name' => 'Nama zona atau area pengantaran wajib diisi.',
            ]);
        }

        $zone->update([
            'name' => mb_substr($cleanName, 0, 100),
            'fee' => max(0, $fee),
        ]);

        return $zone->fresh();
    }

    /**
     * Menyimpan beberapa zona pengantaran sekaligus (dari hasil deteksi otomatis radius outlet).
     *
     * @param  array<int, array{name: string, fee: int, distance_km?: float|null}>  $zonesData
     */
    public function bulkCreateZones(Outlet $outlet, array $zonesData): int
    {
        $existingNames = $outlet->deliveryZones()
            ->pluck('name')
            ->map(fn ($n) => mb_strtolower(trim((string) $n)))
            ->flip();

        $nextOrder = (int) ($outlet->deliveryZones()->max('sort_order') ?? 0);
        $added = 0;

        foreach ($zonesData as $row) {
            $name = trim((string) ($row['name'] ?? ''));
            if ($name === '') {
                continue;
            }
            $key = mb_strtolower($name);
            if ($existingNames->has($key)) {
                continue;
            }

            $nextOrder++;
            DeliveryZone::query()->create([
                'outlet_id' => $outlet->id,
                'name' => mb_substr($name, 0, 100),
                'fee' => max(0, (int) ($row['fee'] ?? 0)),
                'distance_km' => isset($row['distance_km']) ? round(max(0, (float) $row['distance_km']), 2) : null,
                'is_active' => true,
                'sort_order' => $nextOrder,
            ]);
            $existingNames->put($key, true);
            $added++;
        }

        return $added;
    }

    public function deleteZone(Outlet $outlet, DeliveryZone $zone): void
    {
        if ($zone->outlet_id !== $outlet->id) {
            throw new AccessDeniedHttpException('Zona pengantaran ini bukan milik outlet Anda.');
        }

        $zone->delete();
    }

    /**
     * Menghitung jarak tempuh nyata (km) antara dua koordinat.
     * Memakai Haversine dengan faktor rute jalan 1,22x agar cepat, akurat, dan stabil tanpa ketergantungan layanan luar.
     */
    public function calculateDistanceKm(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $earthRadiusKm = 6371.0;
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);

        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;
        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        $straightKm = $earthRadiusKm * $c;
        $roadAdjustedKm = $straightKm * 1.22;

        return round($roadAdjustedKm, 1);
    }

    /**
     * Menghitung ongkir otomatis berdasarkan jarak (tarif dasar + jarak x tarif per km), dibulatkan rapi ke Rp500 terdekat.
     */
    public function calculateDistanceDeliveryFee(Outlet $outlet, float $distanceKm): int
    {
        $base = (int) ($outlet->delivery_base_fee ?? 3000);
        $perKm = (int) ($outlet->delivery_per_km_fee ?? 2000);

        $raw = $base + (int) round($distanceKm * $perKm);

        return (int) (round($raw / 500) * 500);
    }

    /**
     * Mencari alamat/wilayah Indonesia lewat OpenStreetMap Nominatim (gratis, tanpa kunci berbayar).
     *
     * @return array<int, array{label: string, short_name: string, subtitle: string, latitude: float, longitude: float}>
     */
    public function searchLocation(string $query, ?string $province = null): array
    {
        $clean = trim($query);
        if (mb_strlen($clean) < 3) {
            return [];
        }

        $cleanProvince = trim((string) ($province ?? ''));
        $searchString = $cleanProvince !== '' ? "{$clean}, {$cleanProvince}, Indonesia" : "{$clean}, Indonesia";

        try {
            $response = Http::timeout(6)
                ->withHeaders([
                    'User-Agent' => 'KasirKopiPOS/1.0 (https://kasirkopi.id)',
                    'Accept-Language' => 'id',
                ])
                ->get('https://nominatim.openstreetmap.org/search', [
                    'q' => $searchString,
                    'format' => 'json',
                    'addressdetails' => 1,
                    'countrycodes' => 'id',
                    'limit' => 6,
                ]);

            if (! $response->successful()) {
                return [];
            }

            $items = $response->json();
            if (! is_array($items)) {
                return [];
            }

            return collect($items)
                ->filter(fn ($row) => isset($row['lat'], $row['lon'], $row['display_name']))
                ->map(function ($row): array {
                    $addr = is_array($row['address'] ?? null) ? $row['address'] : [];
                    $primary = trim((string) ($row['name'] ?: ($addr['village'] ?? $addr['suburb'] ?? $addr['town'] ?? $addr['road'] ?? '')));
                    if ($primary === '') {
                        $primary = trim((string) strtok((string) $row['display_name'], ','));
                    }

                    $subParts = array_values(array_unique(array_filter([
                        $addr['village'] ?? $addr['suburb'] ?? null,
                        $addr['city_district'] ?? $addr['municipality'] ?? $addr['town'] ?? null,
                        $addr['county'] ?? $addr['city'] ?? null,
                        $addr['state'] ?? null,
                    ], fn ($v) => is_string($v) && trim($v) !== '' && mb_strtolower(trim($v)) !== mb_strtolower($primary))));

                    return [
                        'label' => (string) $row['display_name'],
                        'short_name' => $primary,
                        'subtitle' => count($subParts) > 0 ? implode(', ', $subParts) : (string) $row['display_name'],
                        'latitude' => round((float) $row['lat'], 7),
                        'longitude' => round((float) $row['lon'], 7),
                    ];
                })
                ->values()
                ->all();
        } catch (Throwable) {
            return [];
        }
    }

    /**
     * Membaca nama alamat nyata Indonesia (desa/kelurahan, kecamatan, kabupaten, provinsi) dari titik koordinat.
     *
     * @return array{short_address: string, full_address: string}
     */
    public function reverseGeocode(float $lat, float $lng): array
    {
        try {
            $response = Http::timeout(5)
                ->withHeaders([
                    'User-Agent' => 'KasirKopiPOS/1.0 (https://kasirkopi.id)',
                    'Accept-Language' => 'id',
                ])
                ->get('https://nominatim.openstreetmap.org/reverse', [
                    'lat' => $lat,
                    'lon' => $lng,
                    'format' => 'json',
                    'addressdetails' => 1,
                ]);

            if (! $response->successful()) {
                return ['short_address' => '', 'full_address' => ''];
            }

            $data = $response->json();
            $addr = is_array($data['address'] ?? null) ? $data['address'] : [];
            $parts = array_values(array_unique(array_filter([
                $addr['road'] ?? null,
                $addr['village'] ?? $addr['suburb'] ?? $addr['hamlet'] ?? null,
                $addr['city_district'] ?? $addr['municipality'] ?? $addr['town'] ?? null,
                $addr['county'] ?? $addr['city'] ?? null,
                $addr['state'] ?? null,
            ], fn ($v) => is_string($v) && trim($v) !== '')));

            $full = (string) ($data['display_name'] ?? '');
            $short = count($parts) > 0 ? implode(', ', $parts) : $full;

            return [
                'short_address' => $short,
                'full_address' => $full,
            ];
        } catch (Throwable) {
            return ['short_address' => '', 'full_address' => ''];
        }
    }

    /**
     * Mendeteksi daftar desa/kelurahan/area nyata di sekitar koordinat outlet dalam radius tertentu.
     *
     * @return array<int, array{name: string, distance_km: float, suggested_fee: int, already_added: bool}>
     */
    public function discoverNearbyAreas(Outlet $outlet, float $lat, float $lng, float $radiusKm): array
    {
        $radiusMeters = (int) min(25000, max(500, round($radiusKm * 1000)));
        $existingNames = $outlet->deliveryZones()
            ->pluck('name')
            ->map(fn ($n) => mb_strtolower(trim((string) $n)))
            ->flip();

        $candidates = [];

        // 1. Ambil nama desa/kelurahan/dusun nyata dari OpenStreetMap Overpass dalam radius meter
        try {
            $overpassQuery = sprintf(
                '[out:json][timeout:8];(node["place"~"^(village|suburb|hamlet|quarter|neighbourhood|town)$"](around:%d,%.6f,%.6f););out body;',
                $radiusMeters,
                $lat,
                $lng
            );

            $response = Http::timeout(9)
                ->withHeaders(['User-Agent' => 'KasirKopiPOS/1.0 (https://kasirkopi.id)'])
                ->asForm()
                ->post('https://overpass-api.de/api/interpreter', [
                    'data' => $overpassQuery,
                ]);

            if ($response->successful()) {
                $elements = $response->json('elements');
                if (is_array($elements)) {
                    foreach ($elements as $el) {
                        $placeName = trim((string) ($el['tags']['name'] ?? ''));
                        if ($placeName === '' || ! isset($el['lat'], $el['lon'])) {
                            continue;
                        }
                        $dist = $this->calculateDistanceKm($lat, $lng, (float) $el['lat'], (float) $el['lon']);
                        $key = mb_strtolower($placeName);
                        if (! isset($candidates[$key]) || $dist < $candidates[$key]['distance_km']) {
                            $candidates[$key] = [
                                'name' => $placeName,
                                'distance_km' => $dist,
                                'suggested_fee' => $this->calculateDistanceDeliveryFee($outlet, $dist),
                                'already_added' => $existingNames->has($key),
                            ];
                        }
                    }
                }
            }
        } catch (Throwable) {
            // Lanjut ke fallback reverse geocode titik sekitar
        }

        // 2. Fallback ringan bila Overpass sedang sibuk: reverse geocode pusat lokasi outlet
        if (count($candidates) === 0) {
            try {
                $rev = Http::timeout(6)
                    ->withHeaders([
                        'User-Agent' => 'KasirKopiPOS/1.0 (https://kasirkopi.id)',
                        'Accept-Language' => 'id',
                    ])
                    ->get('https://nominatim.openstreetmap.org/reverse', [
                        'lat' => $lat,
                        'lon' => $lng,
                        'format' => 'json',
                        'addressdetails' => 1,
                    ]);

                if ($rev->successful()) {
                    $addr = $rev->json('address');
                    if (is_array($addr)) {
                        $localParts = array_filter([
                            $addr['village'] ?? null,
                            $addr['suburb'] ?? null,
                            $addr['neighbourhood'] ?? null,
                            $addr['town'] ?? null,
                            $addr['city_district'] ?? null,
                        ]);
                        $stepKm = 0.5;
                        foreach (array_unique($localParts) as $part) {
                            $clean = trim((string) $part);
                            if ($clean === '') {
                                continue;
                            }
                            $key = mb_strtolower($clean);
                            $candidates[$key] = [
                                'name' => $clean,
                                'distance_km' => $stepKm,
                                'suggested_fee' => $this->calculateDistanceDeliveryFee($outlet, $stepKm),
                                'already_added' => $existingNames->has($key),
                            ];
                            $stepKm = min($radiusKm, $stepKm + 1.5);
                        }
                    }
                }
            } catch (Throwable) {
                // Kembalikan daftar kosong dengan pesan sopan
            }
        }

        return collect(array_values($candidates))
            ->sortBy('distance_km')
            ->take(15)
            ->values()
            ->all();
    }

    /**
     * Membuat pesanan online baru dari pelanggan di halaman toko publik outlet.
     *
     * @param  array<string, mixed>  $data
     */
    public function placePublicOrder(Outlet $outlet, array $data, ?UploadedFile $proofFile = null): OnlineOrder
    {
        if (! $outlet->hasPlanAtLeast('starter') || ! $outlet->online_store_enabled) {
            throw ValidationException::withMessages([
                'items' => 'Toko online kedai ini sedang tidak menerima pesanan.',
            ]);
        }

        $requestedItems = $data['items'] ?? [];
        if (! is_array($requestedItems) || count($requestedItems) === 0) {
            throw ValidationException::withMessages([
                'items' => 'Pilih minimal satu menu sebelum mengirim pesanan.',
            ]);
        }

        $paymentMethod = (string) ($data['payment_method'] ?? OnlineOrder::PAYMENT_COD);
        if ($paymentMethod === OnlineOrder::PAYMENT_COD && ! $outlet->online_allow_cod) {
            throw ValidationException::withMessages(['payment_method' => 'Pembayaran COD tidak tersedia di outlet ini.']);
        }
        if ($paymentMethod === OnlineOrder::PAYMENT_TRANSFER && ! $outlet->online_allow_transfer) {
            throw ValidationException::withMessages(['payment_method' => 'Pembayaran Transfer tidak tersedia di outlet ini.']);
        }
        if ($paymentMethod === OnlineOrder::PAYMENT_QRIS && ! $outlet->online_allow_qris) {
            throw ValidationException::withMessages(['payment_method' => 'Pembayaran QRIS tidak tersedia di outlet ini.']);
        }

        $paymentAccountInfo = null;
        if ($paymentMethod === OnlineOrder::PAYMENT_TRANSFER) {
            $accountId = $data['payment_account_id'] ?? null;
            $account = $accountId
                ? OutletPaymentAccount::query()
                    ->where('outlet_id', $outlet->id)
                    ->where('is_active', true)
                    ->find($accountId)
                : $outlet->activePaymentAccounts()->first();

            if (! $account) {
                throw ValidationException::withMessages([
                    'payment_account_id' => 'Rekening transfer tujuan tidak tersedia.',
                ]);
            }
            $paymentAccountInfo = $account->formattedSummary();
        } elseif ($paymentMethod === OnlineOrder::PAYMENT_QRIS) {
            $paymentAccountInfo = 'QRIS Statis '.$outlet->name;
        }

        if (in_array($paymentMethod, [OnlineOrder::PAYMENT_TRANSFER, OnlineOrder::PAYMENT_QRIS], true) && ! $proofFile) {
            throw ValidationException::withMessages([
                'payment_proof' => 'Unggah bukti transfer atau pembayaran QRIS terlebih dahulu.',
            ]);
        }

        return DB::transaction(function () use ($outlet, $data, $requestedItems, $paymentMethod, $paymentAccountInfo, $proofFile): OnlineOrder {
            $menuIds = collect($requestedItems)->pluck('menu_id')->unique()->values();
            $menusById = Menu::query()
                ->where('outlet_id', $outlet->id)
                ->where('is_active', true)
                ->whereIn('id', $menuIds)
                ->get()
                ->keyBy('id');

            $qtyPerMenu = [];
            foreach ($requestedItems as $row) {
                $qtyPerMenu[$row['menu_id']] = ($qtyPerMenu[$row['menu_id']] ?? 0) + max(1, (int) ($row['qty'] ?? 1));
            }

            $preparedItems = [];
            $subtotalAmount = 0;

            foreach ($requestedItems as $row) {
                /** @var Menu|null $menu */
                $menu = $menusById->get($row['menu_id'] ?? '');
                if (! $menu) {
                    throw ValidationException::withMessages([
                        'items' => 'Sebagian menu yang dipilih sedang tidak tersedia. Muat ulang halaman lalu coba lagi.',
                    ]);
                }

                $qty = max(1, (int) ($row['qty'] ?? 1));
                $lineSubtotal = $menu->price * $qty;
                $subtotalAmount += $lineSubtotal;
                $note = trim((string) ($row['notes'] ?? ''));

                $preparedItems[] = [
                    'menu_id' => $menu->id,
                    'menu_name_snapshot' => $menu->name,
                    'price_snapshot' => $menu->price,
                    'qty' => $qty,
                    'subtotal' => $lineSubtotal,
                    'notes' => $note !== '' ? mb_substr($note, 0, 255) : null,
                ];
            }

            foreach ($qtyPerMenu as $menuId => $neededQty) {
                /** @var Menu $menu */
                $menu = $menusById->get($menuId);
                if ($menu->track_stock && (int) ($menu->stock_qty ?? 0) < $neededQty) {
                    throw ValidationException::withMessages([
                        'items' => "Stok {$menu->name} tersisa ".(int) ($menu->stock_qty ?? 0).", tidak cukup untuk {$neededQty} pesanan.",
                    ]);
                }
            }

            // Hitung ongkos kirim sesuai pengaturan outlet
            $deliveryMode = $outlet->delivery_fee_mode ?: self::DELIVERY_FLAT;
            $deliveryFee = 0;
            $deliveryZoneName = null;
            $customerLat = isset($data['customer_latitude']) && $data['customer_latitude'] !== '' && $data['customer_latitude'] !== null
                ? round((float) $data['customer_latitude'], 7)
                : null;
            $customerLng = isset($data['customer_longitude']) && $data['customer_longitude'] !== '' && $data['customer_longitude'] !== null
                ? round((float) $data['customer_longitude'], 7)
                : null;
            $deliveryDistanceKm = null;

            if ($deliveryMode === self::DELIVERY_DISTANCE) {
                if ($outlet->latitude === null || $outlet->longitude === null) {
                    throw ValidationException::withMessages([
                        'delivery_address' => 'Lokasi kedai belum diatur. Hubungi kedai untuk pemesanan.',
                    ]);
                }

                if ($customerLat === null || $customerLng === null) {
                    throw ValidationException::withMessages([
                        'customer_latitude' => 'Tentukan titik lokasi pengantaran di peta atau gunakan GPS agar ongkir dapat dihitung.',
                    ]);
                }

                $deliveryDistanceKm = $this->calculateDistanceKm(
                    (float) $outlet->latitude,
                    (float) $outlet->longitude,
                    $customerLat,
                    $customerLng
                );

                $maxRadius = (float) ($outlet->delivery_max_radius_km ?? 5.0);
                if ($deliveryDistanceKm > $maxRadius) {
                    $distText = str_replace('.', ',', (string) $deliveryDistanceKm);
                    $maxText = str_replace('.', ',', (string) $maxRadius);
                    throw ValidationException::withMessages([
                        'customer_latitude' => "Lokasi pengantaran berjarak {$distText} km, melebihi batas maksimal radius kedai ({$maxText} km).",
                    ]);
                }

                $deliveryFee = $this->calculateDistanceDeliveryFee($outlet, $deliveryDistanceKm);
            } elseif ($deliveryMode === self::DELIVERY_ZONE) {
                $zoneId = $data['delivery_zone_id'] ?? null;
                $zone = $zoneId
                    ? DeliveryZone::query()
                        ->where('outlet_id', $outlet->id)
                        ->where('is_active', true)
                        ->find($zoneId)
                    : null;

                if (! $zone) {
                    throw ValidationException::withMessages([
                        'delivery_zone_id' => 'Pilih area atau zona pengantaran terlebih dahulu.',
                    ]);
                }

                $deliveryZoneName = $zone->name;
                $deliveryFee = (int) $zone->fee;
                $deliveryDistanceKm = $zone->distance_km;
            } elseif ($deliveryMode === self::DELIVERY_FLAT) {
                $deliveryFee = (int) ($outlet->delivery_flat_fee ?? 0);
            } else {
                $deliveryFee = 0;
            }

            // Gratis ongkir di atas minimal belanja (berlaku untuk flat, zone, & distance)
            if (
                $deliveryMode !== self::DELIVERY_MANUAL
                && $outlet->free_delivery_min_order
                && $subtotalAmount >= (int) $outlet->free_delivery_min_order
            ) {
                $deliveryFee = 0;
            }

            // Hitung biaya order online (bukan pajak)
            $orderFee = 0;
            if ($outlet->online_order_fee_type === 'nominal') {
                $orderFee = (int) ($outlet->online_order_fee_value ?? 0);
            } elseif ($outlet->online_order_fee_type === 'percent') {
                $orderFee = (int) round($subtotalAmount * (((int) ($outlet->online_order_fee_value ?? 0)) / 100));
            }

            $totalAmount = $subtotalAmount + $deliveryFee + $orderFee;

            $proofPath = null;
            if ($proofFile) {
                $proofPath = $proofFile->store('online-order-proofs', 'public');
            }

            $orderedAtUtc = now('UTC');
            $orderCode = $this->generateOrderCode($outlet, $orderedAtUtc);

            $order = OnlineOrder::query()->create([
                'outlet_id' => $outlet->id,
                'order_code' => $orderCode,
                'status' => OnlineOrder::STATUS_RECEIVED,
                'customer_name' => mb_substr(trim((string) $data['customer_name']), 0, 120),
                'customer_phone' => mb_substr(trim((string) $data['customer_phone']), 0, 30),
                'delivery_address' => trim((string) $data['delivery_address']),
                'delivery_notes' => trim((string) ($data['delivery_notes'] ?? '')) ?: null,
                'delivery_zone_name' => $deliveryZoneName,
                'customer_latitude' => $customerLat,
                'customer_longitude' => $customerLng,
                'delivery_distance_km' => $deliveryDistanceKm,
                'delivery_fee_mode' => $deliveryMode,
                'subtotal_amount' => $subtotalAmount,
                'delivery_fee' => $deliveryFee,
                'order_fee' => $orderFee,
                'total_amount' => $totalAmount,
                'payment_method' => $paymentMethod,
                'payment_account_info' => $paymentAccountInfo,
                'payment_proof_path' => $proofPath,
                'ordered_at' => $orderedAtUtc,
            ]);

            foreach ($preparedItems as $itemData) {
                OnlineOrderItem::query()->create([
                    'online_order_id' => $order->id,
                    ...$itemData,
                ]);
            }

            return $order->load(['items', 'outlet']);
        });
    }

    /**
     * Memperbarui status pesanan antar (diterima -> diproses -> diantar -> selesai / dibatalkan).
     */
    public function updateOrderStatus(
        OnlineOrder $order,
        User $actor,
        string $nextStatus,
        ?string $cancelReason = null,
        ?int $manualDeliveryFee = null
    ): OnlineOrder {
        if ($order->outlet_id !== $actor->outlet_id) {
            throw new AccessDeniedHttpException('Pesanan ini tidak terdaftar di outlet Anda.');
        }

        return DB::transaction(function () use ($order, $actor, $nextStatus, $cancelReason, $manualDeliveryFee): OnlineOrder {
            /** @var OnlineOrder $locked */
            $locked = OnlineOrder::query()
                ->with(['items', 'outlet'])
                ->where('id', $order->id)
                ->where('outlet_id', $actor->outlet_id)
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($locked->status, [OnlineOrder::STATUS_COMPLETED, OnlineOrder::STATUS_CANCELLED], true)) {
                throw ValidationException::withMessages([
                    'status' => 'Pesanan ini sudah selesai atau dibatalkan sehingga tidak dapat diubah lagi.',
                ]);
            }

            $updates = [
                'status' => $nextStatus,
                'handled_by' => $actor->id,
            ];

            if ($manualDeliveryFee !== null && $locked->delivery_fee_mode === self::DELIVERY_MANUAL) {
                $safeFee = max(0, $manualDeliveryFee);
                $updates['delivery_fee'] = $safeFee;
                $updates['total_amount'] = (int) $locked->subtotal_amount + $safeFee + (int) $locked->order_fee;
            }

            if ($nextStatus === OnlineOrder::STATUS_PROCESSING && ! $locked->payment_confirmed_at && $locked->payment_method !== OnlineOrder::PAYMENT_COD) {
                $updates['payment_confirmed_at'] = now('UTC');
            }

            if ($nextStatus === OnlineOrder::STATUS_CANCELLED) {
                $updates['cancelled_at'] = now('UTC');
                $updates['cancel_reason'] = trim((string) ($cancelReason ?? '')) ?: 'Dibatalkan oleh outlet';
            }

            if ($nextStatus === OnlineOrder::STATUS_COMPLETED) {
                $completedAtUtc = now('UTC');
                $updates['completed_at'] = $completedAtUtc;
                if (! $locked->payment_confirmed_at) {
                    $updates['payment_confirmed_at'] = $completedAtUtc;
                }

                if (! $locked->transaction_id) {
                    $finalTotal = (int) ($updates['total_amount'] ?? $locked->total_amount);
                    $txPaymentMethod = match ($locked->payment_method) {
                        OnlineOrder::PAYMENT_QRIS => Transaction::PAYMENT_QRIS,
                        OnlineOrder::PAYMENT_TRANSFER => Transaction::PAYMENT_TRANSFER,
                        default => Transaction::PAYMENT_CASH,
                    };

                    $activeShiftId = CashierShift::query()
                        ->where('outlet_id', $locked->outlet_id)
                        ->where('user_id', $actor->id)
                        ->where('status', CashierShift::STATUS_OPEN)
                        ->latest('opened_at')
                        ->value('id');

                    $invoiceNo = $this->generateOnlineInvoiceNumber($locked->outlet, $completedAtUtc);

                    $transaction = Transaction::query()->create([
                        'outlet_id' => $locked->outlet_id,
                        'cashier_id' => $actor->id,
                        'shift_id' => $activeShiftId,
                        'invoice_number' => $invoiceNo,
                        'transacted_at' => $completedAtUtc,
                        'order_type' => Transaction::ORDER_TAKE_AWAY,
                        'subtotal_amount' => $finalTotal,
                        'discount_type' => Transaction::DISCOUNT_NONE,
                        'discount_value' => 0,
                        'discount_amount' => 0,
                        'total_amount' => $finalTotal,
                        'payment_method' => $txPaymentMethod,
                        'payment_account_info' => $locked->payment_account_info ?: 'Pesanan Antar Online',
                        'customer_name' => $locked->customer_name,
                        'customer_phone' => $locked->customer_phone,
                        'cash_received' => $txPaymentMethod === Transaction::PAYMENT_CASH ? $finalTotal : null,
                        'change_amount' => $txPaymentMethod === Transaction::PAYMENT_CASH ? 0 : null,
                        'paid_amount' => $finalTotal,
                        'due_amount' => 0,
                        'status' => Transaction::STATUS_COMPLETED,
                    ]);

                    foreach ($locked->items as $item) {
                        TransactionItem::query()->create([
                            'transaction_id' => $transaction->id,
                            'menu_id' => $item->menu_id,
                            'menu_name_snapshot' => $item->menu_name_snapshot,
                            'price_snapshot' => $item->price_snapshot,
                            'qty' => $item->qty,
                            'subtotal' => $item->subtotal,
                            'notes' => $item->notes,
                        ]);

                        if ($item->menu_id) {
                            $menu = Menu::query()
                                ->where('outlet_id', $locked->outlet_id)
                                ->where('id', $item->menu_id)
                                ->lockForUpdate()
                                ->first();

                            if ($menu && $menu->track_stock) {
                                $nextStock = max(0, (int) ($menu->stock_qty ?? 0) - (int) $item->qty);
                                $menu->update(['stock_qty' => $nextStock]);
                            }
                        }
                    }

                    $updates['transaction_id'] = $transaction->id;
                }
            }

            $locked->update($updates);

            return $locked->fresh(['items', 'handler:id,name', 'outlet']);
        });
    }

    /**
     * Format pesanan online siap tampil di UI.
     *
     * @return array<string, mixed>
     */
    public function formatOrder(OnlineOrder $order, Outlet $outlet): array
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $tzShort = $outlet->timezoneShort();
        $orderedLocal = Carbon::parse($order->ordered_at, 'UTC')->setTimezone($tz);

        $digitsPhone = preg_replace('/\D/', '', (string) $order->customer_phone) ?: '';
        if (str_starts_with($digitsPhone, '0')) {
            $digitsPhone = '62'.substr($digitsPhone, 1);
        }

        return [
            'id' => $order->id,
            'order_code' => $order->order_code,
            'status' => $order->status,
            'status_label' => $order->statusLabel(),
            'customer_name' => $order->customer_name,
            'customer_phone' => $order->customer_phone,
            'customer_wa_url' => $digitsPhone !== '' ? "https://wa.me/{$digitsPhone}" : null,
            'delivery_address' => $order->delivery_address,
            'delivery_notes' => $order->delivery_notes,
            'delivery_zone_name' => $order->delivery_zone_name,
            'customer_latitude' => $order->customer_latitude,
            'customer_longitude' => $order->customer_longitude,
            'customer_maps_url' => $order->customer_latitude !== null && $order->customer_longitude !== null
                ? "https://www.google.com/maps?q={$order->customer_latitude},{$order->customer_longitude}"
                : null,
            'delivery_distance_km' => $order->delivery_distance_km,
            'delivery_fee_mode' => $order->delivery_fee_mode,
            'subtotal_amount' => (int) $order->subtotal_amount,
            'delivery_fee' => (int) $order->delivery_fee,
            'order_fee' => (int) $order->order_fee,
            'total_amount' => (int) $order->total_amount,
            'payment_method' => $order->payment_method,
            'payment_method_label' => $order->paymentMethodLabel(),
            'payment_account_info' => $order->payment_account_info,
            'payment_proof_url' => $order->paymentProofUrl(),
            'handled_by_name' => $order->handler?->name,
            'ordered_at_label' => $orderedLocal->format('d/m/Y H:i').' '.$tzShort,
            'ordered_time_only' => $orderedLocal->format('H:i').' '.$tzShort,
            'cancel_reason' => $order->cancel_reason,
            'transaction_id' => $order->transaction_id,
            'items' => $order->items->map(fn (OnlineOrderItem $item) => [
                'id' => $item->id,
                'name' => $item->menu_name_snapshot,
                'price' => (int) $item->price_snapshot,
                'qty' => (int) $item->qty,
                'subtotal' => (int) $item->subtotal,
                'notes' => $item->notes,
            ])->values()->all(),
        ];
    }

    private function generateOrderCode(Outlet $outlet, Carbon $utcTime): string
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $datePart = $utcTime->copy()->setTimezone($tz)->format('Ymd');

        for ($i = 0; $i < 15; $i++) {
            $suffix = str_pad((string) random_int(1, 9999), 4, '0', STR_PAD_LEFT);
            $code = "ORD-{$datePart}-{$suffix}";
            if (! OnlineOrder::query()->where('order_code', $code)->exists()) {
                return $code;
            }
        }

        return 'ORD-'.$datePart.'-'.strtoupper(Str::random(5));
    }

    private function generateOnlineInvoiceNumber(Outlet $outlet, Carbon $utcTime): string
    {
        $tz = OutletTime::normalizeTimezone($outlet->timezone);
        $datePart = $utcTime->copy()->setTimezone($tz)->format('Ymd');
        $prefix = strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $outlet->name) ?: 'KSR', 0, 3));

        for ($i = 0; $i < 15; $i++) {
            $suffix = str_pad((string) random_int(1, 9999), 4, '0', STR_PAD_LEFT);
            $invoice = "INV-{$prefix}-{$datePart}-O{$suffix}";
            if (! Transaction::query()->where('invoice_number', $invoice)->exists()) {
                return $invoice;
            }
        }

        return "INV-{$prefix}-{$datePart}-".strtoupper(Str::random(5));
    }
}
