import { Thermometer, Flame, Wifi, Activity } from 'lucide-react';
import { useState, useEffect } from 'react';
import { getCitySummary } from '../services/api';

const deltaColors = { up: '#ef4444', good: '#22c55e', neutral: '#64748b' };

export default function StatCards() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        getCitySummary()
            .then(setData)
            .catch(err => {
                console.error(err);
                setError(true);
            })
            .finally(() => setLoading(false));
    }, []);

    if (error) {
        return (
            <div className="glass-red" style={{ borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '120px', gridColumn: '1 / -1' }}>
                <span style={{ color: '#f8fafc', fontWeight: 600 }}>Failed to load city summary data.</span>
                <button onClick={() => window.location.reload()} style={{ marginLeft: '12px', padding: '6px 12px', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', color: '#fff', cursor: 'pointer' }}>Retry</button>
            </div>
        );
    }

    // Skeleton loader
    if (loading || !data) {
        return (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
                {[1, 2, 3, 4].map(i => (
                    <div key={i} className="glass-2 shimmer-card" style={{ height: '120px', borderRadius: '16px' }} />
                ))}
            </div>
        );
    }

    // Map API data to card config
    const cards = [
        {
            id: 'avg-temp',
            label: 'City Avg Temp',
            value: `${data.avgTemp}°C`,
            delta: `${data.avgTempDelta > 0 ? '+' : ''}${data.avgTempDelta}° vs yesterday`,
            deltaDir: data.avgTempDelta > 0 ? 'up' : 'neutral',
            color: '#f97316',
            Icon: Thermometer,
            iconBg: 'rgba(249,115,22,0.15)',
            iconBorder: 'rgba(249,115,22,0.3)',
        },
        {
            id: 'hotspots',
            label: 'Active Hotspots',
            value: data.activeHotspots,
            delta: `${data.hotspotsDelta > 0 ? '+' : ''}${data.hotspotsDelta} in past hour`,
            deltaDir: data.hotspotsDelta > 0 ? 'up' : 'neutral',
            sub: 'zones critical',
            color: '#ef4444',
            Icon: Flame,
            iconBg: 'rgba(239,68,68,0.15)',
            iconBorder: 'rgba(239,68,68,0.3)',
            ping: data.activeHotspots > 0,
        },
        {
            id: 'sensors',
            label: 'Sensors Online',
            value: `${data.sensorsOnline}/${data.sensorsTotal}`,
            delta: data.sensorsOnline === data.sensorsTotal ? 'All nominal' : 'Attention needed',
            deltaDir: data.sensorsOnline === data.sensorsTotal ? 'good' : 'up',
            color: '#00C9B1',
            Icon: Wifi,
            iconBg: 'rgba(0,201,177,0.15)',
            iconBorder: 'rgba(0,201,177,0.3)',
            dot: data.sensorsOnline === data.sensorsTotal,
        },
        {
            id: 'heat-risk',
            label: 'Heat Risk Score',
            value: `${data.heatRiskScore}/100`,
            delta: data.heatRiskScore > 75 ? 'High risk level' : 'Moderate risk',
            deltaDir: data.heatRiskScore > 75 ? 'up' : 'neutral',
            color: '#f59e0b',
            Icon: Activity,
            iconBg: 'rgba(245,158,11,0.15)',
            iconBorder: 'rgba(245,158,11,0.3)',
            progress: data.heatRiskScore,
        },
    ];

    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
            {cards.map(({ id, label, value, delta, deltaDir, sub, color, Icon, iconBg, iconBorder, ping, dot, progress }, i) => (
                <div
                    key={id}
                    className="glass-2 shimmer-card card-hover"
                    style={{
                        borderRadius: '16px',
                        padding: '16px 20px',
                        borderTop: `1.5px solid ${color}`,
                        position: 'relative',
                        overflow: 'hidden',
                        animationDelay: `${i * 0.1}s`,
                    }}
                >
                    <div style={{
                        position: 'absolute', top: 0, left: 0, right: 0, height: '60px',
                        background: `linear-gradient(180deg, ${color}18 0%, transparent 100%)`,
                        pointerEvents: 'none',
                    }} />

                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', position: 'relative' }}>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 500, marginBottom: '6px' }}>{label}</div>
                            <div style={{ fontSize: '36px', fontWeight: 700, color: '#f8fafc', lineHeight: 1.1, marginBottom: '4px' }}>{value}</div>
                            {sub && <div style={{ fontSize: '11px', color: '#64748b' }}>{sub}</div>}

                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                                {dot && <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22c55e', flexShrink: 0 }} />}
                                <span style={{ fontSize: '11px', color: deltaColors[deltaDir] || '#64748b' }}>{delta}</span>
                            </div>

                            {progress !== undefined && (
                                <div style={{ marginTop: '8px' }}>
                                    <div style={{ height: '6px', borderRadius: '9999px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                                        <div style={{
                                            height: '100%', width: `${progress}%`,
                                            background: `linear-gradient(90deg, #00C9B1, #f59e0b, #ef4444)`,
                                            backgroundSize: `${100 / (progress / 100)}% 100%`,
                                            backgroundPosition: '0 0', borderRadius: '9999px',
                                        }} />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div style={{ position: 'relative', marginLeft: '12px' }}>
                            <div style={{
                                width: '44px', height: '44px', borderRadius: '50%',
                                background: iconBg, border: `1px solid ${iconBorder}`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}>
                                <Icon size={20} style={{ color }} />
                            </div>
                            {ping && (
                                <div style={{ position: 'absolute', inset: '-4px', borderRadius: '50%', border: `2px solid ${color}`, opacity: 0.5 }} className="animate-ping" />
                            )}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
