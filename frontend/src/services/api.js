const BASE_URL = 'http://localhost';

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

<<<<<<< HEAD
const getSettings = () => {
    const warn = localStorage.getItem('heatpulse_settings_warn') || '35.0';
    const crit = localStorage.getItem('heatpulse_settings_crit') || '38.5';
    return `?warn=${warn}&crit=${crit}`;
};

export const getCitySummary     = () => fetchAPI(`${BASE_URL}/api/city-summary${getSettings()}`);
export const getHeatmapData     = () => fetchAPI(`${BASE_URL}/api/heatmap-data${getSettings()}`);
export const getSensorData      = () => fetchAPI(`${BASE_URL}/api/sensor-data${getSettings()}`);
export const getPredictions     = () => fetchAPI(`${BASE_URL}/api/predictions${getSettings()}`);
export const getRecommendations = () => fetchAPI(`${BASE_URL}/api/recommendations${getSettings()}`);
export const getAlerts          = () => fetchAPI(`${BASE_URL}/api/alerts${getSettings()}`);
=======
export const getCitySummary     = () => fetchAPI(`${BASE_URL}/api/city-summary`);
export const getHeatmapData     = () => fetchAPI(`${BASE_URL}/api/heatmap-data`);
export const getSensorData      = () => fetchAPI(`${BASE_URL}/api/sensor-data`);
export const getPredictions     = () => fetchAPI(`${BASE_URL}/api/predictions`);
export const getRecommendations = () => fetchAPI(`${BASE_URL}/api/recommendations`);
export const getAlerts          = () => fetchAPI(`${BASE_URL}/api/alerts`);
>>>>>>> b2a4a68a0b1230c5826eb97ecd2d3eba864b64dd
