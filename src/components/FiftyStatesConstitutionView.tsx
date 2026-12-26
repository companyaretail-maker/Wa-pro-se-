import React, { useEffect, useMemo, useState } from 'react';
import {
  Landmark,
  Search,
  MapPin,
  ScrollText,
  Scale,
  FileText,
  Copy,
  Download,
  ExternalLink,
  ShieldCheck,
  FileEdit,
  Gavel,
  Check,
  ArrowRight,
  BookOpen,
  Building2,
  Globe,
} from 'lucide-react';
import {
  ALL_STATE_CONSTITUTIONS,
  StateConstitutionProfile,
  getStateCounties,
  getTotalCountyCount,
  formatStateLabel,
} from '../data/stateConstitutions';
import {
  DECLARATION_PRINCIPLES,
  BILL_OF_RIGHTS,
  COMMON_LAW_PRINCIPLES,
  CORE_LIBERTY_GUARDS,
  buildRightsFirstDocument,
} from '../data/foundingDocuments';
import {
  STATE_COURT_RESOURCES,
  getStateCourtResources,
} from '../data/stateCourtResources';
import { ContractDocument } from '../data/legalData';
import { CaseCaption, EMPTY_CAPTION, FactEntry } from '../pleading';

type AtlasSubTab = 'atlas' | 'courts' | 'founding' | 'drafter';

export interface FiftyStatesConstitutionViewProps {
  initialStateCode?: string;
  onOpenInSyntaxBuilder: (doc: ContractDocument) => void;
  onOpenInProStudio: (title: string, content: string) => void;
  onSendToForms: (caption: CaseCaption, facts: FactEntry[]) => void;
  onNotify: (msg: string) => void;
}

const DEFAULT_AMENDMENTS = [1, 4, 5, 6, 7, 9, 10];

export const FiftyStatesConstitutionView: React.FC<FiftyStatesConstitutionViewProps> = ({
  initialStateCode = 'WA',
  onOpenInSyntaxBuilder,
  onOpenInProStudio,
  onSendToForms,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<AtlasSubTab>('atlas');
  const [selectedStateCode, setSelectedStateCode] = useState<string>(() => {
    const found = ALL_STATE_CONSTITUTIONS.find(
      (s) => s.code.toUpperCase() === initialStateCode.toUpperCase()
    );
    return found ? found.code : 'WA';
  });
  const [selectedCounty, setSelectedCounty] = useState<string>(() => {
    const counties = getStateCounties(initialStateCode || 'WA');
    if ((initialStateCode || 'WA').toUpperCase() === 'WA' && counties.includes('King County')) {
      return 'King County';
    }
    return counties[0] || '';
  });

  const [stateSearch, setStateSearch] = useState<string>('');
  const [countySearch, setCountySearch] = useState<string>('');
  const [courtDirSearch, setCourtDirSearch] = useState<string>('');
  const [selectedAmendments, setSelectedAmendments] = useState<number[]>(DEFAULT_AMENDMENTS);

  // Drafter fields
  const [partyName, setPartyName] = useState<string>('');
  const [counterparty, setCounterparty] = useState<string>('');
  const [factualSummary, setFactualSummary] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!initialStateCode) return;
    const found = ALL_STATE_CONSTITUTIONS.find(
      (s) => s.code.toUpperCase() === initialStateCode.toUpperCase()
    );
    if (found) {
      setSelectedStateCode(found.code);
      const list = getStateCounties(found.code);
      setSelectedCounty(
        found.code === 'WA' && list.includes('King County') ? 'King County' : list[0] || ''
      );
    }
  }, [initialStateCode]);

  const totalCounties = useMemo(() => getTotalCountyCount(), []);

  const selectedState: StateConstitutionProfile = useMemo(
    () =>
      ALL_STATE_CONSTITUTIONS.find((s) => s.code === selectedStateCode) ||
      ALL_STATE_CONSTITUTIONS[0],
    [selectedStateCode]
  );

  const stateCounties = useMemo(
    () => getStateCounties(selectedState.code),
    [selectedState.code]
  );

  const selectedCourts = useMemo(
    () => getStateCourtResources(selectedState.code),
    [selectedState.code]
  );

  const filteredCourtDirectory = useMemo(() => {
    const q = courtDirSearch.trim().toLowerCase();
    return ALL_STATE_CONSTITUTIONS.map((st) => ({
      state: st,
      courts: STATE_COURT_RESOURCES[st.code],
    })).filter(({ state, courts }) => {
      if (!courts) return false;
      if (!q) return true;
      return (
        state.name.toLowerCase().includes(q) ||
        formatStateLabel(state.name).toLowerCase().includes(q) ||
        state.code.toLowerCase() === q ||
        courts.superiorCourtName.toLowerCase().includes(q) ||
        courts.districtCourtName.toLowerCase().includes(q) ||
        courts.freeLegalAidName.toLowerCase().includes(q) ||
        courts.freePublicResources.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [courtDirSearch]);

  const filteredStates = useMemo(() => {
    const q = stateSearch.trim().toLowerCase();
    if (!q) {
      return ALL_STATE_CONSTITUTIONS.map((s) => ({
        state: s,
        countyMatches: 0,
        total: getStateCounties(s.code).length,
      }));
    }
    const matches: Array<{
      state: StateConstitutionProfile;
      countyMatches: number;
      total: number;
    }> = [];
    for (const s of ALL_STATE_CONSTITUTIONS) {
      const counties = getStateCounties(s.code);
      const stateMatch =
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase() === q ||
        s.capital.toLowerCase().includes(q) ||
        s.billOfRightsCitation.toLowerCase().includes(q) ||
        s.constitutionTitle.toLowerCase().includes(q);
      const countyMatches = counties.filter((c) => c.toLowerCase().includes(q)).length;
      if (stateMatch || countyMatches > 0) {
        matches.push({ state: s, countyMatches, total: counties.length });
      }
    }
    return matches;
  }, [stateSearch]);

  const filteredCounties = useMemo(() => {
    const q = countySearch.trim().toLowerCase();
    if (!q) return stateCounties;
    return stateCounties.filter((c) => c.toLowerCase().includes(q));
  }, [stateCounties, countySearch]);

  const handleSelectState = (state: StateConstitutionProfile) => {
    setSelectedStateCode(state.code);
    const list = getStateCounties(state.code);
    const q = stateSearch.trim().toLowerCase();
    if (q) {
      const matchingCounty = list.find((c) => c.toLowerCase().includes(q));
      if (matchingCounty) {
        setSelectedCounty(matchingCounty);
        setCountySearch(stateSearch.trim());
        return;
      }
    }
    setCountySearch('');
    setSelectedCounty(
      state.code === 'WA' && list.includes('King County') ? 'King County' : list[0] || ''
    );
  };

  const toggleAmendment = (num: number) => {
    setSelectedAmendments((prev) =>
      prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num].sort((a, b) => a - b)
    );
  };

  const generatedDraft = useMemo(
    () =>
      buildRightsFirstDocument({
        stateName: selectedState.name,
        stateCode: selectedState.code,
        stateConstitutionTitle: selectedState.constitutionTitle,
        stateRightsCitation: selectedState.billOfRightsCitation,
        countyName: selectedCounty || `${selectedState.name} County`,
        proceduralRulesName: selectedState.proceduralRulesName,
        selectedAmendments,
        partyName,
        counterparty,
        factualSummary,
      }),
    [selectedState, selectedCounty, selectedAmendments, partyName, counterparty, factualSummary]
  );

  const selectedStateLabel = formatStateLabel(selectedState.name);
  const draftTitle = `${selectedStateLabel} · ${selectedCounty || selectedState.capital} — Constitutional & Common Law Notice`;

  const copyText = async (id: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onNotify(`Copied ${label} to clipboard.`);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      onNotify('Clipboard access was blocked by the browser.');
    }
  };

  const handleDownloadDraft = () => {
    const blob = new Blob([generatedDraft], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = `${selectedState.code}_${(selectedCounty || 'venue').replace(/[^a-z0-9]+/gi, '_')}`;
    a.href = url;
    a.download = `Rights_First_Notice_${slug}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify(`Downloaded ${slug} Rights-First notice (.txt).`);
  };

  const handleSendToSyntaxBuilder = () => {
    const today = new Date().toISOString().slice(0, 10);
    const doc: ContractDocument = {
      id: `rights-50s-${Date.now()}`,
      title: draftTitle,
      counterparty: counterparty.trim() || 'Respondent / Counterparty',
      stage: 'Litigation / Dispute Audit',
      jurisdiction: `${selectedCounty || selectedState.capital}, ${selectedState.code} — ${selectedState.billOfRightsCitation}`,
      effectiveDate: today,
      reviewDeadline: new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10),
      category: 'Bill of Rights & Common Law Notice',
      content: generatedDraft,
      lastModified: `${today} ${new Date().toTimeString().slice(0, 5)}`,
    };
    onOpenInSyntaxBuilder(doc);
  };

  const handleSendToPleadingBuilder = () => {
    const today = new Date().toISOString().slice(0, 10);
    const caption: CaseCaption = {
      ...EMPTY_CAPTION,
      actionType: 'other',
      countyName: (selectedCounty || selectedState.name).replace(/\s+County$/i, ''),
      petitionerName: partyName.trim() || 'Rights Holder / Self-Represented Litigant',
      respondentName: counterparty.trim() || 'Respondent / Counterparty',
      documentTitle: `NOTICE OF CONSTITUTIONAL RIGHTS & COMMON LAW RECORD (${selectedState.code})`,
      declarantName: partyName.trim() || 'Rights Holder',
      signedAtCity: selectedCounty || selectedState.capital,
      signedAtState: selectedStateLabel,
    };
    const facts: FactEntry[] = [
      {
        id: `f-decl-${Date.now()}`,
        date: today,
        desc: `Declaration of Independence (1776): inherent unalienable rights to Life, Liberty, and the pursuit of Happiness; consent of the governed.`,
      },
      {
        id: `f-bor-${Date.now() + 1}`,
        date: today,
        desc: `U.S. Bill of Rights Amendments invoked: ${
          selectedAmendments.length > 0
            ? selectedAmendments.map((n) => BILL_OF_RIGHTS.find((a) => a.number === n)?.roman).filter(Boolean).join(', ')
            : 'I, IV, V, VI, VII, IX, X'
        }.`,
      },
      {
        id: `f-state-${Date.now() + 2}`,
        date: today,
        desc: `${selectedState.constitutionTitle} (${selectedState.billOfRightsCitation}) — ${selectedState.commonLawStatus}`,
      },
      {
        id: `f-liberty-${Date.now() + 3}`,
        date: today,
        desc: `Face Your Accuser (Crawford v. Washington, 541 U.S. 36; Coy v. Iowa, 487 U.S. 1012; Pointer v. Texas, 380 U.S. 400); No Harm / Concrete Injury & Corpus Delicti (TransUnion LLC v. Ramirez, 594 U.S. 413; Spokeo, 578 U.S. 330; Lujan, 504 U.S. 555; Smith v. U.S., 348 U.S. 147); Notice, Hearing & Counsel Before Jail (Mullane, 339 U.S. 306; Mathews, 424 U.S. 319; Turner v. Rogers, 564 U.S. 431; Bearden v. Georgia, 461 U.S. 660; Argersinger v. Hamlin, 407 U.S. 25).`,
      },
      {
        id: `f-facts-${Date.now() + 4}`,
        date: today,
        desc:
          factualSummary.trim() ||
          `Matter venued in ${selectedCounty || selectedStateLabel}, ${selectedStateLabel}. Procedural rules (${selectedState.proceduralRulesName}) used strictly for filing format and deadlines.`,
      },
    ];
    onSendToForms(caption, facts);
  };

  return (
    <div className="space-y-5 animate-fade-in pb-12">
      {/* Header & Hierarchy Overview */}
      <section className="rounded-lg border border-[var(--border)] bg-[#111113] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-code text-[var(--accent)]">
              <Landmark className="w-3.5 h-3.5 shrink-0" />
              <span>50 States</span>
              <span className="text-[var(--border)]">·</span>
              <span className="tabular-nums">{totalCounties.toLocaleString()} Counties &amp; Equivalents</span>
              <span className="text-[var(--border)]">·</span>
              <span>Bill of Rights (I–X)</span>
              <span className="text-[var(--border)]">·</span>
              <span>Declaration of Independence (1776)</span>
            </div>
            <h1 className="font-oswald text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[var(--ink)] leading-tight">
              50-State Constitutional Atlas &amp; Common Law Builder
            </h1>
            <p className="text-xs text-[var(--ink-muted)] max-w-3xl leading-relaxed">
              Ground every filing and notice in the founding hierarchy: Declaration of Independence (1776) &rarr; U.S. Bill of Rights (Amendments I–X) &rarr; State Constitution &rarr; Common Law. State and local statutes are referenced strictly for procedural mechanics such as captions, service, and deadlines.
            </p>
          </div>

          <div className="rounded-[4px] border border-[var(--accent)]/40 bg-[#0D0D0E] px-3.5 py-2.5 shrink-0 space-y-1 min-w-[230px]">
            <div className="text-[10px] font-mono-code text-[var(--ink-muted)] uppercase tracking-wider">
              Active Venue Selected
            </div>
            <div className="text-sm font-semibold text-[var(--ink)] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              <span className="truncate">
                {selectedCounty || selectedState.capital}, {selectedStateLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSubTab('drafter')}
              className="text-[11px] font-mono-code text-[var(--accent)] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>Draft Rights-First Notice</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Legal Authority Hierarchy Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2 pt-3 border-t border-[var(--border)] text-[11px]">
          {[
            { rank: '01', title: 'Declaration (1776)', detail: 'Unalienable natural rights & consent' },
            { rank: '02', title: 'U.S. Bill of Rights', detail: 'Amendments I–X supreme floor' },
            { rank: '03', title: `${selectedState.code} Constitution`, detail: selectedState.billOfRightsCitation.split('—')[0].trim() },
            { rank: '04', title: 'Common Law', detail: 'Open courts, jury trial, sworn proof' },
            { rank: '05', title: 'Statutes / Rules', detail: 'Procedure, captions & deadlines only' },
          ].map((item) => (
            <div
              key={item.rank}
              className="rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] px-3 py-2 flex items-start gap-2.5"
            >
              <span className="font-mono-code tabular-nums text-[var(--accent)] font-bold shrink-0">
                {item.rank}
              </span>
              <div className="min-w-0">
                <div className="font-semibold text-[var(--ink)] truncate">{item.title}</div>
                <div className="text-[10px] text-[var(--ink-muted)] truncate">{item.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Sub-Navigation Tabs */}
      <nav
        aria-label="50-State Atlas Sections"
        className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border)] pb-2"
      >
        {(
          [
            { id: 'atlas', label: 'All 50 States & Counties', icon: MapPin, count: ALL_STATE_CONSTITUTIONS.length },
            { id: 'courts', label: 'Courts & Free Resources', icon: Building2, count: ALL_STATE_CONSTITUTIONS.length },
            { id: 'founding', label: 'Declaration & Bill of Rights', icon: ScrollText, count: BILL_OF_RIGHTS.length },
            { id: 'drafter', label: 'Rights-First Drafter', icon: FileText, count: selectedAmendments.length },
          ] as Array<{ id: AtlasSubTab; label: string; icon: React.FC<{ className?: string }>; count: number }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3 py-1.5 rounded-[4px] text-xs font-mono-code flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[var(--accent)] text-[#0D0D0E] font-bold'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.05]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
              <span className={`tabular-nums text-[10px] ${active ? 'text-[#0D0D0E]/80' : 'text-[var(--ink-muted)]'}`}>
                {tab.count}
              </span>
            </button>
          );
        })}

        <span className="ml-auto hidden md:inline text-[11px] font-mono-code text-[var(--ink-muted)]">
          Educational drafting reference — verify local filing deadlines before submitting.
        </span>
      </nav>

      {/* =================================================================
          TAB 1: ALL 50 STATES & COUNTIES
          ================================================================= */}
      {subTab === 'atlas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Rail: Searchable 50-State Directory */}
          <div className="lg:col-span-4 rounded-lg border border-[var(--border)] bg-[#111113] flex flex-col overflow-hidden">
            <div className="p-3 border-b border-[var(--border)] space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={stateSearch}
                  onChange={(e) => setStateSearch(e.target.value)}
                  placeholder="Search state, capital, or any county..."
                  aria-label="Search states or counties"
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] pl-8 pr-3 py-1.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono-code text-[var(--ink-muted)]">
                <span className="tabular-nums">Showing {filteredStates.length} of 50 states</span>
                {stateSearch && (
                  <button
                    type="button"
                    onClick={() => setStateSearch('')}
                    className="text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-[640px] overflow-y-auto divide-y divide-[var(--border)]">
              {filteredStates.length === 0 ? (
                <div className="p-6 text-center text-xs text-[var(--ink-muted)]">
                  No states or counties matched &ldquo;{stateSearch}&rdquo;.
                </div>
              ) : (
                filteredStates.map(({ state, countyMatches, total }) => {
                  const isActive = state.code === selectedState.code;
                  return (
                    <button
                      key={state.code}
                      type="button"
                      onClick={() => handleSelectState(state)}
                      className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[var(--accent-soft)] border-l-2 border-l-[var(--accent)]'
                          : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono-code font-bold text-[var(--accent)] w-6 shrink-0">
                            {state.code}
                          </span>
                          <span className={`text-xs font-semibold truncate ${isActive ? 'text-[var(--ink)]' : 'text-[var(--ink)]/90'}`}>
                            {formatStateLabel(state.name)}
                          </span>
                        </div>
                        <div className="text-[10px] text-[var(--ink-muted)] pl-8 truncate">
                          Capital: {state.capital} · Admitted {state.admissionYear}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[11px] font-mono-code tabular-nums text-[var(--ink-muted)]">
                          {total}
                        </div>
                        {countyMatches > 0 && stateSearch.trim() && (
                          <div className="text-[9px] font-mono-code text-[var(--accent)] tabular-nums">
                            {countyMatches} match{countyMatches === 1 ? '' : 'es'}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Panel: Selected State Constitution Profile + Complete County List */}
          <div className="lg:col-span-8 space-y-5">
            <section className="rounded-lg border border-[var(--border)] bg-[#111113] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
                <div className="space-y-1">
                  <div className="text-[11px] font-mono-code text-[var(--accent)]">
                    State #{selectedState.admissionOrder} · Admitted {selectedState.admissionYear} · Capital: {selectedState.capital}
                  </div>
                  <h2 className="font-oswald text-2xl font-bold uppercase tracking-wide text-[var(--ink)]">
                    {selectedStateLabel} ({selectedState.code}) — {selectedState.constitutionTitle}
                  </h2>
                  <p className="text-xs font-mono-code text-[var(--ink-muted)]">
                    Current Charter Year: <span className="tabular-nums text-[var(--ink)]">{selectedState.constitutionYear}</span> · {selectedState.billOfRightsCitation}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={selectedState.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] bg-[#161618] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>Official Text</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSubTab('drafter')}
                    className="px-3 py-1.5 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Draft for {selectedState.code}</span>
                  </button>
                </div>
              </div>

              {/* Constitutional Clause Matrix */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] p-3.5 space-y-1">
                  <div className="text-[10px] font-mono-code uppercase text-[var(--accent)] font-semibold">
                    Common Law Foundation
                  </div>
                  <p className="text-[var(--ink)] leading-relaxed">{selectedState.commonLawStatus}</p>
                </div>
                <div className="rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] p-3.5 space-y-1">
                  <div className="text-[10px] font-mono-code uppercase text-[var(--accent)] font-semibold">
                    Procedural Rules (Procedure Only)
                  </div>
                  <p className="text-[var(--ink)] leading-relaxed">{selectedState.proceduralRulesName}</p>
                </div>
                <div className="rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] p-3.5 space-y-1">
                  <div className="text-[10px] font-mono-code uppercase text-emerald-400 font-semibold">
                    Open Courts &amp; Remedy
                  </div>
                  <p className="text-[var(--ink-muted)] leading-relaxed">{selectedState.openCourtsClause}</p>
                </div>
                <div className="rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] p-3.5 space-y-1">
                  <div className="text-[10px] font-mono-code uppercase text-sky-400 font-semibold">
                    Trial by Jury Guarantee
                  </div>
                  <p className="text-[var(--ink-muted)] leading-relaxed">{selectedState.juryTrialClause}</p>
                </div>
                <div className="rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] p-3.5 space-y-1 md:col-span-2">
                  <div className="text-[10px] font-mono-code uppercase text-amber-300 font-semibold">
                    Due Process Clause
                  </div>
                  <p className="text-[var(--ink-muted)] leading-relaxed">{selectedState.dueProcessClause}</p>
                </div>
              </div>

              {/* Enumerated State Rights */}
              <div className="space-y-2 pt-1">
                <div className="text-[10px] font-mono-code uppercase text-[var(--ink-muted)]">
                  Key State Constitutional Rights Highlights
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedState.keyRights.map((right) => (
                    <div
                      key={right}
                      className="flex items-center gap-2 text-xs text-[var(--ink)] bg-[#161618] border border-[var(--border)] rounded-[4px] px-3 py-2"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                      <span>{right}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Superior Court, District Court & Free Public State Resources */}
            {selectedCourts && (
              <section className="rounded-lg border border-[var(--border)] bg-[#111113] p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <div>
                    <div className="text-[10px] font-mono-code uppercase text-[var(--accent)]">
                      Trial Court Structure &amp; Free Public Access
                    </div>
                    <h3 className="font-oswald text-lg font-bold uppercase tracking-wide text-[var(--ink)]">
                      {selectedStateLabel} Superior / District Courts &amp; Free Resources
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubTab('courts')}
                    className="text-[11px] font-mono-code text-[var(--accent)] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap self-start sm:self-auto"
                  >
                    <span>Browse All 50 Courts</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] p-3.5 space-y-1.5">
                    <div className="text-[10px] font-mono-code uppercase text-[var(--accent)] font-semibold">
                      General / Superior Court Equivalent
                    </div>
                    <div className="font-bold text-[var(--ink)]">{selectedCourts.superiorCourtName}</div>
                    <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
                      {selectedCourts.superiorCourtScope}
                    </p>
                  </div>
                  <div className="rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] p-3.5 space-y-1.5">
                    <div className="text-[10px] font-mono-code uppercase text-sky-400 font-semibold">
                      Limited / District Court Equivalent
                    </div>
                    <div className="font-bold text-[var(--ink)]">{selectedCourts.districtCourtName}</div>
                    <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
                      {selectedCourts.districtCourtScope}
                    </p>
                  </div>
                </div>

                {/* Direct Official Websites */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
                  <a
                    href={selectedCourts.judiciaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Globe className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                      <span className="truncate">Official Court Site</span>
                    </span>
                    <ExternalLink className="w-3 h-3 text-[var(--ink-muted)] shrink-0" />
                  </a>
                  <a
                    href={selectedCourts.selfHelpUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <BookOpen className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">Free Self-Help Center</span>
                    </span>
                    <ExternalLink className="w-3 h-3 text-[var(--ink-muted)] shrink-0" />
                  </a>
                  <a
                    href={selectedCourts.formsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <FileText className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span className="truncate">Free Court Forms</span>
                    </span>
                    <ExternalLink className="w-3 h-3 text-[var(--ink-muted)] shrink-0" />
                  </a>
                  <a
                    href={selectedCourts.freeLegalAidUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-[4px] border border-[var(--accent)]/40 bg-[var(--accent-soft)] hover:bg-[var(--accent)]/20 text-xs font-mono-code text-[var(--accent)] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Free Legal Aid</span>
                    </span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                </div>

                {/* Free Public Resources List */}
                <div className="space-y-1.5 pt-1">
                  <div className="text-[10px] font-mono-code uppercase text-[var(--ink-muted)]">
                    Free Public Services Provided by {selectedStateLabel} ({selectedCourts.freeLegalAidName})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                    {selectedCourts.freePublicResources.map((res) => (
                      <div
                        key={res}
                        className="flex items-center gap-2 text-[11px] text-[var(--ink)] bg-[#161618] border border-[var(--border)] rounded-[4px] px-2.5 py-1.5"
                      >
                        <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span>{res}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Complete Counties / Parishes / Boroughs Selector */}
            <section className="rounded-lg border border-[var(--border)] bg-[#111113] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-oswald text-lg font-bold uppercase tracking-wide text-[var(--ink)]">
                    All {selectedStateLabel} Counties &amp; Equivalents ({stateCounties.length})
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Click any county, parish, borough, or independent city to set your active venue for Rights-First notices and pleadings.
                  </p>
                </div>
                <div className="relative w-full sm:w-56 shrink-0">
                  <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={countySearch}
                    onChange={(e) => setCountySearch(e.target.value)}
                    placeholder={`Filter ${stateCounties.length} counties...`}
                    aria-label="Filter counties in selected state"
                    className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] pl-8 pr-3 py-1.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5">
                {filteredCounties.length === 0 ? (
                  <div className="col-span-full py-6 text-center text-xs text-[var(--ink-muted)]">
                    No counties in {selectedStateLabel} matched &ldquo;{countySearch}&rdquo;.
                  </div>
                ) : (
                  filteredCounties.map((county) => {
                    const isPicked = county === selectedCounty;
                    return (
                      <button
                        key={county}
                        type="button"
                        onClick={() => {
                          setSelectedCounty(county);
                          onNotify(`Active venue set to ${county}, ${selectedStateLabel}.`);
                        }}
                        className={`text-left px-3 py-1.5 rounded-[4px] border text-xs flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                          isPicked
                            ? 'bg-[var(--accent)] text-[#0D0D0E] border-[var(--accent)] font-bold'
                            : 'bg-[#0D0D0E] text-[var(--ink)] border-[var(--border)] hover:border-[var(--accent)]/60'
                        }`}
                      >
                        <span className="truncate">{county}</span>
                        {isPicked && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>

              <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono-code text-[var(--ink-muted)]">
                  Selected: <strong className="text-[var(--ink)]">{selectedCounty || 'None'}</strong>, {selectedStateLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setSubTab('drafter')}
                  className="px-3 py-1.5 rounded-[4px] border border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)] font-mono-code font-semibold hover:bg-[var(--accent)]/20 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Use in Rights-First Drafter</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* =================================================================
          TAB 2: ALL 50 STATE COURTS & FREE PUBLIC RESOURCES DIRECTORY
          ================================================================= */}
      {subTab === 'courts' && (
        <div className="space-y-4">
          <section className="rounded-lg border border-[var(--border)] bg-[#111113] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-oswald text-xl font-bold uppercase text-[var(--ink)]">
                All 50 States — Superior &amp; District Courts &amp; Free Public Resources
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Direct links to each state&apos;s official judiciary portal, self-help center, free court forms, and free statewide legal aid organization.
              </p>
            </div>
            <div className="relative w-full sm:w-72 shrink-0">
              <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={courtDirSearch}
                onChange={(e) => setCourtDirSearch(e.target.value)}
                placeholder="Search state, court type, or resource..."
                aria-label="Search 50-state courts and free resources"
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] pl-8 pr-3 py-1.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </section>

          <div className="text-[11px] font-mono-code text-[var(--ink-muted)] tabular-nums">
            Showing {filteredCourtDirectory.length} of 50 state court systems
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCourtDirectory.map(({ state, courts }) => (
              <article
                key={state.code}
                className="rounded-lg border border-[var(--border)] bg-[#111113] p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                    <div>
                      <div className="text-[10px] font-mono-code text-[var(--accent)] font-bold">
                        {state.code} · Capital: {state.capital}
                      </div>
                      <h3 className="font-oswald text-lg font-bold uppercase text-[var(--ink)]">
                        {formatStateLabel(state.name)}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectState(state);
                        setSubTab('atlas');
                      }}
                      className="text-[11px] font-mono-code text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Constitution &amp; Counties &rarr;
                    </button>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] p-2.5">
                      <div className="text-[10px] font-mono-code uppercase text-[var(--accent)]">
                        Superior / General Trial Court
                      </div>
                      <div className="font-semibold text-[var(--ink)]">{courts.superiorCourtName}</div>
                      <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 leading-snug">
                        {courts.superiorCourtScope}
                      </div>
                    </div>
                    <div className="rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] p-2.5">
                      <div className="text-[10px] font-mono-code uppercase text-sky-400">
                        District / Limited Trial Court
                      </div>
                      <div className="font-semibold text-[var(--ink)]">{courts.districtCourtName}</div>
                      <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 leading-snug">
                        {courts.districtCourtScope}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10px] font-mono-code uppercase text-[var(--ink-muted)]">
                      Free Public Resources
                    </div>
                    <div className="text-[11px] text-[var(--ink)]/90 leading-relaxed">
                      {courts.freePublicResources.join(' · ')}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-2.5 border-t border-[var(--border)] text-[10px] font-mono-code">
                  <a
                    href={courts.judiciaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1.5 rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] hover:border-[var(--accent)] text-[var(--ink)] flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <span>Court Site</span>
                    <ExternalLink className="w-2.5 h-2.5 text-[var(--accent)]" />
                  </a>
                  <a
                    href={courts.selfHelpUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1.5 rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] hover:border-[var(--accent)] text-[var(--ink)] flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <span>Self-Help</span>
                    <ExternalLink className="w-2.5 h-2.5 text-emerald-400" />
                  </a>
                  <a
                    href={courts.formsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1.5 rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] hover:border-[var(--accent)] text-[var(--ink)] flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <span>Free Forms</span>
                    <ExternalLink className="w-2.5 h-2.5 text-sky-400" />
                  </a>
                  <a
                    href={courts.freeLegalAidUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1.5 rounded-[4px] border border-[var(--accent)]/40 bg-[var(--accent-soft)] hover:bg-[var(--accent)]/20 text-[var(--accent)] flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <span>Legal Aid</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* =================================================================
          TAB 2: DECLARATION OF INDEPENDENCE, BILL OF RIGHTS & COMMON LAW
          ================================================================= */}
      {subTab === 'founding' && (
        <div className="space-y-6">
          {/* Declaration of Independence */}
          <section className="rounded-lg border border-[var(--border)] bg-[#111113] p-5 space-y-4">
            <div className="border-b border-[var(--border)] pb-3">
              <div className="text-[10px] font-mono-code uppercase tracking-wider text-[var(--accent)]">
                Foundation 01 · July 4, 1776
              </div>
              <h2 className="font-oswald text-xl font-bold uppercase text-[var(--ink)]">
                Declaration of Independence — Natural Rights Baseline
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {DECLARATION_PRINCIPLES.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-[var(--ink)]">{item.title}</h3>
                    <blockquote className="text-xs italic text-[var(--accent)]/90 border-l-2 border-[var(--accent)] pl-2.5 leading-relaxed">
                      &ldquo;{item.excerpt}&rdquo;
                    </blockquote>
                    <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                      {item.commonLawApplication}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(item.id, item.draftingClause, item.title)}
                    className="w-full py-1.5 rounded-[4px] border border-[var(--border)] bg-[#161618] hover:border-[var(--accent)] text-[11px] font-mono-code text-[var(--ink)] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedId === item.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[var(--accent)]" />
                    )}
                    <span>{copiedId === item.id ? 'Copied Clause' : 'Copy Drafting Clause'}</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* U.S. Bill of Rights (I - X) */}
          <section className="rounded-lg border border-[var(--border)] bg-[#111113] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
              <div>
                <div className="text-[10px] font-mono-code uppercase tracking-wider text-[var(--accent)]">
                  Foundation 02 · Ratified December 15, 1791
                </div>
                <h2 className="font-oswald text-xl font-bold uppercase text-[var(--ink)]">
                  U.S. Bill of Rights — Amendments I through X
                </h2>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono-code">
                <span className="text-[var(--ink-muted)] tabular-nums">
                  {selectedAmendments.length}/10 selected for drafts
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedAmendments(BILL_OF_RIGHTS.map((a) => a.number))}
                  className="text-[var(--accent)] hover:underline cursor-pointer"
                >
                  Select All
                </button>
                <span className="text-[var(--border)]">·</span>
                <button
                  type="button"
                  onClick={() => setSelectedAmendments(DEFAULT_AMENDMENTS)}
                  className="text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {BILL_OF_RIGHTS.map((am) => {
                const checked = selectedAmendments.includes(am.number);
                return (
                  <div
                    key={am.number}
                    className={`rounded-[4px] border p-4 space-y-3 transition-colors ${
                      checked
                        ? 'border-[var(--accent)]/60 bg-[#0D0D0E]'
                        : 'border-[var(--border)] bg-[#0D0D0E]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="text-[10px] font-mono-code text-[var(--accent)] font-bold">
                          AMENDMENT {am.roman}
                        </div>
                        <h3 className="text-sm font-bold text-[var(--ink)]">{am.title}</h3>
                      </div>
                      <label className="flex items-center gap-1.5 text-[11px] font-mono-code text-[var(--ink-muted)] cursor-pointer shrink-0 select-none">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAmendment(am.number)}
                          className="accent-[#E5A84D] w-3.5 h-3.5 cursor-pointer"
                        />
                        <span>Include</span>
                      </label>
                    </div>

                    <p className="text-xs italic text-[var(--ink)]/90 leading-relaxed border-l-2 border-[var(--border)] pl-2.5">
                      &ldquo;{am.text}&rdquo;
                    </p>

                    <div className="space-y-1.5 text-[11px]">
                      <div className="text-[var(--ink-muted)]">
                        <strong className="text-[var(--ink)]">Common Law Basis:</strong>{' '}
                        {am.commonLawBasis}
                      </div>
                      <div className="text-[var(--ink-muted)]">
                        <strong className="text-[var(--ink)]">Procedure Note:</strong>{' '}
                        {am.proceduralApplication}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                      <span className="text-[10px] font-mono-code text-[var(--ink-muted)] truncate">
                        {am.coreGuarantees.slice(0, 2).join(' · ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(`bor-${am.number}`, am.draftingClause, `Amendment ${am.roman} clause`)}
                        className="px-2.5 py-1 rounded-[4px] border border-[var(--border)] bg-[#161618] hover:border-[var(--accent)] text-[10px] font-mono-code text-[var(--ink)] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {copiedId === `bor-${am.number}` ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3 text-[var(--accent)]" />
                        )}
                        <span>Copy Clause</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Core Liberty Protections & Supreme Court Case Law */}
          <section className="rounded-lg border border-[var(--accent)]/40 bg-[#111113] p-5 space-y-4">
            <div className="border-b border-[var(--border)] pb-3">
              <div className="text-[10px] font-mono-code uppercase tracking-wider text-[var(--accent)]">
                Foundation 03 · Confrontation, Concrete Harm &amp; Pre-Jail Due Process
              </div>
              <h2 className="font-oswald text-xl font-bold uppercase text-[var(--ink)] flex items-center gap-2">
                <Gavel className="w-5 h-5 text-[var(--accent)]" />
                <span>Core Liberty Protections &amp; Case Law</span>
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-1">
                Verified U.S. Supreme Court authorities for facing your accuser, requiring real harm/corpus delicti, and demanding notice, a hearing, and counsel before jail. Automatically included in Section 5 of every Rights-First draft.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {CORE_LIBERTY_GUARDS.map((guard) => (
                <article
                  key={guard.id}
                  className="rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                    <div>
                      <div className="text-[10px] font-mono-code text-[var(--accent)] uppercase">
                        {guard.constitutionalSource}
                      </div>
                      <h3 className="text-base font-bold text-[var(--ink)] mt-0.5">{guard.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(guard.id, guard.draftingClause, guard.title)}
                      className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] bg-[#161618] hover:border-[var(--accent)] text-[11px] font-mono-code text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start"
                    >
                      {copiedId === guard.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[var(--accent)]" />
                      )}
                      <span>{copiedId === guard.id ? 'Copied Clause' : 'Copy Drafting Clause'}</span>
                    </button>
                  </div>

                  <p className="text-xs text-[var(--ink)] leading-relaxed">{guard.summary}</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {guard.cases.map((c) => (
                      <div
                        key={c.caseName}
                        className="rounded-[4px] border border-[var(--border)] bg-[#111113] p-3 space-y-1 text-xs"
                      >
                        <div className="font-semibold text-[var(--accent)]">
                          <em>{c.caseName}</em>
                        </div>
                        <div className="text-[10px] font-mono-code tabular-nums text-[var(--ink-muted)]">
                          {c.citation} ({c.year})
                        </div>
                        <p className="text-[11px] text-[var(--ink)]/90 leading-relaxed">{c.holding}</p>
                      </div>
                    ))}
                  </div>

                  <div className="text-[11px] text-[var(--ink-muted)] bg-[#111113] border-l-2 border-[var(--accent)] px-3 py-2 rounded-r-[4px]">
                    <strong className="text-[var(--ink)]">How courts apply this:</strong>{' '}
                    {guard.applicabilityNote}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Common Law Maxims */}
          <section className="rounded-lg border border-[var(--border)] bg-[#111113] p-5 space-y-4">
            <div className="border-b border-[var(--border)] pb-3">
              <div className="text-[10px] font-mono-code uppercase tracking-wider text-[var(--accent)]">
                Foundation 04 · Substantive Common Law
              </div>
              <h2 className="font-oswald text-xl font-bold uppercase text-[var(--ink)] flex items-center gap-2">
                <Scale className="w-5 h-5 text-[var(--accent)]" />
                <span>Core Common Law Maxims &amp; When to Invoke</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {COMMON_LAW_PRINCIPLES.map((m) => (
                <div
                  key={m.id}
                  className="rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] p-4 space-y-2"
                >
                  <div className="text-xs font-bold text-[var(--accent)]">{m.maxim}</div>
                  <p className="text-xs text-[var(--ink)] leading-relaxed">{m.plainEnglish}</p>
                  <div className="text-[11px] text-[var(--ink-muted)] pt-1 border-t border-[var(--border)]">
                    <strong className="text-[var(--ink)]">Use when:</strong> {m.whenToInvoke}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* =================================================================
          TAB 3: RIGHTS-FIRST DRAFTER
          ================================================================= */}
      {subTab === 'drafter' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Controls */}
          <section className="xl:col-span-5 rounded-lg border border-[var(--border)] bg-[#111113] p-5 space-y-4">
            <div className="border-b border-[var(--border)] pb-3">
              <h2 className="font-oswald text-lg font-bold uppercase text-[var(--ink)] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[var(--accent)]" />
                <span>Draft Parameters</span>
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Generates a verified notice anchored in the Declaration of Independence, U.S. Bill of Rights, your State Constitution, and Common Law.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="draft-state" className="text-[11px] font-mono-code text-[var(--ink-muted)]">
                  State (50)
                </label>
                <select
                  id="draft-state"
                  value={selectedState.code}
                  onChange={(e) => {
                    const found = ALL_STATE_CONSTITUTIONS.find((s) => s.code === e.target.value);
                    if (found) handleSelectState(found);
                  }}
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-2.5 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] cursor-pointer"
                >
                  {ALL_STATE_CONSTITUTIONS.map((s) => (
                    <option key={s.code} value={s.code} className="bg-[#161618]">
                      {formatStateLabel(s.name)} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="draft-county" className="text-[11px] font-mono-code text-[var(--ink-muted)]">
                  County / Parish / Borough ({stateCounties.length})
                </label>
                <select
                  id="draft-county"
                  value={selectedCounty}
                  onChange={(e) => setSelectedCounty(e.target.value)}
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-2.5 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] cursor-pointer"
                >
                  {stateCounties.map((c) => (
                    <option key={c} value={c} className="bg-[#161618]">
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="draft-party" className="text-[11px] font-mono-code text-[var(--ink-muted)]">
                  Your Name / Rights Holder
                </label>
                <input
                  id="draft-party"
                  type="text"
                  value={partyName}
                  onChange={(e) => setPartyName(e.target.value)}
                  placeholder="e.g., Jordan Taylor"
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="draft-counterparty" className="text-[11px] font-mono-code text-[var(--ink-muted)]">
                  Counterparty / Respondent
                </label>
                <input
                  id="draft-counterparty"
                  type="text"
                  value={counterparty}
                  onChange={(e) => setCounterparty(e.target.value)}
                  placeholder="e.g., Acme Property Group LLC"
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="draft-facts" className="text-[11px] font-mono-code text-[var(--ink-muted)]">
                Firsthand Statement of Facts
              </label>
              <textarea
                id="draft-facts"
                rows={4}
                value={factualSummary}
                onChange={(e) => setFactualSummary(e.target.value)}
                placeholder="State dated, verifiable facts using active verbs and objective amounts..."
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)] resize-y"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono-code">
                <span className="text-[var(--ink-muted)]">Bill of Rights Amendments Invoked</span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedAmendments(
                      selectedAmendments.length === 10
                        ? DEFAULT_AMENDMENTS
                        : BILL_OF_RIGHTS.map((a) => a.number)
                    )
                  }
                  className="text-[var(--accent)] hover:underline cursor-pointer"
                >
                  {selectedAmendments.length === 10 ? 'Reset Default' : 'Include All I–X'}
                </button>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {BILL_OF_RIGHTS.map((am) => {
                  const active = selectedAmendments.includes(am.number);
                  return (
                    <button
                      key={am.number}
                      type="button"
                      onClick={() => toggleAmendment(am.number)}
                      title={am.title}
                      className={`py-1.5 rounded-[4px] border text-xs font-mono-code font-bold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--accent)] text-[#0D0D0E] border-[var(--accent)]'
                          : 'bg-[#0D0D0E] text-[var(--ink-muted)] border-[var(--border)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {am.roman}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] p-3 text-[11px] text-[var(--ink-muted)] space-y-1">
              <div className="font-mono-code text-[var(--ink)] font-semibold">
                {selectedState.constitutionTitle}
              </div>
              <div>{selectedState.billOfRightsCitation}</div>
              <div>Procedure reference only: {selectedState.proceduralRulesName}</div>
              <div className="pt-1 text-[var(--accent)]">
                Auto-includes Section 5 case law: Face Your Accuser · No Harm, No Crime · Notice &amp; Hearing Before Jail.
              </div>
            </div>
          </section>

          {/* Live Preview & Actions */}
          <section className="xl:col-span-7 rounded-lg border border-[var(--border)] bg-[#111113] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div className="min-w-0">
                <h2 className="font-oswald text-lg font-bold uppercase text-[var(--ink)] truncate">
                  {draftTitle}
                </h2>
                <div className="text-[11px] font-mono-code text-[var(--ink-muted)]">
                  Declaration (1776) · Bill of Rights ({selectedAmendments.length} Amendments) · Common Law · {selectedState.code} Charter
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => copyText('full-draft', generatedDraft, 'Rights-First notice')}
                  className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] bg-[#161618] hover:border-[var(--accent)] text-[11px] font-mono-code text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {copiedId === 'full-draft' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[var(--accent)]" />
                  )}
                  <span>Copy</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadDraft}
                  className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] bg-[#161618] hover:border-[var(--accent)] text-[11px] font-mono-code text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-sky-400" />
                  <span>Download .txt</span>
                </button>
              </div>
            </div>

            <pre className="rounded-[4px] border border-[var(--border)] bg-[#0D0D0E] p-4 text-[11.5px] font-mono-code text-[var(--ink)] whitespace-pre-wrap leading-relaxed max-h-[520px] overflow-y-auto">
              {generatedDraft}
            </pre>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={handleSendToSyntaxBuilder}
                className="px-3.5 py-2 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Audit in Rights &amp; Syntax Builder</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenInProStudio(draftTitle, generatedDraft)}
                className="px-3.5 py-2 rounded-[4px] border border-[var(--border)] bg-[#161618] hover:border-[var(--accent)] text-xs font-mono-code font-semibold text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <FileEdit className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Open in Pro Studio</span>
              </button>
              <button
                type="button"
                onClick={handleSendToPleadingBuilder}
                className="px-3.5 py-2 rounded-[4px] border border-[var(--border)] bg-[#161618] hover:border-[var(--accent)] text-xs font-mono-code font-semibold text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Gavel className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Send to GR 14 Pleading Builder</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
