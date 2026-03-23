import { Search, RotateCcw, Bell, History, Menu } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { getAlerts, getSensorData } from '../services/api';
import SensorDetailModal from './SensorDetailModal';

const routeNames = {
    '/': 'Overview',
    '/heatmap': 'Heat Map',
    '/predictions': 'Predictions',
    '/simulator': 'Simulator',
    '/recommendations': 'Recommendations',
    '/alerts': 'Alerts',
    '/settings': 'Settings',
};

export default function TopBar({ onRefresh, userRole, refreshKey }) {
    const [time, setTime] = useState('');
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [adminMenuOpen, setAdminMenuOpen] = useState(false);
    const [alertsSummary, setAlertsSummary] = useState({ count: 0, color: '#ef4444' });
    const [alertsData, setAlertsData] = useState([]);
    const [showAdminHistory, setShowAdminHistory] = useState(false);
    const [showAdminAlerts, setShowAdminAlerts] = useState(false);
    
    // Search State
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearchFocused, setIsSearchFocused] = useState(false);
    const [sensorData, setSensorData] = useState([]);
    const [selectedZone, setSelectedZone] = useState(null);

    const location = useLocation();
    const menuRef = useRef(null);
    const searchRef = useRef(null);

    useEffect(() => {
        getAlerts().then(data => {
            let color = '#00C9B1'; // teal
            if (data.some(a => a.severity === 'CRITICAL')) color = '#ef4444';
            else if (data.some(a => a.severity === 'WARNING')) color = '#f97316';
            setAlertsSummary({ count: data.length, color });
            setAlertsData(data);
        }).catch(err => console.error(err));

        getSensorData().then(data => {
            if (Array.isArray(data)) {
                setSensorData(data);
            } else if (data && data.data) {
                const allZones = [
                    ...(data.data.HOTSPOT || []),
                    ...(data.data.WARNING || []),
                    ...(data.data.NORMAL || [])
                ];
                setSensorData(allZones);
            }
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
        if (!searchQuery.trim()) {
            setSearchResults([]);
            return;
        }
        const query = searchQuery.toLowerCase();
        const results = sensorData.filter(z => 
            (z.name || z.zone_name || '').toLowerCase().includes(query)
        );
        setSearchResults(results);
    }, [searchQuery, sensorData]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setAdminMenuOpen(false);
            }
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setIsSearchFocused(false);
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
            <div style={{ position: 'relative' }} ref={searchRef}>
                <div style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '8px 14px', borderRadius: '10px', width: '240px',
                    background: isSearchFocused ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.04)', 
                    border: isSearchFocused ? '1px solid rgba(0,201,177,0.3)' : '1px solid rgba(255,255,255,0.08)',
                    transition: 'all 0.2s ease', boxShadow: isSearchFocused ? '0 0 10px rgba(0,201,177,0.1)' : 'none'
                }}>
                    <Search size={14} style={{ color: isSearchFocused ? '#00C9B1' : '#64748b', flexShrink: 0, transition: 'color 0.2s' }} />
                    <input
                        placeholder="Search zones..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onFocus={() => setIsSearchFocused(true)}
                        style={{
                            background: 'transparent', border: 'none', outline: 'none',
                            fontSize: '13px', color: '#f8fafc', width: '100%',
                        }}
                    />
                </div>

                {/* Dropdown Results */}
                {isSearchFocused && searchQuery.trim().length > 0 && (
                    <div className="glass-2" style={{
                        position: 'absolute', top: '100%', left: 0, marginTop: '8px', width: '100%',
                        maxHeight: '300px', overflowY: 'auto', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)',
                        zIndex: 50, boxShadow: '0 10px 25px rgba(0,0,0,0.5)', padding: '8px'
                    }}>
                        {searchResults.length === 0 ? (
                            <div style={{ padding: '12px', fontSize: '13px', color: '#94a3b8', textAlign: 'center' }}>No zones found.</div>
                        ) : (
                            searchResults.map((zone, idx) => {
                                let color = '#00C9B1';
                                if (zone.status === 'HOTSPOT' || zone.status === 'CRITICAL') color = '#ef4444';
                                else if (zone.status === 'WARNING') color = '#f97316';
                                const zoneName = zone.name || zone.zone_name || 'Unknown';
                                const temp = zone.temp ?? zone.temperature;
                                
                                return (
                                    <div key={idx} className="sidebar-link-hover" style={{ 
                                        padding: '10px 12px', borderRadius: '8px', display: 'flex', 
                                        justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' 
                                    }} onClick={() => { setSelectedZone(zone); setSearchQuery(zoneName); setIsSearchFocused(false); }}>
                                        <div>
                                            <div style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>{zoneName}</div>
                                            <div style={{ fontSize: '11px', color: color, fontWeight: 700, marginTop: '2px' }}>{zone.status || 'NORMAL'}</div>
                                        </div>
                                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#f8fafc' }}>{temp != null ? temp.toFixed(1) : '—'}°C</div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                )}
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
                            <button 
                                onClick={() => { setShowAdminHistory(!showAdminHistory); setShowAdminAlerts(false); }}
                                style={{
                                width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px',
                                border: 'none', background: showAdminHistory ? 'rgba(255,255,255,0.05)' : 'transparent', color: '#f8fafc', fontSize: '14px', cursor: 'pointer',
                                borderRadius: '8px', transition: 'background 0.2s'
                            }} className="sidebar-link-hover">
                                <History size={16} color="#00C9B1" /> System History
                            </button>
                            {showAdminHistory && (
                                <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '200px', overflowY: 'auto', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', margin: '4px 0', border: '1px solid rgba(255,255,255,0.05)' }}>
                                    <div style={{ fontSize: '12px', color: '#cbd5e1', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '4px', display: 'flex', justifyContent: 'space-between' }}>
                                        <span>Thresholds configuration updated</span><span style={{color: '#64748b'}}>Today</span>
                                    </div>
                                    <div style={{ fontSize: '12px', color: '#cbd5e1', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '4px', display: 'flex', justifyContent: 'space-between' }}>
                                        <span>User Activity Module purged</span><span style={{color: '#64748b'}}>Yesterday</span>
                                    </div>
                                    <div style={{ fontSize: '12px', color: '#cbd5e1', display: 'flex', justifyContent: 'space-between' }}>
                                        <span>System reboot seq completed</span><span style={{color: '#64748b'}}>2 days ago</span>
                                    </div>
                                </div>
                            )}

                            <button 
                                onClick={() => { setShowAdminAlerts(!showAdminAlerts); setShowAdminHistory(false); }}
                                style={{
                                width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px',
                                border: 'none', background: showAdminAlerts ? 'rgba(255,255,255,0.05)' : 'transparent', color: '#f8fafc', fontSize: '14px', cursor: 'pointer',
                                borderRadius: '8px', transition: 'background 0.2s'
                            }} className="sidebar-link-hover">
                                <Bell size={16} color="#ef4444" /> Active Notifications
                            </button>
                            {showAdminAlerts && (
                                <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', margin: '4px 0', border: '1px solid rgba(255,255,255,0.05)' }}>
                                    {alertsData.length === 0 ? <div style={{ fontSize: '12px', color: '#94a3b8' }}>System nominal. No active alerts.</div> : 
                                    alertsData.map((a, i) => (
                                        <div key={i} style={{ fontSize: '12px', color: a.severity === 'CRITICAL' ? '#ef4444' : '#f97316', display: 'flex', justifyContent: 'space-between', borderBottom: i !== alertsData.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none', paddingBottom: '4px' }}>
                                            <span>{a.zone}</span><span style={{fontWeight: 700}}>{a.temp_str}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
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

            {/* Zone detail modal from search */}
            {selectedZone && (
                <SensorDetailModal sensor={selectedZone} onClose={() => setSelectedZone(null)} />
            )}
        </header>
    );
}
