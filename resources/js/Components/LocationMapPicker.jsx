import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Layers, Loader2, Map as MapIcon, MapPin, Search } from 'lucide-react';

const DEFAULT_CENTER = [-2.9909, 104.7567];

const INDONESIA_PROVINCES = [
    'Aceh',
    'Sumatera Utara',
    'Sumatera Barat',
    'Riau',
    'Kepulauan Riau',
    'Jambi',
    'Sumatera Selatan',
    'Kepulauan Bangka Belitung',
    'Bengkulu',
    'Lampung',
    'DKI Jakarta',
    'Banten',
    'Jawa Barat',
    'Jawa Tengah',
    'DI Yogyakarta',
    'Jawa Timur',
    'Bali',
    'Nusa Tenggara Barat',
    'Nusa Tenggara Timur',
    'Kalimantan Barat',
    'Kalimantan Tengah',
    'Kalimantan Selatan',
    'Kalimantan Timur',
    'Kalimantan Utara',
    'Sulawesi Utara',
    'Gorontalo',
    'Sulawesi Tengah',
    'Sulawesi Barat',
    'Sulawesi Selatan',
    'Sulawesi Tenggara',
    'Maluku',
    'Maluku Utara',
    'Papua',
    'Papua Barat',
    'Papua Barat Daya',
    'Papua Tengah',
    'Papua Pegunungan',
    'Papua Selatan',
];

function createPinIcon(fillColor = '#8B5A2B', label = '') {
    const svg = `
        <div style="position:relative;display:flex;flex-direction:column;align-items:center;">
            ${
                label
                    ? `<div style="margin-bottom:3px;white-space:nowrap;border-radius:6px;background:${fillColor};color:#fff;padding:2px 8px;font-size:10.5px;font-weight:800;border:1.5px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.35);">${label}</div>`
                    : ''
            }
            <svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 3px 6px rgba(0,0,0,0.45));">
                <path d="M14 0C6.268 0 0 6.268 0 14C0 24.5 14 36 14 36C14 36 28 24.5 28 14C28 6.268 21.732 0 14 0Z" fill="${fillColor}" stroke="#FFFFFF" stroke-width="1.5"/>
                <circle cx="14" cy="13.5" r="5" fill="#FFFFFF"/>
            </svg>
        </div>
    `;

    return L.divIcon({
        html: svg,
        className: '',
        iconSize: [28, label ? 58 : 36],
        iconAnchor: [14, label ? 58 : 36],
    });
}

export default function LocationMapPicker({
    latitude = null,
    longitude = null,
    onChange,
    radiusKm = null,
    outletPin = null,
    searchEndpoint = '/toko-online/cari-lokasi',
    reverseEndpoint = '/toko-online/alamat-koordinat',
    readonly = false,
    showProvinceFilter = true,
    layout = 'stacked',
    defaultMapStyle = 'satellite',
    heightClass = 'h-[240px]',
    pinLabel = 'Lokasi Kedai',
    gpsButtonLabel = 'Lokasi Saya (GPS)',
    searchPlaceholder = 'Ketik desa, kelurahan, jalan, atau kecamatan...',
    extraControls = null,
    footerActions = null,
}) {
    const mapContainerRef = useRef(null);
    const mapRef = useRef(null);
    const tileLayersRef = useRef(null);
    const activeMarkerRef = useRef(null);
    const outletMarkerRef = useRef(null);
    const radiusCircleRef = useRef(null);
    const skipAutoSearchRef = useRef(false);

    const [mapStyle, setMapStyle] = useState(defaultMapStyle);
    const [province, setProvince] = useState('');
    const [searchText, setSearchText] = useState('');
    const [searching, setSearching] = useState(false);
    const [searchResults, setSearchResults] = useState([]);
    const [gpsLoading, setGpsLoading] = useState(false);
    const [resolvedAddress, setResolvedAddress] = useState('');
    const [resolvingAddress, setResolvingAddress] = useState(false);
    const [helperMessage, setHelperMessage] = useState('');

    const hasCoords = latitude !== null && latitude !== '' && longitude !== null && longitude !== '';
    const parsedLat = hasCoords ? Number(latitude) : null;
    const parsedLng = hasCoords ? Number(longitude) : null;

    // Inisialisasi peta Leaflet dengan lapisan Satelit + Label Wilayah dan Peta Jalan
    useEffect(() => {
        if (!mapContainerRef.current || mapRef.current) {
            return undefined;
        }

        const initialCenter =
            parsedLat !== null && parsedLng !== null
                ? [parsedLat, parsedLng]
                : outletPin?.latitude && outletPin?.longitude
                  ? [Number(outletPin.latitude), Number(outletPin.longitude)]
                  : DEFAULT_CENTER;

        const initialZoom =
            parsedLat !== null || (outletPin?.latitude && outletPin?.longitude) ? 15 : 5;

        const map = L.map(mapContainerRef.current, {
            center: initialCenter,
            zoom: initialZoom,
            scrollWheelZoom: false,
            attributionControl: true,
        });

        const satelliteBase = L.tileLayer(
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            {
                maxZoom: 19,
                attribution: '&copy; Esri Satellite',
            },
        );

        const satelliteLabels = L.tileLayer(
            'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
            {
                maxZoom: 19,
                opacity: 0.92,
            },
        );

        const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap',
        });

        tileLayersRef.current = {
            satelliteBase,
            satelliteLabels,
            streetLayer,
        };

        if (defaultMapStyle === 'satellite') {
            satelliteBase.addTo(map);
            satelliteLabels.addTo(map);
        } else {
            streetLayer.addTo(map);
        }

        mapRef.current = map;

        const resizeTimer = setTimeout(() => {
            map.invalidateSize();
        }, 140);

        let observer = null;
        if (typeof ResizeObserver !== 'undefined' && mapContainerRef.current) {
            observer = new ResizeObserver(() => {
                map.invalidateSize();
            });
            observer.observe(mapContainerRef.current);
        }

        return () => {
            clearTimeout(resizeTimer);
            if (observer) observer.disconnect();
            map.remove();
            mapRef.current = null;
            tileLayersRef.current = null;
            activeMarkerRef.current = null;
            outletMarkerRef.current = null;
            radiusCircleRef.current = null;
        };
    }, []);

    // Ganti layer peta Satelit <-> Peta Jalan secara instan
    useEffect(() => {
        const map = mapRef.current;
        const layers = tileLayersRef.current;
        if (!map || !layers) return;

        if (mapStyle === 'satellite') {
            if (map.hasLayer(layers.streetLayer)) map.removeLayer(layers.streetLayer);
            if (!map.hasLayer(layers.satelliteBase)) layers.satelliteBase.addTo(map);
            if (!map.hasLayer(layers.satelliteLabels)) layers.satelliteLabels.addTo(map);
        } else {
            if (map.hasLayer(layers.satelliteBase)) map.removeLayer(layers.satelliteBase);
            if (map.hasLayer(layers.satelliteLabels)) map.removeLayer(layers.satelliteLabels);
            if (!map.hasLayer(layers.streetLayer)) layers.streetLayer.addTo(map);
        }

        // Sesuaikan kontras lingkaran radius agar tajam di mode Satelit maupun Peta Jalan
        if (radiusCircleRef.current) {
            radiusCircleRef.current.setStyle(
                mapStyle === 'satellite'
                    ? { color: '#FBBF24', fillColor: '#F59E0B', fillOpacity: 0.2, weight: 2.5 }
                    : { color: '#8B5A2B', fillColor: '#C7925B', fillOpacity: 0.14, weight: 2 },
            );
        }
    }, [mapStyle]);

    // Baca nama alamat nyata dari koordinat setiap kali koordinat berubah
    useEffect(() => {
        if (parsedLat === null || parsedLng === null || !reverseEndpoint) {
            setResolvedAddress('');
            return undefined;
        }

        let cancelled = false;
        setResolvingAddress(true);

        fetch(`${reverseEndpoint}?lat=${encodeURIComponent(parsedLat)}&lng=${encodeURIComponent(parsedLng)}`, {
            headers: { Accept: 'application/json' },
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (!cancelled && data?.short_address) {
                    setResolvedAddress(data.short_address);
                }
            })
            .catch(() => {
                // Abaikan bila offline
            })
            .finally(() => {
                if (!cancelled) setResolvingAddress(false);
            });

        return () => {
            cancelled = true;
        };
    }, [parsedLat, parsedLng, reverseEndpoint]);

    // Pencarian otomatis real-time (debounce 420ms) saat mengetik >= 3 karakter
    useEffect(() => {
        if (readonly) return undefined;
        const kw = searchText.trim();
        if (skipAutoSearchRef.current) {
            skipAutoSearchRef.current = false;
            return undefined;
        }
        if (kw.length < 3) {
            setSearchResults([]);
            setHelperMessage('');
            return undefined;
        }

        let cancelled = false;
        const timer = setTimeout(async () => {
            setSearching(true);
            setHelperMessage('');
            try {
                const params = new URLSearchParams({ q: kw });
                if (province) params.set('provinsi', province);
                const res = await fetch(`${searchEndpoint}?${params.toString()}`, {
                    headers: { Accept: 'application/json' },
                });
                const data = await res.json().catch(() => ({}));
                if (cancelled) return;
                const list = Array.isArray(data?.results) ? data.results : [];
                setSearchResults(list);
                if (list.length === 0) {
                    setHelperMessage('Lokasi tidak ditemukan. Coba ubah kata kunci atau pilih provinsi lain.');
                }
            } catch {
                if (!cancelled) {
                    setHelperMessage('Gagal memuat saran lokasi. Periksa koneksi internet Anda.');
                }
            } finally {
                if (!cancelled) setSearching(false);
            }
        }, 420);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [searchText, province, readonly, searchEndpoint]);

    // Bind klik pada peta (hanya saat bukan readonly)
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return undefined;

        const handleMapClick = (e) => {
            if (readonly || typeof onChange !== 'function') return;
            const nextLat = Number(e.latlng.lat.toFixed(7));
            const nextLng = Number(e.latlng.lng.toFixed(7));
            setSearchResults([]);
            setHelperMessage('');
            onChange({ latitude: nextLat, longitude: nextLng });
        };

        map.on('click', handleMapClick);
        return () => {
            map.off('click', handleMapClick);
        };
    }, [readonly, onChange]);

    // Sinkronisasi pin kedai, pin aktif, dan lingkaran radius
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        if (outletPin?.latitude != null && outletPin?.longitude != null) {
            const oLat = Number(outletPin.latitude);
            const oLng = Number(outletPin.longitude);

            if (!outletMarkerRef.current) {
                outletMarkerRef.current = L.marker([oLat, oLng], {
                    icon: createPinIcon('#8B5A2B', 'Kedai'),
                    interactive: false,
                }).addTo(map);
            } else {
                outletMarkerRef.current.setLatLng([oLat, oLng]);
            }
        } else if (outletMarkerRef.current) {
            outletMarkerRef.current.remove();
            outletMarkerRef.current = null;
        }

        if (parsedLat !== null && parsedLng !== null) {
            const pinColor = outletPin ? '#15803D' : '#B45309';

            if (!activeMarkerRef.current) {
                const marker = L.marker([parsedLat, parsedLng], {
                    icon: createPinIcon(pinColor, pinLabel),
                    draggable: !readonly,
                }).addTo(map);

                marker.on('dragend', (ev) => {
                    if (typeof onChange !== 'function') return;
                    const pos = ev.target.getLatLng();
                    onChange({
                        latitude: Number(pos.lat.toFixed(7)),
                        longitude: Number(pos.lng.toFixed(7)),
                    });
                });

                activeMarkerRef.current = marker;
            } else {
                activeMarkerRef.current.setLatLng([parsedLat, parsedLng]);
                if (activeMarkerRef.current.dragging) {
                    if (readonly) {
                        activeMarkerRef.current.dragging.disable();
                    } else {
                        activeMarkerRef.current.dragging.enable();
                    }
                }
            }
        } else if (activeMarkerRef.current) {
            activeMarkerRef.current.remove();
            activeMarkerRef.current = null;
        }

        const circleCenter =
            outletPin?.latitude != null && outletPin?.longitude != null
                ? [Number(outletPin.latitude), Number(outletPin.longitude)]
                : parsedLat !== null && parsedLng !== null
                  ? [parsedLat, parsedLng]
                  : null;

        const numericRadius = Number(radiusKm);
        if (circleCenter && Number.isFinite(numericRadius) && numericRadius > 0) {
            const meters = numericRadius * 1000;
            const circleStyle =
                mapStyle === 'satellite'
                    ? { color: '#FBBF24', weight: 2.5, dashArray: '7 5', fillColor: '#F59E0B', fillOpacity: 0.2 }
                    : { color: '#8B5A2B', weight: 2, dashArray: '6 5', fillColor: '#C7925B', fillOpacity: 0.14 };

            if (!radiusCircleRef.current) {
                radiusCircleRef.current = L.circle(circleCenter, {
                    radius: meters,
                    ...circleStyle,
                    interactive: false,
                }).addTo(map);
            } else {
                radiusCircleRef.current.setLatLng(circleCenter);
                radiusCircleRef.current.setRadius(meters);
            }
        } else if (radiusCircleRef.current) {
            radiusCircleRef.current.remove();
            radiusCircleRef.current = null;
        }

        if (parsedLat !== null && parsedLng !== null) {
            if (radiusCircleRef.current && !outletPin) {
                map.fitBounds(radiusCircleRef.current.getBounds(), { padding: [22, 22], maxZoom: 16 });
            } else {
                map.setView([parsedLat, parsedLng], Math.max(map.getZoom(), 15), { animate: true });
            }
        } else if (circleCenter && radiusCircleRef.current) {
            map.fitBounds(radiusCircleRef.current.getBounds(), { padding: [22, 22], maxZoom: 15 });
        }
    }, [parsedLat, parsedLng, radiusKm, readonly, outletPin?.latitude, outletPin?.longitude, pinLabel]);

    const handleSelectResult = (item) => {
        skipAutoSearchRef.current = true;
        setSearchResults([]);
        setSearchText(item.short_name || item.label);
        setResolvedAddress(item.subtitle ? `${item.short_name}, ${item.subtitle}` : item.label);
        setHelperMessage('');
        if (typeof onChange === 'function') {
            onChange({
                latitude: item.latitude,
                longitude: item.longitude,
                addressLabel: item.subtitle ? `${item.short_name}, ${item.subtitle}` : item.label,
            });
        }
    };

    const handleUseGps = () => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            setHelperMessage('Perangkat Anda belum mendukung GPS. Gunakan kolom pencarian atau klik peta.');
            return;
        }

        setGpsLoading(true);
        setHelperMessage('');
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setGpsLoading(false);
                setSearchResults([]);
                if (typeof onChange === 'function') {
                    onChange({
                        latitude: Number(pos.coords.latitude.toFixed(7)),
                        longitude: Number(pos.coords.longitude.toFixed(7)),
                    });
                }
            },
            () => {
                setGpsLoading(false);
                setHelperMessage('Izin lokasi ditolak browser. Gunakan filter provinsi & kolom pencarian.');
            },
            { enableHighAccuracy: true, timeout: 10000 },
        );
    };

    const isSplit = layout === 'split';

    const mapCanvas = (
        <div
            className={`relative overflow-hidden rounded-xl border border-[#DFD1C2] bg-[#FAF6F0] ${
                isSplit ? 'flex h-full flex-col' : ''
            }`}
        >
            {/* Switcher Satelit / Peta Jalan Mengambang di Pojok Kanan Atas */}
            <div className="absolute top-2.5 right-2.5 z-[400] inline-flex rounded-lg border border-[#E5D9CA] bg-white/95 p-0.5 shadow-md backdrop-blur-xs">
                <button
                    type="button"
                    onClick={() => setMapStyle('satellite')}
                    className={`compact-control inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-extrabold transition ${
                        mapStyle === 'satellite'
                            ? 'bg-[#8B5A2B] text-white'
                            : 'text-[#5C4433] hover:bg-[#FAF1E6]'
                    }`}
                >
                    <Layers className="h-3 w-3" aria-hidden="true" />
                    <span>Satelit</span>
                </button>
                <button
                    type="button"
                    onClick={() => setMapStyle('street')}
                    className={`compact-control inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-extrabold transition ${
                        mapStyle === 'street'
                            ? 'bg-[#8B5A2B] text-white'
                            : 'text-[#5C4433] hover:bg-[#FAF1E6]'
                    }`}
                >
                    <MapIcon className="h-3 w-3" aria-hidden="true" />
                    <span>Peta</span>
                </button>
            </div>

            <div
                ref={mapContainerRef}
                className={`${heightClass} ${isSplit ? 'min-h-[300px] flex-1' : ''} w-full z-0`}
            />

            <div className="border-t border-[#EFE6DC] bg-white px-3.5 py-2.5 text-[12px] font-medium text-[#6E5644]">
                {parsedLat !== null && parsedLng !== null ? (
                    <div className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                            <div className="truncate font-bold text-[#1A110B]">
                                {resolvingAddress
                                    ? 'Membaca nama wilayah...'
                                    : resolvedAddress || `${parsedLat.toFixed(5)}, ${parsedLng.toFixed(5)}`}
                            </div>
                            {!readonly && (
                                <div className="text-[11px] text-[#8B5A2B]">
                                    Klik atau geser pin di {mapStyle === 'satellite' ? 'peta satelit' : 'peta'} untuk
                                    memindahkan titik lokasi secara presisi
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <span>Pilih provinsi &amp; ketik nama desa/kelurahan, klik peta, atau tekan tombol GPS.</span>
                )}
            </div>
        </div>
    );

    const searchControls = !readonly && (
        <div className="space-y-2.5">
            <div className="flex flex-col gap-2 sm:flex-row">
                {showProvinceFilter && (
                    <select
                        value={province}
                        onChange={(e) => setProvince(e.target.value)}
                        aria-label="Filter provinsi wilayah Indonesia"
                        className={`h-[40px] flex-1 rounded-xl border border-[#DFD1C2] px-3 text-[12.5px] font-bold text-[#2B1C14] focus:border-[#8B5A2B] focus:bg-white focus:outline-none ${
                            isSplit ? 'bg-white' : 'bg-[#FCF9F5]'
                        }`}
                    >
                        <option value="">Semua Provinsi Indonesia</option>
                        {INDONESIA_PROVINCES.map((prov) => (
                            <option key={prov} value={prov}>
                                {prov}
                            </option>
                        ))}
                    </select>
                )}

                <button
                    type="button"
                    onClick={handleUseGps}
                    disabled={gpsLoading}
                    className={`compact-control inline-flex h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#DFD1C2] px-3.5 text-[12px] font-bold text-[#4A3222] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6] hover:text-[#8B5A2B] ${
                        isSplit ? 'bg-white' : 'bg-[#FAF6F0]'
                    }`}
                >
                    {gpsLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                        <Crosshair className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                    )}
                    <span>{gpsLoading ? 'Mencari GPS...' : gpsButtonLabel}</span>
                </button>
            </div>

            <div className="relative">
                <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8E7663]"
                    aria-hidden="true"
                />
                <input
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="h-[40px] w-full rounded-xl border border-[#DFD1C2] bg-white pr-9 pl-9 text-[12.5px] font-semibold text-[#1A110B] placeholder:font-normal placeholder:text-[#A38E7C] focus:border-[#8B5A2B] focus:outline-none"
                />
                {searching && (
                    <Loader2
                        className="absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 animate-spin text-[#8B5A2B]"
                        aria-hidden="true"
                    />
                )}
            </div>

            {searchResults.length > 0 && (
                <div className="max-h-[168px] divide-y divide-[#F0E7DC] overflow-y-auto rounded-xl border border-[#DFD1C2] bg-white shadow-md">
                    {searchResults.map((item, idx) => (
                        <button
                            key={`${item.latitude}-${item.longitude}-${idx}`}
                            type="button"
                            onClick={() => handleSelectResult(item)}
                            className="flex w-full items-start gap-2.5 px-3 py-2 text-left transition hover:bg-[#FAF1E6]"
                        >
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                            <div className="min-w-0">
                                <div className="truncate text-[12.5px] font-extrabold text-[#1A110B]">
                                    {item.short_name}
                                </div>
                                <div className="line-clamp-1 text-[11.5px] font-medium text-[#6E5644]">
                                    {item.subtitle}
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            )}

            {helperMessage && <p className="text-[11.5px] font-semibold text-[#B45309]">{helperMessage}</p>}
        </div>
    );

    if (isSplit) {
        return (
            <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
                <div className="flex flex-col lg:col-span-7">{mapCanvas}</div>
                <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#EFE6DC] bg-[#FCF9F5] p-4 lg:col-span-5">
                    <div className="space-y-3.5">
                        {searchControls}
                        {!readonly && parsedLat !== null && parsedLng !== null && (
                            <div className="flex items-start gap-2.5 rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2.5">
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5A2B]" aria-hidden="true" />
                                <div className="min-w-0 flex-1">
                                    <div className="text-[10.5px] font-extrabold tracking-wide text-[#8E7663] uppercase">
                                        Titik Kedai Terpilih
                                    </div>
                                    <div className="mt-0.5 line-clamp-2 text-[12px] font-bold text-[#1A110B]">
                                        {resolvingAddress
                                            ? 'Membaca nama wilayah...'
                                            : resolvedAddress || `${parsedLat.toFixed(5)}, ${parsedLng.toFixed(5)}`}
                                    </div>
                                </div>
                            </div>
                        )}
                        {extraControls}
                    </div>
                    {footerActions && <div className="border-t border-[#EAE0D5] pt-3.5">{footerActions}</div>}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-2.5">
            {searchControls}
            {mapCanvas}
            {extraControls}
            {footerActions}
        </div>
    );
}
