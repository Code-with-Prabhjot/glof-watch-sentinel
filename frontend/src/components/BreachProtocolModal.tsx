import React, { useState } from 'react';
import { 
  AlertTriangle, 
  X, 
  Radio, 
  CheckCircle2, 
  Volume2, 
  Send,
  Clock
} from 'lucide-react';
import type { LakeInfo } from '../types';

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

  if (!isOpen) return null;

  const handleBroadcastDispatch = () => {
    setRadioBroadcastSent(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl bg-white border border-[#E5E0D8] rounded-2xl shadow-xl overflow-hidden">
        {/* Header Alert Strip */}
        <div className="bg-[#DC2626] px-6 py-3.5 flex items-center justify-between text-white font-mono">
          <div className="flex items-center gap-2 font-bold tracking-wider text-sm">
            <AlertTriangle className="w-5 h-5" />
            <span>CRITICAL CIVIL DEFENSE PROTOCOL: LEVEL-1 GLOF BREACH ALERT</span>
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
                BREACH ACTIVE
              </span>
            </div>
            <div className="text-[#6B665E] text-[11px] leading-relaxed">
              Catastrophic moraine dam failure confirmed by Sentinel-1 SAR telemetry. Estimated initial surge release: <strong className="text-[#2D2A26]">{lake.estimated_volume_mcm} MCM</strong> at peak velocity <strong className="text-[#2D2A26]">14.8 m/s</strong>.
            </div>
          </div>

          {/* Impact Countdown Windows */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#FECACA]">
              <div className="flex items-center gap-1.5 text-[#DC2626] font-bold">
                <Clock className="w-4 h-4" />
                <span>Chungthang Dam</span>
              </div>
              <div className="text-2xl font-bold text-[#2D2A26] mt-1 font-mono">22 MINS</div>
              <div className="text-[10px] text-[#DC2626]">Peak depth: 18.4m</div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#FDE68A]">
              <div className="flex items-center gap-1.5 text-[#D97706] font-bold">
                <Clock className="w-4 h-4" />
                <span>Dikchu Town</span>
              </div>
              <div className="text-2xl font-bold text-[#2D2A26] mt-1 font-mono">58 MINS</div>
              <div className="text-[10px] text-[#D97706]">Peak depth: 11.2m</div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#DBEAFE]">
              <div className="flex items-center gap-1.5 text-[#2563EB] font-bold">
                <Clock className="w-4 h-4" />
                <span>Singtam Bridge</span>
              </div>
              <div className="text-2xl font-bold text-[#2D2A26] mt-1 font-mono">94 MINS</div>
              <div className="text-[10px] text-[#2563EB]">Peak depth: 7.4m</div>
            </div>
          </div>

          {/* Emergency Broadcast Channels */}
          <div className="space-y-2 border-t border-[#E5E0D8] pt-3">
            <div className="text-[#2D2A26] font-bold">Automated Civil Defense Actions:</div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F5] border border-[#E5E0D8]">
              <div className="flex items-center gap-2.5">
                <Volume2 className="w-4 h-4 text-[#D97706]" />
                <div>
                  <div className="text-[#2D2A26] font-semibold">Teesta Valley Acoustic Sirens</div>
                  <div className="text-[10px] text-[#6B665E]">12 multi-frequency high-decibel horns along riverbank</div>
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
                  <div className="text-[#2D2A26] font-semibold">Emergency SMS Broadcast (CAP / NDMA)</div>
                  <div className="text-[10px] text-[#6B665E]">Cell broadcast priority override to 142,000 residents in valley floor</div>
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
