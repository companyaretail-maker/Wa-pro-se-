import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  Key,
  Layers,
  Code2,
  Play,
  Server,
  LogOut,
  Sparkles,
  Lock,
  ExternalLink,
  Shield,
  Activity,
  AlertTriangle,
} from 'lucide-react';

import { LaunchMatrix } from './LaunchMatrix';
import { ScriptViewer } from './ScriptViewer';
import { BlueGreenController } from './BlueGreenController';
import { defaultConfig, DeploymentConfig } from '../data/deploymentScripts';

interface AdminOwnerConsoleProps {
  onSignOut: () => void;
  onNavigateToPublicApp: () => void;
}

export const AdminOwnerConsole: React.FC<AdminOwnerConsoleProps> = ({
  onSignOut,
  onNavigateToPublicApp,
}) => {
  const [activeTab, setActiveTab] = useState< 'launch-matrix' | 'scripts' | 'blue-green'>('launch-matrix');
  const [config, setConfig] = useState<DeploymentConfig>(defaultConfig);

  return (
    <div className="space-y-6 text-[var(--ink)] animate-fade-in max-w-7xl mx-auto pb-12">
      {/* Admin Owner Top Bar */}
      <div className="border border-[var(--gold-400)]/40 rounded-xl bg-gradient-to-r from-[#17171a] via-[#121214] to-[#0d0d0f] p-5 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[var(--gold-400)]/15 border border-[var(--gold-400)]/50 flex items-center justify-center text-[var(--gold-300)] shadow-md">
            <ShieldCheck className="w-6 h-6 text-[var(--gold-400)]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-oswald text-xl font-bold uppercase tracking-wide text-[var(--gold-200)]">
                App Owner Administration Console
              </h1>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono-code font-bold uppercase">
                Owner Verified
              </span>
            </div>
            <p className="text-xs text-[var(--ink-muted)] font-mono-code">
              Logged in as: <strong className="text-[var(--gold-300)]">a1retailco00@gmail.com</strong> • Restricted DevOps, Vault Surfaces
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={onNavigateToPublicApp}
            className="px-3.5 py-1.5 text-xs font-mono-code uppercase font-semibold border border-[var(--border)] hover:bg-white/[0.04] text-[var(--ink)] rounded-lg transition-colors cursor-pointer"
          >
            Return to Public App
          </button>
          <button
            onClick={onSignOut}
            className="px-3.5 py-1.5 text-xs font-mono-code uppercase font-semibold bg-red-500/15 border border-red-500/30 text-red-300 hover:bg-red-500/25 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab('launch-matrix')}
          className={`px-4 py-2 rounded-lg text-xs font-mono-code font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'launch-matrix'
              ? 'bg-[var(--gold-400)] text-[#121214] shadow-md'
              : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--gold-400)]/40'
          }`}
        >
          <Play className="w-3.5 h-3.5" />
          <span>6-Phase Launch Matrix</span>
        </button>

        <button
          onClick={() => setActiveTab('scripts')}
          className={`px-4 py-2 rounded-lg text-xs font-mono-code font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'scripts'
              ? 'bg-[var(--gold-400)] text-[#121214] shadow-md'
              : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--gold-400)]/40'
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>Infrastructure-as-Code (IaC)</span>
        </button>

        <button
          onClick={() => setActiveTab('blue-green')}
          className={`px-4 py-2 rounded-lg text-xs font-mono-code font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'blue-green'
              ? 'bg-[var(--gold-400)] text-[#121214] shadow-md'
              : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--gold-400)]/40'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Blue / Green Traffic Cutover</span>
        </button>
      </div>

      {/* Tab Panels */}
      <div>
        {activeTab === 'launch-matrix' && (
          <div className="border border-[var(--border)] rounded-xl bg-[var(--surface)] p-6">
            <LaunchMatrix config={config} />
          </div>
        )}

        {activeTab === 'scripts' && (
          <div className="border border-[var(--border)] rounded-xl bg-[var(--surface)] p-6">
            <ScriptViewer
              config={config}
              onUpdateConfig={(upd) => setConfig((prev) => ({ ...prev, ...upd }))}
            />
          </div>
        )}

        {activeTab === 'blue-green' && (
          <div className="border border-[var(--border)] rounded-xl bg-[var(--surface)] p-6">
            <BlueGreenController config={config} />
          </div>
        )}
      </div>
    </div>
  );
};
