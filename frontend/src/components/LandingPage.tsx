import React from 'react';
import { 
  Radio, 
  Layers, 
  Waves, 
  ArrowRight, 
  ShieldCheck, 
  Activity, 
  MapPin, 
  Cpu, 
  ExternalLink,
  GraduationCap,
  Calendar,
  AlertTriangle
} from 'lucide-react';

interface LandingPageProps {
  onNavigate: (page: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-12 py-4">
      {/* 1. Hero Section */}
      <section className="text-center max-w-4xl mx-auto space-y-6 pt-4">
        {/* Project Tag */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F4F0E8] border border-[#E5E0D8] text-xs font-mono text-[#6B665E]">
          <GraduationCap className="w-4 h-4 text-[#D96B43]" />
          <span>RVCE CSE / AIML • Experiential Learning Project 2026</span>
        </div>

        {/* Title */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#2D2A26] leading-[1.15]">
          GLOF Watch: <span className="text-[#D96B43]">Himalayan Glacial Lake Sentinel</span>
        </h1>

        {/* Subtitle */}
        <p className="text-base sm:text-lg text-[#6B665E] max-w-2xl mx-auto leading-relaxed">
          Autonomous multi-sensor satellite forensics (Sentinel-1 SAR + Sentinel-2) and 3D topographic inundation modeling calibrated to the October 2023 South Lhonak Lake breach and Teesta River Basin.
        </p>

        {/* Action CTAs */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <button
            onClick={() => onNavigate('explorer')}
            className="flex items-center gap-2.5 px-6 py-3 rounded-xl bg-[#D96B43] hover:bg-[#C45A32] text-white font-medium text-sm transition-all shadow-[0_2px_8px_rgba(217,107,67,0.25)] hover:shadow-[0_4px_12px_rgba(217,107,67,0.35)] cursor-pointer"
          >
            <Layers className="w-4 h-4" />
            <span>Launch 3D Explorer</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => onNavigate('threat-matrix')}
            className="flex items-center gap-2.5 px-6 py-3 rounded-xl bg-white hover:bg-[#F4F0E8] text-[#2D2A26] border border-[#E5E0D8] font-medium text-sm transition-all shadow-[0_1px_3px_rgba(0,0,0,0.04)] cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#D96B43]" />
            <span>View Threat Board</span>
          </button>
        </div>
      </section>

      {/* 2. Key Metrics Row (4 Clean White Cards) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="warm-card rounded-xl p-6 transition-all hover:border-[#D96B43]/40">
          <div className="flex items-center justify-between text-xs font-mono text-[#6B665E] mb-3">
            <span>HIGH-RISK BASINS</span>
            <MapPin className="w-4 h-4 text-[#D96B43]" />
          </div>
          <div className="text-3xl font-bold text-[#2D2A26]">
            4 <span className="text-sm font-normal text-[#6B665E]">Basins</span>
          </div>
          <p className="text-xs text-[#6B665E] mt-2 leading-relaxed">
            South Lhonak, Shako Cho, Imja Tsho, and Thorthormi monitored.
          </p>
        </div>

        <div className="warm-card rounded-xl p-6 transition-all hover:border-[#D96B43]/40">
          <div className="flex items-center justify-between text-xs font-mono text-[#6B665E] mb-3">
            <span>CORRIDOR LENGTH</span>
            <Waves className="w-4 h-4 text-[#2563EB]" />
          </div>
          <div className="text-3xl font-bold text-[#2D2A26]">
            156 <span className="text-sm font-normal text-[#6B665E]">km</span>
          </div>
          <p className="text-xs text-[#6B665E] mt-2 leading-relaxed">
            Teesta valley routing from 5,200m notch down to Rangpo border.
          </p>
        </div>

        <div className="warm-card rounded-xl p-6 transition-all hover:border-[#D96B43]/40">
          <div className="flex items-center justify-between text-xs font-mono text-[#6B665E] mb-3">
            <span>COMPUTE PROFILE</span>
            <Cpu className="w-4 h-4 text-[#059669]" />
          </div>
          <div className="text-3xl font-bold text-[#2D2A26]">
            0 <span className="text-sm font-normal text-[#6B665E]">GPU Dep</span>
          </div>
          <p className="text-xs text-[#6B665E] mt-2 leading-relaxed">
            Deterministic Otsu SAR thresholding + D8 kinematic flow routing.
          </p>
        </div>

        <div className="warm-card rounded-xl p-6 transition-all hover:border-[#D96B43]/40">
          <div className="flex items-center justify-between text-xs font-mono text-[#6B665E] mb-3">
            <span>HISTORICAL SURGE</span>
            <Activity className="w-4 h-4 text-[#DC2626]" />
          </div>
          <div className="text-3xl font-bold text-[#DC2626]">
            44.8 <span className="text-sm font-normal text-[#6B665E]">MCM</span>
          </div>
          <p className="text-xs text-[#6B665E] mt-2 leading-relaxed">
            Oct 2023 breach volume released into Chungthang in 22 mins.
          </p>
        </div>
      </section>

      {/* 3. Technical Pillars (3-Column Grid) */}
      <section className="space-y-4">
        <div className="text-left">
          <h2 className="text-xl font-bold text-[#2D2A26]">Core Architectural Pillars</h2>
          <p className="text-xs text-[#6B665E] mt-0.5">
            Decoupled multi-sensor forensics, 3D spatial geometry, and hydrodynamic routing
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Pillar 1 */}
          <div className="warm-card rounded-xl p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-lg bg-[#FBF2ED] border border-[#F4D3C5] flex items-center justify-center text-[#D96B43]">
                <Radio className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-[#2D2A26]">
                All-Weather SAR Radar Forensics
              </h3>
              <p className="text-xs text-[#6B665E] leading-relaxed">
                Penetrates persistent Himalayan monsoonal cloud decks using Sentinel-1 C-Band synthetic aperture radar (5.405 GHz). Deterministic Otsu thresholding extracts specular calm water where backscatter is &lt; -18.4 dB, cross-validated with optical Sentinel-2 MNDWI.
              </p>
            </div>
            <div className="pt-2 border-t border-[#E5E0D8] flex items-center justify-between text-xs text-[#D96B43] font-medium">
              <span>94.1% IoU Agreement</span>
              <button 
                onClick={() => onNavigate('analytics')}
                className="hover:underline flex items-center gap-1 cursor-pointer"
              >
                Inspect Forensics <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Pillar 2 */}
          <div className="warm-card rounded-xl p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#2563EB]">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-[#2D2A26]">
                3D Topographic Cirque Mesh
              </h3>
              <p className="text-xs text-[#6B665E] leading-relaxed">
                Visualizes high-altitude terminal moraine relief and lateral amphitheater geometry. Interactive multi-year time-slider (2018–2026) models dynamic lake boundary expansion, pre-breach volume swelling, and catastrophic drainage.
              </p>
            </div>
            <div className="pt-2 border-t border-[#E5E0D8] flex items-center justify-between text-xs text-[#2563EB] font-medium">
              <span>5,200m Elevation Model</span>
              <button 
                onClick={() => onNavigate('explorer')}
                className="hover:underline flex items-center gap-1 cursor-pointer"
              >
                Open 3D Mesh <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Pillar 3 */}
          <div className="warm-card rounded-xl p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-lg bg-[#FEF2F2] border border-[#FEE2E2] flex items-center justify-center text-[#DC2626]">
                <Waves className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-[#2D2A26]">
                Downstream Manning Inundation
              </h3>
              <p className="text-xs text-[#6B665E] leading-relaxed">
                Solves open-channel Manning flow equations <code>v = (1/n) · R^(2/3) · S^(1/2)</code> down the Teesta gorge. Accurately predicts flood wave crest velocities and arrival times at Chungthang Dam (22m), Dikchu (58m), Singtam (94m), and Rangpo (118m).
              </p>
            </div>
            <div className="pt-2 border-t border-[#E5E0D8] flex items-center justify-between text-xs text-[#DC2626] font-medium">
              <span>Kinematic Wave Routing</span>
              <button 
                onClick={() => onNavigate('simulator')}
                className="hover:underline flex items-center gap-1 cursor-pointer"
              >
                Run Simulation <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Case Study Callout Box (South Lhonak Breach Calibration) */}
      <section className="warm-card rounded-xl p-6 border-l-4 border-l-[#D96B43] bg-gradient-to-r from-white via-white to-[#FAF6F2]">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
                HISTORICAL BENCHMARK: OCT 3–4, 2023
              </span>
              <span className="text-xs text-[#6B665E] font-mono">Teesta River Basin Flash Flood</span>
            </div>
            <h3 className="text-lg font-bold text-[#2D2A26]">
              Ground-Truth Forensic Verification on South Lhonak Lake
            </h3>
            <p className="text-xs text-[#6B665E] max-w-3xl leading-relaxed">
              An ice-rock avalanche into South Lhonak triggered the breach of its moraine dam. The 1,200 MW Chungthang Dam was swept away in 22 minutes. GLOF Watch demonstrates deterministic hazard detection and early warning propagation for this exact incident.
            </p>
          </div>

          <button
            onClick={() => onNavigate('simulator')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D96B43] hover:bg-[#C45A32] text-white font-medium text-xs whitespace-nowrap transition-colors cursor-pointer"
          >
            <span>Simulate Oct 2023 Breach</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* 5. Academic Verification Banner */}
      <footer className="warm-card-subtle rounded-xl p-5 border border-[#E5E0D8] text-center text-xs text-[#6B665E] space-y-1">
        <div className="font-semibold text-[#2D2A26]">
          Department of Computer Science & Engineering / Artificial Intelligence & Machine Learning
        </div>
        <div>
          RV College of Engineering (RVCE), Bengaluru • Experiential Learning Capstone 2026
        </div>
        <div className="text-[11px] text-[#9E988F] pt-1">
          Ground-truth telemetry referenced from Copernicus Sentinel Open Access Hub, ISRO NRSC Glacial Reports, and CWC Hydrological Bulletins.
        </div>
      </footer>
    </div>
  );
};
