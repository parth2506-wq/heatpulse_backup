# backend/data_pipeline/flood_features.py
# ─────────────────────────────────────────────────────────────────
# CPI and Runoff Risk calculation.
#
# KEY FIX from v1: The original formula computed a "cape_proxy"
# purely from temperature + humidity, which fired even on clear-sky
# hot days, giving 68%+ CPI when there was zero cloud cover.
#
# Physical reality: A cloudburst REQUIRES clouds.
# No clouds → no condensation → no cloudburst, regardless of temp.
# The cape_proxy is now multiplied by cloud_cover fraction,
# so clear sky (5% clouds) gives near-zero convective contribution.
# ─────────────────────────────────────────────────────────────────

import numpy as np
import pandas as pd


# ── CPI component functions ───────────────────────────────────────

def compute_dew_point_depression(temp: float, humidity: float) -> float:
    """
    Dew point depression = temp − dew_point.
    When this approaches 0, air is near saturation → condensation
    imminent. Magnus formula approximation.
    Lower value = higher cloudburst risk.
    """
    a, b  = 17.27, 237.7
    alpha = (a * temp / (b + temp)) + np.log(max(humidity, 1) / 100.0)
    dew_pt = (b * alpha) / (a - alpha)
    return round(float(temp - dew_pt), 2)


def compute_cpi(
    temp:          float,
    humidity:      float,
    uhi_intensity: float,
    wind_speed:    float,
    hour:          int,
    cloud_cover:   float,   # 0-100 %  ← now a required input
    cape:          float = 0.0,
    lifted_index:  float = 0.0,
    precipitation: float = 0.0,
) -> float:
    """
    Cloudburst Probability Index — 0 to 100.

    Physical chain (from research paper):
    UHI raises surface temp → enhanced updraft (temp_score + uhi_score)
    Moist air rises + converges (humid_score)
    Clouds present → condensation nuclei exist (cloud_score, cape gating)
    Cumulonimbus develops → intense rainfall (precip_bonus)
    Low wind → instability accumulates (wind_penalty reduction)

    CRITICAL CONSTRAINT:
    cloud_cover gates the CAPE proxy. Without clouds there is no
    mechanism for condensation regardless of surface temperature.
    A 40°C clear-sky day is dangerous for heat stress but NOT for
    cloudburst. The formula now reflects this physically.

    Score breakdown (max 100):
      temp_score:   0-20  hot surface = updraft potential
      humid_score:  0-15  moisture available for condensation
      cape_score:   0-20  convective energy (gated by cloud cover)
      uhi_score:    0-10  UHI thermal engine amplification
      time_score:   0-8   diurnal peak 13-17h
      cloud_score:  0-15  clouds present = triggering possible
      precip_bonus: 0-12  active precipitation = event triggered
      wind_penalty: 0-8   subtracted — calm air allows buildup
    """

    # 1. Temperature — hot surface creates updraft potential
    #    Meaningful above 32°C, maxes out at 44°C
    temp_score = float(np.clip((temp - 32) / 12, 0, 1)) * 20

    # 2. Humidity — moisture available for condensation
    #    Meaningful above 50%, maxes at 100%
    humid_score = float(np.clip((humidity - 50) / 50, 0, 1)) * 15

    # 3. CAPE (Convective Available Potential Energy)
    #    Use real CAPE if available from Open-Meteo.
    #    Otherwise use a proxy — but GATE IT by cloud cover.
    #    Clear sky = no clouds = no condensation triggering = cape_score ≈ 0
    cloud_fraction = cloud_cover / 100.0

    if cape > 0:
        # Real CAPE from Open-Meteo (J/kg)
        # 500 J/kg = marginal, 1500 = moderate, 2500+ = severe
        cape_score = float(np.clip(cape / 2500, 0, 1)) * 20
        # Still gate by cloud fraction — CAPE without clouds
        # dissipates without triggering convection
        cape_score *= max(0.2, cloud_fraction)
    else:
        # Proxy from temp + humidity, but gated by cloud_cover
        # This is the KEY FIX: proxy * cloud_fraction
        # clear sky (cloud=5%) → cape_score ≈ 0
        # heavy cloud (cloud=80%) → cape_score can reach ~16
        tf  = max(0.0, (temp - 28) / 20)
        hf  = max(0.0, (humidity - 40) / 60)
        cape_proxy = (tf * 0.55 + hf * 0.45)
        cape_score = cape_proxy * cloud_fraction * 20

    # 4. Lifted index (negative = unstable atmosphere)
    #    LI < -2: moderate risk, LI < -6: severe risk
    li_score = 0.0
    if lifted_index < 0:
        li_score = float(np.clip(-lifted_index / 6, 0, 1)) * 10
        li_score *= max(0.3, cloud_fraction)   # also cloud-gated

    # 5. UHI thermal engine — hot zones amplify updrafts
    #    Relevant even without clouds (builds instability)
    uhi_score = float(np.clip(uhi_intensity / 6, 0, 1)) * 10

    # 6. Diurnal factor — peak convective activity 13:00-17:00
    #    Gaussian peak at 15:00, FWHM ≈ 3h either side
    hour_factor = float(np.exp(-0.5 * ((hour - 15) / 4) ** 2))
    time_score  = hour_factor * 8

    # 7. Cloud cover score — CLOUDS MUST BE PRESENT for cloudburst
    #    Below 40%: zero bonus (insufficient for convective storm)
    #    40-100%: scales up to 15 points
    #    This is the single most important gate in the formula.
    cloud_score = float(np.clip((cloud_cover - 40) / 60, 0, 1)) * 15

    # 8. Active precipitation bonus — storm already initiated
    precip_bonus = min(12.0, precipitation * 4)

    # 9. Wind suppression — calm air allows instability to concentrate
    #    High wind disperses heat and moisture → lower CPI
    wind_penalty = float(np.clip(wind_speed / 20, 0, 1)) * 8

    raw = (temp_score + humid_score + cape_score + li_score
           + uhi_score + time_score + cloud_score
           + precip_bonus - wind_penalty)

    return round(float(np.clip(raw, 0, 100)), 1)


def compute_runoff_risk(
    impervious_fraction: float,
    green_fraction:      float,
    ndvi:                float,
    precipitation:       float,
    uhi_intensity:       float,
    soil_moisture:       float = None,
) -> float:
    """
    Runoff risk percentage — what fraction of rainfall becomes surface runoff.
    Based on the rational method (Runoff = C × i).

    C (runoff coefficient):
      Concrete/asphalt:    C = 0.85-0.95
      Vegetation/soil:     C = 0.10-0.25
      Mixed urban:         C = 0.40-0.65

    Returns 0-100 baseline runoff vulnerability even without active rain,
    because impervious zones are always primed for runoff accumulation
    the moment any precipitation occurs.
    """
    # Base runoff coefficient from surface type
    C_impervious  = impervious_fraction * 0.90
    C_permeable   = (1 - impervious_fraction) * (0.20 + (1 - ndvi) * 0.15)
    C             = C_impervious + C_permeable

    # Soil saturation — saturated soil runs off even on permeable surfaces
    if soil_moisture is not None:
        sat_penalty = float(np.clip(soil_moisture / 0.4, 0, 1)) * 0.15
        C = min(0.95, C + sat_penalty)

    # UHI effect — thermal stress hardens pavement surfaces over time
    uhi_penalty = float(np.clip(uhi_intensity / 8, 0, 1)) * 0.05
    C = min(0.95, C + uhi_penalty)

    # Precipitation intensity driver
    if precipitation and precipitation > 0:
        precip_factor = float(np.clip(precipitation * 8, 0, 1))
        runoff_risk   = C * precip_factor * 100
    else:
        # No active rain: return baseline priming score
        # High-impervious zones are always HIGH RISK zones
        # even without current rain — they will flood fast when rain hits
        runoff_risk = 0.0

    # Baseline vulnerability — impervious zones always show elevated risk
    # because their drainage capacity is chronically insufficient
    baseline = impervious_fraction * 35 + (1 - ndvi) * 15
    runoff_risk = max(baseline, runoff_risk)

    return round(float(np.clip(runoff_risk, 0, 100)), 1)


def cpi_severity_label(cpi: float) -> str:
    """Human-readable severity matching what FloodPage renders."""
    if cpi >= 70: return "Critical"
    if cpi >= 40: return "Moderate"
    return "Low"


def runoff_status(risk: float) -> str:
    """Status badge matching FloodPage vulnerability leaderboard."""
    if risk >= 70: return "CRITICAL"
    if risk >= 45: return "WARNING"
    return "LOW"


# ── Training feature builder ──────────────────────────────────────

def build_flood_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Add CPI and runoff risk columns to a training DataFrame.
    Called after generate_training_dataset() in the pipeline.
    Requires cloud_cover column (from Open-Meteo hourly data).
    """
    df = df.copy()

    # Dew point depression
    df["dew_pt_depression"] = df.apply(
        lambda r: compute_dew_point_depression(
            r["temperature"], r.get("humidity", 50) or 50
        ), axis=1
    )

    # CPI score per row — uses cloud_cover column if present
    df["cpi_score"] = df.apply(
        lambda r: compute_cpi(
            temp          = r["temperature"],
            humidity      = r.get("humidity", 50)     or 50,
            uhi_intensity = r.get("uhi_intensity", 0) or 0,
            wind_speed    = r.get("wind_speed", 5)    or 5,
            hour          = int(r.get("hour_of_day", 12)),
            cloud_cover   = r.get("cloud_cover", 30)  or 30,   # ← KEY
            cape          = r.get("cape", 0)           or 0,
            lifted_index  = r.get("lifted_index", 0)  or 0,
            precipitation = r.get("precipitation", 0) or 0,
        ), axis=1
    )

    # Runoff risk per row
    df["runoff_risk"] = df.apply(
        lambda r: compute_runoff_risk(
            impervious_fraction = r.get("impervious_fraction", 0.55),
            green_fraction      = r.get("green_fraction", 0.1),
            ndvi                = r.get("ndvi", 0.1),
            precipitation       = r.get("precipitation", 0) or 0,
            uhi_intensity       = r.get("uhi_intensity", 0) or 0,
            soil_moisture       = r.get("soil_moisture_0_to_1cm", None),
        ), axis=1
    )

    return df


# ── Quick self-test ───────────────────────────────────────────────
if __name__ == "__main__":
    print("CPI formula verification\n")
    scenarios = [
        ("Clear sky 11am (your screenshot)", 38.4, 65, 6.0, 3.0, 11,  5,  0, 0),
        ("Clear sky 2pm  (peak heat)       ", 40.0, 50, 7.0, 2.0, 14,  5,  0, 0),
        ("Cloudy 40% 2pm (building storm)  ", 38.0, 72, 5.0, 2.0, 15, 40,  0, 0),
        ("Heavy cloud 80% (pre-storm)      ", 36.0, 85, 4.0, 1.5, 16, 80,  0, 0),
        ("Active rain now (triggered)      ", 35.0, 90, 3.0, 1.0, 16, 95,  0, 8),
        ("Night clear 2am (low risk)       ", 28.0, 55, 1.0, 5.0,  2,  5,  0, 0),
    ]

    print(f"{'Scenario':<40} {'CPI':>6}  Severity")
    print("─" * 58)
    for label, temp, hum, uhi, wind, hour, cloud, cape, precip in scenarios:
        cpi = compute_cpi(temp, hum, uhi, wind, hour, cloud, cape, 0, precip)
        print(f"{label:<40} {cpi:>5.1f}%  {cpi_severity_label(cpi)}")

    print("\nRunoff risk verification\n")
    zones = [
        ("Rajapeth (BCR=0.62, NDVI=0.04)", 0.88, 0.02, 0.04, 0, 6.0),
        ("University (BCR=0.22, NDVI=0.48)", 0.38, 0.45, 0.48, 0, -0.8),
        ("Rajapeth during rainfall (5mm/hr)", 0.88, 0.02, 0.04, 5, 6.0),
    ]
    print(f"{'Zone':<42} {'Runoff':>7}  Status")
    print("─" * 58)
    for label, imp, green, ndvi, precip, uhi in zones:
        risk = compute_runoff_risk(imp, green, ndvi, precip, uhi)
        print(f"{label:<42} {risk:>6.1f}%  {runoff_status(risk)}")