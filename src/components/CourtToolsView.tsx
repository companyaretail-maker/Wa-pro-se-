import React, { useState, useEffect } from 'react';
import {
  Calendar,
  ShieldAlert,
  Bot,
  Send,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Clock,
  ArrowRight,
  Sparkles,
  Scale,
} from 'lucide-react';
import { countDays, CountingMode, Direction, parseLocalDate, DeadlineResult } from '../deadlineCalculator';
import { findPersonalIdentifiers, RedactionFinding } from '../redaction';
import { MotionDeadlineCalculatorComponent } from './MotionDeadlineCalculatorComponent';

const isWeekend = (dateString: string): boolean => {
  const date = new Date(dateString);
  const day = date.getUTCDay(); // Use UTC to prevent local timezone shifts
  return day === 0 || day === 6; // 0 = Sunday, 6 = Saturday
};

interface CourtToolsViewProps {
  onNavigateToForms?: () => void;
  onNavigateToAppeals?: () => void;
  initialTool?: 'motion-deadline' | 'day-counter' | 'deadline' | 'redaction' | 'assistant';
}

export const CourtToolsView: React.FC<CourtToolsViewProps> = ({
  onNavigateToForms,
  onNavigateToAppeals,
  initialTool = 'motion-deadline',
}) => {
  const [activeTool, setActiveTool] = useState<
    'motion-deadline' | 'day-counter' | 'deadline' | 'redaction' | 'assistant'
  >(initialTool === 'deadline' ? 'motion-deadline' : initialTool);

  useEffect(() => {
    if (initialTool) {
      setActiveTool(initialTool === 'deadline' ? 'motion-deadline' : initialTool);
    }
  }, [initialTool]);

  // Deadline Calculator State
  const [startDateStr, setStartDateStr] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [weekendWarning, setWeekendWarning] = useState<string | null>(null);

  const setHearingDate = (date: string) => {
    setStartDateStr(date);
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

  const [daysCount, setDaysCount] = useState<number>(14);
  const [mode, setMode] = useState<CountingMode>('court');
  const [direction, setDirection] = useState<Direction>('forward');
  const [deadlineResult, setDeadlineResult] = useState<DeadlineResult | null>(() => {
    try {
      return countDays(new Date(), 14, { mode: 'court', direction: 'forward' });
    } catch {
      return null;
    }
  });

  const handleCalculateDeadline = () => {
    try {
      const parsedDate = parseLocalDate(startDateStr);
      const res = countDays(parsedDate, Number(daysCount) || 1, { mode, direction });
      setDeadlineResult(res);
    } catch (e) {
      console.error(e);
    }
  };

  // Redaction Scanner State
  const [redactionText, setRedactionText] = useState<string>(
    'Petitioner Jane Doe (DOB 04/12/1984) states that Respondent withdrew funds from Chase account 4019283749. Contact: 206-555-0199 or SSN 000-12-3456.'
  );
  const [findings, setFindings] = useState<RedactionFinding[]>(() => {
    return findPersonalIdentifiers(
      'Petitioner Jane Doe (DOB 04/12/1984) states that Respondent withdrew funds from Chase account 4019283749. Contact: 206-555-0199 or SSN 000-12-3456.'
    );
  });

  const handleScanText = () => {
    setFindings(findPersonalIdentifiers(redactionText));
  };

  // AI Assistant State
  const [chatMessages, setChatMessages] = useState<
    { role: 'user' | 'model'; text: string }[]
  >([
    {
      role: 'model',
      text: 'Hello! I am your Washington State Procedural Assistant. I can explain court rules (such as CR 6, CRLJ, Title 26 RCW) and help you identify mandatory pattern forms. How can I assist you with Washington court procedure today?',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userText = chatInput.trim();
    const newHistory = [
      ...chatMessages,
      { role: 'user' as const, text: userText },
    ];
    setChatMessages(newHistory);
    setChatInput('');
    setChatLoading(true);
    setChatError(null);

    try {
      const payloadHistory = newHistory.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ history: payloadHistory }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Chat request failed.');
      }
      setChatMessages((prev) => [
        ...prev,
        { role: 'model', text: data.text || 'No response.' },
      ]);
    } catch (err: any) {
      let msg = err.message || 'Assistant could not answer right now.';
      try {
        const parsed = JSON.parse(msg);
        if (parsed.error?.message) msg = parsed.error.message;
      } catch {
        // not json
      }
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
        msg = 'Gemini API free-tier rate limit reached (429 RESOURCE_EXHAUSTED). Please wait a moment before asking another question, or refer to the CR 6 & CR 56 calculators above.';
      }
      setChatError(msg);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono-code text-[var(--accent)] uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            Pro Se Litigant Tool Suite
          </div>
          <h1 className="font-oswald text-2xl sm:text-3xl font-bold text-[var(--ink)]">
            Court Deadlines, Privacy Redaction &amp; Procedural AI
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-1">
            Essential utilities ensuring your filings adhere to Washington Civil Rule 6 and GR 22 privacy rules.
          </p>
        </div>

        {/* Tool Selector Tabs */}
        <div className="flex items-center gap-1 bg-[#111113] p-1 rounded-md border border-[var(--border)] overflow-x-auto">
          <button
            onClick={() => setActiveTool('motion-deadline')}
            className={`px-3 py-1.5 rounded text-xs font-mono-code font-semibold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTool === 'motion-deadline' || activeTool === 'deadline'
                ? 'bg-[var(--accent)] text-[#0D0D0E]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Motion Deadlines (CR 6)</span>
          </button>
          <button
            onClick={() => setActiveTool('day-counter')}
            className={`px-3 py-1.5 rounded text-xs font-mono-code font-semibold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTool === 'day-counter'
                ? 'bg-[var(--accent)] text-[#0D0D0E]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>CR 6 Day Counter</span>
          </button>
          <button
            onClick={() => setActiveTool('redaction')}
            className={`px-3 py-1.5 rounded text-xs font-mono-code font-semibold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTool === 'redaction'
                ? 'bg-[var(--accent)] text-[#0D0D0E]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>GR 22 Privacy</span>
          </button>
          <button
            onClick={() => setActiveTool('assistant')}
            className={`px-3 py-1.5 rounded text-xs font-mono-code font-semibold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTool === 'assistant'
                ? 'bg-[var(--accent)] text-[#0D0D0E]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>AI Assistant</span>
          </button>
          {onNavigateToAppeals && (
            <button
              onClick={onNavigateToAppeals}
              className="px-3 py-1.5 rounded text-xs font-mono-code font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap text-amber-300 border border-amber-500/40 hover:bg-amber-500/10"
              title="Washington Appeals (RAP/RALJ), Judicial Oaths & Due Process Hub"
            >
              <Scale className="w-3.5 h-3.5 text-amber-400" />
              <span>Appeals &amp; Due Process &rarr;</span>
            </button>
          )}
        </div>
      </div>

      {/* MOTION DEADLINE CALCULATOR (CR 6 & COUNTY LOCAL RULES) */}
      {(activeTool === 'motion-deadline' || activeTool === 'deadline') && (
        <MotionDeadlineCalculatorComponent
          onSwitchToDayCounter={() => setActiveTool('day-counter')}
          onNavigateToForms={onNavigateToForms}
        />
      )}

      {/* MANUAL CR 6(a) DAY COUNTER TOOL */}
      {activeTool === 'day-counter' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-oswald text-base font-bold text-[var(--ink)] uppercase flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[var(--accent)]" />
                <span>CR 6(a) Deadline Parameters</span>
              </h3>
              <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-black/40 text-[var(--accent)] border border-[var(--border)]">
                RCW 1.16.050 Holidays
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="label block mb-1">Triggering Date (Filing / Service / Hearing)</label>
                <input
                  type="date"
                  value={startDateStr}
                  onChange={handleHearingDateChange}
                  className="w-full bg-black/30 border border-[var(--border)] rounded px-3 py-2 text-xs font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                />
                {weekendWarning && (
                  <div className="mt-2 p-2.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                    <span>{weekendWarning}</span>
                  </div>
                )}
              </div>

              <div>
                <label className="label block mb-1">Number of Days to Count</label>
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={daysCount}
                  onChange={(e) => setDaysCount(Number(e.target.value))}
                  className="w-full bg-black/30 border border-[var(--border)] rounded px-3 py-2 text-xs font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label block mb-1">Counting Mode</label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as CountingMode)}
                    className="w-full bg-black/30 border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                  >
                    <option value="court" className="bg-[#161618]">Court Days (Skip Weekends &amp; Holidays)</option>
                    <option value="calendar" className="bg-[#161618]">Calendar Days (Intervening Counted)</option>
                  </select>
                </div>

                <div>
                  <label className="label block mb-1">Counting Direction</label>
                  <select
                    value={direction}
                    onChange={(e) => setDirection(e.target.value as Direction)}
                    className="w-full bg-black/30 border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                  >
                    <option value="forward" className="bg-[#161618]">Forward (From Service)</option>
                    <option value="backward" className="bg-[#161618]">Backward (Prior to Hearing)</option>
                  </select>
                </div>
              </div>

              <button
                onClick={handleCalculateDeadline}
                className="w-full py-2.5 rounded text-xs font-mono-code font-bold uppercase tracking-wider bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer"
              >
                <span>Compute Judicial Deadline</span>
              </button>
            </div>

            <div className="p-3 rounded bg-black/30 border border-[var(--border)] text-[11px] text-[var(--ink-muted)] space-y-1">
              <strong className="text-[var(--ink)] block">Rule Insight (CR 6a):</strong>
              <div>• Under CR 6(a), when the period of time prescribed or allowed is less than 7 days, intermediate Saturdays, Sundays and legal holidays are excluded in the computation.</div>
              <div>• If a period ends on a weekend or holiday, it automatically rolls forward to the next judicial business day.</div>
            </div>
          </div>

          {/* Results Table */}
          <div className="lg:col-span-7 p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-4">
            {deadlineResult ? (
              <div className="space-y-4">
                <div className="p-4 rounded-md bg-black/40 border border-[var(--accent)] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono-code uppercase text-[var(--accent)] font-bold">
                      Official Filing / Response Cutoff:
                    </span>
                    <div className="font-oswald text-2xl font-bold text-[var(--ink)] mt-0.5">
                      {deadlineResult.formatted}
                    </div>
                  </div>
                  {deadlineResult.rolledForward && (
                    <span className="text-[10px] font-mono-code px-2 py-1 rounded bg-yellow-500/10 text-yellow-400 border border-yellow-500/30">
                      Rolled Forward (Holiday/Weekend)
                    </span>
                  )}
                </div>

                <h4 className="font-oswald text-sm font-bold text-[var(--ink)] uppercase flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>Step-by-Step Judicial Calendar Walk</span>
                </h4>

                <div className="max-h-72 overflow-y-auto border border-[var(--border)] rounded divide-y divide-[var(--border)] bg-black/20 text-xs font-mono-code">
                  {deadlineResult.steps.map((s, idx) => (
                    <div
                      key={idx}
                      className={`p-2 flex items-center justify-between ${
                        s.counted ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)] bg-black/40 line-through'
                      }`}
                    >
                      <span>{s.date}</span>
                      <span className={s.counted ? 'text-[var(--accent)]' : 'text-red-400'}>
                        {s.reason}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center p-8 text-xs text-[var(--ink-muted)]">
                Enter parameters to compute your court deadline.
              </div>
            )}
          </div>
        </div>
      )}

      {/* GR 22 REDACTION SCANNER */}
      {activeTool === 'redaction' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-oswald text-base font-bold text-[var(--ink)] uppercase flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[var(--accent)]" />
                <span>Declaration Text Scanner</span>
              </h3>
              <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-black/40 text-[var(--accent)] border border-[var(--border)]">
                Washington GR 22
              </span>
            </div>

            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              Washington General Rule 22 strictly forbids placing full SSNs, financial account numbers, dates of birth, or minors' names into public declarations. Paste your text below to scan for sensitive data:
            </p>

            <textarea
              rows={6}
              value={redactionText}
              onChange={(e) => setRedactionText(e.target.value)}
              placeholder="Paste declaration facts or motion statements here..."
              className="w-full bg-black/30 border border-[var(--border)] rounded p-3 text-xs text-[var(--ink)] font-mono-code focus:outline-none focus:border-[var(--accent)]"
            />

            <button
              onClick={handleScanText}
              className="w-full py-2.5 rounded text-xs font-mono-code font-bold uppercase tracking-wider bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer"
            >
              <span>Scan for Privacy Violations</span>
            </button>
          </div>

          <div className="lg:col-span-6 p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-oswald text-base font-bold text-[var(--ink)] uppercase">
                Privacy Findings ({findings.length})
              </h3>
              <span className="text-xs text-[var(--ink-muted)]">
                {findings.length === 0 ? 'All clear' : 'Attention needed'}
              </span>
            </div>

            {findings.length === 0 ? (
              <div className="p-6 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <div>
                  <strong className="block font-bold">No Restricted Identifiers Detected</strong>
                  <span className="text-[var(--ink-muted)]">
                    No obvious SSNs, financial accounts, or birth dates found in the scanned text.
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {findings.map((f, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded bg-black/30 border border-red-500/30 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-code font-bold text-red-400">
                        {f.label}
                      </span>
                      <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-red-500/20 text-red-300">
                        "{f.match}"
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                      {f.guidance}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="p-3 rounded bg-black/30 border border-[var(--border)] text-[11px] text-[var(--ink-muted)]">
              <strong>Where do these go?</strong> File sensitive identifiers on the sealed <em>Confidential Information Form (FL All Family 001)</em>, which is kept in a confidential envelope by the court clerk and is not viewable by the public.
            </div>
          </div>
        </div>
      )}

      {/* AI ASSISTANT TOOL */}
      {activeTool === 'assistant' && (
        <div className="p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-4 max-w-4xl mx-auto">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-[var(--accent)]" />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-oswald text-lg font-bold text-[var(--ink)]">
                    Washington Procedural Information Assistant
                  </h3>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-mono-code uppercase font-bold">
                    100% Free
                  </span>
                </div>
                <span className="text-[10px] font-mono-code text-[var(--ink-muted)]">
                  Powered by Gemini • Strictly conforms to Washington GR 24 (Procedural info only)
                </span>
              </div>
            </div>
          </div>

          {/* Chat Window */}
          <div className="h-80 overflow-y-auto space-y-3 p-4 rounded bg-black/30 border border-[var(--border)] text-xs">
            {chatMessages.map((m, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`p-3 rounded-lg max-w-[85%] leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[var(--accent)] text-[#0D0D0E] font-medium'
                      : 'bg-black/50 border border-[var(--border)] text-[var(--ink)]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="text-xs font-mono-code text-[var(--accent)] animate-pulse">
                Consulting Washington court procedural rules...
              </div>
            )}
            {chatError && (
              <div className="p-2 rounded bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                {chatError}
              </div>
            )}
          </div>

          {/* Chat Input */}
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about court procedure, rule names, or form numbers (e.g. How do I serve a divorce petition?)"
              className="flex-1 bg-black/40 border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--ink)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              className="px-4 py-2 rounded text-xs font-mono-code font-bold uppercase bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
