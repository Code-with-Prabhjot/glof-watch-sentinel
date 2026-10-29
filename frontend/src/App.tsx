import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { ThreatBoard } from './components/ThreatBoard';
import { Sentinel3DExplorer } from './components/Sentinel3DExplorer';
import { HydrologicalAnalytics } from './components/HydrologicalAnalytics';
import { InundationSimulator } from './components/InundationSimulator';
import { BreachProtocolModal } from './components/BreachProtocolModal';
import type { LakeInfo, TimelineEntry, SARAnalysisResponse } from './types';
import { fetchLakes, fetchLakeTimeline, fetchSARAnalysis } from './services/api';
import { Radio, ShieldCheck } from 'lucide-react';

export function App() {
  const [activeTab, setActiveTab] = useState<string>('landing');
  const [selectedBasin, setSelectedBasin] = useState<string>("Bernese & Valais Alps — Swiss Alps");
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
        // Default to Lake Faverges (primary focus)
        const defaultLake = lakesData.find(l => l.id === 'lake-faverges') || lakesData[0];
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
    setActiveTab('explorer');
  };

  const handleNavigateToSimulator = (lake: LakeInfo) => {
    setSelectedLake(lake);
    setActiveTab('simulator');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#2D2A26] flex flex-col font-sans">
      {/* Top Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        selectedBasin={selectedBasin}
        setSelectedBasin={setSelectedBasin}
        onOpenAlertModal={() => setIsAlertModalOpen(true)}
      />

      {/* Main Content Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {loading || !selectedLake ? (
          <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3 font-mono">
            <Radio className="w-8 h-8 text-[#D96B43] animate-spin" />
            <div className="text-sm text-[#6B665E] tracking-wide">
              CONNECTING TO SAR RADAR CONSTELLATION & D8 DEM ENGINE...
            </div>
          </div>
        ) : (
          <>
            {/* Page 1: Home & Case Study Overview */}
            {activeTab === 'landing' && (
              <LandingPage onNavigate={(page) => setActiveTab(page)} />
            )}

            {/* Page 2: Basin Hazard & Threat Board */}
            {activeTab === 'threat-matrix' && (
              <ThreatBoard
                lakes={lakes}
                selectedLake={selectedLake}
                onSelectLake={setSelectedLake}
                onNavigateToExplorer={handleNavigateToExplorer}
                onNavigateToSimulator={handleNavigateToSimulator}
              />
            )}

            {/* Page 3: 3D Sentinel Explorer */}
            {activeTab === 'explorer' && (
              <Sentinel3DExplorer
                lake={selectedLake}
                timeline={timeline}
              />
            )}

            {/* Page 4: Hydrological & SAR Forensics */}
            {activeTab === 'analytics' && (
              <HydrologicalAnalytics
                lake={selectedLake}
                timeline={timeline}
                sarAnalysis={sarAnalysis}
              />
            )}

            {/* Page 5: Breach Wave Inundation Simulator */}
            {activeTab === 'simulator' && (
              <InundationSimulator
                lake={selectedLake}
                onOpenAlertModal={() => setIsAlertModalOpen(true)}
              />
            )}
          </>
        )}
      </main>

      {/* Breach Emergency Protocol Modal */}
      {selectedLake && (
        <BreachProtocolModal
          isOpen={isAlertModalOpen}
          onClose={() => setIsAlertModalOpen(false)}
          lake={selectedLake}
        />
      )}

      {/* Bottom Command-Center Telemetry Bar */}
      <footer className="bg-[#F4F0E8] border-t border-[#E5E0D8] px-4 py-3.5 text-xs font-mono text-[#6B665E]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#059669]" />
            <span className="font-semibold text-[#2D2A26]">GLOF Watch: European Alps Glacial Lake Sentinel</span>
            <span className="text-[#D5CEC4]">|</span>
            <span className="text-[#D96B43]">Bernese & Valais Alps Forensic Deployment</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
              Copernicus STAC Pre-Cached
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D96B43]" />
              Otsu &lt; -17.8 dB Calibrated
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
              D8 Manning Hydro Online
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
