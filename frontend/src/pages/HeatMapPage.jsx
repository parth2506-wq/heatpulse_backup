import HeatmapPanel from '../components/HeatmapPanel';

export default function HeatMapPage() {
    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', position: 'relative', display: 'flex', flexDirection: 'column' }}>
            <div style={{ flex: 1, minHeight: '600px', display: 'flex', flexDirection: 'column' }}>
                <HeatmapPanel />
            </div>
        </div>
    );
}
