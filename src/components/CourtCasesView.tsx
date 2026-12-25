import React, { useState } from 'react';
import {
  Scale,
  Building2,
  Landmark,
  Search,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { COURT_CASES, CourtCaseCategory } from '../data/courtData';

interface CourtCasesViewProps {
  onSelectCaseForPleading?: (caseCategory: CourtCaseCategory) => void;
  onNavigateToForms?: () => void;
  onNavigateToCheckout?: () => void;
}

export const CourtCasesView: React.FC<CourtCasesViewProps> = ({
  onSelectCaseForPleading,
  onNavigateToForms,
  onNavigateToCheckout,
}) => {
  const [filterCourt, setFilterCourt] = useState<'All' | 'District Court' | 'Superior Court'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCaseId, setExpandedCaseId] = useState<string>('divorce-custody');

  const filteredCases = COURT_CASES.filter((c) => {
    const matchesCourt =
      filterCourt === 'All' || c.court === filterCourt || c.court === 'Both';
    const matchesQuery =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.shortDesc.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.keyForms.some((f) => f.name.toLowerCase().includes(searchQuery.toLowerCase()) || f.code.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCourt && matchesQuery;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono-code text-[var(--accent)] uppercase tracking-wider mb-1">
            <Scale className="w-3.5 h-3.5" />
            Washington Court Case Categories
          </div>
          <h1 className="font-oswald text-2xl sm:text-3xl font-bold text-[var(--ink)]">
            Case Filing Roadmaps & Procedural Requirements
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-1">
            Step-by-step guidance for initiating, serving, and managing common Washington civil and domestic cases.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {(['All', 'District Court', 'Superior Court'] as const).map((court) => (
            <button
              key={court}
              onClick={() => setFilterCourt(court)}
              className={`px-3 py-1.5 rounded text-xs font-mono-code font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                filterCourt === court
                  ? 'bg-[var(--accent)] text-[#0D0D0E]'
                  : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {court}
            </button>
          ))}
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by case type, form number (e.g. FL Divorce 201), or keyword..."
          className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-md pl-10 pr-4 py-2.5 text-xs text-[var(--ink)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
        />
      </div>

      {/* Case List */}
      <div className="space-y-4">
        {filteredCases.map((c) => {
          const isExpanded = expandedCaseId === c.id;
          return (
            <div
              key={c.id}
              className={`rounded-lg border transition-all ${
                isExpanded
                  ? 'border-[var(--accent)] bg-[var(--surface)] shadow-lg'
                  : 'border-[var(--border)] bg-[var(--surface)] hover:border-white/20'
              }`}
            >
              {/* Card Header / Summary */}
              <div
                onClick={() => setExpandedCaseId(isExpanded ? '' : c.id)}
                className="p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 cursor-pointer select-none"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono-code uppercase font-semibold ${
                        c.court === 'District Court'
                          ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                          : c.court === 'Superior Court'
                          ? 'bg-purple-500/10 text-purple-400 border border-purple-500/30'
                          : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      }`}
                    >
                      {c.court === 'District Court' ? <Building2 className="w-3 h-3" /> : <Landmark className="w-3 h-3" />}
                      {c.court}
                    </span>
                    <span className="text-xs font-mono-code text-[var(--ink-muted)]">
                      {c.filingFeeEst}
                    </span>
                  </div>
                  <h2 className="font-oswald text-xl font-bold text-[var(--ink)] hover:text-[var(--accent)] transition-colors">
                    {c.title}
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                    {c.shortDesc}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-mono-code text-[var(--accent)] hidden sm:inline">
                    {isExpanded ? 'Hide Details' : 'View Roadmap'}
                  </span>
                  <div className="p-1 rounded bg-black/40 border border-[var(--border)] text-[var(--ink-muted)]">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>
              </div>

              {/* Expanded Detail View */}
              {isExpanded && (
                <div className="px-4 sm:px-6 pb-6 pt-2 border-t border-[var(--border)] space-y-6">
                  {/* Jurisdiction & Rules */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    <div className="p-3.5 rounded bg-black/30 border border-[var(--border)] space-y-1.5">
                      <div className="text-[10px] font-mono-code uppercase tracking-wider text-[var(--accent)] font-semibold">
                        Court Authority & Jurisdiction
                      </div>
                      <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                        {c.jurisdictionInfo}
                      </p>
                    </div>

                    <div className="p-3.5 rounded bg-black/30 border border-[var(--border)] space-y-1.5">
                      <div className="text-[10px] font-mono-code uppercase tracking-wider text-[var(--accent)] font-semibold">
                        Governing Rules & Codes
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {c.rules.map((rule, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded bg-[var(--surface)] border border-[var(--border)] text-[11px] font-mono-code text-[var(--ink)]"
                          >
                            {rule}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Procedural Steps Roadmap */}
                  <div className="space-y-3">
                    <h3 className="font-oswald text-base font-bold text-[var(--ink)] uppercase flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[var(--accent)]" />
                      Sequential Case Roadmap
                    </h3>
                    <div className="space-y-2">
                      {c.steps.map((step, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded bg-black/20 border border-[var(--border)] flex items-start gap-3"
                        >
                          <span className="w-5 h-5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-mono-code text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <div>
                            <h4 className="font-bold text-xs text-[var(--ink)]">{step.title}</h4>
                            <p className="text-xs text-[var(--ink-muted)] mt-0.5">{step.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Mandatory Pattern Forms Checklist */}
                  <div className="space-y-3">
                    <h3 className="font-oswald text-base font-bold text-[var(--ink)] uppercase flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[var(--accent)]" />
                      Key Washington Mandatory Forms
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {c.keyForms.map((form, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded bg-black/30 border border-[var(--border)] flex items-center justify-between gap-2"
                        >
                          <div>
                            <span className="text-[10px] font-mono-code font-bold text-[var(--accent)] block">
                              {form.code}
                            </span>
                            <span className="text-xs text-[var(--ink)] font-medium">
                              {form.name}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-[var(--surface)] text-[var(--ink-muted)] border border-[var(--border)]">
                            WSC Form
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action Bar */}
                  <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
                    {onNavigateToForms && (
                      <button
                        onClick={onNavigateToForms}
                        className="px-4 py-2 rounded text-xs font-mono-code font-semibold uppercase tracking-wider bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Build Pleading / Declaration</span>
                      </button>
                    )}
                    {onNavigateToCheckout && (
                      <button
                        onClick={onNavigateToCheckout}
                        className="px-4 py-2 rounded text-xs font-mono-code font-semibold uppercase tracking-wider border border-[var(--border)] bg-transparent hover:bg-white/[0.05] text-[var(--ink)] transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Unlock County Packet ($99)</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filteredCases.length === 0 && (
          <div className="p-8 text-center text-[var(--ink-muted)] border border-[var(--border)] rounded-lg bg-[var(--surface)]">
            No court cases found matching your search. Try adjusting the query or court filter.
          </div>
        )}
      </div>
    </div>
  );
};
