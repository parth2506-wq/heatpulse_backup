import { Settings, Save, Bell, ShieldAlert, Cpu, Check, Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';

function GlassToggle({ checked, onChange, label, desc }) {
    return (
        <div 
            style={{ 
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', 
                padding: '16px', borderRadius: '12px', cursor: 'pointer', 
                background: checked ? 'rgba(0,201,177,0.05)' : 'rgba(255,255,255,0.02)', 
                border: checked ? '1px solid rgba(0,201,177,0.2)' : '1px solid rgba(255,255,255,0.05)',
                transition: 'all 200ms ease'
            }}
            onClick={() => onChange(!checked)}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ fontSize: '14px', color: checked ? '#f8fafc' : '#cbd5e1', fontWeight: checked ? 600 : 500 }}>{label}</span>
                {desc && <span style={{ fontSize: '12px', color: '#64748b' }}>{desc}</span>}
            </div>
            <div style={{ 
                width: '44px', height: '26px', borderRadius: '13px', 
                background: checked ? '#00C9B1' : 'rgba(255,255,255,0.1)', 
                position: 'relative', transition: 'background 300ms', flexShrink: 0
            }}>
                <div style={{ 
                    position: 'absolute', top: '3px', left: checked ? '21px' : '3px', 
                    width: '20px', height: '20px', borderRadius: '50%', 
                    background: '#fff', transition: 'left 300ms',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                }} />
            </div>
        </div>
    );
}

export default function SettingsPage({ userRole }) {
    const [warnTemp, setWarnTemp] = useState(() => {
        const saved = localStorage.getItem('heatpulse_settings_warn');
        return saved !== null ? parseFloat(saved) : 35.0;
    });
    const [critTemp, setCritTemp] = useState(() => {
        const saved = localStorage.getItem('heatpulse_settings_crit');
        return saved !== null ? parseFloat(saved) : 38.5;
    });

    const [notifs, setNotifs] = useState(() => {
        const saved = localStorage.getItem('heatpulse_settings_notifs');
        return saved ? JSON.parse(saved) : {
            push: true,
            email: true,
            sms: false,
            reports: true
        };
    });

    const [isSaving, setIsSaving] = useState(false);
    const [hasSaved, setHasSaved] = useState(false);

    const handleSave = () => {
        setIsSaving(true);
        setTimeout(() => {
            localStorage.setItem('heatpulse_settings_warn', warnTemp.toString());
            localStorage.setItem('heatpulse_settings_crit', critTemp.toString());
            localStorage.setItem('heatpulse_settings_notifs', JSON.stringify(notifs));
            
            setIsSaving(false);
            setHasSaved(true);
            setTimeout(() => setHasSaved(false), 2500);
        }, 800);
    };

    const toggleNotif = (key) => setNotifs(p => ({ ...p, [key]: !p[key] }));

    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', position: 'relative' }}>
            <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Settings size={24} style={{ color: '#00C9B1' }} />
                    <h2 style={{ fontSize: '24px', fontWeight: 600 }}>System Configuration</h2>
                </div>

                {/* Section 1: Alert Thresholds */}
                {userRole === 'admin' && (
                    <div className="glass-2 card-hover" style={{ borderRadius: '16px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px' }}>
                            <ShieldAlert size={18} style={{ color: '#f97316' }} />
                            <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Environmental Alert Thresholds</h3>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
                            {/* Warning Slider */}
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                                    <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Warning Threshold</label>
                                    <div style={{ padding: '3px 10px', borderRadius: '9999px', fontSize: '12px', fontWeight: 700, color: '#f97316', background: 'rgba(249,115,22,0.15)' }}>
                                        {warnTemp.toFixed(1)} °C
                                    </div>
                                </div>
                                <div style={{ position: 'relative', height: '24px', display: 'flex', alignItems: 'center' }}>
                                    <div style={{
                                        position: 'absolute', left: 0, height: '6px',
                                        width: `${((warnTemp - 30) / (45 - 30)) * 100}%`,
                                        background: 'linear-gradient(90deg, #eab308, #f97316)',
                                        borderRadius: '9999px',
                                        pointerEvents: 'none',
                                    }} />
                                    <input
                                        type="range" min={30} max={45} step={0.5} value={warnTemp}
                                        onChange={e => setWarnTemp(Number(e.target.value))}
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
                                    <label style={{ fontSize: '13px', color: '#94a3b8', fontWeight: 500 }}>Critical Threshold</label>
                                    <div style={{ padding: '3px 10px', borderRadius: '9999px', fontSize: '12px', fontWeight: 700, color: '#ef4444', background: 'rgba(239,68,68,0.15)' }}>
                                        {critTemp.toFixed(1)} °C
                                    </div>
                                </div>
                                <div style={{ position: 'relative', height: '24px', display: 'flex', alignItems: 'center' }}>
                                    <div style={{
                                        position: 'absolute', left: 0, height: '6px',
                                        width: `${((critTemp - 30) / (45 - 30)) * 100}%`,
                                        background: 'linear-gradient(90deg, #f97316, #ef4444)',
                                        borderRadius: '9999px',
                                        pointerEvents: 'none',
                                    }} />
                                    <input
                                        type="range" min={30} max={45} step={0.5} value={critTemp}
                                        onChange={e => setCritTemp(Number(e.target.value))}
                                        style={{ position: 'relative', zIndex: 1, width: '100%' }}
                                    />
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#475569', marginTop: '6px' }}>
                                    <span>30°C</span><span>45°C</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Section 2: Notifications */}
                <div className="glass-2 card-hover" style={{ borderRadius: '16px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px' }}>
                        <Bell size={18} style={{ color: '#0ea5e9' }} />
                        <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Notification Preferences</h3>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <GlassToggle checked={notifs.push} onChange={() => toggleNotif('push')} label="Browser Push Notifications" desc="Real-time alerts directly in your browser" />
                        <GlassToggle checked={notifs.email} onChange={() => toggleNotif('email')} label="Daily Email Digests" desc="A summary of network anomalies at 08:00 AM" />
                        <GlassToggle checked={notifs.sms} onChange={() => toggleNotif('sms')} label="Admin Override SMS" desc="Text alerts for Critical network failures" />
                        <GlassToggle checked={notifs.reports} onChange={() => toggleNotif('reports')} label="Weekly Telemetry" desc="Automated API dumps sent to your inbox" />
                    </div>
                </div>

                {/* Section 3: AI Engine */}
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

                {/* Save Button */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '10px' }}>
                    <button 
                        onClick={handleSave}
                        disabled={isSaving}
                        className={hasSaved ? "" : "glass-teal card-hover"} 
                        style={{
                            padding: '12px 24px', borderRadius: '12px', 
                            border: hasSaved ? '1px solid #10b981' : '1px solid #00C9B1',
                            color: '#f8fafc', fontWeight: 600, fontSize: '14px', 
                            display: 'flex', alignItems: 'center', gap: '8px',
                            cursor: isSaving ? 'wait' : 'pointer', 
                            background: hasSaved ? 'rgba(16,185,129,0.2)' : 'rgba(0,201,177,0.2)',
                            transition: 'all 200ms',
                            opacity: isSaving ? 0.8 : 1
                        }}
                    >
                        {hasSaved ? (
                            <><Check size={18} style={{ color: '#10b981' }} /> Configuration Saved</>
                        ) : isSaving ? (
                            <><Loader2 size={18} style={{ color: '#00C9B1' }} className="animate-spin" /> Saving...</>
                        ) : (
                            <><Save size={18} style={{ color: '#00C9B1' }} /> Save Configuration</>
                        )}
                    </button>
                </div>

            </div>
        </div>
    );
}
