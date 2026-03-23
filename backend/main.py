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
    fetch_all_zones_current, AMRAVATI_ZONES
)
from data_pipeline.modis_lst        import get_lst_for_training
from data_pipeline.ndvi             import get_ndvi
from data_pipeline.osm_buildings    import get_morphology
from data_pipeline.synthetic_sensors import (
    generate_sensor_reading, calculate_heat_risk
)
from data_pipeline.feature_builder  import build_prediction_features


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
HOTSPOT_THRESHOLD = 2.5

# Map full zone names → single-letter IDs that the frontend uses
# SensorPanel renders "Zone {sensor.id}", so id must be the letter.
ZONE_ID_MAP = {
    "Zone A — Rajapeth":       "A",
    "Zone B — Badnera":        "B",
    "Zone C — Jaistambh":      "C",
    "Zone D — MIDC":           "D",
    "Zone E — Shivaji Nagar":  "E",
    "Zone F — University":     "F",
    "Zone G — Paratwada Road": "G",
    "Zone H — Wadali":         "H",
}

# Reverse map: letter → full name (for looking up DB rows)
ZONE_NAME_MAP = {v: k for k, v in ZONE_ID_MAP.items()}

# Short display names shown in alerts ("Zone C", "Zone F", …)
def short_name(full_name: str) -> str:
    if " — " in full_name:
        return full_name.replace(" — ", " - ")
    lid = ZONE_ID_MAP.get(full_name, "?")
    return f"Zone {lid}"


# ── Helpers ───────────────────────────────────────────────────────

def get_city_avg(db: Session) -> float:
    """
    City average should be the mean of the COOLER zones only,
    or better: use the rural reference temperature from Open-Meteo
    as the baseline for UHI calculation.
    
    For hotspot detection:
    hotspot = zone_temp > city_avg + 2.5
    
    If city_avg is already inflated by hotspots, nothing triggers.
    """
    rows = (
        db.query(SensorReading)
        .order_by(SensorReading.recorded_at.desc())
        .limit(len(AMRAVATI_ZONES))  # one per zone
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
            "color":     "#ef4444",
            "badgeBg":   "rgba(239,68,68,0.2)",
            "cardClass": "glass-red",
            "ping":      True,
        }
    if severity == "WARNING":
        return {
            "color":     "#f97316",
            "badgeBg":   "rgba(249,115,22,0.18)",
            "cardClass": "glass-3",
            "ping":      False,
        }
    # WATCH
    return {
        "color":     "#f59e0b",
        "badgeBg":   "rgba(245,158,11,0.15)",
        "cardClass": "glass-3",
        "ping":      False,
    }


# ── Background ingestion ──────────────────────────────────────────

def ingest_live_data():
    db = SessionLocal()
    try:
        print(f"[{datetime.now().strftime('%H:%M:%S')}] Ingesting…")
        weather  = fetch_all_zones_current()
        city_avg = get_city_avg(db)

        for w in weather:
            zone = w["zone_name"]
            lst  = LST_MAP.get(zone,  38.0)
            ndvi = NDVI_MAP.get(zone,  0.10)
            hour = datetime.now().hour

            rd   = generate_sensor_reading(zone, lst, ndvi, hour, w)
            risk = float(calculate_heat_risk(pd.DataFrame([rd])).iloc[0])
            uhi  = rd["temperature"] - city_avg
            hot  = uhi > HOTSPOT_THRESHOLD

            db.add(SensorReading(
                zone_name    = zone,
                temperature  = rd["temperature"],
                humidity     = rd["humidity"],
                light        = rd["light"],
                surface_temp = rd["surface_temp"],
                heat_risk    = risk,
                uhi_intensity= uhi,
                is_hotspot   = hot,
                lat          = AMRAVATI_ZONES[zone]["lat"],
                lng          = AMRAVATI_ZONES[zone]["lng"],
            ))

            zr = db.query(Zone).filter(Zone.name == zone).first()
            if zr:
                zr.avg_temp      = rd["temperature"]
                zr.uhi_intensity = uhi
                zr.is_hotspot    = hot
                zr.classification = (
                    "hotspot" if hot else
                    "warm"    if uhi > 0 else
                    "cool"
                )
                zr.updated_at = datetime.utcnow()

        db.commit()
        print(f"  ✓ {len(weather)} readings ingested")
    except Exception as e:
        print(f"  ✗ {e}")
        db.rollback()
    finally:
        db.close()


def seed_zones():
    db = SessionLocal()
    try:
        if db.query(Zone).count() == 0:
            for zone_name, coords in AMRAVATI_ZONES.items():
                morph = (
                    MORPH_DF.loc[zone_name]
                    if zone_name in MORPH_DF.index
                    else pd.Series({})
                )
                db.add(Zone(
                    name                = zone_name,
                    lat                 = coords["lat"],
                    lng                 = coords["lng"],
                    building_coverage   = float(morph.get("building_coverage",   0.4)),
                    impervious_fraction = float(morph.get("impervious_fraction", 0.55)),
                    green_fraction      = float(morph.get("green_fraction",       0.1)),
                    ndvi                = NDVI_MAP.get(zone_name,  0.1),
                    lst_celsius         = LST_MAP.get(zone_name,  38.0),
                ))
            db.commit()
            print(f"✓ Seeded {len(AMRAVATI_ZONES)} zones")
    finally:
        db.close()


# ── Scheduler ─────────────────────────────────────────────────────
scheduler = BackgroundScheduler()
scheduler.add_job(ingest_live_data, "interval", seconds=60, id="ingest")
scheduler.start()


@app.on_event("startup")
async def startup():
    seed_zones()
    ingest_live_data()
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
def city_summary(db: Session = Depends(get_db)):

    city_avg = get_city_avg(db)

    # Count hotspots in the latest round of readings (1 per zone)
    active_hotspots = 0
    for full_name in AMRAVATI_ZONES.keys():
        latest = (
            db.query(SensorReading)
            .filter(SensorReading.zone_name == full_name)
            .order_by(SensorReading.recorded_at.desc())
            .first()
        )
        if latest and latest.is_hotspot:
            active_hotspots += 1

    # Compare to readings ~1 hour ago to get the delta
    one_hour_ago = datetime.utcnow() - timedelta(hours=1)
    prev_hotspots = 0
    for full_name in AMRAVATI_ZONES.keys():
        prev = (
            db.query(SensorReading)
            .filter(
                SensorReading.zone_name == full_name,
                SensorReading.recorded_at <= one_hour_ago,
            )
            .order_by(SensorReading.recorded_at.desc())
            .first()
        )
        if prev and prev.is_hotspot:
            prev_hotspots += 1

    hotspots_delta = active_hotspots - prev_hotspots

    # avgTempDelta: compare to ~24 h ago
    yesterday = datetime.utcnow() - timedelta(hours=24)
    prev_readings = (
        db.query(SensorReading)
        .filter(SensorReading.recorded_at <= yesterday)
        .order_by(SensorReading.recorded_at.desc())
        .limit(len(AMRAVATI_ZONES))
        .all()
    )
    if prev_readings:
        prev_avg   = float(np.mean([r.temperature for r in prev_readings]))
        avg_delta  = round(city_avg - prev_avg, 1)
    else:
        avg_delta  = 1.2   # sensible fallback for first run

    return {
        "avgTemp":        round(city_avg, 1),
        "avgTempDelta":   avg_delta,
        "activeHotspots": active_hotspots,
        "hotspotsDelta":  hotspots_delta,
        "sensorsOnline":  len(AMRAVATI_ZONES),
        "sensorsTotal":   len(AMRAVATI_ZONES),
        "heatRiskScore":  heat_risk_score(city_avg),
    }


# ══════════════════════════════════════════════════════════════════
#  /api/sensor-data
#  Consumed by: SensorPanel.jsx
#  Required shape: plain array of objects
#  Required keys per object: id, temp, status, humidity,
#                            lux, surface, risk
# ══════════════════════════════════════════════════════════════════
@router.get("/sensor-data")
def sensor_data(db: Session = Depends(get_db)):

    city_avg = get_city_avg(db)
    result   = []

    for full_name, coords in AMRAVATI_ZONES.items():
        letter = ZONE_ID_MAP.get(full_name, "?")

        latest = (
            db.query(SensorReading)
            .filter(SensorReading.zone_name == full_name)
            .order_by(SensorReading.recorded_at.desc())
            .first()
        )
        if not latest:
            continue

        status = zone_status(latest.temperature, city_avg)

        result.append({
            # id must be the letter so SensorPanel can display "Zone {id}"
            "id":       letter,
            "name":     full_name.replace(" — ", " - "),
            "lat":      coords["lat"],
            "lng":      coords["lng"],
            "temp":     round(latest.temperature, 1),
            "status":   status,
            "humidity": round(latest.humidity  or 0, 0),
            "lux":      round(latest.light     or 0, 0),
            "surface":  round(latest.surface_temp or 0, 1),
            "risk":     round(latest.heat_risk or 0, 0),
        })

    # Sort A → H so the list is stable
    result.sort(key=lambda x: x["id"])
    return result


# ══════════════════════════════════════════════════════════════════
#  /api/heatmap-data
#  Consumed by: HeatmapPanel.jsx & LiveMapPanel.jsx
# ══════════════════════════════════════════════════════════════════
@router.get("/heatmap-data")
def heatmap_data(db: Session = Depends(get_db)):
    """
    Used by both map panels.
    Returns one entry per zone with:
      - Real coordinates (lat/lng)
      - Live temperature from DB
      - Classification (hotspot/warm/cool)
      - UHI intensity
      - All sensor metrics for popup display
    """
    city_avg = get_city_avg(db)
    result   = []

    for full_name, coords in AMRAVATI_ZONES.items():
        letter = ZONE_ID_MAP.get(full_name, "?")

        latest = (
            db.query(SensorReading)
            .filter(SensorReading.zone_name == full_name)
            .order_by(SensorReading.recorded_at.desc())
            .first()
        )
        if not latest:
            continue

        delta  = latest.temperature - city_avg
        status = zone_status(latest.temperature, city_avg)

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
            "uhi":           round(delta, 2),
            "cityAvg":       round(city_avg, 1),
            # Status string
            "status":        status,
            "isHotspot":     latest.is_hotspot,
            # Classification for color coding
            "classification": (
                "hotspot" if delta > HOTSPOT_THRESHOLD else
                "warm"    if delta > 0 else
                "cool"
            ),
            "recordedAt":    latest.recorded_at.isoformat(),
        })

    result.sort(key=lambda x: x["id"])
    return result


# ══════════════════════════════════════════════════════════════════
#  /api/alerts
#  Consumed by: AlertsPanel.jsx, AlertsPage.jsx
#  Required shape: plain array of objects
#  Required keys per object: id, zone, severity, details,
#                            time, color, badgeBg, cardClass
#  Optional key: ping (bool)
# ══════════════════════════════════════════════════════════════════
@router.get("/alerts")
def alerts(db: Session = Depends(get_db)):

    # Pull recent readings that breach at least one threshold
    raw = (
        db.query(SensorReading)
        .filter(
            (SensorReading.is_hotspot    == True)
            | (SensorReading.surface_temp > 45.0)
            | (SensorReading.heat_risk   > 75.0)
        )
        .order_by(SensorReading.recorded_at.desc())
        .limit(50)
        .all()
    )

    seen   = set()   # (zone_full_name, severity)
    result = []

    for r in raw:
        sname = short_name(r.zone_name)   # "Zone C", "Zone F", …

        # ── CRITICAL ─────────────────────────────────────────────
        key = (r.zone_name, "CRITICAL")
        if r.is_hotspot and key not in seen:
            seen.add(key)
            style = alert_style("CRITICAL")
            result.append({
                "id":       len(result) + 1,
                "zone":     sname,
                "severity": "CRITICAL",
                "details":  (
                    f"{r.temperature:.1f}°C · "
                    f"Surf {r.surface_temp:.0f}°C"
                ),
                "time":     relative_time(r.recorded_at),
                **style,
            })

        # ── WARNING (surface temp) ────────────────────────────────
        key = (r.zone_name, "WARNING")
        if (
            r.surface_temp
            and r.surface_temp > 45.0
            and not r.is_hotspot
            and key not in seen
        ):
            seen.add(key)
            style = alert_style("WARNING")
            result.append({
                "id":       len(result) + 1,
                "zone":     sname,
                "severity": "WARNING",
                "details":  (
                    f"{r.temperature:.1f}°C · "
                    f"Risk {r.heat_risk:.0f}/100"
                ),
                "time":     relative_time(r.recorded_at),
                **style,
            })

        # ── WATCH (high risk, not yet a full hotspot) ─────────────
        key = (r.zone_name, "WATCH")
        if (
            r.heat_risk
            and r.heat_risk > 75.0
            and not r.is_hotspot
            and (r.surface_temp or 0) <= 45.0
            and key not in seen
        ):
            seen.add(key)
            style = alert_style("WATCH")
            result.append({
                "id":       len(result) + 1,
                "zone":     sname,
                "severity": "WATCH",
                "details":  f"{r.temperature:.1f}°C · Rising trend",
                "time":     relative_time(r.recorded_at),
                **style,
            })

    # Sort: CRITICAL first, then WARNING, then WATCH
    _order = {"CRITICAL": 0, "WARNING": 1, "WATCH": 2}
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
def predictions(db: Session = Depends(get_db)):

    labels = ["Now", "+1h", "+2h", "+3h", "+4h", "+5h"]

    # Series colours hardcoded to match the design
    SERIES_CONFIG = [
        # (full_zone_name,  display_name, colour)
        ("Zone C — Jaistambh",  "Zone C - Jaistambh",   "#ef4444"),   # hotspot — red
        ("Zone A — Rajapeth",   "Zone A - Rajapeth",   "#00C9B1"),   # coolest — teal
        (None,                  "City Avg", "#94a3b8"),   # avg — gray dashed
    ]

    city_avg = get_city_avg(db)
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
def recommendations(db: Session = Depends(get_db)):

    city_avg = get_city_avg(db)
    recs     = []
    _id      = 0

    # ── Check each zone for rule triggers ─────────────────────────
    # Collect the worst offenders
    hotspot_zones = []
    for full_name in AMRAVATI_ZONES:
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
    for full_name in AMRAVATI_ZONES:
        ndvi = NDVI_MAP.get(full_name, 0.15)
        if ndvi < 0.10:
            low_ndvi_zone = full_name
            break

    if low_ndvi_zone:
        _id += 1
        recs.append({
            "id":       _id,
            "title":    "Green Roof Subsidies",
            "desc":     (
                f"For commercial buildings > 10k sqft in "
                f"{short_name(low_ndvi_zone)} — NDVI critically low"
            ),
            "priority": "LOW",
            "badgeBg":  "rgba(0,201,177,0.15)",
            "color":    "#00C9B1",
            "icon":     "Droplets",
        })

    # ── Fallback: always return at least 4 recommendations ────────
    if len(recs) < 4:
        defaults = [
            {
                "id":       100,
                "title":    "Cool Roofs Initiative",
                "desc":     "High albedo coating for 120 buildings.",
                "priority": "CRITICAL",
                "badgeBg":  "rgba(239,68,68,0.2)",
                "color":    "#ef4444",
                "icon":     "Sun",
            },
            {
                "id":       101,
                "title":    "Plant 500 Trees",
                "desc":     "Focus on main arteries and parks.",
                "priority": "HIGH",
                "badgeBg":  "rgba(249,115,22,0.18)",
                "color":    "#f97316",
                "icon":     "TreeDeciduous",
            },
            {
                "id":       102,
                "title":    "Shade Infrastructure",
                "desc":     "Install canopies over 5 bus stops.",
                "priority": "MEDIUM",
                "badgeBg":  "rgba(245,158,11,0.15)",
                "color":    "#f59e0b",
                "icon":     "Umbrella",
            },
            {
                "id":       103,
                "title":    "Green Roof Subsidies",
                "desc":     "For commercial buildings > 10k sqft.",
                "priority": "LOW",
                "badgeBg":  "rgba(0,201,177,0.15)",
                "color":    "#00C9B1",
                "icon":     "Droplets",
            },
        ]
        # Add whichever defaults are not already covered by priority
        existing_priorities = {r["priority"] for r in recs}
        for d in defaults:
            if d["priority"] not in existing_priorities:
                recs.append(d)
                existing_priorities.add(d["priority"])
            if len(recs) >= 4:
                break

    # Sort: CRITICAL → HIGH → MEDIUM → LOW
    _order = {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3}
    recs.sort(key=lambda x: _order.get(x["priority"], 9))
    return recs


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
