import ClimateSimulator from '../components/ClimateSimulator';

export default function SimulatorPage() {
    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', position: 'relative' }}>
            <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                <ClimateSimulator />
                
                <div style={{ marginTop: '24px' }} className="glass-3">
                    <div style={{ padding: '20px', borderRadius: '16px' }}>
                        <h3 style={{ fontSize: '15px', marginBottom: '12px', color: '#00C9B1' }}>How the Simulator Works</h3>
                        <p style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.6 }}>
                            The Long-Term Climate Impact Simulator uses mathematical models derived from the past 10 years of urban telemetry data. Adjusting intervention parameters such as Tree Planting Scale and Green Roof Coverage instantly recalculates projected temperature reductions, hotspot elimination metrics, and carbon offsets for a 5-year outlook.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
