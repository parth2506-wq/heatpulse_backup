import ForecastChart from '../components/ForecastChart';

export default function PredictionsPage() {
    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', position: 'relative' }}>
            <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                <ForecastChart />
                
                <div style={{ marginTop: '24px', display: 'flex', gap: '20px' }}>
                    <div className="glass-3" style={{ flex: 1, padding: '20px', borderRadius: '16px' }}>
                        <h3 style={{ fontSize: '15px', marginBottom: '12px', color: '#00C9B1' }}>AI Confidence</h3>
                        <p style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.6 }}>
                            The primary prediction model exhibits a 92% confidence score for the upcoming 6-hour window based on historical trends and current sensor telemetry.
                        </p>
                    </div>
                    <div className="glass-3" style={{ flex: 1, padding: '20px', borderRadius: '16px' }}>
                        <h3 style={{ fontSize: '15px', marginBottom: '12px', color: '#CC66FF' }}>Risk Factors</h3>
                        <p style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.6 }}>
                            High solar radiation combined with low wind speeds is driving the projected sharp increase in Zone C temperatures after 14:00.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
