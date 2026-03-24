# backend/main.py
# ─────────────────────────────────────────────────────────────────
# Heat-Pulse AI — Amravati, Maharashtra
# Rewritten so every JSON key exactly matches what each
# React component destructures.  No more `undefined`.
#
# Key-mapping audit (frontend variable → backend key):
#
# StatCards.jsx         (GET /api/city-summary)
#   data.avgTemp            ← avgTemp
#   data.avgTempDelta       ← avgTempDelta
#   data.activeHotspots     ← activeHotspots
#   data.hotspotsDelta      ← hotspotsDelta
#   data.sensorsOnline      ← sensorsOnline
#   data.sensorsTotal       ← sensorsTotal
#   data.heatRiskScore      ← heatRiskScore
#
# SensorPanel.jsx       (GET /api/sensor-data)  → plain array
#   sensor.id               ← id          ("A", "B", … "H")
#   sensor.temp             ← temp
#   sensor.status           ← status      ("NORMAL"/"HOTSPOT"/"WARNING")
#   sensor.humidity         ← humidity
#   sensor.lux              ← lux
#   sensor.surface          ← surface
#   sensor.risk             ← risk        (0-100 int)
#
# AlertsPanel.jsx &
# AlertsPage.jsx        (GET /api/alerts)  → plain array
#   a.id                    ← id
#   a.zone                  ← zone
#   a.severity              ← severity    ("CRITICAL"/"WARNING"/"WATCH")
#   a.details               ← details
#   a.time                  ← time        (human-readable string)
#   a.color                 ← color       (hex)
#   a.badgeBg               ← badgeBg     (rgba string)
#   a.cardClass             ← cardClass   ("glass-red"/"glass-3")
#   a.ping                  ← ping        (bool, optional)
#
# ForecastChart.jsx     (GET /api/predictions)  → single object
#   predData.labels         ← labels      (["Now","+1h",…])
#   predData.series         ← series      ([{name,data:[],color}])
#
# RecommendationsPanel.jsx
# (GET /api/recommendations)  → plain array
#   rec.id                  ← id
#   rec.title               ← title
#   rec.desc                ← desc
#   rec.priority            ← priority    ("CRITICAL"/"HIGH"/"MEDIUM"/"LOW")
#   rec.badgeBg             ← badgeBg
#   rec.color               ← color
#   rec.icon                ← icon        (Lucide name string)
#
# ClimateSimulator.jsx  — fully client-side, no API call needed
# HeatmapPanel.jsx      — fully client-side, no API call needed
# ─────────────────────────────────────────────────────────────────

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))

from fastapi import FastAPI, Depends, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from apscheduler.schedulers.background import BackgroundScheduler
import numpy as np
import joblib
import pandas as pd
from datetime import datetime, timedelta
from typing import Optional

from database import get_db, SensorReading, Zone, SessionLocal
from data_pipeline.open_meteo import (
    fetch_all_zones_current, AMRAVATI_ZONES, MUMBAI_ZONES, get_city_zones
)

import threading
import requests as _requests

# ── Runtime-mutable threshold store ─────────────────────────────────
_threshold_lock = threading.Lock()
_thresholds = {
    "warn": 35.0,
    "crit": 38.5,
}

def get_thresholds() -> dict:
    with _threshold_lock:
        return dict(_thresholds)

def set_thresholds(warn: float, crit: float):
    with _threshold_lock:
        _thresholds["warn"] = warn
        _thresholds["crit"] = crit
from data_pipeline.modis_lst        import get_lst_for_training
from data_pipeline.ndvi             import get_ndvi
from data_pipeline.osm_buildings    import get_morphology
from data_pipeline.synthetic_sensors import (
    generate_sensor_reading, calculate_heat_risk
)
from data_pipeline.feature_builder  import build_prediction_features
from data_pipeline.flood_features    import compute_cpi, compute_runoff_risk


# ── App & CORS ────────────────────────────────────────────────────
app = FastAPI(
    title="Heat-Pulse AI",
    description="Urban Heat Intelligence Platform — Amravati, Maharashtra",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",    # Vite dev server
        "http://127.0.0.1:5173",
        "http://localhost:5174",    # Secondary Vite port
        "http://127.0.0.1:5174",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── API router — all routes live under /api ───────────────────────
router = APIRouter(prefix="/api")


# ── ML model ──────────────────────────────────────────────────────
ML_DIR = Path(__file__).parent / "ml"
try:
    model        = joblib.load(ML_DIR / "model.pkl")
    encoder      = joblib.load(ML_DIR / "label_encoder.pkl")
    MODEL_LOADED = True
    print("✓ ML model loaded")
except Exception as e:
    MODEL_LOADED = False
    model = encoder = None
    print(f"✗ Model not loaded ({e}) — run ml/train.py first")


# ── Static satellite / morphology layers ─────────────────────────
print("Loading Amravati static data layers…")
LST_MAP  = get_lst_for_training().set_index("zone_name")["lst_celsius"].to_dict()
NDVI_MAP = get_ndvi().set_index("zone_name")["ndvi"].to_dict()
MORPH_DF = get_morphology().set_index("zone_name")

# Amravati UHI detection threshold (°C above city average)
# This is now used only for descriptive UHI intensity fields,
# not for triggering HOTSPOT status (which is now absolute).
HOTSPOT_THRESHOLD = 2.5

# ── ROBUST HOTSPOT DETECTION ──────────────────────────────────────
RURAL_REF_LAT = 20.862
RURAL_REF_LNG = 77.752
_rural_cache = {"temp": None, "at": None}

def get_rural_temp() -> float:
    now = datetime.utcnow()
    if (
        _rural_cache["temp"] is not None
        and _rural_cache["at"] is not None
        and (now - _rural_cache["at"]).seconds < 600
    ):
        return _rural_cache["temp"]
    try:
        r = _requests.get(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude":  RURAL_REF_LAT,
                "longitude": RURAL_REF_LNG,
                "current":   ["temperature_2m"],
                "timezone":  "Asia/Kolkata",
            },
            timeout=6,
        )
        temp = r.json()["current"]["temperature_2m"]
        _rural_cache["temp"] = float(temp)
        _rural_cache["at"]   = now
        return float(temp)
    except Exception:
        return 32.0

def classify_zone_robust(air_temp: float) -> tuple[str, bool]:
    t = get_thresholds()
    if air_temp >= t["crit"]:
        return "HOTSPOT", True
    if air_temp >= t["warn"]:
        return "WARNING", False
    return "NORMAL", False

def classify_reading(air_temp: float) -> tuple[float, str, bool]:
    rural_temp = get_rural_temp()
    uhi        = air_temp - rural_temp
    status, is_hotspot = classify_zone_robust(air_temp)
    return uhi, status, is_hotspot

# Map full zone names → single-letter IDs that the frontend uses
# SensorPanel renders "Zone {sensor.id}", so id must be the letter.
ZONE_ID_MAP = {
    "Zone A — Rajapeth":       "A",
    "Zone B — Badnera":        "B",
    "Zone C — Jaistambh":      "C",
    "Zone D — MIDC":           "D",
    "Zone E — Panchavati":      "E",
    "Zone F — University":     "F",
    "Zone G — Navasari":       "G",
    "Zone H — Dastur Nagar":   "H",
}

# Reverse map: letter → full name (for looking up DB rows)
ZONE_NAME_MAP = {v: k for k, v in ZONE_ID_MAP.items()}

# Short display names shown in alerts ("Zone C", "Zone F", …)
def short_name(full_name: str) -> str:
    if " — " in full_name:
        return full_name.replace(" — ", " - ")
    return full_name


# ── Helpers ───────────────────────────────────────────────────────

def get_city_avg(db: Session, city: str = "amravati") -> float:
    """
    City average should be the mean of the COOLER zones only,
    or better: use the rural reference temperature from Open-Meteo
    as the baseline for UHI calculation.
    
    For hotspot detection:
    hotspot = zone_temp > city_avg + 2.5
    
    If city_avg is already inflated by hotspots, nothing triggers.
    """
    zones = get_city_zones(city)
    rows = (
        db.query(SensorReading)
        .filter(SensorReading.zone_name.in_(zones.keys()))
        .order_by(SensorReading.recorded_at.desc())
        .limit(len(zones))
        .all()
    )
    if not rows:
        return 34.0

    temps = [r.temperature for r in rows]
    
    # Use median instead of mean — more robust against outlier hotspots
    # pushing the average up and masking the UHI signal
    return float(np.median(temps))




def heat_risk_score(city_avg: float) -> int:
    """0-100 score calibrated to Vidarbha range 28-48 °C."""
    return int(np.clip((city_avg - 28) / 20 * 100, 0, 100))


def zone_status(temp: float, city_avg: float) -> str:
    delta = temp - city_avg
    if delta > HOTSPOT_THRESHOLD:
        return "HOTSPOT"
    elif delta > 1.0:
        return "WARNING"
    return "NORMAL"


def relative_time(dt: datetime) -> str:
    diff = datetime.utcnow() - dt
    mins = int(diff.total_seconds() / 60)
    if mins < 1:
        return "just now"
    if mins == 1:
        return "1 minute ago"
    if mins < 60:
        return f"{mins} minutes ago"
    hrs = mins // 60
    return f"{hrs} hour{'s' if hrs > 1 else ''} ago"


def alert_style(severity: str) -> dict:
    """
    Returns the color, badgeBg, cardClass, and ping fields
    that AlertsPanel / AlertsPage destructure directly.
    """
    if severity == "CRITICAL":
        return {
            "color":     "#eab308",
            "badgeBg":   "rgba(234,179,8,0.2)",
            "cardClass": "glass-yellow",
            "ping":      True,
        }
    if severity == "WARNING":
        return {
            "color":     "#f97316",
            "badgeBg":   "rgba(249,115,22,0.18)",
            "cardClass": "glass-orange",
            "ping":      False,
        }
    # WATCH
    return {
        "color":     "#00C9B1",
        "badgeBg":   "rgba(0,201,177,0.15)",
        "cardClass": "glass-teal",
        "ping":      False,
    }


# ── Background ingestion ──────────────────────────────────────────

def ingest_live_data():
    db = SessionLocal()
    try:
        print(f"[{datetime.now().strftime('%H:%M:%S')}] Ingesting…")
        for city in ["amravati", "mumbai"]:
            weather  = fetch_all_zones_current(city)
            city_avg = get_city_avg(db, city)
            zones_dict = get_city_zones(city)

            for w in weather:
                zone = w["zone_name"]
                lst  = LST_MAP.get(zone,  38.0)
                ndvi = NDVI_MAP.get(zone,  0.10)
                hour = datetime.now().hour

                rd   = generate_sensor_reading(zone, lst, ndvi, hour, w)
                risk = float(calculate_heat_risk(pd.DataFrame([rd])).iloc[0])
                
                uhi, status, hotspot = classify_reading(rd["temperature"])

                # --- Advanced Localized Cloudburst Probability (CPI) ---
                base_cpi = compute_cpi(
                    temp          = rd["temperature"],
                    humidity      = rd["humidity"],
                    uhi_intensity = uhi,
                    wind_speed    = rd["wind_speed"],
                    hour          = hour,
                    cloud_cover   = rd["cloud_cover"],
                    cape          = rd["cape"],
                    lifted_index  = rd["lifted_index"],
                    precipitation = rd["precipitation"],
                )
                
                # --- Advanced Flood / Runoff Risk ---
                imp_frac = 0.55
                ndvi_val = rd["ndvi"]
                if zone in MORPH_DF.index:
                    imp_frac = float(MORPH_DF.loc[zone, "impervious_fraction"])
                
                f_risk = compute_runoff_risk(
                    impervious_fraction = imp_frac,
                    green_fraction      = 1.0 - imp_frac, # Simplified proxy
                    ndvi                = ndvi_val,
                    precipitation       = rd["precipitation"],
                    uhi_intensity       = uhi,
                )

                # Persist a SensorReading row for historical data
                coords = zones_dict.get(zone, {})
                db.add(SensorReading(
                    zone_name     = zone,
                    temperature   = rd["temperature"],
                    humidity      = rd["humidity"],
                    light         = rd["light"],
                    surface_temp  = rd["surface_temp"],
                    heat_risk     = risk,
                    ohi_intensity = uhi,
                    is_hotspot    = hotspot,
                    cpi_score     = round(base_cpi, 1),
                    flood_risk    = f_risk,
                    lat           = coords.get("lat"),
                    lng           = coords.get("lng"),
                ))

                zr = db.query(Zone).filter(Zone.name == zone).first()
                if zr:
                    zr.avg_temp       = rd["temperature"]
                    zr.uhi_intensity  = uhi
                    zr.is_hotspot     = hotspot
                    zr.classification = status.lower()
                    zr.cpi_score      = round(base_cpi, 1)
                    zr.flood_risk     = f_risk
                    zr.updated_at     = datetime.utcnow()


        db.commit()
        print(f"  ✓ Background ingestion complete")
    except Exception as e:
        print(f"  ✗ {e}")
        db.rollback()
    finally:
        db.close()


def seed_zones():
    db = SessionLocal()
    try:
        # Mumbai zone morphology (hand-calibrated)
        MUMBAI_MORPH = {
            "BORI": {"imp": 0.45, "bcr": 0.35, "green": 0.30},
            "POWA": {"imp": 0.35, "bcr": 0.25, "green": 0.50},
            "ANDR": {"imp": 0.85, "bcr": 0.65, "green": 0.05},
            "KURL": {"imp": 0.90, "bcr": 0.70, "green": 0.02},
            "BNDR": {"imp": 0.75, "bcr": 0.55, "green": 0.10},
            "DADR": {"imp": 0.92, "bcr": 0.72, "green": 0.01},
            "WRLI": {"imp": 0.88, "bcr": 0.68, "green": 0.02},
            "CLBA": {"imp": 0.80, "bcr": 0.60, "green": 0.05},
        }

        if db.query(Zone).count() == 0:
            print("Seeding zones for Amravati and Mumbai...")
            for city in ["amravati", "mumbai"]:
                zones = get_city_zones(city)
                for name, coords in zones.items():
                    # Amravati morphology from CSV
                    if city == "amravati":
                        bcr = float(MORPH_DF.loc[name, "building_coverage"]) if name in MORPH_DF.index else 0.4
                        imp = float(MORPH_DF.loc[name, "impervious_fraction"]) if name in MORPH_DF.index else 0.55
                        grn = float(MORPH_DF.loc[name, "green_fraction"]) if name in MORPH_DF.index else 0.1
                    else:
                        # Mumbai morphology from local dict
                        m = MUMBAI_MORPH.get(name, {"imp": 0.5, "bcr": 0.4, "green": 0.1})
                        bcr, imp, grn = m["bcr"], m["imp"], m["green"]

                    db.add(Zone(
                        name                = name,
                        lat                 = coords["lat"],
                        lng                 = coords["lng"],
                        building_coverage   = bcr,
                        impervious_fraction = imp,
                        green_fraction      = grn,
                        ndvi                = NDVI_MAP.get(name,  0.1),
                        lst_celsius         = LST_MAP.get(name,  38.0)
                    ))
            db.commit()
            print("  ✓ Zones seeded successfully")
    except Exception as e:
        print(f"  ✗ Seed failed: {e}")
        db.rollback()
    finally:
        db.close()



# ── Scheduler ─────────────────────────────────────────────────────
scheduler = BackgroundScheduler()
scheduler.add_job(ingest_live_data, "interval", seconds=300, id="ingest")
scheduler.start()


@app.on_event("startup")
async def startup():
    seed_zones()
    # Run first ingestion in a thread so we don't block app startup
    threading.Thread(target=ingest_live_data, daemon=True).start()
    print("✓ Heat-Pulse AI — Amravati — port 8001")


# ══════════════════════════════════════════════════════════════════
#  /api/health
# ══════════════════════════════════════════════════════════════════
@router.get("/health")
def health():
    return {
        "status":    "ok",
        "city":      "Amravati, Maharashtra",
        "model":     MODEL_LOADED,
        "zones":     len(AMRAVATI_ZONES),
        "timestamp": datetime.utcnow().isoformat(),
    }


# ══════════════════════════════════════════════════════════════════
#  /api/city-summary
#  Consumed by: StatCards.jsx
#  Required keys: avgTemp, avgTempDelta, activeHotspots,
#                 hotspotsDelta, sensorsOnline, sensorsTotal,
#                 heatRiskScore
# ══════════════════════════════════════════════════════════════════
@router.get("/city-summary")
def city_summary(city: str = "amravati", db: Session = Depends(get_db)):
    t = get_thresholds()
    zones = get_city_zones(city)

    # Latest reading per zone (most recent 8 rows ordered by time desc)
    latest_rows = (
        db.query(SensorReading)
        .filter(SensorReading.zone_name.in_(zones.keys()))
        .order_by(SensorReading.recorded_at.desc())
        .limit(len(zones) * 2)   # grab extra, dedupe below

        .all()
    )

    # Deduplicate to one reading per zone (the most recent)
    seen_zones = {}
    for row in latest_rows:
        if row.zone_name not in seen_zones:
            seen_zones[row.zone_name] = row
    zone_readings = list(seen_zones.values())

    if not zone_readings:
        return {
            "avgTemp":          34.0,
            "avgTempDelta":     0.0,
            "activeHotspots":   0,
            "hotspotsDelta":    0,
            "sensorsOnline":    len(zones),
            "sensorsTotal":     len(zones),
            "heatRiskScore":    50,
            "hotspotThreshold": t["crit"],
            "warnThreshold":    t["warn"],
        }

    temps        = [r.temperature for r in zone_readings]
    city_avg     = round(float(np.mean(temps)), 1)

    # Re-classify every zone against current thresholds
    active_hotspots = sum(
        1 for r in zone_readings
        if classify_zone_robust(r.temperature)[1]   # is_hotspot
    )

    # Delta vs 1 hour ago
    one_hour_ago = datetime.utcnow() - timedelta(hours=1)
    prev_rows = (
        db.query(SensorReading)
        .filter(SensorReading.zone_name.in_(zones.keys()))
        .filter(SensorReading.recorded_at <= one_hour_ago)
        .order_by(SensorReading.recorded_at.desc())
        .limit(len(zones) * 2)

        .all()
    )
    seen_prev = {}
    for row in prev_rows:
        if row.zone_name not in seen_prev:
            seen_prev[row.zone_name] = row
    prev_hotspots = sum(
        1 for r in seen_prev.values()
        if classify_zone_robust(r.temperature)[1]
    )
    hotspots_delta = active_hotspots - prev_hotspots

    # avgTempDelta vs 24 h ago
    yesterday = datetime.utcnow() - timedelta(hours=24)
    prev_24 = (
        db.query(SensorReading)
        .filter(SensorReading.zone_name.in_(zones.keys()))
        .filter(SensorReading.recorded_at <= yesterday)
        .order_by(SensorReading.recorded_at.desc())
        .limit(len(zones))
        .all()
    )
    if prev_24:
        prev_avg   = float(np.mean([r.temperature for r in prev_24]))
        avg_delta  = round(city_avg - prev_avg, 1)
    else:
        avg_delta  = 1.2

    heat_risk = int(np.clip((city_avg - 28) / 20 * 100, 0, 100))

    return {
        "avgTemp":          city_avg,
        "avgTempDelta":     avg_delta,
        "activeHotspots":   active_hotspots,
        "hotspotsDelta":    hotspots_delta,
        "sensorsOnline":    len(zones),
        "sensorsTotal":     len(zones),
        "heatRiskScore":    heat_risk,

        "hotspotThreshold": t["crit"],
        "warnThreshold":    t["warn"],
    }


from pydantic import BaseModel

class ThresholdSettings(BaseModel):
    warnThreshold: float
    critThreshold: float

@router.post("/settings")
def save_settings(body: ThresholdSettings):
    warn = float(np.clip(body.warnThreshold, 25, 50))
    crit = float(np.clip(body.critThreshold, 25, 50))
    if warn >= crit:
        crit = warn + 1.0
    set_thresholds(warn, crit)
    print(f"[Settings] Thresholds updated → warn={warn}°C  crit={crit}°C")
    return {
        "status":         "ok",
        "warnThreshold":  warn,
        "critThreshold":  crit,
    }
@router.get("/sensor-data")
def sensor_data(city: str = "amravati", db: Session = Depends(get_db)):
    result = []
    zones = get_city_zones(city)
    for full_name, coords in zones.items():

        letter = ZONE_ID_MAP.get(full_name, "?")
        latest = (
            db.query(SensorReading)
            .filter(SensorReading.zone_name == full_name)
            .order_by(SensorReading.recorded_at.desc())
            .first()
        )

        if not latest:
            continue

        # Use robust absolute threshold for status
        status, _ = classify_zone_robust(latest.temperature)

        result.append({
            "id":       letter,
            "name":     short_name(full_name),
            "lat":      coords["lat"],
            "lng":      coords["lng"],
            "temp":     round(latest.temperature,  1),
            "status":   status,                          # HOTSPOT / WARNING / NORMAL
            "humidity": round(latest.humidity   or 0, 0),
            "lux":      round(latest.light      or 0, 0),
            "surface":  round(latest.surface_temp or 0, 1),
            "risk":     round(latest.heat_risk  or 0, 0),
            "flood_risk": round(latest.flood_risk or 0, 0),
            "cpi_score":  round(latest.cpi_score  or 0, 0),
        })

    result.sort(key=lambda x: x["id"])
    return result


# ══════════════════════════════════════════════════════════════════
#  /api/heatmap-data
#  Consumed by: HeatmapPanel.jsx & LiveMapPanel.jsx
# ══════════════════════════════════════════════════════════════════
@router.get("/heatmap-data")
def heatmap_data(city: str = "amravati", db: Session = Depends(get_db)):
    """
    Used by both map panels.
    Returns one entry per zone with:
      - Real coordinates (lat/lng)
      - Live temperature from DB
      - Classification (hotspot/warm/cool)
      - UHI intensity
      - All sensor metrics for popup display
    """
    city_avg = get_city_avg(db, city)
    zones    = get_city_zones(city)
    result   = []

    for full_name, coords in zones.items():
        letter = ZONE_ID_MAP.get(full_name, full_name)

        latest = (
            db.query(SensorReading)
            .filter(SensorReading.zone_name == full_name)
            .order_by(SensorReading.recorded_at.desc())
            .first()
        )
        if not latest:
            continue

        uhi_val, robust_status, is_hotspot = classify_reading(latest.temperature)

        result.append({
            # Letter id — SensorPanel / LiveMapPanel use this
            "id":            letter,
            # Real GPS coordinates — LiveMapPanel places markers here
            "lat":           coords["lat"],
            "lng":           coords["lng"],
            # Full display name for popups
            "label":         full_name,
            # Live sensor values
            "temp":          round(latest.temperature,  1),
            "surface":       round(latest.surface_temp or 0, 1),
            "humidity":      round(latest.humidity     or 0, 0),
            "lux":           round(latest.light        or 0, 0),
            "risk":          round(latest.heat_risk    or 0, 0),
            # UHI
            "uhi":           round(uhi_val, 2),
            "cityAvg":       round(city_avg, 1),
            # Status string
            "status":        robust_status,
            "isHotspot":     is_hotspot,
            # Classification for color coding
            "classification": robust_status.lower(),
            "recordedAt":    latest.recorded_at.isoformat(),
        })

    result.sort(key=lambda x: x["id"])
    return result


# ══════════════════════════════════════════════════════════════════
#  /api/zone-details
# ══════════════════════════════════════════════════════════════════
@router.get("/zone-details")
def zone_details(zone_name: str, db: Session = Depends(get_db)):
    full_name = None
    for k in AMRAVATI_ZONES:
        if k == zone_name or short_name(k) == zone_name or ZONE_ID_MAP.get(k) == zone_name:
            full_name = k
            break
            
    if not full_name:
        return {"error": "Zone not found"}
        
    latest = (
        db.query(SensorReading)
        .filter(SensorReading.zone_name == full_name)
        .order_by(SensorReading.recorded_at.desc())
        .first()
    )
    if not latest:
        return {"error": "No data"}
        
    now = datetime.now()
    zone_enc = 0
    if encoder is not None:
        try:
            zone_enc = int(encoder.transform([full_name])[0])
        except Exception:
            zone_enc = 0
            
    return {
        "temperature":         float(latest.temperature),
        "humidity":            float(latest.humidity or 35),
        "light":               float(latest.light or 500),
        "surface_temp":        float(latest.surface_temp or 45),
        "ndvi":                float(NDVI_MAP.get(full_name, 0.10)),
        "lst_celsius":         float(LST_MAP.get(full_name, 38.0)),
        "wind_speed":          3.0,
        "cloud_cover":         20.0,
        "building_coverage":   float(MORPH_DF.loc[full_name, "building_coverage"]) if full_name in MORPH_DF.index else 0.45,
        "impervious_fraction": float(MORPH_DF.loc[full_name, "impervious_fraction"]) if full_name in MORPH_DF.index else 0.60,
        "green_fraction":      float(MORPH_DF.loc[full_name, "green_fraction"]) if full_name in MORPH_DF.index else 0.08,
        "hour_of_day":         now.hour,
        "day_of_week":         now.weekday(),
        "day_of_year":         now.timetuple().tm_yday,
        "month":               now.month,
        "zone_encoded":        zone_enc,
    }

# ══════════════════════════════════════════════════════════════════
#  /api/alerts
#  Consumed by: AlertsPanel.jsx, AlertsPage.jsx
#  Required shape: plain array of objects
#  Required keys per object: id, zone, severity, details,
#                            time, color, badgeBg, cardClass
#  Optional key: ping (bool)
# ══════════════════════════════════════════════════════════════════
@router.get("/alerts")
def alerts(city: str = "amravati", db: Session = Depends(get_db)):
    t = get_thresholds()
    warn = t["warn"]
    crit = t["crit"]
    zones = get_city_zones(city)


    # Pull recent readings that breach the temperature threshold
    raw = (
        db.query(SensorReading)
        .filter(SensorReading.zone_name.in_(zones.keys()))
        .filter(SensorReading.temperature >= warn)
        .order_by(SensorReading.recorded_at.desc())
        .limit(50)
        .all()
    )

    seen_zones = set()
    result = []

    for r in raw:
        # Only process the most recent reading per zone
        if r.zone_name in seen_zones:
            continue
            
        seen_zones.add(r.zone_name)
        sname = short_name(r.zone_name)

        if r.temperature >= crit:
            style = alert_style("CRITICAL")
            result.append({
                "id":       len(result) + 1,
                "zone":     sname,
                "severity": "CRITICAL",
                "details":  f"{r.temperature:.1f}°C (Exceeds Critical {crit}°C)",
                "time":     relative_time(r.recorded_at),
                **style,
            })
        elif r.temperature >= warn:
            style = alert_style("WARNING")
            result.append({
                "id":       len(result) + 1,
                "zone":     sname,
                "severity": "WARNING",
                "details":  f"{r.temperature:.1f}°C (Exceeds Warn {warn}°C)",
                "time":     relative_time(r.recorded_at),
                **style,
            })

    # Sort: CRITICAL first, then WARNING
    _order = {"CRITICAL": 0, "WARNING": 1}

    # --- NEW: Flash Flood / Cloudburst Alerts ---
    flood_risk_zone = (
        db.query(SensorReading)
        .filter(SensorReading.zone_name.in_(zones.keys()))
        .filter(SensorReading.flood_risk > 70)
        .order_by(SensorReading.recorded_at.desc())
        .first()
    )
    if flood_risk_zone:
        style = alert_style("CRITICAL")
        result.append({
            "id":       len(result) + 1,
            "zone":     short_name(flood_risk_zone.zone_name),
            "severity": "CRITICAL",
            "details":  f"Flash Flood Risk: {flood_risk_zone.flood_risk}% (Cloudburst Index: {flood_risk_zone.cpi_score})",
            "time":     relative_time(flood_risk_zone.recorded_at),
            **style,
        })

    result.sort(key=lambda x: _order.get(x["severity"], 9))
    return result



# ══════════════════════════════════════════════════════════════════
#  /api/predictions
#  Consumed by: ForecastChart.jsx
#  Required shape: single object  { labels: [], series: [] }
#  series item: { name: str, data: [float, …], color: str }
#  NOTE: isAvgSeries() checks if name.toLowerCase().includes('avg')
#        so the City Average series MUST have "avg" in its name.
# ══════════════════════════════════════════════════════════════════
@router.get("/predictions")
def predictions(city: str = "amravati", db: Session = Depends(get_db)):
    labels = ["Now", "+1h", "+2h", "+3h", "+4h", "+5h"]
    zones = get_city_zones(city)


    # Series colours hardcoded to match the design
    SERIES_CONFIG = [
        # (full_zone_name,  display_name, colour)
        ("Zone C — Jaistambh",  "Zone C - Jaistambh",   "#ef4444"),   # hotspot — red
        ("Zone A — Rajapeth",   "Zone A - Rajapeth",   "#00C9B1"),   # coolest — teal
        (None,                  "City Avg", "#94a3b8"),   # avg — gray dashed
    ]

    city_avg = get_city_avg(db, city)
    series   = []

    for full_name, display_name, color in SERIES_CONFIG:

        if full_name is None:
            # City Average series — derive from all zones
            data = _build_city_avg_series(db, city_avg, labels)
        else:
            data = _build_zone_series(
                full_name, display_name, db, labels
            )

        series.append({
            "name":  display_name,
            "data":  data,
            "color": color,
        })

    return {
        "labels": labels,
        "series": series,
    }


def _build_zone_series(
    full_name: str,
    display_name: str,
    db: Session,
    labels: list,
) -> list:
    """
    Builds a 6-point temperature array for one zone.
    Index 0 = current reading, indices 1-5 = ML predictions.
    Falls back to a trend-extrapolation if model not loaded.
    """
    latest = (
        db.query(SensorReading)
        .filter(SensorReading.zone_name == full_name)
        .order_by(SensorReading.recorded_at.desc())
        .first()
    )
    if not latest:
        # No data yet — return plausible placeholder
        base = LST_MAP.get(full_name, 36.0) - 4.0
        return [round(base + i * 0.3, 1) for i in range(6)]

    data = [round(latest.temperature, 1)]

    if MODEL_LOADED:
        current = {
            "temperature": latest.temperature,
            "humidity":    latest.humidity    or 35,
            "light":       latest.light       or 500,
            "surface_temp": latest.surface_temp or 45,
            "wind_speed":  3.0,
            "cloud_cover": 20,
        }
        static = {
            "ndvi":                NDVI_MAP.get(full_name, 0.10),
            "lst_celsius":         LST_MAP.get(full_name,  38.0),
            "building_coverage":   float(
                MORPH_DF.loc[full_name, "building_coverage"]
            ) if full_name in MORPH_DF.index else 0.4,
            "impervious_fraction": float(
                MORPH_DF.loc[full_name, "impervious_fraction"]
            ) if full_name in MORPH_DF.index else 0.55,
            "green_fraction":      float(
                MORPH_DF.loc[full_name, "green_fraction"]
            ) if full_name in MORPH_DF.index else 0.1,
        }
        temp = latest.temperature
        for h in range(1, 6):
            fh = (datetime.now().hour + h) % 24
            feat = build_prediction_features(
                full_name, {**current, "temperature": temp},
                static, encoder
            )
            feat["hour_of_day"] = fh
            temp = float(model.predict(feat)[0])
            data.append(round(temp, 1))
    else:
        # Simple diurnal trend fallback
        base = latest.temperature
        for h in range(1, 6):
            hour = (datetime.now().hour + h) % 24
            drift = 1.5 * np.sin((hour - 6) * np.pi / 12)
            data.append(round(base + drift, 1))

    return data


def _build_city_avg_series(
    db: Session,
    city_avg: float,
    labels: list,
) -> list:
    """6-point city average — gentle rising trend during the day."""
    data = [round(city_avg, 1)]
    for h in range(1, 6):
        hour  = (datetime.now().hour + h) % 24
        drift = 0.8 * np.sin((hour - 6) * np.pi / 12)
        data.append(round(city_avg + drift, 1))
    return data


# ══════════════════════════════════════════════════════════════════
#  /api/recommendations
#  Consumed by: RecommendationsPanel.jsx
#  Required shape: plain array of objects
#  Required keys per object: id, title, desc, priority,
#                            badgeBg, color, icon
#  icon must be a valid key in ICON_MAP:
#    { Sun, Leaf, Droplets, Umbrella, Trees, TreeDeciduous }
# ══════════════════════════════════════════════════════════════════
@router.get("/recommendations")
def recommendations(city: str = "amravati", db: Session = Depends(get_db)):

    city_avg = get_city_avg(db, city)
    zones = get_city_zones(city)

    recs     = []
    _id      = 0

    # Collect the worst offenders
    hotspot_zones = []
    for full_name in zones:
        latest = (

            db.query(SensorReading)
            .filter(SensorReading.zone_name == full_name)
            .order_by(SensorReading.recorded_at.desc())
            .first()
        )
        if latest and latest.is_hotspot:
            hotspot_zones.append((latest, full_name))

    hotspot_zones.sort(
        key=lambda x: x[0].temperature, reverse=True
    )

    # ── CRITICAL: Cool Roofs (surface_temp > 45 °C) ───────────────
    for reading, fname in hotspot_zones:
        if reading.surface_temp and reading.surface_temp > 45:
            _id += 1
            recs.append({
                "id":       _id,
                "title":    "Cool Roofs Initiative",
                "desc":     (
                    f"High albedo coating needed — surface "
                    f"{reading.surface_temp:.0f}°C in {short_name(fname)}"
                ),
                "priority": "CRITICAL",
                "badgeBg":  "rgba(239,68,68,0.2)",
                "color":    "#ef4444",
                "icon":     "Sun",
            })
            break   # one CRITICAL rec is enough

    # ── HIGH: Tree Planting (any confirmed hotspot) ───────────────
    if hotspot_zones:
        _id += 1
        recs.append({
            "id":       _id,
            "title":    "Plant 500 Trees",
            "desc":     (
                "Focus on main arteries and parks in "
                + ", ".join(short_name(f) for _, f in hotspot_zones[:2])
            ),
            "priority": "HIGH",
            "badgeBg":  "rgba(249,115,22,0.18)",
            "color":    "#f97316",
            "icon":     "TreeDeciduous",
        })

    # ── MEDIUM: Shade Infrastructure (light > 700 lux) ────────────
    high_lux = (
        db.query(SensorReading)
        .filter(SensorReading.light > 700)
        .order_by(SensorReading.recorded_at.desc())
        .first()
    )
    if high_lux:
        _id += 1
        recs.append({
            "id":       _id,
            "title":    "Shade Infrastructure",
            "desc":     (
                f"Install canopies over high-exposure areas — "
                f"{high_lux.light:.0f} lux in "
                f"{short_name(high_lux.zone_name)}"
            ),
            "priority": "MEDIUM",
            "badgeBg":  "rgba(245,158,11,0.15)",
            "color":    "#f59e0b",
            "icon":     "Umbrella",
        })

    # ── LOW: Green Roof Subsidies (low NDVI zones) ─────────────────
    low_ndvi_zone = None
    for fname in zones:
        if NDVI_MAP.get(fname, 0.2) < 0.12:
            low_ndvi_zone = fname
            break
            
    if low_ndvi_zone:
        _id += 1
        recs.append({
            "id":       _id,
            "title":    "Green Roof Subsidies",
            "desc":     (
                f"Incentives for high-density areas — "
                f"low vegetation in {short_name(low_ndvi_zone)}"
            ),
            "priority": "LOW",
            "badgeBg":  "rgba(0,201,177,0.15)",
            "color":    "#00C9B1",
            "icon":     "Droplets",
        })

    # Default if empty
    if not recs:
        recs.append({
            "id": 1,
            "title": "System Monitoring",
            "desc": "Thermal patterns are within normal Vidarbha summer ranges. Continue monitoring.",
            "priority": "LOW",
            "badgeBg": "rgba(0,201,177,0.15)",
            "color": "#00C9B1",
            "icon": "Trees"
        })

    return recs


@router.get("/flood-stats")
def flood_stats(city: str = "amravati", db: Session = Depends(get_db)):
    """
    Returns aggregated flood risk and CPI metrics for the current city.
    Used by FloodPage.jsx.
    """
    zones = get_city_zones(city)
    latest_readings = (
        db.query(SensorReading)
        .filter(SensorReading.zone_name.in_(zones.keys()))
        .order_by(SensorReading.recorded_at.desc())
        .limit(len(zones) * 2)
        .all()
    )
    
    seen = {}
    for r in latest_readings:
        if r.zone_name not in seen:
            seen[r.zone_name] = r
    
    readings = list(seen.values())
    if not readings:
        return {"avgRisk": 0, "maxCPI": 0, "vulnerability": []}
        
    avg_risk = round(float(np.mean([r.flood_risk or 0 for r in readings])), 1)
    max_cpi  = round(float(np.max([r.cpi_score or 0 for r in readings])), 1)
    
    vulnerability = []
    for r in readings:
        status = "CRITICAL" if (r.flood_risk or 0) > 70 else "WARNING" if (r.flood_risk or 0) > 40 else "NORMAL"
        vulnerability.append({
            "zone": short_name(r.zone_name),
            "risk": round(r.flood_risk or 0, 1),
            "cpi":  round(r.cpi_score or 0, 1),
            "status": status
        })
    vulnerability.sort(key=lambda x: x["risk"], reverse=True)
    
    return {
        "avgRisk": avg_risk,
        "maxCPI":  max_cpi,
        "vulnerability": vulnerability[:5]
    }

# Add to backend/main.py inside the router

# Load flood models at startup (alongside temperature model)
FLOOD_ML_DIR = Path(__file__).parent / "ml"
try:
    cpi_model     = joblib.load(FLOOD_ML_DIR / "cpi_model.pkl")
    runoff_model  = joblib.load(FLOOD_ML_DIR / "runoff_model.pkl")
    flood_features = joblib.load(FLOOD_ML_DIR / "flood_features.pkl")
    FLOOD_LOADED  = True
    print("✓ Flood models loaded")
except Exception as e:
    FLOOD_LOADED = False
    print(f"✗ Flood models not loaded ({e}) — run ml/train_flood.py")


@router.get("/flood-stats")
def flood_stats(
    city: str = "Amravati",
    db: Session = Depends(get_db)
):
    """
    Called by FloodPage.jsx via getFloodStats().
    Returns: { maxCPI, avgRisk, vulnerability: [{zone, risk, cpi, status}] }
    """
    from data_pipeline.flood_features import (
        compute_cpi, compute_runoff_risk, build_flood_features
    )

    vulnerability = []

    for full_name, coords in AMRAVATI_ZONES.items():
        # Get latest sensor reading for this zone
        latest = (
            db.query(SensorReading)
            .filter(SensorReading.zone_name == full_name)
            .order_by(SensorReading.recorded_at.desc())
            .first()
        )
        if not latest:
            continue

        zone_letter = ZONE_ID_MAP.get(full_name, "?")
        short_name  = full_name.split("—")[-1].strip()

        # Build feature row for prediction
        feat_row = {
            "temperature":         latest.temperature,
            "humidity":            latest.humidity or 40,
            "surface_temp":        latest.surface_temp or 45,
            "uhi_intensity":       latest.uhi_intensity or 0,
            "wind_speed":          3.0,
            "cloud_cover":         30,
            "cape":                0,
            "dew_pt_depression":   0,
            "impervious_fraction": float(
                MORPH_DF.loc[full_name, "impervious_fraction"]
            ) if full_name in MORPH_DF.index else 0.55,
            "green_fraction":      float(
                MORPH_DF.loc[full_name, "green_fraction"]
            ) if full_name in MORPH_DF.index else 0.1,
            "ndvi":                NDVI_MAP.get(full_name, 0.1),
            "hour_of_day":         datetime.now().hour,
            "day_of_year":         datetime.now().timetuple().tm_yday,
            "month":               datetime.now().month,
            "zone_encoded":        list(AMRAVATI_ZONES.keys()).index(full_name),
        }

        # CPI score — use model if loaded, else formula
        if FLOOD_LOADED:
            feat_df = pd.DataFrame([feat_row])
            feat_df = feat_df.reindex(columns=flood_features, fill_value=0)
            cpi_prob  = float(cpi_model.predict_proba(feat_df)[0][1]) * 100
            runoff_pct = float(runoff_model.predict(feat_df)[0])
        else:
            # Direct formula fallback
            cpi_prob = compute_cpi(
                temp          = latest.temperature,
                humidity      = latest.humidity or 40,
                uhi_intensity = latest.uhi_intensity or 0,
                cape          = 0,
                lifted_index  = 0,
                wind_speed    = 3.0,
                hour          = datetime.now().hour,
                precipitation = 0,
            )
            runoff_pct = compute_runoff_risk(
                impervious_fraction = feat_row["impervious_fraction"],
                green_fraction      = feat_row["green_fraction"],
                ndvi                = feat_row["ndvi"],
                precipitation       = 0,
                uhi_intensity       = latest.uhi_intensity or 0,
            )

        # Status classification
        if cpi_prob > 70 or runoff_pct > 75:
            status = "CRITICAL"
        elif cpi_prob > 40 or runoff_pct > 50:
            status = "WARNING"
        else:
            status = "LOW"

        vulnerability.append({
            "zone":   short_name,
            "risk":   round(runoff_pct, 1),
            "cpi":    round(cpi_prob, 1),
            "status": status,
        })

    # Sort by runoff risk descending — worst zones first
    vulnerability.sort(key=lambda x: x["risk"], reverse=True)

    max_cpi  = max((v["cpi"]  for v in vulnerability), default=0)
    avg_risk = round(
        sum(v["risk"] for v in vulnerability) / len(vulnerability), 1
    ) if vulnerability else 0

    return {
        "maxCPI":        round(max_cpi, 1),
        "avgRisk":       avg_risk,
        "vulnerability": vulnerability,
    }


# ══════════════════════════════════════════════════════════════════
#  /api/simulate  (POST)
#  ClimateSimulator.jsx is FULLY CLIENT-SIDE — it does not call
#  this endpoint.  It is kept here for other pages / future use.
# ══════════════════════════════════════════════════════════════════
@router.post("/simulate")
def simulate(
    trees:          int   = 1000,
    green_roof_pct: float = 20.0,
    db:             Session = Depends(get_db),
):
    tree_effect       = (trees / 1000) * 0.92
    green_roof_effect = (green_roof_pct / 20) * 0.88
    combined          = round(tree_effect + green_roof_effect, 2)

    yearly = []
    for yr in range(1, 6):
        g    = yr / 5
        base = round(36.5 + yr * 0.28, 2)
        yearly.append({
            "year":         yr,
            "baseline":     base,
            "intervention": round(base - combined * g, 2),
            "reduction":    round(combined * g, 2),
        })

    return {
        "city":               "Amravati, Maharashtra",
        "trees":              trees,
        "green_roof_pct":     green_roof_pct,
        "temp_reduction_5yr": combined,
        "hotspot_reduction":  round(min(45.0, combined * 11), 1),
        "co2_offset_t_yr":    round(trees * 0.18, 1),
        "est_cost_usd_k":     round((trees * 0.45) + (green_roof_pct * 12), 1),
        "yearly_projection":  yearly,
        "summary": (
            f"Planting {trees:,} trees and increasing green roof coverage "
            f"by {green_roof_pct}% could reduce Amravati's average "
            f"temperature by {combined}°C within 5 years."
        ),
    }


# ── Mount router ──────────────────────────────────────────────────
app.include_router(router)


# ══════════════════════════════════════════════════════════════════
#  Entry point
#  Run:  python main.py
#  Or:   uvicorn main:app --host 0.0.0.0 --port 8001 --reload
# ══════════════════════════════════════════════════════════════════
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8001,       # must match src/services/api.js BASE_URL
        reload=True,
    )
