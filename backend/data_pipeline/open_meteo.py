import requests
import pandas as pd
from datetime import datetime, timedelta
from typing import Optional

# Amravati zone coordinates
# Based on AMC ward boundaries and field survey literature
AMRAVATI_ZONES = {
    "Zone A — Rajapeth": {
        "lat": 20.920, "lng": 77.755,
        "description": "Dense commercial core — Rajapeth market area",
    },
    "Zone B — Badnera": {
        "lat": 20.861, "lng": 77.737,
        "description": "Railway junction + industrial — Badnera",
    },
    "Zone C — Jaistambh": {
        "lat": 20.932, "lng": 77.756,
        "description": "Jaistambh Chowk — dense residential + commercial",
    },
    "Zone D — MIDC": {
        "lat": 20.888, "lng": 77.761,
        "description": "MIDC industrial area — high thermal mass",
    },
    "Zone E — Panchavati": {
        "lat": 20.945, "lng": 77.755,
        "description": "Residential Panchavati — medium density, some gardens",
    },
    "Zone F — University": {
        "lat": 20.937, "lng": 77.808,
        "description": "SGBAU campus — largest green cool island in city",
    },
    "Zone G — Navasari": {
        "lat": 20.955, "lng": 77.760,
        "description": "Navasari — peri-urban northern fringe, dry fields, agriculture",
    },
    "Zone H — Dastur Nagar": {
        "lat": 20.918, "lng": 77.742,
        "description": "Dastur Nagar — suburban residential, scattered green",
    },
}

# Rural reference point 8km south of Amravati
# Used to calculate UHI intensity = urban_temp - rural_temp
RURAL_REFERENCE = {
    "lat": 20.862,
    "lng": 77.752,
    "description": "Agricultural land south of Amravati — UHI baseline",
}

MUMBAI_ZONES = {
    "BORI": {"lat": 19.229, "lng": 72.860, "description": "Borivali"},
    "POWA": {"lat": 19.120, "lng": 72.905, "description": "Powai Lakes"},
    "ANDR": {"lat": 19.113, "lng": 72.835, "description": "Andheri West"},
    "KURL": {"lat": 19.064, "lng": 72.880, "description": "Kurla East"},
    "BNDR": {"lat": 19.055, "lng": 72.836, "description": "Bandra"},
    "DADR": {"lat": 19.017, "lng": 72.843, "description": "Dadar"},
    "WRLI": {"lat": 19.016, "lng": 72.816, "description": "Worli Seaface"},
    "CLBA": {"lat": 18.906, "lng": 72.814, "description": "Colaba"},
}

def get_city_zones(city: str) -> dict:
    if not city: return AMRAVATI_ZONES
    return MUMBAI_ZONES if city.lower() == "mumbai" else AMRAVATI_ZONES



def fetch_current_weather(lat: float, lng: float) -> dict:
    """Fetch current weather for a single coordinate."""
    url    = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude":  lat,
        "longitude": lng,
        "current": [
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "shortwave_radiation",
            "wind_speed_10m",
            "cloud_cover",
            "uv_index",
        ],
        "timezone": "Asia/Kolkata",
    }
    r = requests.get(url, params=params, timeout=10)
    r.raise_for_status()
    c = r.json()["current"]
    return {
        "temperature":     c.get("temperature_2m"),
        "humidity":        c.get("relative_humidity_2m"),
        "apparent_temp":   c.get("apparent_temperature"),
        "solar_radiation": c.get("shortwave_radiation"),
        "wind_speed":      c.get("wind_speed_10m"),
        "cloud_cover":     c.get("cloud_cover"),
        "uv_index":        c.get("uv_index"),
        "timestamp":       c.get("time"),
    }

def fetch_historical_weather(lat, lng, days=7):
    params = {
        "latitude":  lat,
        "longitude": lng,
        "hourly": [
            "temperature_2m",
            "relative_humidity_2m",
            "shortwave_radiation",
            "wind_speed_10m",
            "cloud_cover",
            "precipitation",           # ← NEW: mm per hour
            "cape",                    # ← NEW: Convective Available Potential Energy J/kg
            "lifted_index",            # ← NEW: atmospheric instability index
            "dew_point_2m",            # ← NEW: dew point temperature
            "soil_moisture_0_to_1cm",  # ← NEW: proxy for ground saturation
        ],
        "past_days": days,
        "timezone":  "Asia/Kolkata",
    }



def fetch_historical_weather(lat: float,
                              lng: float,
                              days: int = 7) -> pd.DataFrame:
    """
    Fetch past N days of hourly weather.
    Returns DataFrame with one row per hour.
    """
    url    = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude":  lat,
        "longitude": lng,
        "hourly": [
            "temperature_2m",
            "relative_humidity_2m",
            "shortwave_radiation",
            "wind_speed_10m",
            "cloud_cover",
            "uv_index",
        ],
        "past_days": days,
        "timezone":  "Asia/Kolkata",
    }
    r  = requests.get(url, params=params, timeout=15)
    r.raise_for_status()
    df = pd.DataFrame(r.json()["hourly"])
    df["time"]        = pd.to_datetime(df["time"])
    df["hour_of_day"] = df["time"].dt.hour
    df["day_of_week"] = df["time"].dt.dayofweek
    df["day_of_year"] = df["time"].dt.dayofyear
    df["month"]       = df["time"].dt.month
    return df


def fetch_rural_reference_current() -> dict:
    """
    Fetch current weather at rural reference point.
    Used to calculate real-time UHI intensity.
    """
    return fetch_current_weather(
        RURAL_REFERENCE["lat"],
        RURAL_REFERENCE["lng"],
    )


def fetch_all_zones_current(city="amravati") -> list[dict]:
    """
    Fetch current weather for all zones in a specified city in ONE batch API call.
    Also fetches rural reference for UHI calculation.
    """
    zones_dict = get_city_zones(city)
    names      = list(zones_dict.keys())
    lats       = [zones_dict[n]["lat"] for n in names]
    lngs       = [zones_dict[n]["lng"] for n in names]
    
    # Append Rural reference to the batch
    lats.append(RURAL_REFERENCE["lat"])
    lngs.append(RURAL_REFERENCE["lng"])
    
    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude":  lats,
        "longitude": lngs,
        "current": [
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "shortwave_radiation",
            "wind_speed_10m",
            "cloud_cover",
            "uv_index",
        ],
        "timezone": "Asia/Kolkata",
    }
    
    try:
        r = requests.get(url, params=params, timeout=20)
        r.raise_for_status()
        responses = r.json()
    except Exception as e:
        print(f"  ✗ Weather API unavailable ({e}) — using fallback readings")
        # Fallback: Create mock responses if API is rate-limited
        responses = []
        for i in range(len(lats)):
            responses.append({
                "current": {
                    "temperature_2m": 34.0 + (i % 5),
                    "relative_humidity_2m": 45,
                    "apparent_temperature": 36.5,
                    "shortwave_radiation": 500,
                    "wind_speed_10m": 5.0,
                    "cloud_cover": 20,
                    "uv_index": 6,
                    "time": datetime.now().isoformat()
                }
            })
    
    # If only one coord is passed, it returns a dict. If multiple, it returns a list of dicts.
    if isinstance(responses, dict):
        responses = [responses]
        
    # Last response is the rural reference
    rural_data = responses[-1]["current"]
    rural_t    = rural_data.get("temperature_2m", 32.0)
    
    readings = []
    for i, name in enumerate(names):
        c = responses[i]["current"]
        w = {
            "temperature":     c.get("temperature_2m"),
            "humidity":        c.get("relative_humidity_2m"),
            "apparent_temp":   c.get("apparent_temperature"),
            "solar_radiation": c.get("shortwave_radiation"),
            "wind_speed":      c.get("wind_speed_10m"),
            "cloud_cover":     c.get("cloud_cover"),
            "uv_index":        c.get("uv_index"),
            "timestamp":       c.get("time"),
        }
        uhi = (w["temperature"] or 0) - rural_t
        readings.append({
            "zone_name":     name,
            "lat":           lats[i],
            "lng":           lngs[i],
            "uhi_intensity": round(uhi, 2),
            "rural_temp":    rural_t,
            **w,
        })
        print(f"  √ {name:30s} {w['temperature']}°C UHI: +{uhi:.1f}°C")
        
    return readings


def fetch_all_zones_historical(days: int = 7) -> pd.DataFrame:
    """
    Fetch historical weather for all zones.
    Combined into one DataFrame with zone_name column.
    """
    all_dfs = []
    for zone_name, coords in AMRAVATI_ZONES.items():
        print(f"  Fetching {days}-day history: {zone_name[:35]}...")
        df              = fetch_historical_weather(
            coords["lat"], coords["lng"], days
        )
        df["zone_name"] = zone_name
        df["lat"]       = coords["lat"]
        df["lng"]       = coords["lng"]
        all_dfs.append(df)

    combined = pd.concat(all_dfs, ignore_index=True)
    print(f"  Total rows: {len(combined)}")
    return combined


if __name__ == "__main__":
    print("Amravati — Live Zone Weather")
    print("=" * 60)
    readings = fetch_all_zones_current()
    avg = sum(r["temperature"] for r in readings) / len(readings)
    print(f"\nCity average: {avg:.1f}°C")
