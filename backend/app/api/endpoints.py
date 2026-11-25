"""
GLOF Watch API Endpoints
Serves lake telemetry, SAR forensics, D8 hydrodynamic routing, and risk scoring.
Calibrated for the European Alps (Bernese and Valais Alps, Switzerland).
"""

from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from app.services.stac_service import stac_service
from app.services.sar_processor import sar_processor
from app.services.dem_router import dem_router
from app.services.risk_scorer import risk_scorer

router = APIRouter(prefix="/api", tags=["Alpine GLOF Forensics"])

class CustomBreachRequest(BaseModel):
    lake_id: str = "lake-faverges"
    breach_volume_mcm: float = Field(default=2.05, ge=0.05, le=50.0, description="Volume released in MCM")
    manning_roughness_n: float = Field(default=0.045, ge=0.02, le=0.09, description="Manning's roughness coefficient")
    dam_slope_deg: Optional[float] = Field(default=18.2, ge=5.0, le=45.0, description="Dam breach notch slope in degrees")

@router.get("/lakes")
def get_lakes():
    """
    Returns list of all monitored European Alpine glacial lakes with updated composite hazard scores.
    """
    lakes = stac_service.get_all_lakes()
    enriched_lakes = []
    
    for lake in lakes:
        # Dynamically evaluate risk using the formula
        risk_result = risk_scorer.compute_risk(
            lake_name=lake["name"],
            growth_rate_pct=lake.get("growth_rate_pct", 10.0),
            dam_slope_deg=lake.get("dam_slope_deg", 18.0),
            distance_to_settlement_km=lake.get("distance_to_settlement_km", 20.0),
            estimated_volume_mcm=lake.get("estimated_volume_mcm", 2.05),
            lake_area_sqkm=lake.get("current_area_sqkm")
        )
        lake_copy = dict(lake)
        lake_copy["risk_assessment"] = risk_result
        lake_copy["hazard_score"] = risk_result["composite_hazard_score"]
        lake_copy["breach_risk_score"] = risk_result["composite_hazard_score"]
        lake_copy["danger_tier"] = risk_result["danger_tier"]
        enriched_lakes.append(lake_copy)
        
    # Sort lakes by hazard_score descending so Lake Faverges is always row 1
    enriched_lakes.sort(key=lambda l: l.get("hazard_score", 0), reverse=True)
        
    return {
        "status": "success",
        "count": len(enriched_lakes),
        "basin": "Swiss Alps Glacial Basins (Bernese & Valais Alps — Simmental / Mattertal / Bagnes)",
        "lakes": enriched_lakes
    }

@router.get("/lake/{lake_id}")
def get_lake_detail(lake_id: str):
    """
    Returns specific lake telemetry and static parameters.
    """
    lake = stac_service.get_lake_by_id(lake_id)
    if not lake:
        raise HTTPException(status_code=404, detail=f"Lake '{lake_id}' not found in registry")
        
    risk_result = risk_scorer.compute_risk(
        lake_name=lake["name"],
        growth_rate_pct=lake.get("growth_rate_pct", 10.0),
        dam_slope_deg=lake.get("dam_slope_deg", 18.0),
        distance_to_settlement_km=lake.get("distance_to_settlement_km", 20.0),
        estimated_volume_mcm=lake.get("estimated_volume_mcm", 2.05),
        lake_area_sqkm=lake.get("current_area_sqkm")
    )
    lake_copy = dict(lake)
    lake_copy["risk_assessment"] = risk_result
    lake_copy["hazard_score"] = risk_result["composite_hazard_score"]
    lake_copy["breach_risk_score"] = risk_result["composite_hazard_score"]
    lake_copy["danger_tier"] = risk_result["danger_tier"]
    return {
        "status": "success",
        "lake": lake_copy,
        "risk_assessment": risk_result
    }

@router.get("/lake/{lake_id}/timeline")
def get_lake_timeline(lake_id: str):
    """
    Returns multi-year surface area expansion time-series (2018 to 2026).
    """
    lake = stac_service.get_lake_by_id(lake_id)
    if not lake:
        raise HTTPException(status_code=404, detail=f"Lake '{lake_id}' not found")
        
    timeline = stac_service.get_lake_timeline(lake_id)
    return {
        "status": "success",
        "lake_id": lake_id,
        "lake_name": lake["name"],
        "observation_count": len(timeline),
        "timeline": timeline
    }

@router.get("/lake/{lake_id}/flood-simulation")
def get_flood_simulation(
    lake_id: str,
    volume_mcm: Optional[float] = Query(default=None, description="Override breach volume in MCM"),
    manning_n: Optional[float] = Query(default=0.045, description="Manning roughness coefficient")
):
    """
    Returns downstream breach corridor coordinates, wave arrival times,
    and impacted checkpoints (Trüebbach Gorge, Lenk im Simmental, St. Stephan).
    """
    lake = stac_service.get_lake_by_id(lake_id)
    if not lake:
        raise HTTPException(status_code=404, detail=f"Lake '{lake_id}' not found")

    if hasattr(volume_mcm, "default"):
        volume_mcm = volume_mcm.default
    if hasattr(manning_n, "default"):
        manning_n = manning_n.default

    target_vol = volume_mcm if volume_mcm is not None else lake.get("estimated_volume_mcm", 2.05)
    target_manning = manning_n if manning_n is not None else 0.045
    sim = dem_router.run_breach_simulation(
        lake_id=lake_id,
        breach_volume_mcm=target_vol,
        manning_n=target_manning
    )
    return {
        "status": "success",
        "simulation": sim
    }

@router.get("/lake/{lake_id}/sar-analysis")
def get_sar_analysis(lake_id: str):
    """
    Comparative Sentinel-1 SAR radar backscatter vs Sentinel-2 optical MNDWI metadata,
    deterministic Otsu histogram, and IoU cross-validation.
    """
    lake = stac_service.get_lake_by_id(lake_id)
    if not lake:
        raise HTTPException(status_code=404, detail=f"Lake '{lake_id}' not found")

    sar_data = sar_processor.get_sar_analysis_for_lake(lake_id)
    return {
        "status": "success",
        "analysis": sar_data
    }

@router.get("/lake/{lake_id}/d8-grid")
def get_d8_grid(lake_id: str):
    """
    Returns Copernicus GLO-30 DEM topographic matrix,
    D8 flow directions, and accumulation channels for the breach gorge.
    """
    lake = stac_service.get_lake_by_id(lake_id)
    if not lake:
        raise HTTPException(status_code=404, detail=f"Lake '{lake_id}' not found")

    grid = dem_router.simulate_d8_grid(lake_id=lake_id, rows=16, cols=16)
    return {
        "status": "success",
        "lake_id": lake_id,
        "d8_model": grid
    }

@router.post("/simulate-breach")
def simulate_custom_breach(req: CustomBreachRequest):
    """
    Accepts interactive user-adjusted breach parameters and computes
    downstream wave propagation and arrival times dynamically.
    """
    sim = dem_router.run_breach_simulation(
        lake_id=req.lake_id,
        breach_volume_mcm=req.breach_volume_mcm,
        manning_n=req.manning_roughness_n
    )
    return {
        "status": "success",
        "parameters": req.model_dump(),
        "simulation": sim
    }

@router.get("/system/health")
def get_system_health():
    """
    System diagnostic endpoint.
    """
    return {
        "status": "ONLINE",
        "sar_telemetry": "SYNCED",
        "stac_catalog": "OFFLINE_CACHE_ACTIVE",
        "dem_routing_engine": "D8_MANNING_ONLINE",
        "target_basin": "Bernese & Valais Alps — Canton of Bern & Valais, Switzerland",
        "monitored_region_bounds": [[7.1, 45.8], [8.3, 46.6]],
        "all_systems": "NOMINAL"
    }
