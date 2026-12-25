import React, { useState, useMemo, useEffect } from 'react';
import {
  Briefcase,
  CheckSquare,
  Calendar,
  Users,
  Clock,
  MessageSquare,
  MapPin,
  Plus,
  Search,
  Trash2,
  FileText,
  Scale,
  UploadCloud,
  Send,
  Play,
  Square,
  ExternalLink,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  UnifiedWorkspaceState,
  PracticeSection,
  ClioMatter,
  ClioTask,
  ClioCalendarEvent,
  ClioContact,
  ClioActivityEntry,
  ClioCommunication,
} from '../types/workspaceState';
import { JURISDICTIONS, JurisdictionRecord, JurisdictionTier } from '../data/jurisdictionsData';
import { CaseCaption } from '../pleading';

interface PracticeManageViewProps {
  activeSection: PracticeSection;
  onChangeSection: (section: PracticeSection) => void;
  workspace: UnifiedWorkspaceState;
  onUpdateWorkspace: (next: UnifiedWorkspaceState) => void;
  activeJurisdiction: JurisdictionRecord;
  onSelectActiveJurisdiction: (jurisdiction: JurisdictionRecord) => void;
  triggerCreateToken: number;
  onOpenMatterInForms: (caption: CaseCaption) => void;
  onOpenAppeals: () => void;
  onOpenDeadlineCalculator: () => void;
  onOpenEFile: () => void;
  onOpenServe: () => void;
  onNotify: (msg: string) => void;
  timerRunning: boolean;
  timerSeconds: number;
  onToggleTimer: () => void;
  onLogTimerToActivities: (matterId: string, description: string) => void;
}

const formatDuration = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const PracticeManageView: React.FC<PracticeManageViewProps> = ({
  activeSection,
  onChangeSection,
  workspace,
  onUpdateWorkspace,
  activeJurisdiction,
  onSelectActiveJurisdiction,
  triggerCreateToken,
  onOpenMatterInForms,
  onOpenAppeals,
  onOpenDeadlineCalculator,
  onOpenEFile,
  onOpenServe,
  onNotify,
  timerRunning,
  timerSeconds,
  onToggleTimer,
  onLogTimerToActivities,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Matter form
  const [mTitle, setMTitle] = useState('');
  const [mClient, setMClient] = useState('');
  const [mOpposing, setMOpposing] = useState('');
  const [mCause, setMCause] = useState('');
  const [mArea, setMArea] = useState('Civil Litigation');
  const [mJurisdictionId, setMJurisdictionId] = useState(activeJurisdiction.id);
  const [mDeadline, setMDeadline] = useState('');
  const [mNotes, setMNotes] = useState('');

  // Task form
  const [tTitle, setTTitle] = useState('');
  const [tMatterId, setTMatterId] = useState(workspace.matters[0]?.id || '');
  const [tDueDate, setTDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [tPriority, setTPriority] = useState<'High' | 'Normal' | 'Low'>('High');
  const [tRule, setTRule] = useState('CR 6 / Local Rule');

  // Calendar Event form
  const [evTitle, setEvTitle] = useState('');
  const [evDate, setEvDate] = useState(new Date().toISOString().split('T')[0]);
  const [evTime, setEvTime] = useState('09:00 AM');
  const [evMatterId, setEvMatterId] = useState(workspace.matters[0]?.id || '');
  const [evCategory, setEvCategory] = useState<ClioCalendarEvent['category']>('Hearing');
  const [evLocation, setEvLocation] = useState(activeJurisdiction.clerkAddress);

  // Contact form
  const [cName, setCName] = useState('');
  const [cRole, setCRole] = useState<ClioContact['role']>('Opposing Counsel');
  const [cOrg, setCOrg] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cAddress, setCAddress] = useState('');

  // Activity / Fee form
  const [aType, setAType] = useState<'Time' | 'Court Fee / Expense'>('Court Fee / Expense');
  const [aMatterId, setAMatterId] = useState(workspace.matters[0]?.id || '');
  const [aDesc, setADesc] = useState('');
  const [aMinutes, setAMinutes] = useState('30');
  const [aAmount, setAAmount] = useState('240');
  const [aStatus, setAStatus] = useState<ClioActivityEntry['status']>('Paid');
  const [timerLogDesc, setTimerLogDesc] = useState('Pleading research and GR 14 formatting');

  // Communication form
  const [cmDirection, setCmDirection] = useState<ClioCommunication['direction']>('Outgoing');
  const [cmChannel, setCmChannel] = useState<ClioCommunication['channel']>('Certified Mail (CR 5)');
  const [cmContact, setCmContact] = useState('');
  const [cmMatterId, setCmMatterId] = useState(workspace.matters[0]?.id || '');
  const [cmSubject, setCmSubject] = useState('');
  const [cmSummary, setCmSummary] = useState('');

  // Jurisdiction filter
  const [jurisdictionTier, setJurisdictionTier] = useState<'All' | JurisdictionTier>('All');

  useEffect(() => {
    if (triggerCreateToken > 0 && activeSection !== 'jurisdictions') {
      setShowCreateForm(true);
    }
  }, [triggerCreateToken, activeSection]);

  useEffect(() => {
    setMJurisdictionId(activeJurisdiction.id);
  }, [activeJurisdiction.id]);

  const q = searchQuery.trim().toLowerCase();

  const filteredMatters = useMemo(
    () =>
      workspace.matters.filter(
        (m) =>
          !q ||
          m.title.toLowerCase().includes(q) ||
          m.matterNumber.toLowerCase().includes(q) ||
          m.causeNumber.toLowerCase().includes(q) ||
          m.jurisdictionName.toLowerCase().includes(q)
      ),
    [workspace.matters, q]
  );

  const filteredTasks = useMemo(
    () =>
      workspace.tasks.filter(
        (t) =>
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.matterLabel.toLowerCase().includes(q) ||
          t.ruleCitation.toLowerCase().includes(q)
      ),
    [workspace.tasks, q]
  );

  const filteredEvents = useMemo(
    () =>
      workspace.events.filter(
        (ev) =>
          !q ||
          ev.title.toLowerCase().includes(q) ||
          ev.matterLabel.toLowerCase().includes(q) ||
          ev.location.toLowerCase().includes(q)
      ),
    [workspace.events, q]
  );

  const filteredContacts = useMemo(
    () =>
      workspace.contacts.filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.organization.toLowerCase().includes(q) ||
          c.role.toLowerCase().includes(q) ||
          c.jurisdictionName.toLowerCase().includes(q)
      ),
    [workspace.contacts, q]
  );

  const filteredActivities = useMemo(
    () =>
      workspace.activities.filter(
        (a) => !q || a.description.toLowerCase().includes(q) || a.matterLabel.toLowerCase().includes(q)
      ),
    [workspace.activities, q]
  );

  const filteredComms = useMemo(
    () =>
      workspace.communications.filter(
        (c) =>
          !q ||
          c.subject.toLowerCase().includes(q) ||
          c.contactName.toLowerCase().includes(q) ||
          c.summary.toLowerCase().includes(q)
      ),
    [workspace.communications, q]
  );

  const filteredJurisdictions = useMemo(
    () =>
      JURISDICTIONS.filter((j) => {
        if (jurisdictionTier !== 'All' && j.tier !== jurisdictionTier) return false;
        if (!q) return true;
        return (
          j.name.toLowerCase().includes(q) ||
          j.shortName.toLowerCase().includes(q) ||
          j.localRulesCode.toLowerCase().includes(q) ||
          j.notes.toLowerCase().includes(q)
        );
      }),
    [jurisdictionTier, q]
  );

  const getMatterLabel = (id: string) => {
    const m = workspace.matters.find((x) => x.id === id);
    return m ? `${m.matterNumber} · ${m.title.slice(0, 32)}` : activeJurisdiction.shortName;
  };

  // Handlers
  const handleAddMatter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim()) return;
    const jur = JURISDICTIONS.find((j) => j.id === mJurisdictionId) || activeJurisdiction;
    const nextNum = `WA-2026-${String(workspace.matters.length + 1).padStart(3, '0')}`;
    const newMatter: ClioMatter = {
      id: `m-${Date.now()}`,
      matterNumber: nextNum,
      title: mTitle.trim(),
      clientName: mClient.trim() || 'Pro Se Litigant',
      opposingParty: mOpposing.trim() || 'Opposing Party',
      causeNumber: mCause.trim() || 'Pending Filing',
      practiceArea: mArea.trim() || 'Civil Litigation',
      jurisdictionId: jur.id,
      jurisdictionName: jur.shortName,
      courtLevel: jur.courtLevel,
      status: 'Open',
      openedDate: new Date().toISOString().split('T')[0],
      nextDeadline: mDeadline,
      notes: mNotes.trim(),
    };
    onUpdateWorkspace({ ...workspace, matters: [newMatter, ...workspace.matters] });
    setMTitle('');
    setMOpposing('');
    setMCause('');
    setMDeadline('');
    setMNotes('');
    setShowCreateForm(false);
    onNotify(`Created Matter ${nextNum}`);
  };

  const handleCycleMatterStatus = (matter: ClioMatter) => {
    const order: ClioMatter['status'][] = ['Open', 'Pending Filing', 'In Appeal', 'Closed'];
    const next = order[(order.indexOf(matter.status) + 1) % order.length];
    onUpdateWorkspace({
      ...workspace,
      matters: workspace.matters.map((m) => (m.id === matter.id ? { ...m, status: next } : m)),
    });
    onNotify(`${matter.matterNumber} status updated to ${next}`);
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tTitle.trim()) return;
    const task: ClioTask = {
      id: `t-${Date.now()}`,
      title: tTitle.trim(),
      matterId: tMatterId,
      matterLabel: getMatterLabel(tMatterId),
      dueDate: tDueDate,
      priority: tPriority,
      status: 'Pending',
      ruleCitation: tRule.trim() || 'CR 6',
    };
    onUpdateWorkspace({ ...workspace, tasks: [task, ...workspace.tasks] });
    setTTitle('');
    setShowCreateForm(false);
    onNotify('Added filing task');
  };

  const handleToggleTaskStatus = (task: ClioTask) => {
    const next: ClioTask['status'] =
      task.status === 'Pending' ? 'In Progress' : task.status === 'In Progress' ? 'Completed' : 'Pending';
    onUpdateWorkspace({
      ...workspace,
      tasks: workspace.tasks.map((t) => (t.id === task.id ? { ...t, status: next } : t)),
    });
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    const ev: ClioCalendarEvent = {
      id: `ev-${Date.now()}`,
      title: evTitle.trim(),
      date: evDate,
      time: evTime,
      matterId: evMatterId,
      matterLabel: getMatterLabel(evMatterId),
      jurisdictionName: activeJurisdiction.shortName,
      category: evCategory,
      location: evLocation.trim() || activeJurisdiction.shortName,
    };
    onUpdateWorkspace({ ...workspace, events: [ev, ...workspace.events] });
    setEvTitle('');
    setShowCreateForm(false);
    onNotify('Added court calendar deadline');
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    const contact: ClioContact = {
      id: `c-${Date.now()}`,
      name: cName.trim(),
      role: cRole,
      organization: cOrg.trim(),
      email: cEmail.trim(),
      phone: cPhone.trim(),
      address: cAddress.trim(),
      jurisdictionName: activeJurisdiction.shortName,
    };
    onUpdateWorkspace({ ...workspace, contacts: [contact, ...workspace.contacts] });
    setCName('');
    setCOrg('');
    setCEmail('');
    setCPhone('');
    setCAddress('');
    setShowCreateForm(false);
    onNotify(`Added contact: ${contact.name}`);
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aDesc.trim()) return;
    const entry: ClioActivityEntry = {
      id: `a-${Date.now()}`,
      type: aType,
      date: new Date().toISOString().split('T')[0],
      matterId: aMatterId,
      matterLabel: getMatterLabel(aMatterId),
      description: aDesc.trim(),
      durationMinutes: aType === 'Time' ? Number(aMinutes) || 0 : 0,
      amount: aType === 'Court Fee / Expense' ? Number(aAmount) || 0 : 0,
      status: aStatus,
    };
    onUpdateWorkspace({ ...workspace, activities: [entry, ...workspace.activities] });
    setADesc('');
    setShowCreateForm(false);
    onNotify('Logged entry to Time & Fees ledger');
  };

  const handleAddCommunication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmSubject.trim()) return;
    const comm: ClioCommunication = {
      id: `cm-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      direction: cmDirection,
      channel: cmChannel,
      contactName: cmContact.trim() || 'Court / Opposing Party',
      matterLabel: getMatterLabel(cmMatterId),
      subject: cmSubject.trim(),
      summary: cmSummary.trim(),
    };
    onUpdateWorkspace({ ...workspace, communications: [comm, ...workspace.communications] });
    setCmSubject('');
    setCmSummary('');
    setShowCreateForm(false);
    onNotify('Recorded communication / service log');
  };

  const totalMinutes = workspace.activities.reduce((sum, a) => sum + a.durationMinutes, 0);
  const totalPaidFees = workspace.activities
    .filter((a) => a.status === 'Paid')
    .reduce((sum, a) => sum + a.amount, 0);
  const totalWaivedFees = workspace.activities
    .filter((a) => a.status === 'Waived (GR 34)')
    .reduce((sum, a) => sum + a.amount, 0);

  const tabs: Array<{ id: PracticeSection; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'matters', label: 'Matters', icon: <Briefcase className="w-3.5 h-3.5" />, count: workspace.matters.length },
    { id: 'contacts', label: 'Contacts', icon: <Users className="w-3.5 h-3.5" />, count: workspace.contacts.length },
    { id: 'tasks', label: 'Tasks', icon: <CheckSquare className="w-3.5 h-3.5" />, count: workspace.tasks.filter((t) => t.status !== 'Completed').length },
    { id: 'calendar', label: 'Calendar', icon: <Calendar className="w-3.5 h-3.5" />, count: workspace.events.length },
    { id: 'activities', label: 'Time & Fees', icon: <Clock className="w-3.5 h-3.5" /> },
    { id: 'communications', label: 'Communications', icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { id: 'jurisdictions', label: 'Jurisdictions', icon: <MapPin className="w-3.5 h-3.5" />, count: JURISDICTIONS.length },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Header + Segmented Tabs */}
      <div className="space-y-4 border-b border-[var(--border)] pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-mono-code text-[var(--accent)]">
              Practice Management · {activeJurisdiction.shortName} ({activeJurisdiction.localRulesCode})
            </div>
            <h2 className="font-oswald text-2xl font-bold text-[var(--ink)] mt-0.5">
              {tabs.find((t) => t.id === activeSection)?.label || 'Practice Workspace'}
            </h2>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {activeSection === 'calendar' && (
              <button
                type="button"
                onClick={onOpenDeadlineCalculator}
                className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] cursor-pointer whitespace-nowrap"
              >
                CR 6 Calculator
              </button>
            )}
            {activeSection === 'communications' && (
              <button
                type="button"
                onClick={onOpenServe}
                className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Serve Wizard</span>
              </button>
            )}
            {activeSection !== 'jurisdictions' && (
              <button
                type="button"
                onClick={() => setShowCreateForm((prev) => !prev)}
                className="px-3.5 py-1.5 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {showCreateForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{showCreateForm ? 'Close' : `Add ${activeSection === 'activities' ? 'Entry' : activeSection.slice(0, -1).replace(/^./, (c) => c.toUpperCase())}`}</span>
              </button>
            )}
          </div>
        </div>

        {/* Sub-tab Strip */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onChangeSection(tab.id);
                  setShowCreateForm(false);
                }}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-mono-code flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[var(--accent)] text-[#0D0D0E] font-bold'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.05]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className={`tabular-nums text-[11px] ${isActive ? 'text-[#0D0D0E]/80' : 'text-[var(--ink-muted)]'}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${activeSection}...`}
            className="w-full bg-[#161618] border border-[var(--border)] rounded-[4px] pl-8 pr-3 py-2 text-xs font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        {activeSection === 'jurisdictions' && (
          <div className="flex items-center gap-1 flex-wrap">
            {(['All', 'WA County Courts', 'WA Appellate', 'Federal (WA & 9th Cir.)', 'Commercial & Corporate'] as const).map(
              (tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setJurisdictionTier(tier)}
                  className={`px-2.5 py-1.5 rounded-[4px] text-[11px] font-mono-code transition-colors cursor-pointer whitespace-nowrap ${
                    jurisdictionTier === tier
                      ? 'bg-[var(--accent)] text-[#0D0D0E] font-bold'
                      : 'bg-[#161618] border border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {tier}
                </button>
              )
            )}
          </div>
        )}
      </div>

      {/* =====================================================================
          MATTERS
          ===================================================================== */}
      {activeSection === 'matters' && (
        <div className="space-y-4">
          {showCreateForm && (
            <form onSubmit={handleAddMatter} className="bg-[#161618] border border-[var(--accent)]/40 rounded-[4px] p-5 space-y-4 text-xs">
              <div className="text-sm font-bold text-[var(--ink)]">Create New Legal Matter</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Matter Title *</label>
                  <input required value={mTitle} onChange={(e) => setMTitle(e.target.value)} placeholder="e.g. Smith v. Apex Construction" className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
                </div>
                <div>
                  <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Client / Movant</label>
                  <input value={mClient} onChange={(e) => setMClient(e.target.value)} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
                </div>
                <div>
                  <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Opposing Party</label>
                  <input value={mOpposing} onChange={(e) => setMOpposing(e.target.value)} placeholder="Defendant / Respondent" className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
                </div>
                <div>
                  <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Cause / Docket Number</label>
                  <input value={mCause} onChange={(e) => setMCause(e.target.value)} placeholder="e.g. 26-2-04182-7 SEA" className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] font-mono-code" />
                </div>
                <div>
                  <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Jurisdiction</label>
                  <select value={mJurisdictionId} onChange={(e) => setMJurisdictionId(e.target.value)} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] cursor-pointer">
                    {JURISDICTIONS.map((j) => (
                      <option key={j.id} value={j.id} className="bg-[#161618]">{j.shortName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Next Key Deadline</label>
                  <input type="date" value={mDeadline} onChange={(e) => setMDeadline(e.target.value)} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] font-mono-code" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Practice Area</label>
                  <input value={mArea} onChange={(e) => setMArea(e.target.value)} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
                </div>
                <div>
                  <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Notes</label>
                  <input value={mNotes} onChange={(e) => setMNotes(e.target.value)} placeholder="Venue notes, service requirements..." className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCreateForm(false)} className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] text-[var(--ink-muted)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-1.5 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] font-mono-code font-bold cursor-pointer">Save Matter</button>
              </div>
            </form>
          )}

          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[#161618]">
            {filteredMatters.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--ink-muted)]">No matters found. Create a new matter above.</div>
            ) : (
              filteredMatters.map((m) => (
                <div key={m.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-white/[0.02]">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-code text-xs text-[var(--accent)] tabular-nums">{m.matterNumber}</span>
                      <span className="text-[var(--ink-muted)]" aria-hidden="true">·</span>
                      <span className="text-sm font-semibold text-[var(--ink)]">{m.title}</span>
                    </div>
                    <div className="text-xs text-[var(--ink-muted)] flex flex-wrap items-center gap-2">
                      <span>{m.jurisdictionName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-code tabular-nums">Cause {m.causeNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span>{m.practiceArea}</span>
                      {m.nextDeadline && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-code tabular-nums text-[var(--ink)]">Next: {m.nextDeadline}</span>
                        </>
                      )}
                    </div>
                    {m.notes && <p className="text-xs text-[var(--ink-muted)]">{m.notes}</p>}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCycleMatterStatus(m)}
                      className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] cursor-pointer whitespace-nowrap"
                      title="Click to cycle matter status"
                    >
                      {m.status}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenMatterInForms({
                          countyName: m.jurisdictionName.replace(/, WA$/, ''),
                          actionType: 'other',
                          petitionerName: m.clientName,
                          respondentName: m.opposingParty,
                          causeNumber: m.causeNumber,
                          documentTitle: '',
                          declarantName: m.clientName,
                          signedAtCity: 'Seattle',
                          signedAtState: m.jurisdictionId === 'de-commercial' ? 'Delaware' : 'Washington',
                        })
                      }
                      className="px-2.5 py-1.5 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Draft Pleading</span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenAppeals}
                      className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink-muted)] hover:text-[var(--ink)] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Scale className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>Appeals</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateWorkspace({ ...workspace, matters: workspace.matters.filter((x) => x.id !== m.id) });
                        onNotify(`Deleted matter ${m.matterNumber}`);
                      }}
                      className="p-1.5 rounded-[4px] text-[var(--ink-muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                      aria-label={`Delete ${m.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          CONTACTS
          ===================================================================== */}
      {activeSection === 'contacts' && (
        <div className="space-y-4">
          {showCreateForm && (
            <form onSubmit={handleAddContact} className="bg-[#161618] border border-[var(--accent)]/40 rounded-[4px] p-5 space-y-4 text-xs">
              <div className="text-sm font-bold text-[var(--ink)]">Add Party, Clerk, Counsel, or Judicial Contact</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input required value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Full Name *" className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
                <select value={cRole} onChange={(e) => setCRole(e.target.value as ClioContact['role'])} className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] cursor-pointer">
                  <option value="Litigant / Client">Litigant / Client</option>
                  <option value="Opposing Party">Opposing Party</option>
                  <option value="Opposing Counsel">Opposing Counsel</option>
                  <option value="Court Clerk">Court Clerk</option>
                  <option value="Judicial Officer">Judicial Officer</option>
                  <option value="Witness / Process Server">Witness / Process Server</option>
                </select>
                <input value={cOrg} onChange={(e) => setCOrg(e.target.value)} placeholder="Organization / Court" className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
                <input value={cEmail} onChange={(e) => setCEmail(e.target.value)} placeholder="Email address" className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
                <input value={cPhone} onChange={(e) => setCPhone(e.target.value)} placeholder="Phone number" className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
                <input value={cAddress} onChange={(e) => setCAddress(e.target.value)} placeholder="Service / Mailing Address" className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCreateForm(false)} className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] text-[var(--ink-muted)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-1.5 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] font-mono-code font-bold cursor-pointer">Save Contact</button>
              </div>
            </form>
          )}

          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[#161618]">
            {filteredContacts.map((c) => (
              <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02]">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--ink)]">{c.name}</span>
                    <span className="text-[var(--ink-muted)]" aria-hidden="true">·</span>
                    <span className="text-xs font-mono-code text-[var(--accent)]">{c.role}</span>
                  </div>
                  <div className="text-xs text-[var(--ink-muted)] flex flex-wrap items-center gap-2">
                    {c.organization && <span>{c.organization}</span>}
                    {c.email && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{c.email}</span>
                      </>
                    )}
                    {c.phone && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-code tabular-nums">{c.phone}</span>
                      </>
                    )}
                  </div>
                  {c.address && <div className="text-xs text-[var(--ink-muted)]">{c.address}</div>}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateWorkspace({ ...workspace, contacts: workspace.contacts.filter((x) => x.id !== c.id) });
                    onNotify(`Removed contact ${c.name}`);
                  }}
                  className="p-1.5 rounded-[4px] text-[var(--ink-muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer self-start sm:self-center"
                  aria-label={`Delete ${c.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          TASKS
          ===================================================================== */}
      {activeSection === 'tasks' && (
        <div className="space-y-4">
          {showCreateForm && (
            <form onSubmit={handleAddTask} className="bg-[#161618] border border-[var(--accent)]/40 rounded-[4px] p-5 space-y-3 text-xs">
              <div className="text-sm font-bold text-[var(--ink)]">Add Procedural Filing Task</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input required value={tTitle} onChange={(e) => setTTitle(e.target.value)} placeholder="Task description *" className="sm:col-span-2 bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
                <select value={tMatterId} onChange={(e) => setTMatterId(e.target.value)} className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] cursor-pointer">
                  <option value="">General Workspace</option>
                  {workspace.matters.map((m) => (
                    <option key={m.id} value={m.id}>{m.matterNumber} · {m.title.slice(0, 26)}</option>
                  ))}
                </select>
                <input type="date" value={tDueDate} onChange={(e) => setTDueDate(e.target.value)} className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] font-mono-code" />
                <select value={tPriority} onChange={(e) => setTPriority(e.target.value as ClioTask['priority'])} className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] cursor-pointer">
                  <option value="High">High Priority</option>
                  <option value="Normal">Normal Priority</option>
                  <option value="Low">Low Priority</option>
                </select>
                <input value={tRule} onChange={(e) => setTRule(e.target.value)} placeholder="Rule citation (e.g. RAP 9.2)" className="sm:col-span-3 bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] font-mono-code" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCreateForm(false)} className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] text-[var(--ink-muted)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-1.5 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] font-mono-code font-bold cursor-pointer">Save Task</button>
              </div>
            </form>
          )}

          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[#161618]">
            {filteredTasks.map((t) => (
              <div key={t.id} className="p-4 flex items-center justify-between gap-4 hover:bg-white/[0.02]">
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggleTaskStatus(t)}
                    className={`mt-0.5 w-4 h-4 rounded-[3px] border flex items-center justify-center shrink-0 cursor-pointer ${
                      t.status === 'Completed'
                        ? 'bg-emerald-500 border-emerald-500 text-[#0D0D0E]'
                        : 'border-[var(--border)] hover:border-[var(--accent)]'
                    }`}
                    title="Toggle task status"
                  >
                    {t.status === 'Completed' && <CheckCircle2 className="w-3 h-3" />}
                  </button>
                  <div className="min-w-0">
                    <div className={`text-sm font-medium ${t.status === 'Completed' ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink)]'}`}>
                      {t.title}
                    </div>
                    <div className="text-xs text-[var(--ink-muted)] flex flex-wrap items-center gap-2 mt-0.5">
                      <span>{t.matterLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-code tabular-nums">Due {t.dueDate}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-code text-[var(--accent)]">{t.ruleCitation}</span>
                      <span aria-hidden="true">·</span>
                      <span>{t.priority} · {t.status}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateWorkspace({ ...workspace, tasks: workspace.tasks.filter((x) => x.id !== t.id) });
                    onNotify('Removed task');
                  }}
                  className="p-1.5 rounded-[4px] text-[var(--ink-muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer shrink-0"
                  aria-label={`Delete ${t.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          CALENDAR
          ===================================================================== */}
      {activeSection === 'calendar' && (
        <div className="space-y-4">
          {showCreateForm && (
            <form onSubmit={handleAddEvent} className="bg-[#161618] border border-[var(--accent)]/40 rounded-[4px] p-5 space-y-3 text-xs">
              <div className="text-sm font-bold text-[var(--ink)]">Schedule Hearing or Statutory Cutoff</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input required value={evTitle} onChange={(e) => setEvTitle(e.target.value)} placeholder="Event or Deadline Title *" className="sm:col-span-2 bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
                <select value={evCategory} onChange={(e) => setEvCategory(e.target.value as ClioCalendarEvent['category'])} className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] cursor-pointer">
                  <option value="Hearing">Hearing</option>
                  <option value="Filing Deadline">Filing Deadline</option>
                  <option value="Appeal Cutoff">Appeal Cutoff</option>
                  <option value="Service Cutoff">Service Cutoff</option>
                  <option value="Conference">Conference</option>
                </select>
                <input type="date" value={evDate} onChange={(e) => setEvDate(e.target.value)} className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] font-mono-code" />
                <input value={evTime} onChange={(e) => setEvTime(e.target.value)} placeholder="09:00 AM" className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] font-mono-code" />
                <select value={evMatterId} onChange={(e) => setEvMatterId(e.target.value)} className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] cursor-pointer">
                  <option value="">General Court Event</option>
                  {workspace.matters.map((m) => (
                    <option key={m.id} value={m.id}>{m.matterNumber} · {m.title.slice(0, 26)}</option>
                  ))}
                </select>
                <input value={evLocation} onChange={(e) => setEvLocation(e.target.value)} placeholder="Courthouse / Portal URL" className="sm:col-span-3 bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCreateForm(false)} className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] text-[var(--ink-muted)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-1.5 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] font-mono-code font-bold cursor-pointer">Save Event</button>
              </div>
            </form>
          )}

          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[#161618]">
            {filteredEvents.map((ev) => (
              <div key={ev.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02]">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-code text-xs text-[var(--accent)] tabular-nums">{ev.date} · {ev.time}</span>
                    <span className="text-[var(--ink-muted)]" aria-hidden="true">·</span>
                    <span className="text-sm font-semibold text-[var(--ink)]">{ev.title}</span>
                  </div>
                  <div className="text-xs text-[var(--ink-muted)] flex flex-wrap items-center gap-2">
                    <span>{ev.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.matterLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.location}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateWorkspace({ ...workspace, events: workspace.events.filter((x) => x.id !== ev.id) });
                    onNotify('Removed calendar event');
                  }}
                  className="p-1.5 rounded-[4px] text-[var(--ink-muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer self-start sm:self-center"
                  aria-label={`Delete ${ev.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          TIME & FEES
          ===================================================================== */}
      {activeSection === 'activities' && (
        <div className="space-y-4">
          {/* Summary KPI Row + Live Timer Save Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-4 rounded-[4px] bg-[#161618] border border-[var(--border)]">
              <div className="text-[11px] font-mono-code text-[var(--ink-muted)]">Logged Legal Work Time</div>
              <div className="text-2xl font-mono-code font-bold tabular-nums text-[var(--ink)] mt-1">
                {(totalMinutes / 60).toFixed(1)} hrs
              </div>
            </div>
            <div className="p-4 rounded-[4px] bg-[#161618] border border-[var(--border)]">
              <div className="text-[11px] font-mono-code text-[var(--ink-muted)]">Court Filing Fees Paid</div>
              <div className="text-2xl font-mono-code font-bold tabular-nums text-[var(--accent)] mt-1">
                ${totalPaidFees.toLocaleString()}
              </div>
            </div>
            <div className="p-4 rounded-[4px] bg-[#161618] border border-[var(--border)]">
              <div className="text-[11px] font-mono-code text-[var(--ink-muted)]">GR 34 Waived Court Fees</div>
              <div className="text-2xl font-mono-code font-bold tabular-nums text-emerald-400 mt-1">
                ${totalWaivedFees.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-[4px] bg-[#161618] border border-[var(--border)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onToggleTimer}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer ${
                  timerRunning ? 'bg-red-500/20 text-red-300 border border-red-500/40' : 'bg-[var(--accent)] text-[#0D0D0E]'
                }`}
              >
                {timerRunning ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span className="tabular-nums">{formatDuration(timerSeconds)}</span>
              </button>
              <input
                type="text"
                value={timerLogDesc}
                onChange={(e) => setTimerLogDesc(e.target.value)}
                className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 text-xs text-[var(--ink)] w-full sm:w-72"
              />
            </div>
            <button
              type="button"
              disabled={timerSeconds === 0}
              onClick={() => onLogTimerToActivities(aMatterId, timerLogDesc)}
              className="px-3 py-1.5 rounded-[4px] border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-soft)] text-xs font-mono-code font-bold disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              Save Timer to Ledger
            </button>
          </div>

          {showCreateForm && (
            <form onSubmit={handleAddActivity} className="bg-[#161618] border border-[var(--accent)]/40 rounded-[4px] p-5 space-y-3 text-xs">
              <div className="text-sm font-bold text-[var(--ink)]">Log Time or Court Filing Fee</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <select value={aType} onChange={(e) => setAType(e.target.value as ClioActivityEntry['type'])} className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] cursor-pointer">
                  <option value="Court Fee / Expense">Court Fee / Expense</option>
                  <option value="Time">Time Entry</option>
                </select>
                <select value={aMatterId} onChange={(e) => setAMatterId(e.target.value)} className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] cursor-pointer">
                  <option value="">General</option>
                  {workspace.matters.map((m) => (
                    <option key={m.id} value={m.id}>{m.matterNumber}</option>
                  ))}
                </select>
                {aType === 'Time' ? (
                  <input type="number" value={aMinutes} onChange={(e) => setAMinutes(e.target.value)} placeholder="Minutes" className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] font-mono-code" />
                ) : (
                  <input type="number" value={aAmount} onChange={(e) => setAAmount(e.target.value)} placeholder="Amount ($)" className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] font-mono-code" />
                )}
                <select value={aStatus} onChange={(e) => setAStatus(e.target.value as ClioActivityEntry['status'])} className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] cursor-pointer">
                  <option value="Paid">Paid</option>
                  <option value="Waived (GR 34)">Waived (GR 34)</option>
                  <option value="Logged">Logged</option>
                </select>
                <input required value={aDesc} onChange={(e) => setADesc(e.target.value)} placeholder="Description (e.g. RAP 5.1 Appeal Filing Fee) *" className="sm:col-span-4 bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCreateForm(false)} className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] text-[var(--ink-muted)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-1.5 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] font-mono-code font-bold cursor-pointer">Save Entry</button>
              </div>
            </form>
          )}

          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[#161618]">
            {filteredActivities.map((a) => (
              <div key={a.id} className="p-4 flex items-center justify-between gap-4 hover:bg-white/[0.02]">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--ink)]">{a.description}</div>
                  <div className="text-xs text-[var(--ink-muted)] flex flex-wrap items-center gap-2 mt-0.5">
                    <span className="font-mono-code tabular-nums">{a.date}</span>
                    <span aria-hidden="true">·</span>
                    <span>{a.type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{a.matterLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--accent)]">{a.status}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono-code text-sm font-bold tabular-nums text-[var(--ink)]">
                    {a.type === 'Time' ? `${a.durationMinutes}m` : `$${a.amount}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateWorkspace({ ...workspace, activities: workspace.activities.filter((x) => x.id !== a.id) });
                      onNotify('Removed ledger entry');
                    }}
                    className="p-1.5 rounded-[4px] text-[var(--ink-muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          COMMUNICATIONS
          ===================================================================== */}
      {activeSection === 'communications' && (
        <div className="space-y-4">
          {showCreateForm && (
            <form onSubmit={handleAddCommunication} className="bg-[#161618] border border-[var(--accent)]/40 rounded-[4px] p-5 space-y-3 text-xs">
              <div className="text-sm font-bold text-[var(--ink)]">Log Service of Process or Court Communication</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <select value={cmDirection} onChange={(e) => setCmDirection(e.target.value as ClioCommunication['direction'])} className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] cursor-pointer">
                  <option value="Outgoing">Outgoing</option>
                  <option value="Incoming">Incoming</option>
                  <option value="Court Notice">Court Notice</option>
                </select>
                <select value={cmChannel} onChange={(e) => setCmChannel(e.target.value as ClioCommunication['channel'])} className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] cursor-pointer">
                  <option value="Certified Mail (CR 5)">Certified Mail (CR 5)</option>
                  <option value="E-Service / Portal">E-Service / Portal</option>
                  <option value="Public Records Act (RCW 42.56)">Public Records Act (RCW 42.56)</option>
                  <option value="Email">Email</option>
                  <option value="Phone Call">Phone Call</option>
                </select>
                <input value={cmContact} onChange={(e) => setCmContact(e.target.value)} placeholder="Recipient / Clerk Name" className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
                <select value={cmMatterId} onChange={(e) => setCmMatterId(e.target.value)} className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] cursor-pointer">
                  <option value="">General</option>
                  {workspace.matters.map((m) => (
                    <option key={m.id} value={m.id}>{m.matterNumber}</option>
                  ))}
                </select>
                <input required value={cmSubject} onChange={(e) => setCmSubject(e.target.value)} placeholder="Subject *" className="sm:col-span-2 bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
                <input value={cmSummary} onChange={(e) => setCmSummary(e.target.value)} placeholder="Tracking number, delivery proof, or summary" className="sm:col-span-2 bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCreateForm(false)} className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] text-[var(--ink-muted)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-1.5 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] font-mono-code font-bold cursor-pointer">Save Log</button>
              </div>
            </form>
          )}

          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[#161618]">
            {filteredComms.map((cm) => (
              <div key={cm.id} className="p-4 flex items-start justify-between gap-4 hover:bg-white/[0.02]">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-code text-xs text-[var(--accent)]">{cm.direction} · {cm.channel}</span>
                    <span className="text-[var(--ink-muted)]" aria-hidden="true">·</span>
                    <span className="text-sm font-semibold text-[var(--ink)]">{cm.subject}</span>
                  </div>
                  <div className="text-xs text-[var(--ink-muted)]">
                    {cm.date} · {cm.contactName} · {cm.matterLabel}
                  </div>
                  {cm.summary && <p className="text-xs text-[var(--ink-muted)]">{cm.summary}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateWorkspace({ ...workspace, communications: workspace.communications.filter((x) => x.id !== cm.id) });
                    onNotify('Removed communication log');
                  }}
                  className="p-1.5 rounded-[4px] text-[var(--ink-muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          JURISDICTIONS (MULTI-TIER WA, APPELLATE, FEDERAL, DELAWARE COMMERCIAL)
          ===================================================================== */}
      {activeSection === 'jurisdictions' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredJurisdictions.map((j) => {
            const isSelected = j.id === activeJurisdiction.id;
            return (
              <div
                key={j.id}
                className={`p-5 rounded-[4px] border bg-[#161618] flex flex-col justify-between gap-4 ${
                  isSelected ? 'border-[var(--accent)]' : 'border-[var(--border)]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono-code text-[var(--accent)]">
                        {j.tier} · {j.localRulesCode}
                      </div>
                      <h3 className="text-base font-bold text-[var(--ink)] mt-0.5">{j.name}</h3>
                    </div>
                    {isSelected && (
                      <span className="text-xs font-mono-code font-bold text-emerald-400 shrink-0">Active</span>
                    )}
                  </div>

                  <div className="text-xs text-[var(--ink-muted)] space-y-1">
                    <div><strong className="text-[var(--ink)]">E-Filing:</strong> {j.eFilingSystem}</div>
                    <div><strong className="text-[var(--ink)]">Limits / Scope:</strong> {j.smallClaimsLimit} · {j.districtCivilLimit}</div>
                    <div><strong className="text-[var(--ink)]">Motion Notice:</strong> {j.motionNoticeRule}</div>
                    <div><strong className="text-[var(--ink)]">Appeal Cutoff:</strong> {j.appealWindow}</div>
                    <div><strong className="text-[var(--ink)]">Clerk:</strong> {j.clerkAddress} · {j.clerkPhone}</div>
                  </div>

                  <p className="text-xs text-[var(--ink-muted)] pt-1 border-t border-[var(--border)]">{j.notes}</p>
                </div>

                <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => onSelectActiveJurisdiction(j)}
                    className={`px-3 py-1.5 rounded-[4px] text-xs font-mono-code font-bold cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E]'
                    }`}
                  >
                    {isSelected ? 'Active Jurisdiction' : 'Set Active'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectActiveJurisdiction(j);
                      onOpenMatterInForms({
                        countyName: j.shortName.replace(/, WA$/, ''),
                        actionType: 'other',
                        petitionerName: '',
                        respondentName: '',
                        causeNumber: '',
                        documentTitle: '',
                        declarantName: '',
                        signedAtCity: 'Seattle',
                        signedAtState: j.state === 'Delaware' ? 'Delaware' : 'Washington',
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] cursor-pointer whitespace-nowrap"
                  >
                    Draft Pleading
                  </button>
                  <button
                    type="button"
                    onClick={onOpenEFile}
                    className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink-muted)] hover:text-[var(--ink)] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <UploadCloud className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>E-File</span>
                  </button>
                  <a
                    href={j.eFilingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-auto text-xs font-mono-code text-[var(--accent)] hover:underline flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>Court Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
