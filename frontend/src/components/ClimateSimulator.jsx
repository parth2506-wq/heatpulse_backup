import { FlaskConical, Zap, ChevronDown, Play, Info } from 'lucide-react';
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
    const [collapsed, setCollapsed] = useState(false);
    
    // Sliders state
    const [trees, setTrees] = useState(1000);
    const [greenRoof, setGreenRoof] = useState(20);
    const [shadeProvider, setShadeProvider] = useState(20);
    const [verticalGarden, setVerticalGarden] = useState(500);
    const [waterSprayed, setWaterSprayed] = useState(1000);
    const [gardensIrrigated, setGardensIrrigated] = useState(5);
    
    // Interaction state
    const [isInteracted, setIsInteracted] = useState(false);
    const [hasRun, setHasRun] = useState(false);

    const handleSliderChange = (setter) => (e) => {
        setter(Number(e.target.value));
        setIsInteracted(true);
        setHasRun(false); // Hide results if they change a slider
    };

    const runSimulation = () => {
        if (isInteracted) {
            setHasRun(true);
        }
    };

    const sliders = [
        { label: '🌳 Tree Plantation Scale', state: trees, setter: setTrees, min: 100, max: 10000, step: 100, unit: 'trees', colors: ['#00C9B1', '#22d3ee'] },
        { label: '🏙️ Green Roofing Coverage', state: greenRoof, setter: setGreenRoof, min: 5, max: 50, step: 1, unit: '%', colors: ['#CC66FF', '#e879f9'] },
        { label: '☂️ Shade Infrastructure', state: shadeProvider, setter: setShadeProvider, min: 0, max: 100, step: 5, unit: '%', colors: ['#f59e0b', '#fbbf24'] },
        { label: '🌿 Vertical Gardening Scale', state: verticalGarden, setter: setVerticalGarden, min: 0, max: 5000, step: 100, unit: 'sq ft', colors: ['#10b981', '#34d399'] },
        { label: '💦 Area of Water Sprayed', state: waterSprayed, setter: setWaterSprayed, min: 0, max: 10000, step: 500, unit: 'sq ft', colors: ['#0ea5e9', '#38bdf8'] },
        { label: '⛲ Gardens Irrigated', state: gardensIrrigated, setter: setGardensIrrigated, min: 0, max: 100, step: 1, unit: 'gardens', colors: ['#6366f1', '#818cf8'] },
    ];

    // Formula dummy adjustments
    const treeEffect = -(trees / 1000) * 0.5;
    const roofEffect = -(greenRoof / 20) * 0.4;
    const shadeEffect = -(shadeProvider / 50) * 0.2;
    const verticalEffect = -(verticalGarden / 1500) * 0.15;
    const waterEffect = -(waterSprayed / 2000) * 0.1;
    const irrigatedEffect = -(gardensIrrigated / 15) * 0.1;

    const totalEffect = (treeEffect + roofEffect + shadeEffect + verticalEffect + waterEffect + irrigatedEffect).toFixed(1);
    const hotspotReduction = Math.min(100, Math.round(
        (trees / 1000) * 8 + 
        (greenRoof / 20) * 5 + 
        (shadeProvider / 50) * 3 +
        (verticalGarden / 1500) * 2 +
        (waterSprayed / 2000) * 1 +
        (gardensIrrigated / 15) * 1
    ));
    const co2 = Math.round(
        (trees / 1000) * 110 + 
        (greenRoof / 20) * 70 +
        (verticalGarden / 1500) * 30
    );
    const cost = Math.round(
        (trees / 1000) * 250 + 
        (greenRoof / 20) * 170 +
        (shadeProvider / 50) * 80 +
        (verticalGarden / 1500) * 60 +
        (waterSprayed / 2000) * 20 +
        (gardensIrrigated / 15) * 40
    );

    // Donut chart logic
    let totalWeight = 0;
    sliders.forEach(s => totalWeight += (s.state / s.max) || 0.05);

    let currentPercent = 0;
    let gradientStr = '';
    sliders.forEach(s => {
        const w = (s.state / s.max) || 0.05;
        const percent = w / totalWeight;
        const start = currentPercent * 100;
        const end = (currentPercent + percent) * 100;
        gradientStr += `${s.colors[0]} ${start}% ${end}%, `;
        currentPercent += percent;
    });
    gradientStr = gradientStr.slice(0, -2);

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
                <div style={{ display: 'flex', flexDirection: 'column', padding: '0 20px 20px' }}>
                    
                    {/* Controls Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '24px' }}>
                        {sliders.map((s, idx) => (
                            <div key={idx} style={{ background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                                    <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>{s.label.substring(2)}</label>
                                    <div style={{ padding: '3px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: 600, color: '#f8fafc', background: s.colors[0], opacity: 0.9 }}>
                                        {s.state.toLocaleString()} {s.unit}
                                    </div>
                                </div>
                                <div style={{ position: 'relative', marginTop: '12px', marginBottom: '4px' }}>
                                    <div style={{
                                        position: 'absolute', top: '50%', left: 0, height: '6px',
                                        width: `${((s.state - s.min) / (s.max - s.min)) * 100}%`,
                                        background: `linear-gradient(90deg, ${s.colors[0]}, ${s.colors[1]})`,
                                        borderRadius: '9999px', transform: 'translateY(-50%)',
                                        pointerEvents: 'none',
                                    }} />
                                    <input
                                        type="range" min={s.min} max={s.max} step={s.step} value={s.state}
                                        onChange={handleSliderChange(s.setter)}
                                        style={{ position: 'relative', zIndex: 1, width: '100%', accentColor: s.colors[0] }}
                                    />
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#475569' }}>
                                    <span>{s.min}</span><span>{s.max}</span>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Run button */}
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
                        <button
                            disabled={!isInteracted}
                            onClick={runSimulation}
                            style={{
                                padding: '14px 32px', borderRadius: '12px',
                                background: isInteracted ? 'linear-gradient(135deg, rgba(0,201,177,0.2), rgba(204,102,255,0.2))' : 'rgba(255,255,255,0.05)',
                                border: `1px solid ${isInteracted ? 'rgba(0,201,177,0.4)' : 'rgba(255,255,255,0.1)'}`,
                                cursor: isInteracted ? 'pointer' : 'not-allowed', color: isInteracted ? '#f8fafc' : '#64748b', fontSize: '16px', fontWeight: 600,
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                transition: 'all 200ms ease',
                                opacity: isInteracted ? 1 : 0.6,
                                boxShadow: isInteracted && !hasRun ? '0 0 20px rgba(0,201,177,0.2)' : 'none'
                            }}
                            onMouseEnter={e => { if (isInteracted) { e.currentTarget.style.borderColor = 'rgba(0,201,177,0.8)'; e.currentTarget.style.transform = 'translateY(-2px)'; } }}
                            onMouseLeave={e => { if (isInteracted) { e.currentTarget.style.borderColor = 'rgba(0,201,177,0.4)'; e.currentTarget.style.transform = ''; } }}
                        >
                            <Play size={18} style={{ color: isInteracted ? '#00C9B1' : '#64748b' }} />
                            {hasRun ? 'Update Simulation' : 'Run Simulator'}
                        </button>
                    </div>

                    {/* Conditional Results Section */}
                    {hasRun && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr 1fr', gap: '20px', animation: 'fadeIn 0.5s ease-in-out', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '24px' }}>
                            
                            {/* Column 1: Result card */}
                            <div className="glass-1 animate-float" style={{
                                borderRadius: '16px',
                                borderTop: '2px solid rgba(0,201,177,0.4)',
                                padding: '20px',
                                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px',
                            }}>
                                <div style={{ fontSize: '11px', color: '#64748b', letterSpacing: '0.08em', fontWeight: 600, textAlign: 'center' }}>PROJECTED TEMPERATURE CHANGE</div>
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
                            </div>

                            {/* Column 2: Bar chart */}
                            <div className="glass-3" style={{ padding: '20px', borderRadius: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                                <div style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500, marginBottom: '16px' }}>5-Year Temperature Projection</div>
                                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: `${BAR_H + 24}px` }}>
                                    {/* Y axis */}
                                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'flex-end', height: `${BAR_H}px`, paddingBottom: '2px', paddingRight: '4px' }}>
                                        {[35, 32, 29].map(v => <span key={v} style={{ fontSize: '10px', color: '#64748b' }}>{v}°</span>)}
                                    </div>
                                    {/* Bars */}
                                    {yearData.map(({ year, base, inter }) => {
                                        // Adjust intervention slightly based on totalEffect so it moves dynamically
                                        const dynamicInter = base + Number(totalEffect) * (year === 'Y1' ? 0.2 : year === 'Y2' ? 0.4 : year === 'Y3' ? 0.6 : year === 'Y5' ? 1.0 : 1.2);
                                        return (
                                        <div key={year} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                                            <div style={{ display: 'flex', gap: '6px', alignItems: 'flex-end', height: `${BAR_H}px` }}>
                                                <div
                                                    style={{
                                                        width: '18px', height: `${Math.max(0, barHeight(base))}px`,
                                                        background: 'rgba(100,116,139,0.3)', borderRadius: '4px 4px 0 0',
                                                        transition: 'height 0.5s ease', cursor: 'pointer',
                                                    }}
                                                    title={`Baseline: ${base}°C`}
                                                />
                                                <div
                                                    style={{
                                                        width: '18px', height: `${Math.max(0, barHeight(dynamicInter))}px`,
                                                        background: 'linear-gradient(180deg, #00C9B1, #0ea5e9)',
                                                        borderRadius: '4px 4px 0 0', boxShadow: '0 0 10px rgba(0,201,177,0.3)',
                                                        transition: 'height 0.5s ease', cursor: 'pointer',
                                                    }}
                                                    title={`Intervention: ${dynamicInter.toFixed(1)}°C`}
                                                />
                                            </div>
                                            <span style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 600 }}>{year}</span>
                                        </div>
                                    )})}
                                </div>
                                {/* Legend */}
                                <div style={{ display: 'flex', gap: '16px', marginTop: '16px', justifyContent: 'center' }}>
                                    {[{ label: 'Baseline', color: 'rgba(100,116,139,0.5)' }, { label: 'Simulation View', color: '#00C9B1' }].map(({ label, color }) => (
                                        <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#94a3b8' }}>
                                            <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: color }} />
                                            {label}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Column 3: Donut Chart Analytics */}
                            <div className="glass-3" style={{ padding: '20px', borderRadius: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                <div style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500, alignSelf: 'flex-start', marginBottom: '16px' }}>Impact Contribution Analytics</div>
                                
                                <div style={{ width: '140px', height: '140px', borderRadius: '50%', background: `conic-gradient(${gradientStr})`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 20px rgba(0,0,0,0.3)', position: 'relative' }}>
                                    <div style={{ width: '100px', height: '100px', background: '#0f172a', borderRadius: '50%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                                        <span style={{ fontSize: '12px', color: '#94a3b8' }}>Total</span>
                                        <span style={{ fontSize: '18px', fontWeight: 700, color: '#f8fafc' }}>{sliders.filter(s => s.state > s.min).length}</span>
                                        <span style={{ fontSize: '10px', color: '#64748b' }}>Activities</span>
                                    </div>
                                </div>
                                
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '6px', marginTop: '16px', width: '100%' }}>
                                    {sliders.map(s => (
                                        <div key={s.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', color: '#cbd5e1' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: s.colors[0] }} />
                                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '90px' }}>{s.label.substring(2)}</span>
                                            </div>
                                            <span style={{ fontWeight: 600 }}>{Math.round(((s.state / s.max || 0.05) / totalWeight) * 100)}%</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
