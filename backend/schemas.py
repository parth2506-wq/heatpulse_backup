from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class CitySummaryBase(BaseModel):
    avg_temp: float
    avg_temp_delta: float
    active_hotspots: int
    hotspots_delta: int
    sensors_online: int
    sensors_total: int
    heat_risk_score: int

class CitySummaryResponse(CitySummaryBase):
    id: int
    last_updated: datetime

    class Config:
        from_attributes = True

class SensorZoneBase(BaseModel):
    lat: float
    lng: float
    temp: float
    humidity: float
    lux: float
    surface: float
    risk: int
    status: str

class SensorZoneResponse(SensorZoneBase):
    id: int

    class Config:
        from_attributes = True

class AlertBase(BaseModel):
    zone: str
    severity: str
    details: str
    time: str

class AlertResponse(AlertBase):
    id: int

    class Config:
        from_attributes = True

class RecommendationBase(BaseModel):
    title: str
    priority: str
    desc: str
    icon: str

class RecommendationResponse(RecommendationBase):
    id: int

    class Config:
        from_attributes = True

class SensorReadingBase(BaseModel):
    zone_id: int
    temp: float
    humidity: float
    lux: float
    surface_temp: float
    recorded_at: Optional[datetime] = None

class SensorReadingResponse(SensorReadingBase):
    id: int

    class Config:
        from_attributes = True
