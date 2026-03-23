const BASE_URL = 'http://localhost:8001';

async function fetchAPI(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error(`Failed to fetch ${url}:`, error);
        throw error;
    }
}

export const getCitySummary     = () => fetchAPI(`${BASE_URL}/api/city-summary`);
export const getHeatmapData     = () => fetchAPI(`${BASE_URL}/api/heatmap-data`);
export const getSensorData      = () => fetchAPI(`${BASE_URL}/api/sensor-data`);
export const getPredictions     = () => fetchAPI(`${BASE_URL}/api/predictions`);
export const getRecommendations = () => fetchAPI(`${BASE_URL}/api/recommendations`);
export const getAlerts          = () => fetchAPI(`${BASE_URL}/api/alerts`);
