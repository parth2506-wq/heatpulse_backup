import { Flame, Maximize2 } from 'lucide-react';
import { useState } from 'react';

const COLS = 26;
const ROWS = 14;

// Generate cell data with region-based coloring
function getCellData(row, col) {
    // NW cool zone (rows 0-3, cols 0-6)
    if (row <= 3 && col <= 6) {
        const blues = ['#1e3a8a', '#1d4ed8', '#1e40af', '#1d4ed8', '#1e3a8a'];
        return { color: blues[(row + col) % blues.length], glow: null, zone: null };
    }
    // SE water zone (rows 8-13, cols 18-25)
    if (row >= 8 && col >= 18) {
        const aquas = ['#0c4a6e', '#0ea5e9', '#0369a1', '#0ea5e9', '#075985'];
        return { color: aquas[(row + col) % aquas.length], glow: null, zone: null };
    }
    // Zone C hotspot (rows 2-6, cols 10-15)
    if (row >= 2 && row <= 6 && col >= 10 && col <= 15) {
        const reds = ['#ef4444', '#dc2626', '#b91c1c', '#ef4444', '#dc2626'];
        return { color: reds[(row + col) % reds.length], glow: 'rgba(239,68,68,0.8)', zone: 'C' };
    }
    // Zone F hotspot (rows 9-12, cols 3-7)
    if (row >= 9 && row <= 12 && col >= 3 && col <= 7) {
        const orgs = ['#f97316', '#ef4444', '#f97316', '#dc2626'];
        return { color: orgs[(row + col) % orgs.length], glow: 'rgba(249,115,22,0.7)', zone: 'F' };
    }
    // Zone B hotspot (rows 1-4, cols 19-23)
    if (row >= 1 && row <= 4 && col >= 19 && col <= 23) {
        const reds2 = ['#ef4444', '#f97316', '#dc2626', '#f97316'];
        return { color: reds2[(row + col) % reds2.length], glow: 'rgba(239,68,68,0.6)', zone: 'B' };
    }
    // Residential with gradient teal→yellow
    const t = (row * COLS + col) / (ROWS * COLS);
    if (t < 0.25) return { color: '#00C9B1', glow: null, zone: null };
    if (t < 0.45) return { color: '#22d3ee', glow: null, zone: null };
    if (t < 0.6) return { color: '#86efac', glow: null, zone: null };
    if (t < 0.72) return { color: '#bef264', glow: null, zone: null };
    return { color: '#eab308', glow: null, zone: null };
}

const zoneLabels = [
    { name: 'Zone A', row: 1, col: 1, type: 'cool' },
    { name: 'Zone B', row: 2, col: 20, type: 'hotspot' },
    { name: 'Zone C', row: 3, col: 11, type: 'hotspot' },
    { name: 'Zone D', row: 5, col: 16, type: 'neutral' },
    { name: 'Zone E', row: 7, col: 8, type: 'neutral' },
    { name: 'Zone F', row: 10, col: 4, type: 'hotspot' },
    { name: 'Zone G', row: 11, col: 13, type: 'neutral' },
    { name: 'Zone H', row: 8, col: 22, type: 'cool' },
];

const CELL_SIZE = 100 / COLS; // percent

export default function HeatmapPanel() {
    const [tooltip, setTooltip] = useState(null);

    const tempForZone = {
        A: { temp: '21.3°C', risk: 'Low' },
        B: { temp: '34.2°C', risk: 'High' },
        C: { temp: '38.4°C', risk: 'Critical' },
        D: { temp: '27.8°C', risk: 'Low' },
        E: { temp: '31.2°C', risk: 'Medium' },
        F: { temp: '36.1°C', risk: 'High' },
        G: { temp: '25.4°C', risk: 'Low' },
        H: { temp: '22.6°C', risk: 'Low' },
    };

    return (
        <div className="glass-2 shimmer-card" style={{ borderRadius: '16px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Flame size={18} style={{ color: '#00C9B1' }} />
                    <span style={{ fontSize: '16px', fontWeight: 600 }}>City Temperature Distribution</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ padding: '4px 10px', borderRadius: '9999px', fontSize: '11px', color: '#94a3b8', background: 'rgba(255,255,255,0.06)' }}>Mumbai City</div>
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
            <div style={{ flex: 1, position: 'relative', minHeight: '220px', overflow: 'hidden' }}>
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
                            const { color, glow } = getCellData(row, col);
                            const id = `cell-${row}-${col}`;
                            return (
                                <div
                                    key={id}
                                    style={{
                                        borderRadius: '3px',
                                        background: color,
                                        cursor: 'crosshair',
                                        transition: 'all 200ms',
                                        boxShadow: glow ? `0 0 6px ${glow}` : 'none',
                                        aspectRatio: '1',
                                    }}
                                    onMouseEnter={e => {
                                        e.currentTarget.style.filter = 'brightness(1.4)';
                                        e.currentTarget.style.transform = 'scale(1.3)';
                                        e.currentTarget.style.zIndex = '10';
                                        setTooltip({ row, col, color, x: e.clientX, y: e.clientY });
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
                    const left = `${(col / COLS) * (100 - 44 / ((document?.body?.offsetWidth || 1200)) * 100)}%`;
                    const top = `${(row / ROWS) * 100}%`;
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
                            }}
                        >
                            {isHotspot && <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ef4444', flexShrink: 0 }} />}
                            {name}
                        </div>
                    );
                })}

                {/* Tooltip */}
                {tooltip && (
                    <div style={{
                        position: 'fixed',
                        left: tooltip.x + 12,
                        top: tooltip.y - 30,
                        padding: '6px 10px',
                        borderRadius: '8px',
                        fontSize: '11px',
                        color: '#f8fafc',
                        whiteSpace: 'nowrap',
                        zIndex: 100,
                        pointerEvents: 'none',
                    }} className="glass-pop">
                        Row {tooltip.row}, Col {tooltip.col} · ~{(20 + ((tooltip.row * COLS + tooltip.col) / (ROWS * COLS)) * 22).toFixed(1)}°C
                    </div>
                )}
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
