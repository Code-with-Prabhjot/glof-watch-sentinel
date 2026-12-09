import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  X, 
  Radio, 
  CheckCircle2, 
  Volume2, 
  Send,
  Clock
} from 'lucide-react';
import type { LakeInfo, FloodSimulationResponse } from '../types';
import { fetchFloodSimulation } from '../services/api';

interface BreachProtocolModalProps {
  isOpen: boolean;
  onClose: () => void;
  lake: LakeInfo;
}

export const BreachProtocolModal: React.FC<BreachProtocolModalProps> = ({
  isOpen,
  onClose,
  lake
}) => {
  const [radioBroadcastSent, setRadioBroadcastSent] = useState<boolean>(false);
  const [simData, setSimData] = useState<FloodSimulationResponse | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let mounted = true;
    fetchFloodSimulation(lake.id, lake.estimated_volume_mcm).then((res) => {
      if (mounted && res) setSimData(res);
    });
    return () => { mounted = false; };
  }, [isOpen, lake.id, lake.estimated_volume_mcm]);

  if (!isOpen) return null;

  const handleBroadcastDispatch = () => {
    setRadioBroadcastSent(true);
  };

  const portalVel = simData?.profile_stations?.[0]?.velocity_ms ?? 8.05;
  const portalQ = simData?.model_metadata.initial_peak_discharge_m3s ?? 117.0;
  const topCheckpoints = (simData?.impact_checkpoints || []).slice(0, 3);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl bg-white border border-[#E5E0D8] rounded-2xl shadow-xl overflow-hidden">
        {/* Header Alert Strip */}
        <div className="bg-[#DC2626] px-6 py-3.5 flex items-center justify-between text-white font-mono">
          <div className="flex items-center gap-2 font-bold tracking-wider text-sm">
            <AlertTriangle className="w-5 h-5" />
            <span>SWISS CIVIL DEFENSE (FOCP / BABS): LEVEL-1 GLOF BREACH ALERT</span>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-black/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 font-mono text-xs">
          {/* Incident Telemetry Summary */}
          <div className="p-4 rounded-xl bg-[#FFF5F5] border border-[#FECACA] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[#DC2626] font-bold uppercase tracking-wider">
                ORIGIN: {lake.name} (LAT {lake.coordinates[1]}°N / LON {lake.coordinates[0]}°E)
              </span>
              <span className="text-[10px] bg-[#DC2626] text-white font-bold px-2 py-0.5 rounded">
                DRAINAGE SURGE ACTIVE
              </span>
            </div>
            <div className="text-[#6B665E] text-[11px] leading-relaxed">
              Englacial/subglacial drainage failure confirmed by Sentinel-1 SAR radar telemetry. Estimated surge release: <strong className="text-[#2D2A26]">{lake.estimated_volume_mcm.toFixed(2)} MCM</strong> (<strong className="text-[#2D2A26]">{portalQ.toFixed(1)} m³/s</strong> at <strong className="text-[#2D2A26]">{portalVel.toFixed(2)} m/s</strong>) into {lake.basin}.
            </div>
          </div>

          {/* Impact Countdown Windows */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {topCheckpoints.map((cp, idx) => {
              const cardBorder = idx === 0 ? 'border-[#FECACA]' : idx === 1 ? 'border-[#FDE68A]' : 'border-[#DBEAFE]';
              const textColor = idx === 0 ? 'text-[#DC2626]' : idx === 1 ? 'text-[#D97706]' : 'text-[#2563EB]';
              return (
                <div key={cp.station_id} className={`p-3.5 rounded-xl bg-[#FAF8F5] border ${cardBorder}`}>
                  <div className={`flex items-center gap-1.5 ${textColor} font-bold`}>
                    <Clock className="w-4 h-4 shrink-0" />
                    <span className="truncate">{cp.name}</span>
                  </div>
                  <div className="text-2xl font-bold text-[#2D2A26] mt-1 font-mono">{cp.arrival_time_min.toFixed(1)} MINS</div>
                  <div className={`text-[10px] ${textColor}`}>Peak depth: {cp.peak_depth_m.toFixed(2)}m • {cp.peak_discharge_m3s.toFixed(1)} m³/s</div>
                </div>
              );
            })}
          </div>

          {/* Emergency Broadcast Channels */}
          <div className="space-y-2 border-t border-[#E5E0D8] pt-3">
            <div className="text-[#2D2A26] font-bold">Swiss Federal & Cantonal Civil Defense Actions:</div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F5] border border-[#E5E0D8]">
              <div className="flex items-center gap-2.5">
                <Volume2 className="w-4 h-4 text-[#D97706]" />
                <div>
                  <div className="text-[#2D2A26] font-semibold">Polyalert National Siren System ({lake.basin})</div>
                  <div className="text-[10px] text-[#6B665E]">Stationary general alert sirens activated along {lake.nearest_settlement} corridor</div>
                </div>
              </div>
              <span className="text-xs text-[#059669] flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" /> ARMED
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F5] border border-[#E5E0D8]">
              <div className="flex items-center gap-2.5">
                <Radio className="w-4 h-4 text-[#2563EB]" />
                <div>
                  <div className="text-[#2D2A26] font-semibold">Alertswiss Push & Radio SRF Broadcast (BABS / FOCP)</div>
                  <div className="text-[10px] text-[#6B665E]">Urgent mobile app push & emergency radio broadcast to {lake.basin}</div>
                </div>
              </div>
              <span className={`text-xs flex items-center gap-1 ${radioBroadcastSent ? 'text-[#059669] font-bold' : 'text-[#6B665E]'}`}>
                {radioBroadcastSent ? <><CheckCircle2 className="w-3.5 h-3.5" /> DISPATCHED</> : 'READY'}
              </span>
            </div>
          </div>

          {/* Footer Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E5E0D8]">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#F4F0E8] hover:bg-[#EAE4D9] text-[#2D2A26] font-medium transition-colors cursor-pointer"
            >
              Close Window
            </button>

            <button
              onClick={handleBroadcastDispatch}
              className="flex items-center gap-2 px-5 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold transition-all shadow-sm cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{radioBroadcastSent ? 'BROADCAST TRANSMITTED' : 'EXECUTE EMERGENCY BROADCAST'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
