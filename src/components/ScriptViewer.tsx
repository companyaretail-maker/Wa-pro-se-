import React, { useState } from 'react';
import {
  Download,
  Copy,
  Check,
  FileCode,
  Search,
  Lock,
  Terminal,
  Sliders,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { DeploymentConfig, deploymentScripts, ScriptFile } from '../data/deploymentScripts';

function downloadFile(filename: string, content: string, contentType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: contentType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

interface ScriptViewerProps {
  config: DeploymentConfig;
  onUpdateConfig: (updated: Partial<DeploymentConfig>) => void;
  onOpenFullConfig?: () => void;
}

export const ScriptViewer: React.FC<ScriptViewerProps> = ({
  config,
  onUpdateConfig,
  onOpenFullConfig,
}) => {
  const [selectedScriptId, setSelectedScriptId] = useState<string>('deploy-master');
  const [copied, setCopied] = useState<boolean>(false);
  const [curlCopied, setCurlCopied] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);

  const selectedScript =
    deploymentScripts.find((s) => s.id === selectedScriptId) || deploymentScripts[0];
  const content = selectedScript.getContent(config);

  const filteredScripts = deploymentScripts.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyCurl = () => {
    navigator.clipboard.writeText(`curl -fsSL https://${config.domain}/deploy-master.sh | bash`);
    setCurlCopied(true);
    setTimeout(() => setCurlCopied(false), 2000);
  };

  const handleDownloadCurrent = () => {
    downloadFile(selectedScript.name, content);
  };

  const lines = content.split('\n');

  return (
    <div className="w-full h-full flex-1 grid grid-cols-1 lg:grid-cols-[320px_1fr_280px] overflow-hidden bg-[var(--bg)] text-[var(--ink)]">
      {/* ===================================================================
          PANE 1: MANIFEST (LEFT ASIDE)
          =================================================================== */}
      <aside className="border-b lg:border-b-0 lg:border-r border-[var(--border)] flex flex-col overflow-hidden bg-[var(--surface)]">
        {/* Pane Header */}
        <div className="p-4 border-b border-[var(--border)] flex items-center justify-between">
          <span className="label">Manifest ({filteredScripts.length} Files)</span>
          <button
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            className="text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors p-1"
            title="Search files"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Search Bar if toggled */}
        {isSearchOpen && (
          <div className="px-4 py-2 border-b border-[var(--border)] bg-[var(--bg)]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search scripts..."
              autoFocus
              className="w-full bg-[var(--surface)] border border-[var(--border)] text-[var(--ink)] text-xs px-2.5 py-1.5 font-mono-code outline-none focus:border-[var(--accent)]"
            />
          </div>
        )}

        {/* Scrollable Script Cards */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filteredScripts.map((script) => {
            const isActive = script.id === selectedScriptId;
            return (
              <div
                key={script.id}
                onClick={() => setSelectedScriptId(script.id)}
                className={`p-3 rounded-[6px] border transition-all cursor-pointer ${
                  isActive
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)] hover:bg-white/[0.02]'
                }`}
              >
                <span className="font-mono-code font-semibold text-xs text-[var(--ink)] mb-1 block truncate">
                  {script.name}
                </span>
                <p className="text-[11px] text-[var(--ink-muted)] line-clamp-2 leading-relaxed">
                  {script.description}
                </p>
                <div className="flex gap-1 flex-wrap mt-2">
                  <span className="tag">{script.language}</span>
                  <span className="tag">{script.category}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Stat Block: Quick Execution CLI */}
        <div className="p-4 border-t border-[var(--border)] bg-[var(--surface)]">
          <span className="label block mb-2">Quick Execution</span>
          <div
            onClick={handleCopyCurl}
            className="cli-bar cursor-pointer hover:border-[var(--accent)] transition-colors group select-all"
            title="Click to copy curl command"
          >
            <span className="truncate pr-2 font-mono-code text-[11px] text-[var(--success)]">
              curl -fsSL https://{config.domain}/deploy.sh | bash
            </span>
            <button className="text-[var(--ink-muted)] group-hover:text-[var(--accent)] transition-colors shrink-0">
              {curlCopied ? <Check className="w-3.5 h-3.5 text-[var(--success)]" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </aside>

      {/* ===================================================================
          PANE 2: EDITOR (CENTER SECTION)
          =================================================================== */}
      <section className="border-b lg:border-b-0 lg:border-r border-[var(--border)] flex flex-col overflow-hidden bg-[#0A0A0B]">
        {/* Pane Header */}
        <div className="p-4 border-b border-[var(--border)] flex items-center justify-between bg-[var(--surface)]">
          <div className="flex items-center gap-2">
            <FileCode className="w-4 h-4 text-[var(--accent)]" />
            <span className="font-mono-code font-semibold text-xs text-[var(--ink)] m-0">
              {selectedScript.name}
            </span>
            <span className="text-[10px] font-mono-code text-[var(--ink-muted)] hidden sm:inline">
              ({lines.length} lines)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadCurrent}
              className="px-2.5 py-1 text-[10px] font-mono-code uppercase font-semibold border border-[var(--border)] bg-transparent hover:bg-white/[0.04] text-[var(--ink)] transition-colors rounded-[4px] flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span className="hidden sm:inline">Download</span>
            </button>
            <button
              onClick={handleCopy}
              className="px-2.5 py-1 text-[10px] font-mono-code uppercase font-semibold border border-[var(--border)] bg-transparent hover:bg-white/[0.04] text-[var(--ink)] transition-colors rounded-[4px] flex items-center gap-1 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-[var(--success)]" />
                  <span className="text-[var(--success)]">COPIED</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>COPY CODE</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Code View with Line Numbers */}
        <div className="flex-1 overflow-auto p-4 sm:p-6 font-mono-code text-xs leading-relaxed text-[#d1d1d1]">
          {lines.map((line, idx) => (
            <div key={idx} className="flex gap-4 min-w-max hover:bg-white/[0.02]">
              <span className="text-[#3a3a3a] text-right w-8 select-none shrink-0 font-mono-code">
                {idx + 1}
              </span>
              <span className="whitespace-pre flex-1">
                {formatCodeLine(line)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ===================================================================
          PANE 3: CONFIGURATION & STATS (RIGHT ASIDE)
          =================================================================== */}
      <aside className="flex flex-col overflow-hidden bg-[var(--surface)]">
        {/* Pane Header */}
        <div className="p-4 border-b border-[var(--border)] flex items-center justify-between">
          <span className="label">Configuration</span>
          {onOpenFullConfig && (
            <button
              onClick={onOpenFullConfig}
              className="text-[var(--ink-muted)] hover:text-[var(--accent)] transition-colors p-1 cursor-pointer"
              title="Open full config modal"
            >
              <Sliders className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Stat Block 1: Active Data Layer */}
        <div className="p-4 border-b border-[var(--border)]">
          <span className="label block mb-1">Active Data Layer</span>
          <div className="font-oswald text-2xl font-bold uppercase text-[var(--accent)] leading-none mb-1 tracking-wide">
            {config.databaseProvider === 'neon-postgres' ? 'NEON DB' : 'SUPABASE'}
          </div>
          <span className="tag">US-EAST-2</span>
        </div>

        {/* Stat Block 2: Traffic Model */}
        <div className="p-4 border-b border-[var(--border)]">
          <span className="label block mb-1">Traffic Model</span>
          <div className="font-oswald text-lg font-bold uppercase text-[var(--ink)] leading-tight mb-1 tracking-wide">
            BLUE / GREEN
          </div>
          <p className="text-[10px] text-[var(--ink-muted)] font-mono-code">
            Zero-downtime canary stepping
          </p>
        </div>

        {/* Scrollable Config Form Fields */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div>
            <label className="label block mb-1.5">Target Domain</label>
            <input
              type="text"
              value={config.domain}
              onChange={(e) => onUpdateConfig({ domain: e.target.value })}
              className="w-full bg-[var(--bg)] border border-[var(--border)] text-[var(--ink)] px-2.5 py-1.5 text-xs font-mono-code rounded-[4px] outline-none focus:border-[var(--accent)]"
              placeholder="e.g. app.a1retail.io"
            />
          </div>

          <div>
            <label className="label block mb-1.5">Cloud Target</label>
            <select
              value={config.cloudProvider}
              onChange={(e) => onUpdateConfig({ cloudProvider: e.target.value as any })}
              className="w-full bg-[var(--bg)] border border-[var(--border)] text-[var(--ink)] px-2.5 py-1.5 text-xs font-mono-code rounded-[4px] outline-none focus:border-[var(--accent)] cursor-pointer"
            >
              <option value="aws-ecs">AWS ECS Fargate</option>
              <option value="vercel-enterprise">Vercel Enterprise</option>
              <option value="fly-io">Fly.io MicroVMs</option>
            </select>
          </div>

          <div>
            <label className="label block mb-1.5">Payment Mode</label>
            <select
              value={config.paymentMode}
              onChange={(e) => onUpdateConfig({ paymentMode: e.target.value as any })}
              className="w-full bg-[var(--bg)] border border-[var(--border)] text-[var(--ink)] px-2.5 py-1.5 text-xs font-mono-code rounded-[4px] outline-none focus:border-[var(--accent)] cursor-pointer"
            >
              <option value="live">LIVE (Production)</option>
              <option value="sandbox">Sandbox (Testing)</option>
            </select>
          </div>

          <div>
            <label className="label block mb-1.5">Database Provider</label>
            <select
              value={config.databaseProvider}
              onChange={(e) => onUpdateConfig({ databaseProvider: e.target.value as any })}
              className="w-full bg-[var(--bg)] border border-[var(--border)] text-[var(--ink)] px-2.5 py-1.5 text-xs font-mono-code rounded-[4px] outline-none focus:border-[var(--accent)] cursor-pointer"
            >
              <option value="neon-postgres">Neon Serverless Postgres</option>
              <option value="supabase">Supabase Postgres Cluster</option>
            </select>
          </div>
        </div>

        {/* Security Audit Callout Box (from Variation 1) */}
        <div className="p-4 border-t border-[var(--border)] bg-[var(--surface)]">
          <div className="bg-[var(--accent-soft)] p-3 border border-[var(--accent)] rounded-[4px]">
            <div className="label text-[var(--accent)] mb-1 font-bold">Security Audit</div>
            <p className="text-[10px] text-[var(--ink)] leading-relaxed">
              0 API Keys detected in client distribution. HMAC SHA-256 signature active.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
};

// Simple syntax colorizer for comments, keywords, strings, etc.
function formatCodeLine(line: string) {
  if (line.trim().startsWith('#') || line.trim().startsWith('//')) {
    return <span className="text-[#5c6370] italic">{line}</span>;
  }
  if (line.includes('[PASSED]') || line.includes('200 OK') || line.includes('PASSED')) {
    return <span className="text-[var(--success)]">{line}</span>;
  }
  if (line.includes('FATAL') || line.includes('fail') || line.includes('error') || line.includes('BREACH')) {
    return <span className="text-[var(--danger)]">{line}</span>;
  }
  if (line.includes('[MASTER]') || line.includes('AWS_') || line.includes('DEPLOY_') || line.includes('export ')) {
    return (
      <span>
        {line.replace(/(export |function |const |let |var )/g, '★$1★').split('★').map((part, i) =>
          part.match(/(export |function |const |let |var )/) ? (
            <span key={i} className="text-[var(--accent)] font-semibold">{part}</span>
          ) : (
            part
          )
        )}
      </span>
    );
  }
  return line;
}
