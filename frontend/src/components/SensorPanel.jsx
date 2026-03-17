import { Activity, ChevronDown, Search } from 'lucide-react';
import { useState } from 'react';

const zones = [
    { id: 'A', temp: 21.3, status: 'NORMAL', humidity: '55%', lux: '210 lx', surface: '28°C', risk: 18, color: '#00C9B1', accentColor: '#00C9B1' },
    { id: 'B', temp: 34.2, status: 'HOTSPOT', humidity: '38%', lux: '780 lx', surface: '44°C', risk: 71, color: '#f97316', accentColor: '#f97316', hotspot: true },
    { id: 'C', temp: 38.4, status: 'HOTSPOT', humidity: '32%', lux: '920 lx', surface: '52°C', risk: 92, color: '#ef4444', accentColor: '#ef4444', hotspot: true },
    { id: 'D', temp: 27.8, status: 'NORMAL', humidity: '48%', lux: '440 lx', surface: '34°C', risk: 35, color: '#22d3ee', accentColor: '#22d3ee' },
    { id: 'E', temp: 31.2, status: 'NORMAL', humidity: '41%', lux: '610 lx', surface: '41°C', risk: 58, color: '#f59e0b', accentColor: '#f59e0b' },
    { id: 'F', temp: 36.1, status: 'HOTSPOT', humidity: '35%', lux: '840 lx', surface: '48°C', risk: 82, color: '#ef4444', accentColor: '#ef4444', hotspot: true },
    { id: 'G', temp: 25.4, status: 'NORMAL', humidity: '52%', lux: '320 lx', surface: '31°C', risk: 28, color: '#00C9B1', accentColor: '#00C9B1' },
    { id: 'H', temp: 22.6, status: 'NORMAL', humidity: '61%', lux: '180 lx', surface: '26°C', risk: 14, color: '#00C9B1', accentColor: '#00C9B1' },
];

function getRiskGradient(risk) {
    if (risk < 40) return 'linear-gradient(90deg, #00C9B1, #22d3ee)';
    if (risk < 70) return 'linear-gradient(90deg, #00C9B1, #f59e0b)';
    return 'linear-gradient(90deg, #00C9B1, #f59e0b, #ef4444)';
}

export default function SensorPanel() {
    const [filter, setFilter] = useState('');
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
                        <span>8 zones</span>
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
                {filtered.map(({ id, temp, status, humidity, lux, surface, risk, color, accentColor, hotspot }) => (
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
                                { label: '💧', val: humidity },
                                { label: '☀️', val: lux },
                                { label: '🌡️', val: surface },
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
                ))}
            </div>
        </div>
    );
}
