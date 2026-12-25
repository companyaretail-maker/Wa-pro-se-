import React, { useState } from 'react';
import { Check, Copy, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type { CaseMatter, ExhibitItem } from '../types/legal';

interface ExhibitsHearingTabProps {
  activeCase: CaseMatter;
  onUpdateCase: (updated: CaseMatter) => void;
}

const ETIQUETTE_CHECKS = [
  {
    id: 'three_copies',
    label:
      '3 Complete Exhibit Sets: Judge working copy, opposing party copy, and your own copy.',
  },
  {
    id: 'redacted_gr31',
    label:
      'GR 31 Redaction Verified: Full SSNs, bank account numbers, and minor birthdates masked.',
  },
  {
    id: 'working_copies',
    label:
      'Local Court Working Copies Delivered: Submitted to Judge’s mailbox / portal by LCR deadline.',
  },
  {
    id: 'arrive_early',
    label:
      'Arrival & Courtroom Check-In: Plan to arrive 30 minutes early to check in with the bailiff/clerk.',
  },
];

export const ExhibitsHearingTab: React.FC<ExhibitsHearingTabProps> = ({
  activeCase,
  onUpdateCase,
}) => {
  const [exTitle, setExTitle] = useState('');
  const [exCategory, setExCategory] =
    useState<ExhibitItem['category']>('Contract / Lease');
  const [exDate, setExDate] = useState('2026-05-01');
  const [exDesc, setExDesc] = useState('');
  const [copiedIndex, setCopiedIndex] = useState(false);

  const handleAddExhibit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exTitle.trim()) return;
    const nextNum = activeCase.exhibits.length + 1;
    const created: ExhibitItem = {
      id: `ex-${Date.now()}`,
      label: `Ex. ${nextNum}`,
      title: exTitle.trim(),
      category: exCategory,
      dateObtained: exDate,
      redactedGR31: false,
      authenticated: false,
      includedInPacket: true,
      description:
        exDesc.trim() || 'Supporting documentary exhibit for hearing binder.',
    };
    onUpdateCase({
      ...activeCase,
      exhibits: [...activeCase.exhibits, created],
    });
    setExTitle('');
    setExDesc('');
  };

  const toggleExhibitFlag = (
    id: string,
    field: 'redactedGR31' | 'authenticated' | 'includedInPacket'
  ) => {
    onUpdateCase({
      ...activeCase,
      exhibits: activeCase.exhibits.map((ex) =>
        ex.id === id ? { ...ex, [field]: !ex[field] } : ex
      ),
    });
  };

  const removeExhibit = (id: string) => {
    onUpdateCase({
      ...activeCase,
      exhibits: activeCase.exhibits.filter((ex) => ex.id !== id),
    });
  };

  const updateOutline = (
    field: 'openingStatement' | 'keyFacts' | 'legalBasis' | 'requestedRelief',
    value: string
  ) => {
    onUpdateCase({
      ...activeCase,
      hearingOutline: {
        ...activeCase.hearingOutline,
        [field]: value,
      },
    });
  };

  const toggleEtiquette = (checkId: string) => {
    const current = activeCase.hearingOutline.checkedEtiquette;
    const next = current.includes(checkId)
      ? current.filter((c) => c !== checkId)
      : [...current, checkId];
    onUpdateCase({
      ...activeCase,
      hearingOutline: {
        ...activeCase.hearingOutline,
        checkedEtiquette: next,
      },
    });
  };

  const copyExhibitIndex = async () => {
    const lines = activeCase.exhibits
      .filter((e) => e.includedInPacket)
      .map(
        (e) =>
          `${e.label} — ${e.title} (${e.category}, ${e.dateObtained}): ${e.description}`
      );
    const text = `EXHIBIT LIST — ${activeCase.petitionerName} v. ${activeCase.respondentName} (No. ${activeCase.causeNumber})\n\n${lines.join('\n')}`;
    await navigator.clipboard.writeText(text);
    setCopiedIndex(true);
    setTimeout(() => setCopiedIndex(false), 2000);
  };

  return (
    <div className="space-y-8">
      {/* Exhibit Binder & GR 31 Redaction Tracker */}
      <section className="bg-white border border-[#E2E0D8] rounded-xl p-6 lg:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#E2E0D8]">
          <div>
            <h1 className="text-2xl font-semibold text-[#141E28]">
              Evidence & GR 31 Exhibit Binder
            </h1>
            <p className="text-sm text-[#5A6572] mt-1">
              Organize exhibits, verify Washington GR 31 redaction of personal
              identifiers, and build your 3-copy hearing index.
            </p>
          </div>
          <button
            type="button"
            onClick={copyExhibitIndex}
            className="h-10 px-4 text-sm font-medium rounded-lg border border-[#D7D4CA] bg-white text-[#141E28] hover:bg-[#F8F7F4] transition-colors inline-flex items-center gap-2 whitespace-nowrap self-start"
          >
            {copiedIndex ? (
              <Check className="w-4 h-4 text-[#16A34A]" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span>
              {copiedIndex ? 'Copied Exhibit List' : 'Copy Exhibit Index'}
            </span>
          </button>
        </div>

        {/* Add Exhibit Form */}
        <form
          onSubmit={handleAddExhibit}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-[#F8F7F4] border border-[#E2E0D8] rounded-xl p-4"
        >
          <div className="md:col-span-4">
            <input
              type="text"
              required
              placeholder="Exhibit Title (e.g., Certified Rent Ledger)"
              value={exTitle}
              onChange={(e) => setExTitle(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-white focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={exCategory}
              onChange={(e) =>
                setExCategory(e.target.value as ExhibitItem['category'])
              }
              className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-white focus:outline-none"
            >
              <option value="Contract / Lease">Contract / Lease</option>
              <option value="Correspondence">Correspondence</option>
              <option value="Payment / Receipt">Payment / Receipt</option>
              <option value="Photo / Inspection">Photo / Inspection</option>
              <option value="Sworn Statement">Sworn Statement</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <input
              type="date"
              value={exDate}
              onChange={(e) => setExDate(e.target.value)}
              className="w-full h-10 px-3 text-sm font-mono border border-[#D7D4CA] rounded-lg bg-white focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <button
              type="submit"
              className="w-full h-10 px-4 text-sm font-medium rounded-lg bg-[#1B4D3E] text-white hover:bg-[#153D31] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add Exhibit</span>
            </button>
          </div>
          <div className="md:col-span-12">
            <input
              type="text"
              placeholder="What fact does this exhibit prove? (optional)"
              value={exDesc}
              onChange={(e) => setExDesc(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-white focus:outline-none"
            />
          </div>
        </form>

        {/* Exhibits Table */}
        {activeCase.exhibits.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#5A6572]">
            No exhibits logged yet. Add leases, emails, receipts, or photos above
            to track GR 31 redaction.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E0D8] text-xs font-medium text-[#5A6572]">
                  <th className="py-3 pr-4">Label</th>
                  <th className="py-3 px-4">Exhibit & Proving Fact</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">GR 31 Redacted</th>
                  <th className="py-3 px-4">In Packet</th>
                  <th className="py-3 pl-4 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE4] text-sm">
                {activeCase.exhibits.map((ex) => (
                  <tr key={ex.id} className="hover:bg-[#F8F7F4]/70">
                    <td className="py-3.5 pr-4 font-mono font-semibold text-[#1B4D3E] whitespace-nowrap">
                      {ex.label}
                    </td>
                    <td className="py-3.5 px-4 min-w-[260px]">
                      <p className="font-medium text-[#141E28]">{ex.title}</p>
                      <p className="text-xs text-[#5A6572] mt-0.5">
                        {ex.category} · {ex.description}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-[#4A5563] whitespace-nowrap">
                      {ex.dateObtained}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleExhibitFlag(ex.id, 'redactedGR31')}
                        className={`text-xs font-medium inline-flex items-center gap-1.5 ${
                          ex.redactedGR31
                            ? 'text-[#16A34A]'
                            : 'text-[#9A6B16]'
                        }`}
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>
                          {ex.redactedGR31 ? 'Verified' : 'Needs Check'}
                        </span>
                      </button>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        aria-label={`Include ${ex.title} in hearing packet`}
                        checked={ex.includedInPacket}
                        onChange={() =>
                          toggleExhibitFlag(ex.id, 'includedInPacket')
                        }
                        className="w-4 h-4 accent-[#1B4D3E]"
                      />
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => removeExhibit(ex.id)}
                        aria-label={`Remove ${ex.title}`}
                        className="p-1.5 text-[#7B8694] hover:text-[#B91C1C]"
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

      {/* Hearing Script & Courtroom Etiquette */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 bg-white border border-[#E2E0D8] rounded-xl p-6 lg:p-8 space-y-5">
          <div className="pb-4 border-b border-[#E2E0D8]">
            <h2 className="text-xl font-semibold text-[#141E28]">
              3-Minute Oral Argument Outline
            </h2>
            <p className="text-xs text-[#5A6572] mt-1">
              Keep your presentation concise: state the issue, key exhibit
              facts, Washington statute/rule, and exact order requested.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A5563] mb-1">
              1. Opening Summary (“Your Honor, this matter concerns…”)
            </label>
            <textarea
              rows={3}
              value={activeCase.hearingOutline.openingStatement}
              onChange={(e) =>
                updateOutline('openingStatement', e.target.value)
              }
              className="w-full p-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30 leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A5563] mb-1">
              2. Core Facts & Exhibit Citations
            </label>
            <textarea
              rows={3}
              value={activeCase.hearingOutline.keyFacts}
              onChange={(e) => updateOutline('keyFacts', e.target.value)}
              className="w-full p-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30 leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A5563] mb-1">
              3. Governing RCW / Court Rule
            </label>
            <textarea
              rows={2}
              value={activeCase.hearingOutline.legalBasis}
              onChange={(e) => updateOutline('legalBasis', e.target.value)}
              className="w-full p-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30 leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A5563] mb-1">
              4. Exact Relief Requested
            </label>
            <textarea
              rows={2}
              value={activeCase.hearingOutline.requestedRelief}
              onChange={(e) => updateOutline('requestedRelief', e.target.value)}
              className="w-full p-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30 leading-relaxed"
            />
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-[#E2E0D8] rounded-xl p-6 lg:p-8 space-y-4">
          <div className="pb-4 border-b border-[#E2E0D8]">
            <h2 className="text-xl font-semibold text-[#141E28]">
              Washington Courtroom Readiness
            </h2>
            <p className="text-xs text-[#5A6572] mt-1">
              Standard protocol for Superior & District Court motion calendars.
            </p>
          </div>

          <ul className="divide-y divide-[#ECEAE4]">
            {ETIQUETTE_CHECKS.map((item) => {
              const checked =
                activeCase.hearingOutline.checkedEtiquette.includes(item.id);
              return (
                <li key={item.id} className="py-3.5">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleEtiquette(item.id)}
                      className="mt-1 w-4 h-4 accent-[#1B4D3E] shrink-0"
                    />
                    <span
                      className={`text-sm leading-relaxed ${
                        checked
                          ? 'text-[#7B8694] line-through'
                          : 'text-[#141E28]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
};
