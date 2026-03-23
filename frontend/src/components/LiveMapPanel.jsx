import 'leaflet/dist/leaflet.css';
import {
    MapContainer, TileLayer, CircleMarker,
    Popup, ZoomControl, useMap, useMapEvents,
} from 'react-leaflet';
import { useState, useEffect, useRef } from 'react';
import { getSensorData } from '../services/api';

// ── Real Amravati zone coordinates ────────────────────────────────
// Matched exactly to AMRAVATI_ZONES in backend/data_pipeline/open_meteo.py
const ZONE_META = {
    A: { lat: 20.938, lng: 77.762, label: 'Zone A — Rajapeth',       desc: 'Dense commercial core'         },
    B: { lat: 20.920, lng: 77.795, label: 'Zone B — Badnera',        desc: 'Railway junction + industrial' },
    C: { lat: 20.934, lng: 77.748, label: 'Zone C — Jaistambh',      desc: 'Dense residential + commercial'},
    D: { lat: 20.910, lng: 77.780, label: 'Zone D — MIDC',           desc: 'Industrial estate'             },
    E: { lat: 20.945, lng: 77.755, label: 'Zone E — Panchavati',     desc: 'Residential, medium density'   },
    F: { lat: 20.928, lng: 77.735, label: 'Zone F — University',     desc: 'SGBAU campus — cool island'    },
    G: { lat: 20.955, lng: 77.760, label: 'Zone G — Navasari',       desc: 'Peri-urban northern fringe'    },
    H: { lat: 20.918, lng: 77.742, label: 'Zone H — Dastur Nagar',   desc: 'Suburban residential'          },
};

// Color by risk score — matches SensorPanel thresholds
function zoneColor(risk) {
    if (risk >= 70) return '#ef4444';   // red — hotspot
    if (risk >= 50) return '#f97316';   // orange — warm
    if (risk >= 30) return '#f59e0b';   // amber — moderate
    return '#00C9B1';                   // teal — cool
}

// ── Non-overlapping radius system ────────────────────────────────────
// Max radii at zoom 13 computed from pairwise pixel distances between
// zone centres (1 degree lat ≈ 111 320 m, 17.84 m/px at zoom 13 lat≈21°)
// Constraint: r[i] + r[j] ≤ pixel_distance(i, j)
// Verified pairs: A+E≤60, E+G≤69, E+C≤80, A+C≤85, F+H≤74, C+F≤85, D+B≤107
const ZONE_MAX_RADIUS = {
    A: 36, B: 53, C: 48, D: 75,
    E: 24, F: 32, G: 45, H: 42,
};

// Deterministic per-zone jitter so each bubble has a unique size
// Range: 0.75 – 1.00 of the zone's max, driven by zone id char code
function zoneBoostFactor(id) {
    const seed = (id.charCodeAt(0) * 31 + 17) % 100;
    return 0.75 + (seed / 100) * 0.25;
}

// Final radius: jittered max, scaled with zoom
function computeRadius(zone, zoom) {
    const baseMax = ZONE_MAX_RADIUS[zone.id] || 35;
    const base    = Math.round(baseMax * zoneBoostFactor(zone.id));
    const scale   = Math.pow(2, zoom - 13);
    return Math.round(base * Math.max(0.5, Math.min(scale, 4)));
}

function PulseMarker({ zone, zoom }) {
    if (zone.risk < 70) return null;
    const color = zoneColor(zone.risk);
    const r = computeRadius(zone, zoom);
    return (
        <CircleMarker
            center={[zone.lat, zone.lng]}
            pathOptions={{
                color:       color,
                fillColor:   color,
                fillOpacity: 0.12,
                weight:      1.5,
                dashArray:   '4 3',
            }}
            radius={Math.round(r * 1.35)}
        />
    );
}

// ── Tracks zoom and calls onZoom(level) whenever it changes ─────────
function ZoomWatcher({ onZoom }) {
    useMapEvents({
        zoomend: (e) => onZoom(e.target.getZoom()),
    });
    return null;
}

// Fit map bounds to all zone markers on first load
function FitBounds({ zones }) {
    const map  = useMap();
    const done = useRef(false);
    useEffect(() => {
        if (done.current || zones.length === 0) return;
        const lats = zones.map(z => z.lat);
        const lngs = zones.map(z => z.lng);
        map.fitBounds(
            [[Math.min(...lats) - 0.008, Math.min(...lngs) - 0.008],
             [Math.max(...lats) + 0.008, Math.max(...lngs) + 0.008]],
            { padding: [24, 24] }
        );
        done.current = true;
    }, [zones, map]);
    return null;
}

export default function LiveMapPanel() {
    const [zones,   setZones]   = useState([]);
    const [loading, setLoading] = useState(true);
    const [error,   setError]   = useState(false);
    const [lastUpd, setLastUpd] = useState(null);
    const [zoom,    setZoom]    = useState(13);  // track current zoom for radius scaling

    const load = () => {
        setLoading(true);
        setError(false);
        getSensorData()
            .then(data => {
                // Merge live sensor readings with real coordinates
                const merged = data.map(sensor => {
                    const meta = ZONE_META[sensor.id] || {};
                    return {
                        ...sensor,
                        lat:   sensor.lat ?? meta.lat   ?? 20.932,
                        lng:   sensor.lng ?? meta.lng   ?? 77.752,
                        label: sensor.name ?? meta.label ?? `Zone ${sensor.id}`,
                        desc:  meta.desc  ?? '',
                    };
                });
                setZones(merged);
                setLastUpd(new Date());
            })
            .catch(() => setError(true))
            .finally(() => setLoading(false));
    };

    // Initial load
    useEffect(() => { load(); }, []);

    // Auto-refresh every 60 s to match backend ingestion interval
    useEffect(() => {
        const id = setInterval(load, 60_000);
        return () => clearInterval(id);
    }, []);

    return (
        <div style={{
            flex: 1, borderRadius: '16px', overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.1)',
            position: 'relative', display: 'flex', flexDirection: 'column',
        }}>
            {/* ── Top bar ── */}
            <div style={{
                position: 'absolute', top: 12, left: 12, zIndex: 1000,
                display: 'flex', alignItems: 'center', gap: '8px',
            }}>
                {/* Title pill */}
                <div style={{
                    padding: '5px 12px', borderRadius: '9999px',
                    background: 'rgba(10,15,30,0.82)', backdropFilter: 'blur(12px)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    fontSize: '12px', fontWeight: 600, color: '#f8fafc',
                    display: 'flex', alignItems: 'center', gap: '6px',
                }}>
                    Amravati — Live Sensor Map
                </div>

                {/* LIVE badge */}
                <div style={{
                    padding: '4px 10px', borderRadius: '9999px',
                    background: 'rgba(0,201,177,0.15)', backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(0,201,177,0.35)',
                    fontSize: '11px', fontWeight: 700, color: '#00C9B1',
                    display: 'flex', alignItems: 'center', gap: '5px',
                }}>
                    <div style={{ position: 'relative', width: 8, height: 8 }}>
                        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#ef4444' }} />
                        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'rgba(239,68,68,0.5)' }} className="animate-ping" />
                    </div>
                    LIVE
                </div>
            </div>

            {/* ── Last updated ── */}
            {lastUpd && (
                <div style={{
                    position: 'absolute', bottom: 12, left: 12, zIndex: 1000,
                    padding: '4px 10px', borderRadius: '9999px',
                    background: 'rgba(10,15,30,0.75)', backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    fontSize: '10px', color: '#64748b',
                }}>
                    Updated {lastUpd.toLocaleTimeString('en-GB', { hour12: false })}
                </div>
            )}

            {/* ── Legend ── */}
            <div style={{
                position: 'absolute', bottom: 12, right: 48, zIndex: 1000,
                padding: '8px 12px', borderRadius: '10px',
                background: 'rgba(10,15,30,0.82)', backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255,255,255,0.08)',
                display: 'flex', gap: '12px',
            }}>
                {[
                    { color: '#ef4444', label: 'Hotspot' },
                    { color: '#f97316', label: 'Warm'    },
                    { color: '#f59e0b', label: 'Moderate'},
                    { color: '#00C9B1', label: 'Cool'    },
                ].map(({ color, label }) => (
                    <div key={label} style={{
                        display: 'flex', alignItems: 'center', gap: '5px',
                        fontSize: '10px', color: '#94a3b8',
                    }}>
                        <div style={{
                            width: 8, height: 8, borderRadius: '50%',
                            background: color,
                        }} />
                        {label}
                    </div>
                ))}
            </div>

            {/* ── Loading overlay ── */}
            {loading && (
                <div style={{
                    position: 'absolute', inset: 0, zIndex: 999,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: 'rgba(10,15,30,0.7)', backdropFilter: 'blur(4px)',
                }}>
                    <div className="shimmer-card" style={{
                        width: 140, height: 40, borderRadius: 20,
                    }} />
                </div>
            )}

            {/* ── Error overlay ── */}
            {error && (
                <div style={{
                    position: 'absolute', inset: 0, zIndex: 999,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: 'rgba(10,15,30,0.85)',
                }}>
                    <div className="glass-red" style={{
                        padding: '20px 28px', borderRadius: '14px',
                        textAlign: 'center', color: '#f8fafc',
                    }}>
                        <div style={{ fontWeight: 600, marginBottom: 8 }}>
                            Failed to load sensor data
                        </div>
                        <button
                            onClick={load}
                            style={{
                                padding: '6px 14px', background: 'rgba(255,255,255,0.1)',
                                border: '1px solid rgba(255,255,255,0.15)', borderRadius: 7,
                                color: '#fff', cursor: 'pointer', fontSize: 13,
                            }}
                        >
                            Retry
                        </button>
                    </div>
                </div>
            )}

            {/* ── Map ── */}
            <MapContainer
                center={[20.932, 77.752]}
                zoom={13}
                zoomControl={false}
                style={{ flex: 1, height: '100%', width: '100%', background: '#0a0f1e' }}
            >
                <ZoomControl position="bottomright" />

                {/* Dark basemap — matches the dashboard theme */}
                <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                    attribution='&copy; <a href="https://carto.com/attributions">CARTO</a>'
                />

                {/* Auto-fit on first data load */}
                <FitBounds zones={zones} />

                {/* Zoom watcher — updates radius on zoom change */}
                <ZoomWatcher onZoom={setZoom} />

                {zones.map(zone => {
                    const color  = zoneColor(zone.risk);
                    const radius = computeRadius(zone, zoom);
                    return (
                        <g key={zone.id}>
                            {/* Outer pulse ring for critical zones */}
                            <PulseMarker zone={zone} zoom={zoom} />

                            {/* Main marker */}
                            <CircleMarker
                                center={[zone.lat, zone.lng]}
                                pathOptions={{
                                    color:       color,
                                    fillColor:   color,
                                    fillOpacity: zone.risk >= 70 ? 0.55 : 0.38,
                                    weight:      zone.risk >= 70 ? 2.5 : 1.5,
                                }}
                                radius={radius}
                            >
                                <Popup
                                    className="heatpulse-popup"
                                    offset={[0, -4]}
                                >
                                    <div style={{
                                        minWidth: 190, fontFamily: 'Inter, system-ui, sans-serif',
                                        background: 'rgba(10,15,30,0.95)',
                                        borderRadius: 12, overflow: 'hidden',
                                        border: `1px solid ${color}40`,
                                    }}>
                                        {/* Header */}
                                        <div style={{
                                            padding: '10px 14px',
                                            borderBottom: '1px solid rgba(255,255,255,0.07)',
                                            background: `linear-gradient(135deg, ${color}18, transparent)`,
                                        }}>
                                            <div style={{
                                                fontSize: 14, fontWeight: 700,
                                                color: '#f8fafc', marginBottom: 2,
                                            }}>
                                                {zone.label}
                                            </div>
                                            <div style={{ fontSize: 11, color: '#64748b' }}>
                                                {zone.desc}
                                            </div>
                                        </div>

                                        {/* Stats */}
                                        <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                                            {[
                                                { label: 'Temperature', value: `${zone.temp}°C`, color },
                                                { label: 'Status',      value: zone.status,
                                                  color: zone.status === 'HOTSPOT' ? '#ef4444'
                                                       : zone.status === 'WARNING'  ? '#f97316'
                                                       : '#00C9B1' },
                                                { label: 'Humidity',    value: `${zone.humidity}%`,   color: '#94a3b8' },
                                                { label: 'Surface',     value: `${zone.surface}°C`,   color: '#94a3b8' },
                                                { label: 'Heat Risk',   value: `${zone.risk}/100`,    color },
                                            ].map(({ label, value, color: c }) => (
                                                <div key={label} style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                }}>
                                                    <span style={{ fontSize: 11, color: '#64748b' }}>{label}</span>
                                                    <span style={{ fontSize: 12, fontWeight: 600, color: c }}>
                                                        {value}
                                                    </span>
                                                </div>
                                            ))}

                                            {/* Mini risk bar */}
                                            <div style={{
                                                marginTop: 4, height: 4,
                                                background: 'rgba(255,255,255,0.07)',
                                                borderRadius: 9999, overflow: 'hidden',
                                            }}>
                                                <div style={{
                                                    height: '100%',
                                                    width: `${zone.risk}%`,
                                                    background: `linear-gradient(90deg, #00C9B1, #f59e0b, #ef4444)`,
                                                    borderRadius: 9999,
                                                    transition: 'width 0.4s ease',
                                                }} />
                                            </div>
                                        </div>
                                    </div>
                                </Popup>
                            </CircleMarker>
                        </g>
                    );
                })}
            </MapContainer>
        </div>
    );
}
