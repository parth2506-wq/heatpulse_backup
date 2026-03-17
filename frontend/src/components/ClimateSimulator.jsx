import { FlaskConical, Zap, ChevronDown, Play } from 'lucide-react';
import { useState } from 'react';

// Bar chart data: 5 year pairs, baseline vs intervention
const yearData = [
    { year: 'Y1', base: 32.1, inter: 31.4 },
    { year: 'Y2', base: 32.5, inter: 30.8 },
    { year: 'Y3', base: 33.0, inter: 30.2 },
    { year: 'Y5', base: 33.6, inter: 29.5 },
    { year: 'Y10', base: 34.2, inter: 28.3 },
];

const BAR_MIN = 28, BAR_MAX = 35;
const BAR_H = 120;

function barHeight(v) {
    return ((v - BAR_MIN) / (BAR_MAX - BAR_MIN)) * BAR_H;
}

export default function ClimateSimulator() {
    const [trees, setTrees] = useState(1000);
    const [greenRoof, setGreenRoof] = useState(20);
    const [collapsed, setCollapsed] = useState(false);

    // Formula: -1.7°C base from trees=1000 + green=20%
    const treeEffect = -(trees / 1000) * 1.0;
    const roofEffect = -(greenRoof / 20) * 0.7;
    const totalEffect = (treeEffect + roofEffect).toFixed(1);
    const hotspotReduction = Math.round((trees / 1000) * 10 + (greenRoof / 20) * 8);
    const co2 = Math.round((trees / 1000) * 110 + (greenRoof / 20) * 70);
    const cost = Math.round((trees / 1000) * 250 + (greenRoof / 20) * 170);

    return (
        <div className="glass-2 shimmer-card" style={{
            borderRadius: '16px',
            gridColumn: '1 / -1',
            overflow: 'hidden',
        }}>
            {/* Top light leak */}
            <div style={{ height: '2px', background: 'linear-gradient(90deg, #00C9B1, #CC66FF)' }} />

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <FlaskConical size={18} style={{ color: '#00C9B1' }} />
                    <span style={{ fontSize: '16px', fontWeight: 600 }} className="gradient-text">Long-Term Climate Impact Simulator</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '3px 8px', borderRadius: '9999px', fontSize: '10px', color: '#00C9B1', fontWeight: 700 }} className="glass-teal">
                        <Zap size={10} />NEW
                    </div>
                </div>
                <button
                    onClick={() => setCollapsed(c => !c)}
                    style={{ width: '32px', height: '32px', borderRadius: '50%', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', transition: 'transform 200ms' }}
                    className="glass-3"
                >
                    <ChevronDown size={16} style={{ transform: collapsed ? 'rotate(180deg)' : 'none', transition: 'transform 200ms' }} />
                </button>
            </div>

            {/* Body */}
            {!collapsed && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', padding: '0 20px 20px' }}>

                    {/* Column 1: Controls */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        {/* Tree slider */}
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                                <label style={{ fontSize: '13px', color: '#94a3b8' }}>🌳 Tree Planting Scale</label>
                                <div style={{ padding: '3px 10px', borderRadius: '9999px', fontSize: '12px', fontWeight: 600, color: '#00C9B1' }} className="glass-teal">
                                    {trees.toLocaleString()} trees
                                </div>
                            </div>
                            <div style={{ position: 'relative' }}>
                                <div style={{
                                    position: 'absolute', top: '50%', left: 0, height: '8px',
                                    width: `${((trees - 100) / (10000 - 100)) * 100}%`,
                                    background: 'linear-gradient(90deg, #00C9B1, #22d3ee)',
                                    borderRadius: '9999px', transform: 'translateY(-50%)',
                                    pointerEvents: 'none',
                                }} />
                                <input
                                    type="range" min={100} max={10000} step={100} value={trees}
                                    onChange={e => setTrees(Number(e.target.value))}
                                    style={{ position: 'relative', zIndex: 1 }}
                                />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#475569', marginTop: '2px' }}>
                                <span>100</span><span>10,000</span>
                            </div>
                        </div>

                        {/* Green roof slider */}
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                                <label style={{ fontSize: '13px', color: '#94a3b8' }}>🏙️ Green Roof Coverage</label>
                                <div style={{ padding: '3px 10px', borderRadius: '9999px', fontSize: '12px', fontWeight: 600, color: '#00C9B1' }} className="glass-teal">
                                    {greenRoof}%
                                </div>
                            </div>
                            <div style={{ position: 'relative' }}>
                                <div style={{
                                    position: 'absolute', top: '50%', left: 0, height: '8px',
                                    width: `${((greenRoof - 5) / (50 - 5)) * 100}%`,
                                    background: 'linear-gradient(90deg, #00C9B1, #CC66FF)',
                                    borderRadius: '9999px', transform: 'translateY(-50%)',
                                    pointerEvents: 'none',
                                }} />
                                <input
                                    type="range" min={5} max={50} step={1} value={greenRoof}
                                    onChange={e => setGreenRoof(Number(e.target.value))}
                                    style={{ position: 'relative', zIndex: 1 }}
                                />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#475569', marginTop: '2px' }}>
                                <span>5%</span><span>50%</span>
                            </div>
                        </div>

                        {/* Run button */}
                        <button
                            style={{
                                padding: '12px 20px', borderRadius: '12px',
                                background: 'linear-gradient(135deg, rgba(0,201,177,0.15), rgba(204,102,255,0.15))',
                                border: '1px solid rgba(0,201,177,0.3)',
                                cursor: 'pointer', color: '#f8fafc', fontSize: '14px', fontWeight: 600,
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                transition: 'all 200ms ease',
                            }}
                            onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(0,201,177,0.6)'; e.currentTarget.style.boxShadow = '0 0 20px rgba(0,201,177,0.3)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                            onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(0,201,177,0.3)'; e.currentTarget.style.boxShadow = ''; e.currentTarget.style.transform = ''; }}
                        >
                            <Play size={16} style={{ color: '#00C9B1' }} />
                            Run Simulation
                        </button>
                    </div>

                    {/* Column 2: Result card */}
                    <div className="glass-1 animate-float" style={{
                        borderRadius: '16px',
                        borderTop: '2px solid rgba(0,201,177,0.4)',
                        padding: '20px',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px',
                    }}>
                        <div style={{ fontSize: '11px', color: '#64748b', letterSpacing: '0.08em', fontWeight: 600 }}>PROJECTED TEMPERATURE CHANGE</div>
                        <div style={{ fontSize: '48px', fontWeight: 700, lineHeight: 1 }} className="gradient-text">
                            {totalEffect}°C
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b', fontStyle: 'italic', textAlign: 'center' }}>
                            In city average by Year 5
                        </div>
                        <div style={{ width: '100%', height: '1px', background: 'rgba(255,255,255,0.06)' }} />
                        {/* Sub stats */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
                            {[
                                { label: 'Hotspot Area Reduced', value: `${hotspotReduction}%` },
                                { label: 'CO₂ Offset', value: `${co2}t/yr` },
                                { label: 'Est. Cost', value: `$${(cost).toLocaleString()}K` },
                            ].map(({ label, value }) => (
                                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                                    <span style={{ color: '#64748b' }}>{label}</span>
                                    <span style={{ color: '#f8fafc', fontWeight: 600 }}>{value}</span>
                                </div>
                            ))}
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b', fontStyle: 'italic', textAlign: 'center' }}>
                            This intervention could eliminate {Math.min(Math.round(hotspotReduction / 25), 4)} of 4 current heat island zones by Year 5.
                        </div>
                    </div>

                    {/* Column 3: Bar chart */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>5-Year Temperature Projection</div>
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: `${BAR_H + 24}px` }}>
                            {/* Y axis */}
                            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'flex-end', height: `${BAR_H}px`, paddingBottom: '2px' }}>
                                {[35, 32, 29].map(v => <span key={v} style={{ fontSize: '9px', color: '#475569' }}>{v}°</span>)}
                            </div>
                            {/* Bars */}
                            {yearData.map(({ year, base, inter }) => (
                                <div key={year} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                                    <div style={{ display: 'flex', gap: '3px', alignItems: 'flex-end', height: `${BAR_H}px` }}>
                                        <div
                                            style={{
                                                width: '14px', height: `${barHeight(base)}px`,
                                                background: 'rgba(100,116,139,0.5)', borderRadius: '3px 3px 0 0',
                                                transition: 'height 0.5s ease', cursor: 'pointer',
                                            }}
                                            title={`Baseline: ${base}°C`}
                                        />
                                        <div
                                            style={{
                                                width: '14px', height: `${barHeight(inter)}px`,
                                                background: 'linear-gradient(180deg, #00C9B1, #0ea5e9)',
                                                borderRadius: '3px 3px 0 0', boxShadow: '0 0 6px rgba(0,201,177,0.4)',
                                                transition: 'height 0.5s ease', cursor: 'pointer',
                                            }}
                                            title={`Intervention: ${inter}°C`}
                                        />
                                    </div>
                                    <span style={{ fontSize: '9px', color: '#475569' }}>{year}</span>
                                </div>
                            ))}
                        </div>
                        {/* Legend */}
                        <div style={{ display: 'flex', gap: '12px' }}>
                            {[{ label: 'Baseline', color: 'rgba(100,116,139,0.6)' }, { label: 'Intervention', color: '#00C9B1' }].map(({ label, color }) => (
                                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#64748b' }}>
                                    <div style={{ width: '12px', height: '8px', borderRadius: '2px', background: color }} />
                                    {label}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
