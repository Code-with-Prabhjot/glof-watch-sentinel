import React from 'react';
import { 
  AlertTriangle, 
  TrendingUp, 
  Droplet, 
  Compass, 
  ShieldCheck, 
  Eye, 
  ArrowRight,
  Waves
} from 'lucide-react';
import type { LakeInfo } from '../types';

interface ThreatBoardProps {
  lakes: LakeInfo[];
  selectedLake: LakeInfo | null;
  onSelectLake: (lake: LakeInfo) => void;
  onNavigateToExplorer: (lake: LakeInfo) => void;
  onNavigateToSimulator: (lake: LakeInfo) => void;
  selectedLakeId?: string;
  setSelectedLakeId?: (id: string) => void;
}

export const ThreatBoard: React.FC<ThreatBoardProps> = ({
  lakes,
  selectedLake,
  onSelectLake,
  onNavigateToExplorer,
  onNavigateToSimulator,
  selectedLakeId,
  setSelectedLakeId
}) => {
  // Aggregate KPI computations
  const totalLakes = lakes.length;
  const criticalCount = lakes.filter(l => l.danger_tier?.toUpperCase() === 'CRITICAL').length;
  const totalVolumeMcm = lakes.reduce((sum, l) => sum + l.estimated_volume_mcm, 0);
  const fastestLake = [...lakes].sort((a, b) => b.growth_rate_pct - a.growth_rate_pct)[0];

  // Guaranteed sorting by hazard_score descending so Lake Faverges is always row 1 (#1)
  const sortedLakes = React.useMemo(() => {
    return [...lakes].sort((a, b) => {
      const scoreA = a.hazard_score ?? a.breach_risk_score ?? 0;
      const scoreB = b.hazard_score ?? b.breach_risk_score ?? 0;
      return scoreB - scoreA;
    });
  }, [lakes]);

  const getTierBadge = (tier: string) => {
    const t = tier?.toUpperCase();
    switch (t) {
      case 'CRITICAL':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
            CRITICAL
          </span>
        );
      case 'ELEVATED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
            ELEVATED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-[#D1FAE5] text-[#059669] border border-[#A7F3D0]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
            STABLE
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Four KPI Summary Cards at Top */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="warm-card rounded-xl p-6 transition-all hover:border-[#D96B43]/50">
          <div className="flex items-center justify-between text-[#6B665E] mb-2 text-xs font-mono">
            <span>MONITORED ALPINE LAKES</span>
            <Compass className="w-4 h-4 text-[#D96B43]" />
          </div>
          <div className="text-3xl font-bold text-[#2D2A26] font-mono tracking-tight">
            {totalLakes} <span className="text-xs text-[#6B665E] font-normal font-sans">Basins</span>
          </div>
          <div className="mt-2 text-[11px] font-mono text-[#D96B43] flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D96B43]" />
            <span>Bernese, Valais & Aletsch Sectors</span>
          </div>
        </div>

        {/* Card 2 */}
        <div className="warm-card rounded-xl p-6 transition-all hover:border-[#DC2626]/50">
          <div className="flex items-center justify-between text-[#6B665E] mb-2 text-xs font-mono">
            <span>HIGH RISK BREACHES</span>
            <AlertTriangle className="w-4 h-4 text-[#DC2626]" />
          </div>
          <div className="text-3xl font-bold text-[#DC2626] font-mono tracking-tight">
            {criticalCount} <span className="text-xs text-[#6B665E] font-normal font-sans">Tier-1 Alert</span>
          </div>
          <div className="mt-2 text-[11px] font-mono text-[#DC2626] flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
            <span>Dam Slope &gt; 16° + Near Settlements</span>
          </div>
        </div>

        {/* Card 3 */}
        <div className="warm-card rounded-xl p-6 transition-all hover:border-[#2563EB]/50">
          <div className="flex items-center justify-between text-[#6B665E] mb-2 text-xs font-mono">
            <span>TOTAL IMPOUNDED MELT</span>
            <Droplet className="w-4 h-4 text-[#2563EB]" />
          </div>
          <div className="text-3xl font-bold text-[#2563EB] font-mono tracking-tight">
            {totalVolumeMcm.toFixed(1)} <span className="text-xs text-[#6B665E] font-normal font-sans">MCM</span>
          </div>
          <div className="mt-2 text-[11px] font-mono text-[#059669] flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
            <span>Hydrostatic Alpine Reservoir Head</span>
          </div>
        </div>

        {/* Card 4 */}
        <div className="warm-card rounded-xl p-6 transition-all hover:border-[#D97706]/50">
          <div className="flex items-center justify-between text-[#6B665E] mb-2 text-xs font-mono">
            <span>FASTEST EXPANDING</span>
            <TrendingUp className="w-4 h-4 text-[#D97706]" />
          </div>
          <div className="text-xl font-bold text-[#2D2A26] font-mono tracking-tight truncate">
            {fastestLake?.name || "Lake Faverges"}
          </div>
          <div className="mt-2 text-[11px] font-mono text-[#D97706] flex items-center gap-1.5">
            <span className="font-bold">+{fastestLake?.growth_rate_pct.toFixed(1)}%</span>
            <span className="text-[#6B665E]">Expansion Velocity</span>
          </div>
        </div>
      </div>

      {/* 2. Priority Incident Callout (Plaine Morte / Lake Faverges Calibration) */}
      <div className="warm-card rounded-xl p-5 border-l-4 border-l-[#DC2626] bg-[#FFFBFB] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] mt-0.5">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[#2D2A26] font-bold text-sm md:text-base">
                ACTIVE SURVEILLANCE PRIORITY: PLAINE MORTE / LAKE FAVERGES CIRQUE (SWITZERLAND)
              </h2>
              <span className="text-[10px] font-mono bg-[#DC2626] text-white font-bold px-1.5 py-0.5 rounded">
                CALIBRATED
              </span>
            </div>
            <p className="text-[#6B665E] text-xs mt-1 leading-relaxed max-w-3xl">
              Subglacial lake drainage benchmark (3.05 MCM SAR-estimated volume, 117.0 m³/s portal peak) routes down the Trüebbach Gorge, reaching Lenk Outskirts (9.2 km) in 14.6 mins, Lenk Town Center (14.5 km, FOEN Station 2219) in 28.6 mins, and Zweisimmen (35.0 km) in 118.9 mins. Active Sentinel-1 SAR telemetry tracks glacier basin re-expansion and relief trench regulation.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            const faverges = lakes.find(l => l.id === 'lake-faverges') || lakes[0];
            if (faverges) onNavigateToSimulator(faverges);
          }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D96B43] hover:bg-[#C45A32] text-white font-medium text-xs whitespace-nowrap shadow-sm transition-all cursor-pointer"
        >
          <Waves className="w-4 h-4" />
          <span>Launch Simmental Sim</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3. Glacial Lake Threat Matrix Table */}
      <div className="warm-card rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E5E0D8] bg-[#FDFCFB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#2D2A26] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#D96B43]" />
              <span>European Alps Glacial Lake Threat Matrix</span>
            </h3>
            <p className="text-xs text-[#6B665E] font-mono mt-0.5">
              Ranked multi-sensor composite hazard evaluation (R_GLOF = w1·dA/dt + w2·α_dam + w3·(1/D) + w4·V_lake)
            </p>
          </div>
          <div className="text-xs font-mono text-[#059669] bg-[#D1FAE5] px-2.5 py-1 rounded-md border border-[#A7F3D0]">
            FOEN TELEMETRY REFRESHED
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-[#F9F8F6] text-[#6B665E] uppercase text-[11px] tracking-wider border-b border-[#E5E0D8]">
              <tr>
                <th className="py-3 px-4 font-semibold">Lake Name & Region</th>
                <th className="py-3 px-3 font-semibold">Danger Tier</th>
                <th className="py-3 px-3 text-right font-semibold">Area (km²)</th>
                <th className="py-3 px-3 text-right font-semibold">Growth Rate</th>
                <th className="py-3 px-3 text-right font-semibold">Dam Slope</th>
                <th className="py-3 px-3 font-semibold">Nearest Settlement</th>
                <th className="py-3 px-3 text-right font-semibold">Volume (MCM)</th>
                <th className="py-3 px-3 text-center font-semibold">Hazard Score</th>
                <th className="py-3 px-4 text-center font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8]">
              {sortedLakes.map((lake) => {
                const isSelected = (selectedLakeId ? selectedLakeId === lake.id : selectedLake?.id === lake.id);
                const score = lake.hazard_score ?? lake.breach_risk_score;
                return (
                  <tr 
                    key={lake.id}
                    onClick={() => {
                      onSelectLake(lake);
                      if (setSelectedLakeId) setSelectedLakeId(lake.id);
                    }}
                    className={`cursor-pointer transition-colors ${
                      isSelected 
                        ? 'bg-[#FBF2ED]/60 border-l-4 border-l-[#D96B43]' 
                        : 'hover:bg-[#FAF8F5]'
                    }`}
                  >
                    <td className="py-3.5 px-4 font-medium text-[#2D2A26]">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-2 h-2 rounded-full ${
                          lake.danger_tier?.toUpperCase() === 'CRITICAL' ? 'bg-[#DC2626]' :
                          lake.danger_tier?.toUpperCase() === 'ELEVATED' ? 'bg-[#D97706]' : 'bg-[#059669]'
                        }`} />
                        <div>
                          <div className="font-semibold text-[#2D2A26]">{lake.name}</div>
                          <div className="text-[10px] text-[#6B665E] font-normal">{lake.region} • {lake.elevation_m}m AMSL</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      {getTierBadge(lake.danger_tier)}
                    </td>

                    <td className="py-3.5 px-3 text-right text-[#2D2A26] font-medium">
                      {lake.current_area_sqkm.toFixed(2)}
                    </td>

                    <td className="py-3.5 px-3 text-right">
                      <span className={`font-semibold ${lake.growth_rate_pct > 30 ? 'text-[#DC2626]' : 'text-[#D97706]'}`}>
                        +{lake.growth_rate_pct.toFixed(1)}%
                      </span>
                    </td>

                    <td className="py-3.5 px-3 text-right text-[#6B665E]">
                      {lake.dam_slope_deg.toFixed(1)}°
                    </td>

                    <td className="py-3.5 px-3 text-[#2D2A26]">
                      <div className="truncate max-w-[190px]">{lake.nearest_settlement}</div>
                      <div className="text-[10px] text-[#6B665E]">{lake.distance_to_settlement_km} km downstream</div>
                    </td>

                    <td className="py-3.5 px-3 text-right text-[#2563EB] font-semibold">
                      {lake.estimated_volume_mcm.toFixed(2)}
                    </td>

                    <td className="py-3.5 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded font-mono font-bold text-xs ${
                        score >= 80 ? 'bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]' :
                        score >= 60 ? 'bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]' :
                        'bg-[#D1FAE5] text-[#059669] border border-[#A7F3D0]'
                      }`}>
                        {score.toFixed(1)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigateToExplorer(lake);
                          }}
                          title="Open 3D Explorer"
                          className="p-1.5 rounded-lg bg-[#F4F0E8] hover:bg-[#EAE4D9] text-[#2D2A26] border border-[#E5E0D8] transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#D96B43]" />
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigateToSimulator(lake);
                          }}
                          title="Simulate Inundation"
                          className="p-1.5 rounded-lg bg-[#FBF2ED] hover:bg-[#F4D3C5] text-[#D96B43] border border-[#F4D3C5] transition-colors cursor-pointer"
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

      {/* 4. Selected Lake Quick Forensics Inspector Card */}
      {selectedLake && (
        <div className="warm-card rounded-xl p-6 border-t-2 border-t-[#D96B43]">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-[#E5E0D8] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-[#D96B43] font-semibold uppercase tracking-wider">
                  SELECTED BASIN TELEMETRY
                </span>
                {getTierBadge(selectedLake.danger_tier)}
              </div>
              <h3 className="text-xl font-bold text-[#2D2A26] mt-1">
                {selectedLake.name} — {selectedLake.region}
              </h3>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => onNavigateToExplorer(selectedLake)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F0E8] hover:bg-[#EAE4D9] border border-[#E5E0D8] text-[#2D2A26] font-mono text-xs cursor-pointer transition-colors"
              >
                <Eye className="w-3.5 h-3.5 text-[#D96B43]" />
                <span>3D Explorer</span>
              </button>

              <button
                onClick={() => onNavigateToSimulator(selectedLake)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D96B43] hover:bg-[#C45A32] text-white font-mono text-xs cursor-pointer transition-colors shadow-sm"
              >
                <Waves className="w-3.5 h-3.5" />
                <span>Simulate Dam Breach</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 text-xs font-mono">
            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5E0D8]">
              <div className="text-[#6B665E]">Glacial Dam Geomorphology</div>
              <div className="text-[#2D2A26] font-bold mt-1 text-sm">{selectedLake.dam_type}</div>
              <div className="text-[#6B665E] mt-1">Slope Angle: <span className="text-[#D97706] font-medium">{selectedLake.dam_slope_deg}°</span></div>
              <div className="text-[#6B665E]">Terminus Elevation: <span className="text-[#2D2A26] font-medium">{selectedLake.elevation_m}m AMSL</span></div>
            </div>

            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5E0D8]">
              <div className="text-[#6B665E]">Hydrological Volume</div>
              <div className="text-[#2563EB] font-bold mt-1 text-sm">{selectedLake.estimated_volume_mcm} MCM Impounded</div>
              <div className="text-[#6B665E] mt-1">Surface Area: <span className="text-[#2D2A26] font-medium">{selectedLake.current_area_sqkm} km²</span></div>
              <div className="text-[#6B665E]">Expansion Delta: <span className="text-[#DC2626] font-medium">+{selectedLake.growth_rate_pct}% since 2018</span></div>
            </div>

            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5E0D8]">
              <div className="text-[#6B665E]">Downstream Risk Corridor</div>
              <div className="text-[#DC2626] font-bold mt-1 text-sm">{selectedLake.nearest_settlement}</div>
              <div className="text-[#6B665E] mt-1">Valley Distance: <span className="text-[#2D2A26] font-medium">{selectedLake.distance_to_settlement_km} km</span></div>
              <div className="text-[#6B665E]">Recorded Drainage: <span className="text-[#2D2A26] font-medium">{selectedLake.historical_breach || 'None Recorded'}</span></div>
            </div>
          </div>

          <div className="mt-4 text-xs text-[#2D2A26] bg-[#F4F0E8]/70 p-3.5 rounded-xl border border-[#E5E0D8] leading-relaxed">
            <strong className="text-[#D96B43]">Forensic Briefing:</strong> {selectedLake.summary}
          </div>
        </div>
      )}
    </div>
  );
};
