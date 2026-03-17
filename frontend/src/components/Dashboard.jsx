import StatCards from './StatCards';
import HeatmapPanel from './HeatmapPanel';
import SensorPanel from './SensorPanel';
import ForecastChart from './ForecastChart';
import RecommendationsPanel from './RecommendationsPanel';
import ClimateSimulator from './ClimateSimulator';
import AlertsPanel from './AlertsPanel';

export default function Dashboard() {
    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', position: 'relative' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '100%' }}>
                {/* Row 0: Stat Cards — full width */}
                <StatCards />

                {/* Row 1: Heatmap 60% + Sensor Panel 40% */}
                <div style={{ display: 'grid', gridTemplateColumns: '60fr 40fr', gap: '20px', minHeight: '320px' }}>
                    <HeatmapPanel />
                    <SensorPanel />
                </div>

                {/* Row 2: Forecast 50% + Recommendations 50% */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <ForecastChart />
                    <RecommendationsPanel />
                </div>

                {/* Row 3: Full-width Climate Simulator */}
                <ClimateSimulator />
            </div>

            {/* Fixed floating overlay */}
            <AlertsPanel />
        </div>
    );
}
