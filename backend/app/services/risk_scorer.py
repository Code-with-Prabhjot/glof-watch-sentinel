"""
Risk Scorer: Multi-Factor Glacial Lake Hazard Assessment
Computes the composite GLOF hazard score:
R_GLOF = w1*(dA/dt) + w2*(alpha_dam) + w3*(1/D_settlement) + w4*(V_lake)
Normalizes parameters and produces radar breakdown and sensitivity metrics.
"""

from typing import Dict, Any

class RiskScorer:
    def __init__(
        self,
        w1: float = 0.30,  # Area expansion velocity weight
        w2: float = 0.25,  # Dam slope weight
        w3: float = 0.25,  # Settlement proximity penalty weight
        w4: float = 0.20   # Impounded volume weight
    ):
        self.w1 = w1
        self.w2 = w2
        self.w3 = w3
        self.w4 = w4

    def compute_risk(
        self,
        lake_name: str,
        growth_rate_pct: float,
        dam_slope_deg: float,
        distance_to_settlement_km: float,
        estimated_volume_mcm: float
    ) -> Dict[str, Any]:
        """
        Calculates normalized composite hazard score R_GLOF (0 - 100).
        """
        # 1. Expansion velocity normalization (0% -> 0, 25%+ -> 100)
        norm_expansion = min(100.0, max(0.0, (growth_rate_pct / 20.0) * 100.0))

        # 2. Dam slope normalization (5 deg -> 0, 30 deg -> 100)
        norm_slope = min(100.0, max(0.0, ((dam_slope_deg - 5.0) / 25.0) * 100.0))

        # 3. Proximity penalty: 1 / D_settlement
        # 10 km or closer -> 100, 100 km -> 10, 150 km -> 5
        dist = max(1.0, distance_to_settlement_km)
        proximity_factor = (1.0 / dist) * 1000.0  # e.g., 10km -> 100, 68km -> 14.7, 18km -> 55.5
        norm_proximity = min(100.0, max(5.0, proximity_factor))

        # 4. Volume normalization (0 MCM -> 0, 120 MCM -> 100)
        norm_volume = min(100.0, max(0.0, (estimated_volume_mcm / 110.0) * 100.0))

        # Composite Hazard Score
        composite_score = (
            self.w1 * norm_expansion +
            self.w2 * norm_slope +
            self.w3 * norm_proximity +
            self.w4 * norm_volume
        )
        composite_score = round(min(100.0, max(0.0, composite_score)), 1)

        # Danger Tier Classification
        if composite_score >= 80.0:
            danger_tier = "Critical"
            alert_color = "#ef4444"
            recommended_action = "Continuous Radar Telemetry + Downstream Automated Early Warning Systems Armed"
        elif composite_score >= 60.0:
            danger_tier = "Elevated"
            alert_color = "#f59e0b"
            recommended_action = "Bi-weekly Sentinel Pass Inversion + Freeboard Siphon Channel Assessment"
        else:
            danger_tier = "Stable"
            alert_color = "#10b981"
            recommended_action = "Seasonal Post-Monsoon Optical Screening"

        return {
            "lake_name": lake_name,
            "composite_hazard_score": composite_score,
            "danger_tier": danger_tier,
            "alert_color": alert_color,
            "weights": {
                "w1_expansion_rate": self.w1,
                "w2_dam_slope": self.w2,
                "w3_proximity_penalty": self.w3,
                "w4_lake_volume": self.w4
            },
            "raw_inputs": {
                "growth_rate_pct": growth_rate_pct,
                "dam_slope_deg": dam_slope_deg,
                "distance_to_settlement_km": distance_to_settlement_km,
                "estimated_volume_mcm": estimated_volume_mcm
            },
            "normalized_components": {
                "expansion_velocity_score": round(norm_expansion, 1),
                "dam_slope_score": round(norm_slope, 1),
                "proximity_penalty_score": round(norm_proximity, 1),
                "lake_volume_score": round(norm_volume, 1)
            },
            "weighted_contributions": {
                "expansion_velocity": round(self.w1 * norm_expansion, 1),
                "dam_slope": round(self.w2 * norm_slope, 1),
                "proximity_penalty": round(self.w3 * norm_proximity, 1),
                "lake_volume": round(self.w4 * norm_volume, 1)
            },
            "recommended_action": recommended_action
        }

risk_scorer = RiskScorer()
