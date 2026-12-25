import React, { useMemo, useState } from 'react';
import { Calendar, Check, Plus, Trash2 } from 'lucide-react';
import type { CaseMatter, DeadlineItem } from '../types/legal';
import {
  DEADLINE_PRESETS,
  calculateWACourtDeadline,
} from '../data/waLegalData';

interface DeadlinesTabProps {
  activeCase: CaseMatter;
  onUpdateCase: (updated: CaseMatter) => void;
}

export const DeadlinesTab: React.FC<DeadlinesTabProps> = ({
  activeCase,
  onUpdateCase,
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState(
    DEADLINE_PRESETS[0].id
  );
  const [triggerDate, setTriggerDate] = useState('2026-05-28');
  const [servedByMail, setServedByMail] = useState(false);
  const [customDays, setCustomDays] = useState(20);
  const [customDirection, setCustomDirection] = useState<'after' | 'before'>(
    'after'
  );
  const [customMethod, setCustomMethod] = useState<'calendar' | 'court'>(
    'calendar'
  );
  const [useCustomRule, setUseCustomRule] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'All' | 'Upcoming' | 'Due Soon' | 'Completed'
  >('All');

  const activePreset = useMemo(
    () =>
      DEADLINE_PRESETS.find((p) => p.id === selectedPresetId) ??
      DEADLINE_PRESETS[0],
    [selectedPresetId]
  );

  const calculation = useMemo(() => {
    const days = useCustomRule ? Math.max(1, customDays) : activePreset.days;
    const direction = useCustomRule ? customDirection : activePreset.direction;
    const method = useCustomRule ? customMethod : activePreset.countMethod;
    return calculateWACourtDeadline(
      triggerDate,
      days,
      direction,
      method,
      servedByMail
    );
  }, [
    activePreset,
    customDays,
    customDirection,
    customMethod,
    servedByMail,
    triggerDate,
    useCustomRule,
  ]);

  const handleAddCalculatedToDocket = () => {
    const title = useCustomRule
      ? customTitle.trim() || `Custom Filing Deadline (${customDays} days)`
      : activePreset.label;
    const citation = useCustomRule
      ? `WA CR 6 (${customMethod} days)`
      : activePreset.ruleCitation;

    const newDeadline: DeadlineItem = {
      id: `dl-${Date.now()}`,
      title,
      ruleCitation: citation,
      triggerDate,
      dueDate: calculation.dueDate,
      status: 'Upcoming',
      notes: calculation.explanation,
    };

    onUpdateCase({
      ...activeCase,
      deadlines: [newDeadline, ...activeCase.deadlines],
    });
    if (useCustomRule) setCustomTitle('');
  };

  const cycleStatus = (id: string) => {
    const order: DeadlineItem['status'][] = [
      'Upcoming',
      'Due Soon',
      'Completed',
    ];
    onUpdateCase({
      ...activeCase,
      deadlines: activeCase.deadlines.map((d) => {
        if (d.id !== id) return d;
        const nextIdx = (order.indexOf(d.status) + 1) % order.length;
        return { ...d, status: order[nextIdx] };
      }),
    });
  };

  const deleteDeadline = (id: string) => {
    onUpdateCase({
      ...activeCase,
      deadlines: activeCase.deadlines.filter((d) => d.id !== id),
    });
  };

  const filteredDeadlines = useMemo(() => {
    const list =
      statusFilter === 'All'
        ? activeCase.deadlines
        : activeCase.deadlines.filter((d) => d.status === statusFilter);
    return [...list].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [activeCase.deadlines, statusFilter]);

  return (
    <div className="space-y-8">
      {/* CR 6 Calculator */}
      <section className="bg-white border border-[#E2E0D8] rounded-xl p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-[#E2E0D8]">
          <div>
            <h1 className="text-2xl font-semibold text-[#141E28]">
              Washington CR 6 Statutory Deadline Calculator
            </h1>
            <p className="text-sm text-[#5A6572] mt-1">
              Applies WA Civil Rule 6(a) day-counting, RCW 1.16.050 state legal
              holidays, and CR 6(e) +3-day mail service extensions.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#F1EFEA] rounded-lg self-start">
            <button
              type="button"
              onClick={() => setUseCustomRule(false)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                !useCustomRule
                  ? 'bg-white text-[#141E28] shadow-sm'
                  : 'text-[#5A6572] hover:text-[#141E28]'
              }`}
            >
              WA Rule Presets
            </button>
            <button
              type="button"
              onClick={() => setUseCustomRule(true)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                useCustomRule
                  ? 'bg-white text-[#141E28] shadow-sm'
                  : 'text-[#5A6572] hover:text-[#141E28]'
              }`}
            >
              Custom Day Count
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5">
            {!useCustomRule ? (
              <div>
                <label className="block text-xs font-medium text-[#4A5563] mb-1.5">
                  Select Washington Court Rule or Filing Event
                </label>
                <select
                  value={selectedPresetId}
                  onChange={(e) => setSelectedPresetId(e.target.value)}
                  className="w-full h-11 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
                >
                  {DEADLINE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} ({p.ruleCitation})
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-[#5A6572] leading-relaxed">
                  {activePreset.description}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-[#4A5563] mb-1">
                    Deadline Description
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Serve Interrogatory Responses (CR 33)"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A5563] mb-1">
                    Number of Days
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={customDays}
                    onChange={(e) => setCustomDays(Number(e.target.value) || 1)}
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A5563] mb-1">
                    Direction
                  </label>
                  <select
                    value={customDirection}
                    onChange={(e) =>
                      setCustomDirection(e.target.value as 'after' | 'before')
                    }
                    className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
                  >
                    <option value="after">After Trigger Date</option>
                    <option value="before">Before Hearing Date</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A5563] mb-1">
                    Counting Method
                  </label>
                  <select
                    value={customMethod}
                    onChange={(e) =>
                      setCustomMethod(e.target.value as 'calendar' | 'court')
                    }
                    className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
                  >
                    <option value="calendar">Calendar Days</option>
                    <option value="court">Court Days Only</option>
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div>
                <label className="block text-xs font-medium text-[#4A5563] mb-1.5">
                  {(!useCustomRule && activePreset.direction === 'before') ||
                  (useCustomRule && customDirection === 'before')
                    ? 'Scheduled Hearing Date'
                    : 'Date of Service or Entry'}
                </label>
                <input
                  type="date"
                  value={triggerDate}
                  onChange={(e) => setTriggerDate(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
                />
              </div>

              <label className="h-10 px-3.5 border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={servedByMail}
                  onChange={(e) => setServedByMail(e.target.checked)}
                  className="w-4 h-4 accent-[#1B4D3E]"
                />
                <span className="text-sm text-[#141E28]">
                  Served by USPS Mail (+3 days CR 6(e))
                </span>
              </label>
            </div>
          </div>

          {/* Calculated Output Panel */}
          <div className="lg:col-span-5 bg-[#F8F7F4] border border-[#E2E0D8] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between text-xs text-[#5A6572]">
              <span>Calculated Statutory Due Date</span>
              <span className="font-mono text-[#1B4D3E]">
                {useCustomRule ? 'WA CR 6' : activePreset.ruleCitation}
              </span>
            </div>
            <div>
              <p className="text-3xl font-semibold font-mono tabular-nums text-[#141E28]">
                {calculation.formattedDueDate}
              </p>
              <p className="text-sm text-[#4A5563] mt-1">
                {calculation.dayOfWeek} · Court business day
              </p>
            </div>
            <p className="text-xs text-[#5A6572] leading-relaxed border-t border-[#E2E0D8] pt-3">
              {calculation.explanation}
            </p>
            <button
              type="button"
              onClick={handleAddCalculatedToDocket}
              className="w-full h-10 px-4 text-sm font-medium rounded-lg bg-[#1B4D3E] text-white hover:bg-[#153D31] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add to Case Docket</span>
            </button>
          </div>
        </div>
      </section>

      {/* Case Docket Table */}
      <section className="bg-white border border-[#E2E0D8] rounded-xl p-6 lg:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#E2E0D8]">
          <div>
            <h2 className="text-xl font-semibold text-[#141E28]">
              Case Docket & Deadline Tracker
            </h2>
            <p className="text-sm text-[#5A6572] mt-0.5">
              Click any status label to advance from Upcoming to Due Soon or
              Completed.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#F1EFEA] rounded-lg self-start">
            {(['All', 'Upcoming', 'Due Soon', 'Completed'] as const).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    statusFilter === tab
                      ? 'bg-white text-[#141E28] shadow-sm'
                      : 'text-[#5A6572] hover:text-[#141E28]'
                  }`}
                >
                  {tab}
                </button>
              )
            )}
          </div>
        </div>

        {filteredDeadlines.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <Calendar className="w-8 h-8 text-[#8C96A3] mx-auto" />
            <p className="text-sm font-medium text-[#141E28]">
              No deadlines match this view
            </p>
            <p className="text-xs text-[#5A6572]">
              Use the WA CR 6 Calculator above to compute and save your next
              filing deadline.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E0D8] text-xs font-medium text-[#5A6572]">
                  <th className="py-3 pr-4">Due Date</th>
                  <th className="py-3 px-4">Task & Notes</th>
                  <th className="py-3 px-4">Rule</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 pl-4 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE4] text-sm">
                {filteredDeadlines.map((dl) => (
                  <tr
                    key={dl.id}
                    className="hover:bg-[#F8F7F4]/70 transition-colors"
                  >
                    <td className="py-3.5 pr-4 font-mono tabular-nums whitespace-nowrap text-[#141E28] font-medium">
                      {dl.dueDate}
                    </td>
                    <td className="py-3.5 px-4 min-w-[240px]">
                      <p
                        className={`font-medium ${
                          dl.status === 'Completed'
                            ? 'line-through text-[#7B8694]'
                            : 'text-[#141E28]'
                        }`}
                      >
                        {dl.title}
                      </p>
                      <p className="text-xs text-[#5A6572] mt-0.5">
                        {dl.notes}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#1B4D3E] whitespace-nowrap">
                      {dl.ruleCitation}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => cycleStatus(dl.id)}
                        className={`inline-flex items-center gap-1.5 text-xs font-medium underline-offset-4 hover:underline ${
                          dl.status === 'Completed'
                            ? 'text-[#16A34A]'
                            : dl.status === 'Due Soon'
                            ? 'text-[#9A6B16]'
                            : 'text-[#141E28]'
                        }`}
                      >
                        {dl.status === 'Completed' && (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>{dl.status}</span>
                      </button>
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      <button
                        type="button"
                        aria-label={`Delete ${dl.title}`}
                        onClick={() => deleteDeadline(dl.id)}
                        className="p-1.5 text-[#7B8694] hover:text-[#B91C1C] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
