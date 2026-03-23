import { X, MapPin, Battery, Wifi, Gauge } from 'lucide-react';
import { createPortal } from 'react-dom';

const Sparkline = ({ color }) => {
    const points = "0,35 15,30 30,35 45,20 60,25 75,10 90,15 100,5";
    return (
        <svg viewBox="0 0 100 40" style={{ width: '100%', height: '80px', overflow: 'visible', filter: `drop-shadow(0 4px 6px ${color}40)` }}>
            <defs>
                <linearGradient id="sparkGradientModal" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="0.5" />
                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
            </defs>
            <polyline points={`${points} 100,40 0,40`} fill="url(#sparkGradientModal)" />
            <polyline points={points} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="svg-path-anim" />
            <circle cx="100" cy="5" r="3" fill="#fff" stroke={color} strokeWidth="1.5" />
        </svg>
    );
};

export default function SensorDetailModal({ sensor, onClose }) {
    if (!sensor) return null;

    const accentColor = sensor.accentColor || sensor.color || '#00C9B1';
    const temp = sensor.temp ?? sensor.temperature;
    const name = sensor.name || sensor.zone_name || `Zone ${sensor.id}`;

    return createPortal(
        <div
            style={{
                position: 'fixed', inset: 0, zIndex: 9999,
                background: 'rgba(10, 15, 30, 0.7)', backdropFilter: 'blur(12px)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                animation: 'fadeIn 200ms ease'
            }}
            onClick={onClose}
        >
            <div
                className="glass-1"
                style={{
                    width: '400px', maxWidth: '90%', borderRadius: '24px', padding: '24px',
                    boxShadow: `0 30px 60px rgba(0,0,0,0.6), 0 0 0 1px ${accentColor}40`,
                    position: 'relative',
                    display: 'flex', flexDirection: 'column', gap: '20px'
                }}
                onClick={e => e.stopPropagation()}
            >
                {/* Close Button */}
                <button
                    onClick={onClose}
                    style={{ position: 'absolute', top: '20px', right: '20px', width: '32px', height: '32px', borderRadius: '16px', border: 'none', background: 'rgba(255,255,255,0.05)', color: '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                    className="card-hover"
                >
                    <X size={16} />
                </button>

                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '16px', background: `${accentColor}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <MapPin size={24} style={{ color: accentColor }} />
                    </div>
                    <div>
                        <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#f8fafc', margin: 0 }}>{name}</h2>
                        <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0 0', fontFamily: 'monospace' }}>
                            STATUS: <span style={{ color: accentColor, fontWeight: 700 }}>{sensor.status || 'NORMAL'}</span>
                        </p>
                    </div>
                </div>

                {/* Stats row */}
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
                        <div style={{ fontSize: '18px', fontWeight: 700, color: '#f8fafc' }}>-42 dBm</div>
                        <div style={{ fontSize: '11px', color: '#00C9B1', marginTop: '4px' }}>Excellent Signal</div>
                    </div>
                </div>

                {/* Quick metrics */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {[
                        { label: '💧 Humidity', val: sensor.humidity != null ? `${sensor.humidity}%` : '—' },
                        { label: '☀️ UV', val: sensor.lux != null ? `${sensor.lux} lx` : '—' },
                        { label: '🌡️ Surface', val: sensor.surface != null ? `${sensor.surface}°C` : '—' },
                        { label: '⚠️ Risk', val: sensor.risk != null ? `${sensor.risk}%` : '—' },
                    ].map(({ label, val }) => (
                        <div key={label} style={{
                            padding: '6px 12px', borderRadius: '8px', fontSize: '12px', color: '#94a3b8',
                            background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)',
                        }}>
                            <span style={{ fontSize: '11px' }}>{label}: </span>
                            <span style={{ color: '#f8fafc', fontWeight: 600 }}>{val}</span>
                        </div>
                    ))}
                </div>

                {/* Sparkline */}
                <div style={{ padding: '20px', borderRadius: '16px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94a3b8' }}>
                            <Gauge size={14} />
                            <span style={{ fontSize: '12px', fontWeight: 600 }}>24H THERMAL TREND</span>
                        </div>
                        <span style={{ fontSize: '14px', fontWeight: 700, color: accentColor }}>{temp != null ? temp.toFixed(1) : '—'}°C NOW</span>
                    </div>
                    <Sparkline color={accentColor} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '10px', color: '#64748b' }}>
                        <span>Yesterday</span>
                        <span>Last 6h</span>
                        <span>Present</span>
                    </div>
                </div>
            </div>
        </div>
    , document.body);
}
