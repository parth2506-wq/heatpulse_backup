// Simulated network latency
const DELAY = 600;

async function fetchMock(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();
        return new Promise(resolve => setTimeout(() => resolve(data), DELAY));
    } catch (error) {
        console.error(`Failed to fetch ${url}:`, error);
        throw error;
    }
}

export const getCitySummary = () => fetchMock('/api/city-summary.json');
export const getHeatmapData = () => fetchMock('/api/heatmap-data.json');
export const getSensorData = () => fetchMock('/api/sensor-data.json');
export const getPredictions = () => fetchMock('/api/predictions.json');
export const getRecommendations = () => fetchMock('/api/recommendations.json');
export const getAlerts = () => fetchMock('/api/alerts.json');
