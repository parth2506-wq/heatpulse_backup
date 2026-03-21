from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import data
from database import engine, Base
import models

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Heat-Pulse AI API",
    description="Backend API for the Heat-Pulse AI urban heat monitoring dashboard.",
    version="1.0.0",
)

# Allow all origins for local development — tighten for production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(data.router)


@app.get("/")
def root():
    return {"status": "ok", "message": "Heat-Pulse AI backend is running."}
