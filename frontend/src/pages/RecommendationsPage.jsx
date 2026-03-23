import RecommendationsPanel from '../components/RecommendationsPanel';

export default function RecommendationsPage({ globalSearchQuery = '' }) {
    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', position: 'relative' }}>
            <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '20px' }}>Active AI Recommendations</h2>
                <RecommendationsPanel globalSearchQuery={globalSearchQuery} />
                
                <div style={{ marginTop: '20px', padding: '16px', borderRadius: '12px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#ef4444', marginBottom: '4px' }}>Priority: Critical Response Needed</div>
                    <div style={{ fontSize: '13px', color: '#94a3b8' }}>
                        Zone C has maintained a critical heat index for over 48 hours. The Heat-Pulse AI strongly advises immediate implementation of the Cool Roofs Initiative to mitigate surface temperature extremes.
                    </div>
                </div>
            </div>
        </div>
    );
}
