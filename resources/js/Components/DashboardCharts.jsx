import { useMemo, useState } from 'react';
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

export function SalesAreaChart({ data = [] }) {
    const [activeIdx, setActiveIdx] = useState(null);

    const width = 640;
    const height = 236;
    const pad = { top: 20, right: 20, bottom: 34, left: 58 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const { maxVal, yTicks, points, linePath, areaPath, hasData } = useMemo(() => {
        const rawMax = Math.max(...data.map((d) => d.revenue || 0), 0);
        const niceMax = rawMax > 0 ? Math.ceil(rawMax / 50000) * 50000 : 200000;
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

        return {
            maxVal: niceMax,
            yTicks: ticks,
            points: pts,
            linePath: path,
            areaPath: area,
            hasData: rawMax > 0,
        };
    }, [data, plotH, plotW]);

    const hovered = activeIdx !== null ? points[activeIdx] : null;
    const tooltipLeftPct = hovered ? Math.min(82, Math.max(18, (hovered.x / width) * 100)) : 50;

    return (
        <div className="relative select-none" onMouseLeave={() => setActiveIdx(null)}>
            {/* Floating Tooltip */}
            {hovered && (
                <div
                    className="pointer-events-none absolute top-0 z-20 -translate-x-1/2 rounded-xl bg-[#1E140E] px-3.5 py-2 text-white shadow-lg transition-all duration-150"
                    style={{ left: `${tooltipLeftPct}%` }}
                >
                    <div className="text-[11px] font-semibold text-[#E3C8AE]">{hovered.full_date}</div>
                    <div className="mt-0.5 text-[14px] font-extrabold tabular-nums">{formatRupiah(hovered.revenue)}</div>
                    <div className="text-[11px] text-white/75 tabular-nums">{hovered.count} transaksi selesai</div>
                </div>
            )}

            <svg viewBox={`0 0 ${width} ${height}`} className="h-[225px] w-full overflow-visible sm:h-[240px]">
                <defs>
                    <linearGradient id="kkSalesAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#9A6230" stopOpacity="0.28" />
                        <stop offset="75%" stopColor="#C8935B" stopOpacity="0.06" />
                        <stop offset="100%" stopColor="#C8935B" stopOpacity="0" />
                    </linearGradient>
                </defs>

                {/* Horizontal Gridlines & Y Labels */}
                {yTicks.map((tick) => (
                    <g key={tick.value}>
                        <line
                            x1={pad.left}
                            x2={width - pad.right}
                            y1={tick.y}
                            y2={tick.y}
                            stroke={tick.value === 0 ? '#E4D8CA' : '#F1E8DF'}
                            strokeDasharray={tick.value === 0 ? undefined : '4 4'}
                            strokeWidth="1"
                        />
                        <text
                            x={pad.left - 10}
                            y={tick.y + 4}
                            textAnchor="end"
                            className="fill-[#8B7665] text-[10.5px] font-semibold tabular-nums"
                        >
                            {formatShortRupiah(tick.value)}
                        </text>
                    </g>
                ))}

                {/* Area Fill & Smooth Line */}
                {areaPath && <path d={areaPath} fill="url(#kkSalesAreaGrad)" />}
                {linePath && (
                    <path
                        d={linePath}
                        fill="none"
                        stroke={hasData ? '#8B5A2B' : '#D9C7B5'}
                        strokeWidth="2.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                )}

                {/* Vertical Active Guide Line */}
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

                {/* Interactive Points & X Labels */}
                {points.map((pt) => {
                    const isFocused = activeIdx === pt.index;
                    return (
                        <g
                            key={pt.date_key}
                            className="cursor-pointer"
                            onMouseEnter={() => setActiveIdx(pt.index)}
                            onClick={() => setActiveIdx(pt.index)}
                        >
                            {/* Invisible Hit Area */}
                            <rect
                                x={pt.x - plotW / Math.max(points.length * 2, 2)}
                                y={pad.top}
                                width={plotW / Math.max(points.length, 1)}
                                height={plotH + pad.bottom}
                                fill="transparent"
                            />

                            {/* Dot */}
                            {isFocused && (
                                <circle cx={pt.x} cy={pt.y} r="10" fill="#8B5A2B" fillOpacity="0.14" />
                            )}
                            <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={isFocused ? 5.5 : pt.is_today ? 4.5 : 3.5}
                                fill={isFocused || pt.is_today ? '#8B5A2B' : '#FFFFFF'}
                                stroke="#8B5A2B"
                                strokeWidth="2.25"
                            />

                            {/* X Axis Label */}
                            <text
                                x={pt.x}
                                y={height - 10}
                                textAnchor="middle"
                                className={`text-[11px] ${
                                    isFocused || pt.is_today
                                        ? 'fill-[#26170F] font-extrabold'
                                        : 'fill-[#8B7665] font-semibold'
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
    const [activeIdx, setActiveIdx] = useState(null);

    const width = 640;
    const height = 236;
    const pad = { top: 22, right: 16, bottom: 34, left: 58 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const { yTicks, bars, peakIdx } = useMemo(() => {
        const rawMax = Math.max(...data.map((d) => d.revenue || 0), 0);
        const niceMax = rawMax > 0 ? Math.ceil(rawMax / 25000) * 25000 : 100000;
        const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
            value: Math.round(niceMax * ratio),
            y: pad.top + plotH - ratio * plotH,
        }));

        const count = Math.max(data.length, 1);
        const slotW = plotW / count;
        const barW = Math.min(34, Math.max(16, slotW * 0.52));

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
    }, [data, plotH, plotW]);

    const hovered = activeIdx !== null ? bars[activeIdx] : null;
    const tooltipLeftPct = hovered ? Math.min(82, Math.max(18, (hovered.cx / width) * 100)) : 50;

    return (
        <div className="relative select-none" onMouseLeave={() => setActiveIdx(null)}>
            {hovered && (
                <div
                    className="pointer-events-none absolute top-0 z-20 -translate-x-1/2 rounded-xl bg-[#1E140E] px-3.5 py-2 text-white shadow-lg transition-all duration-150"
                    style={{ left: `${tooltipLeftPct}%` }}
                >
                    <div className="text-[11px] font-semibold text-[#E3C8AE]">Jam {hovered.label}</div>
                    <div className="mt-0.5 text-[14px] font-extrabold tabular-nums">{formatRupiah(hovered.revenue)}</div>
                    <div className="text-[11px] text-white/75 tabular-nums">{hovered.count} transaksi selesai</div>
                </div>
            )}

            <svg viewBox={`0 0 ${width} ${height}`} className="h-[225px] w-full overflow-visible sm:h-[240px]">
                {yTicks.map((tick) => (
                    <g key={tick.value}>
                        <line
                            x1={pad.left}
                            x2={width - pad.right}
                            y1={tick.y}
                            y2={tick.y}
                            stroke={tick.value === 0 ? '#E4D8CA' : '#F1E8DF'}
                            strokeDasharray={tick.value === 0 ? undefined : '4 4'}
                            strokeWidth="1"
                        />
                        <text
                            x={pad.left - 10}
                            y={tick.y + 4}
                            textAnchor="end"
                            className="fill-[#8B7665] text-[10.5px] font-semibold tabular-nums"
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
                                y={height - 10}
                                textAnchor="middle"
                                className={`text-[10.5px] tabular-nums ${
                                    isFocused || isPeak
                                        ? 'fill-[#26170F] font-extrabold'
                                        : 'fill-[#8B7665] font-semibold'
                                }`}
                            >
                                {bar.label}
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
            bgSoft: 'bg-[#F5ECE2]',
            amount: breakdown?.cash?.amount || 0,
            count: breakdown?.cash?.count || 0,
        },
        {
            key: 'qris',
            label: 'QRIS',
            color: '#2563EB',
            bgSoft: 'bg-[#EFF6FF]',
            amount: breakdown?.qris?.amount || 0,
            count: breakdown?.qris?.count || 0,
        },
        {
            key: 'transfer',
            label: 'Transfer',
            color: '#D97706',
            bgSoft: 'bg-[#FFFBEB]',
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
            {/* Donut SVG */}
            <div className="relative h-[164px] w-[164px] shrink-0">
                <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={r}
                        fill="none"
                        stroke="#F1E8DF"
                        strokeWidth={strokeW}
                    />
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
                    <span className="text-[10.5px] font-bold tracking-wide text-[#8B7665] uppercase">
                        {activeSegment ? activeSegment.label : 'Total Omzet'}
                    </span>
                    <span className="mt-0.5 text-[15px] leading-tight font-extrabold tabular-nums text-[#1D130D]">
                        {formatShortRupiah(activeSegment ? activeSegment.amount : totalRevenue)}
                    </span>
                    <span className="mt-0.5 text-[11px] font-bold tabular-nums text-[#7C4D25]">
                        {activeSegment ? `${activeSegment.pct}%` : totalRevenue > 0 ? '100%' : '0%'}
                    </span>
                </div>
            </div>

            {/* Legend List */}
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
                                    ? 'border-[#C8B29A] bg-[#FAF6F0] shadow-2xs'
                                    : 'border-[#F0E7DD] bg-[#FCFBF9]'
                            }`}
                        >
                            <div className="flex min-w-0 items-center gap-2.5">
                                <span
                                    className="h-3 w-3 shrink-0 rounded-full"
                                    style={{ backgroundColor: seg.color }}
                                    aria-hidden="true"
                                />
                                <div className="min-w-0">
                                    <div className="text-[13px] font-bold text-[#1D130D]">{seg.label}</div>
                                    <div className="text-[11px] text-[#8B7665] tabular-nums">{seg.count} transaksi</div>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-[13.5px] font-extrabold tabular-nums text-[#1D130D]">
                                    {formatRupiah(seg.amount)}
                                </div>
                                <div className="text-[11px] font-bold tabular-nums text-[#7C4D25]">{seg.pct}%</div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
