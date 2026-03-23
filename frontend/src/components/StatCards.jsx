// frontend/src/components/StatCards.jsx
//
// Changes vs original:
//  - Imports useThresholds from context
//  - Active Hotspots card: shows threshold badge between value and delta
//    The badge updates live as the user moves the Settings slider
//  - countedHotspots: re-counts hotspots client-side using critThreshold
//    so the number updates instantly without a round-trip to the server

import { Thermometer, Flame, Wifi, Activity } from 'lucide-react';
import { useState, useEffect } from 'react';
import { getCitySummary, getSensorData } from '../services/api';
import { useThresholds } from '../context/ThresholdContext';

const deltaColors = { up: '#ef4444', good: '#22c55e', neutral: '#64748b' };

export default function StatCards() {
    const [summary,     setSummary]     = useState(null);
    const [sensorRows,  setSensorRows]  = useState([]);   // raw sensor array
    const [loading,     setLoading]     = useState(true);
    const [error,       setError]       = useState(false);

    // Live threshold from Settings — updates without page reload
    const { critThreshold, warnThreshold } = useThresholds();

    useEffect(() => {
        Promise.all([getCitySummary(), getSensorData()])
            .then(([sum, sensors]) => {
                setSummary(sum);
                setSensorRows(sensors);
            })
            .catch(() => setError(true))
            .finally(() => setLoading(false));
    }, []);

    if (error) return (
        <div className="glass-red" style={{
            borderRadius: '16px', padding: '24px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            height: '120px', gridColumn: '1 / -1',
        }}>
            <span style={{ color: '#f8fafc', fontWeight: 600 }}>Failed to load city summary data.</span>
            <button onClick={() => window.location.reload()} style={{ marginLeft: '12px', padding: '6px 12px', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', color: '#fff', cursor: 'pointer' }}>Retry</button>
        </div>
    );

    if (loading || !summary) return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
            {[1, 2, 3, 4].map(i => (
                <div key={i} className="glass-2 shimmer-card" style={{ height: '120px', borderRadius: '16px' }} />
            ))}
        </div>
    );

    // ── Re-count hotspots client-side using the live critThreshold ──────
    // This means moving the Settings slider instantly changes the count
    // without waiting for the backend to re-run its own threshold check.
    const activeHotspots = sensorRows.filter(s => s.temp >= critThreshold).length;
    // Delta stays from server (compares to 1h ago) — fine to keep
    const hotspotsDelta  = summary.hotspotsDelta ?? 0;

    // Dynamic color for City Avg Temp based on thresholds
    const avgTemp = summary.avgTemp;
    const tempColor = avgTemp >= critThreshold ? '#ef4444' : avgTemp >= warnThreshold ? '#f97316' : '#00C9B1';
    const tempBg    = avgTemp >= critThreshold ? 'rgba(239,68,68,0.15)' : avgTemp >= warnThreshold ? 'rgba(249,115,22,0.15)' : 'rgba(0,201,177,0.15)';
    const tempBdr   = avgTemp >= critThreshold ? 'rgba(239,68,68,0.3)'  : avgTemp >= warnThreshold ? 'rgba(249,115,22,0.3)'  : 'rgba(0,201,177,0.3)';

    // Dynamic color for Heat Risk Score
    const riskScore = summary.heatRiskScore;
    const riskColor = riskScore > 75 ? '#ef4444' : riskScore > 50 ? '#f97316' : '#00C9B1';
    const riskBg    = riskScore > 75 ? 'rgba(239,68,68,0.15)' : riskScore > 50 ? 'rgba(249,115,22,0.15)' : 'rgba(0,201,177,0.15)';
    const riskBdr   = riskScore > 75 ? 'rgba(239,68,68,0.3)'  : riskScore > 50 ? 'rgba(249,115,22,0.3)'  : 'rgba(0,201,177,0.3)';

    const cards = [
        {
            id:          'avg-temp',
            label:       'City Avg Temp',
            value:       `${summary.avgTemp}°C`,
            delta:       `${summary.avgTempDelta > 0 ? '+' : ''}${summary.avgTempDelta}° vs yesterday`,
            deltaDir:    summary.avgTempDelta > 0 ? 'up' : 'neutral',
            color:       tempColor,
            Icon:        Thermometer,
            iconBg:      tempBg,
            iconBorder:  tempBdr,
        },
        {
            id:          'hotspots',
            label:       'Active Hotspots',
            // Use client-side count that respects the current slider value
            value:       activeHotspots,
            delta:       `${hotspotsDelta > 0 ? '+' : ''}${hotspotsDelta} in past hour`,
            deltaDir:    hotspotsDelta > 0 ? 'up' : 'neutral',
            color:       '#ef4444',
            Icon:        Flame,
            iconBg:      'rgba(239,68,68,0.15)',
            iconBorder:  'rgba(239,68,68,0.3)',
            ping:        activeHotspots > 0,
        },
        {
            id:          'sensors',
            label:       'Sensors Online',
            value:       `${summary.sensorsOnline}/${summary.sensorsTotal}`,
            delta:       summary.sensorsOnline === summary.sensorsTotal ? 'All nominal' : 'Attention needed',
            deltaDir:    summary.sensorsOnline === summary.sensorsTotal ? 'good' : 'up',
            color:       '#00C9B1',
            Icon:        Wifi,
            iconBg:      'rgba(0,201,177,0.15)',
            iconBorder:  'rgba(0,201,177,0.3)',
            dot:         summary.sensorsOnline === summary.sensorsTotal,
        },
        {
            id:          'heat-risk',
            label:       'Heat Risk Score',
            value:       `${summary.heatRiskScore}/100`,
            delta:       summary.heatRiskScore > 75 ? 'High risk level' : 'Moderate risk',
            deltaDir:    summary.heatRiskScore > 75 ? 'up' : 'neutral',
            color:       riskColor,
            Icon:        Activity,
            iconBg:      riskBg,
            iconBorder:  riskBdr,
            progress:    summary.heatRiskScore,
        },
    ];

    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
            {cards.map(({ id, label, value, delta, deltaDir, color, Icon, iconBg, iconBorder, ping, dot, progress }, i) => (
                <div
                    key={id}
                    className="glass-2 shimmer-card card-hover"
                    style={{
                        borderRadius: '16px',
                        padding: '16px 20px',
                        borderTop: `1.5px solid ${color}`,
                        position: 'relative',
                        overflow: 'hidden',
                        animationDelay: `${i * 0.1}s`,
                    }}
                >
                    {/* Top gradient wash */}
                    <div style={{
                        position: 'absolute', top: 0, left: 0, right: 0, height: '60px',
                        background: `linear-gradient(180deg, ${color}18 0%, transparent 100%)`,
                        pointerEvents: 'none',
                    }} />

                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', position: 'relative' }}>
                        <div style={{ flex: 1 }}>
                            {/* Label */}
                            <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 500, marginBottom: '6px' }}>
                                {label}
                            </div>

                            {/* Main value */}
                            <div style={{ fontSize: '36px', fontWeight: 700, color: '#f8fafc', lineHeight: 1.1, marginBottom: '4px' }}>
                                {value}
                            </div>

                            {/* ══ THRESHOLD BADGE — only on Active Hotspots card ══ */}
                            {id === 'hotspots' && (
                                <div style={{
                                    display:      'inline-flex',
                                    alignItems:   'center',
                                    gap:          '5px',
                                    marginBottom: '5px',
                                    padding:      '3px 8px',
                                    borderRadius: '6px',
                                    background:   'rgba(239,68,68,0.10)',
                                    border:       '1px solid rgba(239,68,68,0.28)',
                                }}>
                                    {/* Mini threshold-line icon */}
                                    <svg width="13" height="9" viewBox="0 0 13 9" style={{ flexShrink: 0 }}>
                                        {/* Dashed horizontal line = threshold */}
                                        <line x1="0" y1="4.5" x2="10" y2="4.5"
                                            stroke="#ef4444" strokeWidth="1.4" strokeDasharray="2.5 1.8" />
                                        {/* Arrow pointing right/up = above threshold */}
                                        <polyline points="8,1.5 11.5,4.5 8,7.5"
                                            fill="none" stroke="#ef4444"
                                            strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                    <span style={{ fontSize: '10px', fontWeight: 700, color: '#ef4444', letterSpacing: '0.01em' }}>
                                        Hotspot above {critThreshold.toFixed(1)}°C
                                    </span>
                                </div>
                            )}

                            {/* Delta row */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                                {dot && <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22c55e', flexShrink: 0 }} />}
                                <span style={{ fontSize: '11px', color: deltaColors[deltaDir] || '#64748b' }}>
                                    {delta}
                                </span>
                            </div>

                            {/* Progress bar — Heat Risk Score only */}
                            {progress !== undefined && (
                                <div style={{ marginTop: '8px' }}>
                                    <div style={{ height: '6px', borderRadius: '9999px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                                        <div style={{
                                            height: '100%', width: `${progress}%`,
                                            background: 'linear-gradient(90deg, #00C9B1, #f59e0b, #ef4444)',
                                            backgroundSize: `${100 / (progress / 100)}% 100%`,
                                            backgroundPosition: '0 0', borderRadius: '9999px',
                                        }} />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Icon circle + ping ring */}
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
