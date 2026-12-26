import React, { useState } from 'react';
import {
  Check,
  Download,
  FileText,
  FolderPlus,
  Plus,
  Scale,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CaseCategory,
  CaseMatter,
  CourtLevel,
  PartyRole,
} from '../types/legal';
import { WA_COUNTIES } from '../data/waLegalData';

interface OverviewTabProps {
  activeCase: CaseMatter;
  allCases: CaseMatter[];
  onSelectCase: (id: string) => void;
  onUpdateCase: (updated: CaseMatter) => void;
  onCreateCase: (newCase: CaseMatter) => void;
  onDeleteCase: (id: string) => void;
  onImportCases: (cases: CaseMatter[]) => void;
  onNavigateTab: (
    tab: 'overview' | 'deadlines' | 'pleadings' | 'forms' | 'exhibits'
  ) => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  activeCase,
  allCases,
  onSelectCase,
  onUpdateCase,
  onCreateCase,
  onDeleteCase,
  onImportCases,
  onNavigateTab,
}) => {
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newStepTitle, setNewStepTitle] = useState('');
  const [newStepRule, setNewStepRule] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newCounty, setNewCounty] = useState('King');
  const [newCourtLevel, setNewCourtLevel] =
    useState<CourtLevel>('Superior Court');
  const [newCategory, setNewCategory] =
    useState<CaseCategory>('Civil / Contract');
  const [newRole, setNewRole] = useState<PartyRole>('Plaintiff / Petitioner');
  const [newCause, setNewCause] = useState('');
  const [newPetitioner, setNewPetitioner] = useState('');
  const [newRespondent, setNewRespondent] = useState('');

  const completedSteps = activeCase.readiness.filter((s) => s.completed).length;
  const totalSteps = activeCase.readiness.length;
  const openDeadlines = activeCase.deadlines.filter(
    (d) => d.status !== 'Completed'
  ).length;
  const packetExhibits = activeCase.exhibits.filter(
    (e) => e.includedInPacket
  ).length;

  const toggleReadiness = (stepId: string) => {
    onUpdateCase({
      ...activeCase,
      readiness: activeCase.readiness.map((step) =>
        step.id === stepId ? { ...step, completed: !step.completed } : step
      ),
    });
  };

  const addCustomReadinessStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStepTitle.trim()) return;
    const nextIdx = activeCase.readiness.length + 1;
    onUpdateCase({
      ...activeCase,
      readiness: [
        ...activeCase.readiness,
        {
          id: `custom-${Date.now()}`,
          stage: `${String(nextIdx).padStart(2, '0')}. Custom Step`,
          title: newStepTitle.trim(),
          ruleCitation: newStepRule.trim() || 'Local Court Rule',
          guidance: 'Added to your case preparation checklist.',
          completed: false,
        },
      ],
    });
    setNewStepTitle('');
    setNewStepRule('');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created: CaseMatter = {
      id: `case-${Date.now()}`,
      title: newTitle.trim(),
      county: newCounty,
      courtLevel: newCourtLevel,
      caseCategory: newCategory,
      causeNumber: newCause.trim() || 'Unassigned (Pre-Filing)',
      department: `${newCounty} County ${newCourtLevel}`,
      partyRole: newRole,
      petitionerName: newPetitioner.trim() || 'Self-Represented Party (Pro Se)',
      respondentName: newRespondent.trim() || 'Opposing Party',
      opposingCounsel: 'Unknown / Unrepresented',
      filingCity: `${newCounty} County, WA`,
      nextHearingDate: '',
      readiness: [
        {
          id: `r-${Date.now()}-1`,
          stage: '01. Jurisdiction',
          title: `Confirm ${newCounty} County ${newCourtLevel} Venue`,
          ruleCitation: 'RCW 4.12 / GR 14',
          guidance: 'Verify county residency or transaction location and jurisdictional dollar limits.',
          completed: false,
        },
        {
          id: `r-${Date.now()}-2`,
          stage: '02. Filing Fee',
          title: 'Assess GR 34 Filing Fee Waiver Eligibility',
          ruleCitation: 'WA GR 34',
          guidance: 'Check 125% FPL or means-tested benefits before paying clerk filing fees.',
          completed: false,
        },
        {
          id: `r-${Date.now()}-3`,
          stage: '03. Service',
          title: 'Complete Proper Service & File Proof of Service',
          ruleCitation: 'WA CR 4 / CR 5',
          guidance: 'Initial service requires a non-party adult over 18; file signed declaration.',
          completed: false,
        },
      ],
      deadlines: [],
      exhibits: [],
      drafts: [],
      hearingOutline: {
        openingStatement: '',
        keyFacts: '',
        legalBasis: '',
        requestedRelief: '',
        checkedEtiquette: [],
      },
    };
    onCreateCase(created);
    setIsCreatingNew(false);
    setNewTitle('');
    setNewCause('');
    setNewPetitioner('');
    setNewRespondent('');
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(allCases, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wa-pro-se-cases-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].id && parsed[0].county) {
          onImportCases(parsed);
          setImportError(null);
        } else {
          setImportError('File does not match American Pro Se Builder case export format.');
        }
      } catch {
        setImportError('Could not read JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      {/* Matter Header & Switcher */}
      <section className="bg-white border border-[#E2E0D8] rounded-xl p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#5A6572]">
              <span>{activeCase.county} County</span>
              <span aria-hidden="true">·</span>
              <span>{activeCase.courtLevel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#141E28]">
                {activeCase.causeNumber}
              </span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight text-[#141E28]">
              {activeCase.title}
            </h1>
            <p className="text-sm text-[#4A5563] leading-relaxed">
              {activeCase.petitionerName} <span className="text-[#7B8694]">v.</span>{' '}
              {activeCase.respondentName} — Appearing as{' '}
              <span className="font-medium text-[#141E28]">{activeCase.partyRole}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <select
              aria-label="Switch active court matter"
              value={activeCase.id}
              onChange={(e) => onSelectCase(e.target.value)}
              className="h-10 px-3 text-sm bg-[#F8F7F4] border border-[#D7D4CA] rounded-lg text-[#141E28] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30 max-w-[260px] truncate"
            >
              {allCases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.county} — {c.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setIsEditingProfile((v) => !v)}
              className="h-10 px-4 text-sm font-medium border border-[#D7D4CA] rounded-lg bg-white text-[#141E28] hover:bg-[#F8F7F4] transition-colors whitespace-nowrap shrink-0"
            >
              {isEditingProfile ? 'Done Editing' : 'Edit Case Details'}
            </button>
            <button
              type="button"
              onClick={() => setIsCreatingNew((v) => !v)}
              className="h-10 px-4 text-sm font-medium rounded-lg bg-[#1B4D3E] text-white hover:bg-[#153D31] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-4 h-4" />
              <span>New Matter</span>
            </button>
          </div>
        </div>

        {/* 4-column summary strip separated by hairline divider */}
        <div className="mt-6 pt-6 border-t border-[#E2E0D8] grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-[#5A6572]">Readiness Progress</p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-[#141E28]">
              {completedSteps} / {totalSteps} steps
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6572]">Active Deadlines</p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-[#141E28]">
              {openDeadlines} open
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6572]">Hearing Packet Exhibits</p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-[#141E28]">
              {packetExhibits} prepared
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6572]">Next Scheduled Hearing</p>
            <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-[#141E28]">
              {activeCase.nextHearingDate || 'Not Set'}
            </p>
          </div>
        </div>

        {/* Inline Edit Case Form */}
        {isEditingProfile && (
          <div className="mt-6 pt-6 border-t border-[#E2E0D8] grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A5563] mb-1">
                Matter Title
              </label>
              <input
                type="text"
                value={activeCase.title}
                onChange={(e) =>
                  onUpdateCase({ ...activeCase, title: e.target.value })
                }
                className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5563] mb-1">
                Washington County
              </label>
              <select
                value={activeCase.county}
                onChange={(e) =>
                  onUpdateCase({ ...activeCase, county: e.target.value })
                }
                className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
              >
                {WA_COUNTIES.map((c) => (
                  <option key={c} value={c}>
                    {c} County
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5563] mb-1">
                Court Level
              </label>
              <select
                value={activeCase.courtLevel}
                onChange={(e) =>
                  onUpdateCase({
                    ...activeCase,
                    courtLevel: e.target.value as CourtLevel,
                  })
                }
                className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
              >
                <option value="Superior Court">Superior Court</option>
                <option value="District Court">District Court</option>
                <option value="Small Claims">Small Claims</option>
                <option value="Municipal Court">Municipal Court</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5563] mb-1">
                Cause / Case Number
              </label>
              <input
                type="text"
                value={activeCase.causeNumber}
                onChange={(e) =>
                  onUpdateCase({ ...activeCase, causeNumber: e.target.value })
                }
                className="w-full h-10 px-3 text-sm font-mono border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5563] mb-1">
                Plaintiff / Petitioner Name
              </label>
              <input
                type="text"
                value={activeCase.petitionerName}
                onChange={(e) =>
                  onUpdateCase({ ...activeCase, petitionerName: e.target.value })
                }
                className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5563] mb-1">
                Defendant / Respondent Name
              </label>
              <input
                type="text"
                value={activeCase.respondentName}
                onChange={(e) =>
                  onUpdateCase({ ...activeCase, respondentName: e.target.value })
                }
                className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5563] mb-1">
                Your Role
              </label>
              <select
                value={activeCase.partyRole}
                onChange={(e) =>
                  onUpdateCase({
                    ...activeCase,
                    partyRole: e.target.value as PartyRole,
                  })
                }
                className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
              >
                <option value="Plaintiff / Petitioner">
                  Plaintiff / Petitioner
                </option>
                <option value="Defendant / Respondent">
                  Defendant / Respondent
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5563] mb-1">
                Department / Courtroom
              </label>
              <input
                type="text"
                value={activeCase.department}
                onChange={(e) =>
                  onUpdateCase({ ...activeCase, department: e.target.value })
                }
                className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5563] mb-1">
                Next Hearing Date
              </label>
              <input
                type="date"
                value={activeCase.nextHearingDate}
                onChange={(e) =>
                  onUpdateCase({ ...activeCase, nextHearingDate: e.target.value })
                }
                className="w-full h-10 px-3 text-sm font-mono border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
              />
            </div>
            {allCases.length > 1 && (
              <div className="md:col-span-3 flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => onDeleteCase(activeCase.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C] hover:underline whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Current Matter</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Create New Matter Drawer */}
        {isCreatingNew && (
          <form
            onSubmit={handleCreateSubmit}
            className="mt-6 pt-6 border-t border-[#E2E0D8] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#141E28]">
                Start a New Washington Court Matter
              </h2>
              <button
                type="button"
                onClick={() => setIsCreatingNew(false)}
                className="text-xs font-medium text-[#5A6572] hover:text-[#141E28]"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4A5563] mb-1">
                  Matter Title *
                </label>
                <input
                  required
                  type="text"
                  placeholder="e.g., Unlawful Detainer Defense"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A5563] mb-1">
                  County
                </label>
                <select
                  value={newCounty}
                  onChange={(e) => setNewCounty(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
                >
                  {WA_COUNTIES.map((c) => (
                    <option key={c} value={c}>
                      {c} County
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A5563] mb-1">
                  Court Level
                </label>
                <select
                  value={newCourtLevel}
                  onChange={(e) =>
                    setNewCourtLevel(e.target.value as CourtLevel)
                  }
                  className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
                >
                  <option value="Superior Court">Superior Court</option>
                  <option value="District Court">District Court</option>
                  <option value="Small Claims">Small Claims</option>
                  <option value="Municipal Court">Municipal Court</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A5563] mb-1">
                  Case Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) =>
                    setNewCategory(e.target.value as CaseCategory)
                  }
                  className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
                >
                  <option value="Civil / Contract">Civil / Contract</option>
                  <option value="Housing / Landlord-Tenant">
                    Housing / Landlord-Tenant
                  </option>
                  <option value="Small Claims (≤ $10,000)">
                    Small Claims (≤ $10,000)
                  </option>
                  <option value="Family Law">Family Law</option>
                  <option value="Protection Order">Protection Order</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A5563] mb-1">
                  Your Role
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as PartyRole)}
                  className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
                >
                  <option value="Plaintiff / Petitioner">
                    Plaintiff / Petitioner
                  </option>
                  <option value="Defendant / Respondent">
                    Defendant / Respondent
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A5563] mb-1">
                  Cause Number (if assigned)
                </label>
                <input
                  type="text"
                  placeholder="26-2-XXXXX-XX"
                  value={newCause}
                  onChange={(e) => setNewCause(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A5563] mb-1">
                  Plaintiff / Petitioner
                </label>
                <input
                  type="text"
                  placeholder="Full legal name"
                  value={newPetitioner}
                  onChange={(e) => setNewPetitioner(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A5563] mb-1">
                  Defendant / Respondent
                </label>
                <input
                  type="text"
                  placeholder="Opposing party name"
                  value={newRespondent}
                  onChange={(e) => setNewRespondent(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full h-10 px-4 text-sm font-medium rounded-lg bg-[#1B4D3E] text-white hover:bg-[#153D31] transition-colors whitespace-nowrap"
                >
                  Create Case Workspace
                </button>
              </div>
            </div>
          </form>
        )}
      </section>

      {/* Main 2-column grid: Readiness Checklist + Quick Tools & Data Backup */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 8 cols: Guided Pro Se Procedural Checklist */}
        <section className="lg:col-span-8 bg-white border border-[#E2E0D8] rounded-xl p-6 lg:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-5 border-b border-[#E2E0D8]">
            <div>
              <h2 className="text-xl font-semibold text-[#141E28]">
                Washington Pro Se Procedural Roadmap
              </h2>
              <p className="text-sm text-[#5A6572] mt-1">
                Track statutory filing, service, and GR 31 redaction steps for{' '}
                {activeCase.county} County {activeCase.courtLevel}.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#1B4D3E] font-medium shrink-0">
              {Math.round((completedSteps / Math.max(totalSteps, 1)) * 100)}% Complete
            </span>
          </div>

          <ul className="divide-y divide-[#ECEAE4] mt-2">
            {activeCase.readiness.map((item) => (
              <li
                key={item.id}
                className="py-4 flex items-start gap-4 group"
              >
                <button
                  type="button"
                  onClick={() => toggleReadiness(item.id)}
                  aria-label={`Mark ${item.title} as ${item.completed ? 'incomplete' : 'complete'}`}
                  className={`mt-0.5 w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    item.completed
                      ? 'bg-[#1B4D3E] border-[#1B4D3E] text-white'
                      : 'bg-white border-[#C8C4B8] hover:border-[#1B4D3E]'
                  }`}
                >
                  {item.completed && <Check className="w-3.5 h-3.5" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6572]">
                    <span className="font-medium text-[#141E28]">
                      {item.stage}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#1B4D3E]">
                      {item.ruleCitation}
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-sm font-medium ${
                      item.completed
                        ? 'line-through text-[#7B8694]'
                        : 'text-[#141E28]'
                    }`}
                  >
                    {item.title}
                  </p>
                  <p className="mt-1 text-sm text-[#4A5563] leading-relaxed">
                    {item.guidance}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <form
            onSubmit={addCustomReadinessStep}
            className="mt-6 pt-5 border-t border-[#E2E0D8] flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              placeholder="Add custom procedural step (e.g., Deliver working copies to Judge)"
              value={newStepTitle}
              onChange={(e) => setNewStepTitle(e.target.value)}
              className="flex-1 h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
            />
            <input
              type="text"
              placeholder="RCW / Rule (optional)"
              value={newStepRule}
              onChange={(e) => setNewStepRule(e.target.value)}
              className="sm:w-44 h-10 px-3 text-sm font-mono border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
            />
            <button
              type="submit"
              className="h-10 px-4 text-sm font-medium rounded-lg border border-[#1B4D3E] text-[#1B4D3E] hover:bg-[#1B4D3E]/5 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Step</span>
            </button>
          </form>
        </section>

        {/* Right 4 cols: Direct Workspace Actions & Local Case Backup */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#E2E0D8] rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#141E28]">
              Next Recommended Actions
            </h3>
            <div className="divide-y divide-[#ECEAE4]">
              <button
                type="button"
                onClick={() => onNavigateTab('deadlines')}
                className="w-full py-3 text-left flex items-start gap-3 hover:bg-[#F8F7F4] -mx-2 px-2 rounded-lg transition-colors"
              >
                <Scale className="w-4 h-4 text-[#1B4D3E] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-[#141E28]">
                    Calculate CR 6 Filing Deadlines
                  </p>
                  <p className="text-xs text-[#5A6572] mt-0.5">
                    Compute response dates excluding WA state holidays.
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('pleadings')}
                className="w-full py-3 text-left flex items-start gap-3 hover:bg-[#F8F7F4] -mx-2 px-2 rounded-lg transition-colors"
              >
                <FileText className="w-4 h-4 text-[#1B4D3E] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-[#141E28]">
                    Draft GR 14 Court Pleading
                  </p>
                  <p className="text-xs text-[#5A6572] mt-0.5">
                    Generate 28-line numbered caption paper ready to print.
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('forms')}
                className="w-full py-3 text-left flex items-start gap-3 hover:bg-[#F8F7F4] -mx-2 px-2 rounded-lg transition-colors"
              >
                <Scale className="w-4 h-4 text-[#1B4D3E] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-[#141E28]">
                    Check GR 34 Fee Waiver Eligibility
                  </p>
                  <p className="text-xs text-[#5A6572] mt-0.5">
                    Compare household income against 125% federal poverty guidelines.
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#E2E0D8] rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-[#141E28]">
                Local Privacy & Case Backup
              </h3>
              <p className="text-xs text-[#5A6572] mt-1 leading-relaxed">
                All case notes, exhibits, and drafts stay stored locally in your
                browser. Export a JSON copy before switching devices.
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleExportBackup}
                className="h-10 px-4 text-sm font-medium rounded-lg border border-[#D7D4CA] bg-[#F8F7F4] text-[#141E28] hover:bg-[#ECEAE2] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Export All Cases (.JSON)</span>
              </button>
              <label className="h-10 px-4 text-sm font-medium rounded-lg border border-[#D7D4CA] bg-white text-[#141E28] hover:bg-[#F8F7F4] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap">
                <Upload className="w-4 h-4" />
                <span>Restore Backup (.JSON)</span>
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleImportBackup}
                  className="sr-only"
                />
              </label>
              {importError && (
                <p className="text-xs text-[#B91C1C]">{importError}</p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
