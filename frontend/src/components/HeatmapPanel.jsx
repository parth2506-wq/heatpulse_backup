import { Flame, Maximize2, Clock } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { getSensorData } from '../services/api';

// ── Grid dimensions ───────────────────────────────────────────────
const COLS = 26;
const ROWS = 14;

// ── Zone grid regions ─────────────────────────────────────────────
// Each zone "owns" a rectangular region of the grid.
// When we get live temperatures, we color that region accordingly.
// Cells outside named zones are interpolated from their neighbors.
const ZONE_REGIONS = [
    // { id, rowMin, rowMax, colMin, colMax, labelRow, labelCol }
    { id: 'G', rowMin: 0,  rowMax: 2,  colMin: 0,  colMax: 5,  labelRow: 0,  labelCol: 2  },  // Paratwada Road
    { id: 'E', rowMin: 1,  rowMax: 4,  colMin: 8,  colMax: 13, labelRow: 2,  labelCol: 10 },  // Shivaji Nagar
    { id: 'F', rowMin: 2,  rowMax: 6,  colMin: 22, colMax: 26, labelRow: 3,  labelCol: 24 },  // University
    { id: 'C', rowMin: 4,  rowMax: 5,  colMin: 6,  colMax: 10, labelRow: 4,  labelCol: 7  },  // Jaistambh
    { id: 'A', rowMin: 5,  rowMax: 8,  colMin: 4,  colMax: 8,  labelRow: 6,  labelCol: 6  },  // Rajapeth
    { id: 'H', rowMin: 6,  rowMax: 9,  colMin: 9,  colMax: 14, labelRow: 7,  labelCol: 11 },  // Wadali 
    { id: 'D', rowMin: 9,  rowMax: 12, colMin: 6,  colMax: 11, labelRow: 10, labelCol: 8  },  // MIDC
    { id: 'B', rowMin: 12, rowMax: 14, colMin: 0,  colMax: 4,  labelRow: 13, labelCol: 1  },  // Badnera
];

// Full display names for labels on the grid
const ZONE_LABELS_META = {
    A: { name: 'Zone A - Rajapeth',       type: 'warm'    },
    B: { name: 'Zone B - Badnera',        type: 'warm'    },
    C: { name: 'Zone C - Jaistambh',      type: 'hotspot' },
    D: { name: 'Zone D - MIDC',           type: 'warm'    },
    E: { name: 'Zone E - Shivaji Nagar',  type: 'neutral' },
    F: { name: 'Zone F - University',     type: 'cool'    },
    G: { name: 'Zone G - Paratwada Road', type: 'neutral' },
    H: { name: 'Zone H - Wadali',         type: 'cool'    },
};

// Temperature → color using the same palette as before,
// but now driven by real temperature values instead of row/col math.
//
// Scale: Amravati Vidarbha range 28°C (deep blue) → 55°C (dark red)
function tempToColor(temp) {
    // Surface temp range: 28°C (cool vegetation) → 55°C (hot concrete)
    const t = Math.max(28, Math.min(55, temp ?? 35));
    const n = (t - 28) / 27;  // normalize to 0..1

    // 7-stop gradient matching the legend bar
    const stops = [
        [0.00, [30,  58, 138]],   // #1e3a8a  — deep blue    20°C
        [0.15, [29,  78, 216]],   // #1d4ed8  — blue         23.75°C
        [0.28, [14, 165, 233]],   // #0ea5e9  — sky          27°C
        [0.42, [0,  201, 177]],   // #00C9B1  — teal         30.5°C
        [0.58, [234,179,   8]],   // #eab308  — yellow       34.5°C
        [0.72, [249,115,  22]],   // #f97316  — orange       38°C
        [0.85, [239, 68,  68]],   // #ef4444  — red          41.25°C
        [1.00, [185, 28,  28]],   // #b91c1c  — dark red     45°C
    ];

    // Find surrounding stops and lerp
    let lo = stops[0], hi = stops[stops.length - 1];
    for (let i = 0; i < stops.length - 1; i++) {
        if (n >= stops[i][0] && n <= stops[i + 1][0]) {
            lo = stops[i];
            hi = stops[i + 1];
            break;
        }
    }
    const range = hi[0] - lo[0] || 1;
    const f     = (n - lo[0]) / range;
    const r     = Math.round(lo[1][0] + (hi[1][0] - lo[1][0]) * f);
    const g     = Math.round(lo[1][1] + (hi[1][1] - lo[1][1]) * f);
    const b     = Math.round(lo[1][2] + (hi[1][2] - lo[1][2]) * f);
    return `rgb(${r},${g},${b})`;
}

// Glow color for hotspot cells
function glowForTemp(temp) {
    if (temp >= 41) return 'rgba(185,28,28,0.75)';
    if (temp >= 38) return 'rgba(239,68,68,0.70)';
    if (temp >= 35) return 'rgba(249,115,22,0.60)';
    return null;
}

// Build per-cell data from zone temperature readings.
// For cells inside a named zone region: use that zone's temperature.
// For cells outside all regions: interpolate from nearby zone temps.
function buildGrid(zoneTempMap, timeIndex) {
    // Diurnal modifier: same logic as original, so the time scrubber still works
    let diurnalDelta = 0;
    if      (timeIndex <= 6)  diurnalDelta = -4.5;
    else if (timeIndex <= 9)  diurnalDelta = -2.5;
    else if (timeIndex <= 12) diurnalDelta =  0;
    else if (timeIndex <= 16) diurnalDelta = +3.0;
    else if (timeIndex <= 19) diurnalDelta = +1.5;
    else                      diurnalDelta = -1.0;

    // Build a lookup: cell → zone id
    const cellZone = new Array(ROWS * COLS).fill(null);
    for (const region of ZONE_REGIONS) {
        for (let r = region.rowMin; r < region.rowMax; r++) {
            for (let c = region.colMin; c < region.colMax; c++) {
                cellZone[r * COLS + c] = region.id;
            }
        }
    }

    // Build grid
    const cells = [];
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const zid = cellZone[row * COLS + col];

            let baseTemp;
            if (zid && zoneTempMap[zid] != null) {
                // Use real zone temperature with tiny per-cell texture noise
                // (deterministic so it doesn't flicker on every render)
                const texture = Math.sin(row * 7 + col * 13) * 0.6;
                baseTemp = zoneTempMap[zid] + texture;
            } else {
                // Cell is between zones — average the nearest zone temps
                baseTemp = _interpolateTemp(row, col, cellZone, zoneTempMap);
            }

            const temp  = baseTemp + diurnalDelta;
            const color = tempToColor(temp);
            const glow  = glowForTemp(temp);
            const risk  = temp > 38 ? 'Critical' : temp > 33 ? 'High' : temp > 28 ? 'Medium' : 'Low';

            cells.push({ row, col, temp, color, glow, zone: zid, risk });
        }
    }
    return cells;
}

// Simple inverse-distance interpolation for unassigned cells
function _interpolateTemp(row, col, cellZone, zoneTempMap) {
    // Find the nearest cell that belongs to a zone
    let wSum = 0, tSum = 0;
    const SEARCH = 8; // search radius in cells
    for (let dr = -SEARCH; dr <= SEARCH; dr++) {
        for (let dc = -SEARCH; dc <= SEARCH; dc++) {
            const nr = row + dr, nc = col + dc;
            if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
            const nid = cellZone[nr * COLS + nc];
            if (!nid || zoneTempMap[nid] == null) continue;
            const dist = Math.sqrt(dr * dr + dc * dc) || 0.1;
            const w    = 1 / (dist * dist);
            wSum += w;
            tSum += w * zoneTempMap[nid];
        }
    }
    return wSum > 0 ? tSum / wSum : 32;
}

// ── Compute which label positions to show (deduplicate H which appears twice)
function buildZoneLabels(zoneTempMap) {
    const seen    = new Set();
    const labels  = [];
    for (const region of ZONE_REGIONS) {
        if (seen.has(region.id)) continue;
        seen.add(region.id);
        const meta = ZONE_LABELS_META[region.id];
        if (!meta) continue;
        const temp  = zoneTempMap[region.id];
        // Resolve type dynamically from live data
        let type = 'neutral';
        if (temp != null) {
            if (temp >= 38) type = 'hotspot';
            else if (temp <= 30) type = 'cool';
            else type = 'warm';
        }
        labels.push({
            id:       region.id,
            name:     meta.name,
            type,
            labelRow: region.labelRow,
            labelCol: region.labelCol,
        });
    }
    return labels;
}


export default function HeatmapPanel({ globalSearchQuery = '' }) {
    const [tooltip,    setTooltip]    = useState(null);
    const [timeIndex,  setTimeIndex]  = useState(new Date().getHours());
    const [zoneTempMap, setZoneTempMap] = useState({});
    const [loading,    setLoading]    = useState(true);
    const [error,      setError]      = useState(false);
    const [lastUpd,    setLastUpd]    = useState(null);

    const load = useCallback(() => {
        getSensorData()
            .then(data => {
                // data is array of { id:"A", temp, risk, humidity, lux, surface, status }
                const map = {};
                data.forEach(sensor => { 
                    // Use surface temp for the spatial thermal grid
                    map[sensor.id] = sensor.surface;
                });
                setZoneTempMap(map);
                setLastUpd(new Date());
                setLoading(false);
            })
            .catch(() => {
                setError(true);
                setLoading(false);
            });
    }, []);

    // Initial load
    useEffect(() => { load(); }, [load]);

    // Sync time index to real clock on mount, then auto-refresh data every 60s
    useEffect(() => {
        setTimeIndex(new Date().getHours());
        const id = setInterval(() => {
            setTimeIndex(new Date().getHours());
            load();
        }, 60_000);
        return () => clearInterval(id);
    }, [load]);

    // Build the grid (only recomputes when temp data or time changes)
    const cells      = buildGrid(zoneTempMap, timeIndex);
    const allZoneLabels = buildZoneLabels(zoneTempMap);
    const zoneLabels = allZoneLabels.filter(label => 
        label.name.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
        label.id.toLowerCase().includes(globalSearchQuery.toLowerCase())
    );

    return (
        <div className="glass-2 shimmer-card" style={{
            borderRadius: '16px', overflow: 'hidden',
            display: 'flex', flexDirection: 'column',
        }}>
            {/* ── Header ── */}
            <div style={{
                display: 'flex', alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px', flexShrink: 0,
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Flame size={18} style={{ color: '#00C9B1' }} />
                    <span style={{ fontSize: '16px', fontWeight: 600 }}>
                        City Temperature Distribution
                    </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{
                        padding: '4px 10px', borderRadius: '9999px',
                        fontSize: '11px', color: '#94a3b8',
                        background: 'rgba(255,255,255,0.06)',
                    }}>
                        Amravati City
                    </div>
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: '5px',
                        padding: '4px 10px', borderRadius: '9999px',
                    }} className="glass-teal">
                        <div style={{ position: 'relative', width: '8px', height: '8px' }}>
                            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#ef4444' }} />
                            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'rgba(239,68,68,0.5)' }} className="animate-ping" />
                        </div>
                        <span style={{ fontSize: '11px', color: '#00C9B1', fontWeight: 700, letterSpacing: '0.08em' }}>
                            LIVE
                        </span>
                    </div>
                    <button style={{
                        width: '28px', height: '28px', borderRadius: '6px',
                        border: 'none', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#64748b', background: 'rgba(255,255,255,0.05)',
                    }}>
                        <Maximize2 size={14} />
                    </button>
                </div>
            </div>

            {/* ── Map body ── */}
            <div
                id="heatmap-container"
                style={{ flex: 1, position: 'relative', minHeight: '220px', overflow: 'hidden' }}
            >
                {/* ── Loading skeleton ── */}
                {loading && (
                    <div style={{
                        position: 'absolute', inset: 0, zIndex: 20,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: 'rgba(10,15,30,0.6)', backdropFilter: 'blur(4px)',
                    }}>
                        <div className="shimmer-card" style={{
                            width: 160, height: 36, borderRadius: 18,
                        }} />
                    </div>
                )}

                {/* ── Error state ── */}
                {error && (
                    <div style={{
                        position: 'absolute', inset: 0, zIndex: 20,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: 'rgba(10,15,30,0.85)',
                    }}>
                        <div className="glass-red" style={{
                            padding: '20px 28px', borderRadius: 14,
                            textAlign: 'center', color: '#f8fafc',
                        }}>
                            <div style={{ fontWeight: 600, marginBottom: 8 }}>
                                Failed to load heatmap data
                            </div>
                            <button
                                onClick={load}
                                style={{
                                    padding: '6px 14px', background: 'rgba(255,255,255,0.1)',
                                    border: 'none', borderRadius: 7, color: '#fff', cursor: 'pointer',
                                }}
                            >
                                Retry
                            </button>
                        </div>
                    </div>
                )}

                {/* ── Grid ── */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${COLS}, 1fr)`,
                    gridTemplateRows:    `repeat(${ROWS}, 1fr)`,
                    gap: '2px',
                    padding: '4px',
                    height: '100%',
                    width: 'calc(100% - 44px)',
                }}>
                    {cells.map(({ row, col, temp, color, glow, zone, risk }) => {
                        const id = `cell-${row}-${col}`;
                        const isMatch = !globalSearchQuery || (zone && (
                            ZONE_LABELS_META[zone]?.name.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
                            zone.toLowerCase().includes(globalSearchQuery.toLowerCase())
                        ));

                        return (
                            <div
                                key={id}
                                style={{
                                    borderRadius:  '3px',
                                    background:    color,
                                    cursor:        'crosshair',
                                    transition:    'background 0.8s ease, box-shadow 0.8s ease, opacity 0.5s ease',
                                    boxShadow:     glow ? `0 0 6px ${glow}` : 'none',
                                    aspectRatio:   '1',
                                    opacity:       isMatch ? 1 : 0.15,
                                }}
                                onMouseEnter={e => {
                                    e.currentTarget.style.filter    = 'brightness(1.4)';
                                    e.currentTarget.style.transform = 'scale(1.3)';
                                    e.currentTarget.style.zIndex    = '10';
                                    const parent = document.getElementById('heatmap-container').getBoundingClientRect();
                                    setTooltip({
                                        row, col, color, zone, temp, risk,
                                        x: e.clientX - parent.left,
                                        y: e.clientY - parent.top,
                                        containerWidth:  parent.width,
                                        containerHeight: parent.height,
                                    });
                                }}
                                onMouseMove={e => {
                                    const parent = document.getElementById('heatmap-container').getBoundingClientRect();
                                    setTooltip(prev => prev ? {
                                        ...prev,
                                        x: e.clientX - parent.left,
                                        y: e.clientY - parent.top,
                                    } : null);
                                }}
                                onMouseLeave={e => {
                                    e.currentTarget.style.filter    = '';
                                    e.currentTarget.style.transform = '';
                                    e.currentTarget.style.zIndex    = '';
                                    setTooltip(null);
                                }}
                            />
                        );
                    })}
                </div>

                {/* ── Temperature legend bar ── */}
                <div style={{
                    position: 'absolute', right: '8px', top: '4px', bottom: '4px',
                    width: '24px', display: 'flex', flexDirection: 'column',
                    alignItems: 'center', gap: '2px',
                }}>
                    <span style={{ fontSize: '9px', color: '#64748b' }}>55°C</span>
                    <div style={{
                        flex: 1, width: '16px', borderRadius: '4px',
                        background: 'linear-gradient(180deg, #b91c1c, #ef4444, #f97316, #eab308, #00C9B1, #1d4ed8, #1e3a8a)',
                        border: '1px solid rgba(255,255,255,0.15)',
                    }} />
                    <span style={{ fontSize: '9px', color: '#64748b' }}>28°C</span>
                </div>

                {/* ── Zone label pills ── */}
                {zoneLabels.map(({ id, name, type, labelRow, labelCol }) => {
                    const isHotspot = type === 'hotspot';
                    const isCool    = type === 'cool';
                    const liveTemp  = zoneTempMap[id];
                    return (
                        <div
                            key={id}
                            style={{
                                position:       'absolute',
                                left:           `${Math.min((labelCol / COLS) * 88, 72)}%`,
                                top:            `${(labelRow / ROWS) * 88}%`,
                                padding:        '3px 8px',
                                borderRadius:   '9999px',
                                fontSize:       '10px',
                                fontWeight:     600,
                                display:        'flex',
                                alignItems:     'center',
                                gap:            '4px',
                                background:     'rgba(10,15,30,0.78)',
                                border:         '1px solid rgba(255,255,255,0.2)',
                                backdropFilter: 'blur(8px)',
                                color:          isCool    ? '#00C9B1'
                                              : isHotspot ? '#f87171'
                                              : '#f8fafc',
                                whiteSpace:     'nowrap',
                                zIndex:         5,
                                pointerEvents:  'none',
                                transition:     'all 800ms ease',
                            }}
                        >
                            {isHotspot && (
                                <div style={{
                                    width: '6px', height: '6px',
                                    borderRadius: '50%', background: '#ef4444',
                                    flexShrink: 0,
                                }} />
                            )}
                            {name}
                            {liveTemp != null && (
                                <span style={{
                                    fontSize:    '9px',
                                    fontWeight:  700,
                                    color:       isCool ? '#00C9B1' : isHotspot ? '#ef4444' : '#f59e0b',
                                    marginLeft:  '2px',
                                }}>
                                    {liveTemp.toFixed(1)}°
                                </span>
                            )}
                        </div>
                    );
                })}

                {/* ── Hover tooltip ── */}
                {tooltip && (
                    <div style={{
                        position:       'absolute',
                        left:   tooltip.x > (tooltip.containerWidth  || 300) / 2 ? 'auto' : tooltip.x + 12,
                        right:  tooltip.x > (tooltip.containerWidth  || 300) / 2 ? (tooltip.containerWidth  || 300) - tooltip.x + 12 : 'auto',
                        top:    tooltip.y > (tooltip.containerHeight || 200) / 2 ? 'auto' : tooltip.y + 12,
                        bottom: tooltip.y > (tooltip.containerHeight || 200) / 2 ? (tooltip.containerHeight || 200) - tooltip.y + 12 : 'auto',
                        padding:        '12px 16px',
                        borderRadius:   '12px',
                        zIndex:         100,
                        pointerEvents:  'none',
                        minWidth:       '160px',
                        display:        'flex',
                        flexDirection:  'column',
                        gap:            '10px',
                        boxShadow:      '0 20px 40px rgba(0,0,0,0.5)',
                        border:         '1px solid rgba(255,255,255,0.1)',
                        background:     'rgba(10,15,30,0.88)',
                        backdropFilter: 'blur(8px)',
                    }} className="glass-pop">
                        <div style={{
                            display:       'flex', alignItems: 'center',
                            justifyContent:'space-between',
                            borderBottom:  '1px solid rgba(255,255,255,0.1)',
                            paddingBottom: '8px',
                        }}>
                            <span style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>
                                {tooltip.zone
                                    ? (ZONE_LABELS_META[tooltip.zone]?.name ?? `Zone ${tooltip.zone}`)
                                    : 'Transition Area'}
                            </span>
                            <span style={{ fontSize: '10px', color: '#64748b', fontFamily: 'monospace' }}>
                                R{tooltip.row}:C{tooltip.col}
                            </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>Temperature</span>
                            <span style={{ fontSize: '13px', fontWeight: 600, color: tooltip.color }}>
                                {tooltip.temp.toFixed(1)}°C
                            </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>Risk Level</span>
                            <span style={{
                                fontSize: '11px', fontWeight: 600,
                                color: tooltip.risk === 'Critical' ? '#ef4444'
                                     : tooltip.risk === 'High'     ? '#f97316'
                                     : tooltip.risk === 'Medium'   ? '#eab308'
                                     : '#00C9B1',
                            }}>
                                {tooltip.risk}
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* ── Time scrubber ── */}
            <div style={{
                padding: '16px 20px',
                borderTop: '1px solid rgba(255,255,255,0.06)',
                background: 'rgba(0,0,0,0.2)',
            }}>
                <div style={{
                    display: 'flex', alignItems: 'center',
                    justifyContent: 'space-between', marginBottom: '12px',
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Clock size={14} style={{ color: '#94a3b8' }} />
                        <span style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>
                            Diurnal Simulation
                        </span>
                        {timeIndex >= 12 && timeIndex <= 16 && (
                            <span style={{
                                fontSize: '9px', padding: '2px 6px',
                                background: 'rgba(239,68,68,0.15)', color: '#ef4444',
                                borderRadius: '4px', fontWeight: 700, letterSpacing: '0.05em',
                            }}>
                                PEAK HEAT
                            </span>
                        )}
                        {(timeIndex <= 6 || timeIndex >= 21) && (
                            <span style={{
                                fontSize: '9px', padding: '2px 6px',
                                background: 'rgba(0,201,177,0.15)', color: '#00C9B1',
                                borderRadius: '4px', fontWeight: 700, letterSpacing: '0.05em',
                            }}>
                                NIGHT
                            </span>
                        )}
                    </div>
                    <span style={{
                        fontSize: '15px', fontWeight: 700,
                        color: '#f8fafc', fontFamily: 'monospace',
                    }}>
                        {timeIndex.toString().padStart(2, '0')}:00
                    </span>
                </div>

                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', height: '20px' }}>
                    <div style={{
                        position: 'absolute', left: 0, height: '4px',
                        width: `${(timeIndex / 23) * 100}%`,
                        background: 'linear-gradient(90deg, #0ea5e9, #00C9B1, #f97316)',
                        borderRadius: '9999px', pointerEvents: 'none',
                    }} />
                    <input
                        type="range" min="0" max="23" step="1"
                        value={timeIndex}
                        onChange={e => setTimeIndex(Number(e.target.value))}
                        style={{ width: '100%', zIndex: 1, position: 'relative', accentColor: '#f8fafc' }}
                    />
                </div>

                <div style={{
                    display: 'flex', justifyContent: 'space-between',
                    fontSize: '10px', color: '#475569',
                    marginTop: '6px', fontWeight: 600,
                }}>
                    <span>00:00</span>
                    <span>06:00</span>
                    <span>12:00</span>
                    <span>18:00</span>
                    <span>23:00</span>
                </div>
            </div>

            {/* ── Footer ── */}
            <div style={{
                display: 'flex', alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 20px',
                borderTop: '1px solid rgba(255,255,255,0.06)',
            }}>
                <span style={{ fontSize: '11px', color: '#64748b' }}>
                    {lastUpd
                        ? `Live data · ${lastUpd.toLocaleTimeString('en-GB', { hour12: false })}`
                        : 'Loading live data…'}
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                    {[
                        { label: 'Hotspot', color: '#ef4444' },
                        { label: 'Warm',    color: '#f97316' },
                        { label: 'Cool',    color: '#00C9B1' },
                    ].map(({ label, color }) => (
                        <div key={label} style={{
                            display: 'flex', alignItems: 'center', gap: '4px',
                            padding: '3px 8px', borderRadius: '9999px',
                            background: 'rgba(255,255,255,0.04)',
                            border: '1px solid rgba(255,255,255,0.08)',
                            fontSize: '10px', color: '#94a3b8',
                        }}>
                            <div style={{
                                width: '6px', height: '6px',
                                borderRadius: '50%', background: color,
                            }} />
                            {label}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
