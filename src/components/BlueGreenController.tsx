import React, { useState } from 'react';
import {
  Layers,
  ArrowRightLeft,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Cpu,
  Server,
  Zap,
  ShieldCheck
} from 'lucide-react';
import { DeploymentConfig } from '../data/deploymentScripts';

interface BlueGreenControllerProps {
  config: DeploymentConfig;
}

export const BlueGreenController: React.FC<BlueGreenControllerProps> = ({ config }) => {
  const [greenWeight, setGreenWeight] = useState<number>(100);
  const [isProbing, setIsProbing] = useState<boolean>(false);
  const [probeResult, setProbeResult] = useState<{ status: number; message: string; latency: number } | null>({
    status: 200,
    message: 'HTTP/1.1 200 OK — Ready to accept live traffic',
    latency: 24,
  });
  const [metrics] = useState({
    ttfb: 32,
    p99Latency: 28,
    errorRate: 0.00,
    activeRequests: 1420,
  });

  const blueWeight = 100 - greenWeight;

  const probeReadyz = () => {
    setIsProbing(true);
    setTimeout(() => {
      setIsProbing(false);
      const latency = Math.floor(Math.random() * 12) + 18;
      setProbeResult({
        status: 200,
        message: 'HTTP/1.1 200 OK — Container health assertions passed (/readyz, DB connection pool, Vault token)',
        latency,
      });
    }, 500);
  };

  const rollbackToBlue = () => {
    setGreenWeight(0);
  };

  return (
    <div className="space-y-6 text-[var(--ink)]">
      {/* Top Banner */}
      <div className="border border-[var(--border)] bg-[var(--surface)] p-5 rounded-[6px] shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="label bg-[#111113] border border-[var(--border)] px-2 py-0.5 rounded-[2px]">
                Traffic Director
              </span>
              <span className="label text-[var(--accent)] font-bold">
                Zero-Downtime Blue/Green
              </span>
            </div>
            <h2 className="font-oswald text-xl sm:text-2xl font-bold uppercase tracking-wide text-[var(--ink)] mt-1.5">
              Edge Traffic Routing & Live Swap
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Gradual canary rollouts, atomic cutovers, and instant rollback powered by edge reverse proxy.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={probeReadyz}
              disabled={isProbing}
              className="px-4 py-2 text-xs font-mono-code uppercase font-bold bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] rounded-[4px] transition-all flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Zap className={`w-3.5 h-3.5 ${isProbing ? 'animate-bounce' : ''}`} />
              <span>{isProbing ? 'Probing...' : 'Probe /readyz (200 OK)'}</span>
            </button>

            <button
              onClick={rollbackToBlue}
              disabled={greenWeight === 0}
              className={`px-3 py-2 text-xs font-mono-code uppercase font-semibold border rounded-[4px] transition-colors flex items-center gap-1.5 cursor-pointer ${
                greenWeight === 0
                  ? 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] cursor-not-allowed'
                  : 'border-[var(--danger)] text-[var(--danger)] bg-[var(--danger)]/10 hover:bg-[var(--danger)]/20'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Atomic Rollback</span>
            </button>
          </div>
        </div>
      </div>

      {/* Traffic Distribution Controls Card */}
      <div className="border border-[var(--border)] bg-[var(--surface)] p-6 rounded-[6px] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="label block text-[var(--ink-muted)]">Traffic Allocation Ratio</span>
            <div className="flex items-baseline gap-4 mt-1">
              <div className="font-oswald text-3xl font-bold text-[var(--accent)] uppercase">
                {greenWeight}% <span className="text-sm font-sans font-normal text-[var(--success)]">Green (v{config.releaseVersion})</span>
              </div>
              <div className="font-oswald text-2xl font-bold text-[var(--ink-muted)] uppercase">
                {blueWeight}% <span className="text-sm font-sans font-normal text-[var(--ink-muted)]">Blue (Previous)</span>
              </div>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex items-center gap-1.5">
            {[
              { label: '100% Blue', weight: 0 },
              { label: '20% Canary', weight: 20 },
              { label: '50 / 50', weight: 50 },
              { label: '100% Green', weight: 100 },
            ].map((preset) => (
              <button
                key={preset.weight}
                onClick={() => setGreenWeight(preset.weight)}
                className={`px-2.5 py-1 text-[11px] font-mono-code uppercase font-semibold rounded-[4px] border transition-colors cursor-pointer ${
                  greenWeight === preset.weight
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[#0D0D0E]'
                    : 'border-[var(--border)] bg-[var(--bg)] hover:bg-white/[0.04] text-[var(--ink)]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Visual Split Bar */}
        <div className="space-y-2">
          <div className="w-full h-8 border border-[var(--ink-faint)] rounded-[4px] flex overflow-hidden bg-[#050505]">
            <div
              style={{ width: `${greenWeight}%` }}
              className="bg-[var(--accent)] transition-all duration-300 flex items-center justify-center text-[var(--bg)] text-xs font-mono-code font-bold"
            >
              {greenWeight > 10 && `GREEN ${greenWeight}%`}
            </div>
            <div
              style={{ width: `${blueWeight}%` }}
              className="bg-[#1f1f23] transition-all duration-300 flex items-center justify-center text-[var(--ink)] text-xs font-mono-code font-bold"
            >
              {blueWeight > 10 && `BLUE ${blueWeight}%`}
            </div>
          </div>

          {/* Slider */}
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={greenWeight}
            onChange={(e) => setGreenWeight(Number(e.target.value))}
            className="w-full accent-[var(--accent)] cursor-pointer"
          />
        </div>

        {/* Container Status Comparison Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {/* Green Container */}
          <div className="border border-[var(--accent)] rounded-[6px] p-4 bg-[var(--accent-soft)]">
            <div className="flex items-center justify-between mb-2 pb-2 border-b border-[var(--border)]">
              <span className="font-oswald font-bold text-base uppercase tracking-wide text-[var(--accent)] flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)]"></span>
                Green Target (v{config.releaseVersion})
              </span>
              <span className="text-[10px] font-mono-code px-1.5 py-0.5 bg-[var(--accent)] text-[#0D0D0E] rounded-[2px] font-bold">
                {greenWeight}% TRAFFIC
              </span>
            </div>
            <div className="space-y-1.5 font-mono-code text-[11px] text-[var(--ink)]">
              <div className="flex justify-between">
                <span className="text-[var(--ink-muted)]">Container State:</span>
                <strong className="text-[var(--success)]">WARMED & SERVING</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ink-muted)]">Health Endpoint:</span>
                <span>GET /readyz (200 OK)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ink-muted)]">Database Pool:</span>
                <span>Active (PgBouncer)</span>
              </div>
            </div>
          </div>

          {/* Blue Container */}
          <div className="border border-[var(--border)] rounded-[6px] p-4 bg-[var(--bg)]">
            <div className="flex items-center justify-between mb-2 pb-2 border-b border-[var(--border)]">
              <span className="font-oswald font-bold text-base uppercase tracking-wide text-[var(--ink-muted)] flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--ink-muted)]"></span>
                Blue Target (v0.9.9 Standby)
              </span>
              <span className="text-[10px] font-mono-code px-1.5 py-0.5 bg-[var(--surface)] text-[var(--ink-muted)] border border-[var(--border)] rounded-[2px] font-bold">
                {blueWeight}% TRAFFIC
              </span>
            </div>
            <div className="space-y-1.5 font-mono-code text-[11px] text-[var(--ink)]">
              <div className="flex justify-between">
                <span className="text-[var(--ink-muted)]">Container State:</span>
                <strong>HOT STANDBY (PRESERVED)</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ink-muted)]">Rollback Readiness:</span>
                <strong className="text-[var(--accent)]">SUB-SECOND READY</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ink-muted)]">Database Migration:</span>
                <span>Backward-Compatible</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Edge Telemetry Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="border border-[var(--border)] rounded-[6px] p-4 bg-[var(--surface)]">
          <span className="label block">Edge TTFB</span>
          <div className="font-oswald text-2xl font-bold text-[var(--ink)] mt-1 tracking-wide">
            {metrics.ttfb}ms
          </div>
          <span className="text-[10px] text-[var(--ink-muted)] font-mono-code">Cloudflare Anycast</span>
        </div>

        <div className="border border-[var(--border)] rounded-[6px] p-4 bg-[var(--surface)]">
          <span className="label block">p99 Latency</span>
          <div className="font-oswald text-2xl font-bold text-[var(--ink)] mt-1 tracking-wide">
            {metrics.p99Latency}ms
          </div>
          <span className="text-[10px] text-[var(--ink-muted)] font-mono-code">Global synthetic</span>
        </div>

        <div className="border border-[var(--border)] rounded-[6px] p-4 bg-[var(--surface)]">
          <span className="label block">Error Rate</span>
          <div className="font-oswald text-2xl font-bold text-[var(--success)] mt-1 tracking-wide">
            {metrics.errorRate.toFixed(2)}%
          </div>
          <span className="text-[10px] text-[var(--success)] font-mono-code">0 HTTP 5xx errors</span>
        </div>

        <div className="border border-[var(--border)] rounded-[6px] p-4 bg-[var(--surface)]">
          <span className="label block">Active Requests</span>
          <div className="font-oswald text-2xl font-bold text-[var(--accent)] mt-1 tracking-wide">
            {metrics.activeRequests.toLocaleString()}
          </div>
          <span className="text-[10px] text-[var(--ink-muted)] font-mono-code">Current RPS load</span>
        </div>
      </div>

      {/* Probe Assertion Result Box */}
      {probeResult && (
        <div className="border border-[var(--accent)] rounded-[6px] p-4 bg-[var(--accent-soft)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs">
            <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <div>
              <span className="font-mono-code font-bold text-[var(--ink)] block">
                {probeResult.message}
              </span>
              <span className="text-[11px] text-[var(--ink-muted)]">
                Validated container readiness with sub-50ms roundtrip.
              </span>
            </div>
          </div>
          <span className="font-mono-code text-xs px-2 py-1 bg-[var(--bg)] border border-[var(--accent)] rounded-[4px] font-bold text-[var(--accent)] shrink-0">
            {probeResult.latency} ms
          </span>
        </div>
      )}
    </div>
  );
};
