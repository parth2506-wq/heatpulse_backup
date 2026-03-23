// frontend/src/pages/SettingsPage.jsx
//
// Changes vs original:
//  - Reads warnThreshold / critThreshold from ThresholdContext
//  - Slider onChange updates context → StatCards re-renders instantly
//  - Save button posts thresholds to backend /api/settings
//  - Added info callout explaining what each threshold controls

import { Settings, Save, Bell, ShieldAlert, Cpu, Info, Check } from 'lucide-react';
import { useState } from 'react';
import { useThresholds } from '../context/ThresholdContext';

const BASE_URL = 'http://localhost:8001';

function GlassToggle({ checked, onChange, label, desc }) {
    return (
        <div
            style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '16px', borderRadius: '12px', cursor: 'pointer',
                background: checked ? 'rgba(0,201,177,0.05)' : 'rgba(255,255,255,0.02)',
                border: checked ? '1px solid rgba(0,201,177,0.2)' : '1px solid rgba(255,255,255,0.05)',
                transition: 'all 200ms ease',
            }}
            onClick={() => onChange(!checked)}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ fontSize: '14px', color: checked ? '#f8fafc' : '#cbd5e1', fontWeight: checked ? 600 : 500 }}>
                    {label}
                </span>
                {desc && <span style={{ fontSize: '12px', color: '#64748b' }}>{desc}</span>}
            </div>
            <div style={{
                width: '44px', height: '26px', borderRadius: '13px',
                background: checked ? '#00C9B1' : 'rgba(255,255,255,0.1)',
                position: 'relative', transition: 'background 300ms', flexShrink: 0,
            }}>
                <div style={{
                    position: 'absolute', top: '3px',
                    left: checked ? '21px' : '3px',
                    width: '20px', height: '20px', borderRadius: '50%',
                    background: '#fff', transition: 'left 300ms',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                }} />
            </div>
        </div>
    );
}

export default function SettingsPage() {
    // ── Read from shared context so StatCards sees changes immediately ──
    const { warnThreshold, setWarnThreshold, critThreshold, setCritThreshold } = useThresholds();

    const [notifs, setNotifs] = useState({ push: true, email: true, sms: false, reports: true });
    const [saved,  setSaved]  = useState(false);
    const [saving, setSaving] = useState(false);

    const toggleNotif = key => setNotifs(p => ({ ...p, [key]: !p[key] }));

    const handleSave = async () => {
        setSaving(true);
        try {
            // POST thresholds to backend so hotspot detection updates server-side too
            await fetch(`${BASE_URL}/api/settings`, {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify({ warnThreshold, critThreshold }),
            });
        } catch (_) {
            // Backend endpoint optional — context update is sufficient for the UI
        } finally {
            setSaving(false);
            setSaved(true);
            setTimeout(() => setSaved(false), 2500);
        }
    };

    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', position: 'relative' }}>
            <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>

                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Settings size={24} style={{ color: '#00C9B1' }} />
                    <h2 style={{ fontSize: '24px', fontWeight: 600 }}>System Configuration</h2>
                </div>

                {/* ── Section 1: Environmental Alert Thresholds ── */}
                <div className="glass-2 card-hover" style={{ borderRadius: '16px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px' }}>
                        <ShieldAlert size={18} style={{ color: '#f97316' }} />
                        <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Environmental Alert Thresholds</h3>
                    </div>

                    {/* ── Info callout ── */}
                    <div style={{
                        display: 'flex', gap: '10px', alignItems: 'flex-start',
                        padding: '12px 14px', borderRadius: '10px',
                        background: 'rgba(0,201,177,0.06)',
                        border: '1px solid rgba(0,201,177,0.18)',
                    }}>
                        <Info size={14} style={{ color: '#00C9B1', flexShrink: 0, marginTop: 2 }} />
                        <div style={{ fontSize: '12px', color: '#94a3b8', lineHeight: 1.7 }}>
                            Both thresholds apply to <strong style={{ color: '#f8fafc' }}>air temperature at 2 m height</strong> — the value shown in Sensor Readings.
                            <br />
                            <span style={{ color: '#f97316', fontWeight: 600 }}>Warning</span> → Sensor panel shows an orange WARNING badge.<br />
                            <span style={{ color: '#ef4444', fontWeight: 600 }}>Critical</span> → Zone is flagged as a <strong style={{ color: '#f8fafc' }}>Hotspot</strong> and counted in the Active Hotspots stat card. The threshold value is displayed directly on that card.
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>

                        {/* Warning Slider */}
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                                <div>
                                    <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Warning Threshold</label>
                                    <div style={{ fontSize: '11px', color: '#475569', marginTop: '2px' }}>Sensor panel WARNING badge</div>
                                </div>
                                <div style={{ padding: '3px 10px', borderRadius: '9999px', fontSize: '12px', fontWeight: 700, color: '#f97316', background: 'rgba(249,115,22,0.15)' }}>
                                    {warnThreshold.toFixed(1)} °C
                                </div>
                            </div>
                            <div style={{ position: 'relative', height: '24px', display: 'flex', alignItems: 'center' }}>
                                <div style={{
                                    position: 'absolute', left: 0, height: '6px',
                                    width: `${((warnThreshold - 30) / 15) * 100}%`,
                                    background: 'linear-gradient(90deg, #eab308, #f97316)',
                                    borderRadius: '9999px', pointerEvents: 'none',
                                }} />
                                <input
                                    type="range" min={30} max={45} step={0.5}
                                    value={warnThreshold}
                                    onChange={e => setWarnThreshold(Number(e.target.value))}
                                    style={{ position: 'relative', zIndex: 1, width: '100%' }}
                                />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#475569', marginTop: '6px' }}>
                                <span>30°C</span><span>45°C</span>
                            </div>
                        </div>

                        {/* Critical Slider */}
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                                <div>
                                    <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Critical Threshold</label>
                                    <div style={{ fontSize: '11px', color: '#475569', marginTop: '2px' }}>Hotspot detection · shown on Overview</div>
                                </div>
                                <div style={{ padding: '3px 10px', borderRadius: '9999px', fontSize: '12px', fontWeight: 700, color: '#ef4444', background: 'rgba(239,68,68,0.15)' }}>
                                    {critThreshold.toFixed(1)} °C
                                </div>
                            </div>
                            <div style={{ position: 'relative', height: '24px', display: 'flex', alignItems: 'center' }}>
                                <div style={{
                                    position: 'absolute', left: 0, height: '6px',
                                    width: `${((critThreshold - 30) / 15) * 100}%`,
                                    background: 'linear-gradient(90deg, #f97316, #ef4444)',
                                    borderRadius: '9999px', pointerEvents: 'none',
                                }} />
                                <input
                                    type="range" min={30} max={45} step={0.5}
                                    value={critThreshold}
                                    onChange={e => setCritThreshold(Number(e.target.value))}
                                    style={{ position: 'relative', zIndex: 1, width: '100%' }}
                                />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#475569', marginTop: '6px' }}>
                                <span>30°C</span><span>45°C</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── Section 2: Notifications ── */}
                <div className="glass-2 card-hover" style={{ borderRadius: '16px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px' }}>
                        <Bell size={18} style={{ color: '#0ea5e9' }} />
                        <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Notification Preferences</h3>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <GlassToggle checked={notifs.push}    onChange={() => toggleNotif('push')}    label="Browser Push Notifications" desc="Real-time alerts directly in your browser" />
                        <GlassToggle checked={notifs.email}   onChange={() => toggleNotif('email')}   label="Daily Email Digests"          desc="A summary of network anomalies at 08:00 AM" />
                        <GlassToggle checked={notifs.sms}     onChange={() => toggleNotif('sms')}     label="Admin Override SMS"           desc="Text alerts for Critical network failures" />
                        <GlassToggle checked={notifs.reports} onChange={() => toggleNotif('reports')} label="Weekly Telemetry"             desc="Automated API dumps sent to your inbox" />
                    </div>
                </div>

                {/* ── Section 3: AI Engine ── */}
                <div className="glass-2 card-hover" style={{ borderRadius: '16px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px' }}>
                        <Cpu size={18} style={{ color: '#CC66FF' }} />
                        <h3 style={{ fontSize: '16px', fontWeight: 600 }}>AI Analysis Engine</h3>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <div>
                            <div style={{ fontSize: '14px', fontWeight: 600, color: '#f8fafc', marginBottom: '4px' }}>Predictive Engine Status</div>
                            <div style={{ fontSize: '12px', color: '#94a3b8' }}>Model: HeatPulse-v4.2-Turbo · Latency: 42ms</div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 14px', borderRadius: '9999px', background: 'rgba(204,102,255,0.15)', border: '1px solid rgba(204,102,255,0.3)', color: '#CC66FF', fontSize: '12px', fontWeight: 700 }}>
                            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#CC66FF' }} className="animate-pulse" />
                            ONLINE
                        </div>
                    </div>
                </div>

                {/* ── Save button ── */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '10px' }}>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="glass-teal"
                        style={{
                            padding: '12px 24px', borderRadius: '12px',
                            border: `1px solid ${saved ? '#22c55e' : '#00C9B1'}`,
                            color: '#f8fafc', fontWeight: 600, fontSize: '14px',
                            display: 'flex', alignItems: 'center', gap: '8px',
                            cursor: saving ? 'wait' : 'pointer',
                            background: saved ? 'rgba(34,197,94,0.15)' : 'rgba(0,201,177,0.15)',
                            transition: 'all 300ms',
                        }}
                    >
                        {saved
                            ? <><Check size={18} style={{ color: '#22c55e' }} /> Saved!</>
                            : <><Save  size={18} style={{ color: '#00C9B1' }} /> {saving ? 'Saving…' : 'Save Configuration'}</>
                        }
                    </button>
                </div>

            </div>
        </div>
    );
}
