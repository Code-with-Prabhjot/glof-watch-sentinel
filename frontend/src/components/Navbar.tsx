import React, { useState, useEffect } from 'react';
import { 
  Home,
  ShieldAlert, 
  Layers, 
  BarChart3, 
  Activity, 
  Radio, 
  Satellite, 
  AlertTriangle,
  ChevronDown
} from 'lucide-react';

import type { EngineMode } from '../types';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  selectedBasin: string;
  setSelectedBasin: (basin: string) => void;
  selectedLakeId: string;
  setSelectedLakeId: (lakeId: string) => void;
  onOpenAlertModal: () => void;
  engineMode?: EngineMode;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  selectedBasin,
  setSelectedBasin,
  selectedLakeId,
  setSelectedLakeId,
  onOpenAlertModal,
  engineMode = 'live'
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

  const catchments = [
    { id: 'lake-faverges', label: 'Simmental Valley / Plaine Morte' },
    { id: 'gornersee', label: 'Mattertal Valley / Gorner Glacier' },
    { id: 'lac-du-gietro', label: 'Bagnes Valley / Mauvoisin' },
    { id: 'marjelensee', label: 'Great Aletsch Glacier Basin' }
  ];

  const currentCatchmentLabel = catchments.find(c => c.id === selectedLakeId)?.label || selectedBasin;

  const navItems = [
    { id: 'landing', label: 'Overview', icon: Home },
    { id: 'threat-matrix', label: 'Threat Matrix', icon: ShieldAlert },
    { id: 'explorer', label: '3D Sentinel Explorer', icon: Layers },
    { id: 'analytics', label: 'Hydrological Forensics', icon: BarChart3 },
    { id: 'simulator', label: 'Inundation Simulator', icon: Activity },
  ];

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E5E0D8] px-4 py-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Branding & Mission Title */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setActiveTab('landing')}
            className="flex items-center gap-3 text-left cursor-pointer group"
          >
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#FBF2ED] border border-[#F4D3C5] text-[#D96B43] shadow-sm group-hover:scale-105 transition-transform">
              <Radio className="w-5 h-5 text-[#D96B43]" />
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold tracking-tight text-[#2D2A26] text-base">
                  ALPS-SENTINEL
                </span>
                <span className="text-[#D96B43] font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FBF2ED] border border-[#F4D3C5]">
                  SWISS ALPS
                </span>
              </div>
              <p className="text-[11px] text-[#6B665E] font-mono tracking-tight flex items-center gap-1.5">
                <span>Alpine Glacial Lake Forensics</span>
                <span className="text-[#D96B43]">•</span>
                <span className="text-[#059669] font-medium">ESA SAR C-BAND SYNCED</span>
              </p>
            </div>
          </button>
        </div>

        {/* Telemetry Status, Catchment Selector & Emergency Dispatch */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Catchment Selector */}
          <div className="relative group">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FBF9F6] border border-[#E5E0D8] hover:border-[#D96B43]/50 transition-colors cursor-pointer text-xs font-mono text-[#2D2A26]">
              <Satellite className="w-3.5 h-3.5 text-[#D96B43]" />
              <span className="max-w-[200px] sm:max-w-none truncate">{currentCatchmentLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#6B665E]" />
            </div>
            <div className="absolute right-0 mt-1 w-80 hidden group-hover:block bg-white border border-[#E5E0D8] rounded-xl shadow-lg p-1.5 z-50 text-xs">
              {catchments.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedLakeId(c.id);
                    setSelectedBasin(c.label);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg font-mono transition-colors cursor-pointer ${
                    selectedLakeId === c.id 
                      ? 'bg-[#FBF2ED] text-[#D96B43] font-medium border border-[#F4D3C5]' 
                      : 'text-[#2D2A26] hover:bg-[#F4F0E8]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* System Status Pill */}
          <div
            className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono text-[11px] ${
              engineMode === 'live'
                ? 'bg-[#D1FAE5] border-[#A7F3D0] text-[#059669]'
                : 'bg-[#FEF3C7] border-[#FDE68A] text-[#B45309]'
            }`}
            title={
              engineMode === 'live'
                ? 'Connected to live FastAPI SAR & 1D Diffusive-Wave backend'
                : 'Serving verified paper & TestClient telemetry snapshot'
            }
          >
            <span className={`w-1.5 h-1.5 rounded-full ${engineMode === 'live' ? 'bg-[#059669]' : 'bg-[#D97706]'}`} />
            <span>{engineMode === 'live' ? 'LIVE ENGINE' : 'VERIFIED SNAPSHOT'}</span>
          </div>

          {/* Time Badge */}
          <div className="hidden xl:block text-[11px] font-mono text-[#6B665E] px-2.5 py-1 rounded-lg bg-[#F4F0E8] border border-[#E5E0D8]">
            {timeStr}
          </div>

          {/* FOEN Breach Protocol Action Button */}
          <button
            onClick={onOpenAlertModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FEE2E2] hover:bg-[#FECDCD] border border-[#FECACA] text-[#DC2626] font-mono text-xs font-semibold transition-all cursor-pointer shadow-sm"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626]" />
            <span>FOEN BREACH PROTOCOL</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs (5 Clean Pages) */}
      <nav className="max-w-7xl mx-auto mt-2.5 pt-2 border-t border-[#E5E0D8] flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs font-mono">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-[#FBF2ED] text-[#D96B43] border border-[#F4D3C5] font-semibold shadow-sm'
                  : 'text-[#6B665E] hover:text-[#2D2A26] hover:bg-[#F4F0E8]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#D96B43]' : 'text-[#6B665E]'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
