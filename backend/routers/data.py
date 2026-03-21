from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
from database import get_db
import crud
import schemas
import random
from datetime import datetime, timedelta
import math
import sys
import os

# Add ml to path
sys.path.append(os.path.join(os.path.dirname(__file__), ".."))
from ml import engine as ml_engine

router = APIRouter(prefix="/api")

API_KEY = "heatpulse_secret_2026"

def verify_api_key(x_api_key: str = Header(...)):
    if x_api_key != API_KEY:
        raise HTTPException(status_code=403, detail="Invalid API Key")
    return x_api_key

@router.post("/seed")
def seed_database(db: Session = Depends(get_db)):
    # Check if we already seeded to prevent duplication
    if crud.get_sensor_zones(db):
        return {"message": "Database already seeded."}

    # 1. City Summary
    crud.create_city_summary(db, schemas.CitySummaryBase(
        avg_temp=31.4, avg_temp_delta=1.2, active_hotspots=4, hotspots_delta=1,
        sensors_online=12, sensors_total=12, heat_risk_score=78
    ))

    # 2. Sensor Zones
    sensors = [
        {"lat": 20.9320, "lng": 77.7523, "temp": 21.3, "status": "NORMAL",  "humidity": 55, "lux": 210, "surface": 28, "risk": 18},
        {"lat": 20.9400, "lng": 77.7600, "temp": 34.2, "status": "HOTSPOT", "humidity": 38, "lux": 780, "surface": 44, "risk": 71},
        {"lat": 20.9500, "lng": 77.7400, "temp": 38.4, "status": "HOTSPOT", "humidity": 32, "lux": 920, "surface": 52, "risk": 92},
        {"lat": 20.9200, "lng": 77.7700, "temp": 27.8, "status": "NORMAL",  "humidity": 48, "lux": 440, "surface": 34, "risk": 35},
        {"lat": 20.9100, "lng": 77.7400, "temp": 29.1, "status": "NORMAL",  "humidity": 45, "lux": 510, "surface": 36, "risk": 42},
        {"lat": 20.9600, "lng": 77.7500, "temp": 36.1, "status": "HOTSPOT", "humidity": 35, "lux": 850, "surface": 48, "risk": 82},
        {"lat": 20.9300, "lng": 77.7300, "temp": 25.4, "status": "NORMAL",  "humidity": 50, "lux": 320, "surface": 31, "risk": 28},
        {"lat": 20.9400, "lng": 77.7800, "temp": 31.5, "status": "WARNING", "humidity": 42, "lux": 620, "surface": 40, "risk": 58},
    ]
    for s in sensors:
        crud.create_sensor_zone(db, schemas.SensorZoneBase(**s))

    # 3. Alerts
    alerts = [
        {"zone": "Zone 3", "severity": "CRITICAL", "details": "38.4°C · Surf 52°C", "time": "2 minutes ago"},
        {"zone": "Zone 6", "severity": "WARNING", "details": "36.1°C · Risk 82/100", "time": "5 minutes ago"},
        {"zone": "Zone 2", "severity": "WATCH", "details": "34.2°C · Rising trend", "time": "12 minutes ago"},
    ]
    for a in alerts:
        crud.create_alert(db, schemas.AlertBase(**a))

    # 4. Recommendations
    recs = [
        {"title": "Cool Roofs Initiative",  "desc": "High albedo coating for 120 buildings.", "priority": "CRITICAL", "icon": "Sun"},
        {"title": "Plant 500 Trees",        "desc": "Focus on main arteries and parks.",      "priority": "HIGH",     "icon": "TreeDeciduous"},
        {"title": "Shade Infrastructure",   "desc": "Install canopies over 5 bus stops.",     "priority": "MEDIUM",   "icon": "Umbrella"},
        {"title": "Green Roof Subsidies",   "desc": "For commercial buildings > 10k sqft.",   "priority": "LOW",      "icon": "Droplets"},
    ]
    for r in recs:
        crud.create_recommendation(db, schemas.RecommendationBase(**r))

    return {"message": "Database seeded successfully."}

@router.post("/seed-history")
def seed_history(db: Session = Depends(get_db)):
    zones = crud.get_sensor_zones(db)
    if not zones:
        raise HTTPException(status_code=400, detail="Seed the zones first!")
    
    # Generate 14 days of hourly data for each zone (336 readings per zone)
    now = datetime.utcnow()
    readings_added = 0
    
    for zone in zones:
        base_temp = zone.temp
        for h in range(336):
            time_offset = now - timedelta(hours=h)
            # Add some seasonality (cycle peaking at 2 PM)
            hour_factor = math.sin(math.pi * (time_offset.hour - 6) / 12) 
            
            temp = base_temp + (random.random() * 2) - 1 + (max(0, hour_factor) * 8)
            hum = zone.humidity + (random.random() * 10) - 5 - (max(0, hour_factor) * 15)
            lux = zone.lux + (random.random() * 200) - 100 if 6 < time_offset.hour < 18 else 10
            surf = zone.surface + (random.random() * 5) - 2.5 + (max(0, hour_factor) * 12)

            crud.create_sensor_reading(db, schemas.SensorReadingBase(
                zone_id=zone.id,
                temp=round(temp, 1),
                humidity=round(max(10, hum), 1),
                lux=round(max(0, lux), 1),
                surface_temp=round(surf, 1),
                recorded_at=time_offset
            ))
            readings_added += 1
            
    return {"message": f"Added {readings_added} historical readings."}

@router.post("/train")
def train_model(db: Session = Depends(get_db), api_key: str = Depends(verify_api_key)):
    success, message = ml_engine.train_model(db)
    if not success:
        raise HTTPException(status_code=400, detail=message)
    return {"message": message}

@router.get("/city-summary")
def get_city_summary(db: Session = Depends(get_db)):
    summary = crud.get_city_summary(db)
    if not summary:
        raise HTTPException(status_code=404, detail="Summary not found")
    
    return {
        "id": summary.id,
        "avgTemp": summary.avg_temp,
        "avgTempDelta": summary.avg_temp_delta,
        "activeHotspots": summary.active_hotspots,
        "hotspotsDelta": summary.hotspots_delta,
        "sensorsOnline": summary.sensors_online,
        "sensorsTotal": summary.sensors_total,
        "heatRiskScore": summary.heat_risk_score,
        "last_updated": summary.last_updated
    }

@router.get("/sensor-data")
def get_sensor_data(db: Session = Depends(get_db)):
    zones = crud.get_sensor_zones(db)
    return [
        {
            "id": z.id,
            "lat": z.lat,
            "lng": z.lng,
            "temp": z.temp,
            "humidity": z.humidity,
            "lux": z.lux,
            "surface": z.surface,
            "risk": z.risk,
            "status": z.status
        } for z in zones
    ]

@router.get("/alerts")
def get_alerts(db: Session = Depends(get_db)):
    alerts = crud.get_alerts(db)
    return [
        {
            "id": a.id,
            "zone": a.zone,
            "severity": a.severity,
            "details": a.details,
            "time": a.time,
            "color": "#ef4444" if a.severity == "CRITICAL" else "#f97316" if a.severity == "WARNING" else "#f59e0b",
            "badgeBg": "rgba(239,68,68,0.2)" if a.severity == "CRITICAL" else "rgba(249,115,22,0.18)" if a.severity == "WARNING" else "rgba(245,158,11,0.15)",
            "cardClass": "glass-red" if a.severity == "CRITICAL" else "glass-3",
            "ping": a.severity == "CRITICAL"
        } for a in alerts
    ]

@router.get("/recommendations")
def get_recommendations(db: Session = Depends(get_db)):
    recs = crud.get_recommendations(db)
    return [
        {
            "id": r.id, 
            "title": r.title, 
            "priority": r.priority, 
            "desc": r.desc, 
            "icon": r.icon,
            "badgeBg": "rgba(239,68,68,0.2)" if r.priority == "CRITICAL" else "rgba(249,115,22,0.18)" if r.priority == "HIGH" else "rgba(245,158,11,0.15)" if r.priority == "MEDIUM" else "rgba(0,201,177,0.15)",
            "color": "#ef4444" if r.priority == "CRITICAL" else "#f97316" if r.priority == "HIGH" else "#f59e0b" if r.priority == "MEDIUM" else "#00C9B1"
        } for r in recs
    ]

@router.get("/heatmap-data")
def get_heatmap_data():
    return {
        "hotspots": [
            {"zone": "Zone 3", "coords": [[13,7],[13,8],[14,7],[14,8]], "intensity": "red"},
            {"zone": "Zone 6", "coords": [[17,11],[17,12],[18,11],[18,12]], "intensity": "orange"},
            {"zone": "Zone 2", "coords": [[6,16],[7,16]], "intensity": "amber"},
        ],
        "coolZones": [
            {"zone": "Zone 1", "coords": [[1,1],[1,2],[2,1],[2,2],[3,1],[3,2]], "intensity": "blue"},
        ],
        "water": [
            {"coords": [[1,13],[2,13],[3,13],[1,14],[2,14],[3,14]], "intensity": "blue-teal"},
        ],
    }

@router.get("/predictions")
def get_predictions(db: Session = Depends(get_db)):
    zones = crud.get_sensor_zones(db)
    if not zones:
        return {"labels": ["Now", "+1h", "+2h", "+3h", "+4h", "+5h"], "series": []}

    # Focus on Zone 3 (Hotspot) and Zone 1 (Cool) as per PRD demo
    zone_3 = next((z for z in zones if z.id == 3), zones[0])
    zone_1 = next((z for z in zones if z.id == 1), zones[-1])

    # Get dynamic forecasts from ML engine
    forecast_3 = ml_engine.predict_forecast(zone_3.id, zone_3.temp, zone_3.humidity, zone_3.lux, zone_3.surface)
    forecast_1 = ml_engine.predict_forecast(zone_1.id, zone_1.temp, zone_1.humidity, zone_1.lux, zone_1.surface)
    
    # Calculate city avg forecast based on current trends
    avg_temp = 31.4
    forecast_avg = [round(avg_temp + (i * 0.4), 1) for i in range(1, 7)]

    return {
        "labels": ["Now", "+1h", "+2h", "+3h", "+4h", "+5h"],
        "series": [
            {"name": f"Zone {zone_3.id} (Hotspot)", "data": [zone_3.temp] + forecast_3[:5], "color": "#ef4444"},
            {"name": f"Zone {zone_1.id} (Cool)",    "data": [zone_1.temp] + forecast_1[:5], "color": "#00C9B1"},
            {"name": "City Avg",  "data": [avg_temp] + forecast_avg[:5], "color": "#94a3b8"},
        ],
    }

@router.post("/simulate")
def run_simulation(scenario: dict, api_key: str = Depends(verify_api_key)):
    # scenario = {"trees": 1000, "roofs_pct": 20}
    trees = scenario.get("trees", 1000)
    roofs = scenario.get("roofs_pct", 20)
    
    # Simple linear climate model as per PRD implementation plan
    # Base cooling logic: 1000 trees = -0.8C, 10% roofs = -0.4C
    cooling_factor = (trees * 0.0008) + (roofs * 0.04)
    
    base_avg = 31.4
    years = [1, 2, 3, 5, 10]
    projection = []
    
    for y in years:
        # Hotter over time (baseline drift +1.4C / 5yr) minus the cooling effect over time (trees grow)
        baseline_drift = (y / 5.0) * 1.4
        realized_cooling = cooling_factor * (min(1, y / 5.0)) # Trees take 5 years to hit max impact
        
        temp = base_avg + baseline_drift - realized_cooling
        hotspot_pct = max(0, 15 - (realized_cooling * 10))
        
        projection.append({
            "year": f"Year {y}",
            "temp": round(temp, 1),
            "hotspot_pct": round(hotspot_pct, 1)
        })
        
    summary = f"Planting {trees} trees and increasing green roofs by {roofs}% could reduce city temperatures by {round(realized_cooling, 1)}°C by Year 10."
    
    return {
        "projection": projection,
        "summary": summary
    }
