from sqlalchemy import (
    create_engine, Column, String, Float,
    Boolean, DateTime, Integer
)
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import os

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "sqlite:///./heatpulse_climate.db"
)

engine       = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(
    autocommit=False, autoflush=False, bind=engine
)
Base         = declarative_base()


class SensorReading(Base):
    __tablename__ = "sensor_readings"
    id            = Column(Integer, primary_key=True, index=True)
    zone_name     = Column(String, index=True)
    temperature   = Column(Float)
    humidity      = Column(Float)
    light         = Column(Float)
    surface_temp  = Column(Float)
    heat_risk     = Column(Float)
    ohi_intensity = Column(Float)  # legacy, keep for compatibility
    is_hotspot    = Column(Boolean, default=False)
    # Flood / Cloudburst Metrics
    cpi_score     = Column(Float, default=0.0)      # Cloudburst Probability Index
    flood_risk    = Column(Float, default=0.0)      # Composite Runoff/Flood risk
    lat           = Column(Float)
    lng           = Column(Float)
    recorded_at   = Column(DateTime, default=datetime.utcnow)


class Zone(Base):
    __tablename__       = "zones"
    id                  = Column(Integer, primary_key=True)
    name                = Column(String, unique=True, index=True)
    lat                 = Column(Float)
    lng                 = Column(Float)
    classification      = Column(String, default="normal")
    avg_temp            = Column(Float)
    uhi_intensity       = Column(Float)
    is_hotspot          = Column(Boolean, default=False)
    building_coverage   = Column(Float)
    impervious_fraction = Column(Float)
    green_fraction      = Column(Float)
    ndvi                = Column(Float)
    lst_celsius         = Column(Float)
    updated_at          = Column(DateTime, default=datetime.utcnow)


class SimulatorRun(Base):
    __tablename__      = "simulator_runs"
    id                 = Column(Integer, primary_key=True)
    trees              = Column(Integer)
    green_roof_pct     = Column(Float)
    temp_reduction_5yr = Column(Float)
    hotspot_reduction  = Column(Float)
    co2_offset_t_yr    = Column(Float)
    est_cost_usd_k     = Column(Float)
    summary            = Column(String)
    created_at         = Column(DateTime, default=datetime.utcnow)


Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
