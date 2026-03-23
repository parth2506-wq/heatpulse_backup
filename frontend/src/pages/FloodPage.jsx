import { useState, useEffect } from 'react';
import { getFloodStats } from '../services/api';
import { CloudRain, Waves, AlertTriangle, ShieldCheck, Map as MapIcon, Info, Droplets } from 'lucide-react';

export default function FloodPage() {
    const [stats, setStats] = useState({ avgRisk: 0, maxCPI: 0, vulnerability: [] });
    const [loading, setLoading] = useState(true);
    const city = localStorage.getItem('heatpulse_city') || 'amravati';

    useEffect(() => {
        getFloodStats().then(data => {
            setStats(data);
            setLoading(false);
        }).catch(err => {
            console.error(err);
            setLoading(false);
        });
    }, []);

    if (loading) return <div style={{ padding: '40px', color: '#94a3b8' }}>Loading Flood Intelligence...</div>;

    const riskColor = stats.maxCPI > 70 ? '#ef4444' : stats.maxCPI > 40 ? '#f59e0b' : '#00C9B1';

    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', position: 'relative' }}>
            {/* Header */}
            <div style={{ marginBottom: '24px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#f8fafc', margin: 0 }}>Flood Intelligence Dashboard</h2>
                <div style={{ fontSize: '13px', color: '#00C9B1', marginTop: '6px', fontWeight: 500 }}>
                    Real-time monitoring of localized cloudburst and urban runoff risks in {city.charAt(0).toUpperCase() + city.slice(1)}
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '20px' }}>
                {/* Main Stats */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    
                    {/* Cloudburst Probability Hero Card */}
                    <div className="glass-2" style={{ padding: '30px', borderRadius: '20px', position: 'relative', overflow: 'hidden' }}>
                        <div style={{ position: 'absolute', top: '-10px', right: '-10px', opacity: 0.1 }}>
                            <CloudRain size={120} color="#00C9B1" />
                        </div>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '20px' }}>
                            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(0,201,177,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <CloudRain size={20} color="#00C9B1" />
                            </div>
                            <span style={{ fontSize: '16px', fontWeight: 600, color: '#f8fafc' }}>Cloudburst Probability Index (CPI)</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
                            <span style={{ fontSize: '64px', fontWeight: 800, color: riskColor, textShadow: `0 0 20px ${riskColor}33` }}>
                                {stats.maxCPI}%
                            </span>
                            <span style={{ fontSize: '18px', color: '#94a3b8' }}>Probability</span>
                        </div>

                        <div style={{ marginTop: '20px', height: '8px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${stats.maxCPI}%`, background: riskColor, borderRadius: '4px', transition: 'width 1s ease-out' }} />
                        </div>

                        <p style={{ marginTop: '20px', color: '#94a3b8', fontSize: '14px', lineHeight: 1.6, maxWidth: '500px' }}>
                            High surface temperatures combined with localized humidity create updrafts that trigger intense rainfall. 
                            Current conditions indicate a <strong>{stats.maxCPI > 70 ? 'Critical' : stats.maxCPI > 40 ? 'Moderate' : 'Low'}</strong> risk of a localized cloudburst within the next 2-4 hours.
                        </p>
                    </div>

                    {/* Runoff Risk Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                        <div className="glass-2" style={{ padding: '20px', borderRadius: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                                <Waves size={18} color="#00C9B1" />
                                <span style={{ fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>Avg Runoff Risk</span>
                            </div>
                            <div style={{ fontSize: '24px', fontWeight: 700, color: '#f8fafc' }}>{stats.avgRisk}%</div>
                            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>Across {city} zones</div>
                        </div>
                        <div className="glass-2" style={{ padding: '20px', borderRadius: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                                <Droplets size={18} color="#00C9B1" />
                                <span style={{ fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>Surface Intake</span>
                            </div>
                            <div style={{ fontSize: '24px', fontWeight: 700, color: '#00C9B1' }}>{(100 - stats.avgRisk * 0.5).toFixed(1)}%</div>
                            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>Permeability Efficiency</div>
                        </div>
                    </div>

                    {/* Flood Risk Features Explanation */}
                    <div className="glass-2" style={{ padding: '20px', borderRadius: '16px', display: 'flex', gap: '15px' }}>
                        <Info size={24} color="#64748b" style={{ flexShrink: 0 }} />
                        <div>
                            <span style={{ fontSize: '14px', fontWeight: 600, color: '#f8fafc', display: 'block', marginBottom: '4px' }}>About Flood Intelligence</span>
                            <span style={{ fontSize: '13px', color: '#94a3b8', lineHeight: '1.5' }}>
                                This system tracks the Urban Heat Island (UHI) effect's contribution to extreme weather. Hot, concrete-heavy zones act as thermal engines, 
                                accelerating condensation and driving localized flash floods. Our models combine satellite morphology with real-time sensor data 
                                to predict runoff accumulation.
                            </span>
                        </div>
                    </div>
                </div>

                {/* Sidebar: Vulnerability Leaderboard */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div className="glass-1" style={{ padding: '20px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <div style={{ fontSize: '15px', fontWeight: 700, color: '#f8fafc', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <AlertTriangle size={18} color="#ef4444" /> Runoff Vulnerability
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {stats.vulnerability.map((v, i) => (
                                <div key={i} style={{ padding: '12px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                        <span style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>{v.zone}</span>
                                        <span style={{ fontSize: '12px', fontWeight: 700, color: v.status === 'CRITICAL' ? '#ef4444' : v.status === 'WARNING' ? '#f59e0b' : '#00C9B1' }}>{v.risk}%</span>
                                    </div>
                                    <div style={{ height: '4px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                                        <div style={{ height: '100%', width: `${v.risk}%`, background: v.status === 'CRITICAL' ? '#ef4444' : v.status === 'WARNING' ? '#f59e0b' : '#00C9B1', borderRadius: '2px' }} />
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>CPI Trigger: {v.cpi}%</div>
                                </div>
                            ))}
                        </div>

                        <button style={{ width: '100%', padding: '12px', borderRadius: '12px', background: 'rgba(0,201,177,0.1)', border: '1px solid rgba(0,201,177,0.2)', color: '#00C9B1', fontSize: '13px', fontWeight: 600, marginTop: '20px', cursor: 'pointer' }}>
                            View Flood Hazard Map
                        </button>
                    </div>

                    <div className="glass-1" style={{ padding: '20px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)', background: 'rgba(0,201,177,0.02)' }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#f8fafc', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <ShieldCheck size={18} color="#00C9B1" /> Mitigation Recommendation
                        </div>
                        <p style={{ fontSize: '12px', color: '#94a3b8', lineHeight: 1.6, margin: 0 }}>
                            Based on high runoff risk in **{stats.vulnerability[0]?.zone}**, the implementation of bioswales and permeable pavement is recommended to reduce storm water surge by up to 40%.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
