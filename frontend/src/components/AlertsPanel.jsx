import { Bell, X, ArrowRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import { getAlerts } from '../services/api';

export default function AlertsPanel({ globalSearchQuery = '' }) {
    const [visible, setVisible] = useState(true);
    const [dismissed, setDismissed] = useState([]);
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        getAlerts()
            .then(setAlerts)
            .catch(err => {
                console.error(err);
                setError(true);
            })
            .finally(() => setLoading(false));
    }, []);

    if (!visible) return null;

    const active = alerts.filter(a => 
        !dismissed.includes(a.id) && (
            !globalSearchQuery || 
            a.zone.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
            a.severity.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
            a.details.toLowerCase().includes(globalSearchQuery.toLowerCase())
        )
    );

    let headerColor = '#00C9B1'; 
    let headerPulseClass = 'animate-glow-teal';
    let headerBg = 'rgba(0,201,177,0.2)';

    if (active.some(a => a.severity === 'CRITICAL')) {
        headerColor = '#eab308';
        headerPulseClass = 'animate-glow-yellow';
        headerBg = 'rgba(234,179,8,0.2)';
    } else if (active.some(a => a.severity === 'WARNING')) {
        headerColor = '#f97316';
        headerPulseClass = '';
        headerBg = 'rgba(249,115,22,0.2)';
    }

    return (
        <div
            className="glass-pop"
            style={{
                position: 'fixed',
                top: '88px',
                right: '20px',
                width: '320px',
                zIndex: 60,
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
            }}
        >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Bell size={16} style={{ color: headerColor, filter: `drop-shadow(0 0 5px ${headerColor})` }} className={headerPulseClass} />
                    <span style={{ fontSize: '14px', fontWeight: 600 }}>Live Alerts</span>
                    <div style={{ padding: '2px 7px', borderRadius: '9999px', fontSize: '11px', fontWeight: 700, color: headerColor, background: headerBg }}>
                        {loading ? '…' : active.length}
                    </div>
                </div>
                <button
                    onClick={() => setVisible(false)}
                    style={{ width: '28px', height: '28px', borderRadius: '50%', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', background: 'rgba(255,255,255,0.05)' }}
                >
                    <X size={14} />
                </button>
            </div>

            {/* Alert cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '10px' }}>
                {loading ? (
                    [1, 2, 3].map(i => (
                        <div key={i} className="glass-3 shimmer-card" style={{ height: '68px', borderRadius: '10px' }} />
                    ))
                ) : error ? (
                    <div className="glass-red" style={{ padding: '20px', borderRadius: '10px', textAlign: 'center', color: '#f8fafc' }}>
                        <div style={{ marginBottom: '8px', fontWeight: 600 }}>Failed to load alerts</div>
                        <button onClick={() => window.location.reload()} style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', color: '#fff', cursor: 'pointer' }}>Retry</button>
                    </div>
                ) : active.length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>No active alerts</div>
                ) : (
                    active.map(({ id, zone, severity, details, time, color, badgeBg, cardClass, ping }) => (
                        <div
                            key={id}
                            className={cardClass}
                            style={{
                                borderRadius: '10px',
                                padding: '10px 12px',
                                borderLeft: `3px solid ${color}`,
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                            }}
                        >
                            {/* Ping dot */}
                            <div style={{ position: 'relative', flexShrink: 0, width: '8px', height: '8px' }}>
                                <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: color }} />
                                {ping && <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: `${color}80` }} className="animate-ping" />}
                            </div>

                            {/* Text */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>{zone}</span>
                                    <span style={{
                                        fontSize: '10px', fontWeight: 700, padding: '1px 6px', borderRadius: '9999px',
                                        color, background: badgeBg, border: `1px solid ${color}40`,
                                    }}>{severity}</span>
                                </div>
                                <div style={{ fontSize: '11px', color: '#94a3b8' }}>{details}</div>
                                <div style={{ fontSize: '10px', color: '#475569', marginTop: '2px' }}>{time}</div>
                            </div>

                            {/* Dismiss */}
                            <button
                                onClick={() => setDismissed(d => [...d, id])}
                                style={{ width: '22px', height: '22px', borderRadius: '50%', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', background: 'rgba(255,255,255,0.04)', flexShrink: 0 }}
                            >
                                <X size={11} />
                            </button>
                        </div>
                    ))
                )}
            </div>

            {/* Footer */}
            <div style={{ padding: '10px 16px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'flex-end' }}>
                <button style={{
                    display: 'flex', alignItems: 'center', gap: '4px',
                    background: 'none', border: 'none', cursor: 'pointer',
                    fontSize: '12px', color: '#00C9B1', fontWeight: 500,
                }}>
                    View all alerts <ArrowRight size={12} />
                </button>
            </div>
        </div>
    );
}
