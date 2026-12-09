"""
GLOF Watch: European Alps Glacial Lake Sentinel
FastAPI Main Application Entry Point
"""

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.endpoints import router as api_router

app = FastAPI(
    title="GLOF Watch: European Alps Glacial Lake Sentinel API",
    description="Multi-sensor satellite forensics and 3D topographic inundation modeling platform for European Alps Glacial Lake Outburst Floods (Lake Faverges / Plaine Morte Glacier & Simmental Valley).",
    version="1.0.0"
)

# Enable CORS for local development (Vite 5173, 4173, 3000) and deployed Vercel/cloud origins
_default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
_env_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]
_allow_origins = list(dict.fromkeys(_default_origins + _env_origins))

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allow_origins,
    allow_origin_regex=os.getenv("CORS_ORIGIN_REGEX", r"https://.*\.(vercel\.app|hf\.space)"),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)

@app.get("/")
def root():
    return {
        "name": "GLOF Watch: European Alps Glacial Lake Sentinel",
        "version": "1.0.0",
        "target_basin": "Bernese & Valais Alps — Canton of Bern & Valais, Switzerland",
        "status": "ALL SYSTEMS NOMINAL / SAR TELEMETRY SYNCED",
        "docs_url": "/docs",
        "monitored_lakes": ["Lake Faverges", "Gornersee", "Lac du Giétro", "Märjelensee"]
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "system": "GLOF Watch Alpine Backend",
        "telemetry": "synced"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
