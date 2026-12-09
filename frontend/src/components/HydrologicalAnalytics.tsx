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
  Radar,
  LineChart,
  Line
} from 'recharts';
import { 
  TrendingUp, 
  Activity, 
  Layers, 
  Radio, 
  ShieldAlert,
  Compass,
  CheckCircle2
} from 'lucide-react';
import type { LakeInfo, TimelineEntry, SARAnalysisResponse } from '../types';
import { getPaperBenchmarks } from '../services/api';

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

  const [benchmarkTab, setBenchmarkTab] = React.useState<'faverges' | 'gornersee' | 'ablation'>('faverges');
  const benchmarks = useMemo(() => getPaperBenchmarks(), []);

  // Radar chart data for composite hazard breakdown
  const radarData = useMemo(() => {
    const raw = lake.risk_assessment?.normalized_components || {
      expansion_velocity_score: 100.0,
      dam_slope_score: 52.8,
      proximity_penalty_score: 100.0,
      lake_volume_score: 100.0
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
  const meanWaterDb = sarAnalysis?.distribution_analysis.mean_water_class ?? -19.79;
  const meanLandDb = sarAnalysis?.distribution_analysis.mean_land_class ?? -13.81;
  const valIoU = sarAnalysis?.validation_metrics.sar_optical_iou ?? 0.6115;
  const valPrecPct = ((sarAnalysis?.validation_metrics.precision ?? 0.9546) * 100).toFixed(2);
  const valShadowPct = (sarAnalysis?.validation_metrics.shadow_commission_error_pct ?? 0.0).toFixed(2);

  const foenHydroData = useMemo(() => {
    const f = benchmarks.foen_2219;
    return f.time_hours.map((t, idx) => ({
      hour: t,
      q_obs: f.q_obs_m3s[idx],
      q_sim: f.q_sim_m3s[idx],
    }));
  }, [benchmarks]);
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
            <div className="text-[#DC2626] font-bold text-sm mb-1">3. 1D Diffusive-Wave Routing</div>
            <p className="text-[#6B665E] text-[11px] leading-relaxed">
              Nye-Clarke inflow <span className="text-[#2D2A26] font-semibold">Q_peak = 0.02736·V^0.56</span> feeds <span className="text-[#D96B43] font-bold">∂Q/∂t + c_k ∂Q/∂x = D_h ∂²Q/∂x²</span> with Newton-Raphson Manning hydraulics (mass error &lt; 0.0015%, Cr ≤ 0.45) down Simmental &amp; Mattertal.
            </p>
          </div>
        </div>
      </div>

      {/* Row 4: Published Benchmark & Validation Matrix (Tables I-III, FOEN 2219, MC & Sobol) */}
      <div className="warm-card rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4">
          <div>
            <h3 className="text-base font-bold text-[#2D2A26] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#059669]" />
              <span>Verified Segmentation, Hydrodynamic &amp; Uncertainty Benchmarks</span>
            </h3>
            <p className="text-xs text-[#6B665E] font-mono mt-0.5">
              CPU-only telemetry: Faverges Pre (76.6 ms), Faverges Post (58.1 ms), Gornersee (96.0 ms) • McNemar p &lt; 10⁻¹⁶ (Post LOLO Physics χ² = 93.82)
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-[#F4F0E8] p-1 rounded-lg border border-[#E5E0D8] text-xs font-mono">
            <button
              onClick={() => setBenchmarkTab('faverges')}
              className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                benchmarkTab === 'faverges' ? 'bg-white text-[#D96B43] font-bold shadow-sm' : 'text-[#6B665E] hover:text-[#2D2A26]'
              }`}
            >
              Faverges (Table I)
            </button>
            <button
              onClick={() => setBenchmarkTab('gornersee')}
              className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                benchmarkTab === 'gornersee' ? 'bg-white text-[#D96B43] font-bold shadow-sm' : 'text-[#6B665E] hover:text-[#2D2A26]'
              }`}
            >
              Gornersee (Table II)
            </button>
            <button
              onClick={() => setBenchmarkTab('ablation')}
              className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                benchmarkTab === 'ablation' ? 'bg-white text-[#D96B43] font-bold shadow-sm' : 'text-[#6B665E] hover:text-[#2D2A26]'
              }`}
            >
              Ablation (Table III)
            </button>
          </div>
        </div>

        {/* Segmentation & Ablation Table */}
        {benchmarkTab !== 'ablation' ? (
          <div className="space-y-2">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#F9F8F6] text-[#6B665E] uppercase text-[10px] border-b border-[#E5E0D8]">
                  <tr>
                    <th className="py-2 px-3">Method ({benchmarkTab === 'faverges' ? 'Lake Faverges Pre-Drainage' : 'Gornersee'})</th>
                    <th className="py-2 px-3 text-right">IoU</th>
                    <th className="py-2 px-3 text-right">Dice</th>
                    <th className="py-2 px-3 text-right">Precision</th>
                    <th className="py-2 px-3 text-right">Recall</th>
                    <th className="py-2 px-3 text-right">Shadow Comm.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D8]">
                  {(benchmarkTab === 'faverges' ? benchmarks.faverges_pre_table1 : benchmarks.gornersee_table2).map((row) => {
                    const isProposed = row.method.startsWith('Proposed');
                    return (
                      <tr key={row.method} className={isProposed ? 'bg-[#FBF2ED]/70 font-semibold text-[#2D2A26]' : 'text-[#2D2A26]'}>
                        <td className="py-2 px-3">{row.method}</td>
                        <td className="py-2 px-3 text-right text-[#D96B43]">{row.iou_jaccard.toFixed(4)}</td>
                        <td className="py-2 px-3 text-right">{row.dice_coefficient.toFixed(4)}</td>
                        <td className="py-2 px-3 text-right text-[#059669]">{row.precision.toFixed(4)}</td>
                        <td className="py-2 px-3 text-right">{row.recall.toFixed(4)}</td>
                        <td className="py-2 px-3 text-right">{row.shadow_commission_error_pct.toFixed(2)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {benchmarkTab === 'faverges' && (
              <div className="text-[11px] font-mono text-[#6B665E] bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg px-3 py-2 flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  <strong className="text-[#2D2A26]">Post-Drainage (28–29 Jul 2018, 58.1 ms CPU):</strong> IoU = 0.6245 (95% CI [0.5633, 0.6890]), Dice = 0.7688, Prec = 0.9901, Rec = 0.6284, Shadow = 0.00%
                </span>
                <span>
                  <strong className="text-[#2D2A26]">LOLO Post-Drainage:</strong> Physics IoU = {benchmarks.faverges_post.lolo_physics.iou_jaccard.toFixed(4)} (χ² = 93.82, p &lt; 10⁻¹⁶) | w/ DEM IoU = {benchmarks.faverges_post.lolo_dem.iou_jaccard.toFixed(4)}
                </span>
              </div>
            )}
            {benchmarkTab === 'gornersee' && (
              <div className="text-[11px] font-mono text-[#6B665E] bg-[#FAF8F5] border border-[#E5E0D8] rounded-lg px-3 py-2">
                <strong className="text-[#2D2A26]">Spatial Block Bootstrap 95% CI (Gornersee Proposed):</strong> IoU = 0.3984 [0.3380, 0.4570], Dice = 0.5698 [0.5052, 0.6273], Shadow Comm. = 0.00% (96.0 ms CPU)
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[#F9F8F6] text-[#6B665E] uppercase text-[10px] border-b border-[#E5E0D8]">
                <tr>
                  <th className="py-2 px-3">Pipeline Stage (Lake Faverges)</th>
                  <th className="py-2 px-3 text-right">IoU</th>
                  <th className="py-2 px-3 text-right">Precision</th>
                  <th className="py-2 px-3 text-right">Recall</th>
                  <th className="py-2 px-3 text-right">Shadow Comm.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8]">
                {benchmarks.ablation_table3.map((stage, idx) => {
                  const isFinal = idx === benchmarks.ablation_table3.length - 1;
                  return (
                    <tr key={stage.stage_name} className={isFinal ? 'bg-[#FBF2ED]/70 font-semibold' : ''}>
                      <td className="py-2 px-3 text-[#2D2A26]">{stage.stage_name}</td>
                      <td className="py-2 px-3 text-right text-[#D96B43]">{stage.iou_jaccard.toFixed(4)}</td>
                      <td className="py-2 px-3 text-right text-[#059669]">{stage.precision.toFixed(4)}</td>
                      <td className="py-2 px-3 text-right">{stage.recall.toFixed(4)}</td>
                      <td className="py-2 px-3 text-right">{stage.shadow_commission_error_pct.toFixed(2)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* FOEN 2219 Hydrograph + Uncertainty & Sensitivity Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5E0D8] space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-[#2D2A26]">FOEN 2219 Reconstructed Hydrograph (Lenk, 14.5 km)</div>
                <div className="text-[11px] font-mono text-[#6B665E]">
                  NSE = {benchmarks.foen_2219.nse.toFixed(4)} • KGE = {benchmarks.foen_2219.kge.toFixed(4)} (r = {benchmarks.foen_2219.kge_r.toFixed(4)}) • Peak {benchmarks.foen_2219.peak_sim_m3s} vs {benchmarks.foen_2219.peak_obs_m3s} m³/s (+{benchmarks.foen_2219.peak_discharge_error_pct.toFixed(2)}%)
                </div>
              </div>
            </div>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={foenHydroData} margin={{ top: 5, right: 15, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D8" />
                  <XAxis dataKey="hour" tick={{ fill: '#6B665E', fontSize: 10, fontFamily: 'monospace' }} label={{ value: 'Time (h)', position: 'insideBottomRight', offset: -2, fontSize: 10, fill: '#6B665E' }} />
                  <YAxis tick={{ fill: '#6B665E', fontSize: 10, fontFamily: 'monospace' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8', borderRadius: '8px', fontSize: '11px', fontFamily: 'monospace' }} />
                  <Line type="monotone" dataKey="q_obs" name="FOEN 2219 Benchmark (m³/s)" stroke="#2563EB" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="q_sim" name="1D Diffusive-Wave Sim (m³/s)" stroke="#D96B43" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="text-[10px] font-mono text-[#6B665E]">
              Manning n ∈ &#123;0.035, 0.045, 0.060&#125;: Lenk arrives in 24.9–33.6 min (nominal 28.6 min, 110.4 m³/s); Zweisimmen in 118.9 min (67.3 m³/s); Gornersee Zermatt in 24.4 min (74.9 m³/s).
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5E0D8] space-y-3 font-mono text-xs">
            <div className="font-bold text-[#2D2A26] font-sans text-sm">Monte Carlo Volume Uncertainty (10⁴) &amp; Sobol Indices (2¹⁴)</div>
            <div className="grid grid-cols-2 gap-2.5 text-[11px]">
              <div className="p-2.5 rounded-lg bg-white border border-[#E5E0D8]">
                <div className="text-[#D96B43] font-bold">Lake Faverges (R_GLOF 88.2)</div>
                <div className="text-[#2D2A26] mt-0.5">Vol: 3.05 MCM | Med: {benchmarks.monte_carlo.lake_faverges.volume_median_mcm} MCM</div>
                <div className="text-[#6B665E]">95% CI: [{benchmarks.monte_carlo.lake_faverges.confidence_interval_95_mcm.join('–')}] MCM</div>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-[#E5E0D8]">
                <div className="text-[#2563EB] font-bold">Gornersee (R_GLOF 78.7)</div>
                <div className="text-[#2D2A26] mt-0.5">Vol: 1.54 MCM | Med: {benchmarks.monte_carlo.gornersee.volume_median_mcm} MCM</div>
                <div className="text-[#6B665E]">95% CI: [{benchmarks.monte_carlo.gornersee.confidence_interval_95_mcm.join('–')}] MCM</div>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-white border border-[#E5E0D8] space-y-1.5 text-[11px]">
              <div className="text-[#6B665E] font-semibold">Sobol First-Order &amp; Total-Effect Variance Indices (S_i = S_Ti, N = 16,384):</div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                <div>Lake growth rate (dA/dt): <strong className="text-[#DC2626]">{benchmarks.sobol.parameters.expansion_rate_dA_dt.first_order_S_i.toFixed(4)}</strong></div>
                <div>Dam slope (α_dam): <strong className="text-[#D97706]">{benchmarks.sobol.parameters.retention_slope_alpha_dam.first_order_S_i.toFixed(4)}</strong></div>
                <div>Proximity (1/D): <strong className="text-[#2563EB]">{benchmarks.sobol.parameters.settlement_proximity_inv_D.first_order_S_i.toFixed(4)}</strong></div>
                <div>Volume (V_lake): <strong className="text-[#059669]">{benchmarks.sobol.parameters.impounded_volume_V_lake.first_order_S_i.toFixed(4)}</strong></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
