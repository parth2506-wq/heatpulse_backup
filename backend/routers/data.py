from fastapi import APIRouter

router = APIRouter(prefix="/api")


@router.get("/city-summary")
def get_city_summary():
    return {
        "avgTemp": 31.4,
        "avgTempDelta": 1.2,
        "activeHotspots": 4,
        "hotspotsDelta": 1,
        "sensorsOnline": 12,
        "sensorsTotal": 12,
        "heatRiskScore": 78,
    }


@router.get("/sensor-data")
def get_sensor_data():
    return [
        {"id": "A", "temp": 21.3, "status": "NORMAL",  "humidity": 55, "lux": 210, "surface": 28, "risk": 18},
        {"id": "B", "temp": 34.2, "status": "HOTSPOT", "humidity": 38, "lux": 780, "surface": 44, "risk": 71},
        {"id": "C", "temp": 38.4, "status": "HOTSPOT", "humidity": 32, "lux": 920, "surface": 52, "risk": 92},
        {"id": "D", "temp": 27.8, "status": "NORMAL",  "humidity": 48, "lux": 440, "surface": 34, "risk": 35},
        {"id": "E", "temp": 29.1, "status": "NORMAL",  "humidity": 45, "lux": 510, "surface": 36, "risk": 42},
        {"id": "F", "temp": 36.1, "status": "HOTSPOT", "humidity": 35, "lux": 850, "surface": 48, "risk": 82},
        {"id": "G", "temp": 25.4, "status": "NORMAL",  "humidity": 50, "lux": 320, "surface": 31, "risk": 28},
        {"id": "H", "temp": 31.5, "status": "WARNING", "humidity": 42, "lux": 620, "surface": 40, "risk": 58},
    ]


@router.get("/heatmap-data")
def get_heatmap_data():
    return {
        "hotspots": [
            {"zone": "Zone C", "coords": [[13,7],[13,8],[14,7],[14,8]], "intensity": "red"},
            {"zone": "Zone F", "coords": [[17,11],[17,12],[18,11],[18,12]], "intensity": "orange"},
            {"zone": "Zone B", "coords": [[6,16],[7,16]], "intensity": "amber"},
        ],
        "coolZones": [
            {"zone": "Zone A", "coords": [[1,1],[1,2],[2,1],[2,2],[3,1],[3,2]], "intensity": "blue"},
        ],
        "water": [
            {"coords": [[1,13],[2,13],[3,13],[1,14],[2,14],[3,14]], "intensity": "blue-teal"},
        ],
    }


@router.get("/alerts")
def get_alerts():
    return [
        {
            "id": 1, "zone": "Zone C", "severity": "CRITICAL",
            "details": "38.4°C · Surf 52°C", "time": "2 minutes ago",
            "color": "#ef4444", "badgeBg": "rgba(239,68,68,0.2)",
            "cardClass": "glass-red", "ping": True,
        },
        {
            "id": 2, "zone": "Zone F", "severity": "WARNING",
            "details": "36.1°C · Risk 82/100", "time": "5 minutes ago",
            "color": "#f97316", "badgeBg": "rgba(249,115,22,0.18)",
            "cardClass": "glass-3",
        },
        {
            "id": 3, "zone": "Zone B", "severity": "WATCH",
            "details": "34.2°C · Rising trend", "time": "12 minutes ago",
            "color": "#f59e0b", "badgeBg": "rgba(245,158,11,0.15)",
            "cardClass": "glass-3",
        },
    ]


@router.get("/predictions")
def get_predictions():
    return {
        "labels": ["Now", "+1h", "+2h", "+3h", "+4h", "+5h"],
        "series": [
            {"name": "Zone C",    "data": [38.4, 39.1, 39.8, 40.2, 39.5, 38.0], "color": "#ef4444"},
            {"name": "Zone A",    "data": [21.3, 21.8, 22.5, 23.1, 22.8, 21.5], "color": "#00C9B1"},
            {"name": "City Avg",  "data": [31.4, 32.0, 32.8, 33.5, 33.1, 32.2], "color": "#94a3b8"},
        ],
    }


@router.get("/recommendations")
def get_recommendations():
    return [
        {"id": 1, "title": "Cool Roofs Initiative",  "desc": "High albedo coating for 120 buildings.", "priority": "CRITICAL", "badgeBg": "rgba(239,68,68,0.2)",    "color": "#ef4444", "icon": "Sun"},
        {"id": 2, "title": "Plant 500 Trees",        "desc": "Focus on main arteries and parks.",      "priority": "HIGH",     "badgeBg": "rgba(249,115,22,0.18)",  "color": "#f97316", "icon": "TreeDeciduous"},
        {"id": 3, "title": "Shade Infrastructure",   "desc": "Install canopies over 5 bus stops.",     "priority": "MEDIUM",   "badgeBg": "rgba(245,158,11,0.15)",  "color": "#f59e0b", "icon": "Umbrella"},
        {"id": 4, "title": "Green Roof Subsidies",   "desc": "For commercial buildings > 10k sqft.",   "priority": "LOW",      "badgeBg": "rgba(0,201,177,0.15)",   "color": "#00C9B1", "icon": "Droplets"},
    ]
