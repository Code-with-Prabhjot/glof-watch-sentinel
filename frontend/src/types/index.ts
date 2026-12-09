export type DangerTier = 'Critical' | 'Elevated' | 'Stable' | 'CRITICAL' | 'ELEVATED' | 'STABLE';
export type EngineMode = 'live' | 'snapshot';

export interface LakeRiskAssessment {
  lake_name: string;
  composite_hazard_score: number;
  danger_tier: DangerTier;
  alert_color: string;
  weights: {
    w1_expansion_rate: number;
    w2_dam_slope: number;
    w3_proximity_penalty: number;
    w4_lake_volume: number;
  };
  raw_inputs: {
    growth_rate_pct: number;
    dam_slope_deg: number;
    distance_to_settlement_km: number;
    estimated_volume_mcm: number;
  };
  normalized_components: {
    expansion_velocity_score: number;
    dam_slope_score: number;
    proximity_penalty_score: number;
    lake_volume_score: number;
  };
  weighted_contributions: {
    expansion_velocity: number;
    dam_slope: number;
    proximity_penalty: number;
    lake_volume: number;
  };
  recommended_action: string;
}

export interface LakeInfo {
  id: string;
  name: string;
  basin: string;
  region: string;
  coordinates: [number, number];
  elevation_m: number;
  current_area_sqkm: number;
  initial_area_2018_sqkm: number;
  growth_rate_pct: number;
  danger_tier: DangerTier;
  dam_type: string;
  dam_slope_deg: number;
  nearest_settlement: string;
  distance_to_settlement_km: number;
  estimated_volume_mcm: number;
  hazard_score?: number;
  breach_risk_score: number;
  historical_breach: string | null;
  summary: string;
  risk_assessment?: LakeRiskAssessment;
}

export interface TimelineEntry {
  date: string;
  year: number;
  sensor: string;
  sensor_utilized?: string;
  surface_area_sqkm: number;
  volume_mcm: number;
  mndwi_score: number;
  sar_threshold_db?: number | null;
  optical_threshold?: string;
  threshold?: string;
  perimeter_km: number;
  expansion_rate_annual_pct: number;
  confidence_pct: number;
  status: string;
  notes: string;
}

export interface ProfileStation {
  station_id: string;
  name: string;
  chainage_km: number;
  elevation_m: number;
  channel_width_m: number;
  coordinates: [number, number];
  arrival_time_min: number;
  peak_depth_m: number;
  velocity_ms: number;
  peak_discharge_m3s: number;
  threat_level: 'Severe' | 'High' | 'Moderate' | 'Elevated';
  froude_number: number;
  flow_regime: string;
  evacuation_status: string;
}

export interface FloodSimulationResponse {
  model_metadata: {
    lake_id: string;
    volume_released_mcm: number;
    manning_roughness_n: number;
    initial_peak_discharge_m3s: number;
    governing_equation: string;
    calibration_grounding: string;
  };
  profile_stations: ProfileStation[];
  impact_checkpoints: ProfileStation[];
  corridor_geojson: any;
}

export interface SARAnalysisResponse {
  lake_id: string;
  sar_metadata: {
    sensor: string;
    band_frequency: string;
    polarization: string;
    pixel_spacing_m: number;
    equivalent_number_of_looks: number;
    speckle_reduction: string;
    otsu_calculated_threshold_db: number;
    between_class_variance: number;
    water_backscatter_range_db: [number, number];
    moraine_backscatter_range_db: [number, number];
  };
  optical_metadata: {
    sensor: string;
    bands_utilized: string;
    index_formula: string;
    mndwi_decision_threshold: number;
    water_mndwi_mean: number;
    cloud_penetration_capability: string;
    sar_penetration_capability: string;
  };
  validation_metrics: {
    sar_optical_iou: number;
    sorensen_dice?: number;
    precision?: number;
    recall?: number;
    commission_error_pct?: number;
    shadow_commission_error_pct?: number;
    extracted_area_sqkm?: number;
    ground_truth_area_sqkm?: number;
    cloud_obscuration_pct?: number;
    confidence_score: number;
    classification_verdict: string;
  };
  distribution_analysis: {
    histogram: Array<{ db: number; count: number }>;
    variance_curve?: Array<{ db: number; variance: number }>;
    mean_water_class: number;
    mean_land_class: number;
    optimal_threshold_db: number;
  };
}
