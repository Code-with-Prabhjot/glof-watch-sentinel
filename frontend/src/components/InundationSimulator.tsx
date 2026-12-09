import React, { useState, useEffect } from 'react';
import { 
  Waves, 
  Clock, 
  MapPin, 
  RotateCcw, 
  Sliders, 
  Radio, 
  Building2,
  Navigation,
  Compass
} from 'lucide-react';
import type { LakeInfo, FloodSimulationResponse, ProfileStation } from '../types';
import { fetchFloodSimulation } from '../services/api';

interface InundationSimulatorProps {
  lake: LakeInfo;
  onOpenAlertModal: () => void;
  selectedLakeId?: string;
  setSelectedLakeId?: (id: string) => void;
  lakes?: LakeInfo[];
}

export const InundationSimulator: React.FC<InundationSimulatorProps> = ({
  lake,
  onOpenAlertModal,
  selectedLakeId,
  setSelectedLakeId
}) => {
  const [volumeMcm, setVolumeMcm] = useState<number>(lake.estimated_volume_mcm || 3.05);
  const [manningN, setManningN] = useState<number>(0.045);
  const [simData, setSimData] = useState<FloodSimulationResponse | null>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [currentSimTimeMin, setCurrentSimTimeMin] = useState<number>(0);
  const [activeCheckpoint, setActiveCheckpoint] = useState<ProfileStation | null>(null);

  const lakePills = [
    { id: 'lake-faverges', label: 'Lake Faverges (Plaine Morte)' },
    { id: 'gornersee', label: 'Gornersee (Zermatt)' },
    { id: 'lac-du-gietro', label: 'Lac du Giétro' },
    { id: 'marjelensee', label: 'Märjelensee' },
  ];

  // Sync volumeMcm when active lake changes
  useEffect(() => {
    if (lake?.estimated_volume_mcm) {
      setVolumeMcm(lake.estimated_volume_mcm);
    }
  }, [lake.id, lake.estimated_volume_mcm]);

  // Load simulation data
  useEffect(() => {
    let isMounted = true;
    const loadSim = async () => {
      const res = await fetchFloodSimulation(lake.id, volumeMcm, manningN);
      if (isMounted && res) {
        setSimData(res);
        if (res.impact_checkpoints && res.impact_checkpoints.length > 0) {
          setActiveCheckpoint(res.impact_checkpoints[0]);
        }
      }
    };
    loadSim();
    return () => { isMounted = false; };
  }, [lake.id, volumeMcm, manningN]);

  const checkpoints = simData?.impact_checkpoints || [];
  const stations = simData?.profile_stations || [];
  const maxArrivalMin = stations.length > 0 ? stations[stations.length - 1].arrival_time_min : 118.9;
  const elevDropM = stations.length > 1 ? Math.round(stations[0].elevation_m - stations[stations.length - 1].elevation_m) : 1834;
  const avgVelocityMs = stations.length > 0
    ? (stations.reduce((sum, s) => sum + s.velocity_ms, 0) / stations.length).toFixed(2)
    : '3.52';
  const activeReachedCp = [...checkpoints].reverse().find(cp => currentSimTimeMin >= cp.arrival_time_min);

  // Animated wave front propagation loop
  useEffect(() => {
    let animId: any = null;
    if (isSimulating) {
      animId = setInterval(() => {
        setCurrentSimTimeMin((prev) => {
          if (prev >= maxArrivalMin) {
            setIsSimulating(false);
            return maxArrivalMin;
          }
          return prev + 1.0;
        });
      }, 100);
    }
    return () => clearInterval(animId);
  }, [isSimulating, maxArrivalMin]);

  const handleTriggerBreach = () => {
    setCurrentSimTimeMin(0);
    setIsSimulating(true);
  };

  const handleReset = () => {
    setIsSimulating(false);
    setCurrentSimTimeMin(0);
  };

  return (
    <div className="space-y-6">
      {/* Direct In-Page Lake Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-white border border-[#E5E0D8] shadow-sm">
        <span className="text-xs font-mono text-[#6B665E] px-2.5 font-semibold flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-[#D96B43]" />
          <span>ACTIVE LAKE:</span>
        </span>
        {lakePills.map((pill) => {
          const isActive = (selectedLakeId ? selectedLakeId === pill.id : lake.id === pill.id);
          return (
            <button
              key={pill.id}
              onClick={() => {
                if (setSelectedLakeId) setSelectedLakeId(pill.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#D96B43] text-white shadow-sm font-semibold'
                  : 'bg-[#F4F0E8] text-[#2D2A26] hover:bg-[#EAE4D9] border border-[#E5E0D8]'
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* Top Banner Alert & Breach Trigger Controls */}
      <div className="warm-card rounded-xl p-6 border-l-4 border-l-[#D96B43]">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-xl bg-[#FBF2ED] border border-[#F4D3C5] text-[#D96B43] mt-0.5 shadow-sm">
              <Waves className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold bg-[#D96B43] text-white px-2 py-0.5 rounded">
                  HYDRODYNAMIC BREACH SOLVER
                </span>
                <span className="text-xs font-mono text-[#6B665E]">
                  MANNING FLOW ROUTING v = (1/n) · R^(2/3) · S^(1/2)
                </span>
              </div>
              <h2 className="text-xl font-bold text-[#2D2A26] mt-1">
                {lake.basin} Wave Inundation &amp; Civil Defense Simulator
              </h2>
              <p className="text-xs text-[#6B665E] font-mono mt-0.5 max-w-3xl leading-relaxed">
                Simulates catastrophic subglacial breach pulse from <strong className="text-[#2D2A26]">{lake.name} ({lake.elevation_m.toLocaleString()}m AMSL)</strong> via 1D Diffusive Wave routing down {lake.basin}. Tracks wave crest attenuation, stage depth, Froude regime, and arrival windows across downstream checkpoints.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleTriggerBreach}
              disabled={isSimulating}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-mono text-xs font-bold transition-all shadow-sm cursor-pointer ${
                isSimulating
                  ? 'bg-[#D97706] text-white animate-pulse'
                  : 'bg-[#D96B43] hover:bg-[#C45A32] text-white shadow-[0_2px_8px_rgba(217,107,67,0.25)]'
              }`}
            >
              <Waves className="w-4 h-4" />
              <span>{isSimulating ? `WAVE PROPAGATING (+${Math.round(currentSimTimeMin)}m)` : 'TRIGGER BREACH SIMULATION'}</span>
            </button>

            <button
              onClick={handleReset}
              title="Reset Simulation"
              className="p-2.5 rounded-xl bg-[#F4F0E8] hover:bg-[#EAE4D9] text-[#2D2A26] border border-[#E5E0D8] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Dynamic Wave Front Arrival Progress Bar */}
        <div className="mt-5 pt-4 border-t border-[#E5E0D8]">
          <div className="flex items-center justify-between text-xs font-mono mb-2">
            <span className="text-[#2D2A26] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#D96B43]" />
              <span>Elapsed Breach Time: <strong className="text-[#D96B43]">{Math.round(currentSimTimeMin)} minutes</strong></span>
            </span>
            <span className="text-[#D97706] font-medium">
              {activeReachedCp
                ? `Wave Reaching ${activeReachedCp.name} (${activeReachedCp.arrival_time_min}m)`
                : 'Torrent Entering Upper Subglacial Gorge'}
            </span>
          </div>

          <div className="w-full bg-[#E5E0D8] rounded-full h-3 overflow-hidden p-0.5 relative">
            <div 
              className="bg-gradient-to-r from-[#D96B43] via-[#D97706] to-[#2563EB] h-full rounded-full transition-all duration-150"
              style={{ width: `${Math.min(100, (currentSimTimeMin / Math.max(30, maxArrivalMin)) * 100)}%` }}
            />
          </div>

          {/* Dynamic milestone ticks from 1D Diffusive Wave checkpoints */}
          <div className="flex justify-between text-[11px] font-mono text-[#6B665E] mt-2 px-1">
            <span>Breach (0m)</span>
            {checkpoints.map((cp) => (
              <span key={cp.station_id} className={currentSimTimeMin >= cp.arrival_time_min ? 'text-[#DC2626] font-bold' : ''}>
                {cp.name.split(' ')[0]} ({cp.arrival_time_min}m)
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Hydrodynamic Parameters Customizer & Downstream Checkpoints */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Interactive Hydrodynamic Controls */}
        <div className="warm-card rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E0D8]">
            <h3 className="text-sm font-bold text-[#2D2A26] flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#D96B43]" />
              <span>Hydrodynamic Controls</span>
            </h3>
            <span className="text-[10px] font-mono text-[#059669] bg-[#D1FAE5] px-2 py-0.5 rounded border border-[#A7F3D0]">
              PHYSICS LIVE
            </span>
          </div>

          {/* Volume Slider */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-[#6B665E]">Released Lake Volume:</span>
              <span className="text-[#D96B43] font-bold">{volumeMcm.toFixed(1)} MCM</span>
            </div>
            <input
              type="range"
              min={0.2}
              max={5.0}
              step={0.1}
              value={volumeMcm}
              onChange={(e) => setVolumeMcm(parseFloat(e.target.value))}
              className="w-full h-2 bg-[#E5E0D8] rounded-lg appearance-none cursor-pointer accent-[#D96B43]"
            />
            <div className="flex justify-between text-[10px] font-mono text-[#6B665E]">
              <span>0.2 MCM</span>
              <span>{(lake.estimated_volume_mcm || 3.05).toFixed(2)} MCM (Baseline)</span>
              <span>5.0 MCM</span>
            </div>
          </div>

          {/* Manning's Roughness Slider */}
          <div className="space-y-1.5 pt-2">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-[#6B665E]">Manning's Roughness (n):</span>
              <span className="text-[#D97706] font-bold">{manningN.toFixed(3)}</span>
            </div>
            <input
              type="range"
              min={0.025}
              max={0.070}
              step={0.005}
              value={manningN}
              onChange={(e) => setManningN(parseFloat(e.target.value))}
              className="w-full h-2 bg-[#E5E0D8] rounded-lg appearance-none cursor-pointer accent-[#D97706]"
            />
            <div className="flex justify-between text-[10px] font-mono text-[#6B665E]">
              <span>0.025 (Smooth Riverbed)</span>
              <span>0.045 (Boulder Gorge)</span>
              <span>0.070 (Debris Torrent)</span>
            </div>
          </div>

          {/* Model telemetry output info */}
          <div className="pt-3 border-t border-[#E5E0D8] text-xs font-mono space-y-2">
            <div className="text-[#6B665E]">Calculated Hydraulic Outputs:</div>
            <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E5E0D8] space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-[#6B665E]">Initial Peak Discharge:</span>
                <span className="text-[#DC2626] font-bold">{simData?.model_metadata.initial_peak_discharge_m3s ?? 117.0} m³/s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B665E]">Corridor Elevation Drop:</span>
                <span className="text-[#2563EB] font-bold">{elevDropM.toLocaleString()} meters</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B665E]">Mean Reach Velocity:</span>
                <span className="text-[#D97706] font-bold">{avgVelocityMs} m/s</span>
              </div>
            </div>
          </div>

          {/* Civil Defense Dispatch Action */}
          <button
            onClick={onOpenAlertModal}
            className="w-full py-2.5 rounded-xl bg-[#FEE2E2] hover:bg-[#FECDCD] border border-[#FECACA] text-[#DC2626] font-mono text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <Radio className="w-4 h-4 text-[#DC2626]" />
            <span>DISPATCH EVACUATION SIRENS</span>
          </button>
        </div>

        {/* Right 2 Columns: Downstream Impact Checkpoints */}
        <div className="lg:col-span-2 warm-card rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E0D8]">
            <div>
              <h3 className="text-sm font-bold text-[#2D2A26] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#D96B43]" />
                <span>Downstream Impact Checkpoints ({lake.basin} Corridor)</span>
              </h3>
              <p className="text-xs text-[#6B665E] font-mono mt-0.5">
                Wave arrival times, stage depth, and civil defense priority
              </p>
            </div>
            <div className="text-xs font-mono text-[#6B665E]">
              {checkpoints.length} Critical Lifelines Monitored
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {checkpoints.map((cp) => {
              const isWaveReached = currentSimTimeMin >= cp.arrival_time_min;
              const isSelected = activeCheckpoint?.name === cp.name;

              return (
                <div
                  key={cp.name}
                  onClick={() => setActiveCheckpoint(cp)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isWaveReached 
                      ? 'bg-[#FFF5F5] border-[#FECACA] shadow-sm' 
                      : isSelected 
                      ? 'bg-[#FBF2ED] border-[#F4D3C5] shadow-sm' 
                      : 'bg-[#FAF8F5] border-[#E5E0D8] hover:border-[#D96B43]/40'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Building2 className={`w-4 h-4 ${isWaveReached ? 'text-[#DC2626]' : 'text-[#D96B43]'}`} />
                        <h4 className="font-bold text-[#2D2A26] text-xs md:text-sm">{cp.name}</h4>
                      </div>
                      <div className="text-[10px] text-[#6B665E] font-mono mt-0.5">
                        {cp.chainage_km} km downstream • {cp.elevation_m}m AMSL
                      </div>
                    </div>

                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      cp.threat_level === 'Severe' ? 'bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]' :
                      cp.threat_level === 'High' ? 'bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]' :
                      'bg-[#D1FAE5] text-[#059669] border border-[#A7F3D0]'
                    }`}>
                      {cp.threat_level.toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-[#E5E0D8] text-xs font-mono">
                    <div>
                      <span className="text-[#6B665E] text-[10px]">Arrival:</span>
                      <div className={`font-bold ${isWaveReached ? 'text-[#DC2626]' : 'text-[#D97706]'}`}>
                        {cp.arrival_time_min} mins
                      </div>
                    </div>
                    <div>
                      <span className="text-[#6B665E] text-[10px]">Peak Depth:</span>
                      <div className="font-bold text-[#2563EB]">{cp.peak_depth_m} meters</div>
                    </div>
                    <div>
                      <span className="text-[#6B665E] text-[10px]">Velocity:</span>
                      <div className="font-bold text-[#2D2A26]">{cp.velocity_ms} m/s</div>
                    </div>
                  </div>

                  {/* Evacuation Alert Status */}
                  <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono">
                    <span className={isWaveReached ? 'text-[#DC2626] font-bold' : 'text-[#6B665E]'}>
                      {isWaveReached ? '⚠️ INUNDATION ACTIVE' : '⏳ EVACUATION WINDOW OPEN'}
                    </span>
                    <span className="text-[10px] text-[#6B665E]">{cp.flow_regime}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Full Station Profile Table */}
          <div className="pt-2">
            <h4 className="text-xs font-bold text-[#2D2A26] font-mono mb-2 flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5 text-[#D96B43]" />
              <span>Full Hydrometric Valley Gradient Profile</span>
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] font-mono text-[#2D2A26]">
                <thead className="bg-[#F9F8F6] text-[#6B665E] uppercase text-[10px] border-b border-[#E5E0D8]">
                  <tr>
                    <th className="py-2 px-3 font-semibold">Station Name</th>
                    <th className="py-2 px-2 text-right font-semibold">Distance</th>
                    <th className="py-2 px-2 text-right font-semibold">Elevation</th>
                    <th className="py-2 px-2 text-right font-semibold">Peak Depth</th>
                    <th className="py-2 px-2 text-right font-semibold">Velocity</th>
                    <th className="py-2 px-2 text-right font-semibold">Arrival</th>
                    <th className="py-2 px-3 font-semibold">Evacuation Directive</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D8]">
                  {stations.map(stn => {
                    const breached = currentSimTimeMin >= stn.arrival_time_min;
                    return (
                      <tr key={stn.station_id} className={`hover:bg-[#FAF8F5] ${breached ? 'bg-[#FFF5F5] text-[#DC2626]' : ''}`}>
                        <td className="py-2 px-3 font-medium text-[#2D2A26]">{stn.name}</td>
                        <td className="py-2 px-2 text-right text-[#6B665E]">{stn.chainage_km} km</td>
                        <td className="py-2 px-2 text-right text-[#2D2A26]">{stn.elevation_m}m</td>
                        <td className="py-2 px-2 text-right font-bold text-[#2563EB]">{stn.peak_depth_m}m</td>
                        <td className="py-2 px-2 text-right text-[#6B665E]">{stn.velocity_ms} m/s</td>
                        <td className="py-2 px-2 text-right font-bold text-[#D97706]">{stn.arrival_time_min}m</td>
                        <td className="py-2 px-3">
                          <span className={`px-2 py-0.5 rounded text-[9px] ${
                            breached ? 'bg-[#FEE2E2] text-[#DC2626] font-bold' : 'bg-[#F4F0E8] text-[#6B665E]'
                          }`}>
                            {stn.evacuation_status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
