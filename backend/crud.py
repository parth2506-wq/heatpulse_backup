from sqlalchemy.orm import Session
from models import CitySummary, SensorZone, Alert, Recommendation, SensorReading
from schemas import CitySummaryBase, SensorZoneBase, AlertBase, RecommendationBase, SensorReadingBase

def get_city_summary(db: Session):
    return db.query(CitySummary).order_by(CitySummary.id.desc()).first()

def create_city_summary(db: Session, summary: CitySummaryBase):
    db_summary = CitySummary(**summary.model_dump())
    db.add(db_summary)
    db.commit()
    db.refresh(db_summary)
    return db_summary

def get_sensor_zones(db: Session):
    return db.query(SensorZone).all()

def create_sensor_zone(db: Session, sensor: SensorZoneBase):
    db_sensor = SensorZone(**sensor.model_dump())
    db.add(db_sensor)
    db.commit()
    db.refresh(db_sensor)
    return db_sensor

def get_alerts(db: Session):
    return db.query(Alert).all()

def create_alert(db: Session, alert: AlertBase):
    db_alert = Alert(**alert.model_dump())
    db.add(db_alert)
    db.commit()
    db.refresh(db_alert)
    return db_alert

def get_recommendations(db: Session):
    return db.query(Recommendation).all()

def create_recommendation(db: Session, rec: RecommendationBase):
    db_rec = Recommendation(**rec.model_dump())
    db.add(db_rec)
    db.commit()
    db.refresh(db_rec)
    return db_rec

def create_sensor_reading(db: Session, reading: SensorReadingBase):
    db_reading = SensorReading(**reading.model_dump())
    db.add(db_reading)
    db.commit()
    db.refresh(db_reading)
    return db_reading

def get_sensor_history(db: Session, zone_id: int = None, limit: int = 1000):
    query = db.query(SensorReading)
    if zone_id:
        query = query.filter(SensorReading.zone_id == zone_id)
    return query.order_by(SensorReading.recorded_at.desc()).limit(limit).all()
