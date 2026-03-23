import { Lightbulb, MapPin, Sun, Leaf, Droplets, Umbrella, Trees, Waves } from 'lucide-react';
import { useState, useEffect } from 'react';
import { getRecommendations } from '../services/api';

const HEAT_STYLE = {
    High: { color: '#ef4444', bg: 'rgba(239,68,68,0.15)' },
    Medium: { color: '#eab308', bg: 'rgba(234,179,8,0.15)' },
    Low: { color: '#22c55e', bg: 'rgba(34,197,94,0.15)' },
};

// Map icon string names from JSON to actual Lucide components
const ICON_MAP = {
    Sun,
    Leaf,
    Droplets,
    Umbrella,
    Trees,
    TreeDeciduous: Trees,
    Waves,
};

// Map priority level to color/style
const PRIORITY_STYLE = {
    CRITICAL: { badgeColor: '#ef4444', iconClass: 'glass-red', accent: '#ef4444' },
    HIGH:     { badgeColor: '#f97316', iconClass: 'glass-orange', accent: '#f97316' },
    MEDIUM:   { badgeColor: '#f59e0b', iconClass: 'glass-amber', accent: '#f59e0b' },
    LOW:      { badgeColor: '#00C9B1', iconClass: 'glass-teal', accent: '#00C9B1' },
};

export default function RecommendationsPanel({ globalSearchQuery = '' }) {
    const [recs, setRecs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        getRecommendations()
            .then(setRecs)
            .catch(err => {
                console.error(err);
                setError(true);
            })
            .finally(() => setLoading(false));
    }, []);

    const filteredRecs = recs.filter(rec => 
        rec.zone.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
        rec.actions.some(act => act.text.toLowerCase().includes(globalSearchQuery.toLowerCase()))
    );

    return (
        <div className="glass-2" style={{ borderRadius: '16px', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '100%', overflowY: 'auto' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Lightbulb size={18} style={{ color: '#f59e0b' }} />
                    <span style={{ fontSize: '16px', fontWeight: 600 }}>Actionable Insights</span>
                </div>
            </div>

            {/* Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {loading ? (
                    [1, 2, 3].map(i => (
                        <div key={i} className="glass-3 shimmer-card" style={{ height: '80px', borderRadius: '12px' }} />
                    ))
                ) : error ? (
                    <div className="glass-red" style={{ padding: '20px', borderRadius: '12px', textAlign: 'center', color: '#f8fafc' }}>
                        <div style={{ marginBottom: '8px', fontWeight: 600 }}>Failed to load recommendations</div>
                        <button onClick={() => window.location.reload()} style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', color: '#fff', cursor: 'pointer' }}>Retry</button>
                    </div>
                ) : filteredRecs.length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
                        No recommendations match "{globalSearchQuery}"
                    </div>
                ) : (
                    filteredRecs.map((rec) => {
                        const style = HEAT_STYLE[rec.heatLevel] || HEAT_STYLE.Low;
                        return (
                            <div
                                key={rec.id}
                                className="glass-3 context-card"
                                style={{
                                    borderRadius: '12px',
                                    padding: '16px',
                                    borderLeft: `4px solid ${style.color}`,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '12px',
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <MapPin size={16} color={style.color} />
                                        <span style={{ fontSize: '15px', fontWeight: 600, color: '#f8fafc' }}>{rec.zone}</span>
                                    </div>
                                    <span style={{
                                        fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '9999px',
                                        color: style.color, background: style.bg,
                                        border: `1px solid ${style.color}40`,
                                    }}>{rec.heatLevel} Heat</span>
                                </div>

                                <ul style={{ 
                                    margin: 0, paddingLeft: '24px', color: '#cbd5e1', fontSize: '13px', 
                                    display: 'flex', flexDirection: 'column', gap: '8px', lineHeight: 1.4 
                                }}>
                                    {rec.actions.map((act, idx) => (
                                        <li key={idx}>
                                            <span style={{ color: '#f8fafc' }}>{act.text}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Footer */}
            <div style={{ fontSize: '11px', color: '#475569', textAlign: 'center' }}>
                {loading ? 'Loading…' : `Showing actions for ${recs.length} zones`}
            </div>
        </div>
    );
}
