import numpy as np
import pandas as pd
from datetime import datetime
from pathlib import Path

DATA_DIR = Path("backend/data")


def surface_temp_from_lst(lst: float, hour: int) -> float:
    """
    Surface temp from MODIS LST with diurnal correction.
    Amravati surfaces peak around 14:00, min at 05:00.
    Diurnal amplitude ~10°C for impervious surfaces in Vidarbha.
    """
    hour_rad = (hour - 14) * (2 * np.pi / 24)
    return lst + 10.0 * np.cos(hour_rad)


def humidity_from_temp(temp: float, base_hum: float) -> float:
    """
    Vidarbha is semi-arid — humidity drops sharply with temp.
    RH drops ~2.5% per °C above 32°C (drier than Mumbai).
    """
    adj = -(temp - 32) * 2.5
    return float(np.clip(base_hum + adj, 10, 90))


def generate_sensor_reading(zone_name:    str,
                              lst_celsius:  float,
                              ndvi:         float,
                              hour:         int,
                              base_weather: dict,
                              noise_scale:  float = 0.5) -> dict:
    """
    Generate one realistic sensor reading combining:
    - MODIS satellite LST
    - Landsat NDVI vegetation index
    - Live Open-Meteo weather
    - Realistic sensor noise
    """
    np.random.seed(hash(f"{zone_name}{hour}") % (2 ** 31))

    # Air temp: LST minus canopy cooling offset
    # Amravati offset larger than coastal cities (less humidity)
    canopy_offset = 5.0 * (1 - ndvi)
    air_temp      = lst_celsius - canopy_offset

    # Blend with actual weather observation
    if base_weather.get("temperature"):
        air_temp = 0.65 * air_temp + 0.35 * base_weather["temperature"]

    air_temp += np.random.normal(0, noise_scale)

    # Surface temperature (higher than air in Vidarbha heat)
    surface_temp  = surface_temp_from_lst(lst_celsius, hour)
    surface_temp += np.random.normal(0, noise_scale * 1.5)

    # Humidity
    base_hum = base_weather.get("humidity", 35)  # Amravati drier
    humidity  = humidity_from_temp(air_temp, base_hum)
    humidity += np.random.normal(0, 2.0)
    humidity  = float(np.clip(humidity, 10, 90))

    # Light intensity (W/m² → lux, ~93 lux per W/m²)
    base_solar = base_weather.get("solar_radiation", 300)
    # Open-Meteo solar_radiation is in W/m²
    # Typical Amravati March noon: ~800 W/m²
    # Convert: 1 W/m² ≈ 93 lux for direct sunlight
    # But cap at realistic maximum and add noise
    hour = datetime.now().hour
    if hour < 6 or hour > 19:
        light_lux = max(0, np.random.normal(0, 5))   # night — near zero
    else:
        light_lux = min(
            base_solar * 93,
            95000                # physical maximum of sunlight
        )
        light_lux = max(0, light_lux + np.random.normal(0, 800))

    return {
        "zone_name":    zone_name,
        "temperature":  round(float(air_temp),    2),
        "humidity":     round(float(humidity),     1),
        "light":        round(float(light_lux),    0),
        "surface_temp": round(float(surface_temp), 2),
        "hour_of_day":  hour,
        "ndvi":         round(float(ndvi),         4),
        "lst_celsius":  round(float(lst_celsius),  2),
        "wind_speed":   base_weather.get("wind_speed", 5.0),
        "cloud_cover":  base_weather.get("cloud_cover", 20.0),
        "precipitation": base_weather.get("precipitation", 0.0),
        "cape":         base_weather.get("cape", 0.0),
        "lifted_index": base_weather.get("lifted_index", 0.0),
        "timestamp":    datetime.now().replace(
            hour=hour, minute=0, second=0, microsecond=0
        ).isoformat(),
    }


def calculate_heat_risk(df: pd.DataFrame) -> pd.Series:
    """
    Heat risk 0-100.
    Amravati thresholds calibrated to Vidarbha climate:
    - Temp range 28-48°C (wider than coastal cities)
    - Surface temp range 30-65°C
    """
    temp_norm  = (df["temperature"]  - 28) / 20
    humid_norm = (df["humidity"]     - 10) / 60
    surf_norm  = (df["surface_temp"] - 30) / 35
    solar_norm = df["light"] / 120000

    risk = (
        temp_norm  * 0.40 +
        humid_norm * 0.15 +
        surf_norm  * 0.30 +
        solar_norm * 0.15
    )
    return (np.clip(risk, 0, 1) * 100).round(1)


def generate_training_dataset(historical_weather: pd.DataFrame,
                               lst_df:    pd.DataFrame,
                               ndvi_df:   pd.DataFrame,
                               morph_df:  pd.DataFrame,
                               ) -> pd.DataFrame:
    """
    Build full training dataset combining all data sources.
    8 zones × 7 days × 24 hours = 1,344 rows minimum.
    """
    print("\n[Synthetic] Building Amravati training dataset...")

    lst_map  = lst_df.set_index("zone_name")["lst_celsius"].to_dict()
    ndvi_map = ndvi_df.set_index("zone_name")["ndvi"].to_dict()
    morph_idx = morph_df.set_index("zone_name")

    rows = []
    for _, weather_row in historical_weather.iterrows():
        zone = weather_row["zone_name"]
        t    = weather_row.get("time")
        hour = pd.to_datetime(t).hour if t else int(
            weather_row.get("hour_of_day", 12)
        )

        lst  = lst_map.get(zone,  36.5)
        ndvi = ndvi_map.get(zone, 0.12)

        morph = (
            morph_idx.loc[zone]
            if zone in morph_idx.index
            else pd.Series({
                "building_coverage":   0.4,
                "impervious_fraction": 0.55,
                "green_fraction":      0.1,
            })
        )

        base_weather = {
            "temperature":     weather_row.get("temperature_2m"),
            "humidity":        weather_row.get("relative_humidity_2m"),
            "solar_radiation": weather_row.get("shortwave_radiation"),
            "wind_speed":      weather_row.get("wind_speed_10m"),
        }

        reading = generate_sensor_reading(
            zone, lst, ndvi, hour, base_weather
        )

        row = {
            **reading,
            "wind_speed":          weather_row.get("wind_speed_10m",   3.0),
            "cloud_cover":         weather_row.get("cloud_cover",      25),
            "building_coverage":   morph.get("building_coverage",     0.4),
            "impervious_fraction": morph.get("impervious_fraction",   0.55),
            "green_fraction":      morph.get("green_fraction",        0.1),
            "day_of_week":         weather_row.get("day_of_week",      0),
            "day_of_year":         weather_row.get("day_of_year",      90),
            "month":               weather_row.get("month",            3),
        }
        rows.append(row)

    df = pd.DataFrame(rows)

    # Target: next-hour temperature per zone
    df = df.sort_values(
        ["zone_name", "timestamp"]
    ).reset_index(drop=True)
    df["target_temp_next_hour"] = (
        df.groupby("zone_name")["temperature"].shift(-1)
    )
    df["heat_risk_score"] = calculate_heat_risk(df)
    df = df.dropna(subset=["target_temp_next_hour"])

    df.to_csv(DATA_DIR / "training_data.csv", index=False)
    print(f"  Training dataset: {len(df)} rows × {len(df.columns)} cols")
    print(f"  Temp range: "
          f"{df['temperature'].min():.1f} – "
          f"{df['temperature'].max():.1f}°C")
    return df


if __name__ == "__main__":
    from data_pipeline.open_meteo    import fetch_all_zones_historical
    from data_pipeline.modis_lst     import get_lst_for_training
    from data_pipeline.ndvi          import get_ndvi
    from data_pipeline.osm_buildings import get_morphology

    weather  = fetch_all_zones_historical(days=3)
    lst      = get_lst_for_training()
    ndvi     = get_ndvi()
    morph    = get_morphology()
    training = generate_training_dataset(weather, lst, ndvi, morph)
    print(training.head())
