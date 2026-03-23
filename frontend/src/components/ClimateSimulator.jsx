import { FlaskConical, Zap, ChevronDown, Play, Info } from 'lucide-react';
import { useState } from 'react';

// Bar chart data: 5 year pairs, baseline vs intervention
const initialYearData = [
    { year: 'Y1', base: 32.1, inter: 32.1 },
    { year: 'Y2', base: 32.5, inter: 32.5 },
    { year: 'Y3', base: 33.0, inter: 33.0 },
    { year: 'Y5', base: 33.6, inter: 33.6 },
    { year: 'Y10', base: 34.2, inter: 34.2 },
];

const BAR_MIN = 28, BAR_MAX = 35;
const BAR_H = 120;

function barHeight(v) {
    return ((v - BAR_MIN) / (BAR_MAX - BAR_MIN)) * BAR_H;
}

export default function ClimateSimulator() {
    const [collapsed, setCollapsed] = useState(false);
    
    // Sliders state (Defaults updated to 0)
    const [trees, setTrees] = useState(0);
    const [greenRoof, setGreenRoof] = useState(0);
    const [shadeProvider, setShadeProvider] = useState(0);
    const [verticalGarden, setVerticalGarden] = useState(0);
    const [waterSprayed, setWaterSprayed] = useState(0);
    const [gardensIrrigated, setGardensIrrigated] = useState(0);
    
    // Interaction & Results State
    const [isInteracted, setIsInteracted] = useState(false);
    const [results, setResults] = useState(null);
    const [mode, setMode] = useState('greenery'); // 'greenery' or 'aftermath'

    // Aftermath specific state
    const [rainIntensity, setRainIntensity] = useState(0);
    const [duration, setDuration] = useState(0);
    const [absorbtion, setAbsorbtion] = useState(0);


    const handleSliderChange = (setter, min, max) => (e) => {
        let val = Number(e.target.value);
        if (val < min) val = min;
        if (val > max) val = max;
        setter(val);
        setIsInteracted(true);
    };

    const runSimulation = () => {
        if (mode === 'greenery') {
            // Mathematical Logic & Metrics Calculation
            const total_city_area = 1000000; // Simulated 1M sq meters
            const population_density = 0.005; // People per sq meter
            const maturity_factor = 1.0; // Y5 Baseline

            const tree_area = trees * 25;
            const total_area_covered = tree_area + greenRoof + verticalGarden + shadeProvider + waterSprayed + (gardensIrrigated * 50);
            const area_covered_percent = ((total_area_covered / total_city_area) * 100).toFixed(2);
            
            const people_benefited = Math.round(total_area_covered * population_density);
            const tree_impact_level = Math.round(maturity_factor * 100);

            const temperature_reduction = (
                (trees * 0.0005) +
                (greenRoof * 0.002) +
                (shadeProvider * 0.0015) +
                (verticalGarden * 0.0012) +
                (waterSprayed * 0.0008) +
                (gardensIrrigated * 0.01)
            ) * maturity_factor;

            const heat_index_reduction = (temperature_reduction * 1.2).toFixed(2);

            const co2_offset = (trees * 22) + (greenRoof * 2.5) + (verticalGarden * 1.8) + (shadeProvider * 0.5);
            const co2_offset_tons = (co2_offset / 1000).toFixed(2);

            const cost_inr = (trees * 150) + (greenRoof * 200) + (verticalGarden * 180) + (shadeProvider * 120) + (waterSprayed * 2) + (gardensIrrigated * 500);
            
            const max_efficiency = 0.2; 
            const efficiency = cost_inr > 0 ? (temperature_reduction * total_area_covered) / cost_inr : 0;
            const efficiency_score = Math.min(100, Math.round((efficiency / max_efficiency) * 100));

            setResults({
                temperature_reduction: temperature_reduction.toFixed(2),
                heat_index_reduction,
                co2_offset_tons,
                cost_inr,
                area_covered_percent,
                people_benefited,
                tree_impact_level,
                efficiency_score
            });
        } else {
            // Cloudburst Aftermath Logic
            const totalRain = (rainIntensity * (duration / 60));
            const runoff = Math.max(0, totalRain * (1 - (absorbtion / 100)));
            const tempDrop = (totalRain * 0.15) + (absorbtion * 0.05); // Evaporative cooling + water mass
            
            setResults({
                temperature_reduction: tempDrop.toFixed(2),
                runoff_mm: runoff.toFixed(1),
                flood_probability: Math.min(100, (runoff / 50) * 100).toFixed(0),
                recovery_time: Math.round((runoff * 2)), // mins per mm
                cool_duration_hrs: Math.round((tempDrop * 2))
            });
        }
        
        setIsInteracted(false); 
    };


    const sliders = [
        { label: '🌳 Tree Plantation Scale', state: trees, setter: setTrees, min: 0, max: 10000, step: 100, unit: 'trees', colors: ['#00C9B1', '#22d3ee'] },
        { label: '🏙️ Green Roofing Coverage', state: greenRoof, setter: setGreenRoof, min: 0, max: 50000, step: 100, unit: 'm²', colors: ['#CC66FF', '#e879f9'] },
        { label: '☂️ Shade Infrastructure', state: shadeProvider, setter: setShadeProvider, min: 0, max: 10000, step: 50, unit: 'm²', colors: ['#f59e0b', '#fbbf24'] },
        { label: '🌿 Vertical Gardening Scale', state: verticalGarden, setter: setVerticalGarden, min: 0, max: 5000, step: 100, unit: 'm²', colors: ['#10b981', '#34d399'] },
        { label: '💦 Area of Water Sprayed', state: waterSprayed, setter: setWaterSprayed, min: 0, max: 10000, step: 500, unit: 'm²', colors: ['#0ea5e9', '#38bdf8'] },
        { label: '⛲ Gardens Irrigated', state: gardensIrrigated, setter: setGardensIrrigated, min: 0, max: 100, step: 1, unit: 'gardens', colors: ['#6366f1', '#818cf8'] },
    ];

    // Donut chart logic
    let totalWeight = 0;
    sliders.forEach(s => totalWeight += (s.state / (s.max || 1)) || 0.05);

    let currentPercent = 0;
    let gradientStr = '';
    sliders.forEach(s => {
        const w = (s.state / (s.max || 1)) || 0.05;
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
                        <Zap size={10} />NEW AI METRICS
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ display: 'flex', padding: '2px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
                        <button 
                            onClick={() => { setMode('greenery'); setResults(null); }}
                            style={{
                                padding: '4px 12px', borderRadius: '6px', border: 'none',
                                background: mode === 'greenery' ? '#00C9B1' : 'transparent',
                                color: mode === 'greenery' ? '#0f172a' : '#94a3b8',
                                fontSize: '11px', fontWeight: 800, cursor: 'pointer'
                            }}
                        >Urban Greenery</button>
                        <button 
                            onClick={() => { setMode('aftermath'); setResults(null); }}
                            style={{
                                padding: '4px 12px', borderRadius: '6px', border: 'none',
                                background: mode === 'aftermath' ? '#3b82f6' : 'transparent',
                                color: mode === 'aftermath' ? '#fff' : '#94a3b8',
                                fontSize: '11px', fontWeight: 800, cursor: 'pointer'
                            }}
                        >Cloudburst Aftermath</button>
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
                        {mode === 'greenery' ? sliders.map((s, idx) => (
                            <div key={idx} style={{ background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                                    <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>{s.label.substring(2)}</label>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <input 
                                            type="number" value={s.state} onChange={handleSliderChange(s.setter, s.min, s.max)}
                                            className="glass-3"
                                            style={{ 
                                                width: '74px', padding: '4px 6px', borderRadius: '6px', 
                                                border: `1px solid rgba(255,255,255,0.1)`, borderBottom: `2px solid ${s.colors[0]}`,
                                                color: '#f8fafc', fontSize: '12px', outline: 'none', textAlign: 'right'
                                            }}
                                        />
                                        <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600, width: '40px' }}>{s.unit}</span>
                                    </div>
                                </div>
                                <div style={{ position: 'relative', marginTop: '12px', marginBottom: '4px' }}>
                                    <div style={{
                                        position: 'absolute', top: '50%', left: 0, height: '6px',
                                        width: `${((s.state - s.min) / (s.max - s.min || 1)) * 100}%`,
                                        background: `linear-gradient(90deg, ${s.colors[0]}, ${s.colors[1]})`,
                                        borderRadius: '9999px', transform: 'translateY(-50%)',
                                        pointerEvents: 'none',
                                    }} />
                                    <input
                                        type="range" min={s.min} max={s.max} step={s.step} value={s.state}
                                        onChange={handleSliderChange(s.setter, s.min, s.max)}
                                        style={{ position: 'relative', zIndex: 1, width: '100%', accentColor: s.colors[0] }}
                                    />
                                </div>
                            </div>
                        )) : [
                            { label: '🌧️ Rainfall Intensity', state: rainIntensity, setter: setRainIntensity, min: 0, max: 200, step: 10, unit: 'mm/h', color: '#3b82f6' },
                            { label: '⏱️ Duration', state: duration, setter: setDuration, min: 0, max: 180, step: 10, unit: 'mins', color: '#60a5fa' },
                            { label: '🧽 Permeable Surface Action', state: absorbtion, setter: setAbsorbtion, min: 0, max: 100, step: 5, unit: '%', color: '#00C9B1' },
                        ].map((s, idx) => (
                            <div key={idx} style={{ background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                                    <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>{s.label.substring(2)}</label>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <input 
                                            type="number" value={s.state} onChange={handleSliderChange(s.setter, s.min, s.max)}
                                            style={{ 
                                                width: '74px', padding: '4px 6px', borderRadius: '6px', background: 'rgba(10,15,30,0.5)',
                                                border: `1px solid rgba(255,255,255,0.1)`, borderBottom: `2px solid ${s.color}`,
                                                color: '#f8fafc', fontSize: '12px', textAlign: 'right'
                                            }}
                                        />
                                        <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>{s.unit}</span>
                                    </div>
                                </div>
                                <input
                                    type="range" min={s.min} max={s.max} step={s.step} value={s.state}
                                    onChange={handleSliderChange(s.setter, s.min, s.max)}
                                    style={{ width: '100%', accentColor: s.color }}
                                />
                            </div>
                        ))}
                    </div>


                    {/* Run button */}
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
                        <button
                            onClick={runSimulation}
                            style={{
                                padding: '14px 32px', borderRadius: '12px',
                                background: isInteracted || !results ? 'linear-gradient(135deg, rgba(0,201,177,0.2), rgba(204,102,255,0.2))' : 'rgba(255,255,255,0.05)',
                                border: `1px solid ${isInteracted || !results ? 'rgba(0,201,177,0.4)' : 'rgba(255,255,255,0.1)'}`,
                                cursor: 'pointer', color: '#f8fafc', fontSize: '16px', fontWeight: 600,
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                transition: 'all 200ms ease',
                                boxShadow: isInteracted || !results ? '0 0 20px rgba(0,201,177,0.2)' : 'none'
                            }}
                            onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(0,201,177,0.8)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                            onMouseLeave={e => { e.currentTarget.style.borderColor = isInteracted || !results ? 'rgba(0,201,177,0.4)' : 'rgba(255,255,255,0.1)'; e.currentTarget.style.transform = ''; }}
                        >
                            <Play size={18} style={{ color: isInteracted || !results ? '#00C9B1' : '#64748b' }} />
                            Run Simulator
                        </button>
                    </div>

                    {/* Conditional Results Section */}
                    {results && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeIn 0.5s ease-in-out', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '24px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr 1fr', gap: '20px' }}>
                                
                                {/* Column 1: Advanced Metrics Result card */}
                                <div className="glass-1 animate-float" style={{
                                    borderRadius: '16px',
                                    borderTop: '2px solid rgba(0,201,177,0.4)',
                                    padding: '20px',
                                    display: 'flex', flexDirection: 'column', gap: '16px',
                                }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                        <div style={{ fontSize: '11px', color: '#64748b', letterSpacing: '0.08em', fontWeight: 600, textAlign: 'center' }}>TEMP. REDUCTION</div>
                                        <div style={{ fontSize: '48px', fontWeight: 700, lineHeight: 1, color: mode === 'greenery' ? '#00C9B1' : '#3b82f6' }}>
                                            -{results.temperature_reduction}°C
                                        </div>
                                    </div>
                                    <div style={{ width: '100%', height: '1px', background: 'rgba(255,255,255,0.06)' }} />
                                    
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', width: '100%' }}>
                                        {mode === 'greenery' ? [
                                            { label: 'CO₂ Offset', value: `${results.co2_offset_tons} t/yr` },
                                            { label: 'Est. Cost', value: `₹${results.cost_inr.toLocaleString()}` },
                                            { label: 'Area Covered', value: `${results.area_covered_percent}%` },
                                            { label: 'People Benefited', value: `${results.people_benefited.toLocaleString()}` },
                                            { label: 'Maturity (Y5)', value: `${results.tree_impact_level}%` },
                                            { label: 'Heat Index', value: `-${results.heat_index_reduction}°C` },
                                            { label: 'Efficiency', value: `${results.efficiency_score}/100` },
                                        ].map(({ label, value }) => (
                                            <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                                <span style={{ fontSize: '10px', color: '#64748b', fontWeight: 500 }}>{label}</span>
                                                <span style={{ fontSize: '14px', color: '#f8fafc', fontWeight: 600 }}>{value}</span>
                                            </div>
                                        )) : [
                                            { label: 'Runoff Surplus', value: `${results.runoff_mm} mm` },
                                            { label: 'Flood Risk', value: `${results.flood_probability}%` },
                                            { label: 'Cooling Effect', value: `${results.cool_duration_hrs} hrs` },
                                            { label: 'Recovery Time', value: `${results.recovery_time} mins` },
                                        ].map(({ label, value }) => (
                                            <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                                <span style={{ fontSize: '10px', color: '#64748b', fontWeight: 500 }}>{label}</span>
                                                <span style={{ fontSize: '14px', color: '#f8fafc', fontWeight: 600 }}>{value}</span>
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
                                        {initialYearData.map(({ year, base }) => {
                                            // Adjust intervention mathematically based on the calculated reduction
                                            const dynamicInter = base - (Number(results.temperature_reduction) * (year === 'Y1' ? 0.3 : year === 'Y2' ? 0.5 : year === 'Y3' ? 0.7 : year === 'Y5' ? 1.0 : 1.1));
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
                                                <span style={{ fontWeight: 600 }}>{Math.round(((s.state / (s.max || 1) || 0.05) / totalWeight) * 100)}%</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                            
                            {/* Disclaimer Text */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginTop: '4px', opacity: 0.7 }}>
                                <Info size={12} color="#94a3b8" />
                                <span style={{ fontSize: '11px', color: '#94a3b8', fontStyle: 'italic' }}>
                                    All values are estimated based on simulation models and environmental assumptions.
                                </span>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
