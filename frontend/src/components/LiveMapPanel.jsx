import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, CircleMarker, Popup, ZoomControl } from 'react-leaflet';
import { useState, useEffect } from 'react';
import { getSensorData } from '../services/api';

export default function LiveMapPanel() {
    const [zones, setZones] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        getSensorData().then(data => {
            // Distribute mock locations around Amravati center (approx 20.9320, 77.7523)
            const mapData = data.map((z, i) => {
                // Fixed pseudo-random offsets for consistent zone placement
                const latOffset = Math.sin(i * 13) * 0.04;
                const lngOffset = Math.cos(i * 17) * 0.04;
                return {
                    ...z,
                    lat: 20.9320 + latOffset,
                    lng: 77.7523 + lngOffset,
                };
            });
            setZones(mapData);
        }).catch(err => {
            console.error(err);
            setError(true);
        }).finally(() => {
            setLoading(false);
        });
    }, []);

    return (
        <div style={{ flex: 1, borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)', position: 'relative' }}>
            <MapContainer 
                center={[20.9320, 77.7523]} 
                zoom={13} 
                zoomControl={false}
                style={{ height: '100%', width: '100%', background: '#0a0f1e' }}
            >
                <ZoomControl position="bottomright" />
                <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                    attribution='&copy; <a href="https://carto.com/attributions">CARTO</a>'
                />
                
                {loading && (
                    <div style={{ position: 'absolute', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(10,15,30,0.8)', backdropFilter: 'blur(4px)' }}>
                        <div className="shimmer-card" style={{ width: '120px', height: '40px', borderRadius: '20px' }} />
                    </div>
                )}
                {error && (
                    <div style={{ position: 'absolute', inset: 0, zIndex: 1000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'rgba(10,15,30,0.9)' }}>
                        <div className="glass-red" style={{ padding: '20px', borderRadius: '12px', textAlign: 'center', color: '#f8fafc' }}>
                            <div style={{ marginBottom: '8px', fontWeight: 600 }}>Failed to load map data</div>
                            <button onClick={() => window.location.reload()} style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', color: '#fff', cursor: 'pointer' }}>Retry</button>
                        </div>
                    </div>
                )}
                
                {zones.map(zone => {
                    const isHot = zone.risk >= 50;
                    const color = isHot ? '#ef4444' : (zone.risk >= 30 ? '#f59e0b' : '#00C9B1');
                    
                    return (
                        <CircleMarker
                            key={zone.id}
                            center={[zone.lat, zone.lng]}
                            pathOptions={{ color: color, fillColor: color, fillOpacity: 0.5, weight: 2 }}
                            radius={isHot ? 24 : 14}
                        >
                            <Popup>
                                <div style={{ minWidth: '120px' }}>
                                    <h3 style={{ margin: '0 0 6px 0', fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>Zone {zone.id}</h3>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                        <span style={{ fontSize: '12px', color: '#64748b' }}>Surface:</span>
                                        <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>{zone.temp}°C</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ fontSize: '12px', color: '#64748b' }}>Status:</span>
                                        <span style={{ fontSize: '12px', fontWeight: 700, color }}>{zone.status}</span>
                                    </div>
                                </div>
                            </Popup>
                        </CircleMarker>
                    );
                })}
            </MapContainer>
        </div>
    );
}
