import { useState } from 'react';
import HeatmapPanel from '../components/HeatmapPanel';
import LiveMapPanel from '../components/LiveMapPanel';
import { Map, Grid3X3 } from 'lucide-react';

export default function HeatMapPage({ globalSearchQuery = '' }) {
    const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'map'

    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', position: 'relative', display: 'flex', flexDirection: 'column' }}>
            {/* View Toggle Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div>
                    <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#f8fafc', margin: 0 }}>Thermal Mapping Console</h2>
                    <div style={{ fontSize: '13px', color: '#00C9B1', marginTop: '6px', fontWeight: 500 }}>
                        {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                </div>
                
                <div style={{ display: 'flex', padding: '4px', borderRadius: '12px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <button 
                        onClick={() => setViewMode('grid')}
                        style={{
                            display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '8px', border: 'none',
                            background: viewMode === 'grid' ? '#00C9B1' : 'transparent',
                            color: viewMode === 'grid' ? '#0f172a' : '#94a3b8',
                            fontWeight: 600, fontSize: '13px', cursor: 'pointer', transition: 'all 200ms'
                        }}
                    >
                        <Grid3X3 size={16} /> Data Grid
                    </button>
                    <button 
                        onClick={() => setViewMode('map')}
                        style={{
                            display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '8px', border: 'none',
                            background: viewMode === 'map' ? '#00C9B1' : 'transparent',
                            color: viewMode === 'map' ? '#0f172a' : '#94a3b8',
                            fontWeight: 600, fontSize: '13px', cursor: 'pointer', transition: 'all 200ms'
                        }}
                    >
                        <Map size={16} /> Real Map
                    </button>
                </div>
            </div>

            <div style={{ flex: 1, minHeight: '600px', display: 'flex', flexDirection: 'column' }}>
                {viewMode === 'grid' ? <HeatmapPanel globalSearchQuery={globalSearchQuery} /> : <LiveMapPanel globalSearchQuery={globalSearchQuery} />}
            </div>
        </div>
    );
}
