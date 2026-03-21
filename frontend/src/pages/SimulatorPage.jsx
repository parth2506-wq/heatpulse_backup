import { useState } from 'react';
import { Info, X } from 'lucide-react';
import ClimateSimulator from '../components/ClimateSimulator';

export default function SimulatorPage() {
    const [isInfoOpen, setIsInfoOpen] = useState(false);

    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', position: 'relative' }}>
            <div style={{ maxWidth: '1000px', margin: '0 auto', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
                    <button 
                        onClick={() => setIsInfoOpen(!isInfoOpen)}
                        className="glass-3"
                        style={{
                            display: 'flex', alignItems: 'center', gap: '8px',
                            padding: '8px 16px', borderRadius: '999px',
                            border: '1px solid rgba(0, 201, 177, 0.3)',
                            background: isInfoOpen ? 'rgba(0, 201, 177, 0.2)' : 'transparent',
                            color: '#00C9B1', cursor: 'pointer', transition: 'all 0.2s',
                            boxShadow: isInfoOpen ? '0 0 10px rgba(0, 201, 177, 0.2)' : 'none'
                        }}
                    >
                        {isInfoOpen ? <X size={16} /> : <Info size={16} />}
                        <span style={{ fontSize: '14px', fontWeight: 600 }}>
                            {isInfoOpen ? 'Hide Info' : 'How it works'}
                        </span>
                    </button>
                </div>

                {isInfoOpen && (
                    <div style={{ marginBottom: '24px', animation: 'fadeIn 0.3s ease-in-out' }} className="glass-3 shimmer-card">
                        <div style={{ padding: '20px', borderRadius: '16px', borderLeft: '4px solid #00C9B1' }}>
                            <h3 style={{ fontSize: '16px', marginBottom: '12px', color: '#00C9B1', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Info size={18} />
                                How the Simulator Works
                            </h3>
                            <p style={{ fontSize: '14px', color: '#e2e8f0', lineHeight: 1.6 }}>
                                The Long-Term Climate Impact Simulator uses mathematical models derived from the past 10 years of urban telemetry data. Adjusting intervention parameters such as Tree Planting Scale and Green Roof Coverage instantly recalculates projected temperature reductions, hotspot elimination metrics, and carbon offsets for a 5-year outlook.
                            </p>
                        </div>
                    </div>
                )}

                <ClimateSimulator />
            </div>
        </div>
    );
}
