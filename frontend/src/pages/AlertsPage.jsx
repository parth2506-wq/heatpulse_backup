import { useState, useEffect } from 'react';
import { getAlerts } from '../services/api';
import { Bell, ArrowRight } from 'lucide-react';

export default function AlertsPage() {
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

    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', position: 'relative' }}>
            <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
                    <Bell size={24} style={{ color: '#ef4444' }} />
                    <h2 style={{ fontSize: '24px', fontWeight: 600 }}>System Alerts & Notifications</h2>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {loading ? (
                        [1, 2, 3, 4].map(i => (
                            <div key={i} className="glass-3 shimmer-card" style={{ height: '84px', borderRadius: '12px' }} />
                        ))
                    ) : error ? (
                        <div className="glass-red" style={{ padding: '40px', textAlign: 'center', color: '#f8fafc', borderRadius: '16px' }}>
                            <div style={{ fontSize: '18px', fontWeight: 600, marginBottom: '12px' }}>Failed to load alerts</div>
                            <button onClick={() => window.location.reload()} style={{ padding: '8px 16px', fontSize: '14px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', cursor: 'pointer', fontWeight: 600 }}>Retry Connection</button>
                        </div>
                    ) : alerts.length === 0 ? (
                        <div className="glass-2" style={{ padding: '40px', textAlign: 'center', color: '#64748b', borderRadius: '16px' }}>
                            <Bell size={40} style={{ margin: '0 auto 16px', opacity: 0.2 }} />
                            <div style={{ fontSize: '16px', fontWeight: 500, color: '#f8fafc' }}>All Clear</div>
                            <div style={{ fontSize: '14px', marginTop: '4px' }}>There are no active alerts at this moment.</div>
                        </div>
                    ) : (
                        alerts.map(({ id, zone, severity, details, time, color, badgeBg, cardClass }) => (
                            <div
                                key={id}
                                className={cardClass + " card-hover"}
                                style={{
                                    borderRadius: '12px',
                                    padding: '16px 20px',
                                    borderLeft: `4px solid ${color}`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '16px',
                                }}
                            >
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                                        <span style={{ fontSize: '16px', fontWeight: 600, color: '#f8fafc' }}>{zone} Event</span>
                                        <span style={{
                                            fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '9999px',
                                            color, background: badgeBg, border: `1px solid ${color}40`, letterSpacing: '0.05em'
                                        }}>{severity}</span>
                                    </div>
                                    <div style={{ fontSize: '14px', color: '#94a3b8' }}>{details}</div>
                                </div>
                                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>{time}</div>
                                    <button style={{
                                        background: 'transparent', border: 'none', color: '#00C9B1',
                                        fontSize: '12px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px',
                                        cursor: 'pointer'
                                    }}>
                                        View Details <ArrowRight size={12} />
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
