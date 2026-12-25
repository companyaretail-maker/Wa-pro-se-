import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Terminal as TerminalIcon,
  Shield,
  Activity,
  ArrowRight,
  Database,
  Lock,
  Globe,
  GitBranch,
  Layers
} from 'lucide-react';
import { DeploymentConfig } from '../data/deploymentScripts';

interface LaunchPhase {
  id: number;
  name: string;
  subhead: string;
  executionMechanism: string;
  actionExecuted: string;
  hardGuardrail: string;
  icon: React.ComponentType<{ className?: string }>;
}

const LAUNCH_PHASES: LaunchPhase[] = [
  {
    id: 1,
    name: 'Source Control',
    subhead: 'Repository Lock & Commit Signature',
    executionMechanism: 'GitHub API / Git GPG',
    actionExecuted: 'Create locked repository, push production bundle, and apply semantic release tags.',
    hardGuardrail: 'Commit signature check ensures code integrity.',
    icon: GitBranch,
  },
  {
    id: 2,
    name: 'Database Setup',
    subhead: 'Connection Pooler & DDL Migrations',
    executionMechanism: 'Neon / Supabase API & PgBouncer',
    actionExecuted: 'Spin up production database cluster and execute SQL migration scripts.',
    hardGuardrail: 'Schema validation pass confirms exact table structures.',
    icon: Database,
  },
  {
    id: 3,
    name: 'Security & Payments',
    subhead: 'Vault Injection & Webhook Handshake',
    executionMechanism: 'HashiCorp Vault & Stripe/PayPal APIs',
    actionExecuted: 'Inject live production keys and register live webhook endpoints programmatically.',
    hardGuardrail: 'Live webhook secret handshake and API authentication verification.',
    icon: Lock,
  },
  {
    id: 4,
    name: 'Domain & SSL',
    subhead: 'Anycast Edge Routing & ACME TLS',
    executionMechanism: 'Cloudflare / Caddy API & Let\'s Encrypt',
    actionExecuted: 'Bind custom CNAME records and issue cryptographic TLS certificates.',
    hardGuardrail: 'DNS propagation check and successful HTTPS CORS header handshake.',
    icon: Globe,
  },
  {
    id: 5,
    name: 'Observability',
    subhead: 'Structured Telemetry & PII Scrubbing',
    executionMechanism: 'Datadog / Sentry / Axiom',
    actionExecuted: 'Initialize PII-scrubbed JSON request logging and real-time error tracking.',
    hardGuardrail: 'Pre-flight API authentication and strict CORS validation pass.',
    icon: Activity,
  },
  {
    id: 6,
    name: 'Traffic Swap',
    subhead: 'Blue/Green Cutover & /readyz Probe',
    executionMechanism: 'Edge Router Engine & Caddy Proxy',
    actionExecuted: 'Route live global traffic from staging environment to production build.',
    hardGuardrail: 'HTTP /readyz 200 OK assertion from the live container.',
    icon: Layers,
  },
];

interface LaunchMatrixProps {
  config: DeploymentConfig;
  onSelectTab?: (tab: string) => void;
}

export const LaunchMatrix: React.FC<LaunchMatrixProps> = ({ config }) => {
  const [currentPhase, setCurrentPhase] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [phaseStatuses, setPhaseStatuses] = useState<Record<number, 'idle' | 'running' | 'success' | 'failed'>>({
    1: 'idle',
    2: 'idle',
    3: 'idle',
    4: 'idle',
    5: 'idle',
    6: 'idle',
  });
  const [simulateFailure, setSimulateFailure] = useState<boolean>(false);
  const [failurePhase, setFailurePhase] = useState<number>(6);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    `[INFO] Master Deployment & Live Publishing Engine ready.`,
    `[INFO] Target: ${config.projectName} (Domain: https://${config.domain})`,
    `[INFO] Infrastructure: ${config.cloudProvider} | Database: ${config.databaseProvider}`,
    `[INFO] Press "Run Master Launch Sequence" to initiate the 6-phase chronological matrix.`,
  ]);
  const [isRolledBack, setIsRolledBack] = useState<boolean>(false);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [terminalLogs]);

  const addLog = (msg: string, type: 'info' | 'success' | 'warn' | 'error' = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    const prefix = type === 'success' ? '✔ [SUCCESS]' : type === 'error' ? '✖ [BREACH]' : type === 'warn' ? '▲ [WARN]' : '• [RUN]';
    setTerminalLogs((prev) => [...prev, `[${timestamp}] ${prefix} ${msg}`]);
  };

  const runSequence = async () => {
    if (isRunning) return;
    setIsRunning(true);
    setIsRolledBack(false);
    setCurrentPhase(1);

    setPhaseStatuses({ 1: 'running', 2: 'idle', 3: 'idle', 4: 'idle', 5: 'idle', 6: 'idle' });
    setTerminalLogs([
      `================================================================================`,
      `[LAUNCH] INITIATING 6-PHASE CHRONOLOGICAL MATRIX FOR ${config.projectName.toUpperCase()}`,
      `[TARGET] https://${config.domain} | RELEASE: ${config.releaseVersion}`,
      `================================================================================`,
    ]);

    for (let phaseId = 1; phaseId <= 6; phaseId++) {
      setCurrentPhase(phaseId);
      setPhaseStatuses((prev) => ({ ...prev, [phaseId]: 'running' }));
      const phase = LAUNCH_PHASES[phaseId - 1];

      addLog(`==> Phase ${phaseId}/6: ${phase.name} [${phase.subhead}]`);
      addLog(`Mechanism: ${phase.executionMechanism}`);
      addLog(`Executing: ${phase.actionExecuted}`);

      await new Promise((r) => setTimeout(r, 800));

      addLog(`Evaluating Hard Guardrail: ${phase.hardGuardrail}`);
      await new Promise((r) => setTimeout(r, 600));

      if (simulateFailure && phaseId === failurePhase) {
        setPhaseStatuses((prev) => ({ ...prev, [phaseId]: 'failed' }));
        addLog(`FATAL: Guardrail condition failed in Phase ${phaseId}!`, 'error');
        if (phaseId === 6) {
          addLog(`HTTP /readyz returned 503 Service Unavailable from Green container!`, 'error');
        } else if (phaseId === 3) {
          addLog(`Webhook secret handshake returned invalid HMAC signature!`, 'error');
        } else {
          addLog(`Integrity constraint violation detected in pre-flight assertions.`, 'error');
        }
        
        await triggerAtomicRollback(phaseId);
        setIsRunning(false);
        return;
      }

      setPhaseStatuses((prev) => ({ ...prev, [phaseId]: 'success' }));
      addLog(`Phase ${phaseId} Guardrail OK: ${phase.hardGuardrail}`, 'success');
      await new Promise((r) => setTimeout(r, 350));
    }

    setIsRunning(false);
    addLog(`================================================================================`, 'success');
    addLog(`ALL 6 LAUNCH PHASES COMPLETE WITH ZERO DEFECTS!`, 'success');
    addLog(`Green build is live at https://${config.domain} with 100% active traffic allocation.`, 'success');
    addLog(`================================================================================`, 'success');
  };

  const triggerAtomicRollback = async (failedAtPhase: number) => {
    setIsRolledBack(true);
    addLog(`--------------------------------------------------------------------------------`, 'warn');
    addLog(`ENGAGING SINGLE-CLICK ATOMIC ROLLBACK PROTOCOL...`, 'warn');
    await new Promise((r) => setTimeout(r, 500));
    addLog(`Router: Preserving Blue container live traffic routing (100% uptime sustained).`, 'info');
    await new Promise((r) => setTimeout(r, 400));
    addLog(`Database: Rolling back pending migration transaction for ${config.databaseProvider}.`, 'info');
    await new Promise((r) => setTimeout(r, 400));
    addLog(`Secrets: Revoking uncommitted staging API credentials in Vault.`, 'info');
    await new Promise((r) => setTimeout(r, 400));
    addLog(`Rollback complete. System returned to pristine Blue state. Zero user disruption.`, 'success');
  };

  const resetAll = () => {
    setIsRunning(false);
    setIsRolledBack(false);
    setCurrentPhase(0);
    setPhaseStatuses({ 1: 'idle', 2: 'idle', 3: 'idle', 4: 'idle', 5: 'idle', 6: 'idle' });
    setTerminalLogs([
      `[INFO] Master Deployment engine reset.`,
      `[INFO] Ready for execution.`,
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Dark Edition Styling */}
      <div className="border border-[var(--border)] bg-[var(--surface)] p-5 rounded-[6px] shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="label bg-[#111113] border border-[var(--border)] px-2 py-0.5 rounded-[2px]">
                Phase Execution Matrix
              </span>
              <span className="label text-[var(--accent)] font-bold">
                Target: {config.domain}
              </span>
            </div>
            <h2 className="font-oswald text-xl sm:text-2xl font-bold uppercase tracking-wide text-[var(--ink)] mt-1.5">
              Flawless Launch Execution Sequence
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5 max-w-2xl">
              Strict chronological deployment pipeline. Halts and executes single-click atomic rollback if any guardrail fails.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Failure Injection Toggle */}
            <div className="flex items-center bg-[var(--bg)] px-3 py-1.5 border border-[var(--border)] rounded-[4px] text-xs">
              <label className="flex items-center gap-2 cursor-pointer select-none font-mono-code text-[11px] text-[var(--ink)]">
                <input
                  type="checkbox"
                  checked={simulateFailure}
                  onChange={(e) => setSimulateFailure(e.target.checked)}
                  disabled={isRunning}
                  className="rounded border-[var(--border)] text-[var(--accent)] focus:ring-0 bg-transparent"
                />
                <span>Simulate Failure</span>
              </label>
              {simulateFailure && (
                <select
                  value={failurePhase}
                  onChange={(e) => setFailurePhase(Number(e.target.value))}
                  disabled={isRunning}
                  className="ml-2 bg-[var(--surface)] text-xs border border-[var(--border)] px-2 py-0.5 font-mono-code text-[var(--ink)] rounded outline-none"
                >
                  <option value={3}>Phase 3 (HMAC Handshake)</option>
                  <option value={6}>Phase 6 (/readyz 503 probe)</option>
                </select>
              )}
            </div>

            {/* Run Button */}
            <button
              onClick={runSequence}
              disabled={isRunning}
              className={`px-4 py-2 text-xs font-mono-code uppercase font-bold rounded-[4px] transition-all flex items-center gap-2 cursor-pointer ${
                isRunning
                  ? 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] cursor-not-allowed'
                  : 'bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] shadow-sm'
              }`}
            >
              <Play className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
              <span>{isRunning ? `Running Phase ${currentPhase}/6...` : 'Run Sequence'}</span>
            </button>

            {/* Reset Button */}
            <button
              onClick={resetAll}
              disabled={isRunning}
              className="px-3 py-2 text-xs font-mono-code uppercase font-semibold border border-[var(--border)] bg-transparent hover:bg-white/[0.04] text-[var(--ink)] rounded-[4px] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Rollback Notification Banner */}
      {isRolledBack && (
        <div className="border border-[var(--danger)] bg-[var(--danger)]/10 rounded-[6px] p-4 flex items-center gap-3 text-[var(--ink)]">
          <AlertTriangle className="w-5 h-5 text-[var(--danger)] shrink-0" />
          <div className="text-xs">
            <span className="font-mono-code font-bold text-[var(--danger)] block uppercase">
              Atomic Rollback Executed Successfully
            </span>
            <span className="text-[var(--ink-muted)]">
              Guardrail breached. Live traffic safely held on Blue container with zero downtime.
            </span>
          </div>
        </div>
      )}

      {/* 6 Phases Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {LAUNCH_PHASES.map((phase) => {
          const status = phaseStatuses[phase.id];
          const isCurrent = currentPhase === phase.id && isRunning;
          const Icon = phase.icon;

          return (
            <div
              key={phase.id}
              className={`border rounded-[6px] p-4 transition-all relative ${
                status === 'success'
                  ? 'border-[var(--success)] bg-[var(--success)]/5'
                  : status === 'failed'
                  ? 'border-[var(--danger)] bg-[var(--danger)]/5'
                  : isCurrent
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--surface)]'
              }`}
            >
              {/* Top Header */}
              <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <span className="font-mono-code font-bold text-xs px-1.5 py-0.5 bg-[#111113] text-[var(--accent)] rounded-[2px] border border-[var(--border)]">
                    0{phase.id}
                  </span>
                  <span className="font-oswald font-bold text-base uppercase tracking-wide text-[var(--ink)]">
                    {phase.name}
                  </span>
                </div>

                {/* Status Badge */}
                <div>
                  {status === 'success' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono-code font-bold text-[var(--success)] bg-[var(--success)]/10 px-1.5 py-0.5 border border-[var(--success)] rounded-[2px]">
                      <CheckCircle2 className="w-3 h-3" /> OK
                    </span>
                  )}
                  {status === 'failed' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono-code font-bold text-[var(--danger)] bg-[var(--danger)]/10 px-1.5 py-0.5 border border-[var(--danger)] rounded-[2px]">
                      <XCircle className="w-3 h-3" /> HALTED
                    </span>
                  )}
                  {status === 'running' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono-code font-bold text-[var(--accent)] bg-[var(--accent-soft)] px-1.5 py-0.5 border border-[var(--accent)] rounded-[2px] animate-pulse">
                      ACTIVE
                    </span>
                  )}
                  {status === 'idle' && (
                    <span className="text-[10px] font-mono-code text-[var(--ink-muted)] uppercase">
                      STANDBY
                    </span>
                  )}
                </div>
              </div>

              {/* Subhead & Execution Details */}
              <p className="font-mono-code text-[11px] text-[var(--accent)] font-semibold mb-1">
                {phase.subhead}
              </p>
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed mb-3">
                {phase.actionExecuted}
              </p>

              {/* Guardrail Box */}
              <div className="p-2.5 bg-[var(--bg)] border border-[var(--border)] rounded-[4px] text-[11px]">
                <span className="label block text-[var(--ink-muted)] mb-0.5">
                  Hard Guardrail
                </span>
                <span className="font-mono-code text-[11px] text-[var(--ink)] font-medium leading-tight block">
                  {phase.hardGuardrail}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Terminal Live Output Console */}
      <div className="border border-[var(--border)] bg-[#0A0A0B] text-[var(--ink)] rounded-[6px] overflow-hidden shadow-sm">
        <div className="px-4 py-2.5 bg-[var(--surface)] border-b border-[var(--border)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TerminalIcon className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span className="font-mono-code text-xs uppercase tracking-wider text-[var(--ink)]">
              Execution Logs & Telemetry Stream
            </span>
          </div>
          <span className="font-mono-code text-[10px] text-[var(--ink-muted)]">
            {terminalLogs.length} events logged
          </span>
        </div>

        <div className="p-4 font-mono-code text-xs leading-relaxed max-h-60 overflow-y-auto space-y-1 text-[#d1d1d1]">
          {terminalLogs.map((log, idx) => (
            <div
              key={idx}
              className={
                log.includes('✔')
                  ? 'text-[var(--success)] font-semibold'
                  : log.includes('✖')
                  ? 'text-[var(--danger)] font-semibold'
                  : log.includes('▲')
                  ? 'text-amber-400 font-semibold'
                  : log.includes('===')
                  ? 'text-[var(--accent)]'
                  : 'text-[#8d8d92]'
              }
            >
              {log}
            </div>
          ))}
          <div ref={terminalEndRef} />
        </div>
      </div>
    </div>
  );
};
