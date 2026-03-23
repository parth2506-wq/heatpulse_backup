import { Activity, ChevronDown, Search, X, Battery, Wifi, MapPin, Gauge } from 'lucide-react';
import { useState, useEffect } from 'react';
import { getSensorData } from '../services/api';

function getRiskGradient(risk) {
    if (risk < 40) return 'linear-gradient(90deg, #00C9B1, #22d3ee)';
    if (risk < 70) return 'linear-gradient(90deg, #00C9B1, #f59e0b)';
    return 'linear-gradient(90deg, #00C9B1, #f59e0b, #eab308)'; 
}

// Custom animated SVG Sparkline for the Modal
const Sparkline = ({ color }) => {
    const points = "0,35 15,30 30,35 45,20 60,25 75,10 90,15 100,5";
    return (
        <svg viewBox="0 0 100 40" style={{ width: '100%', height: '80px', overflow: 'visible', filter: `drop-shadow(0 4px 6px ${color}40)` }}>
            <defs>
                <linearGradient id="sparkGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="0.5" />
                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
            </defs>
            <polyline points={`${points} 100,40 0,40`} fill="url(#sparkGradient)" />
            <polyline points={points} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="svg-path-anim" />
            <circle cx="100" cy="5" r="3" fill="#fff" stroke={color} strokeWidth="1.5" />
        </svg>
    );
};

export default function SensorPanel() {
    const [filter, setFilter] = useState('');
    const [zones, setZones] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [selectedSensor, setSelectedSensor] = useState(null); 

    const warnTemp = parseFloat(localStorage.getItem('heatpulse_settings_warn') || '35.0');
    const critTemp = parseFloat(localStorage.getItem('heatpulse_settings_crit') || '38.5');

    function getZoneColors(temp) {
        if (temp >= critTemp) return { 
            color: '#eab308', accentColor: '#eab308', hotspot: true, isCritical: true, 
            glassClass: 'glass-yellow',
            bgGradient: 'radial-gradient(circle, rgba(234,179,8,0.12) 0%, transparent 70%)',
            badgeBg: 'rgba(234,179,8,0.2)'
        };
        if (temp >= warnTemp) return { 
            color: '#f97316', accentColor: '#f97316', hotspot: true, isCritical: false,
            glassClass: 'glass-orange',
            bgGradient: 'radial-gradient(circle, rgba(249,115,22,0.12) 0%, transparent 70%)',
            badgeBg: 'rgba(249,115,22,0.18)'
        };
        return { 
            color: '#00C9B1', accentColor: '#00C9B1', hotspot: false, isCritical: false,
            glassClass: 'glass-3',
            bgGradient: 'transparent',
            badgeBg: 'rgba(0,201,177,0.15)'
        };
    }

    useEffect(() => {
        getSensorData()
            .then(data => {
                const styledZones = data.map(z => ({
                    ...z,
                    ...getZoneColors(z.temp)
                }));
                setZones(styledZones);
            })
            .catch(err => {
                console.error(err);
                setError(true);
            })
            .finally(() => setLoading(false));
    }, []);

    const filtered = zones.filter(z => (z.name || `Zone ${z.id}`).toLowerCase().includes(filter.toLowerCase()));

    return (
        <>
            <div className="glass-2" style={{ borderRadius: '16px', display: 'flex', flexDirection: 'column', overflow: 'hidden', height: '100%' }}>
                {/* Header */}
                <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Activity size={18} style={{ color: '#00C9B1' }} />
                            <span style={{ fontSize: '16px', fontWeight: 600 }}>Sensor Readings</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '9999px', fontSize: '11px', color: '#94a3b8' }} className="glass-3">
                            <span>{loading ? '-' : zones.length} zones</span>
                            <ChevronDown size={12} />
                        </div>
                    </div>
                    {/* Filter */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 12px', borderRadius: '9px' }} className="glass-3">
                        <Search size={13} style={{ color: '#64748b' }} />
                        <input
                            value={filter}
                            onChange={e => setFilter(e.target.value)}
                            placeholder="Filter zones..."
                            style={{ background: 'transparent', border: 'none', outline: 'none', fontSize: '12px', color: '#f8fafc', width: '100%' }}
                        />
                    </div>
                </div>

                {/* Zone list */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {loading ? (
                        [1, 2, 3, 4, 5].map(i => (
                            <div key={i} className="glass-3 shimmer-card" style={{ height: '90px', borderRadius: '12px' }} />
                        ))
                    ) : error ? (
                        <div className="glass-red" style={{ padding: '20px', borderRadius: '12px', textAlign: 'center', color: '#f8fafc' }}>
                            <div style={{ marginBottom: '8px', fontWeight: 600 }}>Failed to load sensor data</div>
                            <button onClick={() => window.location.reload()} style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', color: '#fff', cursor: 'pointer' }}>Retry</button>
                        </div>
                    ) : filtered.length === 0 ? (
                        <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
                            No zones match "{filter}"
                        </div>
                    ) : (
                        filtered.map(sensor => (
                            <div
                                key={sensor.id}
                                onClick={() => setSelectedSensor(sensor)}
                                className={`card-hover ${sensor.glassClass}`}
                                style={{
                                    borderRadius: '12px',
                                    padding: '12px',
                                    borderLeft: `3px solid ${sensor.accentColor}`,
                                    position: 'relative',
                                    overflow: 'hidden',
                                    cursor: 'pointer',
                                    transition: 'all 200ms ease'
                                }}
                            >
                                {sensor.hotspot && (
                                    <div style={{
                                        position: 'absolute', top: 0, right: 0, width: '60px', height: '60px',
                                        background: sensor.bgGradient,
                                        pointerEvents: 'none',
                                    }} />
                                )}

                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>{sensor.name || `Zone ${sensor.id}`}</span>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span style={{ fontSize: '22px', fontWeight: 700, color: sensor.color }}>
                                            {sensor.temp}°C
                                        </span>
                                        <span style={{
                                            fontSize: '10px', fontWeight: 700, padding: '2px 7px', borderRadius: '9999px',
                                            background: sensor.badgeBg,
                                            color: sensor.color,
                                            border: `1px solid ${sensor.color}4d`,
                                        }}>
                                            {sensor.status}
                                        </span>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginBottom: '8px' }}>
                                    {[
                                        { label: '💧', val: `${sensor.humidity}%` },
                                        { label: '☀️', val: `${sensor.lux} lx` },
                                        { label: '🌡️', val: `${sensor.surface}°C` },
                                        { label: '⚠️', val: `Risk ${sensor.risk}` },
                                    ].map(({ label, val }) => (
                                        <div key={val} style={{
                                            padding: '2px 6px', borderRadius: '6px', fontSize: '10px', color: '#94a3b8',
                                            background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)',
                                            display: 'flex', alignItems: 'center', gap: '3px',
                                        }}>
                                            <span style={{ fontSize: '9px' }}>{label}</span>{val}
                                        </div>
                                    ))}
                                </div>

                                <div style={{ height: '6px', borderRadius: '9999px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                                    <div style={{
                                        height: '100%',
                                        width: `${sensor.risk}%`,
                                        background: getRiskGradient(sensor.risk),
                                        borderRadius: '9999px',
                                        transition: 'width 0.5s ease',
                                    }} />
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Modal Overlay container */}
            {selectedSensor && (
                <div
                    style={{
                        position: 'fixed', inset: 0, zIndex: 9999,
                        background: 'rgba(10, 15, 30, 0.7)', backdropFilter: 'blur(12px)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        animation: 'fadeIn 200ms ease'
                    }}
                    onClick={() => setSelectedSensor(null)} // click backdrop to close
                >
                    {/* Modal Box */}
                    <div
                        className="glass-1"
                        style={{
                            width: '400px', maxWidth: '90%', borderRadius: '24px', padding: '24px',
                            boxShadow: `0 30px 60px rgba(0,0,0,0.6), 0 0 0 1px ${selectedSensor.accentColor}40`,
                            position: 'relative',
                            display: 'flex', flexDirection: 'column', gap: '20px'
                        }}
                        onClick={e => e.stopPropagation()} // prevent clicks inside from closing
                    >
                        {/* Close Button */}
                        <button
                            onClick={() => setSelectedSensor(null)}
                            style={{ position: 'absolute', top: '20px', right: '20px', width: '32px', height: '32px', borderRadius: '16px', border: 'none', background: 'rgba(255,255,255,0.05)', color: '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                            className="card-hover"
                        >
                            <X size={16} />
                        </button>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ width: '48px', height: '48px', borderRadius: '16px', background: `${selectedSensor.accentColor}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <MapPin size={24} style={{ color: selectedSensor.color }} />
                            </div>
                            <div>
                                <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#f8fafc', margin: 0 }}>{selectedSensor.name || `Zone ${selectedSensor.id}`}</h2>
                                <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0 0', fontFamily: 'monospace' }}>LAT: 20.{Math.floor(Math.random() * 9000) + 1000} · LNG: 77.{Math.floor(Math.random() * 9000) + 1000}</p>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '16px' }}>
                            <div style={{ flex: 1, padding: '16px', borderRadius: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94a3b8', marginBottom: '8px' }}>
                                    <Battery size={14} />
                                    <span style={{ fontSize: '12px', fontWeight: 600 }}>POWER STATE</span>
                                </div>
                                <div style={{ fontSize: '18px', fontWeight: 700, color: '#f8fafc' }}>
                                    {Math.floor(Math.random() * 40) + 60}%
                                </div>
                                <div style={{ fontSize: '11px', color: '#00C9B1', marginTop: '4px' }}>Charging (Solar)</div>
                            </div>
                            <div style={{ flex: 1, padding: '16px', borderRadius: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94a3b8', marginBottom: '8px' }}>
                                    <Wifi size={14} />
                                    <span style={{ fontSize: '12px', fontWeight: 600 }}>CONNECTIVITY</span>
                                </div>
                                <div style={{ fontSize: '18px', fontWeight: 700, color: '#f8fafc' }}>
                                    -42 dBm
                                </div>
                                <div style={{ fontSize: '11px', color: '#00C9B1', marginTop: '4px' }}>Excellent Signal</div>
                            </div>
                        </div>

                        <div style={{ padding: '20px', borderRadius: '16px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.05)', position: 'relative' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94a3b8' }}>
                                    <Gauge size={14} />
                                    <span style={{ fontSize: '12px', fontWeight: 600 }}>24H THERMAL TREND</span>
                                </div>
                                <span style={{ fontSize: '14px', fontWeight: 700, color: selectedSensor.color }}>{selectedSensor.temp}°C NOW</span>
                            </div>
                            <Sparkline color={selectedSensor.color} />
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '10px', color: '#64748b' }}>
                                <span>Yesterday</span>
                                <span>Last 6h</span>
                                <span>Present</span>
                            </div>
                        </div>

                    </div>
                </div>
            )}
        </>
    );
}
