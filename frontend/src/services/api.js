const BASE_URL = 'http://localhost:8001';

async function fetchAPI(url, options = {}) {
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
        },
    };

    try {
        const response = await fetch(url, { ...defaultOptions, ...options });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error(`Failed to fetch ${url}:`, error);
        throw error;
    }
}

const getSettings = () => {
    const warn = localStorage.getItem('heatpulse_settings_warn') || '35.0';
    const crit = localStorage.getItem('heatpulse_settings_crit') || '38.5';
    const city = localStorage.getItem('heatpulse_city') || 'amravati';
    return `?warn=${warn}&crit=${crit}&city=${city}`;
};

export const getCitySummary = () => fetchAPI(`${BASE_URL}/api/city-summary${getSettings()}`);
export const getHeatmapData = () => fetchAPI(`${BASE_URL}/api/heatmap-data${getSettings()}`);
export const getSensorData = () => fetchAPI(`${BASE_URL}/api/sensor-data${getSettings()}`);
export const getPredictions = () => fetchAPI(`${BASE_URL}/api/predictions${getSettings()}`);
export const getRecommendations = () => fetchAPI(`${BASE_URL}/api/recommendations${getSettings()}`);
export const getFloodStats = (city = localStorage.getItem('heatpulse_city') || 'amravati') =>
    fetchAPI(`${BASE_URL}/api/flood-stats?city=${city}`);
export const getAlerts = () => fetchAPI(`${BASE_URL}/api/alerts${getSettings()}`);
export const getZoneDetails = (zone) => fetchAPI(`${BASE_URL}/api/zone-details?zone_name=${encodeURIComponent(zone)}&city=${localStorage.getItem('heatpulse_city') || 'amravati'}`);


export const saveSettings = (settings) => fetchAPI(`${BASE_URL}/api/settings`, {
    method: 'POST',
    body: JSON.stringify(settings)
});