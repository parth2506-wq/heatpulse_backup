import { Lightbulb, MapPin, Sun, Leaf, Droplets, Umbrella, Trees, Waves } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRecommendations } from '../services/api';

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

export default function RecommendationsPanel() {
    const navigate = useNavigate();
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

    return (
        <div className="glass-2" style={{ borderRadius: '16px', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Lightbulb size={18} style={{ color: '#f59e0b' }} />
                    <span style={{ fontSize: '16px', fontWeight: 600 }}>Recommendations</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '4px 10px', borderRadius: '9999px', fontSize: '11px', fontWeight: 700, color: '#ef4444' }} className="glass-red">
                    <MapPin size={11} />
                    Zone C
                </div>
            </div>

            {/* Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {loading ? (
                    [1, 2, 3, 4].map(i => (
                        <div key={i} className="glass-3 shimmer-card" style={{ height: '64px', borderRadius: '12px' }} />
                    ))
                ) : error ? (
                    <div className="glass-red" style={{ padding: '20px', borderRadius: '12px', textAlign: 'center', color: '#f8fafc' }}>
                        <div style={{ marginBottom: '8px', fontWeight: 600 }}>Failed to load recommendations</div>
                        <button onClick={() => window.location.reload()} style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', color: '#fff', cursor: 'pointer' }}>Retry</button>
                    </div>
                ) : (
                    recs.map(({ id, title, priority, badgeBg, color, icon, desc }) => {
                        const { badgeColor, iconClass, accent } = PRIORITY_STYLE[priority] || PRIORITY_STYLE.LOW;
                        const Icon = ICON_MAP[icon] || Leaf;
                        return (
                            <div
                                key={id}
                                className="glass-3 card-hover"
                                style={{
                                    borderRadius: '12px',
                                    padding: '10px 12px',
                                    borderLeft: `3px solid ${accent}`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '12px',
                                }}
                            >
                                {/* Icon circle */}
                                <div className={iconClass} style={{
                                    width: '40px', height: '40px', borderRadius: '50%',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                }}>
                                    <Icon size={18} style={{ color: accent }} />
                                </div>

                                {/* Text */}
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
                                        <span style={{ fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>{title}</span>
                                        <span style={{
                                            fontSize: '10px', fontWeight: 700, padding: '1px 6px', borderRadius: '9999px',
                                            color: badgeColor, background: badgeBg,
                                            border: `1px solid ${badgeColor}40`,
                                        }}>{priority}</span>
                                    </div>
                                    <span style={{ fontSize: '12px', color: '#64748b' }}>{desc}</span>
                                </div>

                                {/* Apply button */}
                                <button
                                    onClick={() => navigate('/activities')}
                                    style={{
                                        padding: '5px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: 600,
                                        color: '#00C9B1', background: 'transparent', border: '1px solid rgba(0,201,177,0.35)',
                                        cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0,
                                        transition: 'all 200ms ease',
                                    }}
                                    onMouseEnter={e => {
                                        e.currentTarget.style.background = 'rgba(0,201,177,0.12)';
                                        e.currentTarget.style.boxShadow = '0 0 12px rgba(0,201,177,0.35)';
                                        e.currentTarget.style.borderColor = 'rgba(0,201,177,0.6)';
                                    }}
                                    onMouseLeave={e => {
                                        e.currentTarget.style.background = 'transparent';
                                        e.currentTarget.style.boxShadow = '';
                                        e.currentTarget.style.borderColor = 'rgba(0,201,177,0.35)';
                                    }}
                                >
                                    Apply
                                </button>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Footer */}
            <div style={{ fontSize: '11px', color: '#475569', textAlign: 'center' }}>
                {loading ? 'Loading…' : `Showing ${recs.length} AI recommendations`}
            </div>
        </div>
    );
}
