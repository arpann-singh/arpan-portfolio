'use client';

import { useState } from 'react';
import {
  Activity,
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Layers,
  Play,
  QrCode,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';

export interface ProjectSandboxProps {
  projectSlug?: string | undefined;
}

type SandboxScenario = 'alpr' | 'emergency';

export function ProjectSandbox({ projectSlug }: ProjectSandboxProps) {
  const isAlprDefault = !projectSlug || projectSlug.includes('trajecto') || projectSlug.includes('alpr');
  const [activeScenario, setActiveScenario] = useState<SandboxScenario>(
    isAlprDefault ? 'alpr' : 'emergency'
  );

  // ALPR State
  const [alprImage, setAlprImage] = useState<'highway' | 'toll' | 'night'>('highway');
  const [isScanning, setIsScanning] = useState(false);
  const [alprResult, setAlprResult] = useState<{
    plate: string;
    state: string;
    confidence: number;
    latencyMs: number;
    bbox: [number, number, number, number];
  } | null>({
    plate: 'CG 07 BW 2026',
    state: 'Chhattisgarh (Bhilai Division)',
    confidence: 99.4,
    latencyMs: 16.8,
    bbox: [320, 140, 480, 260],
  });

  // Emergency State
  const [emergencyCode, setEmergencyCode] = useState<'red' | 'amber'>('red');
  const [isDispatching, setIsDispatching] = useState(false);
  const [emergencyPayload, setEmergencyPayload] = useState<{
    token: string;
    hospital: string;
    bedBay: string;
    etaMinutes: number;
    status: string;
  } | null>({
    token: 'MS-EMG-9984-7F2A',
    hospital: 'Bhilai District Multi-Specialty Trauma Center',
    bedBay: 'ICU Critical Care Bay 04',
    etaMinutes: 5.8,
    status: 'ACTIVE_TELEMETRY_SYNCED',
  });

  const [copied, setCopied] = useState(false);

  const runAlprScan = () => {
    setIsScanning(true);
    setAlprResult(null);
    setTimeout(() => {
      const plates: Record<string, { plate: string; conf: number; ms: number }> = {
        highway: { plate: 'CG 07 BW 2026', conf: 99.4, ms: 16.8 },
        toll: { plate: 'MH 12 QX 4410', conf: 98.7, ms: 18.2 },
        night: { plate: 'DL 01 AB 9002', conf: 97.9, ms: 21.4 },
      };
      const sel = plates[alprImage] || plates.highway!;
      setAlprResult({
        plate: sel.plate,
        state: 'Verified National Vehicle Registry (VAHAN)',
        confidence: sel.conf,
        latencyMs: sel.ms,
        bbox: [310, 135, 490, 265],
      });
      setIsScanning(false);
    }, 600);
  };

  const runEmergencyDispatch = () => {
    setIsDispatching(true);
    setEmergencyPayload(null);
    setTimeout(() => {
      setEmergencyPayload({
        token: `MS-EMG-${Math.floor(1000 + Math.random() * 9000)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
        hospital: 'Bhilai District Multi-Specialty Trauma Center',
        bedBay: emergencyCode === 'red' ? 'ICU Critical Care Bay 04' : 'Emergency Triage Ward 02',
        etaMinutes: emergencyCode === 'red' ? 4.6 : 8.2,
        status: 'DISPATCH_VERIFIED_AND_ENCRYPTED',
      });
      setIsDispatching(false);
    }, 550);
  };

  const copyJson = (data: any) => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-2xl border-2 border-accent/30 bg-surface/90 shadow-2xl backdrop-blur-xl p-5 sm:p-7 space-y-6">
      {/* Sandbox Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-hairline pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/20 border border-accent/40 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-accent">
              <Sparkles className="h-3 w-3" />
              <span>Interactive Systems Sandbox</span>
            </span>
            <span className="text-[11px] font-mono text-ink/60">
              [ LIVE IN-BROWSER SIMULATION ]
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-bold font-sans text-ink">
            Production Model Inference & Systems Telemetry
          </h3>
        </div>

        {/* Scenario Switcher */}
        <div className="inline-flex rounded-lg border border-hairline bg-canvas/60 p-1">
          <button
            type="button"
            onClick={() => setActiveScenario('alpr')}
            className={`rounded-md px-3 py-1 text-xs font-mono font-medium transition-all ${
              activeScenario === 'alpr'
                ? 'bg-accent text-white shadow-sm'
                : 'text-ink/70 hover:text-ink'
            }`}
          >
            TrajectoNet ALPR
          </button>
          <button
            type="button"
            onClick={() => setActiveScenario('emergency')}
            className={`rounded-md px-3 py-1 text-xs font-mono font-medium transition-all ${
              activeScenario === 'emergency'
                ? 'bg-accent text-white shadow-sm'
                : 'text-ink/70 hover:text-ink'
            }`}
          >
            Maargsetu Dispatch
          </button>
        </div>
      </div>

      {/* Scenario 1: TrajectoNet ALPR Optical Pipeline */}
      {activeScenario === 'alpr' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls & Feed (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-ink/70 flex items-center gap-1.5 font-semibold">
                <Camera className="h-3.5 w-3.5 text-accent" />
                <span>Camera Stream Simulator:</span>
              </span>

              <div className="flex items-center gap-1.5 text-xs font-mono">
                {(['highway', 'toll', 'night'] as const).map((feed) => (
                  <button
                    key={feed}
                    type="button"
                    onClick={() => {
                      setAlprImage(feed);
                      runAlprScan();
                    }}
                    className={`rounded border px-2 py-0.5 text-[11px] uppercase transition-colors ${
                      alprImage === feed
                        ? 'border-accent bg-accent/20 text-accent font-bold'
                        : 'border-hairline text-ink/60 hover:text-ink'
                    }`}
                  >
                    {feed}
                  </button>
                ))}
              </div>
            </div>

            {/* Video / Feed Viewport */}
            <div className="relative h-56 sm:h-64 w-full overflow-hidden rounded-xl border border-hairline bg-black/90 flex items-center justify-center select-none shadow-inner">
              {/* Simulated vehicle plate graphics */}
              <div className="text-center space-y-2">
                <div className="inline-block rounded-md border-2 border-white/60 bg-white/10 px-6 py-2.5 backdrop-blur-sm shadow-xl">
                  <span className="text-[10px] font-mono tracking-widest text-white/70 block uppercase">
                    IND · SMART INDIA HACKATHON
                  </span>
                  <span className="text-2xl sm:text-3xl font-extrabold tracking-widest font-mono text-white">
                    {alprResult?.plate || (isScanning ? 'SCANNING...' : 'CG 07 BW 2026')}
                  </span>
                </div>
                <p className="text-[10px] font-mono text-white/50">
                  FEED: 1080p60 · SENSOR: SONY STARVIS II · FPS: 58.4
                </p>
              </div>

              {/* Scanning Laser Beam */}
              {isScanning && (
                <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-accent to-transparent shadow-[0_0_15px_rgba(167,139,250,0.8)] animate-[bounce_0.6s_infinite]" />
              )}

              {/* Corner crosshairs */}
              <span className="absolute top-2 left-2 text-[10px] font-mono text-accent">┌</span>
              <span className="absolute top-2 right-2 text-[10px] font-mono text-accent">┐</span>
              <span className="absolute bottom-2 left-2 text-[10px] font-mono text-accent">└</span>
              <span className="absolute bottom-2 right-2 text-[10px] font-mono text-accent">┘</span>
            </div>

            {/* Trigger inference button */}
            <button
              type="button"
              disabled={isScanning}
              onClick={runAlprScan}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-ink text-canvas py-2.5 text-xs font-mono font-semibold hover:opacity-90 active:scale-[0.99] transition-all shadow-md disabled:opacity-50"
            >
              {isScanning ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin text-accent" />
                  <span>Computing OpenCV & YOLO Plate Tensor...</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-accent" />
                  <span>Run Optical Inference Pipeline (18ms)</span>
                </>
              )}
            </button>
          </div>

          {/* Inference Telemetry & JSON Output (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-hairline bg-canvas/70 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-hairline pb-2">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-accent flex items-center gap-1.5">
                  <Cpu className="h-3.5 w-3.5" />
                  <span>Model Telemetry</span>
                </span>
                <span className="text-[10px] font-mono text-emerald-500 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Verified</span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="rounded border border-hairline/60 bg-surface/50 p-2">
                  <span className="text-[10px] text-ink/60 block">Latency</span>
                  <span className="font-bold text-ink text-sm">
                    {alprResult?.latencyMs ?? 16.8} ms
                  </span>
                </div>
                <div className="rounded border border-hairline/60 bg-surface/50 p-2">
                  <span className="text-[10px] text-ink/60 block">Confidence</span>
                  <span className="font-bold text-emerald-500 text-sm">
                    {alprResult?.confidence ?? 99.4}%
                  </span>
                </div>
              </div>

              <div className="space-y-1 text-xs font-mono">
                <span className="text-[10px] text-ink/60 block">Extracted Registration:</span>
                <p className="font-bold text-ink text-base tracking-wider bg-accent/10 px-2 py-1 rounded border border-accent/20">
                  {alprResult?.plate || '—'}
                </p>
                <span className="text-[10px] text-ink/50 block">
                  Registry: {alprResult?.state || 'VAHAN Verified'}
                </span>
              </div>
            </div>

            {/* JSON Output Accordion */}
            <div className="rounded-xl border border-hairline bg-black/80 text-white p-3 space-y-2 text-[11px] font-mono">
              <div className="flex items-center justify-between text-neutral-400">
                <span>Inference API Response (JSON)</span>
                <button
                  type="button"
                  onClick={() => copyJson(alprResult)}
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="overflow-x-auto text-[10px] text-purple-300">
                {JSON.stringify(alprResult, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Scenario 2: Maargsetu Emergency Dispatch Handoff */}
      {activeScenario === 'emergency' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-ink/70 flex items-center gap-1.5 font-semibold">
                <Radio className="h-3.5 w-3.5 text-accent" />
                <span>Emergency Priority Code:</span>
              </span>

              <div className="flex items-center gap-2 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => {
                    setEmergencyCode('red');
                    runEmergencyDispatch();
                  }}
                  className={`rounded border px-2.5 py-0.5 text-[11px] font-bold uppercase transition-colors ${
                    emergencyCode === 'red'
                      ? 'border-rose-500 bg-rose-500/20 text-rose-500'
                      : 'border-hairline text-ink/60 hover:text-ink'
                  }`}
                >
                  Code Red (Critical)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmergencyCode('amber');
                    runEmergencyDispatch();
                  }}
                  className={`rounded border px-2.5 py-0.5 text-[11px] font-bold uppercase transition-colors ${
                    emergencyCode === 'amber'
                      ? 'border-amber-500 bg-amber-500/20 text-amber-500'
                      : 'border-hairline text-ink/60 hover:text-ink'
                  }`}
                >
                  Code Amber (Urgent)
                </button>
              </div>
            </div>

            {/* Simulated QR Dispatch Pass */}
            <div className="rounded-xl border border-hairline bg-canvas/80 p-5 space-y-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-accent font-semibold block">
                    MAARGSETU DISPATCH PROTOCOL
                  </span>
                  <h4 className="text-base font-bold font-sans text-ink">
                    Dynamic Encrypted QR Handoff Token
                  </h4>
                  <p className="text-xs text-ink/70 font-mono">
                    Token ID: {emergencyPayload?.token || 'GENERATING...'}
                  </p>
                </div>
                <div className="h-14 w-14 rounded-lg border-2 border-dashed border-accent/60 bg-accent/10 flex items-center justify-center shrink-0">
                  <QrCode className="h-8 w-8 text-accent animate-pulse" />
                </div>
              </div>

              <div className="border-t border-hairline/60 pt-3 space-y-2 text-xs font-mono text-ink/80">
                <div className="flex justify-between">
                  <span className="text-ink/60">Destination Facility:</span>
                  <span className="font-semibold text-ink text-right">
                    {emergencyPayload?.hospital}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/60">Reserved Capacity:</span>
                  <span className="font-bold text-accent">
                    {emergencyPayload?.bedBay}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/60">Live Transit ETA:</span>
                  <span className="font-bold text-emerald-500">
                    {emergencyPayload?.etaMinutes} Minutes (Priority Route)
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={isDispatching}
              onClick={runEmergencyDispatch}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-ink text-canvas py-2.5 text-xs font-mono font-semibold hover:opacity-90 active:scale-[0.99] transition-all shadow-md disabled:opacity-50"
            >
              {isDispatching ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin text-accent" />
                  <span>Securing TLS Handshake with Hospital Server...</span>
                </>
              ) : (
                <>
                  <Activity className="h-3.5 w-3.5 text-accent" />
                  <span>Re-Generate QR Emergency Token</span>
                </>
              )}
            </button>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-hairline bg-black/80 text-white p-4 space-y-2 text-[11px] font-mono">
              <div className="flex items-center justify-between text-neutral-400 border-b border-white/10 pb-2">
                <span>Webhook Telemetry Packet</span>
                <button
                  type="button"
                  onClick={() => copyJson(emergencyPayload)}
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="overflow-x-auto text-[10px] text-purple-300 pt-1">
                {JSON.stringify(emergencyPayload, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
