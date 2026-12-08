import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import { MonitorSmartphone, TrendingUp } from 'lucide-react';
import { formatRupiah } from '../utils/format';

function formatShortRupiah(value) {
    const abs = Math.abs(Number(value) || 0);
    if (abs >= 1_000_000_000) {
        return `Rp${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',')}M`;
    }
    if (abs >= 1_000_000) {
        return `Rp${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',')}jt`;
    }
    if (abs >= 1_000) {
        return `Rp${Math.round(abs / 1_000)}rb`;
    }
    return `Rp${abs}`;
}

function buildSmoothPath(points) {
    if (points.length === 0) {
        return '';
    }
    if (points.length === 1) {
        return `M ${points[0].x} ${points[0].y}`;
    }

    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i === 0 ? i : i - 1];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = p1.y + (p2.y - p0.y) / 6;
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = p2.y - (p3.y - p1.y) / 6;

        d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
}

function useContainerWidth(ref, fallback = 640) {
    const [width, setWidth] = useState(fallback);

    useEffect(() => {
        const el = ref.current;
        if (!el) {
            return undefined;
        }
        const update = () => {
            const next = Math.round(el.getBoundingClientRect().width);
            if (next > 0) {
                setWidth(next);
            }
        };
        update();

        if (typeof ResizeObserver === 'undefined') {
            window.addEventListener('resize', update);
            return () => window.removeEventListener('resize', update);
        }

        const observer = new ResizeObserver(update);
        observer.observe(el);
        return () => observer.disconnect();
    }, [ref]);

    return width;
}

function EmptyChartPreview({ title, subtitle }) {
    return (
        <div className="relative overflow-hidden rounded-2xl border border-[#EFE6DC] bg-gradient-to-b from-[#FCF9F5] to-white px-5 py-10">
            {/* Siluet kurva lembut sebagai latar dekoratif */}
            <svg
                viewBox="0 0 600 140"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[115px] w-full opacity-55"
                aria-hidden="true"
            >
                <defs>
                    <linearGradient id="kkEmptyWave" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#D7B896" stopOpacity="0.32" />
                        <stop offset="100%" stopColor="#D7B896" stopOpacity="0" />
                    </linearGradient>
                </defs>
                <path
                    d="M0 112 C 90 105, 130 68, 220 76 C 300 84, 345 40, 440 48 C 510 54, 555 24, 600 30 L 600 140 L 0 140 Z"
                    fill="url(#kkEmptyWave)"
                />
                <path
                    d="M0 112 C 90 105, 130 68, 220 76 C 300 84, 345 40, 440 48 C 510 54, 555 24, 600 30"
                    fill="none"
                    stroke="#CFA982"
                    strokeWidth="2"
                    strokeDasharray="5 5"
                />
            </svg>

            <div className="relative z-10 mx-auto flex max-w-[360px] flex-col items-center text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E5D7C6] bg-white text-[#8B5A2B] shadow-xs">
                    <TrendingUp className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="mt-3 text-[14.5px] font-extrabold text-[#1A110B]">{title}</div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#7A6250]">{subtitle}</p>
                <Link
                    href="/kasir"
                    className="mt-4 inline-flex h-[40px] items-center gap-2 rounded-xl bg-[#8B5A2B] px-4 text-[12.5px] font-bold text-white shadow-[0_6px_14px_-5px_rgba(139,90,43,0.55)] transition hover:bg-[#70461E]"
                >
                    <MonitorSmartphone className="h-4 w-4" aria-hidden="true" />
                    <span>Catat Transaksi di Kasir</span>
                </Link>
            </div>
        </div>
    );
}

export function SalesAreaChart({ data = [] }) {
    const containerRef = useRef(null);
    const width = useContainerWidth(containerRef, 640);
    const [activeIdx, setActiveIdx] = useState(null);

    const hasData = useMemo(() => data.some((d) => (d.revenue || 0) > 0), [data]);

    const height = 228;
    const isNarrow = width < 440;
    const pad = { top: 20, right: 16, bottom: 32, left: isNarrow ? 48 : 58 };
    const plotW = Math.max(width - pad.left - pad.right, 120);
    const plotH = height - pad.top - pad.bottom;

    const { yTicks, points, linePath, areaPath } = useMemo(() => {
        const rawMax = Math.max(...data.map((d) => d.revenue || 0), 0);
        const step = rawMax <= 100000 ? 25000 : rawMax <= 500000 ? 100000 : 250000;
        const niceMax = rawMax > 0 ? Math.ceil(rawMax / step) * step : 100000;

        const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
            value: Math.round(niceMax * ratio),
            y: pad.top + plotH - ratio * plotH,
        }));

        const count = Math.max(data.length, 1);
        const pts = data.map((d, i) => {
            const x = pad.left + (count === 1 ? plotW / 2 : (i / (count - 1)) * plotW);
            const y = pad.top + plotH - ((d.revenue || 0) / niceMax) * plotH;
            return { ...d, x, y, index: i };
        });

        const path = buildSmoothPath(pts);
        const baseY = pad.top + plotH;
        const area =
            pts.length > 1
                ? `${path} L ${pts[pts.length - 1].x.toFixed(1)} ${baseY} L ${pts[0].x.toFixed(1)} ${baseY} Z`
                : '';

        return { yTicks: ticks, points: pts, linePath: path, areaPath: area };
    }, [data, pad.left, pad.top, plotH, plotW]);

    if (!hasData) {
        return (
            <EmptyChartPreview
                title="Belum ada penjualan dalam 7 hari terakhir"
                subtitle="Begitu transaksi pertama dicatat di Layar Kasir, grafik tren harian langsung muncul penuh di sini."
            />
        );
    }

    const hovered = activeIdx !== null ? points[activeIdx] : null;
    const tooltipLeftPct = hovered ? Math.min(82, Math.max(18, (hovered.x / width) * 100)) : 50;

    return (
        <div ref={containerRef} className="relative w-full select-none" onMouseLeave={() => setActiveIdx(null)}>
            {hovered && (
                <div
                    className="pointer-events-none absolute top-0 z-20 -translate-x-1/2 rounded-xl border border-[#E2D3C0] bg-white px-3.5 py-2 shadow-[0_10px_28px_-8px_rgba(26,17,11,0.22)] transition-all duration-150"
                    style={{ left: `${tooltipLeftPct}%` }}
                >
                    <div className="text-[11px] font-bold text-[#7A6250]">{hovered.full_date}</div>
                    <div className="mt-0.5 text-[14.5px] font-extrabold tabular-nums text-[#1A110B]">
                        {formatRupiah(hovered.revenue)}
                    </div>
                    <div className="text-[11px] font-semibold text-[#8B5A2B] tabular-nums">
                        {hovered.count} transaksi selesai
                    </div>
                </div>
            )}

            <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block w-full overflow-visible">
                <defs>
                    <linearGradient id="kkSalesAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8B5A2B" stopOpacity="0.26" />
                        <stop offset="70%" stopColor="#C8935B" stopOpacity="0.06" />
                        <stop offset="100%" stopColor="#C8935B" stopOpacity="0" />
                    </linearGradient>
                </defs>

                {yTicks.map((tick) => (
                    <g key={tick.value}>
                        <line
                            x1={pad.left}
                            x2={width - pad.right}
                            y1={tick.y}
                            y2={tick.y}
                            stroke={tick.value === 0 ? '#DFD2C2' : '#EFE7DD'}
                            strokeDasharray={tick.value === 0 ? undefined : '4 4'}
                            strokeWidth="1"
                        />
                        <text
                            x={pad.left - 10}
                            y={tick.y + 4}
                            textAnchor="end"
                            className="fill-[#7A6250] text-[11px] font-semibold tabular-nums"
                        >
                            {formatShortRupiah(tick.value)}
                        </text>
                    </g>
                ))}

                {areaPath && <path d={areaPath} fill="url(#kkSalesAreaGrad)" />}
                {linePath && (
                    <path
                        d={linePath}
                        fill="none"
                        stroke="#8B5A2B"
                        strokeWidth="2.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                )}

                {hovered && (
                    <line
                        x1={hovered.x}
                        x2={hovered.x}
                        y1={pad.top}
                        y2={pad.top + plotH}
                        stroke="#C9A882"
                        strokeDasharray="3 3"
                        strokeWidth="1.25"
                    />
                )}

                {points.map((pt) => {
                    const isFocused = activeIdx === pt.index;
                    return (
                        <g
                            key={pt.date_key}
                            className="cursor-pointer"
                            onMouseEnter={() => setActiveIdx(pt.index)}
                            onClick={() => setActiveIdx(pt.index)}
                        >
                            <rect
                                x={pt.x - plotW / Math.max(points.length * 2, 2)}
                                y={pad.top}
                                width={plotW / Math.max(points.length, 1)}
                                height={plotH + pad.bottom}
                                fill="transparent"
                            />
                            {isFocused && <circle cx={pt.x} cy={pt.y} r="10" fill="#8B5A2B" fillOpacity="0.16" />}
                            <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={isFocused ? 5.5 : pt.is_today ? 4.5 : 3.5}
                                fill={isFocused || pt.is_today ? '#8B5A2B' : '#FFFFFF'}
                                stroke="#8B5A2B"
                                strokeWidth="2.25"
                            />
                            <text
                                x={pt.x}
                                y={height - 8}
                                textAnchor="middle"
                                className={`text-[11.5px] ${
                                    isFocused || pt.is_today
                                        ? 'fill-[#1A110B] font-extrabold'
                                        : 'fill-[#7A6250] font-semibold'
                                }`}
                            >
                                {pt.short_day}
                            </text>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}

export function HourlySalesBarChart({ data = [] }) {
    const containerRef = useRef(null);
    const width = useContainerWidth(containerRef, 640);
    const [activeIdx, setActiveIdx] = useState(null);

    const hasData = useMemo(() => data.some((d) => (d.revenue || 0) > 0), [data]);

    const height = 228;
    const isNarrow = width < 440;
    const pad = { top: 20, right: 12, bottom: 32, left: isNarrow ? 48 : 58 };
    const plotW = Math.max(width - pad.left - pad.right, 120);
    const plotH = height - pad.top - pad.bottom;

    const { yTicks, bars, peakIdx } = useMemo(() => {
        const rawMax = Math.max(...data.map((d) => d.revenue || 0), 0);
        const step = rawMax <= 100000 ? 25000 : rawMax <= 500000 ? 100000 : 250000;
        const niceMax = rawMax > 0 ? Math.ceil(rawMax / step) * step : 100000;

        const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
            value: Math.round(niceMax * ratio),
            y: pad.top + plotH - ratio * plotH,
        }));

        const count = Math.max(data.length, 1);
        const slotW = plotW / count;
        const barW = Math.min(40, Math.max(14, slotW * 0.54));

        let bestIdx = -1;
        let bestVal = 0;
        const computed = data.map((d, i) => {
            if ((d.revenue || 0) > bestVal) {
                bestVal = d.revenue;
                bestIdx = i;
            }
            const h = Math.max((d.revenue || 0) > 0 ? 6 : 3, ((d.revenue || 0) / niceMax) * plotH);
            const cx = pad.left + i * slotW + slotW / 2;
            const x = cx - barW / 2;
            const y = pad.top + plotH - h;
            return { ...d, x, y, w: barW, h, cx, index: i };
        });

        return { yTicks: ticks, bars: computed, peakIdx: bestIdx };
    }, [data, pad.left, pad.top, plotH, plotW]);

    if (!hasData) {
        return (
            <EmptyChartPreview
                title="Belum ada transaksi tercatat hari ini"
                subtitle="Jam ramai penjualan hari ini akan terpetakan otomatis per 2 jam setelah ada pesanan masuk."
            />
        );
    }

    const hovered = activeIdx !== null ? bars[activeIdx] : null;
    const tooltipLeftPct = hovered ? Math.min(82, Math.max(18, (hovered.cx / width) * 100)) : 50;

    return (
        <div ref={containerRef} className="relative w-full select-none" onMouseLeave={() => setActiveIdx(null)}>
            {hovered && (
                <div
                    className="pointer-events-none absolute top-0 z-20 -translate-x-1/2 rounded-xl border border-[#E2D3C0] bg-white px-3.5 py-2 shadow-[0_10px_28px_-8px_rgba(26,17,11,0.22)] transition-all duration-150"
                    style={{ left: `${tooltipLeftPct}%` }}
                >
                    <div className="text-[11px] font-bold text-[#7A6250]">Jam {hovered.label}</div>
                    <div className="mt-0.5 text-[14.5px] font-extrabold tabular-nums text-[#1A110B]">
                        {formatRupiah(hovered.revenue)}
                    </div>
                    <div className="text-[11px] font-semibold text-[#8B5A2B] tabular-nums">
                        {hovered.count} transaksi selesai
                    </div>
                </div>
            )}

            <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block w-full overflow-visible">
                {yTicks.map((tick) => (
                    <g key={tick.value}>
                        <line
                            x1={pad.left}
                            x2={width - pad.right}
                            y1={tick.y}
                            y2={tick.y}
                            stroke={tick.value === 0 ? '#DFD2C2' : '#EFE7DD'}
                            strokeDasharray={tick.value === 0 ? undefined : '4 4'}
                            strokeWidth="1"
                        />
                        <text
                            x={pad.left - 10}
                            y={tick.y + 4}
                            textAnchor="end"
                            className="fill-[#7A6250] text-[11px] font-semibold tabular-nums"
                        >
                            {formatShortRupiah(tick.value)}
                        </text>
                    </g>
                ))}

                {bars.map((bar) => {
                    const isFocused = activeIdx === bar.index;
                    const isPeak = peakIdx === bar.index && bar.revenue > 0;
                    const fill =
                        bar.revenue === 0
                            ? '#EFE7DE'
                            : isFocused
                              ? '#6B421D'
                              : isPeak
                                ? '#8B5A2B'
                                : '#D4B08C';

                    return (
                        <g
                            key={bar.label}
                            className="cursor-pointer"
                            onMouseEnter={() => setActiveIdx(bar.index)}
                            onClick={() => setActiveIdx(bar.index)}
                        >
                            <rect
                                x={bar.cx - plotW / Math.max(bars.length * 2, 2)}
                                y={pad.top}
                                width={plotW / Math.max(bars.length, 1)}
                                height={plotH + pad.bottom}
                                fill="transparent"
                            />
                            <rect
                                x={bar.x}
                                y={bar.y}
                                width={bar.w}
                                height={bar.h}
                                rx="7"
                                fill={fill}
                                className="transition-colors duration-150"
                            />
                            <text
                                x={bar.cx}
                                y={height - 8}
                                textAnchor="middle"
                                className={`text-[11px] tabular-nums ${
                                    isFocused || isPeak
                                        ? 'fill-[#1A110B] font-extrabold'
                                        : 'fill-[#7A6250] font-semibold'
                                }`}
                            >
                                {isNarrow ? bar.short_label : bar.label}
                            </text>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}

export function PaymentDonutChart({ breakdown, totalRevenue }) {
    const [hoveredKey, setHoveredKey] = useState(null);

    const items = [
        {
            key: 'cash',
            label: 'Tunai',
            color: '#8B5A2B',
            amount: breakdown?.cash?.amount || 0,
            count: breakdown?.cash?.count || 0,
        },
        {
            key: 'qris',
            label: 'QRIS',
            color: '#2563EB',
            amount: breakdown?.qris?.amount || 0,
            count: breakdown?.qris?.count || 0,
        },
        {
            key: 'transfer',
            label: 'Transfer',
            color: '#D97706',
            amount: breakdown?.transfer?.amount || 0,
            count: breakdown?.transfer?.count || 0,
        },
    ];

    const size = 164;
    const strokeW = 20;
    const r = (size - strokeW) / 2;
    const circumference = 2 * Math.PI * r;

    let cumulative = 0;
    const segments = items.map((item) => {
        const ratio = totalRevenue > 0 ? item.amount / totalRevenue : 0;
        const pct = totalRevenue > 0 ? Math.round(ratio * 100) : 0;
        const dash = ratio * circumference;
        const offset = -cumulative * circumference;
        cumulative += ratio;
        return { ...item, ratio, pct, dash, offset };
    });

    const activeSegment = segments.find((s) => s.key === hoveredKey) || null;

    return (
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
            <div className="relative h-[164px] w-[164px] shrink-0">
                <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
                    <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EFE6DC" strokeWidth={strokeW} />
                    {totalRevenue > 0 &&
                        segments.map((seg) =>
                            seg.amount > 0 ? (
                                <circle
                                    key={seg.key}
                                    cx={size / 2}
                                    cy={size / 2}
                                    r={r}
                                    fill="none"
                                    stroke={seg.color}
                                    strokeWidth={hoveredKey === seg.key ? strokeW + 3 : strokeW}
                                    strokeDasharray={`${Math.max(seg.dash - 2, 0)} ${circumference}`}
                                    strokeDashoffset={seg.offset}
                                    strokeLinecap="butt"
                                    className="cursor-pointer transition-all duration-200"
                                    onMouseEnter={() => setHoveredKey(seg.key)}
                                    onMouseLeave={() => setHoveredKey(null)}
                                />
                            ) : null,
                        )}
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                    <span className="text-[10.5px] font-bold tracking-wide text-[#7A6250] uppercase">
                        {activeSegment ? activeSegment.label : 'Total Omzet'}
                    </span>
                    <span className="mt-0.5 text-[15px] leading-tight font-extrabold tabular-nums text-[#1A110B]">
                        {formatShortRupiah(activeSegment ? activeSegment.amount : totalRevenue)}
                    </span>
                    <span className="mt-0.5 text-[11px] font-bold tabular-nums text-[#8B5A2B]">
                        {activeSegment ? `${activeSegment.pct}%` : totalRevenue > 0 ? '100%' : '0%'}
                    </span>
                </div>
            </div>

            <div className="w-full flex-1 space-y-2.5">
                {segments.map((seg) => {
                    const isHovered = hoveredKey === seg.key;
                    return (
                        <div
                            key={seg.key}
                            onMouseEnter={() => setHoveredKey(seg.key)}
                            onMouseLeave={() => setHoveredKey(null)}
                            className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                                isHovered
                                    ? 'border-[#C8B29A] bg-[#FAF5EE] shadow-2xs'
                                    : 'border-[#EFE6DC] bg-[#FCFBF9]'
                            }`}
                        >
                            <div className="flex min-w-0 items-center gap-2.5">
                                <span
                                    className="h-3 w-3 shrink-0 rounded-full"
                                    style={{ backgroundColor: seg.color }}
                                    aria-hidden="true"
                                />
                                <div className="min-w-0">
                                    <div className="text-[13px] font-bold text-[#1A110B]">{seg.label}</div>
                                    <div className="text-[11px] text-[#7A6250] tabular-nums">{seg.count} transaksi</div>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-[13.5px] font-extrabold tabular-nums text-[#1A110B]">
                                    {formatRupiah(seg.amount)}
                                </div>
                                <div className="text-[11px] font-bold tabular-nums text-[#8B5A2B]">{seg.pct}%</div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
