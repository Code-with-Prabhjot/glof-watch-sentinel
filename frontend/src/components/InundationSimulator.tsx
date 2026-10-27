import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  AlertTriangle, 
  Waves, 
  Clock, 
  MapPin, 
  ShieldAlert, 
  Play, 
  RotateCcw, 
  Sliders, 
  Volume2, 
  Radio, 
  CheckCircle, 
  Building2,
  Navigation,
  ArrowRight
} from 'lucide-react';
import { LakeInfo, FloodSimulationResponse, ProfileStation } from '../types';
import { fetchFloodSimulation } from '../services/api';

interface InundationSimulatorProps {
  lake: LakeInfo;
  onOpenAlertModal: () => void;
}

export const InundationSimulator: React.FC<InundationSimulatorProps> = ({
  lake,
  onOpenAlertModal
}) => {
  const [volumeMcm, setVolumeMcm] = useState<number>(48.0);
  const [manningN, setManningN] = useState<number>(0.045);
  const [simData, setSimData] = useState<FloodSimulationResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [currentSimTimeMin, setCurrentSimTimeMin] = useState<number>(0);
  const [activeCheckpoint, setActiveCheckpoint] = useState<ProfileStation | null>(null);

  // Load simulation data
  useEffect(() => {
    let isMounted = true;
    const loadSim = async () => {
      setLoading(true);
      const res = await fetchFloodSimulation(lake.id, volumeMcm, manningN);
      if (isMounted && res) {
        setSimData(res);
        if (res.impact_checkpoints && res.impact_checkpoints.length > 0) {
          setActiveCheckpoint(res.impact_checkpoints[0]);
        }
      }
      if (isMounted) setLoading(false);
    };
    loadSim();
    return () => { isMounted = false; };
  }, [lake.id, volumeMcm, manningN]);

  // Animated wave front propagation loop
  useEffect(() => {
    let animId: any = null;
    if (isSimulating) {
      animId = setInterval(() => {
        setCurrentSimTimeMin((prev) => {
          if (prev >= 130) {
            setIsSimulating(false);
            return 130;
          }
          return prev + 1.5;
        });
      }, 100);
    }
    return () => clearInterval(animId);
  }, [isSimulating]);

  const handleTriggerBreach = () => {
    setCurrentSimTimeMin(0);
    setIsSimulating(true);
  };

  const handleReset = () => {
    setIsSimulating(false);
    setCurrentSimTimeMin(0);
  };

  const checkpoints = simData?.impact_checkpoints || [];
  const stations = simData?.profile_stations || [];

  return (
    <div className="space-y-6">
      {/* Top Banner Alert & Breach Trigger Controls */}
      <div className="glass-panel-danger rounded-xl p-5 border border-red-500/40">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-xl bg-red-600/20 border border-red-500/50 text-red-400 mt-1 shadow-[0_0_15px_rgba(239,68,68,0.3)]">
              <Waves className="w-7 h-7 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold bg-red-500 text-black px-2 py-0.5 rounded">
                  HYDRODYNAMIC BREACH SOLVER
                </span>
                <span className="text-xs font-mono text-red-400">
                  MANNING FLOW ROUTING v = (1/n) · R^(2/3) · S^(1/2)
                </span>
              </div>
              <h2 className="text-xl font-bold text-white mt-1">
                Downstream Wave Inundation & Civil Evacuation Simulator
              </h2>
              <p className="text-xs text-slate-300 font-mono mt-0.5 max-w-3xl leading-relaxed">
                Simulates catastrophic breach pulse from <strong className="text-white">{lake.name} (5,200m)</strong> descending through the Teesta River gorge. Tracks kinematic wave crest, stage depth, and arrival windows at Chungthang Dam, Dikchu, Singtam, and Rangpo.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleTriggerBreach}
              disabled={isSimulating}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-mono text-xs font-bold transition-all shadow-[0_0_20px_rgba(239,68,68,0.5)] cursor-pointer ${
                isSimulating
                  ? 'bg-amber-600 text-white animate-pulse'
                  : 'bg-red-600 hover:bg-red-500 text-white'
              }`}
            >
              <Waves className="w-4 h-4" />
              <span>{isSimulating ? `WAVE PROPAGATING (+${Math.round(currentSimTimeMin)}m)` : 'TRIGGER BREACH SIMULATION'}</span>
            </button>

            <button
              onClick={handleReset}
              title="Reset Simulation"
              className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Dynamic Wave Front Arrival Progress Bar */}
        <div className="mt-5 pt-4 border-t border-slate-800/80">
          <div className="flex items-center justify-between text-xs font-mono mb-1.5">
            <span className="text-slate-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              <span>Elapsed Breach Time: <strong className="text-cyan-300">{Math.round(currentSimTimeMin)} minutes</strong></span>
            </span>
            <span className="text-amber-400">
              {currentSimTimeMin >= 118 ? 'Wave Inundating Rangpo Border Hub' :
               currentSimTimeMin >= 94 ? 'Wave Passing Singtam Town' :
               currentSimTimeMin >= 58 ? 'Wave Passing Dikchu Settlement' :
               currentSimTimeMin >= 22 ? 'BREACH WAVE OVERTOPPING CHUNGTHANG DAM' :
               'Torrent Rushing Through Upper Lhonak Canyon'}
            </span>
          </div>

          <div className="w-full bg-slate-900 rounded-full h-3.5 overflow-hidden p-0.5 border border-slate-800 relative">
            <div 
              className="bg-gradient-to-r from-red-600 via-amber-500 to-cyan-400 h-full rounded-full transition-all duration-150"
              style={{ width: `${Math.min(100, (currentSimTimeMin / 125) * 100)}%` }}
            />
          </div>

          {/* Key milestone ticks */}
          <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-2 px-1">
            <span>Breach Outflow (0m)</span>
            <span className={currentSimTimeMin >= 22 ? 'text-red-400 font-bold' : ''}>Chungthang (22m)</span>
            <span className={currentSimTimeMin >= 58 ? 'text-red-400 font-bold' : ''}>Dikchu (58m)</span>
            <span className={currentSimTimeMin >= 94 ? 'text-amber-400 font-bold' : ''}>Singtam (94m)</span>
            <span className={currentSimTimeMin >= 118 ? 'text-amber-300 font-bold' : ''}>Rangpo (118m)</span>
          </div>
        </div>
      </div>

      {/* Row 2: Hydrodynamic Parameters Customizer & Downstream Checkpoints */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Interactive Hydrodynamic Controls */}
        <div className="glass-panel rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <span>Hydrodynamic Controls</span>
            </h3>
            <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-500/30">
              PHYSICS LIVE
            </span>
          </div>

          {/* Volume Slider */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-300">Released Lake Volume:</span>
              <span className="text-cyan-400 font-bold">{volumeMcm.toFixed(1)} MCM</span>
            </div>
            <input
              type="range"
              min={10}
              max={90}
              step={1}
              value={volumeMcm}
              onChange={(e) => setVolumeMcm(parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span>10 MCM (Minor Breach)</span>
              <span>48 MCM (Oct 2023 Scale)</span>
              <span>90 MCM (Total Empty)</span>
            </div>
          </div>

          {/* Manning's Roughness Slider */}
          <div className="space-y-1.5 pt-2">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-300">Manning's Roughness (n):</span>
              <span className="text-amber-400 font-bold">{manningN.toFixed(3)}</span>
            </div>
            <input
              type="range"
              min={0.030}
              max={0.070}
              step={0.005}
              value={manningN}
              onChange={(e) => setManningN(parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span>0.030 (Smoother Rock)</span>
              <span>0.045 (Boulder Gorge)</span>
              <span>0.070 (Debris Choked)</span>
            </div>
          </div>

          {/* Model telemetry output info */}
          <div className="pt-3 border-t border-slate-800 text-xs font-mono space-y-2">
            <div className="text-slate-400">Computed Model Output:</div>
            <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Initial Peak Discharge:</span>
                <span className="text-red-400 font-bold">{simData?.model_metadata.initial_peak_discharge_m3s || 7850} m³/s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Corridor Fall (Drop):</span>
                <span className="text-cyan-300 font-bold">4,900 meters (5.2km to 300m)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Average Wave Velocity:</span>
                <span className="text-amber-300 font-bold">12.8 m/s (~46 km/h)</span>
              </div>
            </div>
          </div>

          {/* Civil Defense Dispatch Action */}
          <button
            onClick={onOpenAlertModal}
            className="w-full py-2.5 rounded-lg bg-red-950/80 hover:bg-red-900/90 border border-red-500/50 text-red-300 font-mono text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(239,68,68,0.25)]"
          >
            <Radio className="w-4 h-4 text-red-400 animate-pulse" />
            <span>DISPATCH EVACUATION SIRENS</span>
          </button>
        </div>

        {/* Right 2 Columns: Downstream Impact Checkpoints (Chungthang, Dikchu, Singtam, Rangpo) */}
        <div className="lg:col-span-2 glass-panel rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <MapPin className="w-4 h-4 text-red-400" />
                <span>Downstream Impact Checkpoints (Teesta Valley Corridor)</span>
              </h3>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Wave arrival times, stage depth, and civil defense priority
              </p>
            </div>
            <div className="text-xs font-mono text-slate-300">
              4 Critical Lifelines Monitored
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
                      ? 'bg-red-950/40 border-red-500/70 shadow-[0_0_15px_rgba(239,68,68,0.25)]' 
                      : isSelected 
                      ? 'bg-cyan-950/40 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]' 
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Building2 className={`w-4 h-4 ${isWaveReached ? 'text-red-400 animate-bounce' : 'text-cyan-400'}`} />
                        <h4 className="font-bold text-white text-xs md:text-sm">{cp.name}</h4>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {cp.chainage_km} km downstream • {cp.elevation_m}m AMSL
                      </div>
                    </div>

                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      cp.threat_level === 'Severe' ? 'bg-red-500/20 text-red-400 border border-red-500/40' :
                      cp.threat_level === 'High' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' :
                      'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    }`}>
                      {cp.threat_level.toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-800/80 text-xs font-mono">
                    <div>
                      <span className="text-slate-400 text-[10px]">Arrival:</span>
                      <div className={`font-bold ${isWaveReached ? 'text-red-400' : 'text-amber-300'}`}>
                        {cp.arrival_time_min} mins
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px]">Peak Depth:</span>
                      <div className="font-bold text-cyan-300">{cp.peak_depth_m} meters</div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px]">Velocity:</span>
                      <div className="font-bold text-slate-200">{cp.velocity_ms} m/s</div>
                    </div>
                  </div>

                  {/* Evacuation Alert Status */}
                  <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono">
                    <span className={isWaveReached ? 'text-red-400 font-bold animate-pulse' : 'text-slate-400'}>
                      {isWaveReached ? '⚠️ INUNDATION ACTIVE' : '⏳ EVACUATION WINDOW OPEN'}
                    </span>
                    <span className="text-[10px] text-slate-400">{cp.flow_regime}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Full Station Profile Table */}
          <div className="pt-2">
            <h4 className="text-xs font-bold text-slate-300 font-mono mb-2 flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5 text-cyan-400" />
              <span>Full Hydrometric Valley Gradient Profile</span>
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] font-mono text-slate-300">
                <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="py-2 px-3">Station Name</th>
                    <th className="py-2 px-2 text-right">Distance</th>
                    <th className="py-2 px-2 text-right">Elevation</th>
                    <th className="py-2 px-2 text-right">Peak Depth</th>
                    <th className="py-2 px-2 text-right">Velocity</th>
                    <th className="py-2 px-2 text-right">Arrival</th>
                    <th className="py-2 px-3">Evacuation Directive</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {stations.map(stn => {
                    const breached = currentSimTimeMin >= stn.arrival_time_min;
                    return (
                      <tr key={stn.station_id} className={`hover:bg-slate-800/40 ${breached ? 'text-red-300 bg-red-950/20' : ''}`}>
                        <td className="py-2 px-3 font-semibold text-slate-200">{stn.name}</td>
                        <td className="py-2 px-2 text-right text-slate-400">{stn.chainage_km} km</td>
                        <td className="py-2 px-2 text-right text-cyan-400">{stn.elevation_m}m</td>
                        <td className="py-2 px-2 text-right font-bold text-cyan-300">{stn.peak_depth_m}m</td>
                        <td className="py-2 px-2 text-right">{stn.velocity_ms} m/s</td>
                        <td className="py-2 px-2 text-right font-bold text-amber-400">{stn.arrival_time_min}m</td>
                        <td className="py-2 px-3">
                          <span className={`px-2 py-0.5 rounded text-[9px] ${
                            breached ? 'bg-red-500/30 text-red-300 font-bold' : 'bg-slate-800 text-slate-300'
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
