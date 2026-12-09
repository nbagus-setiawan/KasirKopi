import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Loader2, MapPin, Search } from 'lucide-react';

const DEFAULT_CENTER = [-2.9909, 104.7567]; // Tengah Indonesia / Sumatera Selatan fallback rapi

function createPinIcon(fillColor = '#8B5A2B', label = '') {
    const svg = `
        <div style="position:relative;display:flex;flex-direction:column;align-items:center;">
            ${
                label
                    ? `<div style="margin-bottom:3px;white-space:nowrap;border-radius:6px;background:${fillColor};color:#fff;padding:2px 7px;font-size:10.5px;font-weight:800;box-shadow:0 2px 6px rgba(0,0,0,0.22);">${label}</div>`
                    : ''
            }
            <svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 3px 5px rgba(26,17,11,0.35));">
                <path d="M14 0C6.268 0 0 6.268 0 14C0 24.5 14 36 14 36C14 36 28 24.5 28 14C28 6.268 21.732 0 14 0Z" fill="${fillColor}"/>
                <circle cx="14" cy="13.5" r="5.5" fill="#FFFFFF"/>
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
    readonly = false,
    heightClass = 'h-[250px]',
    pinLabel = 'Lokasi Kedai',
    gpsButtonLabel = 'Ambil Lokasi Saya (GPS)',
    searchPlaceholder = 'Cari desa, kelurahan, jalan, atau kecamatan...',
}) {
    const mapContainerRef = useRef(null);
    const mapRef = useRef(null);
    const activeMarkerRef = useRef(null);
    const outletMarkerRef = useRef(null);
    const radiusCircleRef = useRef(null);

    const [searchText, setSearchText] = useState('');
    const [searching, setSearching] = useState(false);
    const [searchResults, setSearchResults] = useState([]);
    const [gpsLoading, setGpsLoading] = useState(false);
    const [helperMessage, setHelperMessage] = useState('');

    const hasCoords = latitude !== null && latitude !== '' && longitude !== null && longitude !== '';
    const parsedLat = hasCoords ? Number(latitude) : null;
    const parsedLng = hasCoords ? Number(longitude) : null;

    // Inisialisasi peta Leaflet sekali saja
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
            parsedLat !== null || (outletPin?.latitude && outletPin?.longitude) ? 14 : 5;

        const map = L.map(mapContainerRef.current, {
            center: initialCenter,
            zoom: initialZoom,
            scrollWheelZoom: false,
            attributionControl: true,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap',
        }).addTo(map);

        mapRef.current = map;

        setTimeout(() => {
            map.invalidateSize();
        }, 120);

        return () => {
            map.remove();
            mapRef.current = null;
            activeMarkerRef.current = null;
            outletMarkerRef.current = null;
            radiusCircleRef.current = null;
        };
    }, []);

    // Bind klik pada peta (hanya saat bukan readonly)
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return undefined;

        const handleMapClick = (e) => {
            if (readonly || typeof onChange !== 'function') return;
            const nextLat = Number(e.latlng.lat.toFixed(7));
            const nextLng = Number(e.latlng.lng.toFixed(7));
            setHelperMessage('');
            onChange({ latitude: nextLat, longitude: nextLng });
        };

        map.on('click', handleMapClick);
        return () => {
            map.off('click', handleMapClick);
        };
    }, [readonly, onChange]);

    // Sinkronisasi pin kedai (jika mode pelanggan), pin aktif, dan lingkaran radius
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        // 1. Jika ada outletPin terpisah (halaman pelanggan), tampilkan pin kedai tetap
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

        // 2. Pin aktif (kedai untuk owner, atau alamat antar untuk pelanggan)
        if (parsedLat !== null && parsedLng !== null) {
            const pinColor = outletPin ? '#15803D' : '#8B5A2B';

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

        // 3. Lingkaran radius pengantaran
        const circleCenter = outletPin?.latitude != null && outletPin?.longitude != null
            ? [Number(outletPin.latitude), Number(outletPin.longitude)]
            : parsedLat !== null && parsedLng !== null
              ? [parsedLat, parsedLng]
              : null;

        const numericRadius = Number(radiusKm);
        if (circleCenter && Number.isFinite(numericRadius) && numericRadius > 0) {
            const meters = numericRadius * 1000;
            if (!radiusCircleRef.current) {
                radiusCircleRef.current = L.circle(circleCenter, {
                    radius: meters,
                    color: '#8B5A2B',
                    weight: 2,
                    dashArray: '6 5',
                    fillColor: '#C7925B',
                    fillOpacity: 0.14,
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

        // Fokuskan tampilan peta secara halus
        if (parsedLat !== null && parsedLng !== null) {
            if (radiusCircleRef.current && !outletPin) {
                map.fitBounds(radiusCircleRef.current.getBounds(), { padding: [24, 24], maxZoom: 15 });
            } else {
                map.setView([parsedLat, parsedLng], Math.max(map.getZoom(), 14), { animate: true });
            }
        } else if (circleCenter && radiusCircleRef.current) {
            map.fitBounds(radiusCircleRef.current.getBounds(), { padding: [24, 24], maxZoom: 14 });
        }
    }, [parsedLat, parsedLng, radiusKm, readonly, outletPin?.latitude, outletPin?.longitude, pinLabel]);

    const handleSearch = async () => {
        const kw = searchText.trim();
        if (kw.length < 3 || searching) {
            setHelperMessage('Ketik minimal 3 huruf nama wilayah atau jalan untuk mencari.');
            return;
        }

        setSearching(true);
        setHelperMessage('');
        try {
            const res = await fetch(`${searchEndpoint}?q=${encodeURIComponent(kw)}`, {
                headers: { Accept: 'application/json' },
            });
            const data = await res.json().catch(() => ({}));
            const list = Array.isArray(data?.results) ? data.results : [];
            setSearchResults(list);
            if (list.length === 0) {
                setHelperMessage('Lokasi tidak ditemukan. Coba tambahkan nama kecamatan atau kabupaten.');
            }
        } catch {
            setHelperMessage('Gagal mencari alamat. Periksa koneksi internet Anda lalu coba lagi.');
        } finally {
            setSearching(false);
        }
    };

    const handleSelectResult = (item) => {
        setSearchResults([]);
        setSearchText(item.short_name || item.label);
        setHelperMessage('');
        if (typeof onChange === 'function') {
            onChange({
                latitude: item.latitude,
                longitude: item.longitude,
                addressLabel: item.label,
            });
        }
    };

    const handleUseGps = () => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            setHelperMessage('Perangkat Anda belum mendukung deteksi lokasi otomatis. Klik langsung pada peta.');
            return;
        }

        setGpsLoading(true);
        setHelperMessage('');
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setGpsLoading(false);
                if (typeof onChange === 'function') {
                    onChange({
                        latitude: Number(pos.coords.latitude.toFixed(7)),
                        longitude: Number(pos.coords.longitude.toFixed(7)),
                    });
                }
            },
            () => {
                setGpsLoading(false);
                setHelperMessage('Izin lokasi ditolak browser. Gunakan kotak pencarian atau klik langsung pada peta.');
            },
            { enableHighAccuracy: true, timeout: 10000 },
        );
    };

    return (
        <div className="space-y-2.5">
            {!readonly && (
                <div className="space-y-2">
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <div className="relative flex-1">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8E7663]"
                                aria-hidden="true"
                            />
                            <input
                                type="text"
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleSearch();
                                    }
                                }}
                                placeholder={searchPlaceholder}
                                className="h-[40px] w-full rounded-xl border border-[#DFD1C2] bg-white pr-20 pl-9 text-[12.5px] font-semibold text-[#1A110B] placeholder:font-normal placeholder:text-[#A38E7C] focus:border-[#8B5A2B] focus:outline-none"
                            />
                            <button
                                type="button"
                                onClick={handleSearch}
                                disabled={searching}
                                className="compact-control absolute top-1/2 right-1.5 -translate-y-1/2 rounded-lg bg-[#FAF1E6] px-2.5 py-1 text-[11.5px] font-extrabold text-[#8B5A2B] transition hover:bg-[#8B5A2B] hover:text-white"
                            >
                                {searching ? '...' : 'Cari'}
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={handleUseGps}
                            disabled={gpsLoading}
                            className="compact-control inline-flex h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#DFD1C2] bg-[#FAF6F0] px-3.5 text-[12px] font-bold text-[#4A3222] transition hover:border-[#8B5A2B] hover:bg-[#FAF1E6] hover:text-[#8B5A2B]"
                        >
                            {gpsLoading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                                <Crosshair className="h-3.5 w-3.5 text-[#8B5A2B]" aria-hidden="true" />
                            )}
                            <span>{gpsLoading ? 'Mencari GPS...' : gpsButtonLabel}</span>
                        </button>
                    </div>

                    {searchResults.length > 0 && (
                        <div className="divide-y divide-[#F0E7DC] overflow-hidden rounded-xl border border-[#DFD1C2] bg-white shadow-md">
                            {searchResults.map((item, idx) => (
                                <button
                                    key={`${item.latitude}-${item.longitude}-${idx}`}
                                    type="button"
                                    onClick={() => handleSelectResult(item)}
                                    className="flex w-full items-start gap-2 px-3 py-2 text-left text-[12px] transition hover:bg-[#FAF1E6]"
                                >
                                    <MapPin
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B5A2B]"
                                        aria-hidden="true"
                                    />
                                    <span className="line-clamp-2 font-semibold text-[#1A110B]">{item.label}</span>
                                </button>
                            ))}
                        </div>
                    )}

                    {helperMessage && (
                        <p className="text-[11.5px] font-semibold text-[#B45309]">{helperMessage}</p>
                    )}
                </div>
            )}

            <div className="relative overflow-hidden rounded-xl border border-[#DFD1C2] bg-[#FAF6F0]">
                <div ref={mapContainerRef} className={`${heightClass} w-full z-0`} />
                {!readonly && (
                    <div className="border-t border-[#EFE6DC] bg-white px-3 py-2 text-[11.5px] font-medium text-[#6E5644]">
                        {parsedLat !== null && parsedLng !== null ? (
                            <span className="flex flex-wrap items-center justify-between gap-2">
                                <span>
                                    Titik terpasang:{' '}
                                    <strong className="font-bold text-[#1A110B] tabular-nums">
                                        {parsedLat.toFixed(5)}, {parsedLng.toFixed(5)}
                                    </strong>
                                </span>
                                <span className="text-[#8B5A2B]">Klik atau geser pin untuk menyesuaikan</span>
                            </span>
                        ) : (
                            <span>Klik pada peta, cari alamat, atau tekan tombol GPS untuk memasang titik lokasi.</span>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
