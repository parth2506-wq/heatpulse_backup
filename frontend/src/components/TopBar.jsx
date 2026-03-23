import { Search, RotateCcw, Bell, History, Menu, MapPin } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { getAlerts } from '../services/api';

const routeNames = {
    '/': 'Overview',
    '/heatmap': 'Heat Map',
    '/predictions': 'Predictions',
    '/simulator': 'Simulator',
    '/recommendations': 'Recommendations',
    '/alerts': 'Alerts',
    '/settings': 'Settings',
};

export default function TopBar({ onRefresh, userRole, refreshKey, searchQuery, onSearchChange }) {
    const [time, setTime] = useState('');
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [adminMenuOpen, setAdminMenuOpen] = useState(false);
    const [alertsSummary, setAlertsSummary] = useState({ count: 0, color: '#ef4444' });
    const [city, setCity] = useState(localStorage.getItem('heatpulse_city') || 'amravati');

    const handleCityChange = (newCity) => {
        localStorage.setItem('heatpulse_city', newCity);
        setCity(newCity);
        window.location.reload(); // Hard reload to reset all component states with new city
    };
    const location = useLocation();
    const menuRef = useRef(null);

    useEffect(() => {
        getAlerts().then(data => {
            let color = '#00C9B1'; // teal
            if (data.some(a => a.severity === 'CRITICAL')) color = '#eab308';
            else if (data.some(a => a.severity === 'WARNING')) color = '#f97316';
            setAlertsSummary({ count: data.length, color });
        }).catch(err => console.error(err));
    }, [refreshKey]);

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

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setAdminMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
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
                    placeholder="Search zones, activities, alerts..."
                    value={searchQuery}
                    onChange={e => onSearchChange && onSearchChange(e.target.value)}
                    style={{
                        background: 'transparent', border: 'none', outline: 'none',
                        fontSize: '13px', color: '#f8fafc', width: '100%',
                    }}
                />
            </div>

            <div style={{ flex: 1 }} />

            {/* City Toggle */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '6px 12px', borderRadius: '10px',
                background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
                cursor: 'pointer', position: 'relative',
            }} className="glass-3">
                <MapPin size={14} style={{ color: '#00C9B1' }} />
                <select 
                    value={city}
                    onChange={(e) => handleCityChange(e.target.value)}
                    style={{
                        background: 'transparent', border: 'none', color: '#f8fafc',
                        fontSize: '13px', fontWeight: 600, outline: 'none',
                        cursor: 'pointer', appearance: 'none', paddingRight: '12px'
                    }}
                >
                    <option value="amravati" style={{ background: '#0f172a' }}>Amravati</option>
                    <option value="mumbai" style={{ background: '#0f172a' }}>Mumbai</option>
                </select>
            </div>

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

            {/* Notifications / Admin Menu */}
            {userRole === 'admin' ? (
                <div style={{ position: 'relative' }} ref={menuRef}>
                    <button 
                        onClick={() => setAdminMenuOpen(!adminMenuOpen)}
                        style={{
                            width: '36px', height: '36px', borderRadius: '50%', border: 'none', cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', color: adminMenuOpen ? '#CC66FF' : '#94a3b8',
                            background: adminMenuOpen ? 'rgba(204,102,255,0.1)' : 'rgba(255,255,255,0.06)', transition: 'all 200ms ease'
                        }} 
                    >
                        <Menu size={18} />
                    </button>
                    {/* Badge */}
                    {alertsSummary.count > 0 && (
                        <div style={{
                            position: 'absolute', top: '-2px', right: '-2px',
                            width: '16px', height: '16px', borderRadius: '50%',
                            background: alertsSummary.color, fontSize: '9px', fontWeight: 700, color: '#fff',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>{alertsSummary.count}</div>
                    )}

                    {/* Dropdown Menu */}
                    {adminMenuOpen && (
                        <div className="glass-2" style={{
                            position: 'absolute', top: '100%', right: 0, marginTop: '8px', width: '240px',
                            padding: '8px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', zIndex: 50,
                            boxShadow: '0 10px 25px rgba(0,0,0,0.5)', animation: 'fadeIn 0.2s ease-out'
                        }}>
                            <div style={{ padding: '8px 12px', fontSize: '11px', fontWeight: 700, color: '#64748b', letterSpacing: '0.1em' }}>ADMIN CONTROLS</div>
                            <button style={{
                                width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px',
                                border: 'none', background: 'transparent', color: '#f8fafc', fontSize: '14px', cursor: 'pointer',
                                borderRadius: '8px', transition: 'background 0.2s'
                            }} className="sidebar-link-hover">
                                <History size={16} color="#00C9B1" /> System History
                            </button>
                            <button style={{
                                width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px',
                                border: 'none', background: 'transparent', color: '#f8fafc', fontSize: '14px', cursor: 'pointer',
                                borderRadius: '8px', transition: 'background 0.2s'
                            }} className="sidebar-link-hover">
                                <Bell size={16} color="#eab308" /> Active Notifications
                            </button>
                        </div>
                    )}
                </div>
            ) : (
                <div style={{ position: 'relative' }}>
                    <button style={{
                        width: '36px', height: '36px', borderRadius: '50%', border: 'none', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8',
                    }} className="glass-3">
                        <Bell size={16} />
                    </button>
                    {alertsSummary.count > 0 && (
                        <div style={{
                            position: 'absolute', top: '-2px', right: '-2px',
                            width: '16px', height: '16px', borderRadius: '50%',
                            background: alertsSummary.color, fontSize: '9px', fontWeight: 700, color: '#fff',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>{alertsSummary.count}</div>
                    )}
                </div>
            )}

            {/* Clock */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <span style={{ fontSize: '13px', fontFamily: 'monospace', fontWeight: 500, color: '#94a3b8' }}>{time}</span>
                <span style={{ fontSize: '10px', color: '#475569' }}>UTC+5:30</span>
            </div>
        </header>
    );
}
