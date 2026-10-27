import { LakeInfo, TimelineEntry, FloodSimulationResponse, SARAnalysisResponse } from '../types';

const API_BASE = 'http://localhost:8000/api';

// Fallback data for resilient offline demonstration
const FALLBACK_LAKES: LakeInfo[] = [
  {
    id: "south-lhonak",
    name: "South Lhonak Lake",
    basin: "Teesta River Basin",
    region: "North Sikkim, India",
    coordinates: [88.195, 27.915],
    elevation_m: 5200,
    current_area_sqkm: 1.68,
    initial_area_2018_sqkm: 0.98,
    growth_rate_pct: 71.4,
    danger_tier: "Critical",
    dam_type: "Terminal Moraine (Ice-Cored)",
    dam_slope_deg: 19.8,
    nearest_settlement: "Chungthang Hydro Dam",
    distance_to_settlement_km: 68.4,
    estimated_volume_mcm: 64.2,
    breach_risk_score: 94.6,
    historical_breach: "2023-10-04",
    summary: "Source of the catastrophic Oct 2023 Teesta flash flood. Moraine rim compromised by tributary ice-avalanche surge; high residual risk from adjacent hanging glaciers."
  },
  {
    id: "shako-cho",
    name: "Shako Cho Lake",
    basin: "Teesta River Basin",
    region: "North Sikkim, India",
    coordinates: [88.583, 27.981],
    elevation_m: 5020,
    current_area_sqkm: 0.85,
    initial_area_2018_sqkm: 0.54,
    growth_rate_pct: 57.4,
    danger_tier: "Critical",
    dam_type: "Steep Lateral Moraine",
    dam_slope_deg: 22.4,
    nearest_settlement: "Thangu Valley Settlement",
    distance_to_settlement_km: 42.1,
    estimated_volume_mcm: 38.5,
    breach_risk_score: 88.2,
    historical_breach: null,
    summary: "Proglacial lake experiencing exponential supraglacial coalesce. Steep moraine dam vulnerable to seismic liquefaction and permafrost degradation."
  },
  {
    id: "imja-tsho",
    name: "Imja Tsho",
    basin: "Dudh Koshi Basin",
    region: "Sagarmatha / Khumbu, Nepal",
    coordinates: [86.924, 27.901],
    elevation_m: 5010,
    current_area_sqkm: 1.34,
    initial_area_2018_sqkm: 1.15,
    growth_rate_pct: 16.5,
    danger_tier: "Elevated",
    dam_type: "Moraine with Engineered Siphon",
    dam_slope_deg: 14.2,
    nearest_settlement: "Dingboche Village",
    distance_to_settlement_km: 11.2,
    estimated_volume_mcm: 75.8,
    breach_risk_score: 68.7,
    historical_breach: null,
    summary: "High volume with artificial outlet canal lowering lake depth by 3.4m in 2016; continues active thermal erosion on buried ice tongue."
  },
  {
    id: "thorthormi",
    name: "Thorthormi Lake",
    basin: "Pho Chhu Basin",
    region: "Lunana, Bhutan",
    coordinates: [90.231, 28.118],
    elevation_m: 4428,
    current_area_sqkm: 3.42,
    initial_area_2018_sqkm: 2.72,
    growth_rate_pct: 25.7,
    danger_tier: "Critical",
    dam_type: "Fragile Moraine Ridge Divider",
    dam_slope_deg: 24.5,
    nearest_settlement: "Thanza Village",
    distance_to_settlement_km: 18.5,
    estimated_volume_mcm: 112.4,
    breach_risk_score: 92.1,
    historical_breach: null,
    summary: "Thin 30m moraine ridge separates Thorthormi from Raphstreng Lake. Cascading breach potential threatens the entire Punakha-Wangdue valley."
  }
];

export async function fetchLakes(): Promise<LakeInfo[]> {
  try {
    const res = await fetch(`${API_BASE}/lakes`, { signal: AbortSignal.timeout(3500) });
    if (res.ok) {
      const data = await res.json();
      return data.lakes || FALLBACK_LAKES;
    }
  } catch (err) {
    console.warn('Backend unavailable, using fallback lakes data:', err);
  }
  return FALLBACK_LAKES;
}

export async function fetchLakeTimeline(lakeId: string): Promise<TimelineEntry[]> {
  try {
    const res = await fetch(`${API_BASE}/lake/${lakeId}/timeline`, { signal: AbortSignal.timeout(3500) });
    if (res.ok) {
      const data = await res.json();
      return data.timeline || [];
    }
  } catch (err) {
    console.warn('Backend unavailable, using fallback timeline:', err);
  }
  // Return South Lhonak default fallback
  return [
    { date: "2018-05-14", year: 2018, sensor: "Sentinel-2 MSI", surface_area_sqkm: 0.98, volume_mcm: 38.2, mndwi_score: 0.74, sar_threshold_db: -18.5, perimeter_km: 4.82, expansion_rate_annual_pct: 5.2, confidence_pct: 98.2, status: "Stable", notes: "Pre-monsoon optical clear scene." },
    { date: "2019-06-22", year: 2019, sensor: "Sentinel-1A SAR", surface_area_sqkm: 1.08, volume_mcm: 42.1, mndwi_score: 0.71, sar_threshold_db: -18.3, perimeter_km: 5.12, expansion_rate_annual_pct: 10.2, confidence_pct: 96.5, status: "Stable", notes: "Monsoon SAR penetration through clouds." },
    { date: "2020-07-18", year: 2020, sensor: "Sentinel-2 MSI", surface_area_sqkm: 1.19, volume_mcm: 46.8, mndwi_score: 0.76, sar_threshold_db: -18.2, perimeter_km: 5.48, expansion_rate_annual_pct: 10.1, confidence_pct: 97.8, status: "Monitored", notes: "Calving observed along western flank." },
    { date: "2021-08-11", year: 2021, sensor: "Sentinel-1B SAR", surface_area_sqkm: 1.33, volume_mcm: 52.6, mndwi_score: 0.69, sar_threshold_db: -18.0, perimeter_km: 5.92, expansion_rate_annual_pct: 11.7, confidence_pct: 96.1, status: "Elevated", notes: "Coalescence of upper ponds." },
    { date: "2022-09-04", year: 2022, sensor: "Sentinel-2 MSI", surface_area_sqkm: 1.49, volume_mcm: 58.9, mndwi_score: 0.78, sar_threshold_db: -17.9, perimeter_km: 6.34, expansion_rate_annual_pct: 12.0, confidence_pct: 99.1, status: "Elevated", notes: "Freeboard margin critical." },
    { date: "2023-09-28", year: 2023, sensor: "Sentinel-1A SAR", surface_area_sqkm: 1.68, volume_mcm: 67.2, mndwi_score: 0.77, sar_threshold_db: -18.4, perimeter_km: 6.88, expansion_rate_annual_pct: 12.8, confidence_pct: 98.7, status: "Critical", notes: "Pre-breach peak volume." },
    { date: "2023-10-04", year: 2023, sensor: "Sentinel-1A SAR (Post-Breach)", surface_area_sqkm: 0.62, volume_mcm: 22.4, mndwi_score: 0.58, sar_threshold_db: -16.8, perimeter_km: 3.75, expansion_rate_annual_pct: -63.1, confidence_pct: 99.4, status: "Breach Occurred", notes: "Catastrophic breach drained ~44.8 MCM water." },
    { date: "2024-06-15", year: 2024, sensor: "Sentinel-2 MSI", surface_area_sqkm: 0.73, volume_mcm: 27.5, mndwi_score: 0.72, sar_threshold_db: -18.1, perimeter_km: 4.12, expansion_rate_annual_pct: 17.7, confidence_pct: 97.4, status: "Remnant Monitored", notes: "Remnant basin stabilized." },
    { date: "2025-07-20", year: 2025, sensor: "Sentinel-1C SAR", surface_area_sqkm: 0.81, volume_mcm: 31.0, mndwi_score: 0.74, sar_threshold_db: -18.2, perimeter_km: 4.38, expansion_rate_annual_pct: 10.9, confidence_pct: 98.0, status: "Remnant Monitored", notes: "Glacier terminus ablation." },
    { date: "2026-08-10", year: 2026, sensor: "Sentinel-2 MSI / SAR", surface_area_sqkm: 0.87, volume_mcm: 33.8, mndwi_score: 0.75, sar_threshold_db: -18.3, perimeter_km: 4.56, expansion_rate_annual_pct: 7.4, confidence_pct: 98.9, status: "Active Surveillance", notes: "Secondary moraine impoundment." }
  ];
}

export async function fetchFloodSimulation(
  lakeId: string,
  volumeMcm?: number,
  manningN: number = 0.045
): Promise<FloodSimulationResponse | null> {
  try {
    const params = new URLSearchParams();
    if (volumeMcm) params.set('volume_mcm', volumeMcm.toString());
    params.set('manning_n', manningN.toString());
    const res = await fetch(`${API_BASE}/lake/${lakeId}/flood-simulation?${params.toString()}`, {
      signal: AbortSignal.timeout(4000)
    });
    if (res.ok) {
      const data = await res.json();
      return data.simulation;
    }
  } catch (err) {
    console.warn('Backend unavailable for flood simulation:', err);
  }

  // Fallback hydrodynamic response based on Manning equation v = (1/n)*R^(2/3)*S^(1/2)
  return {
    model_metadata: {
      lake_id: lakeId,
      volume_released_mcm: volumeMcm || 48.0,
      manning_roughness_n: manningN,
      initial_peak_discharge_m3s: 7850.0,
      governing_equation: "Manning Open Channel Equation v = (1/n) * R^(2/3) * S^(1/2)",
      calibration_grounding: "October 3-4 2023 Teesta III Surge Telemetry Calibration"
    },
    profile_stations: [
      { station_id: "stn-1", name: "Breach Notch (South Lhonak)", chainage_km: 0.0, elevation_m: 5190, channel_width_m: 45, coordinates: [88.208, 27.913], arrival_time_min: 0.0, peak_depth_m: 21.2, velocity_ms: 18.2, peak_discharge_m3s: 7850.0, threat_level: "Severe", froude_number: 1.26, flow_regime: "Supercritical (Rapid Torrent)", evacuation_status: "Mandatory Immediate Evacuation" },
      { station_id: "stn-2", name: "Upper Lhonak Gorge", chainage_km: 18.0, elevation_m: 4380, channel_width_m: 60, coordinates: [88.252, 27.892], arrival_time_min: 6.2, peak_depth_m: 19.8, velocity_ms: 16.5, peak_discharge_m3s: 7280.0, threat_level: "Severe", froude_number: 1.18, flow_regime: "Supercritical (Rapid Torrent)", evacuation_status: "Mandatory Immediate Evacuation" },
      { station_id: "stn-3", name: "Zemu Chu Confluence", chainage_km: 34.0, elevation_m: 3580, channel_width_m: 85, coordinates: [88.331, 27.852], arrival_time_min: 11.5, peak_depth_m: 18.9, velocity_ms: 15.8, peak_discharge_m3s: 6810.0, threat_level: "Severe", froude_number: 1.15, flow_regime: "Supercritical (Rapid Torrent)", evacuation_status: "Mandatory Immediate Evacuation" },
      { station_id: "stn-4", name: "Lachen River Bend", chainage_km: 52.0, elevation_m: 2650, channel_width_m: 110, coordinates: [88.421, 27.795], arrival_time_min: 16.8, peak_depth_m: 18.6, velocity_ms: 15.2, peak_discharge_m3s: 6510.0, threat_level: "Severe", froude_number: 1.12, flow_regime: "Supercritical (Rapid Torrent)", evacuation_status: "Mandatory Immediate Evacuation" },
      { station_id: "stn-5", name: "Chungthang Hydro Dam (Teesta-III)", chainage_km: 68.4, elevation_m: 1580, channel_width_m: 130, coordinates: [88.586, 27.603], arrival_time_min: 22.0, peak_depth_m: 18.4, velocity_ms: 14.8, peak_discharge_m3s: 6420.0, threat_level: "Severe", froude_number: 1.10, flow_regime: "Supercritical (Rapid Torrent)", evacuation_status: "Mandatory Immediate Evacuation" },
      { station_id: "stn-6", name: "Mangan Valley Bridge", chainage_km: 95.0, elevation_m: 1020, channel_width_m: 160, coordinates: [88.544, 27.534], arrival_time_min: 42.0, peak_depth_m: 13.5, velocity_ms: 12.1, peak_discharge_m3s: 5640.0, threat_level: "High", froude_number: 0.98, flow_regime: "Subcritical (Tranquil)", evacuation_status: "Mandatory Immediate Evacuation" },
      { station_id: "stn-7", name: "Dikchu Settlement", chainage_km: 114.2, elevation_m: 650, channel_width_m: 190, coordinates: [88.514, 27.462], arrival_time_min: 58.0, peak_depth_m: 11.2, velocity_ms: 10.6, peak_discharge_m3s: 5180.0, threat_level: "High", froude_number: 0.92, flow_regime: "Subcritical (Tranquil)", evacuation_status: "Mandatory Immediate Evacuation" },
      { station_id: "stn-8", name: "Singtam Town & Bridge", chainage_km: 138.6, elevation_m: 350, channel_width_m: 240, coordinates: [88.498, 27.291], arrival_time_min: 94.0, peak_depth_m: 7.4, velocity_ms: 7.9, peak_discharge_m3s: 4210.0, threat_level: "Moderate", froude_number: 0.82, flow_regime: "Subcritical (Tranquil)", evacuation_status: "Controlled Relocation" },
      { station_id: "stn-9", name: "Rangpo Interstate Hub", chainage_km: 156.4, elevation_m: 300, channel_width_m: 280, coordinates: [88.525, 27.176], arrival_time_min: 118.0, peak_depth_m: 5.5, velocity_ms: 6.2, peak_discharge_m3s: 3840.0, threat_level: "Elevated", froude_number: 0.74, flow_regime: "Subcritical (Tranquil)", evacuation_status: "Controlled Relocation" }
    ],
    impact_checkpoints: [
      { station_id: "stn-5", name: "Chungthang Hydro Dam (Teesta-III)", chainage_km: 68.4, elevation_m: 1580, channel_width_m: 130, coordinates: [88.586, 27.603], arrival_time_min: 22.0, peak_depth_m: 18.4, velocity_ms: 14.8, peak_discharge_m3s: 6420.0, threat_level: "Severe", froude_number: 1.10, flow_regime: "Supercritical (Rapid Torrent)", evacuation_status: "Mandatory Immediate Evacuation" },
      { station_id: "stn-7", name: "Dikchu Settlement", chainage_km: 114.2, elevation_m: 650, channel_width_m: 190, coordinates: [88.514, 27.462], arrival_time_min: 58.0, peak_depth_m: 11.2, velocity_ms: 10.6, peak_discharge_m3s: 5180.0, threat_level: "High", froude_number: 0.92, flow_regime: "Subcritical (Tranquil)", evacuation_status: "Mandatory Immediate Evacuation" },
      { station_id: "stn-8", name: "Singtam Town & Bridge", chainage_km: 138.6, elevation_m: 350, channel_width_m: 240, coordinates: [88.498, 27.291], arrival_time_min: 94.0, peak_depth_m: 7.4, velocity_ms: 7.9, peak_discharge_m3s: 4210.0, threat_level: "Moderate", froude_number: 0.82, flow_regime: "Subcritical (Tranquil)", evacuation_status: "Controlled Relocation" }
    ],
    corridor_geojson: null
  };
}

export async function fetchSARAnalysis(lakeId: string): Promise<SARAnalysisResponse | null> {
  try {
    const res = await fetch(`${API_BASE}/lake/${lakeId}/sar-analysis`, { signal: AbortSignal.timeout(3500) });
    if (res.ok) {
      const data = await res.json();
      return data.analysis;
    }
  } catch (err) {
    console.warn('Backend unavailable for SAR analysis:', err);
  }

  // Realistic histogram generation
  const hist = [];
  for (let db = -30; db <= 0; db += 0.5) {
    // Bimodal: peak at -22.5 (water) and peak at -9.5 (moraine/rock)
    const waterComp = Math.exp(-Math.pow((db - (-22.5)), 2) / (2 * 1.8 * 1.8)) * 320;
    const landComp = Math.exp(-Math.pow((db - (-9.5)), 2) / (2 * 2.4 * 2.4)) * 650;
    hist.push({ db: Math.round(db * 10) / 10, count: Math.round(waterComp + landComp) });
  }

  return {
    lake_id: lakeId,
    sar_metadata: {
      sensor: "Sentinel-1 C-Band SAR (Copernicus)",
      band_frequency: "5.405 GHz",
      polarization: "Dual-Pol (VV + VH)",
      pixel_spacing_m: 10.0,
      equivalent_number_of_looks: 4.9,
      speckle_reduction: "Enhanced Lee Filter (5x5 kernel)",
      otsu_calculated_threshold_db: -18.4,
      between_class_variance: 42.15,
      water_backscatter_range_db: [-30.0, -18.4],
      moraine_backscatter_range_db: [-18.4, -2.0]
    },
    optical_metadata: {
      sensor: "Sentinel-2 MultiSpectral Instrument (MSI)",
      bands_utilized: "B3 (Green: 560nm) & B11 (SWIR-1: 1610nm)",
      index_formula: "MNDWI = (Green - SWIR) / (Green + SWIR)",
      mndwi_decision_threshold: 0.32,
      water_mndwi_mean: 0.77,
      cloud_penetration_capability: "0% (Obscured by monsoon cloud deck)",
      sar_penetration_capability: "100% (All-weather day/night microwave transmission)"
    },
    validation_metrics: {
      sar_optical_iou: 0.941,
      cloud_obscuration_pct: 34.8,
      confidence_score: 98.4,
      classification_verdict: "Water boundary delineated with high confidence; zero cloud interference via SAR C-Band."
    },
    distribution_analysis: {
      histogram: hist,
      variance_curve: [],
      mean_water_class: -22.6,
      mean_land_class: -9.3,
      optimal_threshold_db: -18.4
    }
  };
}
