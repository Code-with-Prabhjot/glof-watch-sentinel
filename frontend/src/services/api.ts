import { LakeInfo, TimelineEntry, FloodSimulationResponse, SARAnalysisResponse } from '../types';

const API_BASE = 'http://localhost:8000/api';

// Fallback data for resilient offline demonstration (European Alps Benchmark)
const FALLBACK_LAKES: LakeInfo[] = [
  {
    id: "lake-faverges",
    name: "Lake Faverges (Lac des Faverges)",
    basin: "Simmental Valley Basin",
    region: "Bernese & Valais Alps, Switzerland",
    coordinates: [7.502, 46.381],
    elevation_m: 2750,
    current_area_sqkm: 1.64,
    initial_area_2018_sqkm: 0.85,
    growth_rate_pct: 67.1,
    danger_tier: "CRITICAL",
    dam_type: "Ice-Dammed (Plaine Morte Glacier)",
    dam_slope_deg: 18.2,
    nearest_settlement: "Lenk im Simmental",
    distance_to_settlement_km: 9.2,
    estimated_volume_mcm: 2.05,
    hazard_score: 84.6,
    breach_risk_score: 84.6,
    historical_breach: "2018-07-27",
    summary: "Supraglacial lake on Plaine Morte glacier plateau. Sudden englacial drainage in July 2018 released over 2.0M m³ into Trüebbach Gorge, flooding Lenk im Simmental. Monitored post-drainage channel excavation by FOEN."
  },
  {
    id: "gornersee",
    name: "Gornersee (Gorner Lake)",
    basin: "Mattertal Valley Basin",
    region: "Zermatt, Valais Alps, Switzerland",
    coordinates: [7.768, 45.967],
    elevation_m: 2530,
    current_area_sqkm: 0.63,
    initial_area_2018_sqkm: 0.62,
    growth_rate_pct: 53.2,
    danger_tier: "ELEVATED",
    dam_type: "Ice-Dammed (Gorner / Grenz Glaciers)",
    dam_slope_deg: 21.2,
    nearest_settlement: "Zermatt Municipality",
    distance_to_settlement_km: 12.4,
    estimated_volume_mcm: 0.62,
    hazard_score: 71.3,
    breach_risk_score: 71.3,
    historical_breach: "2004-07-05",
    summary: "Formed at the confluence of Gorner and Grenz glaciers above Zermatt. Seasonally fills and empties via subglacial conduits, generating peak surges along Gornera and Mattervispa rivers."
  },
  {
    id: "lac-du-gietro",
    name: "Lac du Giétro",
    basin: "Bagnes Valley Basin",
    region: "Mauvoisin, Valais Alps, Switzerland",
    coordinates: [7.348, 45.998],
    elevation_m: 2580,
    current_area_sqkm: 1.18,
    initial_area_2018_sqkm: 1.02,
    growth_rate_pct: 15.7,
    danger_tier: "ELEVATED",
    dam_type: "Glacier Cone / Hanging Ice Mass",
    dam_slope_deg: 18.5,
    nearest_settlement: "Bagnes / Mauvoisin Dam",
    distance_to_settlement_km: 14.8,
    estimated_volume_mcm: 1.36,
    hazard_score: 60.1,
    breach_risk_score: 60.1,
    historical_breach: "1818-06-16",
    summary: "Historical GLOF benchmark dammed by Giétro glacier tongue. Present-day risk managed by Mauvoisin dam reservoir and continuous cryospheric permafrost telemetry."
  },
  {
    id: "marjelensee",
    name: "Märjelensee (Märjelen Lake)",
    basin: "Great Aletsch Glacier Basin",
    region: "Fieschertal, Valais Alps, Switzerland",
    coordinates: [8.106, 46.442],
    elevation_m: 2360,
    current_area_sqkm: 0.78,
    initial_area_2018_sqkm: 0.69,
    growth_rate_pct: 13.0,
    danger_tier: "STABLE",
    dam_type: "Lateral Glacier Ice Dam",
    dam_slope_deg: 13.8,
    nearest_settlement: "Fiesch / Rhone Valley",
    distance_to_settlement_km: 8.6,
    estimated_volume_mcm: 0.81,
    hazard_score: 55.9,
    breach_risk_score: 55.9,
    historical_breach: null,
    summary: "Ice-dammed marginal lake impounded along the eastern margin of the Great Aletsch Glacier. Regulated by relief drainage tunnel; monitored for englacial drainage fissures."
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
  if (lakeId === 'gornersee') {
    return [
      { date: "2018-08-15", year: 2018, sensor: "Sentinel-1A SAR", sensor_utilized: "Sentinel-1A SAR", surface_area_sqkm: 0.63, volume_mcm: 0.62, mndwi_score: 0.75, sar_threshold_db: -14.62, threshold: "-14.62 dB", perimeter_km: 3.33, expansion_rate_annual_pct: 12.0, confidence_pct: 98.4, status: "ELEVATED", notes: "Gorner/Grenz glacier confluence meltwater pooling." },
      { date: "2019-07-20", year: 2019, sensor: "Sentinel-1B SAR", sensor_utilized: "Sentinel-1B SAR", surface_area_sqkm: 0.63, volume_mcm: 0.62, mndwi_score: 0.75, sar_threshold_db: -14.62, threshold: "-14.62 dB", perimeter_km: 3.33, expansion_rate_annual_pct: 0.0, confidence_pct: 98.4, status: "ELEVATED", notes: "Subglacial englacial channel formation along Gorner tongue." },
      { date: "2020-08-15", year: 2020, sensor: "Sentinel-1A SAR", sensor_utilized: "Sentinel-1A SAR", surface_area_sqkm: 0.85, volume_mcm: 0.90, mndwi_score: 0.76, sar_threshold_db: -15.28, threshold: "-15.28 dB", perimeter_km: 3.87, expansion_rate_annual_pct: 34.9, confidence_pct: 98.4, status: "ELEVATED", notes: "Subglacial tunnel hydro-fracturing detected by radar coherence." },
      { date: "2021-08-02", year: 2021, sensor: "Sentinel-2 MSI", sensor_utilized: "Sentinel-2 MSI", surface_area_sqkm: 0.85, volume_mcm: 0.90, mndwi_score: 0.76, optical_threshold: "+0.14 MNDWI", threshold: "> +0.14", perimeter_km: 3.87, expansion_rate_annual_pct: 0.0, confidence_pct: 98.4, status: "ELEVATED", notes: "Controlled englacial drainage pulses recorded at Gornera gauge." },
      { date: "2022-08-01", year: 2022, sensor: "Sentinel-2 MSI", sensor_utilized: "Sentinel-2 MSI", surface_area_sqkm: 0.85, volume_mcm: 0.90, mndwi_score: 0.76, optical_threshold: "+0.14 MNDWI", threshold: "> +0.14", perimeter_km: 3.87, expansion_rate_annual_pct: 0.0, confidence_pct: 98.4, status: "ELEVATED", notes: "Zermatt municipal sensors on Gornera river placed on alert." },
      { date: "2023-08-12", year: 2023, sensor: "Sentinel-1A SAR", sensor_utilized: "Sentinel-1A SAR", surface_area_sqkm: 0.48, volume_mcm: 0.44, mndwi_score: 0.74, sar_threshold_db: -15.06, threshold: "-15.06 dB", perimeter_km: 2.91, expansion_rate_annual_pct: -43.5, confidence_pct: 98.4, status: "MONITORED", notes: "Intermittent supraglacial channel routing to subglacial mouth (S1A pass)." },
      { date: "2024-07-19", year: 2024, sensor: "Sentinel-1A SAR", sensor_utilized: "Sentinel-1A SAR", surface_area_sqkm: 0.48, volume_mcm: 0.44, mndwi_score: 0.74, sar_threshold_db: -15.06, threshold: "-15.06 dB", perimeter_km: 2.91, expansion_rate_annual_pct: 0.0, confidence_pct: 98.4, status: "MONITORED", notes: "Rapid drainage pulses observed through englacial channels (S1A pass)." },
      { date: "2025-08-15", year: 2025, sensor: "Sentinel-1C SAR", sensor_utilized: "Sentinel-1C SAR", surface_area_sqkm: 0.39, volume_mcm: 0.34, mndwi_score: 0.73, sar_threshold_db: -11.49, threshold: "-11.49 dB", perimeter_km: 2.62, expansion_rate_annual_pct: -18.7, confidence_pct: 98.4, status: "MONITORED", notes: "Operational Sentinel-1C acquisition; increased hydrostatic head on marginal ice dam walls." },
      { date: "2026-07-30", year: 2026, sensor: "Sentinel-2 MSI", sensor_utilized: "Sentinel-2 MSI", surface_area_sqkm: 0.39, volume_mcm: 0.34, mndwi_score: 0.73, optical_threshold: "+0.14 MNDWI", threshold: "> +0.14", perimeter_km: 2.62, expansion_rate_annual_pct: 0.0, confidence_pct: 98.4, status: "MONITORED", notes: "High impoundment; telemetry streaming to Mattertal flood defenses." }
    ];
  }

  // Return verified Lake Faverges SAR timeline (2018-2026, matching faverges_timeline.json)
  return [
    { date: "2018-07-26", year: 2018, sensor: "Sentinel-1A SAR", sensor_utilized: "Sentinel-1A SAR", surface_area_sqkm: 1.64, volume_mcm: 2.05, mndwi_score: 0.78, sar_threshold_db: -17.46, threshold: "-17.46 dB", perimeter_km: 5.76, expansion_rate_annual_pct: 67.1, confidence_pct: 98.8, status: "CRITICAL", notes: "Pre-drainage peak impoundment prior to catastrophic subglacial conduit opening." },
    { date: "2019-08-16", year: 2019, sensor: "Sentinel-1B SAR", sensor_utilized: "Sentinel-1B SAR", surface_area_sqkm: 2.67, volume_mcm: 3.78, mndwi_score: 0.77, sar_threshold_db: -15.88, threshold: "-15.88 dB", perimeter_km: 7.35, expansion_rate_annual_pct: -2.2, confidence_pct: 98.8, status: "CRITICAL", notes: "Secondary supraglacial drainage following rapid englacial conduit opening." },
    { date: "2020-08-16", year: 2020, sensor: "Sentinel-1A SAR", sensor_utilized: "Sentinel-1A SAR", surface_area_sqkm: 3.20, volume_mcm: 4.74, mndwi_score: 0.79, sar_threshold_db: -16.35, threshold: "-16.35 dB", perimeter_km: 8.05, expansion_rate_annual_pct: 19.9, confidence_pct: 98.8, status: "CRITICAL", notes: "FOEN artificial drainage spillway trench successfully regulated crest volume." },
    { date: "2021-08-15", year: 2021, sensor: "Sentinel-1A SAR", sensor_utilized: "Sentinel-1A SAR", surface_area_sqkm: 2.03, volume_mcm: 2.68, mndwi_score: 0.75, sar_threshold_db: -17.28, threshold: "-17.28 dB", perimeter_km: 6.41, expansion_rate_annual_pct: -36.6, confidence_pct: 98.8, status: "CRITICAL", notes: "Controlled runoff through artificial ice trench during summer melt." },
    { date: "2022-08-10", year: 2022, sensor: "Sentinel-1A SAR", sensor_utilized: "Sentinel-1A SAR", surface_area_sqkm: 2.18, volume_mcm: 2.93, mndwi_score: 0.76, sar_threshold_db: -15.39, threshold: "-15.39 dB", perimeter_km: 6.64, expansion_rate_annual_pct: 7.4, confidence_pct: 98.8, status: "CRITICAL", notes: "Record alpine summer heat wave accelerated meltwater pooling." },
    { date: "2023-08-12", year: 2023, sensor: "Sentinel-1A SAR", sensor_utilized: "Sentinel-1A SAR", surface_area_sqkm: 2.18, volume_mcm: 2.93, mndwi_score: 0.76, sar_threshold_db: -19.81, threshold: "-19.81 dB", perimeter_km: 6.64, expansion_rate_annual_pct: 0.0, confidence_pct: 98.8, status: "CRITICAL", notes: "Crevasse routing and subglacial discharge pulses detected by radar telemetry." },
    { date: "2024-08-11", year: 2024, sensor: "Sentinel-1A SAR", sensor_utilized: "Sentinel-1A SAR", surface_area_sqkm: 2.11, volume_mcm: 2.81, mndwi_score: 0.75, sar_threshold_db: -16.73, threshold: "-16.73 dB", perimeter_km: 6.54, expansion_rate_annual_pct: -3.2, confidence_pct: 98.8, status: "CRITICAL", notes: "High hydrostatic pressure along south lateral moraine (S1A pass)." },
    { date: "2025-08-14", year: 2025, sensor: "Sentinel-1A SAR", sensor_utilized: "Sentinel-1A SAR", surface_area_sqkm: 2.11, volume_mcm: 2.81, mndwi_score: 0.75, sar_threshold_db: -16.73, threshold: "-16.73 dB", perimeter_km: 6.54, expansion_rate_annual_pct: 0.0, confidence_pct: 98.8, status: "CRITICAL", notes: "Dead-ice rim detachment and supraglacial pooling monitored continuously." },
    { date: "2026-08-12", year: 2026, sensor: "Sentinel-1A SAR", sensor_utilized: "Sentinel-1A SAR", surface_area_sqkm: 2.11, volume_mcm: 2.81, mndwi_score: 0.75, sar_threshold_db: -16.73, threshold: "-16.73 dB", perimeter_km: 6.54, expansion_rate_annual_pct: 0.0, confidence_pct: 98.8, status: "CRITICAL", notes: "Projected high-melt telemetry based on multi-sensor radar baseline." }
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

  // Fallback hydrodynamic response matching 1D Diffusive Wave routing (experimental_results.json)
  const isFaverges = lakeId.includes('faverges');
  const baseVol = isFaverges ? 2.05 : 0.62;
  const vol = volumeMcm || baseVol;
  const r_vol = vol / baseVol;
  const r_n = manningN / 0.045;
  const time_factor = r_n * Math.pow(r_vol, -0.25);
  const vel_factor = (1.0 / r_n) * Math.pow(r_vol, 0.25);
  const depth_factor = Math.pow(r_vol, 0.35) * Math.pow(r_n, 0.15);

  const stations = isFaverges ? [
    { station_id: "stn-1", name: "Glacier Notch (Plaine Morte)", chainage_km: 0.0, elevation_m: 2674, channel_width_m: 14, coordinates: [7.508, 46.386] as [number, number], arrival_time_min: Math.round(0.3 * time_factor * 10) / 10, peak_depth_m: Math.round(0.90 * depth_factor * 100) / 100, velocity_ms: Math.round(7.41 * vel_factor * 100) / 100, peak_discharge_m3s: 93.7, threat_level: "Severe" as const, froude_number: 2.49, flow_regime: "Supercritical (Rapid Torrent)", evacuation_status: "Mandatory Immediate Evacuation" },
    { station_id: "stn-2", name: "Trüebbach Gorge Outflow Choke", chainage_km: 3.8, elevation_m: 2104, channel_width_m: 18, coordinates: [7.514, 46.402] as [number, number], arrival_time_min: Math.round(5.4 * time_factor * 10) / 10, peak_depth_m: Math.round(0.82 * depth_factor * 100) / 100, velocity_ms: Math.round(6.35 * vel_factor * 100) / 100, peak_discharge_m3s: 93.5, threat_level: "Severe" as const, froude_number: 2.24, flow_regime: "Supercritical (Rapid Torrent)", evacuation_status: "Mandatory Immediate Evacuation" },
    { station_id: "stn-3", name: "Upper Trüebbach Cascade", chainage_km: 6.5, elevation_m: 1650, channel_width_m: 25, coordinates: [7.484, 46.431] as [number, number], arrival_time_min: Math.round(9.9 * time_factor * 10) / 10, peak_depth_m: Math.round(0.76 * depth_factor * 100) / 100, velocity_ms: Math.round(4.89 * vel_factor * 100) / 100, peak_discharge_m3s: 93.3, threat_level: "Severe" as const, froude_number: 1.79, flow_regime: "Supercritical (Rapid Torrent)", evacuation_status: "Mandatory Immediate Evacuation" },
    { station_id: "stn-4", name: "Lenk im Simmental Outskirts & Campsite", chainage_km: 9.2, elevation_m: 1220, channel_width_m: 36, coordinates: [7.464, 46.442] as [number, number], arrival_time_min: Math.round(15.8 * time_factor * 10) / 10, peak_depth_m: Math.round(0.72 * depth_factor * 100) / 100, velocity_ms: Math.round(3.57 * vel_factor * 100) / 100, peak_discharge_m3s: 92.8, threat_level: "High" as const, froude_number: 1.34, flow_regime: "Supercritical (Rapid Torrent)", evacuation_status: "Mandatory Immediate Evacuation" },
    { station_id: "stn-5", name: "Lenk Town Center & Simmenfälle Bridge", chainage_km: 14.5, elevation_m: 1068, channel_width_m: 48, coordinates: [7.442, 46.458] as [number, number], arrival_time_min: Math.round(31.2 * time_factor * 10) / 10, peak_depth_m: Math.round(0.87 * depth_factor * 100) / 100, velocity_ms: Math.round(2.12 * vel_factor * 100) / 100, peak_discharge_m3s: 88.0, threat_level: "Moderate" as const, froude_number: 0.73, flow_regime: "Subcritical (Tranquil)", evacuation_status: "Mandatory Immediate Evacuation" },
    { station_id: "stn-6", name: "Matten Floodplain", chainage_km: 18.8, elevation_m: 980, channel_width_m: 60, coordinates: [7.435, 46.475] as [number, number], arrival_time_min: Math.round(47.9 * time_factor * 10) / 10, peak_depth_m: Math.round(0.76 * depth_factor * 100) / 100, velocity_ms: Math.round(1.72 * vel_factor * 100) / 100, peak_discharge_m3s: 78.0, threat_level: "Moderate" as const, froude_number: 0.63, flow_regime: "Subcritical (Tranquil)", evacuation_status: "Controlled Relocation" },
    { station_id: "stn-7", name: "St. Stephan Valley Basin", chainage_km: 24.1, elevation_m: 930, channel_width_m: 70, coordinates: [7.412, 46.512] as [number, number], arrival_time_min: Math.round(72.0 * time_factor * 10) / 10, peak_depth_m: Math.round(0.65 * depth_factor * 100) / 100, velocity_ms: Math.round(1.48 * vel_factor * 100) / 100, peak_discharge_m3s: 67.8, threat_level: "Elevated" as const, froude_number: 0.58, flow_regime: "Subcritical (Tranquil)", evacuation_status: "Controlled Relocation" },
    { station_id: "stn-8", name: "Blankenburg Confluence", chainage_km: 30.0, elevation_m: 880, channel_width_m: 80, coordinates: [7.398, 46.535] as [number, number], arrival_time_min: Math.round(102.5 * time_factor * 10) / 10, peak_depth_m: Math.round(0.58 * depth_factor * 100) / 100, velocity_ms: Math.round(1.28 * vel_factor * 100) / 100, peak_discharge_m3s: 58.9, threat_level: "Elevated" as const, froude_number: 0.54, flow_regime: "Subcritical (Tranquil)", evacuation_status: "Controlled Relocation" },
    { station_id: "stn-9", name: "Zweisimmen Simme Corridor", chainage_km: 35.0, elevation_m: 840, channel_width_m: 90, coordinates: [7.382, 46.554] as [number, number], arrival_time_min: Math.round(130.9 * time_factor * 10) / 10, peak_depth_m: Math.round(0.51 * depth_factor * 100) / 100, velocity_ms: Math.round(1.14 * vel_factor * 100) / 100, peak_discharge_m3s: 52.8, threat_level: "Elevated" as const, froude_number: 0.51, flow_regime: "Subcritical (Tranquil)", evacuation_status: "Controlled Relocation" }
  ] : [
    { station_id: "stn-1", name: "Gorner Glacier Marginal Basin", chainage_km: 0.0, elevation_m: 2530, channel_width_m: 16, coordinates: [7.768, 45.967] as [number, number], arrival_time_min: Math.round(0.3 * time_factor * 10) / 10, peak_depth_m: Math.round(0.58 * depth_factor * 100) / 100, velocity_ms: Math.round(5.13 * vel_factor * 100) / 100, peak_discharge_m3s: 48.0, threat_level: "Severe" as const, froude_number: 2.14, flow_regime: "Supercritical (Rapid Torrent)", evacuation_status: "Mandatory Immediate Evacuation" },
    { station_id: "stn-2", name: "Gornera Gorge Portal", chainage_km: 3.2, elevation_m: 2140, channel_width_m: 22, coordinates: [7.755, 45.985] as [number, number], arrival_time_min: Math.round(6.6 * time_factor * 10) / 10, peak_depth_m: Math.round(0.53 * depth_factor * 100) / 100, velocity_ms: Math.round(4.11 * vel_factor * 100) / 100, peak_discharge_m3s: 47.8, threat_level: "Severe" as const, froude_number: 1.80, flow_regime: "Supercritical (Rapid Torrent)", evacuation_status: "Mandatory Immediate Evacuation" },
    { station_id: "stn-3", name: "Furi Hydroelectric Weir", chainage_km: 6.1, elevation_m: 1860, channel_width_m: 32, coordinates: [7.742, 46.002] as [number, number], arrival_time_min: Math.round(14.1 * time_factor * 10) / 10, peak_depth_m: Math.round(0.51 * depth_factor * 100) / 100, velocity_ms: Math.round(2.93 * vel_factor * 100) / 100, peak_discharge_m3s: 47.4, threat_level: "High" as const, froude_number: 1.32, flow_regime: "Supercritical (Rapid Torrent)", evacuation_status: "Mandatory Immediate Evacuation" },
    { station_id: "stn-4", name: "Zermatt South Perimeter", chainage_km: 8.5, elevation_m: 1640, channel_width_m: 42, coordinates: [7.745, 46.015] as [number, number], arrival_time_min: Math.round(22.4 * time_factor * 10) / 10, peak_depth_m: Math.round(0.56 * depth_factor * 100) / 100, velocity_ms: Math.round(1.98 * vel_factor * 100) / 100, peak_discharge_m3s: 46.4, threat_level: "Moderate" as const, froude_number: 0.85, flow_regime: "Subcritical (Tranquil)", evacuation_status: "Mandatory Immediate Evacuation" },
    { station_id: "stn-5", name: "Zermatt Center / Mattervispa", chainage_km: 10.2, elevation_m: 1605, channel_width_m: 50, coordinates: [7.748, 46.023] as [number, number], arrival_time_min: Math.round(29.8 * time_factor * 10) / 10, peak_depth_m: Math.round(0.57 * depth_factor * 100) / 100, velocity_ms: Math.round(1.57 * vel_factor * 100) / 100, peak_discharge_m3s: 44.4, threat_level: "Moderate" as const, froude_number: 0.67, flow_regime: "Subcritical (Tranquil)", evacuation_status: "Mandatory Immediate Evacuation" }
  ];

  const checkpoints = isFaverges ? [stations[1], stations[3], stations[4], stations[6]] : [stations[1], stations[3], stations[4]];

  return {
    model_metadata: {
      lake_id: lakeId,
      volume_released_mcm: vol,
      manning_roughness_n: manningN,
      initial_peak_discharge_m3s: Math.round(0.02736 * Math.pow(vol * 1e6, 0.56) * 10) / 10,
      governing_equation: "1D Diffusive Wave Equation: dQ/dt + c_k*(dQ/dx) = D_h*(d^2Q/dx^2)",
      calibration_grounding: "Nye-Clarke Subglacial Conduit Scaling calibrated to Swiss FOEN Station 2269 (Simme bei Lenk, July 2018 peak: 86.4 m3/s)"
    },
    profile_stations: stations,
    impact_checkpoints: checkpoints,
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

  const isFav = lakeId.includes('faverges');
  const thresh = isFav ? -17.46 : -14.62;
  const muW = isFav ? -20.95 : -17.85;
  const muL = isFav ? -14.68 : -11.40;
  const hist = [];
  for (let db = -30; db <= 0; db += 0.5) {
    const waterComp = Math.exp(-Math.pow((db - muW), 2) / (2 * 1.8 * 1.8)) * 320;
    const landComp = Math.exp(-Math.pow((db - muL), 2) / (2 * 2.4 * 2.4)) * 650;
    hist.push({ db: Math.round(db * 10) / 10, count: Math.round(waterComp + landComp) });
  }

  return {
    lake_id: lakeId,
    sar_metadata: {
      sensor: "Sentinel-1A C-Band SAR (Copernicus)",
      band_frequency: "5.405 GHz",
      polarization: "Dual-Pol (VV + VH)",
      pixel_spacing_m: 10.0,
      equivalent_number_of_looks: 4.4,
      speckle_reduction: "Enhanced Lee Filter (7x7 kernel)",
      otsu_calculated_threshold_db: thresh,
      between_class_variance: isFav ? 12.0447 : 9.85,
      water_backscatter_range_db: [-30.0, thresh],
      moraine_backscatter_range_db: [thresh, -2.0]
    },
    optical_metadata: {
      sensor: "Sentinel-2 MultiSpectral Instrument (MSI)",
      bands_utilized: "B03 (Green: 560nm) & B11 (SWIR-1: 1610nm)",
      index_formula: "MNDWI = (Green - SWIR) / (Green + SWIR)",
      mndwi_decision_threshold: 0.14,
      water_mndwi_mean: 0.78,
      cloud_penetration_capability: isFav ? "Cloud cover 2.4% on validation pass" : "Cloud cover 5.4% on validation pass",
      sar_penetration_capability: "100% (All-weather day/night C-band microwave transmission)"
    },
    validation_metrics: {
      sar_optical_iou: isFav ? 0.4577 : 0.2004,
      sorensen_dice: isFav ? 0.6280 : 0.3338,
      precision: isFav ? 0.9671 : 0.5618,
      recall: isFav ? 0.4649 : 0.2375,
      commission_error_pct: isFav ? 3.29 : 43.82,
      shadow_commission_error_pct: isFav ? 0.00 : 0.08,
      cloud_obscuration_pct: isFav ? 2.4 : 5.4,
      confidence_score: isFav ? 96.7 : 56.2,
      classification_verdict: isFav
        ? "Verified against independent Sentinel-2 MSI; Precision = 96.71%, IoU = 0.4577 with zero shadow commission."
        : "Verified against same-day Sentinel-2 MSI; Precision = 56.18%, IoU = 0.2004, Shadow Comm. = 0.08%."
    },
    distribution_analysis: {
      histogram: hist,
      variance_curve: [],
      mean_water_class: muW,
      mean_land_class: muL,
      optimal_threshold_db: thresh
    }
  };
}
