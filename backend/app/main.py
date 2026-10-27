"""
GLOF Watch: Himalayan Glacial Lake Sentinel
FastAPI Main Application Entry Point
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.endpoints import router as api_router

app = FastAPI(
    title="GLOF Watch: Himalayan Glacial Lake Sentinel API",
    description="Multi-sensor satellite forensics and 3D topographic inundation modeling platform for Himalayan Glacial Lake Outburst Floods (Teesta River Basin / South Lhonak Lake).",
    version="1.0.0"
)

# Enable CORS for development and production frontend origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "*"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)

@app.get("/")
def root():
    return {
        "name": "GLOF Watch: Himalayan Glacial Lake Sentinel",
        "version": "1.0.0",
        "target_basin": "Teesta River Basin - Sikkim Himalayas",
        "status": "ALL SYSTEMS NOMINAL / SAR TELEMETRY SYNCED",
        "docs_url": "/docs",
        "monitored_lakes": ["South Lhonak", "Shako Cho", "Imja Tsho", "Thorthormi"]
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "system": "GLOF Watch Backend",
        "telemetry": "synced"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
