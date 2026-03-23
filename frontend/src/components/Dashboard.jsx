import StatCards from './StatCards';
import HeatmapPanel from './HeatmapPanel';
import SensorPanel from './SensorPanel';
import ForecastChart from './ForecastChart';
import RecommendationsPanel from './RecommendationsPanel';
import ClimateSimulator from './ClimateSimulator';
import AlertsPanel from './AlertsPanel';
import { Download, CheckCircle, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { getCitySummary, getSensorData, getAlerts, getRecommendations } from '../services/api';
import exportPdfReport from '../utils/exportPdfReport';

export default function Dashboard({ globalSearchQuery = '' }) {
    const [isExporting, setIsExporting] = useState(false);
    const [showToast, setShowToast] = useState(false);

    const handleExport = async () => {
        setIsExporting(true);
        try {
            const [summary, zones, alerts, recommendations] = await Promise.all([
                getCitySummary(),
                getSensorData(),
                getAlerts(),
                getRecommendations()
            ]);

            await exportPdfReport({
                generatedAt: new Date(),
                cityAvgTemp: summary.avgTemp,
                tempDelta: summary.avgTempDelta,
                activeHotspots: summary.activeHotspots,
                sensorsOnline: { online: summary.sensorsOnline, total: summary.sensorsTotal },
                heatRiskScore: summary.heatRiskScore,
                zones,
                alerts,
                recommendations
            });

            setShowToast(true);
            setTimeout(() => setShowToast(false), 3000);
        } catch (err) {
            console.error("PDF export failed:", err);
            alert("Failed to generate PDF. Please try again.");
        } finally {
            setIsExporting(false);
        }
    };
    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Executive Overview</h2>
                <button 
                    onClick={handleExport}
                    disabled={isExporting}
                    className="glass-teal card-hover"
                    style={{ 
                        display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', 
                        borderRadius: '8px', border: '1px solid #00C9B1', background: 'rgba(0,201,177,0.1)',
                        color: '#00C9B1', fontWeight: 600, fontSize: '13px', cursor: isExporting ? 'wait' : 'pointer',
                        transition: 'all 200ms', opacity: isExporting ? 0.7 : 1
                    }}
                >
                    {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                    {isExporting ? 'Generating PDF...' : 'Export PDF Report'}
                </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '100%' }}>
                {/* Row 0: Stat Cards — full width */}
                <StatCards />

                {/* Row 1: Heatmap 60% + Sensor Panel 40% */}
                <div style={{ display: 'grid', gridTemplateColumns: '60fr 40fr', gap: '20px', minHeight: '320px' }}>
                    <HeatmapPanel />
                    <SensorPanel globalSearchQuery={globalSearchQuery} />
                </div>

                {/* Row 2: Forecast 50% + Recommendations 50% */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <ForecastChart />
                    <RecommendationsPanel globalSearchQuery={globalSearchQuery} />
                </div>

                {/* Row 3: Full-width Climate Simulator */}
                <ClimateSimulator />
            </div>

            {/* Fixed floating overlay */}
            <AlertsPanel globalSearchQuery={globalSearchQuery} />

            {/* Toast Notification */}
            {showToast && (
                <div style={{
                    position: 'fixed', bottom: '32px', right: '32px', zIndex: 9999,
                    background: 'rgba(10,15,30,0.95)', backdropFilter: 'blur(12px)', border: '1px solid rgba(0,201,177,0.3)',
                    padding: '16px 24px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '14px',
                    boxShadow: '0 20px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(0,201,177,0.1)',
                }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(0,201,177,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <CheckCircle size={20} style={{ color: '#00C9B1' }} />
                    </div>
                    <div>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#f8fafc', marginBottom: '2px' }}>Export Complete</div>
                        <div style={{ fontSize: '12px', color: '#94a3b8' }}>city_telemetry_report.pdf saved securely.</div>
                    </div>
                </div>
            )}
        </div>
    );
}
