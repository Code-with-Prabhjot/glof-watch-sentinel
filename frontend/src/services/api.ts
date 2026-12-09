import staticSnapshot from '../data/staticApiSnapshot.json';
import type {
  EngineMode,
  FloodSimulationResponse,
  LakeInfo,
  ProfileStation,
  SARAnalysisResponse,
  TimelineEntry,
} from '../types';

type SnapshotType = typeof staticSnapshot;

function resolveApiBase(): string | null {
  const envUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
  if (envUrl) {
    const clean = envUrl.replace(/\/+$/, '');
    return clean.endsWith('/api') ? clean : `${clean}/api`;
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://localhost:8000/api';
    }
  }
  // Deployed standalone (e.g. Vercel without VITE_API_URL): serve verified snapshot directly
  return null;
}

export const API_BASE = resolveApiBase();

let currentEngineMode: EngineMode = API_BASE ? 'live' : 'snapshot';
const modeListeners = new Set<(mode: EngineMode) => void>();

function setEngineMode(mode: EngineMode) {
  if (currentEngineMode !== mode) {
    currentEngineMode = mode;
    modeListeners.forEach((cb) => cb(mode));
  }
}

export function getEngineMode(): EngineMode {
  return currentEngineMode;
}

export function subscribeEngineMode(cb: (mode: EngineMode) => void): () => void {
  modeListeners.add(cb);
  cb(currentEngineMode);
  return () => {
    modeListeners.delete(cb);
  };
}

export function getPaperBenchmarks(): SnapshotType['paper_benchmarks'] {
  return staticSnapshot.paper_benchmarks;
}

const SNAPSHOT_LAKES = staticSnapshot.lakes as unknown as LakeInfo[];
const SNAPSHOT_TIMELINES = staticSnapshot.timelines as unknown as Record<string, TimelineEntry[]>;
const SNAPSHOT_SAR = staticSnapshot.sar_analysis as unknown as Record<string, SARAnalysisResponse>;
const SNAPSHOT_SIMS = staticSnapshot.flood_simulations as unknown as Record<string, FloodSimulationResponse>;
const SNAPSHOT_FAVERGES_MANNING = staticSnapshot.faverges_manning_sims as unknown as Record<string, FloodSimulationResponse>;

export async function fetchLakes(): Promise<LakeInfo[]> {
  if (API_BASE) {
    try {
      const res = await fetch(`${API_BASE}/lakes`, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.lakes) && data.lakes.length > 0) {
          setEngineMode('live');
          return data.lakes;
        }
      }
    } catch {
      // Seamless fallback to verified static snapshot
    }
  }
  setEngineMode('snapshot');
  return SNAPSHOT_LAKES;
}

export async function fetchLakeTimeline(lakeId: string): Promise<TimelineEntry[]> {
  if (API_BASE) {
    try {
      const res = await fetch(`${API_BASE}/lake/${lakeId}/timeline`, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.timeline)) {
          setEngineMode('live');
          return data.timeline;
        }
      }
    } catch {
      // Seamless fallback to verified static snapshot
    }
  }
  setEngineMode('snapshot');
  return SNAPSHOT_TIMELINES[lakeId] || SNAPSHOT_TIMELINES['lake-faverges'] || [];
}

function buildSnapshotSimulation(
  lakeId: string,
  volumeMcm?: number,
  manningN: number = 0.045
): FloodSimulationResponse {
  const isFaverges = lakeId.includes('faverges');
  const baseVol = isFaverges ? 3.05 : lakeId === 'gornersee' ? 1.54 : lakeId === 'lac-du-gietro' ? 1.36 : 0.81;
  const vol = volumeMcm ?? baseVol;
  const nKey = manningN.toFixed(3);

  // Exact verified TestClient captures for baseline parameters
  if (isFaverges && Math.abs(vol - 3.05) < 0.02 && SNAPSHOT_FAVERGES_MANNING[nKey]) {
    return SNAPSHOT_FAVERGES_MANNING[nKey];
  }
  const baseSim = SNAPSHOT_SIMS[lakeId] || SNAPSHOT_SIMS['lake-faverges'];
  if (Math.abs(vol - baseVol) < 0.02 && Math.abs(manningN - 0.045) < 0.001) {
    return baseSim;
  }

  // Physically consistent Nye-Clarke + Manning scaling for custom slider positions when offline
  const rVol = Math.max(0.05, vol) / baseVol;
  const rN = manningN / 0.045;
  const qScale = Math.pow(rVol, 0.56);
  const timeFactor = rN * Math.pow(rVol, -0.25);
  const velFactor = (1.0 / rN) * Math.pow(rVol, 0.25);
  const depthFactor = Math.pow(rVol, 0.35) * Math.pow(rN, 0.15);

  const scaledStations: ProfileStation[] = baseSim.profile_stations.map((s) => {
    const arrival = Math.round(s.arrival_time_min * timeFactor * 10) / 10;
    const depth = Math.round(s.peak_depth_m * depthFactor * 100) / 100;
    const vel = Math.round(s.velocity_ms * velFactor * 100) / 100;
    const qPeak = Math.round(s.peak_discharge_m3s * qScale * 10) / 10;
    const fr = Math.round((vel / Math.sqrt(9.81 * Math.max(0.05, depth))) * 100) / 100;
    return {
      ...s,
      arrival_time_min: arrival,
      peak_depth_m: depth,
      velocity_ms: vel,
      peak_discharge_m3s: qPeak,
      froude_number: fr,
      flow_regime: fr > 1.0 ? 'Supercritical (Rapid Torrent)' : 'Subcritical (Tranquil)',
      evacuation_status: arrival < 45 ? 'Mandatory Immediate Evacuation' : 'Controlled Relocation',
    };
  });

  const cpIds = new Set(baseSim.impact_checkpoints.map((cp) => cp.station_id));
  const scaledCheckpoints = scaledStations.filter((s) => cpIds.has(s.station_id));

  return {
    ...baseSim,
    model_metadata: {
      ...baseSim.model_metadata,
      lake_id: lakeId,
      volume_released_mcm: Math.round(vol * 100) / 100,
      manning_roughness_n: manningN,
      initial_peak_discharge_m3s: Math.round(0.02736 * Math.pow(Math.max(0.05, vol) * 1e6, 0.56) * 10) / 10,
    },
    profile_stations: scaledStations,
    impact_checkpoints: scaledCheckpoints,
  };
}

export async function fetchFloodSimulation(
  lakeId: string,
  volumeMcm?: number,
  manningN: number = 0.045
): Promise<FloodSimulationResponse | null> {
  if (API_BASE) {
    try {
      const params = new URLSearchParams();
      if (volumeMcm !== undefined) params.set('volume_mcm', volumeMcm.toString());
      params.set('manning_n', manningN.toString());
      const res = await fetch(`${API_BASE}/lake/${lakeId}/flood-simulation?${params.toString()}`, {
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.simulation) {
          setEngineMode('live');
          return data.simulation;
        }
      }
    } catch {
      // Seamless fallback to verified static snapshot
    }
  }
  setEngineMode('snapshot');
  return buildSnapshotSimulation(lakeId, volumeMcm, manningN);
}

export async function fetchSARAnalysis(lakeId: string): Promise<SARAnalysisResponse | null> {
  if (API_BASE) {
    try {
      const res = await fetch(`${API_BASE}/lake/${lakeId}/sar-analysis`, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        const data = await res.json();
        if (data.analysis) {
          setEngineMode('live');
          return data.analysis;
        }
      }
    } catch {
      // Seamless fallback to verified static snapshot
    }
  }
  setEngineMode('snapshot');
  return SNAPSHOT_SAR[lakeId] || SNAPSHOT_SAR['lake-faverges'] || null;
}
