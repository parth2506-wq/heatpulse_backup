import { Flame, Maximize2, Clock } from 'lucide-react';
import { useState } from 'react';

const COLS = 26;
const ROWS = 14;

const COLOR_MAPPINGS = {
    blues: ['#0f172a', '#1e3a8a', '#1d4ed8', '#1e40af', '#3b82f6'],
    aquas: ['#082f49', '#0c4a6e', '#0ea5e9', '#0369a1', '#38bdf8'],
    teals: ['#042f2e', '#134e4a', '#00C9B1', '#0d9488', '#2dd4bf'],
    yellows: ['#422006', '#713f12', '#eab308', '#a16207', '#fde047'],
    oranges: ['#431407', '#7c2d12', '#f97316', '#c2410c', '#fdba74'],
    reds: ['#450a0a', '#7f1d1d', '#ef4444', '#b91c1c', '#f87171'],
    darkReds: ['#450a0a', '#7f1d1d', '#991b1b', '#dc2626', '#b91c1c']
};

function getCellData(row, col, timeIndex) {
    let heatFactor = 0;
    if (timeIndex <= 6) heatFactor = -2;
    else if (timeIndex <= 9) heatFactor = -1;
    else if (timeIndex <= 12) heatFactor = 0;
    else if (timeIndex <= 16) heatFactor = 1;
    else if (timeIndex <= 19) heatFactor = 0;
    else heatFactor = -1;

    let basePalette = 'teals';
    let zone = null;
    let baseGlow = null;

    if (row <= 1 && col <= 4) { basePalette = 'aquas'; zone = 'G'; }
    else if (row >= 1 && row <= 3 && col >= 8 && col <= 12) { basePalette = 'yellows'; zone = 'E'; }
    else if (row >= 2 && row <= 5 && col >= 22) { basePalette = 'oranges'; zone = 'F'; baseGlow = 'rgba(249,115,22,0.7)'; }
    else if (row === 4 && col >= 6 && col <= 9) { basePalette = 'reds'; zone = 'C'; baseGlow = 'rgba(239,68,68,0.8)'; }
    else if (row >= 5 && row <= 7 && col >= 4 && col <= 7) { basePalette = 'blues'; zone = 'A'; }
    else if (row >= 6 && row <= 8 && col >= 9 && col <= 13) { basePalette = 'aquas'; zone = 'H'; }
    else if (row >= 9 && row <= 11 && col >= 6 && col <= 10) { basePalette = 'yellows'; zone = 'D'; }
    else if (row >= 12 && col <= 3) { basePalette = 'reds'; zone = 'B'; baseGlow = 'rgba(239,68,68,0.8)'; }
    else {
        const t = (row * COLS + col) / (ROWS * COLS);
        if (t < 0.25) basePalette = 'teals';
        else if (t < 0.45) basePalette = 'aquas';
        else if (t < 0.6) basePalette = 'yellows';
        else if (t < 0.72) basePalette = 'yellows';
        else basePalette = 'oranges';
    }

    const paletteNameList = ['blues', 'aquas', 'teals', 'yellows', 'oranges', 'reds', 'darkReds'];
    let idx = paletteNameList.indexOf(basePalette);
    idx = Math.max(0, Math.min(paletteNameList.length - 1, idx + heatFactor));
    const finalPalette = COLOR_MAPPINGS[paletteNameList[idx]];

    const color = finalPalette[(row + col) % finalPalette.length];
    const isHot = idx >= 4;
    const glow = (baseGlow && isHot) ? baseGlow : null;

    // Calculate dynamic temperature
    const baseT = 20 + ((row * COLS + col) / (ROWS * COLS)) * 22;
    const finalTemp = baseT + (heatFactor * 3.5);

    const generatedRisk = finalTemp > 38 ? 'Critical' : finalTemp > 33 ? 'High' : finalTemp > 28 ? 'Medium' : 'Low';

    return { color, glow, zone, temp: finalTemp, risk: generatedRisk };
}

const zoneLabels = [
    { name: 'Zone A - Rajapeth', row: 6, col: 6, type: 'cool' },
    { name: 'Zone B - Badnera', row: 13, col: 1, type: 'hotspot' },
    { name: 'Zone C - Jaistambh', row: 4, col: 7, type: 'hotspot' },
    { name: 'Zone D - MIDC', row: 10, col: 8, type: 'neutral' },
    { name: 'Zone E - Shivaji Nagar', row: 2, col: 10, type: 'neutral' },
    { name: 'Zone F - University', row: 3, col: 24, type: 'hotspot' },
    { name: 'Zone G - Paratwada Road', row: 0, col: 2, type: 'neutral' },
    { name: 'Zone H - Wadali', row: 7, col: 11, type: 'cool' },
];

const ZONE_NAMES = {
    A: 'Zone A - Rajapeth', B: 'Zone B - Badnera', C: 'Zone C - Jaistambh', D: 'Zone D - MIDC',
    E: 'Zone E - Shivaji Nagar', F: 'Zone F - University', G: 'Zone G - Paratwada Road', H: 'Zone H - Wadali'
};

export default function HeatmapPanel() {
    const [tooltip, setTooltip] = useState(null);
    const [timeIndex, setTimeIndex] = useState(14); // 14:00 default

    return (
        <div className="glass-2 shimmer-card" style={{ borderRadius: '16px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Flame size={18} style={{ color: '#00C9B1' }} />
                    <span style={{ fontSize: '16px', fontWeight: 600 }}>City Temperature Distribution</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ padding: '4px 10px', borderRadius: '9999px', fontSize: '11px', color: '#94a3b8', background: 'rgba(255,255,255,0.06)' }}>Amravati City</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '4px 10px', borderRadius: '9999px' }} className="glass-teal">
                        <div style={{ position: 'relative', width: '8px', height: '8px' }}>
                            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#ef4444' }} />
                            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'rgba(239,68,68,0.5)' }} className="animate-ping" />
                        </div>
                        <span style={{ fontSize: '11px', color: '#00C9B1', fontWeight: 700, letterSpacing: '0.08em' }}>LIVE</span>
                    </div>
                    <button style={{ width: '28px', height: '28px', borderRadius: '6px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', background: 'rgba(255,255,255,0.05)' }}>
                        <Maximize2 size={14} />
                    </button>
                </div>
            </div>

            {/* Map body */}
            <div id="heatmap-container" style={{ flex: 1, position: 'relative', minHeight: '220px', overflow: 'hidden' }}>
                {/* Grid */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${COLS}, 1fr)`,
                    gridTemplateRows: `repeat(${ROWS}, 1fr)`,
                    gap: '2px',
                    padding: '4px',
                    height: '100%',
                    width: 'calc(100% - 44px)',
                }}>
                    {Array.from({ length: ROWS }, (_, row) =>
                        Array.from({ length: COLS }, (_, col) => {
                            const { color, glow, zone, temp, risk } = getCellData(row, col, timeIndex);
                            const id = `cell-${row}-${col}`;
                            return (
                                <div
                                    key={id}
                                    style={{
                                        borderRadius: '3px',
                                        background: color,
                                        cursor: 'crosshair',
                                        transition: 'all 500ms ease',
                                        boxShadow: glow ? `0 0 6px ${glow}` : 'none',
                                        aspectRatio: '1',
                                    }}
                                    onMouseEnter={e => {
                                        e.currentTarget.style.filter = 'brightness(1.4)';
                                        e.currentTarget.style.transform = 'scale(1.3)';
                                        e.currentTarget.style.zIndex = '10';
                                        const parentRect = document.getElementById('heatmap-container').getBoundingClientRect();
                                        setTooltip({
                                            row, col, color, zone, temp, risk,
                                            x: e.clientX - parentRect.left,
                                            y: e.clientY - parentRect.top,
                                            containerWidth: parentRect.width,
                                            containerHeight: parentRect.height
                                        });
                                    }}
                                    onMouseMove={e => {
                                        const parentRect = document.getElementById('heatmap-container').getBoundingClientRect();
                                        setTooltip(prev => prev ? {
                                            ...prev,
                                            x: e.clientX - parentRect.left,
                                            y: e.clientY - parentRect.top
                                        } : null);
                                    }}
                                    onMouseLeave={e => {
                                        e.currentTarget.style.filter = '';
                                        e.currentTarget.style.transform = '';
                                        e.currentTarget.style.zIndex = '';
                                        setTooltip(null);
                                    }}
                                />
                            );
                        })
                    )}
                </div>

                {/* Temperature legend */}
                <div style={{
                    position: 'absolute',
                    right: '8px',
                    top: '4px',
                    bottom: '4px',
                    width: '24px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2px',
                }}>
                    <span style={{ fontSize: '9px', color: '#64748b' }}>40°C</span>
                    <div style={{
                        flex: 1,
                        width: '16px',
                        borderRadius: '4px',
                        background: 'linear-gradient(180deg, #dc2626, #f97316, #eab308, #00C9B1, #1d4ed8, #1e3a8a)',
                        border: '1px solid rgba(255,255,255,0.15)',
                    }} />
                    <span style={{ fontSize: '9px', color: '#64748b' }}>20°C</span>
                </div>

                {/* Zone label pills */}
                {zoneLabels.map(({ name, row, col, type }) => {
                    const isHotspot = type === 'hotspot';
                    const isCool = type === 'cool';
                    return (
                        <div
                            key={name}
                            style={{
                                position: 'absolute',
                                left: `${Math.min((col / COLS) * 90, 75)}%`,
                                top: `${(row / ROWS) * 90}%`,
                                padding: '3px 8px',
                                borderRadius: '9999px',
                                fontSize: '10px',
                                fontWeight: 600,
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                background: 'rgba(10,15,30,0.75)',
                                border: '1px solid rgba(255,255,255,0.2)',
                                backdropFilter: 'blur(8px)',
                                color: isCool ? '#00C9B1' : isHotspot ? '#f8fafc' : '#f8fafc',
                                whiteSpace: 'nowrap',
                                zIndex: 5,
                                pointerEvents: 'none',
                                transition: 'all 500ms'
                            }}
                        >
                            {isHotspot && <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ef4444', flexShrink: 0 }} />}
                            {name}
                        </div>
                    );
                })}

                {/* Tooltip Info Card */}
                {tooltip && (
                    <div style={{
                        position: 'absolute',
                        left: tooltip.x > (tooltip.containerWidth || 300) / 2 ? 'auto' : tooltip.x + 12,
                        right: tooltip.x > (tooltip.containerWidth || 300) / 2 ? (tooltip.containerWidth || 300) - tooltip.x + 12 : 'auto',
                        top: tooltip.y > (tooltip.containerHeight || 200) / 2 ? 'auto' : tooltip.y + 12,
                        bottom: tooltip.y > (tooltip.containerHeight || 200) / 2 ? (tooltip.containerHeight || 200) - tooltip.y + 12 : 'auto',
                        padding: '12px 16px',
                        borderRadius: '12px',
                        zIndex: 100,
                        pointerEvents: 'none',
                        minWidth: '160px',
                        display: 'flex', flexDirection: 'column', gap: '10px',
                        boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        background: 'rgba(10, 15, 30, 0.85)',
                        backdropFilter: 'blur(8px)'
                    }} className="glass-pop">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px' }}>
                            <span style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>
                                {tooltip.zone ? ZONE_NAMES[tooltip.zone] : 'Unzoned Sector'}
                            </span>
                            <span style={{ fontSize: '10px', color: '#64748b', fontFamily: 'monospace' }}>
                                R{tooltip.row}:C{tooltip.col}
                            </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>Surface Temp</span>
                            <span style={{ fontSize: '13px', fontWeight: 600, color: tooltip.color }}>
                                {tooltip.temp.toFixed(1)}°C
                            </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>Est. Risk</span>
                            <span style={{
                                fontSize: '11px', fontWeight: 600,
                                color: tooltip.risk === 'Critical' ? '#ef4444' : tooltip.risk === 'High' ? '#f97316' : tooltip.risk === 'Medium' ? '#eab308' : '#00C9B1'
                            }}>
                                {tooltip.risk}
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* Time Scrubber */}
            <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.2)' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#00C9B1', marginBottom: '10px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Clock size={14} style={{ color: '#94a3b8' }} />
                        <span style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Historical Scrubber</span>
                        {timeIndex >= 12 && timeIndex <= 16 && <span style={{ fontSize: '9px', padding: '2px 6px', background: 'rgba(239,68,68,0.15)', color: '#ef4444', borderRadius: '4px', fontWeight: 700, letterSpacing: '0.05em' }}>PEAK HEAT</span>}
                        {(timeIndex <= 6 || timeIndex >= 21) && <span style={{ fontSize: '9px', padding: '2px 6px', background: 'rgba(0,201,177,0.15)', color: '#00C9B1', borderRadius: '4px', fontWeight: 700, letterSpacing: '0.05em' }}>NIGHT</span>}
                    </div>
                    <span style={{ fontSize: '15px', fontWeight: 700, color: '#f8fafc', fontFamily: 'monospace' }}>
                        {timeIndex.toString().padStart(2, '0')}:00
                    </span>
                </div>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', height: '20px' }}>
                    <div style={{
                        position: 'absolute', left: 0, height: '4px',
                        width: `${(timeIndex / 23) * 100}%`,
                        background: 'linear-gradient(90deg, #0ea5e9, #00C9B1, #f97316)',
                        borderRadius: '9999px',
                        pointerEvents: 'none',
                    }} />
                    <input
                        type="range" min="0" max="23" step="1"
                        value={timeIndex} onChange={e => setTimeIndex(Number(e.target.value))}
                        style={{ width: '100%', zIndex: 1, position: 'relative', accentColor: '#f8fafc' }}
                    />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#475569', marginTop: '6px', fontWeight: 600 }}>
                    <span>00:00</span>
                    <span>06:00</span>
                    <span>12:00</span>
                    <span>18:00</span>
                    <span>23:00</span>
                </div>
            </div>

            {/* Footer */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 20px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <span style={{ fontSize: '11px', color: '#64748b' }}>Last updated: {new Date().toLocaleTimeString('en-GB', { hour12: false })}</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                    {[{ label: 'Hotspot', color: '#ef4444' }, { label: 'Warm', color: '#f97316' }, { label: 'Cool', color: '#00C9B1' }].map(({ label, color }) => (
                        <div key={label} style={{
                            display: 'flex', alignItems: 'center', gap: '4px',
                            padding: '3px 8px', borderRadius: '9999px',
                            background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                            fontSize: '10px', color: '#94a3b8',
                        }}>
                            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: color }} />
                            {label}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
