from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime
from datetime import datetime
from database import Base

class CitySummary(Base):
    __tablename__ = "city_summary"

    id = Column(Integer, primary_key=True, index=True)
    avg_temp = Column(Float)
    avg_temp_delta = Column(Float)
    active_hotspots = Column(Integer)
    hotspots_delta = Column(Integer)
    sensors_online = Column(Integer)
    sensors_total = Column(Integer)
    heat_risk_score = Column(Integer)
    last_updated = Column(DateTime, default=datetime.utcnow)

class SensorZone(Base):
    __tablename__ = "sensor_zones"

    id = Column(Integer, primary_key=True, index=True)
    lat = Column(Float)
    lng = Column(Float)
    temp = Column(Float)
    humidity = Column(Float)
    lux = Column(Float)
    surface = Column(Float)
    risk = Column(Integer)
    status = Column(String)

class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    zone = Column(String, index=True)
    severity = Column(String)
    details = Column(String)
    time = Column(String)

class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String)
    priority = Column(String)
    desc = Column(String)
    icon = Column(String)

class SensorReading(Base):
    __tablename__ = "sensor_readings"

    id = Column(Integer, primary_key=True, index=True)
    zone_id = Column(Integer, index=True)
    temp = Column(Float)
    humidity = Column(Float)
    lux = Column(Float)
    surface_temp = Column(Float)
    recorded_at = Column(DateTime, default=datetime.utcnow)
