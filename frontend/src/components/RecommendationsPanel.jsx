import { Lightbulb, MapPin, Building2, Trees, Sun, Leaf } from 'lucide-react';

const recs = [
    {
        id: 'cool-roofs',
        title: 'Cool Roofs',
        badge: 'CRITICAL',
        badgeColor: '#ef4444',
        badgeBg: 'rgba(239,68,68,0.18)',
        accent: '#ef4444',
        Icon: Building2,
        iconClass: 'glass-red',
        desc: 'Surface temp critically high — 52°C detected.',
    },
    {
        id: 'plant-trees',
        title: 'Plant Trees',
        badge: 'HIGH',
        badgeColor: '#f97316',
        badgeBg: 'rgba(249,115,22,0.18)',
        accent: '#f97316',
        Icon: Trees,
        iconClass: 'glass-orange',
        desc: 'Persistent heat island detected in Zone C.',
    },
    {
        id: 'shade',
        title: 'Shade Infrastructure',
        badge: 'MEDIUM',
        badgeColor: '#f59e0b',
        badgeBg: 'rgba(245,158,11,0.18)',
        accent: '#f59e0b',
        Icon: Sun,
        iconClass: 'glass-amber',
        desc: 'High solar exposure — 920 lux recorded.',
    },
    {
        id: 'green-roofs',
        title: 'Green Roofs',
        badge: 'LOW',
        badgeColor: '#00C9B1',
        badgeBg: 'rgba(0,201,177,0.15)',
        accent: '#00C9B1',
        Icon: Leaf,
        iconClass: 'glass-teal',
        desc: 'High temp combined with low humidity (32%).',
    },
];

export default function RecommendationsPanel() {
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
                {recs.map(({ id, title, badge, badgeColor, badgeBg, accent, Icon, iconClass, desc }) => (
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
                                }}>{badge}</span>
                            </div>
                            <span style={{ fontSize: '12px', color: '#64748b' }}>{desc}</span>
                        </div>

                        {/* Apply button */}
                        <button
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
                ))}
            </div>

            {/* Footer */}
            <div style={{ fontSize: '11px', color: '#475569', textAlign: 'center' }}>
                Showing recommendations for Zone C · 4 interventions active
            </div>
        </div>
    );
}
