# backend/ml/train_flood.py

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

import numpy as np
import pandas as pd
import joblib
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    roc_auc_score, mean_squared_error, r2_score
)

from data_pipeline.flood_features import build_flood_features

ML_DIR   = Path(__file__).parent
DATA_DIR = Path(__file__).parent.parent / "data"

# Features used by both flood models
# Note these are DIFFERENT from the temperature model features
FLOOD_FEATURES = [
    "temperature",
    "humidity",
    "surface_temp",
    "uhi_intensity",
    "wind_speed",
    "cloud_cover",
    "cape",
    "dew_pt_depression",
    "impervious_fraction",
    "green_fraction",
    "ndvi",
    "hour_of_day",
    "day_of_year",
    "month",
    "zone_encoded",
]

OPTIONAL_FEATURES = [
    "precipitation",        # may not exist in older data
    "lifted_index",
    "soil_moisture_0_to_1cm",
]


def train_flood_models(df: pd.DataFrame = None):
    print("=" * 60)
    print("FLOOD MODEL TRAINING — CPI + Runoff Risk")
    print("=" * 60)

    if df is None:
        cache = DATA_DIR / "training_data.csv"
        if cache.exists():
            df = pd.read_csv(cache)
        else:
            raise FileNotFoundError(
                "Run the main pipeline first: python ml/train.py"
            )

    # Add flood features
    print("\nBuilding flood features...")
    df = build_flood_features(df)
    print(f"  CPI score range:    {df['cpi_score'].min():.1f} – {df['cpi_score'].max():.1f}")
    print(f"  Runoff risk range:  {df['runoff_risk'].min():.1f} – {df['runoff_risk'].max():.1f}")

    # Build feature matrix — use available columns only
    available = FLOOD_FEATURES + [
        f for f in OPTIONAL_FEATURES if f in df.columns
    ]
    df[available] = df[available].fillna(df[available].median())

    X = df[available]

    # ── Model 1: CPI Classifier ──────────────────────────────────
    print("\nTraining CPI model (RandomForest classifier)...")

    # Convert CPI score to binary: cloudburst risk
    # Use 50 as baseline, but fall back to median if it results in single class
    y_cpi = (df["cpi_score"] > 50).astype(int)
    if len(np.unique(y_cpi)) < 2:
         y_cpi = (df["cpi_score"] > df["cpi_score"].median()).astype(int)

    split = int(len(X) * 0.8)
    X_tr, X_te = X.iloc[:split], X.iloc[split:]
    y_tr, y_te = y_cpi.iloc[:split], y_cpi.iloc[split:]

    cpi_model = RandomForestClassifier(
        n_estimators     = 200,
        max_depth        = 10,
        min_samples_leaf = 3,
        class_weight     = "balanced",  # handles rare cloudburst events
        n_jobs           = -1,
        random_state     = 42,
    )
    cpi_model.fit(X_tr, y_tr)

    # Evaluate with AUC-ROC (better metric than accuracy for rare events)
    cpi_probs = cpi_model.predict_proba(X_te)[:, 1]
    cpi_auc   = roc_auc_score(y_te, cpi_probs)
    print(f"  CPI model AUC-ROC: {cpi_auc:.3f}")
    print(f"  (Target > 0.75 for reliable cloudburst early warning)")

    # ── Model 2: Runoff Regressor ─────────────────────────────────
    print("\nTraining Runoff Risk model (RandomForest regressor)...")

    y_runoff = df["runoff_risk"]
    y_tr_r   = y_runoff.iloc[:split]
    y_te_r   = y_runoff.iloc[split:]

    runoff_model = RandomForestRegressor(
        n_estimators     = 150,
        max_depth        = 8,
        min_samples_leaf = 4,
        n_jobs           = -1,
        random_state     = 42,
    )
    runoff_model.fit(X_tr, y_tr_r)

    runoff_preds = runoff_model.predict(X_te)
    runoff_rmse  = np.sqrt(mean_squared_error(y_te_r, runoff_preds))
    runoff_r2    = r2_score(y_te_r, runoff_preds)
    print(f"  Runoff RMSE: {runoff_rmse:.2f}%   R²: {runoff_r2:.3f}")

    # Feature importance — which features drive flood risk most?
    feat_imp = pd.DataFrame({
        "feature":    available,
        "cpi_imp":    cpi_model.feature_importances_,
        "runoff_imp": runoff_model.feature_importances_,
    }).sort_values("cpi_imp", ascending=False)
    print("\nTop 6 features for CPI:")
    print(feat_imp[["feature", "cpi_imp"]].head(6).to_string(index=False))

    # Save both models and shared feature list
    joblib.dump(cpi_model,    ML_DIR / "cpi_model.pkl")
    joblib.dump(runoff_model, ML_DIR / "runoff_model.pkl")
    joblib.dump(available,    ML_DIR / "flood_features.pkl")
    print(f"\n✓ cpi_model.pkl saved")
    print(f"✓ runoff_model.pkl saved")

    return {
        "cpi_auc":    round(cpi_auc, 4),
        "runoff_rmse": round(runoff_rmse, 2),
        "runoff_r2":   round(runoff_r2, 4),
    }


if __name__ == "__main__":
    metrics = train_flood_models()
    print(f"\nFlood models trained — CPI AUC: {metrics['cpi_auc']}")