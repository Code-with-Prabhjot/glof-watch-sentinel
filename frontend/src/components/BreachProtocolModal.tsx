import React, { useState } from 'react';
import { 
  AlertTriangle, 
  X, 
  Radio, 
  ShieldAlert, 
  CheckCircle2, 
  Volume2, 
  Send,
  Building,
  PhoneCall,
  Clock
} from 'lucide-react';
import { LakeInfo } from '../types';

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
  const [sirensArmed, setSirensArmed] = useState<boolean>(true);
  const [radioBroadcastSent, setRadioBroadcastSent] = useState<boolean>(false);
  const [smsGatewayDispatched, setSmsGatewayDispatched] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleBroadcastDispatch = () => {
    setRadioBroadcastSent(true);
    setSmsGatewayDispatched(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-2xl bg-[#0b1329] border-2 border-red-500 rounded-2xl shadow-[0_0_50px_rgba(239,68,68,0.5)] overflow-hidden">
        {/* Header Alert Strip */}
        <div className="bg-red-600 px-6 py-3 flex items-center justify-between text-white font-mono">
          <div className="flex items-center gap-2 font-bold tracking-widest text-sm">
            <AlertTriangle className="w-5 h-5 animate-bounce" />
            <span>CRITICAL CIVIL DEFENSE PROTOCOL: LEVEL-1 GLOF BREACH ALERT</span>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-red-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 font-mono text-xs">
          {/* Incident Telemetry Summary */}
          <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-red-400 font-bold uppercase tracking-wider">
                ORIGIN: {lake.name} (LAT {lake.coordinates[1]}°N / LON {lake.coordinates[0]}°E)
              </span>
              <span className="text-[10px] bg-red-500 text-black font-extrabold px-2 py-0.5 rounded">
                BREACH ACTIVE
              </span>
            </div>
            <div className="text-slate-300 text-[11px] leading-relaxed">
              Catastrophic moraine dam failure confirmed by Sentinel-1 SAR telemetry. Estimated initial surge release: <strong className="text-white">{lake.estimated_volume_mcm} MCM</strong> at peak velocity <strong className="text-white">14.8 m/s</strong>.
            </div>
          </div>

          {/* Impact Countdown Windows */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-slate-900 border border-red-500/50">
              <div className="flex items-center gap-1.5 text-red-400 font-bold">
                <Clock className="w-4 h-4" />
                <span>Chungthang Dam</span>
              </div>
              <div className="text-2xl font-extrabold text-white mt-1">22 MINS</div>
              <div className="text-[10px] text-amber-300">Peak depth: 18.4m</div>
            </div>

            <div className="p-3 rounded-lg bg-slate-900 border border-amber-500/50">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                <Clock className="w-4 h-4" />
                <span>Dikchu Town</span>
              </div>
              <div className="text-2xl font-extrabold text-white mt-1">58 MINS</div>
              <div className="text-[10px] text-amber-300">Peak depth: 11.2m</div>
            </div>

            <div className="p-3 rounded-lg bg-slate-900 border border-cyan-500/50">
              <div className="flex items-center gap-1.5 text-cyan-400 font-bold">
                <Clock className="w-4 h-4" />
                <span>Singtam Bridge</span>
              </div>
              <div className="text-2xl font-extrabold text-white mt-1">94 MINS</div>
              <div className="text-[10px] text-cyan-300">Peak depth: 7.4m</div>
            </div>
          </div>

          {/* Emergency Broadcast Channels */}
          <div className="space-y-2 border-t border-slate-800 pt-3">
            <div className="text-slate-300 font-bold">Automated Civil Defense Actions:</div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-900/80 border border-slate-800">
              <div className="flex items-center gap-2.5">
                <Volume2 className="w-4 h-4 text-amber-400" />
                <div>
                  <div className="text-slate-200 font-semibold">Teesta Valley Acoustic Sirens</div>
                  <div className="text-[10px] text-slate-400">12 multi-frequency high-decibel horns along riverbank</div>
                </div>
              </div>
              <span className="text-xs text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> ARMED
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-900/80 border border-slate-800">
              <div className="flex items-center gap-2.5">
                <Radio className="w-4 h-4 text-cyan-400" />
                <div>
                  <div className="text-slate-200 font-semibold">Emergency SMS Broadcast (CAP / NDMA)</div>
                  <div className="text-[10px] text-slate-400">Cell broadcast priority override to 142,000 residents in valley floor</div>
                </div>
              </div>
              <span className={`text-xs flex items-center gap-1 ${radioBroadcastSent ? 'text-emerald-400 font-bold' : 'text-slate-400'}`}>
                {radioBroadcastSent ? <><CheckCircle2 className="w-3.5 h-3.5" /> DISPATCHED</> : 'READY'}
              </span>
            </div>
          </div>

          {/* Footer Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
            >
              Close Window
            </button>

            <button
              onClick={handleBroadcastDispatch}
              className="flex items-center gap-2 px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold transition-all shadow-[0_0_20px_rgba(239,68,68,0.5)] cursor-pointer"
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
