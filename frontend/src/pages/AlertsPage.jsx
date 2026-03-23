import { useState, useEffect } from 'react';
import { getAlerts, getZoneDetails } from '../services/api';
import { Bell, ArrowRight, X } from 'lucide-react';

export default function AlertsPage({ globalSearchQuery = '' }) {
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    
    // Modal states
    const [selectedZone, setSelectedZone] = useState(null);
    const [zoneDetails, setZoneDetails] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);

    useEffect(() => {
        getAlerts()
            .then(setAlerts)
            .catch(err => {
                console.error(err);
                setError(true);
            })
            .finally(() => setLoading(false));
    }, []);
    
    const filteredAlerts = alerts.filter(alert => 
        alert.zone.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
        alert.severity.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
        alert.details.toLowerCase().includes(globalSearchQuery.toLowerCase())
    );

    const handleViewDetails = (zone) => {
        setSelectedZone(zone + " Event");
        setDetailsLoading(true);
        getZoneDetails(zone + " Event") // Adding 'Event' to match what's shown or maybe just `zone`? The backend maps it carefully.
            .then(setZoneDetails)
            .catch(console.error)
            .finally(() => setDetailsLoading(false));
    };

    const handleViewRealDetails = (fullZoneString) => {
        // fullZoneString comes from the original `zone` returned by /api/alerts i.e "Zone C"
        setSelectedZone(fullZoneString);
        setDetailsLoading(true);
        getZoneDetails(fullZoneString)
            .then(setZoneDetails)
            .catch(console.error)
            .finally(() => setDetailsLoading(false));
    };

    const closeModal = () => {
        setSelectedZone(null);
        setZoneDetails(null);
    };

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
                    ) : filteredAlerts.length === 0 ? (
                        <div className="glass-2" style={{ padding: '40px', textAlign: 'center', color: '#64748b', borderRadius: '16px' }}>
                            <Bell size={40} style={{ margin: '0 auto 16px', opacity: 0.2 }} />
                            <div style={{ fontSize: '16px', fontWeight: 500, color: '#f8fafc' }}>
                                {globalSearchQuery ? 'No matches found' : 'All Clear'}
                            </div>
                            <div style={{ fontSize: '14px', marginTop: '4px' }}>
                                {globalSearchQuery ? `No alerts match "${globalSearchQuery}"` : 'There are no active alerts at this moment.'}
                            </div>
                        </div>
                    ) : (
                        filteredAlerts.map(({ id, zone, severity, details, time, color, badgeBg, cardClass }) => (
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
                                    }} onClick={() => handleViewRealDetails(zone)}>
                                        View Details <ArrowRight size={12} />
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
            
            {/* Detailed Zone Parameters Modal */}
            {selectedZone && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div className="glass-1" style={{ width: '640px', maxWidth: '90vw', maxHeight: '90vh', overflowY: 'auto', borderRadius: '24px', position: 'relative', border: '1px solid rgba(255,255,255,0.1)' }}>
                        <div style={{ position: 'sticky', top: 0, background: 'var(--bg-base)', padding: '24px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 10 }}>
                            <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#f8fafc', margin: 0 }}>Detailed Parameters: {selectedZone}</h3>
                            <button onClick={closeModal} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}>
                                <X size={20} />
                            </button>
                        </div>
                        
                        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                            {detailsLoading ? (
                                <div style={{ color: '#94a3b8', textAlign: 'center', padding: '40px 0' }}>Loading detailed parameters...</div>
                            ) : zoneDetails && !zoneDetails.error ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                    <div>
                                        <h4 style={{ fontSize: '14px', color: '#ef4444', marginBottom: '12px', borderBottom: '1px solid rgba(239,68,68,0.2)', paddingBottom: '4px' }}>🌡 Climate Data</h4>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)', gap: '12px' }}>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>Temperature</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{zoneDetails.temperature?.toFixed(1)} °C</div></div>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>Humidity</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{zoneDetails.humidity?.toFixed(1)} %</div></div>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>Light (Lux)</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{zoneDetails.light?.toFixed(0)}</div></div>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>Wind Speed</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{zoneDetails.wind_speed?.toFixed(1)} km/h</div></div>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>Cloud Cover</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{zoneDetails.cloud_cover?.toFixed(1)} %</div></div>
                                        </div>
                                    </div>

                                    <div>
                                        <h4 style={{ fontSize: '14px', color: '#22c55e', marginBottom: '12px', borderBottom: '1px solid rgba(34,197,94,0.2)', paddingBottom: '4px' }}>🌿 Environmental Data</h4>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)', gap: '12px' }}>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>NDVI</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{zoneDetails.ndvi?.toFixed(2)}</div></div>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>LST Celsius</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{zoneDetails.lst_celsius?.toFixed(1)} °C</div></div>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>Surface Temp</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{zoneDetails.surface_temp?.toFixed(1)} °C</div></div>
                                        </div>
                                    </div>

                                    <div>
                                        <h4 style={{ fontSize: '14px', color: '#8b5cf6', marginBottom: '12px', borderBottom: '1px solid rgba(139,92,246,0.2)', paddingBottom: '4px' }}>🏙 Urban Structure</h4>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)', gap: '12px' }}>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>Building Cov.</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{(zoneDetails.building_coverage * 100)?.toFixed(1)} %</div></div>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>Impervious Fr.</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{(zoneDetails.impervious_fraction * 100)?.toFixed(1)} %</div></div>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>Green Fraction</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{(zoneDetails.green_fraction * 100)?.toFixed(1)} %</div></div>
                                        </div>
                                    </div>

                                    <div>
                                        <h4 style={{ fontSize: '14px', color: '#f59e0b', marginBottom: '12px', borderBottom: '1px solid rgba(245,158,11,0.2)', paddingBottom: '4px' }}>🕒 Temporal Data</h4>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>Hour of Day</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{zoneDetails.hour_of_day}</div></div>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>Day of Week</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{zoneDetails.day_of_week}</div></div>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>Day of Year</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{zoneDetails.day_of_year}</div></div>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>Month</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{zoneDetails.month}</div></div>
                                            <div className="glass-3" style={{ padding: '12px', borderRadius: '8px' }}><div style={{ fontSize: '12px', color: '#94a3b8', whiteSpace: 'nowrap' }}>Zone Encoded ID</div><div style={{ fontSize: '16px', fontWeight: 600 }}>{zoneDetails.zone_encoded}</div></div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div style={{ color: '#ef4444', textAlign: 'center', padding: '40px 0' }}>Failed to retrieve data blocks for this zone.</div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
