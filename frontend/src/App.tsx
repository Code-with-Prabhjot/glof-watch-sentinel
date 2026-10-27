import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { ThreatBoard } from './components/ThreatBoard';
import { Sentinel3DExplorer } from './components/Sentinel3DExplorer';
import { HydrologicalAnalytics } from './components/HydrologicalAnalytics';
import { InundationSimulator } from './components/InundationSimulator';
import { BreachProtocolModal } from './components/BreachProtocolModal';
import { LakeInfo, TimelineEntry, SARAnalysisResponse } from './types';
import { fetchLakes, fetchLakeTimeline, fetchSARAnalysis } from './services/api';
import { Radio, Satellite, ShieldCheck, HeartPulse } from 'lucide-react';

export function App() {
  const [activeTab, setActiveTab] = useState<string>('threat-board');
  const [selectedBasin, setSelectedBasin] = useState<string>("Teesta River Basin - Sikkim Himalayas");
  const [lakes, setLakes] = useState<LakeInfo[]>([]);
  const [selectedLake, setSelectedLake] = useState<LakeInfo | null>(null);
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const [sarAnalysis, setSarAnalysis] = useState<SARAnalysisResponse | null>(null);
  const [isAlertModalOpen, setIsAlertModalOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  // Initial load: Lakes
  useEffect(() => {
    let isMounted = true;
    const init = async () => {
      setLoading(true);
      const lakesData = await fetchLakes();
      if (isMounted && lakesData.length > 0) {
        setLakes(lakesData);
        // Default to South Lhonak Lake (primary focus)
        const defaultLake = lakesData.find(l => l.id === 'south-lhonak') || lakesData[0];
        setSelectedLake(defaultLake);
      }
      if (isMounted) setLoading(false);
    };
    init();
    return () => { isMounted = false; };
  }, []);

  // Update timeline and SAR telemetry when selected lake changes
  useEffect(() => {
    if (!selectedLake) return;
    let isMounted = true;

    const loadLakeDetails = async () => {
      const [tl, sar] = await Promise.all([
        fetchLakeTimeline(selectedLake.id),
        fetchSARAnalysis(selectedLake.id)
      ]);
      if (isMounted) {
        setTimeline(tl);
        setSarAnalysis(sar);
      }
    };
    loadLakeDetails();
    return () => { isMounted = false; };
  }, [selectedLake]);

  const handleNavigateToExplorer = (lake: LakeInfo) => {
    setSelectedLake(lake);
    setActiveTab('sentinel-explorer');
  };

  const handleNavigateToSimulator = (lake: LakeInfo) => {
    setSelectedLake(lake);
    setActiveTab('simulator');
  };

  return (
    <div className="min-h-screen bg-[#070d18] text-slate-100 flex flex-col cyber-grid">
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        selectedBasin={selectedBasin}
        setSelectedBasin={setSelectedBasin}
        onOpenAlertModal={() => setIsAlertModalOpen(true)}
      />

      {/* Main Content Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6">
        {loading || !selectedLake ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 font-mono">
            <Radio className="w-8 h-8 text-cyan-400 animate-spin" />
            <div className="text-sm text-cyan-300 tracking-wider">
              CONNECTING TO SAR RADAR CONSTELLATION & D8 DEM ENGINE...
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'threat-board' && (
              <ThreatBoard
                lakes={lakes}
                selectedLake={selectedLake}
                onSelectLake={setSelectedLake}
                onNavigateToExplorer={handleNavigateToExplorer}
                onNavigateToSimulator={handleNavigateToSimulator}
              />
            )}

            {activeTab === 'sentinel-explorer' && (
              <Sentinel3DExplorer
                lake={selectedLake}
                timeline={timeline}
              />
            )}

            {activeTab === 'analytics' && (
              <HydrologicalAnalytics
                lake={selectedLake}
                timeline={timeline}
                sarAnalysis={sarAnalysis}
              />
            )}

            {activeTab === 'simulator' && (
              <InundationSimulator
                lake={selectedLake}
                onOpenAlertModal={() => setIsAlertModalOpen(true)}
              />
            )}
          </>
        )}
      </main>

      {/* Breach Civil Protocol Modal */}
      {selectedLake && (
        <BreachProtocolModal
          isOpen={isAlertModalOpen}
          onClose={() => setIsAlertModalOpen(false)}
          lake={selectedLake}
        />
      )}

      {/* Bottom Command-Center Telemetry Bar */}
      <footer className="bg-[#050914] border-t border-slate-800/80 px-4 py-3 text-xs font-mono text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>GLOF Watch Himalayan Glacial Lake Sentinel</span>
            <span className="text-slate-600">|</span>
            <span className="text-cyan-400">Teesta River Basin Forensic Deployment</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1 text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Copernicus STAC Pre-Cached
            </span>
            <span className="flex items-center gap-1 text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
              Otsu &lt; -18 dB Validated
            </span>
            <span className="flex items-center gap-1 text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              D8 Manning Hydro Online
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
