import { Search, RotateCcw, Bell } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const routeNames = {
    '/': 'Overview',
    '/heatmap': 'Heat Map',
    '/predictions': 'Predictions',
    '/simulator': 'Simulator',
    '/recommendations': 'Recommendations',
    '/alerts': 'Alerts',
    '/settings': 'Settings',
};

export default function TopBar({ onRefresh }) {
    const [time, setTime] = useState('');
    const [isRefreshing, setIsRefreshing] = useState(false);
    const location = useLocation();

    const handleRefreshClick = () => {
        setIsRefreshing(true);
        if (onRefresh) onRefresh();
        setTimeout(() => setIsRefreshing(false), 500);
    };
    
    const pageName = routeNames[location.pathname] || 'Overview';

    useEffect(() => {
        const update = () => {
            const now = new Date();
            setTime(now.toLocaleTimeString('en-GB', { hour12: false }));
        };
        update();
        const id = setInterval(update, 1000);
        return () => clearInterval(id);
    }, []);

    return (
        <header style={{
            height: '72px',
            display: 'flex',
            alignItems: 'center',
            padding: '0 24px',
            gap: '12px',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            flexShrink: 0,
            zIndex: 40,
        }} className="glass-1">

            {/* Breadcrumb */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginRight: '12px' }}>
                <span style={{ fontSize: '14px', color: '#64748b' }}>Dashboard</span>
                <span style={{ color: '#1e293b' }}>/</span>
                <span style={{ fontSize: '14px', fontWeight: 500, color: '#f8fafc' }}>{pageName}</span>
            </div>

            {/* Search */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '8px 14px', borderRadius: '10px', width: '240px',
                background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
            }}>
                <Search size={14} style={{ color: '#64748b', flexShrink: 0 }} />
                <input
                    placeholder="Search zones..."
                    style={{
                        background: 'transparent', border: 'none', outline: 'none',
                        fontSize: '13px', color: '#f8fafc', width: '100%',
                    }}
                />
            </div>

            <div style={{ flex: 1 }} />

            {/* Refresh button */}
            <button
                onClick={handleRefreshClick}
                style={{
                    width: '36px', height: '36px', borderRadius: '50%', border: 'none', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#00C9B1',
                    transition: 'all 200ms ease',
                }}
                className="glass-3"
                onMouseEnter={e => e.currentTarget.classList.replace('glass-3', 'glass-teal')}
                onMouseLeave={e => e.currentTarget.classList.replace('glass-teal', 'glass-3')}
                title="Refresh data"
            >
                <div style={{ transition: 'transform 500ms ease', transform: isRefreshing ? 'rotate(360deg)' : 'rotate(0deg)' }}>
                    <RotateCcw size={16} />
                </div>
            </button>

            {/* LIVE Badge */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '6px 12px', borderRadius: '9999px',
            }} className="glass-teal">
                <div style={{ position: 'relative', width: '8px', height: '8px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444', position: 'absolute' }} />
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'rgba(239,68,68,0.5)', position: 'absolute' }} className="animate-ping" />
                </div>
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#00C9B1', letterSpacing: '0.1em' }}>LIVE</span>
            </div>

            {/* Notifications */}
            <div style={{ position: 'relative' }}>
                <button style={{
                    width: '36px', height: '36px', borderRadius: '50%', border: 'none', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8',
                }} className="glass-3">
                    <Bell size={16} />
                </button>
                <div style={{
                    position: 'absolute', top: '-2px', right: '-2px',
                    width: '16px', height: '16px', borderRadius: '50%',
                    background: '#ef4444', fontSize: '9px', fontWeight: 700, color: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>4</div>
            </div>

            {/* Clock */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <span style={{ fontSize: '13px', fontFamily: 'monospace', fontWeight: 500, color: '#94a3b8' }}>{time}</span>
                <span style={{ fontSize: '10px', color: '#475569' }}>UTC+5:30</span>
            </div>
        </header>
    );
}
