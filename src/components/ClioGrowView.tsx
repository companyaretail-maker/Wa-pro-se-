import React, { useState, useMemo } from 'react';
import {
  Sprout,
  Plus,
  Search,
  ArrowRight,
  Trash2,
  CheckCircle2,
  MapPin,
  X,
  Briefcase,
} from 'lucide-react';
import { GrowIntakeLead } from '../types/workspaceState';
import { JURISDICTIONS, JurisdictionRecord } from '../data/jurisdictionsData';

interface ClioGrowViewProps {
  leads: GrowIntakeLead[];
  onUpdateLeads: (next: GrowIntakeLead[]) => void;
  activeJurisdiction: JurisdictionRecord;
  onConvertLeadToMatter: (lead: GrowIntakeLead) => void;
  onNotify: (msg: string) => void;
}

const STAGES: GrowIntakeLead['stage'][] = [
  'New Intake',
  'Conflict & Jurisdiction Check',
  'Documents Pending',
  'Converted to Matter',
];

export const ClioGrowView: React.FC<ClioGrowViewProps> = ({
  leads,
  onUpdateLeads,
  activeJurisdiction,
  onConvertLeadToMatter,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'All' | GrowIntakeLead['stage']>('All');
  const [showNewForm, setShowNewForm] = useState(false);

  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [caseType, setCaseType] = useState('Civil Litigation / Construction Lien');
  const [jurisdictionId, setJurisdictionId] = useState(activeJurisdiction.id);
  const [estimatedValue, setEstimatedValue] = useState('$25,000');
  const [notes, setNotes] = useState('');

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((l) => {
      if (stageFilter !== 'All' && l.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        l.contactName.toLowerCase().includes(q) ||
        l.caseType.toLowerCase().includes(q) ||
        l.jurisdictionLabel.toLowerCase().includes(q) ||
        l.notes.toLowerCase().includes(q)
      );
    });
  }, [leads, searchQuery, stageFilter]);

  const handleAddLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim()) return;
    const j = JURISDICTIONS.find((x) => x.id === jurisdictionId) || activeJurisdiction;
    const created: GrowIntakeLead = {
      id: `lead-${Date.now()}`,
      contactName: contactName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      caseType: caseType.trim() || 'Civil Action',
      jurisdictionId: j.id,
      jurisdictionLabel: j.shortName,
      stage: 'New Intake',
      estimatedValue: estimatedValue.trim() || 'TBD',
      createdAt: new Date().toISOString().split('T')[0],
      notes: notes.trim(),
    };
    onUpdateLeads([created, ...leads]);
    setContactName('');
    setEmail('');
    setPhone('');
    setNotes('');
    setShowNewForm(false);
    onNotify(`Added intake lead: ${created.contactName}`);
  };

  const handleAdvanceStage = (lead: GrowIntakeLead) => {
    const idx = STAGES.indexOf(lead.stage);
    const nextStage = STAGES[(idx + 1) % STAGES.length];
    onUpdateLeads(leads.map((l) => (l.id === lead.id ? { ...l, stage: nextStage } : l)));
    onNotify(`Updated ${lead.contactName} to "${nextStage}"`);
  };

  const handleDeleteLead = (id: string) => {
    onUpdateLeads(leads.filter((l) => l.id !== id));
    onNotify('Removed intake lead');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <div className="text-xs font-mono-code text-[var(--accent)] flex items-center gap-1.5">
            <Sprout className="w-3.5 h-3.5" />
            <span>Grow · Client Intake &amp; Case Screening Pipeline</span>
          </div>
          <h2 className="font-oswald text-2xl font-bold text-[var(--ink)] mt-1">
            Matter Intake &amp; Jurisdiction Qualification
          </h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Screen prospective filings, verify venue &amp; KYB/conflict checks, and convert qualified intakes directly into active Matters.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewForm((prev) => !prev)}
          className="px-4 py-2 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          {showNewForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showNewForm ? 'Close Form' : 'New Intake Lead'}</span>
        </button>
      </div>

      {/* Pipeline Counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {STAGES.map((stage) => {
          const count = leads.filter((l) => l.stage === stage).length;
          const isSelected = stageFilter === stage;
          return (
            <button
              key={stage}
              type="button"
              onClick={() => setStageFilter(isSelected ? 'All' : stage)}
              className={`text-left p-4 rounded-[4px] border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                  : 'bg-[#161618] border-[var(--border)] hover:border-white/25'
              }`}
            >
              <div className="text-[11px] font-mono-code text-[var(--ink-muted)] truncate">{stage}</div>
              <div className="text-2xl font-mono-code font-bold tabular-nums text-[var(--ink)] mt-1">
                {count}
              </div>
            </button>
          );
        })}
      </div>

      {/* Add Intake Lead Form */}
      {showNewForm && (
        <form
          onSubmit={handleAddLead}
          className="bg-[#161618] border border-[var(--accent)]/40 rounded-[4px] p-5 space-y-4"
        >
          <div className="text-sm font-bold text-[var(--ink)]">Add Prospective Case / Commercial Intake</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                Client / Party Name *
              </label>
              <input
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="e.g. Pacific Concrete LLC"
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                Case / Dispute Type
              </label>
              <input
                type="text"
                value={caseType}
                onChange={(e) => setCaseType(e.target.value)}
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                Target Jurisdiction
              </label>
              <select
                value={jurisdictionId}
                onChange={(e) => setJurisdictionId(e.target.value)}
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] cursor-pointer"
              >
                {JURISDICTIONS.map((j) => (
                  <option key={j.id} value={j.id} className="bg-[#161618]">
                    {j.shortName} ({j.localRulesCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@example.com"
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(206) 555-0100"
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                Amount in Controversy / Value
              </label>
              <input
                type="text"
                value={estimatedValue}
                onChange={(e) => setEstimatedValue(e.target.value)}
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
              Intake &amp; Conflict / Jurisdiction Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Summarize statutory deadlines, venue facts, or KYB/document verification status..."
              className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] text-xs font-mono-code text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold cursor-pointer"
            >
              Save Intake Lead
            </button>
          </div>
        </form>
      )}

      {/* Search & Stage Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter leads by contact, case type, or jurisdiction..."
            className="w-full bg-[#161618] border border-[var(--border)] rounded-[4px] pl-8 pr-3 py-2 text-xs font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>
        {stageFilter !== 'All' && (
          <button
            type="button"
            onClick={() => setStageFilter('All')}
            className="text-xs font-mono-code text-[var(--accent)] hover:underline cursor-pointer self-start sm:self-auto"
          >
            Clear filter ({stageFilter})
          </button>
        )}
      </div>

      {/* Leads List */}
      {filteredLeads.length === 0 ? (
        <div className="bg-[#161618] border border-[var(--border)] rounded-[4px] p-10 text-center space-y-2">
          <div className="text-sm font-semibold text-[var(--ink)]">No intake leads match your filter</div>
          <p className="text-xs text-[var(--ink-muted)]">Add a new case intake lead above or reset the stage filter.</p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[#161618]">
          {filteredLeads.map((lead) => (
            <div
              key={lead.id}
              className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[var(--ink)]">{lead.contactName}</span>
                  <span className="text-xs text-[var(--ink-muted)]" aria-hidden="true">·</span>
                  <span className="text-xs font-mono-code text-[var(--accent)]">{lead.stage}</span>
                </div>
                <div className="text-xs text-[var(--ink-muted)] flex flex-wrap items-center gap-2">
                  <span>{lead.caseType}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[var(--accent)]" />
                    {lead.jurisdictionLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-code tabular-nums text-[var(--ink)]">{lead.estimatedValue}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-code tabular-nums">{lead.createdAt}</span>
                </div>
                {lead.notes && (
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed max-w-3xl">{lead.notes}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleAdvanceStage(lead)}
                  className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <span>Advance Stage</span>
                  <ArrowRight className="w-3 h-3" />
                </button>

                {lead.stage !== 'Converted to Matter' ? (
                  <button
                    type="button"
                    onClick={() => onConvertLeadToMatter(lead)}
                    className="px-3 py-1.5 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Convert to Matter</span>
                  </button>
                ) : (
                  <span className="text-xs font-mono-code text-emerald-400 flex items-center gap-1 px-2">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Converted</span>
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => handleDeleteLead(lead.id)}
                  className="p-1.5 rounded-[4px] text-[var(--ink-muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                  title="Delete intake lead"
                  aria-label={`Delete ${lead.contactName}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
