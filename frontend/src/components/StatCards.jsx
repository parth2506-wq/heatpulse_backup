import { Thermometer, Flame, Wifi, Activity } from 'lucide-react';

const cards = [
    {
        id: 'avg-temp',
        label: 'City Avg Temp',
        value: '31.4°C',
        delta: '+1.2° vs yesterday',
        deltaDir: 'up',
        color: '#f97316',
        Icon: Thermometer,
        iconBg: 'rgba(249,115,22,0.15)',
        iconBorder: 'rgba(249,115,22,0.3)',
    },
    {
        id: 'hotspots',
        label: 'Active Hotspots',
        value: '4',
        delta: '+1 in past hour',
        deltaDir: 'up',
        sub: 'zones critical',
        color: '#ef4444',
        Icon: Flame,
        iconBg: 'rgba(239,68,68,0.15)',
        iconBorder: 'rgba(239,68,68,0.3)',
        ping: true,
    },
    {
        id: 'sensors',
        label: 'Sensors Online',
        value: '12/12',
        delta: 'All nominal',
        deltaDir: 'good',
        color: '#00C9B1',
        Icon: Wifi,
        iconBg: 'rgba(0,201,177,0.15)',
        iconBorder: 'rgba(0,201,177,0.3)',
        dot: true,
    },
    {
        id: 'heat-risk',
        label: 'Heat Risk Score',
        value: '78/100',
        delta: 'High risk level',
        deltaDir: 'up',
        color: '#f59e0b',
        Icon: Activity,
        iconBg: 'rgba(245,158,11,0.15)',
        iconBorder: 'rgba(245,158,11,0.3)',
        progress: 78,
    },
];

const deltaColors = { up: '#ef4444', good: '#22c55e', neutral: '#64748b' };

export default function StatCards() {
    return (
        <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '16px',
        }}>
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
                        animationDelay: `${i * 0.7}s`,
                    }}
                >
                    {/* Ambient glow */}
                    <div style={{
                        position: 'absolute', top: 0, left: 0, right: 0, height: '60px',
                        background: `linear-gradient(180deg, ${color}18 0%, transparent 100%)`,
                        pointerEvents: 'none',
                    }} />

                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', position: 'relative' }}>
                        {/* Left: text */}
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 500, marginBottom: '6px' }}>{label}</div>
                            <div style={{ fontSize: '36px', fontWeight: 700, color: '#f8fafc', lineHeight: 1.1, marginBottom: '4px' }}>{value}</div>

                            {/* Sub text */}
                            {sub && <div style={{ fontSize: '11px', color: '#64748b' }}>{sub}</div>}

                            {/* Delta */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                                {dot && <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22c55e', flexShrink: 0 }} />}
                                <span style={{ fontSize: '11px', color: deltaColors[deltaDir] || '#64748b' }}>{delta}</span>
                            </div>

                            {/* Progress bar for Heat Risk Score */}
                            {progress !== undefined && (
                                <div style={{ marginTop: '8px' }}>
                                    <div style={{ height: '6px', borderRadius: '9999px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                                        <div style={{
                                            height: '100%',
                                            width: `${progress}%`,
                                            background: `linear-gradient(90deg, #00C9B1, #f59e0b, #ef4444)`,
                                            backgroundSize: `${100 / (progress / 100)}% 100%`,
                                            backgroundPosition: '0 0',
                                            borderRadius: '9999px',
                                        }} />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Right: icon */}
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
