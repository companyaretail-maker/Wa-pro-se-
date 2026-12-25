import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, FileText, Printer, Save, Trash2 } from 'lucide-react';
import type {
  CaseMatter,
  PleadingDraft,
  PleadingTemplateType,
} from '../types/legal';

interface PleadingBuilderTabProps {
  activeCase: CaseMatter;
  onUpdateCase: (updated: CaseMatter) => void;
  prefilledTemplate?: {
    templateType: PleadingTemplateType;
    title: string;
    reliefRequested: string;
    factsBody: string;
  } | null;
  onConsumePrefill?: () => void;
}

const TEMPLATE_DEFAULTS: Record<
  PleadingTemplateType,
  { title: string; relief: string; body: string }
> = {
  'Notice of Appearance (Pro Se)': {
    title: 'NOTICE OF APPEARANCE (PRO SE)',
    relief:
      'Please take notice that the undersigned appears self-represented (Pro Se) in this action and requests that all further pleadings and notices be served at the address listed below.',
    body: '1. The undersigned party hereby enters a formal appearance as a self-represented litigant pursuant to Washington Civil Rule 4(a)(3) and CR 70.1.\n2. All future pleadings, motions, orders, and notices in this cause should be served upon the undersigned at the Washington mailing address and email listed below.',
  },
  'Answer & Affirmative Defenses': {
    title: 'DEFENDANT’S ANSWER AND AFFIRMATIVE DEFENSES',
    relief:
      'Defendant respectfully requests that the Court dismiss Plaintiff’s claims with prejudice, enter judgment in favor of Defendant, and award statutory costs.',
    body: '1. ADMISSIONS AND DENIALS: Defendant denies each and every allegation contained in Plaintiff’s Complaint not expressly admitted herein.\n2. AFFIRMATIVE DEFENSES (WA CR 8(c)): Without assuming the burden of proof where it rests with Plaintiff, Defendant asserts: (a) Failure to state a claim upon which relief can be granted; (b) Accord, satisfaction, and/or payment in full; (c) Failure to mitigate damages; and (d) Waiver and estoppel.\n3. RESERVATION OF RIGHTS: Defendant reserves the right to assert additional defenses revealed through discovery.',
  },
  'Motion & Declaration for Fee Waiver (GR 34)': {
    title:
      'MOTION AND DECLARATION FOR WAIVER OF CIVIL FILING FEES AND SURCHARGES (GR 34)',
    relief:
      'Pursuant to Washington General Rule 34, the moving party respectfully requests an Order waiving all civil filing fees, clerk surcharges, and service costs in this matter.',
    body: '1. I am the self-represented party in this civil matter and cannot afford to pay the court filing fees without sacrificing basic household necessities.\n2. My household income is at or below 125% of the Federal Poverty Guidelines, or I currently receive qualifying means-tested public assistance as detailed below.\n3. I submit this declaration in support of a fee waiver under GR 34(a)(3) and request immediate entry of the proposed Order.',
  },
  'General Motion & Declaration (CR 7)': {
    title: 'MOTION AND DECLARATION IN SUPPORT OF RELIEF REQUESTED',
    relief:
      'The moving party respectfully requests an Order granting the relief detailed below pursuant to applicable Washington Civil Rules and statutes.',
    body: '1. BASIS FOR MOTION: I am the self-represented party in the above-captioned matter and have personal knowledge of the facts stated herein.\n2. STATEMENT OF FACTS: [State chronological facts clearly with dates, amounts, and references to labeled Exhibits 1, 2, etc.]\n3. LEGAL AUTHORITY: Under the Revised Code of Washington and Washington Civil Rules, the relief requested is just and supported by the attached evidence.',
  },
  'Certificate of Service (CR 5)': {
    title: 'DECLARATION / CERTIFICATE OF SERVICE (WA CR 5)',
    relief:
      'Certification under penalty of perjury that true and correct copies of the accompanying court filings were served on all parties of record.',
    body: '1. I am over the age of 18, competent to testify, and make this declaration based on personal knowledge.\n2. On the date stated below, I caused a true and correct copy of the foregoing pleading(s) to be served upon the opposing party / counsel of record via [USPS First-Class Mail, postage prepaid / Hand Delivery / Consented Electronic Service under CR 5(b)(7)].\n3. Service was directed to the last known service address of record.',
  },
};

export const PleadingBuilderTab: React.FC<PleadingBuilderTabProps> = ({
  activeCase,
  onUpdateCase,
  prefilledTemplate,
  onConsumePrefill,
}) => {
  const [templateType, setTemplateType] = useState<PleadingTemplateType>(
    'General Motion & Declaration (CR 7)'
  );
  const [docTitle, setDocTitle] = useState(
    activeCase.drafts[0]?.title ||
      TEMPLATE_DEFAULTS['General Motion & Declaration (CR 7)'].title
  );
  const [reliefRequested, setReliefRequested] = useState(
    activeCase.drafts[0]?.reliefRequested ||
      TEMPLATE_DEFAULTS['General Motion & Declaration (CR 7)'].relief
  );
  const [factsBody, setFactsBody] = useState(
    activeCase.drafts[0]?.factsBody ||
      TEMPLATE_DEFAULTS['General Motion & Declaration (CR 7)'].body
  );
  const [signingCity, setSigningCity] = useState(
    activeCase.drafts[0]?.signingCity ||
      activeCase.filingCity.replace(', WA', '') ||
      'Seattle'
  );
  const [signingDate, setSigningDate] = useState(
    activeCase.drafts[0]?.signingDate || new Date().toISOString().slice(0, 10)
  );
  const [serviceAddress, setServiceAddress] = useState(
    '1420 E Pike St, Unit 408, Seattle, WA 98122'
  );
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (prefilledTemplate) {
      setTemplateType(prefilledTemplate.templateType);
      setDocTitle(prefilledTemplate.title);
      setReliefRequested(prefilledTemplate.reliefRequested);
      setFactsBody(prefilledTemplate.factsBody);
      onConsumePrefill?.();
    }
  }, [prefilledTemplate, onConsumePrefill]);

  const handleTemplateSwitch = (nextType: PleadingTemplateType) => {
    setTemplateType(nextType);
    setDocTitle(TEMPLATE_DEFAULTS[nextType].title);
    setReliefRequested(TEMPLATE_DEFAULTS[nextType].relief);
    setFactsBody(TEMPLATE_DEFAULTS[nextType].body);
  };

  const courtHeaderLine =
    activeCase.courtLevel === 'Superior Court'
      ? `IN THE SUPERIOR COURT OF THE STATE OF WASHINGTON\nIN AND FOR THE COUNTY OF ${activeCase.county.toUpperCase()}`
      : `IN THE ${activeCase.courtLevel.toUpperCase()} OF THE STATE OF WASHINGTON\nIN AND FOR ${activeCase.county.toUpperCase()} COUNTY`;

  const signerName =
    activeCase.partyRole === 'Plaintiff / Petitioner'
      ? activeCase.petitionerName
      : activeCase.respondentName;

  const buildPlainText = () => {
    return `${courtHeaderLine}

${activeCase.petitionerName},
                    Plaintiff / Petitioner,
        v.                                      No. ${activeCase.causeNumber}

${activeCase.respondentName},                    ${docTitle}
                    Defendant / Respondent.
________________________________________________________________________

I. RELIEF REQUESTED
${reliefRequested}

II. STATEMENT OF FACTS & DECLARATION
${factsBody}

I declare under penalty of perjury under the laws of the State of Washington that the foregoing is true and correct.

Signed at ${signingCity}, Washington, on ${signingDate}.

____________________________________
${signerName}, Pro Se
Service Address: ${serviceAddress}
`;
  };

  const handleSaveDraft = () => {
    const newDraft: PleadingDraft = {
      id: `draft-${Date.now()}`,
      templateType,
      title: docTitle,
      reliefRequested,
      factsBody,
      signingCity,
      signingDate,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onUpdateCase({
      ...activeCase,
      drafts: [newDraft, ...activeCase.drafts],
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleLoadDraft = (draft: PleadingDraft) => {
    setTemplateType(draft.templateType);
    setDocTitle(draft.title);
    setReliefRequested(draft.reliefRequested);
    setFactsBody(draft.factsBody);
    setSigningCity(draft.signingCity);
    setSigningDate(draft.signingDate);
  };

  const handleDeleteDraft = (draftId: string) => {
    onUpdateCase({
      ...activeCase,
      drafts: activeCase.drafts.filter((d) => d.id !== draftId),
    });
  };

  const handleCopyText = async () => {
    await navigator.clipboard.writeText(buildPlainText());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([buildPlainText()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${docTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const lineNumbers = Array.from({ length: 28 }, (_, i) => i + 1);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
      {/* Left 5 cols: Pleading Controls & Saved Drafts */}
      <div className="xl:col-span-5 space-y-6 no-print">
        <section className="bg-white border border-[#E2E0D8] rounded-xl p-6 space-y-5">
          <div className="border-b border-[#E2E0D8] pb-4">
            <h1 className="text-xl font-semibold text-[#141E28]">
              GR 14 Court Pleading Builder
            </h1>
            <p className="text-xs text-[#5A6572] mt-1">
              Formats captions, 28-line pleading paper, and RCW 9A.72.085
              declarations for Washington State filing.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A5563] mb-1.5">
              Pleading Template
            </label>
            <select
              value={templateType}
              onChange={(e) =>
                handleTemplateSwitch(e.target.value as PleadingTemplateType)
              }
              className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
            >
              {Object.keys(TEMPLATE_DEFAULTS).map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A5563] mb-1.5">
              Document Caption Title
            </label>
            <input
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A5563] mb-1.5">
              I. Relief Requested
            </label>
            <textarea
              rows={3}
              value={reliefRequested}
              onChange={(e) => setReliefRequested(e.target.value)}
              className="w-full p-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30 leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A5563] mb-1.5">
              II. Statement of Facts & Legal Grounds
            </label>
            <textarea
              rows={7}
              value={factsBody}
              onChange={(e) => setFactsBody(e.target.value)}
              className="w-full p-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30 leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A5563] mb-1">
                City Executed (WA)
              </label>
              <input
                type="text"
                value={signingCity}
                onChange={(e) => setSigningCity(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5563] mb-1">
                Date Signed
              </label>
              <input
                type="date"
                value={signingDate}
                onChange={(e) => setSigningDate(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A5563] mb-1">
              Pro Se Service Address & Contact
            </label>
            <input
              type="text"
              value={serviceAddress}
              onChange={(e) => setServiceAddress(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="pt-2 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleSaveDraft}
              className="h-10 px-4 text-sm font-medium rounded-lg bg-[#1B4D3E] text-white hover:bg-[#153D31] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              {savedNotice ? (
                <Check className="w-4 h-4" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{savedNotice ? 'Saved to Case' : 'Save Draft'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-10 px-4 text-sm font-medium rounded-lg border border-[#D7D4CA] bg-white text-[#141E28] hover:bg-[#F8F7F4] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={handleCopyText}
              className="h-10 px-3.5 text-sm font-medium rounded-lg border border-[#D7D4CA] bg-white text-[#141E28] hover:bg-[#F8F7F4] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-4 h-4 text-[#16A34A]" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="h-10 px-3.5 text-sm font-medium rounded-lg border border-[#D7D4CA] bg-white text-[#141E28] hover:bg-[#F8F7F4] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>.TXT</span>
            </button>
          </div>
        </section>

        {/* Saved Drafts List */}
        <section className="bg-white border border-[#E2E0D8] rounded-xl p-6 space-y-3">
          <h2 className="text-sm font-semibold text-[#141E28]">
            Saved Case Drafts ({activeCase.drafts.length})
          </h2>
          {activeCase.drafts.length === 0 ? (
            <p className="text-xs text-[#5A6572]">
              No drafts saved yet. Click Save Draft above to store a copy in
              this case file.
            </p>
          ) : (
            <ul className="divide-y divide-[#ECEAE4]">
              {activeCase.drafts.map((draft) => (
                <li
                  key={draft.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => handleLoadDraft(draft)}
                    className="text-left min-w-0 flex-1 group"
                  >
                    <p className="text-sm font-medium text-[#141E28] truncate group-hover:text-[#1B4D3E]">
                      {draft.title}
                    </p>
                    <p className="text-xs text-[#5A6572]">
                      {draft.templateType} · Updated {draft.updatedAt}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteDraft(draft.id)}
                    aria-label={`Delete draft ${draft.title}`}
                    className="p-1.5 text-[#7B8694] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Right 7 cols: Authentic GR 14 28-Line Numbered Court Paper */}
      <div className="xl:col-span-7">
        <div className="bg-white border border-[#D7D4CA] rounded-xl shadow-sm overflow-hidden print-only-sheet">
          <div className="px-6 py-3 bg-[#F8F7F4] border-b border-[#E2E0D8] flex items-center justify-between text-xs text-[#5A6572] no-print">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#141E28]">
              <FileText className="w-3.5 h-3.5 text-[#1B4D3E]" />
              <span>GR 14 Live Court Pleading Preview</span>
            </span>
            <span className="font-mono">8.5 × 11 in · 28-Line Margin</span>
          </div>

          <div className="relative bg-white text-[#111827] font-serif text-[13px] leading-[1.65] p-6 sm:p-10 pl-14 sm:pl-16 min-h-[780px]">
            {/* Left Line Numbers & Double Vertical Pleading Rule */}
            <div
              aria-hidden="true"
              className="absolute top-8 bottom-8 left-0 w-12 sm:w-14 flex flex-col justify-between items-end pr-2.5 border-r-2 border-double border-[#9CA3AF] select-none font-mono text-[10px] text-[#6B7280] tabular-nums"
            >
              {lineNumbers.map((num) => (
                <span key={num} className="leading-none">
                  {num}
                </span>
              ))}
            </div>

            {/* Right subtle margin line */}
            <div
              aria-hidden="true"
              className="hidden sm:block absolute top-8 bottom-8 right-6 border-r border-[#E5E7EB]"
            />

            {/* Court Header */}
            <div className="text-center font-semibold tracking-wide whitespace-pre-line uppercase text-[13px] mb-6">
              {courtHeaderLine}
            </div>

            {/* Traditional WA Caption Block */}
            <div className="grid grid-cols-12 gap-4 mb-6 items-stretch">
              <div className="col-span-6 border-b border-r border-[#374151] pr-3 pb-3 space-y-2">
                <div>
                  <p className="font-semibold">{activeCase.petitionerName},</p>
                  <p className="pl-6 text-[12px]">Plaintiff / Petitioner,</p>
                </div>
                <p className="pl-3 text-[12px]">v.</p>
                <div>
                  <p className="font-semibold">{activeCase.respondentName},</p>
                  <p className="pl-6 text-[12px]">Defendant / Respondent.</p>
                </div>
              </div>
              <div className="col-span-6 pl-2 flex flex-col justify-center space-y-3">
                <p className="font-mono text-[12px] font-semibold">
                  No. {activeCase.causeNumber}
                </p>
                <p className="font-semibold uppercase text-[12px] leading-snug">
                  {docTitle}
                </p>
                <p className="text-[11px] text-[#4B5563]">
                  {activeCase.department}
                </p>
              </div>
            </div>

            {/* Body Sections */}
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold uppercase text-[12px] tracking-wide mb-1">
                  I. Relief Requested
                </h3>
                <p className="whitespace-pre-line">{reliefRequested}</p>
              </div>

              <div>
                <h3 className="font-semibold uppercase text-[12px] tracking-wide mb-1">
                  II. Statement of Facts & Declaration
                </h3>
                <p className="whitespace-pre-line">{factsBody}</p>
              </div>

              <p className="pt-2 italic text-[12.5px]">
                I declare under penalty of perjury under the laws of the State
                of Washington that the foregoing is true and correct (RCW
                9A.72.085).
              </p>

              <p className="text-[12.5px]">
                Signed at <span className="underline">{signingCity}</span>,
                Washington, on{' '}
                <span className="font-mono">{signingDate}</span>.
              </p>

              <div className="pt-8 max-w-xs">
                <div className="border-b border-[#111827] pb-1" />
                <p className="mt-1 font-semibold text-[12.5px]">
                  {signerName}, Pro Se
                </p>
                <p className="text-[11.5px] text-[#374151]">{serviceAddress}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
