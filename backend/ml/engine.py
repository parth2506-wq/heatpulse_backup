import pandas as pd
from sklearn.ensemble import RandomForestRegressor
import joblib
import os
from sqlalchemy.orm import Session
import crud
from datetime import datetime, timedelta

MODEL_PATH = os.path.join(os.path.dirname(__file__), "hotspot_rf.joblib")

def train_model(db: Session):
    # Get historical data
    readings = crud.get_sensor_history(db, limit=5000)
    if len(readings) < 100:
        return False, "Not enough data to train (need at least 100 readings)"

    # Convert to DataFrame
    data = []
    for r in readings:
        data.append({
            "zone_id": r.zone_id,
            "temp": r.temp,
            "humidity": r.humidity,
            "lux": r.lux,
            "surface_temp": r.surface_temp,
            "hour": r.recorded_at.hour
        })
    df = pd.DataFrame(data)

    # Simple feature engineering: target is the temp of the same zone in the "future" 
    # (for this hackathon, we'll just train it to map current conditions to current temp with some noise 
    # and then simulate the drift in the predict function)
    # Realistically we'd join with t+1 data, but for the demo we'll use a simplified approach.
    
    X = df[["zone_id", "humidity", "lux", "surface_temp", "hour"]]
    y = df["temp"]

    model = RandomForestRegressor(n_estimators=50, random_state=42)
    model.fit(X, y)

    joblib.dump(model, MODEL_PATH)
    return True, f"Model trained on {len(df)} samples"

def predict_forecast(zone_id: int, current_temp: float, humidity: float, lux: float, surface_temp: float):
    if not os.path.exists(MODEL_PATH):
        # Fallback to simple drift if no model
        return [current_temp + (i * 0.5) for i in range(1, 7)]

    model = joblib.load(MODEL_PATH)
    now = datetime.utcnow()
    
    forecast = []
    temp_acc = current_temp
    
    for i in range(1, 7):
        target_hour = (now.hour + i) % 24
        # Predict based on current features
        # In a real app index, features would also evolve
        features = pd.DataFrame([{
            "zone_id": zone_id,
            "humidity": humidity,
            "lux": lux,
            "surface_temp": surface_temp,
            "hour": target_hour
        }])
        pred = model.predict(features)[0]
        
        # Add a bit of realistic drift
        drift = (i * 0.2) if current_temp > 30 else (i * -0.1)
        forecast.append(round(float(pred + drift), 1))
        
    return forecast
