import { Activity, ChevronDown, Search } from 'lucide-react';
import { useState, useEffect } from 'react';
import { getSensorData } from '../services/api';

function getRiskGradient(risk) {
    if (risk < 40) return 'linear-gradient(90deg, #00C9B1, #22d3ee)';
    if (risk < 70) return 'linear-gradient(90deg, #00C9B1, #f59e0b)';
    return 'linear-gradient(90deg, #00C9B1, #f59e0b, #ef4444)';
}

function getZoneColors(risk) {
    if (risk >= 70) return { color: '#ef4444', accentColor: '#ef4444', hotspot: true };
    if (risk >= 50) return { color: '#f97316', accentColor: '#f97316', hotspot: true }; // WARNING
    if (risk >= 30) return { color: '#f59e0b', accentColor: '#f59e0b', hotspot: false }; // WATCH
    return { color: '#00C9B1', accentColor: '#00C9B1', hotspot: false }; // NORMAL
}

export default function SensorPanel() {
    const [filter, setFilter] = useState('');
    const [zones, setZones] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getSensorData()
            .then(data => {
                // Map API data to UI colors dynamically based on risk/status
                const styledZones = data.map(z => ({
                    ...z,
                    ...getZoneColors(z.risk)
                }));
                setZones(styledZones);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    const filtered = zones.filter(z => `Zone ${z.id}`.toLowerCase().includes(filter.toLowerCase()));

    return (
        <div className="glass-2" style={{ borderRadius: '16px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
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
                    // Skeleton loader
                    [1, 2, 3, 4, 5].map(i => (
                        <div key={i} className="glass-3 shimmer-card" style={{ height: '90px', borderRadius: '12px' }} />
                    ))
                ) : filtered.length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
                        No zones match "{filter}"
                    </div>
                ) : (
                    filtered.map(({ id, temp, status, humidity, lux, surface, risk, color, accentColor, hotspot }) => (
                        <div
                            key={id}
                            className={`card-hover ${hotspot ? 'glass-red' : 'glass-3'}`}
                            style={{
                                borderRadius: '12px',
                                padding: '12px',
                                borderLeft: `3px solid ${accentColor}`,
                                position: 'relative',
                                overflow: 'hidden',
                            }}
                        >
                            {/* Hotspot glow BG */}
                            {hotspot && (
                                <div style={{
                                    position: 'absolute', top: 0, right: 0, width: '60px', height: '60px',
                                    background: 'radial-gradient(circle, rgba(239,68,68,0.12) 0%, transparent 70%)',
                                    pointerEvents: 'none',
                                }} />
                            )}

                            {/* Top row */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                                <span style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>Zone {id}</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ fontSize: '22px', fontWeight: 700, color }}>
                                        {temp}°C
                                    </span>
                                    <span style={{
                                        fontSize: '10px', fontWeight: 700, padding: '2px 7px', borderRadius: '9999px',
                                        background: hotspot ? 'rgba(239,68,68,0.2)' : 'rgba(0,201,177,0.15)',
                                        color: hotspot ? '#ef4444' : '#00C9B1',
                                        border: hotspot ? '1px solid rgba(239,68,68,0.3)' : '1px solid rgba(0,201,177,0.3)',
                                    }}>
                                        {status}
                                    </span>
                                </div>
                            </div>

                            {/* Metric chips */}
                            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginBottom: '8px' }}>
                                {[
                                    { label: '💧', val: `${humidity}%` },
                                    { label: '☀️', val: `${lux} lx` },
                                    { label: '🌡️', val: `${surface}°C` },
                                    { label: '⚠️', val: `Risk ${risk}` },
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

                            {/* Risk progress bar */}
                            <div style={{ height: '6px', borderRadius: '9999px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                                <div style={{
                                    height: '100%',
                                    width: `${risk}%`,
                                    background: getRiskGradient(risk),
                                    borderRadius: '9999px',
                                    transition: 'width 0.5s ease',
                                }} />
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
