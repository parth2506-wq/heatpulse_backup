import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

import numpy as np
import pandas as pd
import joblib
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
import warnings
warnings.filterwarnings("ignore")

from data_pipeline.open_meteo       import fetch_all_zones_historical
from data_pipeline.modis_lst        import get_lst_for_training
from data_pipeline.ndvi             import get_ndvi
from data_pipeline.osm_buildings    import get_morphology
from data_pipeline.synthetic_sensors import generate_training_dataset
from data_pipeline.feature_builder  import (
    build_features, FEATURE_COLUMNS, TARGET_COLUMN
)

ML_DIR   = Path(__file__).parent
DATA_DIR = Path(__file__).parent.parent / "data"


def collect_training_data(days: int = 7) -> pd.DataFrame:
    print("=" * 60)
    print("HEAT-PULSE AI — AMRAVATI DATA PIPELINE")
    print("=" * 60)

    print("\n[1/4] Fetching Amravati weather (Open-Meteo)...")
    weather = fetch_all_zones_historical(days=days)

    print("\n[2/4] MODIS LST (Amravati tile h24v06)...")
    lst = get_lst_for_training()

    print("\n[3/4] Landsat NDVI (Amravati zones)...")
    ndvi = get_ndvi()

    print("\n[4/4] OSM urban morphology (Amravati)...")
    morph = get_morphology()

    print("\n[5/5] Generating training dataset...")
    return generate_training_dataset(weather, lst, ndvi, morph)


def train_model(df: pd.DataFrame = None) -> dict:
    print("\n" + "=" * 60)
    print("MODEL TRAINING — AMRAVATI")
    print("=" * 60)

    if df is None:
        cache = DATA_DIR / "training_data.csv"
        if cache.exists():
            print(f"\nLoading cached training data")
            df = pd.read_csv(cache)
        else:
            df = collect_training_data()

    print(f"\nDataset: {len(df)} rows × {len(df.columns)} columns")
    print(f"Zones: {sorted(df['zone_name'].unique())}")
    print(f"Temp range: "
          f"{df['temperature'].min():.1f} – "
          f"{df['temperature'].max():.1f}°C")

    X, y, le = build_features(df)

    # Chronological split — no data leakage
    split = int(len(X) * 0.80)
    X_train, X_test = X.iloc[:split], X.iloc[split:]
    y_train, y_test = y.iloc[:split], y.iloc[split:]
    print(f"\nTrain: {len(X_train)} rows  |  Test: {len(X_test)} rows")

    # Random Forest
    print("\nTraining Random Forest...")
    rf = RandomForestRegressor(
        n_estimators   = 200,
        max_depth      = 12,
        min_samples_split = 5,
        min_samples_leaf  = 2,
        max_features   = "sqrt",
        n_jobs         = -1,
        random_state   = 42,
    )
    rf.fit(X_train, y_train)
    rf_rmse = np.sqrt(mean_squared_error(y_test, rf.predict(X_test)))
    rf_r2   = r2_score(y_test, rf.predict(X_test))
    print(f"  RF  RMSE: {rf_rmse:.3f}°C  R²: {rf_r2:.3f}")

    # Gradient Boosting
    print("Training Gradient Boosting...")
    gb = GradientBoostingRegressor(
        n_estimators  = 150,
        learning_rate = 0.08,
        max_depth     = 5,
        subsample     = 0.8,
        random_state  = 42,
    )
    gb.fit(X_train, y_train)
    gb_rmse = np.sqrt(mean_squared_error(y_test, gb.predict(X_test)))
    gb_r2   = r2_score(y_test, gb.predict(X_test))
    print(f"  GB  RMSE: {gb_rmse:.3f}°C  R²: {gb_r2:.3f}")

    # Pick best
    best_model = rf if rf_rmse <= gb_rmse else gb
    best_name  = "RandomForest" if rf_rmse <= gb_rmse else "GradientBoosting"
    best_rmse  = min(rf_rmse, gb_rmse)
    print(f"\n  Best: {best_name}  RMSE: {best_rmse:.3f}°C")

    # Feature importance
    imp = pd.DataFrame({
        "feature":    FEATURE_COLUMNS,
        "importance": best_model.feature_importances_,
    }).sort_values("importance", ascending=False)
    print("\nTop 8 features:")
    print(imp.head(8).to_string(index=False))

    # Cross-validation
    cv = cross_val_score(
        best_model, X, y, cv=5,
        scoring="neg_root_mean_squared_error"
    )
    print(f"\n5-fold CV RMSE: {-cv.mean():.3f}°C (±{cv.std():.3f})")

    # Save
    ML_DIR.mkdir(exist_ok=True)
    joblib.dump(best_model, ML_DIR / "model.pkl")
    joblib.dump(le,         ML_DIR / "label_encoder.pkl")
    imp.to_csv(ML_DIR / "feature_importance.csv", index=False)

    print(f"\nModel saved → {ML_DIR}/model.pkl")
    print("=" * 60)

    return {
        "model":      best_model,
        "encoder":    le,
        "model_type": best_name,
        "rmse":       round(best_rmse, 4),
        "r2":         round(r2_score(y_test, best_model.predict(X_test)), 4),
        "cv_rmse":    round(-cv.mean(), 4),
    }


if __name__ == "__main__":
    result = train_model()
    print(f"\nTraining complete — RMSE: {result['rmse']}°C")
