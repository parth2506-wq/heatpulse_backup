import { Settings, Save } from 'lucide-react';

export default function SettingsPage() {
    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', position: 'relative' }}>
            <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
                    <Settings size={24} style={{ color: '#00C9B1' }} />
                    <h2 style={{ fontSize: '24px', fontWeight: 600 }}>System Settings</h2>
                </div>

                <div className="glass-2" style={{ borderRadius: '16px', padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    
                    <section>
                        <h3 style={{ fontSize: '16px', fontWeight: 600, borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px', marginBottom: '16px' }}>
                            Alert Thresholds
                        </h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', color: '#94a3b8', marginBottom: '8px' }}>Critical Surface Temp (°C)</label>
                                <input type="number" defaultValue={50} className="glass-3" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', color: '#f8fafc', outline: 'none' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', color: '#94a3b8', marginBottom: '8px' }}>Heat Risk Severe Threshold (Score)</label>
                                <input type="number" defaultValue={80} className="glass-3" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', color: '#f8fafc', outline: 'none' }} />
                            </div>
                        </div>
                    </section>
                    
                    <section>
                        <h3 style={{ fontSize: '16px', fontWeight: 600, borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px', marginBottom: '16px' }}>
                            Notification Preferences
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {['Push Notifications', 'Email Digests', 'Admin Override SMS', 'Weekly Telemetry Reports'].map((item, i) => (
                                <label key={item} style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                                    <input type="checkbox" defaultChecked={i < 2} style={{ width: '16px', height: '16px', accentColor: '#00C9B1' }} />
                                    <span style={{ fontSize: '14px', color: '#f8fafc' }}>{item}</span>
                                </label>
                            ))}
                        </div>
                    </section>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '20px' }}>
                        <button className="glass-teal" style={{
                            padding: '10px 20px', borderRadius: '8px', border: '1px solid #00C9B1',
                            color: '#00C9B1', fontWeight: 600, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px',
                            cursor: 'pointer'
                        }}>
                            <Save size={16} /> Save Configuration
                        </button>
                    </div>

                </div>
            </div>
        </div>
    );
}
