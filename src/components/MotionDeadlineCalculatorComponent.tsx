import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  Printer,
  ChevronRight,
  HelpCircle,
  Building,
  FileText,
  Send,
  UserCheck,
  ShieldCheck,
  ArrowRight,
  Info,
} from 'lucide-react';
import {
  WaCounty,
  MotionDocType,
  ServiceMethod,
  LitigantRole,
  CalculationAnchor,
  MOTION_DOC_TYPES,
  calculateMotionDeadlines,
  formatMotionScheduleText,
  generateIcsCalendar,
  ActionableDeadlineItem,
} from '../motionDeadlineCalculator';

const WA_COUNTIES_LIST: WaCounty[] = [
  'King County',
  'Pierce County',
  'Snohomish County',
  'Spokane County',
  'Clark County',
  'Thurston County',
  'Kitsap County',
  'Whatcom County',
  'Yakima County',
  'Benton County',
  'Statewide / Other WA County',
];

const isWeekend = (dateString: string): boolean => {
  const date = new Date(dateString);
  const day = date.getUTCDay(); // Use UTC to prevent local timezone shifts
  return day === 0 || day === 6; // 0 = Sunday, 6 = Saturday
};

interface Props {
  onSwitchToDayCounter?: () => void;
  onNavigateToForms?: () => void;
}

export const MotionDeadlineCalculatorComponent: React.FC<Props> = ({
  onSwitchToDayCounter,
  onNavigateToForms,
}) => {
  // Default to 4 weeks out on next Friday (classic WA motion calendar day)
  const defaultDateStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 28);
    // adjust to Friday (day 5)
    const day = d.getDay();
    const diff = (5 - day + 7) % 7;
    d.setDate(d.getDate() + diff);
    return d.toISOString().split('T')[0];
  }, []);

  const [county, setCounty] = useState<WaCounty>('King County');
  const selectedCounty = county;
  const [docType, setDocType] = useState<MotionDocType>('cr56_summary_judgment');
  const [anchor, setAnchor] = useState<CalculationAnchor>('hearing_date');
  const [anchorDateStr, setAnchorDateStr] = useState<string>(defaultDateStr);
  const [serviceMethod, setServiceMethod] = useState<ServiceMethod>('electronic_or_hand');
  const [role, setRole] = useState<LitigantRole>('responding_party');
  const [copied, setCopied] = useState(false);
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>({});
  const [weekendWarning, setWeekendWarning] = useState<string | null>(null);

  const setHearingDate = (date: string) => {
    setAnchorDateStr(date);
  };

  const handleHearingDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedDate = e.target.value;
    
    if (isWeekend(selectedDate)) {
      const msg = "⚠️ Non-Judicial Day Selected: Courts typically do not hold standard civil motion hearings on weekends. Please verify the court's calendar and select a valid judicial day.";
      try {
        alert(msg);
      } catch {
        // Fallback for sandboxed environments
      }
      setWeekendWarning(msg);
      // Optional: return early to block the date setting entirely
      // return; 
    } else {
      setWeekendWarning(null);
    }
    
    setHearingDate(selectedDate);
  };

  // Parse local date from input string (YYYY-MM-DD)
  const parsedAnchorDate = useMemo(() => {
    try {
      const [y, m, d] = anchorDateStr.split('-').map(Number);
      return new Date(y, (m || 1) - 1, d || 1);
    } catch {
      return new Date();
    }
  }, [anchorDateStr]);

  // Compute full motion deadlines
  const calculationResult = useMemo(() => {
    return calculateMotionDeadlines({
      county,
      documentType: docType,
      anchor,
      anchorDate: parsedAnchorDate,
      serviceMethod,
      role,
    });
  }, [county, docType, anchor, parsedAnchorDate, serviceMethod, role]);

  const handleCopySchedule = async () => {
    const text = formatMotionScheduleText(calculationResult);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (e) {
      console.error('Failed to copy to clipboard:', e);
    }
  };

  const handleDownloadIcs = () => {
    const icsContent = generateIcsCalendar(calculationResult);
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `wa-court-deadlines-${calculationResult.documentType}-${anchorDateStr}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const toggleChecklist = (itemKey: string) => {
    setCompletedTasks((prev) => ({ ...prev, [itemKey]: !prev[itemKey] }));
  };

  // Preset date helpers
  const setQuickDate = (daysFromNow: number, targetFriday = false) => {
    const d = new Date();
    d.setDate(d.getDate() + daysFromNow);
    if (targetFriday) {
      const day = d.getDay();
      const diff = (5 - day + 7) % 7;
      d.setDate(d.getDate() + diff);
    }
    setWeekendWarning(null);
    setAnchorDateStr(d.toISOString().split('T')[0]);
  };

  const selectedDocMeta = MOTION_DOC_TYPES.find((m) => m.id === docType);

  return (
    <div className="space-y-6">
      {/* Top Banner / Explainer */}
      <div className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono-code text-[var(--accent)] uppercase tracking-wider font-bold">
            <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
            <span>CR 6 &amp; County Local Rules Engine (LCR 7)</span>
          </div>
          <h2 className="font-oswald text-xl sm:text-2xl font-bold text-[var(--ink)] mt-0.5">
            Motion Deadline &amp; Response Calculator
          </h2>
          <p className="text-xs text-[var(--ink-muted)] mt-1 max-w-2xl leading-relaxed">
            Computes Washington State Superior &amp; District Court motion schedules. Automatically calculates CR 6
            response and reply cutoffs, accounts for RCW 1.16.050 judicial holidays, local county rules, and mail service extensions.
          </p>
        </div>

        {onSwitchToDayCounter && (
          <button
            onClick={onSwitchToDayCounter}
            className="px-3.5 py-2 rounded border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] hover:text-[var(--accent)] bg-black/40 transition-all flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Manual Day Counter &rarr;</span>
          </button>
        )}
      </div>

      {/* Main Grid: Parameters on Left, Actionable Summary List on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Configuration Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-4 shadow-sm">
            <h3 className="font-oswald text-base font-bold text-[var(--ink)] uppercase flex items-center gap-2 border-b border-[var(--border)] pb-2.5">
              <Building className="w-4 h-4 text-[var(--accent)]" />
              <span>Court &amp; Motion Parameters</span>
            </h3>

            {/* County Selection */}
            <div>
              <label className="label block mb-1 text-xs font-semibold text-[var(--ink)]">
                1. Select Washington County / Jurisdiction
              </label>
              <select
                value={county}
                onChange={(e) => setCounty(e.target.value as WaCounty)}
                className="w-full bg-black/40 border border-[var(--border)] rounded px-3 py-2 text-xs font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] cursor-pointer"
              >
                {WA_COUNTIES_LIST.map((c) => (
                  <option key={c} value={c} className="bg-[#161618]">
                    {c} {c === 'King County' ? '(KCLCR 7 / KCLFLR 6)' : c === 'Pierce County' ? '(PCLR 7)' : c === 'Snohomish County' ? '(SCLCR 7)' : ''}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-[var(--ink-muted)] mt-1">
                Applies {county}&apos;s specific local motion confirmation, filing cutoff times, and response calendars.
              </p>
            </div>

            {/* Document / Motion Type */}
            <div>
              <label className="label block mb-1 text-xs font-semibold text-[var(--ink)]">
                2. Select Document / Motion Type
              </label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value as MotionDocType)}
                className="w-full bg-black/40 border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] cursor-pointer"
              >
                {MOTION_DOC_TYPES.map((t) => (
                  <option key={t.id} value={t.id} className="bg-[#161618]">
                    {t.label} ({t.court})
                  </option>
                ))}
              </select>
              {selectedDocMeta && (
                <div className="p-2.5 rounded bg-black/30 border border-[var(--border)] mt-1.5 text-[11px] text-[var(--ink-muted)] space-y-1">
                  <div className="font-semibold text-[var(--accent)]">{selectedDocMeta.crRule}</div>
                  <div>{selectedDocMeta.shortDesc}</div>
                </div>
              )}
            </div>

            {/* Anchor: Hearing Date vs Service Date */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="label text-xs font-semibold text-[var(--ink)]">
                  3. Calculation Anchor
                </label>
                <span className="text-[10px] font-mono-code text-[var(--ink-muted)]">
                  {anchor === 'hearing_date' ? 'Counts Backward' : 'Counts Forward'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAnchor('hearing_date')}
                  className={`px-3 py-2 text-xs font-mono-code rounded border text-center transition-all cursor-pointer ${
                    anchor === 'hearing_date'
                      ? 'bg-[var(--accent)] text-[#0D0D0E] border-[var(--accent)] font-bold shadow-xs'
                      : 'border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)] bg-black/20'
                  }`}
                >
                  From Hearing Date
                </button>
                <button
                  type="button"
                  onClick={() => setAnchor('service_date')}
                  className={`px-3 py-2 text-xs font-mono-code rounded border text-center transition-all cursor-pointer ${
                    anchor === 'service_date'
                      ? 'bg-[var(--accent)] text-[#0D0D0E] border-[var(--accent)] font-bold shadow-xs'
                      : 'border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)] bg-black/20'
                  }`}
                >
                  From Service Date
                </button>
              </div>
            </div>

            {/* Target Date Picker & Presets */}
            <div>
              <label className="label block mb-1 text-xs font-semibold text-[var(--ink)]">
                {anchor === 'hearing_date' ? 'Scheduled Motion Hearing Date' : 'Date Moving Papers Were Served'}
              </label>
              <input
                type="date"
                value={anchorDateStr}
                onChange={handleHearingDateChange}
                className="w-full bg-black/40 border border-[var(--border)] rounded px-3 py-2 text-xs font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />

              {weekendWarning && (
                <div className="mt-2 p-2.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                  <span>{weekendWarning}</span>
                </div>
              )}

              {/* Quick Presets */}
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className="text-[10px] text-[var(--ink-muted)] font-mono-code mr-1">Presets:</span>
                <button
                  type="button"
                  onClick={() => setQuickDate(14, true)}
                  className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-black/40 border border-[var(--border)] hover:border-[var(--accent)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  2 Weeks (Fri)
                </button>
                <button
                  type="button"
                  onClick={() => setQuickDate(28, true)}
                  className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-black/40 border border-[var(--border)] hover:border-[var(--accent)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  4 Weeks (CR 56)
                </button>
                <button
                  type="button"
                  onClick={() => setQuickDate(42, true)}
                  className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-black/40 border border-[var(--border)] hover:border-[var(--accent)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  6 Weeks (Fri)
                </button>
              </div>
            </div>

            {/* Service Method: Mail vs Electronic / Hand Delivery */}
            <div>
              <label className="label block mb-1 text-xs font-semibold text-[var(--ink)]">
                4. Service Delivery Method (CR 6(e))
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setServiceMethod('electronic_or_hand')}
                  className={`p-2.5 text-xs text-left rounded border transition-all cursor-pointer ${
                    serviceMethod === 'electronic_or_hand'
                      ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--ink)]'
                      : 'border-[var(--border)] text-[var(--ink-muted)] bg-black/20'
                  }`}
                >
                  <div className="font-semibold text-[var(--ink)] flex items-center gap-1.5">
                    <Send className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>Electronic / Hand</span>
                  </div>
                  <div className="text-[10px] text-[var(--ink-muted)] mt-0.5">
                    Odyssey / KCEF or Personal (No extra days)
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setServiceMethod('mail')}
                  className={`p-2.5 text-xs text-left rounded border transition-all cursor-pointer ${
                    serviceMethod === 'mail'
                      ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--ink)]'
                      : 'border-[var(--border)] text-[var(--ink-muted)] bg-black/20'
                  }`}
                >
                  <div className="font-semibold text-[var(--ink)] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>U.S. Mail (+3 Days)</span>
                  </div>
                  <div className="text-[10px] text-[var(--ink-muted)] mt-0.5">
                    CR 6(e) Mail Extension (+3 Calendar Days)
                  </div>
                </button>
              </div>
            </div>

            {/* Litigant Role */}
            <div>
              <label className="label block mb-1 text-xs font-semibold text-[var(--ink)]">
                5. Your Role in This Motion
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('responding_party')}
                  className={`px-3 py-2 text-xs font-mono-code rounded border text-center transition-all cursor-pointer ${
                    role === 'responding_party'
                      ? 'bg-[var(--accent)] text-[#0D0D0E] border-[var(--accent)] font-bold shadow-xs'
                      : 'border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)] bg-black/20'
                  }`}
                >
                  Responding (Opposing)
                </button>
                <button
                  type="button"
                  onClick={() => setRole('moving_party')}
                  className={`px-3 py-2 text-xs font-mono-code rounded border text-center transition-all cursor-pointer ${
                    role === 'moving_party'
                      ? 'bg-[var(--accent)] text-[#0D0D0E] border-[var(--accent)] font-bold shadow-xs'
                      : 'border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)] bg-black/20'
                  }`}
                >
                  Moving (Filing)
                </button>
              </div>
            </div>
          </div>

          {/* Quick Explanations & Rule Insights */}
          <div className="p-4 rounded-lg bg-black/30 border border-[var(--border)] text-xs text-[var(--ink-muted)] space-y-3">
            <div className="font-semibold text-[var(--ink)] flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[var(--accent)]" />
              <span>Washington Procedural Law (CR 6 &amp; CR 56)</span>
            </div>
            {/* 1. Update the Sidebar Procedural Law Section */}
            <ul className="text-sm space-y-2">
              <li><strong>CR 6(a) Exclusions:</strong> Do not count the day of the triggering act.</li>
              <li><strong>Under 7 Days Rule (Standard Motions):</strong> When a deadline is less than 7 days, intermediate weekends are excluded.</li>
              <li className="text-red-400 font-bold">
                <strong>CR 56(c) Exception:</strong> Summary Judgment replies strictly require a 5 <em>calendar</em> day cutoff, overriding the standard under-7-days court day rule.
              </li>
            </ul>
          </div>

          {/* 2. Update the Action Items Checklist for KCLCR 56 */}
          <div className="checklist p-4 rounded-lg bg-black/30 border border-[var(--border)] text-xs text-[var(--ink-muted)] space-y-2">
            <h4 className="font-bold text-[var(--ink)] text-xs uppercase tracking-wider">
              REQUIRED ACTION ITEMS &amp; COMPLIANCE STEPS:
            </h4>
            <div className="space-y-2">
              <label className="flex items-start cursor-pointer select-none text-xs text-[var(--ink)]">
                <input
                  type="checkbox"
                  className="mr-2 mt-0.5 rounded border-[var(--border)] text-[var(--accent)] focus:ring-0 cursor-pointer"
                  checked={!!completedTasks['sidebar-kclcr56-gr14']}
                  onChange={() => toggleChecklist('sidebar-kclcr56-gr14')}
                /> 
                <span className={completedTasks['sidebar-kclcr56-gr14'] ? 'line-through text-emerald-400' : ''}>
                  Format in standard Washington court pleading format (GR 14)
                </span>
              </label>
              <label className="flex items-start cursor-pointer select-none text-xs text-[var(--ink)]">
                <input
                  type="checkbox"
                  className="mr-2 mt-0.5 rounded border-[var(--border)] text-[var(--accent)] focus:ring-0 cursor-pointer"
                  checked={!!completedTasks['sidebar-kclcr56-gr22']}
                  onChange={() => toggleChecklist('sidebar-kclcr56-gr22')}
                /> 
                <span className={completedTasks['sidebar-kclcr56-gr22'] ? 'line-through text-emerald-400' : ''}>
                  Redact personal identifiers under GR 22 / CR 6
                </span>
              </label>
              
              {/* Conditionally render King County Word Limits */}
              {selectedCounty === 'King County' && (
                <label className="text-yellow-400 font-semibold mt-2 block flex items-start cursor-pointer select-none text-xs">
                  <input
                    type="checkbox"
                    className="mr-2 mt-0.5 rounded border-[var(--border)] text-[var(--accent)] focus:ring-0 cursor-pointer"
                    checked={!!completedTasks['sidebar-kclcr56-word-limits']}
                    onChange={() => toggleChecklist('sidebar-kclcr56-word-limits')}
                  /> 
                  <span>
                    KCLCR 56 Word Limits: Verify briefs do not exceed 8,400 words (Moving/Opposing) or 1,750 words (Reply).
                  </span>
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Actionable Summary List */}
        <div className="lg:col-span-7 space-y-4">
          {/* Action Header with Export Tools */}
          <div className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div>
              <span className="text-[10px] font-mono-code uppercase tracking-wider text-[var(--accent)] font-bold">
                Actionable Motion Schedule
              </span>
              <h3 className="font-oswald text-lg sm:text-xl font-bold text-[var(--ink)]">
                {calculationResult.county} • {calculationResult.documentTypeLabel}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleCopySchedule}
                className="px-3 py-1.5 rounded border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] hover:text-[var(--accent)] bg-black/40 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                title="Copy formatted schedule to clipboard"
              >
                {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>

              <button
                onClick={handleDownloadIcs}
                className="px-3 py-1.5 rounded border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] hover:text-[var(--accent)] bg-black/40 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                title="Download .ICS calendar file for Google Calendar, Apple Calendar & Outlook"
              >
                <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Export .ICS</span>
              </button>

              <button
                onClick={handlePrint}
                className="px-3 py-1.5 rounded border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] hover:text-[var(--accent)] bg-black/40 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                title="Print or Save PDF"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            </div>
          </div>

          {/* Primary Action Notice: Responding vs Moving */}
          <div className={`p-4 rounded-lg border-2 ${
            role === 'responding_party'
              ? 'bg-amber-500/10 border-amber-500/30'
              : 'bg-emerald-500/10 border-emerald-500/30'
          } space-y-1`}>
            <div className="flex items-center gap-2 text-xs font-mono-code uppercase font-bold tracking-wider">
              <AlertTriangle className={`w-4 h-4 ${role === 'responding_party' ? 'text-amber-400' : 'text-emerald-400'}`} />
              <span className={role === 'responding_party' ? 'text-amber-300' : 'text-emerald-300'}>
                {role === 'responding_party' ? 'Primary Focus: Your Opposition & Response Cutoff' : 'Primary Focus: Filing, Service & Hearing Confirmation'}
              </span>
            </div>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              {role === 'responding_party'
                ? `You are responding to this motion. Your Opposition Brief and Declarations (GR 14) must be served and filed with the court clerk before the deadline highlighted below.`
                : `You are the moving party. Ensure all moving papers are served before the moving deadline, and remember to officially confirm your hearing with the court coordinator.`}
            </p>
          </div>

          {/* Actionable Deadlines List */}
          <div className="space-y-3">
            {calculationResult.deadlines.map((item, index) => {
              const isHighlight =
                (role === 'responding_party' && item.stage === 'response') ||
                (role === 'moving_party' && (item.stage === 'moving' || item.stage === 'confirmation'));

              const isPassed = item.isPastDeadline;
              const isToday = item.isTodayDeadline;

              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-lg border transition-all ${
                    isHighlight
                      ? 'border-[var(--accent)] bg-[var(--surface)] shadow-md ring-1 ring-[var(--accent)]/30'
                      : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                  } space-y-3`}
                >
                  {/* Item Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-black/40 text-[var(--accent)] font-bold border border-[var(--border)]">
                          STEP {index + 1} • {item.party.toUpperCase()}
                        </span>
                        <span className="text-xs font-mono-code text-[var(--ink-muted)]">
                          {item.ruleCitation}
                        </span>
                      </div>
                      <h4 className="font-oswald text-lg font-bold text-[var(--ink)]">
                        {item.label}
                      </h4>
                    </div>

                    {/* Date & Time Badge */}
                    <div className="text-left sm:text-right shrink-0">
                      <div className="font-mono-code text-sm sm:text-base font-bold text-[var(--accent)] flex items-center sm:justify-end gap-1.5">
                        <Calendar className="w-4 h-4" />
                        <span>{item.dateFormatted}</span>
                      </div>
                      <div className="text-xs font-mono-code text-[var(--ink-muted)] flex items-center sm:justify-end gap-1 mt-0.5">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        <span>Cutoff: <strong className="text-gray-200">{item.cutoffTime}</strong></span>
                      </div>
                      {/* Remaining Days Badge */}
                      <div className="mt-1">
                        {isPassed ? (
                          <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30">
                            Passed ({Math.abs(item.daysRemaining)} days ago)
                          </span>
                        ) : isToday ? (
                          <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold animate-pulse">
                            DUE TODAY
                          </span>
                        ) : (
                          <span className={`text-[10px] font-mono-code px-2 py-0.5 rounded border ${
                            item.daysRemaining <= 3
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold'
                              : 'bg-black/30 text-[var(--ink-muted)] border-[var(--border)]'
                          }`}>
                            Due in {item.daysRemaining} days ({item.dayOfWeek})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Plain English Action Summary */}
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                    {item.actionSummary}
                  </p>

                  {/* Warning Notice if strict */}
                  {item.strictWarning && (
                    <div className="p-2.5 rounded bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                      <span>{item.strictWarning}</span>
                    </div>
                  )}

                  {/* Rolled Forward Notice */}
                  {item.rolledNotice && (
                    <div className="p-2 rounded bg-blue-500/10 border border-blue-500/30 text-[11px] text-blue-300 flex items-start gap-2">
                      <Info className="w-3.5 h-3.5 shrink-0 text-blue-400 mt-0.5" />
                      <span>{item.rolledNotice}</span>
                    </div>
                  )}

                  {/* Interactive Actionable Checklist */}
                  <div className="checklist pt-2 border-t border-[var(--border)]/60">
                    <h4 className="text-[10px] font-mono-code text-[var(--ink-muted)] uppercase tracking-wider block mb-1.5 font-bold">
                      REQUIRED ACTION ITEMS &amp; COMPLIANCE STEPS:
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      <label
                        className={`flex items-start gap-2 p-2 rounded text-[11px] transition-all cursor-pointer select-none ${
                          completedTasks[`${item.id}-gr14`]
                            ? 'bg-emerald-500/10 text-emerald-300 line-through border border-emerald-500/20'
                            : 'bg-black/20 text-[var(--ink)] hover:bg-black/40 border border-transparent'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="mr-2 mt-0.5 rounded border-[var(--border)] text-[var(--accent)] focus:ring-0 cursor-pointer"
                          checked={!!completedTasks[`${item.id}-gr14`]}
                          onChange={() => toggleChecklist(`${item.id}-gr14`)}
                        />
                        <span className="leading-snug">Format in standard Washington court pleading format (GR 14)</span>
                      </label>

                      <label
                        className={`flex items-start gap-2 p-2 rounded text-[11px] transition-all cursor-pointer select-none ${
                          completedTasks[`${item.id}-gr22`]
                            ? 'bg-emerald-500/10 text-emerald-300 line-through border border-emerald-500/20'
                            : 'bg-black/20 text-[var(--ink)] hover:bg-black/40 border border-transparent'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="mr-2 mt-0.5 rounded border-[var(--border)] text-[var(--accent)] focus:ring-0 cursor-pointer"
                          checked={!!completedTasks[`${item.id}-gr22`]}
                          onChange={() => toggleChecklist(`${item.id}-gr22`)}
                        />
                        <span className="leading-snug">Redact personal identifiers under GR 22 / CR 6</span>
                      </label>

                      {item.checklist
                        .filter(
                          (task) =>
                            !task.includes('28-line') &&
                            !task.includes('pleading paper') &&
                            !task.includes('pleading format') &&
                            !task.includes('Redact personal identifiers')
                        )
                        .map((task, taskIdx) => {
                          const key = `${item.id}-${taskIdx}`;
                          const isDone = !!completedTasks[key];
                          return (
                            <label
                              key={key}
                              className={`flex items-start gap-2 p-2 rounded text-[11px] transition-all cursor-pointer select-none ${
                                isDone
                                  ? 'bg-emerald-500/10 text-emerald-300 line-through border border-emerald-500/20'
                                  : 'bg-black/20 text-[var(--ink)] hover:bg-black/40 border border-transparent'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isDone}
                                onChange={() => toggleChecklist(key)}
                                className="mr-2 mt-0.5 rounded border-[var(--border)] text-[var(--accent)] focus:ring-0 cursor-pointer"
                              />
                              <span className="leading-snug">{task}</span>
                            </label>
                          );
                        })}
                    </div>

                    {/* Conditionally render King County Word Limits */}
                    {selectedCounty === 'King County' && (
                      <label className="text-yellow-400 font-semibold mt-2 block flex items-start gap-2 p-2 rounded bg-amber-500/10 border border-amber-500/20 text-[11px] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          className="mr-2 mt-0.5 rounded border-[var(--border)] text-[var(--accent)] focus:ring-0 cursor-pointer"
                          checked={!!completedTasks[`${item.id}-kclcr56-word-limits`]}
                          onChange={() => toggleChecklist(`${item.id}-kclcr56-word-limits`)}
                        /> 
                        <span>
                          KCLCR 56 Word Limits: Verify briefs do not exceed 8,400 words (Moving/Opposing) or 1,750 words (Reply).
                        </span>
                      </label>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Local Court Specific Notes */}
          {calculationResult.localCourtNotes.length > 0 && (
            <div className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--border)] space-y-2">
              <h4 className="text-xs font-mono-code font-bold uppercase text-[var(--accent)] flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5" />
                <span>{calculationResult.county} Court-Specific Practice Notes</span>
              </h4>
              <ul className="space-y-1 text-xs text-[var(--ink-muted)]">
                {calculationResult.localCourtNotes.map((note, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[var(--accent)] mt-0.5">•</span>
                    <span className="leading-relaxed">{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Bottom Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg bg-black/40 border border-[var(--border)]">
            <div className="text-xs text-[var(--ink-muted)]">
              Need to generate the response or declaration in Washington court format (GR 14)?
            </div>
            {onNavigateToForms && (
              <button
                onClick={onNavigateToForms}
                className="px-4 py-2 rounded bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] font-mono-code font-bold uppercase text-xs flex items-center gap-1.5 cursor-pointer shadow-md transition-all"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Open Washington Pleading Builder &rarr;</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
