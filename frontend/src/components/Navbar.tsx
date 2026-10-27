import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  Layers, 
  BarChart3, 
  Activity, 
  Radio, 
  Satellite, 
  AlertTriangle,
  ChevronDown
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  selectedBasin: string;
  setSelectedBasin: (basin: string) => void;
  onOpenAlertModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  selectedBasin,
  setSelectedBasin,
  onOpenAlertModal
}) => {
  const [timeStr, setTimeStr] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toUTCString().replace('GMT', 'UTC'));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const basins = [
    "Teesta River Basin - Sikkim Himalayas",
    "Dudh Koshi Basin - Khumbu Nepal",
    "Pho Chhu Basin - Lunana Bhutan"
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#070d18]/90 backdrop-blur-md border-b border-cyan-500/20 px-4 py-2.5">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Branding & Mission Title */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-lg bg-cyan-950/80 border border-cyan-400/40 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
            <Radio className="w-5 h-5 text-cyan-400 animate-pulse" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full animate-ping" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold tracking-wider text-white text-base md:text-lg flex items-center gap-1.5">
                GLOF WATCH <span className="text-cyan-400 font-mono text-xs px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/30">SENTINEL</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono tracking-tight flex items-center gap-1">
              <span>Himalayan Glacial Lake Forensics</span>
              <span className="text-cyan-500">•</span>
              <span className="text-emerald-400">SAR RADAR SYNCED</span>
            </p>
          </div>
        </div>

        {/* Telemetry Status & Basin Selector */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Target Basin Selector */}
          <div className="relative group">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700/80 hover:border-cyan-500/40 transition-colors cursor-pointer text-xs font-mono text-slate-200">
              <Satellite className="w-3.5 h-3.5 text-cyan-400" />
              <span>{selectedBasin}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="absolute left-0 mt-1 w-72 hidden group-hover:block bg-[#0f172a] border border-cyan-500/30 rounded-lg shadow-2xl p-1 z-50 text-xs">
              {basins.map((b) => (
                <button
                  key={b}
                  onClick={() => setSelectedBasin(b)}
                  className={`w-full text-left px-3 py-2 rounded font-mono transition-colors ${
                    selectedBasin === b 
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' 
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          {/* System Status Pill */}
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 font-mono text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="tracking-wide">ALL SYSTEMS NOMINAL</span>
          </div>

          {/* Time Badge */}
          <div className="hidden xl:block text-[11px] font-mono text-slate-400 px-2.5 py-1 rounded bg-slate-900/60 border border-slate-800">
            {timeStr}
          </div>

          {/* Emergency Alert Button */}
          <button
            onClick={onOpenAlertModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/30 border border-red-500/50 text-red-400 hover:text-red-300 font-mono text-xs transition-all cursor-pointer shadow-[0_0_12px_rgba(239,68,68,0.2)]"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-red-400 animate-bounce" />
            <span>BREACH DISPATCH</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="max-w-7xl mx-auto mt-2.5 pt-2 border-t border-slate-800/80 flex items-center gap-1 md:gap-2 overflow-x-auto pb-1 text-xs font-mono">
        <button
          onClick={() => setActiveTab('threat-board')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'threat-board'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.25)] font-semibold'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <ShieldAlert className="w-4 h-4 text-cyan-400" />
          <span>Threat Board & Matrix</span>
        </button>

        <button
          onClick={() => setActiveTab('sentinel-explorer')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'sentinel-explorer'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.25)] font-semibold'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <Layers className="w-4 h-4 text-cyan-400" />
          <span>3D Sentinel Explorer</span>
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'analytics'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.25)] font-semibold'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <BarChart3 className="w-4 h-4 text-cyan-400" />
          <span>Hydrological & SAR Forensics</span>
        </button>

        <button
          onClick={() => setActiveTab('simulator')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'simulator'
              ? 'bg-red-500/20 text-red-300 border border-red-500/50 shadow-[0_0_10px_rgba(239,68,68,0.25)] font-semibold'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <Activity className="w-4 h-4 text-red-400" />
          <span>Inundation & Evacuation Sim</span>
        </button>
      </nav>
    </header>
  );
};
