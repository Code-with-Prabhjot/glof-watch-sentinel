import React from 'react';
import { 
  AlertTriangle, 
  TrendingUp, 
  Droplet, 
  Compass, 
  ShieldCheck, 
  Eye, 
  ArrowRight,
  ExternalLink,
  Waves
} from 'lucide-react';
import { LakeInfo } from '../types';

interface ThreatBoardProps {
  lakes: LakeInfo[];
  selectedLake: LakeInfo | null;
  onSelectLake: (lake: LakeInfo) => void;
  onNavigateToExplorer: (lake: LakeInfo) => void;
  onNavigateToSimulator: (lake: LakeInfo) => void;
}

export const ThreatBoard: React.FC<ThreatBoardProps> = ({
  lakes,
  selectedLake,
  onSelectLake,
  onNavigateToExplorer,
  onNavigateToSimulator
}) => {
  // Aggregate KPI computations
  const totalLakes = lakes.length;
  const criticalCount = lakes.filter(l => l.danger_tier === 'Critical').length;
  const totalVolumeMcm = lakes.reduce((sum, l) => sum + l.estimated_volume_mcm, 0);
  const fastestLake = [...lakes].sort((a, b) => b.growth_rate_pct - a.growth_rate_pct)[0];

  const getTierBadge = (tier: string) => {
    switch (tier) {
      case 'Critical':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-red-950/70 text-red-400 border border-red-500/50 animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
            CRITICAL
          </span>
        );
      case 'Elevated':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-amber-950/70 text-amber-400 border border-amber-500/50">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            ELEVATED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-emerald-950/70 text-emerald-400 border border-emerald-500/50">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            STABLE
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Alert for South Lhonak Historical Breach Forensics */}
      <div className="glass-panel-danger rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-red-500/20 border border-red-500/40 text-red-400 mt-0.5">
            <AlertTriangle className="w-6 h-6 animate-bounce" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-white font-bold tracking-wide text-sm md:text-base">
                ACTIVE SURVEILLANCE PRIORITY: SOUTH LHONAK MORAINE SYSTEM (OCT 2023 BREACH CALIBRATION)
              </h2>
              <span className="text-[10px] font-mono bg-red-500 text-black font-bold px-1.5 py-0.5 rounded">
                LIVE CALIBRATED
              </span>
            </div>
            <p className="text-slate-300 text-xs mt-1 leading-relaxed">
              Catastrophic moraine dam collapse released <strong className="text-red-300">~44.8 MCM</strong> flood wave down Teesta Valley in under 3 hours, destroying Chungthang Dam (68 km downstream in 22 mins). Active SAR C-band telemetry monitors continuing remnant moraine deformation and secondary glacial melt ponds.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            const southLhonak = lakes.find(l => l.id === 'south-lhonak') || lakes[0];
            if (southLhonak) onNavigateToSimulator(southLhonak);
          }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-mono text-xs font-semibold whitespace-nowrap shadow-[0_0_15px_rgba(239,68,68,0.4)] transition-all cursor-pointer"
        >
          <Waves className="w-4 h-4" />
          <span>Launch Teesta Breach Sim</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 4 Real-time Hazard Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="glass-panel rounded-xl p-4 relative overflow-hidden group hover:border-cyan-400/50 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-2 text-xs font-mono">
            <span>MONITORED GLACIAL LAKES</span>
            <Compass className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-extrabold text-white font-mono tracking-tight">
            {totalLakes} <span className="text-xs text-slate-400 font-normal">Basins Active</span>
          </div>
          <div className="mt-2 text-[11px] font-mono text-cyan-300 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            <span>Sikkim, Khumbu & Lunana Sectors</span>
          </div>
          <div className="absolute -bottom-6 -right-6 w-20 h-20 rounded-full bg-cyan-500/5 blur-xl group-hover:bg-cyan-500/10 transition-colors" />
        </div>

        {/* Card 2 */}
        <div className="glass-panel-danger rounded-xl p-4 relative overflow-hidden group hover:border-red-400/60 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-2 text-xs font-mono">
            <span>HIGH RISK BREACHES</span>
            <AlertTriangle className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-3xl font-extrabold text-red-400 font-mono tracking-tight">
            {criticalCount} <span className="text-xs text-red-300 font-normal">Tier-1 Alerts</span>
          </div>
          <div className="mt-2 text-[11px] font-mono text-red-300 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-ping" />
            <span>Moraine Slope &gt; 18° + Near Towns</span>
          </div>
          <div className="absolute -bottom-6 -right-6 w-20 h-20 rounded-full bg-red-500/10 blur-xl group-hover:bg-red-500/20 transition-colors" />
        </div>

        {/* Card 3 */}
        <div className="glass-panel rounded-xl p-4 relative overflow-hidden group hover:border-cyan-400/50 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-2 text-xs font-mono">
            <span>TOTAL IMPOUNDED MELT</span>
            <Droplet className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-extrabold text-cyan-300 font-mono tracking-tight">
            {totalVolumeMcm.toFixed(1)} <span className="text-xs text-slate-400 font-normal">MCM</span>
          </div>
          <div className="mt-2 text-[11px] font-mono text-slate-300 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>290.9M m³ Hydrostatic Potential</span>
          </div>
          <div className="absolute -bottom-6 -right-6 w-20 h-20 rounded-full bg-cyan-500/5 blur-xl group-hover:bg-cyan-500/10 transition-colors" />
        </div>

        {/* Card 4 */}
        <div className="glass-panel-warning rounded-xl p-4 relative overflow-hidden group hover:border-amber-400/60 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-2 text-xs font-mono">
            <span>FASTEST EXPANDING</span>
            <TrendingUp className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl font-extrabold text-amber-300 font-mono tracking-tight truncate">
            {fastestLake?.name || "South Lhonak"}
          </div>
          <div className="mt-2 text-[11px] font-mono text-amber-300 flex items-center gap-1">
            <span className="text-amber-400 font-bold">+{fastestLake?.growth_rate_pct.toFixed(1)}%</span>
            <span className="text-slate-400">Supraglacial Expansion Rate</span>
          </div>
          <div className="absolute -bottom-6 -right-6 w-20 h-20 rounded-full bg-amber-500/10 blur-xl group-hover:bg-amber-500/20 transition-colors" />
        </div>
      </div>

      {/* Glacial Lake Threat Matrix Table */}
      <div className="glass-panel rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-cyan-400" />
              <span>Himalayan Glacial Lake Threat Matrix</span>
            </h3>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Ranked multi-sensor composite hazard evaluation (R_GLOF = w1·dA/dt + w2·α_dam + w3·(1/D) + w4·V_lake)
            </p>
          </div>
          <div className="text-xs font-mono text-cyan-400 bg-cyan-950/60 px-2.5 py-1 rounded border border-cyan-500/30">
            AUTO-EVALUATION ACTIVE
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-900/90 text-slate-400 uppercase text-[11px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Lake Name & Region</th>
                <th className="py-3 px-3">Danger Tier</th>
                <th className="py-3 px-3 text-right">Area (km²)</th>
                <th className="py-3 px-3 text-right">Growth Rate</th>
                <th className="py-3 px-3 text-right">Dam Slope</th>
                <th className="py-3 px-3">Nearest Settlement & Proximity</th>
                <th className="py-3 px-3 text-right">Volume (MCM)</th>
                <th className="py-3 px-3 text-center">GLOF Hazard Score</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {lakes.map((lake) => {
                const isSelected = selectedLake?.id === lake.id;
                return (
                  <tr 
                    key={lake.id}
                    onClick={() => onSelectLake(lake)}
                    className={`cursor-pointer transition-colors ${
                      isSelected 
                        ? 'bg-cyan-950/30 border-l-4 border-l-cyan-400' 
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3.5 px-4 font-semibold text-white">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${
                          lake.danger_tier === 'Critical' ? 'bg-red-500 animate-ping' :
                          lake.danger_tier === 'Elevated' ? 'bg-amber-400' : 'bg-emerald-400'
                        }`} />
                        <div>
                          <div className="text-slate-100">{lake.name}</div>
                          <div className="text-[10px] text-slate-400 font-normal">{lake.region} • {lake.elevation_m}m</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      {getTierBadge(lake.danger_tier)}
                    </td>

                    <td className="py-3.5 px-3 text-right font-medium text-slate-200">
                      {lake.current_area_sqkm.toFixed(2)}
                    </td>

                    <td className="py-3.5 px-3 text-right">
                      <span className={`font-semibold ${lake.growth_rate_pct > 30 ? 'text-red-400' : 'text-amber-300'}`}>
                        +{lake.growth_rate_pct.toFixed(1)}%
                      </span>
                    </td>

                    <td className="py-3.5 px-3 text-right text-slate-300">
                      {lake.dam_slope_deg.toFixed(1)}°
                    </td>

                    <td className="py-3.5 px-3 text-slate-300">
                      <div className="truncate max-w-[200px] text-slate-200">{lake.nearest_settlement}</div>
                      <div className="text-[10px] text-cyan-400">{lake.distance_to_settlement_km} km downstream</div>
                    </td>

                    <td className="py-3.5 px-3 text-right text-cyan-300 font-semibold">
                      {lake.estimated_volume_mcm.toFixed(1)}
                    </td>

                    <td className="py-3.5 px-3 text-center">
                      <div className="inline-flex items-center gap-1.5 font-bold text-sm">
                        <span className={`px-2 py-0.5 rounded font-mono ${
                          lake.breach_risk_score >= 80 ? 'bg-red-500/20 text-red-400 border border-red-500/40' :
                          lake.breach_risk_score >= 60 ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' :
                          'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                        }`}>
                          {lake.breach_risk_score.toFixed(1)}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigateToExplorer(lake);
                          }}
                          title="Open in 3D Sentinel Explorer"
                          className="p-1.5 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-300 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigateToSimulator(lake);
                          }}
                          title="Launch Inundation Simulator"
                          className="p-1.5 rounded bg-red-950 hover:bg-red-900 border border-red-500/40 text-red-300 transition-colors cursor-pointer"
                        >
                          <Waves className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Lake Quick Forensics Inspector Card */}
      {selectedLake && (
        <div className="glass-panel rounded-xl p-5 border border-cyan-500/30">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider">SELECTED TARGET TELEMETRY</span>
                {getTierBadge(selectedLake.danger_tier)}
              </div>
              <h3 className="text-xl font-bold text-white mt-1">
                {selectedLake.name} — {selectedLake.region}
              </h3>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => onNavigateToExplorer(selectedLake)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600/30 hover:bg-cyan-600/40 border border-cyan-500/50 text-cyan-300 font-mono text-xs cursor-pointer transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>3D Sentinel Explorer</span>
              </button>

              <button
                onClick={() => onNavigateToSimulator(selectedLake)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/30 hover:bg-red-600/40 border border-red-500/50 text-red-300 font-mono text-xs cursor-pointer transition-colors"
              >
                <Waves className="w-3.5 h-3.5" />
                <span>Simulate Dam Breach</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 text-xs font-mono">
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
              <div className="text-slate-400">Moraine Dam Geomorphology</div>
              <div className="text-slate-200 font-bold mt-1 text-sm">{selectedLake.dam_type}</div>
              <div className="text-slate-400 mt-1">Slope Angle: <span className="text-amber-400">{selectedLake.dam_slope_deg}°</span></div>
              <div className="text-slate-400">Snout Elevation: <span className="text-cyan-400">{selectedLake.elevation_m}m AMSL</span></div>
            </div>

            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
              <div className="text-slate-400">Hydrological Capacity</div>
              <div className="text-cyan-300 font-bold mt-1 text-sm">{selectedLake.estimated_volume_mcm} MCM Impounded</div>
              <div className="text-slate-400 mt-1">Surface Area: <span className="text-slate-200">{selectedLake.current_area_sqkm} km²</span></div>
              <div className="text-slate-400">Expansion Velocity: <span className="text-red-400">+{selectedLake.growth_rate_pct}% since 2018</span></div>
            </div>

            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
              <div className="text-slate-400">Downstream Threat Zone</div>
              <div className="text-red-400 font-bold mt-1 text-sm">{selectedLake.nearest_settlement}</div>
              <div className="text-slate-400 mt-1">Valley Distance: <span className="text-amber-300">{selectedLake.distance_to_settlement_km} km</span></div>
              <div className="text-slate-400">Historical Breach: <span className="text-slate-200">{selectedLake.historical_breach || 'None Recorded'}</span></div>
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-300 bg-slate-900/40 p-3 rounded-lg border border-slate-800/80 leading-relaxed">
            <strong className="text-cyan-400">Forensic Briefing:</strong> {selectedLake.summary}
          </p>
        </div>
      )}
    </div>
  );
};
