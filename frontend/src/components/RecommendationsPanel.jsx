import { Lightbulb, Sun, Leaf, Droplets, Umbrella, Trees, Waves } from 'lucide-react';
import { useState, useEffect } from 'react';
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

// Map priority level to style
const PRIORITY_STYLE = {
    CRITICAL: { badgeColor: '#ef4444', accent: '#ef4444' },
    HIGH:     { badgeColor: '#f97316', accent: '#f97316' },
    MEDIUM:   { badgeColor: '#f59e0b', accent: '#f59e0b' },
    LOW:      { badgeColor: '#00C9B1', accent: '#00C9B1' },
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
        !globalSearchQuery ||
        (rec.title || '').toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
        (rec.desc  || '').toLowerCase().includes(globalSearchQuery.toLowerCase())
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
                        const pStyle = PRIORITY_STYLE[rec.priority] || PRIORITY_STYLE.LOW;
                        const IconComp = ICON_MAP[rec.icon] || Lightbulb;
                        const accentColor = rec.color || pStyle.accent;
                        return (
                            <div
                                key={rec.id}
                                className="glass-3 card-hover"
                                style={{
                                    borderRadius: '12px',
                                    padding: '16px',
                                    borderLeft: `4px solid ${accentColor}`,
                                    display: 'flex',
                                    gap: '14px',
                                    alignItems: 'flex-start',
                                }}
                            >
                                {/* Icon */}
                                <div style={{
                                    width: '36px', height: '36px', borderRadius: '10px',
                                    background: rec.badgeBg || `${accentColor}20`,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    flexShrink: 0,
                                }}>
                                    <IconComp size={18} style={{ color: accentColor }} />
                                </div>

                                {/* Text content */}
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                        <span style={{ fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>{rec.title}</span>
                                        <span style={{
                                            fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '9999px',
                                            color: accentColor, background: rec.badgeBg || `${accentColor}20`,
                                            border: `1px solid ${accentColor}40`,
                                        }}>{rec.priority}</span>
                                    </div>
                                    <div style={{ fontSize: '12px', color: '#94a3b8', lineHeight: 1.5 }}>
                                        {rec.desc}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Footer */}
            <div style={{ fontSize: '11px', color: '#475569', textAlign: 'center' }}>
                {loading ? 'Loading…' : `${recs.length} recommendation${recs.length !== 1 ? 's' : ''} generated`}
            </div>
        </div>
    );
}

