import React, { useMemo } from 'react';
import { 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  ReferenceLine,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts';
import { 
  TrendingUp, 
  Activity, 
  Layers, 
  Radio, 
  ShieldAlert,
  Compass
} from 'lucide-react';
import type { LakeInfo, TimelineEntry, SARAnalysisResponse } from '../types';

interface HydrologicalAnalyticsProps {
  lake: LakeInfo;
  timeline: TimelineEntry[];
  sarAnalysis: SARAnalysisResponse | null;
  selectedLakeId?: string;
  setSelectedLakeId?: (id: string) => void;
  lakes?: LakeInfo[];
}

export const HydrologicalAnalytics: React.FC<HydrologicalAnalyticsProps> = ({
  lake,
  timeline,
  sarAnalysis,
  selectedLakeId,
  setSelectedLakeId
}) => {
  const lakePills = [
    { id: 'lake-faverges', label: 'Lake Faverges (Plaine Morte)' },
    { id: 'gornersee', label: 'Gornersee (Zermatt)' },
    { id: 'lac-du-gietro', label: 'Lac du Giétro' },
    { id: 'marjelensee', label: 'Märjelensee' },
  ];

  // Dynamic scientific subtitle based on the active lake
  const lakeSubtitle = useMemo(() => {
    switch (lake.id) {
      case 'lake-faverges':
        return "Multi-sensor retrospective tracking the catastrophic July 2018 subglacial drainage and 2020 trench mitigation.";
      case 'gornersee':
        return "Annual Gornersee drainage dynamics and supraglacial melt evolution threatening Zermatt.";
      case 'lac-du-gietro':
        return "Long-term Mauvoisin cryospheric catchment surveillance and moraine stability.";
      case 'marjelensee':
        return "Great Aletsch Glacier ice-dammed lake boundary tracking and drainage monitoring.";
      default:
        return `Multi-sensor retrospective tracking cryospheric evolution and moraine stability in ${lake.name}.`;
    }
  }, [lake.id, lake.name]);

  // Format timeline data for Recharts
  const chartData = useMemo(() => {
    return timeline.map(t => ({
      year: t.year.toString(),
      date: t.date,
      surface_area: t.surface_area_sqkm,
      volume: t.volume_mcm,
      mndwi: t.mndwi_score,
      growth_pct: t.expansion_rate_annual_pct,
      status: t.status
    }));
  }, [timeline]);

  // Radar chart data for composite hazard breakdown
  const radarData = useMemo(() => {
    const raw = lake.risk_assessment?.normalized_components || {
      expansion_velocity_score: 83.9,
      dam_slope_score: 45.6,
      proximity_penalty_score: 98.2,
      lake_volume_score: 35.0
    };

    return [
      { subject: 'Expansion Velocity (dA/dt)', score: raw.expansion_velocity_score, fullMark: 100 },
      { subject: 'Dam Slope (α_dam)', score: raw.dam_slope_score, fullMark: 100 },
      { subject: 'Settlement Proximity (1/D)', score: raw.proximity_penalty_score, fullMark: 100 },
      { subject: 'Lake Impounded Volume (V)', score: raw.lake_volume_score, fullMark: 100 },
    ];
  }, [lake]);

  // SAR backscatter distribution histogram data & dynamic metrics
  const histData = useMemo(() => {
    if (sarAnalysis?.distribution_analysis?.histogram) {
      return sarAnalysis.distribution_analysis.histogram.filter((_, idx) => idx % 2 === 0);
    }
    return [];
  }, [sarAnalysis]);

  const otsuThresh = sarAnalysis?.sar_metadata.otsu_calculated_threshold_db ?? -17.46;
  const meanWaterDb = sarAnalysis?.distribution_analysis.mean_water_class ?? -20.95;
  const meanLandDb = sarAnalysis?.distribution_analysis.mean_land_class ?? -14.68;
  const valIoU = sarAnalysis?.validation_metrics.sar_optical_iou ?? 0.4577;
  const valPrecPct = ((sarAnalysis?.validation_metrics.precision ?? 0.9671) * 100).toFixed(2);
  const valShadowPct = (sarAnalysis?.validation_metrics.shadow_commission_error_pct ?? 0.0).toFixed(2);
  const closestOtsuBin = useMemo(() => {
    if (histData.length === 0) return otsuThresh;
    return histData.reduce((best, item) =>
      Math.abs(item.db - otsuThresh) < Math.abs(best.db - otsuThresh) ? item : best
    ).db;
  }, [histData, otsuThresh]);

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

      {/* Header Info Banner */}
      <div className="warm-card rounded-xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#D96B43] font-mono text-xs uppercase tracking-wider font-semibold">
            <Activity className="w-4 h-4" />
            <span>HYDROLOGICAL EVOLUTION & SAR RADAR FORENSICS</span>
          </div>
          <h2 className="text-xl font-bold text-[#2D2A26] mt-1">
            {lake.name} — Multi-Sensor Retrospective & Hazard Decomposition
          </h2>
          <p className="text-xs text-[#6B665E] font-mono mt-0.5">
            Cross-validation of Sentinel-1 C-Band SAR backscatter against Sentinel-2 Optical MSI MNDWI
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-3 py-1.5 rounded-lg bg-[#FAF8F5] border border-[#E5E0D8] text-xs font-mono text-[#2D2A26]">
            <span className="text-[#6B665E]">Total Passes: </span>
            <span className="text-[#D96B43] font-bold">{timeline.length} Observations</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-xs font-mono font-bold">
            {lake.id === 'lake-faverges' ? 'HISTORICAL BENCHMARK: 2018' : 'OPERATIONAL MONITORING: 2018–2026'}
          </div>
        </div>
      </div>

      {/* Row 1: Surface Area & Impounded Volume Time-Series Chart */}
      <div className="warm-card rounded-xl p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-[#E5E0D8] gap-2">
          <div>
            <h3 className="text-base font-bold text-[#2D2A26] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#D96B43]" />
              <span>Surface Area & Volume Expansion Trajectory (2018–2026)</span>
            </h3>
            <p className="text-xs text-[#6B665E] font-mono mt-0.5">
              {lakeSubtitle}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#D96B43]" />
              <span className="text-[#2D2A26]">Surface Area (km²)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#2563EB]" />
              <span className="text-[#2D2A26]">Volume (MCM)</span>
            </div>
          </div>
        </div>

        <div className="h-72 w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D96B43" stopOpacity={0.35}/>
                  <stop offset="95%" stopColor="#D96B43" stopOpacity={0.0}/>
                </linearGradient>
                <linearGradient id="volGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25}/>
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F0ECE1" />
              <XAxis dataKey="year" stroke="#9E988F" tick={{ fill: '#6B665E', fontSize: 11, fontFamily: 'monospace' }} />
              <YAxis yAxisId="left" stroke="#D96B43" tick={{ fill: '#D96B43', fontSize: 11, fontFamily: 'monospace' }} domain={[0, 'auto']} label={{ value: 'Area (km²)', angle: -90, position: 'insideLeft', fill: '#D96B43', fontSize: 10 }} />
              <YAxis yAxisId="right" orientation="right" stroke="#2563EB" tick={{ fill: '#2563EB', fontSize: 11, fontFamily: 'monospace' }} domain={[0, 'auto']} label={{ value: 'Volume (MCM)', angle: 90, position: 'insideRight', fill: '#2563EB', fontSize: 10 }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8', borderRadius: '10px', fontSize: '12px', fontFamily: 'monospace', boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }}
                formatter={(value: any, name: any) => [value, name === 'surface_area' ? 'Surface Area (km²)' : 'Volume (MCM)']}
              />
              {lake.id === 'lake-faverges' && (
                <ReferenceLine x="2018" stroke="#DC2626" strokeWidth={2} strokeDasharray="4 4" label={{ value: 'JULY 2018 GLOF', fill: '#DC2626', fontSize: 10, position: 'top' }} />
              )}
              {lake.id === 'gornersee' && (
                <ReferenceLine x="2020" stroke="#D97706" strokeWidth={2} strokeDasharray="4 4" label={{ value: 'SUBGLACIAL SURGE', fill: '#D97706', fontSize: 10, position: 'top' }} />
              )}
              <Area yAxisId="left" type="monotone" dataKey="surface_area" stroke="#D96B43" strokeWidth={2.5} fillOpacity={1} fill="url(#areaGradient)" />
              <Area yAxisId="right" type="monotone" dataKey="volume" stroke="#2563EB" strokeWidth={2} fillOpacity={1} fill="url(#volGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 2: Hazard Factor Radar & SAR Otsu Histogram */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Radar Chart */}
        <div className="warm-card rounded-xl p-6">
          <div className="pb-3 border-b border-[#E5E0D8]">
            <h3 className="text-base font-bold text-[#2D2A26] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#D96B43]" />
              <span>Multi-Factor Hazard Weighting (R_GLOF)</span>
            </h3>
            <p className="text-xs text-[#6B665E] font-mono mt-0.5">
              R_GLOF = w1(dA/dt) + w2(α_dam) + w3(1/D) + w4(V_lake)
            </p>
          </div>

          <div className="h-64 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                <PolarGrid stroke="#E5E0D8" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#6B665E', fontSize: 10, fontFamily: 'monospace' }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#D5CEC4" />
                <Radar name="Hazard Dimension" dataKey="score" stroke="#D96B43" fill="#D96B43" fillOpacity={0.35} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8', borderRadius: '8px', fontSize: '11px', fontFamily: 'monospace' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2.5 mt-2 pt-3 border-t border-[#E5E0D8] text-xs font-mono">
            <div className="p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E5E0D8]">
              <span className="text-[#6B665E]">Expansion (w1=0.30):</span>
              <div className="text-[#DC2626] font-bold text-sm">{radarData[0].score.toFixed(1)} / 100</div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E5E0D8]">
              <span className="text-[#6B665E]">Dam Slope (w2=0.25):</span>
              <div className="text-[#D97706] font-bold text-sm">{radarData[1].score.toFixed(1)} / 100</div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E5E0D8]">
              <span className="text-[#6B665E]">Proximity (w3=0.25):</span>
              <div className="text-[#DC2626] font-bold text-sm">{radarData[2].score.toFixed(1)} / 100</div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E5E0D8]">
              <span className="text-[#6B665E]">Volume (w4=0.20):</span>
              <div className="text-[#2563EB] font-bold text-sm">{radarData[3].score.toFixed(1)} / 100</div>
            </div>
          </div>
        </div>

        {/* SAR Otsu Thresholding Histogram */}
        <div className="warm-card rounded-xl p-6">
          <div className="pb-3 border-b border-[#E5E0D8] flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#2D2A26] flex items-center gap-2">
                <Radio className="w-4 h-4 text-[#D96B43]" />
                <span>Deterministic Otsu Radar Thresholding</span>
              </h3>
              <p className="text-xs text-[#6B665E] font-mono mt-0.5">
                Sentinel-1 Backscatter showing calm specular water &le; {otsuThresh.toFixed(2)} dB
              </p>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-[#D1FAE5] text-[#059669] border border-[#A7F3D0] font-medium">
              Prec: {valPrecPct}% | IoU: {valIoU.toFixed(4)}
            </span>
          </div>

          <div className="h-64 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={histData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0ECE1" />
                <XAxis dataKey="db" stroke="#9E988F" tick={{ fill: '#6B665E', fontSize: 10, fontFamily: 'monospace' }} />
                <YAxis stroke="#9E988F" tick={{ fill: '#6B665E', fontSize: 10, fontFamily: 'monospace' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8', borderRadius: '8px', fontSize: '11px', fontFamily: 'monospace', boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }}
                  formatter={(val: any) => [val, 'Pixel Frequency']}
                />
                <ReferenceLine x={closestOtsuBin} stroke="#DC2626" strokeWidth={2} label={{ value: `OTSU T* = ${otsuThresh.toFixed(2)} dB`, fill: '#DC2626', fontSize: 10, position: 'top' }} />
                <Bar dataKey="count" fill="#D96B43" opacity={0.85} radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2.5 mt-2 pt-3 border-t border-[#E5E0D8] text-xs font-mono">
            <div className="p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E5E0D8]">
              <span className="text-[#2563EB] font-medium">Calm Water Signature</span>
              <div className="text-[#2D2A26] mt-0.5 font-bold">Mean: {meanWaterDb.toFixed(2)} dB (&le; {otsuThresh.toFixed(2)} dB)</div>
              <div className="text-[10px] text-[#6B665E]">Specular microwave reflection</div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E5E0D8]">
              <span className="text-[#6B665E] font-medium">Crystalline Ice / Moraine</span>
              <div className="text-[#2D2A26] mt-0.5 font-bold">Mean: {meanLandDb.toFixed(2)} dB (&gt; {otsuThresh.toFixed(2)} dB)</div>
              <div className="text-[10px] text-[#6B665E]">Rough diffuse volume scattering</div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Forensic Methodology Cards */}
      <div className="warm-card rounded-xl p-6">
        <h3 className="text-base font-bold text-[#2D2A26] mb-3 flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#D96B43]" />
          <span>Forensic Sensor Physics & Hydrodynamic Formulations</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5E0D8]">
            <div className="text-[#D96B43] font-bold text-sm mb-1">1. SAR Radar Thresholding</div>
            <p className="text-[#6B665E] text-[11px] leading-relaxed">
              Sentinel-1 dual-polarization (VV/VH) microwaves penetrate cloud decks with 7×7 Enhanced Lee filtering (ENL 4.4) and RSLM + 6° slope gating. Deterministic Otsu thresholding separates specular water (T* = {otsuThresh.toFixed(2)} dB) from rough glacier ice and moraines.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5E0D8]">
            <div className="text-[#2563EB] font-bold text-sm mb-1">2. Optical MNDWI Validation</div>
            <p className="text-[#6B665E] text-[11px] leading-relaxed">
              Modified Normalized Difference Water Index utilizes Sentinel-2 Green (B3, 560nm) and SWIR-1 (B11, 1610nm) at MNDWI &gt; +0.14. Cross-validation yields {valPrecPct}% precision and {valShadowPct}% shadow commission (IoU {valIoU.toFixed(4)}) during cloudless passes.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5E0D8]">
            <div className="text-[#DC2626] font-bold text-sm mb-1">3. Manning Flow Routing</div>
            <p className="text-[#6B665E] text-[11px] leading-relaxed">
              D8 steepest descent extracts the continuous breach gorge. Downstream velocity is computed via Manning's formula: <span className="text-[#D96B43] font-bold">v = (1/n) · R^(2/3) · S^(1/2)</span>, solving normal depth and arrival times through the alpine outflow corridor into settlements.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
