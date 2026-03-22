import pandas as pd
import numpy as np
from sklearn.preprocessing import LabelEncoder

FEATURE_COLUMNS = [
    "temperature",
    "humidity",
    "light",
    "surface_temp",
    "ndvi",
    "lst_celsius",
    "wind_speed",
    "cloud_cover",
    "building_coverage",
    "impervious_fraction",
    "green_fraction",
    "hour_of_day",
    "day_of_week",
    "day_of_year",
    "month",
    "zone_encoded",
]

TARGET_COLUMN = "target_temp_next_hour"


def build_features(
    df: pd.DataFrame,
) -> tuple[pd.DataFrame, pd.Series, LabelEncoder]:
    df               = df.copy()
    le               = LabelEncoder()
    df["zone_encoded"] = le.fit_transform(df["zone_name"])
    df[FEATURE_COLUMNS] = df[FEATURE_COLUMNS].fillna(
        df[FEATURE_COLUMNS].median()
    )
    return df[FEATURE_COLUMNS], df[TARGET_COLUMN], le


def build_prediction_features(zone_name:    str,
                               current_data: dict,
                               static_data:  dict,
                               le:           LabelEncoder,
                               ) -> pd.DataFrame:
    """Build single-row feature DataFrame for real-time prediction."""
    import pandas as pd
    now = pd.Timestamp.now()
    try:
        zone_enc = le.transform([zone_name])[0]
    except ValueError:
        zone_enc = 0

    row = {
        "temperature":         current_data.get("temperature",  36),
        "humidity":            current_data.get("humidity",     30),
        "light":               current_data.get("light",       600),
        "surface_temp":        current_data.get("surface_temp", 45),
        "ndvi":                static_data.get("ndvi",          0.10),
        "lst_celsius":         static_data.get("lst_celsius",   38),
        "wind_speed":          current_data.get("wind_speed",    3),
        "cloud_cover":         current_data.get("cloud_cover",  20),
        "building_coverage":   static_data.get("building_coverage",   0.45),
        "impervious_fraction": static_data.get("impervious_fraction", 0.60),
        "green_fraction":      static_data.get("green_fraction",      0.08),
        "hour_of_day":         now.hour,
        "day_of_week":         now.dayofweek,
        "day_of_year":         now.dayofyear,
        "month":               now.month,
        "zone_encoded":        zone_enc,
    }
    return pd.DataFrame([row])
