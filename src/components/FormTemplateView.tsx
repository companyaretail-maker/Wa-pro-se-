import React, { useState } from 'react';
import {
  FileText,
  UploadCloud,
  Send,
  Download,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  Search,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Lock,
  ExternalLink,
} from 'lucide-react';
import { FORM_TEMPLATES, FormTemplate, TemplateBlank } from '../data/formTemplates';
import { CaseCaptionBox, FullCaseCaption } from './CaseCaptionBox';
import { generateDraftPleading, fetchPaidPacket } from '../pdfGenerator';
import { CaseCaption, FactEntry } from '../pleading';

interface FormTemplateViewProps {
  onOpenEFile: () => void;
  onOpenServe: () => void;
  onNavigateToCheckout: () => void;
  onOpenInProStudio?: (title: string, content: string) => void;
  caption: FullCaseCaption;
  onChangeCaption: (newCaption: FullCaseCaption) => void;
  selectedTemplateId?: string;
  hasPurchased?: boolean;
}

export const FormTemplateView: React.FC<FormTemplateViewProps> = ({
  onOpenEFile,
  onOpenServe,
  onNavigateToCheckout,
  onOpenInProStudio,
  caption,
  onChangeCaption,
  selectedTemplateId = 'cr-4-summons',
  hasPurchased = false,
}) => {
  const [currentTemplateId, setCurrentTemplateId] = useState<string>(selectedTemplateId);
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [blankValues, setBlankValues] = useState<Record<string, string>>({});
  const [copiedText, setCopiedText] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [lockError, setLockError] = useState<string | null>(null);

  const activeTemplate =
    FORM_TEMPLATES.find((t) => t.id === currentTemplateId) || FORM_TEMPLATES[0];

  // Synchronize when parent prop changes (e.g. from Appeals view navigation)
  React.useEffect(() => {
    if (selectedTemplateId) {
      setCurrentTemplateId(selectedTemplateId);
    }
  }, [selectedTemplateId]);

  // Initialize defaults for the active template
  React.useEffect(() => {
    const initial: Record<string, string> = {};
    activeTemplate.sections.forEach((sec) => {
      sec.blanks.forEach((b) => {
        if (b.defaultValue) {
          initial[b.id] = b.defaultValue;
        }
      });
    });
    setBlankValues((prev) => ({ ...initial, ...prev }));

    // Sync caption title & RCW codes with active template
    onChangeCaption({
      ...caption,
      documentTitle: activeTemplate.title.toUpperCase(),
      rcwCodes: activeTemplate.rcwCodes,
      actionType: activeTemplate.defaultActionType,
    });
  }, [currentTemplateId]);

  const handleBlankChange = (id: string, val: string) => {
    setBlankValues((prev) => ({ ...prev, [id]: val }));
  };

  const handleAutoFillSample = () => {
    const sampleData: Record<string, string> = {
      // General / Summons / Complaint
      defendant_address: '1420 5th Ave, Suite 1200, Seattle, WA 98101',
      response_days: '20 (Served within Washington State under CR 4)',
      claim_summary: 'Breach of written commercial lease agreement and unreturned security deposit',
      claim_amount: '14,850.00',
      plaintiff_service_address: '701 5th Ave, Seattle, WA 98104',
      plaintiff_email: 'plaintiff.prose@washcourt.org',
      plaintiff_county: 'King County',
      defendant_county: 'King County',
      incident_date: '2024-10-15',
      breach_date: '2025-01-05',
      factual_basis: 'Plaintiff and Defendant entered into a written agreement for premises rental. Defendant failed to maintain the premises and vacated with outstanding damages.',
      cause_of_action_name: 'Breach of Written Contract under RCW 4.16.040',
      damages_amount: '14,850.00',
      admitted_paragraphs: '1, 2, 3',
      denied_paragraphs: '4, 5, 6, 7',
      lacks_knowledge_paragraphs: '8',
      affirmative_defense_selection: 'Statute of Limitations (RCW 4.16) - Claims barred by expiration of statutory filing period.',
      affirmative_defense_facts: 'The claim arises from transactions occurring more than six years prior to filing, barred under RCW 4.16.040.',
      // Family Law
      marriage_date: '2016-06-18',
      marriage_city_state: 'Seattle, WA',
      separation_date: '2024-11-15',
      minor_children_count: '2',
      children_details: 'Child 1: Initial E.D., Age 8; Child 2: Initial L.D., Age 5',
      property_division_summary: 'Family residence to be sold and net proceeds divided equally 50/50. Each party keeps personal vehicles and retirement accounts in own name.',
      spousal_maintenance_request: 'No spousal maintenance requested by either party.',
      custody_rotation_model: '2-2-3 Schedule: Parent A Mon/Tue, Parent B Wed/Thu, alternating Fri-Sun weekend.',
      exchange_details: 'Neutral school drop-off / pick-up; or Seattle Public Library parking lot at 5:00 PM.',
      dispute_resolution_method: 'Family Law Mediation with King County Dispute Resolution Center.',
      summer_vacation_weeks: '2 weeks',
      gross_monthly_income: '5,800.00',
      other_monthly_income: '250.00',
      employer_occupation: 'Aerospace Systems Technician',
      fed_tax_monthly: '680.00',
      fica_monthly: '443.70',
      pension_monthly: '120.00',
      child_health_ins_monthly: '240.00',
      housing_monthly: '1,950.00',
      utilities_monthly: '320.00',
      food_monthly: '650.00',
      transport_monthly: '420.00',
      qualification_basis: 'I receive public assistance from a need-based government assistance program (SNAP, TANF, SSI, Medicaid).',
      public_benefits_list: 'Washington Apple Health (Medicaid) & Basic Food (SNAP)',
      household_size: '2',
      net_monthly_income: '1,350.00',
      server_full_name: '__________________________',
      service_date: '_______________, 20___',
      service_time: '______ AM/PM',
      person_served_name: caption.respondentName || '__________________________',
      service_address: '__________________________________________',
      manner_of_service: 'Personal In-Hand Delivery to Defendant/Respondent in person under CR 4(e).',
      documents_served_list: `${activeTemplate.title}, Summons, Case Information Sheet`,
      declarant_full_name: caption.declarantName || '__________________________',
      factual_body_text: '1. I am over 18 and competent to testify.\n2. The facts recited herein are based upon my firsthand personal knowledge.\n3. _________________________________________________________________________.',
      // RALJ Notice of Appeal (District to Superior Court)
      appellant_name: caption.petitionerName || '__________________________',
      county_name: caption.countyName || '______________________',
      court_of_limited_jurisdiction_name: '__________________________ District Court',
      date_of_judgment: '_______________, 20___',
      title_of_judgment_or_order: '______________________________',
      trial_judge_name: 'Hon. ______________________',
      errors_assigned: '1. The lower court erred as a matter of law by entering judgment without requisite subject matter jurisdiction under Title 3 RCW.\n2. The lower court violated Appellant\'s procedural Due Process rights under WA Const. Art. I, § 3 and the 14th Amendment by failing to conduct an evidentiary hearing on disputed material facts.\n3. The lower court\'s findings are unsupported by substantial evidence in the verbatim record.',
      appellant_relief_sought: 'complete reversal of the judgment and immediate dismissal of all claims with prejudice.',
      // RAP Notice of Appeal (Superior Court to Court of Appeals)
      rap_appellant_name: caption.petitionerName || '__________________________',
      court_of_appeals_division: 'Division ___ (Select Division I, II, or III)',
      superior_court_county: caption.countyName || '______________________',
      rap_decision_title: '______________________________',
      rap_decision_date: '_______________, 20___',
      rap_superior_judge_name: 'Hon. ______________________',
      rap_superior_cause_no: caption.causeNumber || '__________________',
      rap_grounds_summary: 'The trial court committed reversible error of law and deprived Appellant of protected procedural due process rights guaranteed by WA Const. Art. I, § 3.',
      // Judicial Oath & Bond Demand
      movant_name: caption.declarantName || caption.petitionerName || '__________________________',
      presiding_judge_name: 'Hon. ______________________',
      judicial_office_capacity: 'Superior Court Judge (RCW 2.08.080 / WA Const. Art. IV § 28)',
      // Jurisdiction Challenge (CR 12(b))
      jurisdictional_defect_description: 'defective service of process under CR 4 and lack of subject matter jurisdiction under RCW 3.66.020',
      specific_jurisdictional_grounds: '1. The court lacks statutory subject matter jurisdiction under RCW 3.66.020.\n2. Defective personal service under CR 4(e) and RCW 4.28.080 deprived the court of in personam jurisdiction.\n3. Failure of mandatory statutory pre-suit notice and condition precedent.',
      // Due Process Demand
      due_process_litigant_name: caption.declarantName || caption.petitionerName || '__________________________',
      due_process_objections_list: '1. Movant demands mandatory verbatim audio or stenographic recording of all proceedings pursuant to RCW 2.32.200 and CRLJ 80.\n2. Movant demands separate written Findings of Fact and Conclusions of Law pursuant to CR 52(a).\n3. Movant objects to untimely service of moving papers without the required statutory notice under CR 6(d).',
    };

    setBlankValues((prev) => ({ ...prev, ...sampleData }));
  };

  const handleClearBlanks = () => {
    setBlankValues({});
  };

  // Compile full text of pleading
  const buildFullPleadingText = () => {
    const county = caption.countyName.trim()
      ? caption.countyName.trim().toUpperCase().replace(/\s+COUNTY$/, '')
      : '______________________';
    const lines: string[] = [
      `IN THE ${caption.courtLevel ? caption.courtLevel.toUpperCase() : 'SUPERIOR COURT'} OF THE STATE OF WASHINGTON`,
      `IN AND FOR THE COUNTY OF ${county}`,
      '',
      `--------------------------------------------------------------------------------`,
      `${caption.petitionerName.trim() || '__________________________'}, Plaintiff/Petitioner,  | NO. ${caption.causeNumber.trim() || '__________________'}`,
      `                                                  |`,
      `v. / and                                          | ${activeTemplate.title.toUpperCase()}`,
      `                                                  |`,
      `${caption.respondentName.trim() || '__________________________'}, Defendant/Respondent.  | AUTHORITY: ${activeTemplate.rcwCodes.join(', ')}`,
      `The Declarant: ${caption.declarantName.trim() || '__________________________'}              |`,
      `--------------------------------------------------------------------------------`,
      '',
    ];

    activeTemplate.sections.forEach((sec) => {
      lines.push(`${sec.heading}`);
      let secText = sec.content;
      sec.blanks.forEach((b) => {
        const val = blankValues[b.id] || `__________________________`;
        secText = secText.split(`{{${b.id}}}`).join(val);
      });
      lines.push(secText);
      lines.push('');
    });

    lines.push('--------------------------------------------------------------------------------');
    lines.push('WASHINGTON STATE VERIFICATION (RCW 9A.72.085)');
    lines.push('I declare under penalty of perjury under the laws of the State of Washington');
    lines.push('that the foregoing is true and correct.');
    lines.push('');
    lines.push(`Signed at ${caption.signedAtCity.trim() || '______________________'}, ${caption.signedAtState.trim() || '________________'} on __________________, 20___.`);
    lines.push('');
    lines.push('____________________________________________________');
    lines.push(`${caption.declarantName.trim() || caption.petitionerName.trim() || '__________________________'}`);

    return lines.join('\n');
  };

  const handleCopyText = () => {
    if (!hasPurchased) {
      setLockError('Text copying is locked: An active Washington Court Pass ($35 Single Form or $99 Full Packet) is required to copy completed pleadings.');
      return;
    }
    setLockError(null);
    navigator.clipboard.writeText(buildFullPleadingText());
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2500);
  };

  const handleDownloadPdf = async () => {
    if (!hasPurchased) {
      setLockError('Official document download locked: An active Washington Court Pass ($35 Single Form or $99 Full Packet) is required to download court documents.');
      return;
    }
    setLockError(null);
    setIsDownloading(true);
    try {
      const pleadingCaption: CaseCaption = {
        countyName: caption.countyName,
        actionType: caption.actionType === 'marriage' ? 'marriage' : caption.actionType === 'parentage' ? 'parentage' : 'other',
        petitionerName: caption.petitionerName,
        respondentName: caption.respondentName,
        causeNumber: caption.causeNumber,
        documentTitle: activeTemplate.title.toUpperCase(),
        declarantName: caption.declarantName,
        signedAtCity: caption.signedAtCity,
        signedAtState: caption.signedAtState || 'Washington',
      };

      const facts: FactEntry[] = activeTemplate.sections.map((sec, i) => {
        let secText = sec.content;
        sec.blanks.forEach((b) => {
          const val = blankValues[b.id] || `[${b.label}]`;
          secText = secText.split(`{{${b.id}}}`).join(val);
        });
        return {
          id: String(i + 1),
          date: new Date().toISOString().split('T')[0],
          desc: `${sec.heading}: ${secText.replace(/\n/g, ' ')}`,
        };
      });

      const token = localStorage.getItem('wa_pro_se_token');
      let blob: Blob;

      if (token) {
        try {
          blob = await fetchPaidPacket(token, pleadingCaption, facts);
        } catch {
          const pdfBytes = await generateDraftPleading(pleadingCaption, facts);
          blob = new Blob([pdfBytes], { type: 'application/pdf' });
        }
      } else {
        const pdfBytes = await generateDraftPleading(pleadingCaption, facts);
        blob = new Blob([pdfBytes], { type: 'application/pdf' });
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeTemplate.code.replace(/[\s/]/g, '_')}_${caption.causeNumber || 'Draft'}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 4000);
    } catch (e: any) {
      setLockError(e.message || 'Failed to download document PDF.');
    } finally {
      setIsDownloading(false);
    }
  };

  const filteredTemplates = FORM_TEMPLATES.filter(
    (t) =>
      t.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
      t.code.toLowerCase().includes(searchFilter.toLowerCase()) ||
      t.category.toLowerCase().includes(searchFilter.toLowerCase()) ||
      t.rcwCodes.some((c) => c.toLowerCase().includes(searchFilter.toLowerCase()))
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Action Header with E-File Portal & Serve Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono-code text-[var(--accent)] uppercase tracking-wider mb-1">
            <FileText className="w-4 h-4" />
            <span>Interactive Form Templates • Fill-In-The-Blanks Engine</span>
          </div>
          <h1 className="font-oswald text-2xl sm:text-3xl font-bold text-[var(--ink)]">
            Washington Court Form Templates &amp; Case Caption
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-1">
            Fill in the blanks with authentic court caption (Plaintiff/Petitioner/Defendant/Declarant on left | Middle line | Case No, Cause &amp; RCW on right | Bottom line).
          </p>
        </div>

        {/* Action Buttons: E-File Portal & Serve Button */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* E-File Portal Button */}
          <button
            id="efile-portal-btn"
            type="button"
            onClick={onOpenEFile}
            className="px-3.5 py-2 rounded text-xs font-mono-code font-bold uppercase tracking-wider bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all flex items-center gap-2 shadow-md cursor-pointer"
          >
            <UploadCloud className="w-4 h-4" />
            <span>E-File Portal</span>
          </button>

          {/* Serve Button */}
          <button
            id="serve-action-btn"
            type="button"
            onClick={onOpenServe}
            className="px-3.5 py-2 rounded text-xs font-mono-code font-bold uppercase tracking-wider border-2 border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-all flex items-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Serve / Proof of Service</span>
          </button>
        </div>
      </div>

      {/* Template Selector Bar */}
      <div className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--border)] space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1">
            <label className="label text-xs uppercase font-mono-code shrink-0">
              Select Form Template:
            </label>
            <select
              value={currentTemplateId}
              onChange={(e) => setCurrentTemplateId(e.target.value)}
              className="bg-black/40 border border-[var(--border)] rounded px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] flex-1 font-mono-code font-bold"
            >
              {FORM_TEMPLATES.map((tmpl) => (
                <option key={tmpl.id} value={tmpl.id} className="bg-[#18181C]">
                  {tmpl.code} — {tmpl.title} ({tmpl.category})
                </option>
              ))}
            </select>
          </div>

          {/* Quick Pre-Fill & Clear Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAutoFillSample}
              className="px-2.5 py-1.5 rounded text-xs font-mono-code border border-[var(--border)] hover:bg-white/[0.05] text-[var(--accent)] flex items-center gap-1.5 cursor-pointer"
              title="Pre-fill template blanks with realistic Washington pro se sample data"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Fill Sample Data</span>
            </button>
            <button
              type="button"
              onClick={handleClearBlanks}
              className="px-2.5 py-1.5 rounded text-xs font-mono-code border border-[var(--border)] hover:bg-white/[0.05] text-[var(--ink-muted)] hover:text-red-400 flex items-center gap-1.5 cursor-pointer"
              title="Reset blanks"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Template Description & Statutory Info */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)] text-xs">
          <div className="text-[var(--ink-muted)]">
            <strong className="text-[var(--ink)]">{activeTemplate.title}</strong>: {activeTemplate.description}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] uppercase font-mono-code text-[var(--ink-muted)]">
              Court Rules / Statutes:
            </span>
            {activeTemplate.rcwCodes.map((code) => (
              <span
                key={code}
                className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/40 text-[10px] font-mono-code font-bold"
              >
                {code}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ===================================================================
          OFFICIAL CASE CAPTION BOX:
          - Left: Plaintiff / Petitioner, Defendant / Respondent, Declarant
          - Center: Line down the middle
          - Right: Case Number, Document Cause Title, RCW Codes
          - Bottom: Line across bottom
          =================================================================== */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-oswald font-bold uppercase tracking-wider text-[var(--ink)] flex items-center gap-1.5">
            <span>Official Washington Case Caption Format</span>
          </span>
          <span className="text-[11px] font-mono-code text-[var(--ink-muted)]">
            Click "Edit Caption" to customize parties &amp; cause number
          </span>
        </div>
        <CaseCaptionBox caption={caption} onChangeCaption={onChangeCaption} />
      </div>

      {/* ===================================================================
          FORM TEMPLATE SECTIONS WITH FILL-IN-THE-BLANKS
          =================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Fill-In Blanks */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-oswald text-base font-bold text-[var(--ink)] uppercase tracking-wide">
              Fill-In Form Blanks ({activeTemplate.sections.reduce((acc, s) => acc + s.blanks.length, 0)} interactive fields)
            </h3>
            <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/40">
              {activeTemplate.code}
            </span>
          </div>

          {activeTemplate.sections.map((sec, secIdx) => (
            <div
              key={secIdx}
              className="p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-4"
            >
              <div className="border-b border-[var(--border)] pb-2">
                <h4 className="font-oswald text-sm font-bold text-[var(--accent)] uppercase tracking-wide">
                  {sec.heading}
                </h4>
              </div>

              {/* Blanks inputs for this section */}
              {sec.blanks.length > 0 ? (
                <div className="space-y-3.5">
                  {sec.blanks.map((b) => (
                    <div key={b.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <label className="label text-xs font-mono-code font-bold text-[var(--ink)]">
                          [ {b.label} ]
                        </label>
                        {b.helperText && (
                          <span className="text-[10px] text-[var(--ink-muted)] italic">
                            {b.helperText}
                          </span>
                        )}
                      </div>

                      {b.type === 'textarea' ? (
                        <textarea
                          rows={3}
                          value={blankValues[b.id] || ''}
                          onChange={(e) => handleBlankChange(b.id, e.target.value)}
                          placeholder={b.placeholder}
                          className="w-full bg-black/40 border-2 border-[var(--border)] focus:border-[var(--accent)] rounded p-2.5 text-xs text-[var(--ink)] font-mono-code focus:outline-none transition-colors"
                        />
                      ) : b.type === 'select' && b.options ? (
                        <select
                          value={blankValues[b.id] || (b.defaultValue || b.options[0])}
                          onChange={(e) => handleBlankChange(b.id, e.target.value)}
                          className="w-full bg-black/40 border-2 border-[var(--border)] focus:border-[var(--accent)] rounded px-3 py-2 text-xs text-[var(--ink)] font-mono-code focus:outline-none transition-colors"
                        >
                          {b.options.map((opt) => (
                            <option key={opt} value={opt} className="bg-[#18181C]">
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={b.type || 'text'}
                          value={blankValues[b.id] || ''}
                          onChange={(e) => handleBlankChange(b.id, e.target.value)}
                          placeholder={b.placeholder}
                          className="w-full bg-black/40 border-2 border-[var(--border)] focus:border-[var(--accent)] rounded px-3 py-2 text-xs text-[var(--ink)] font-mono-code focus:outline-none transition-colors"
                        />
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-[var(--ink-muted)] italic">
                  Standard statutory boilerplate text. No user blanks required for this section.
                </div>
              )}
            </div>
          ))}

          {/* Statutory RCW 9A.72.085 Perjury Declaration Box */}
          <div className="p-5 rounded-lg border-2 border-[var(--border)] bg-[#121215] space-y-3">
            <h4 className="font-oswald text-sm font-bold text-[var(--ink)] uppercase tracking-wide flex items-center gap-2">
              <span>Mandatory Washington Verification (RCW 9A.72.085)</span>
            </h4>
            <p className="text-xs text-[var(--ink-muted)] italic leading-relaxed">
              "I declare under penalty of perjury under the laws of the State of Washington that the foregoing is true and correct."
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              <div>
                <label className="label block mb-1">Place of Signing (City, State)</label>
                <input
                  type="text"
                  value={`${caption.signedAtCity}, ${caption.signedAtState}`}
                  onChange={(e) => {
                    const parts = e.target.value.split(',');
                    onChangeCaption({
                      ...caption,
                      signedAtCity: parts[0]?.trim() || caption.signedAtCity,
                      signedAtState: parts[1]?.trim() || caption.signedAtState,
                    });
                  }}
                  className="w-full bg-black/40 border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)] font-mono-code focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="label block mb-1">Signer / Declarant Name</label>
                <input
                  type="text"
                  value={caption.declarantName}
                  onChange={(e) => onChangeCaption({ ...caption, declarantName: e.target.value })}
                  placeholder="Full Legal Name"
                  className="w-full bg-black/40 border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)] font-mono-code focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Filled Document Output & Actions */}
        <div className="lg:col-span-5 space-y-4">
          <div className="sticky top-4 space-y-4">
            {/* Live Document Preview Card */}
            <div className="p-4 rounded-lg border border-[var(--border)] bg-[#111114] shadow-xl space-y-3 font-mono-code text-xs">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-2 text-[10px] text-[var(--ink-muted)]">
                <span className="font-bold text-[var(--accent)]">LIVE COMPILED PLEADING PREVIEW</span>
                <span>{activeTemplate.code}</span>
              </div>

              {/* Document Text Box */}
              <pre className="p-3.5 rounded bg-black/60 border border-[var(--border)] text-[11px] text-[var(--ink-muted)] whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed selection:bg-[var(--accent)] selection:text-[#0D0D0E]">
                {buildFullPleadingText()}
              </pre>

              {/* Lock Warning Banner */}
              {lockError && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/40 text-amber-300 text-xs space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{lockError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onNavigateToCheckout}
                    className="w-full py-1.5 px-3 rounded bg-[#FFC439] hover:bg-[#F4BB33] text-black font-bold uppercase tracking-wider font-mono-code text-[11px] flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <span>Unlock Washington Court Pass ($35 / $99)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={handleCopyText}
                  title={!hasPurchased ? "Locked until purchase" : ""}
                  className={`py-2 px-3 rounded text-xs font-mono-code font-semibold border flex items-center justify-center gap-1.5 cursor-pointer ${
                    !hasPurchased 
                      ? 'border-amber-500/30 text-amber-300 bg-amber-500/10 hover:bg-amber-500/20'
                      : 'border-[var(--border)] hover:bg-white/[0.05] text-[var(--ink)]'
                  }`}
                >
                  {!hasPurchased && <Lock className="w-3.5 h-3.5 text-amber-400" />}
                  {hasPurchased && copiedText ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : (!hasPurchased ? null : <Copy className="w-3.5 h-3.5" />)}
                  <span>{!hasPurchased ? 'Copy (Pass Required)' : (copiedText ? 'Copied Pleading' : 'Copy Text')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={isDownloading}
                  className={`py-2 px-3 rounded text-xs font-mono-code font-bold uppercase flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50 ${
                    hasPurchased
                      ? 'bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)]'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
                  }`}
                >
                  {hasPurchased ? <Download className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5 text-amber-400" />}
                  <span>{isDownloading ? 'Building PDF...' : hasPurchased ? 'Download PDF' : 'Download (Pass Req.)'}</span>
                </button>
              </div>

              {onOpenInProStudio && (
                <button
                  type="button"
                  onClick={() => onOpenInProStudio(activeTemplate.title, buildFullPleadingText())}
                  className="w-full py-2 px-3 rounded text-xs font-mono-code font-bold bg-[#2563eb] hover:bg-[#1d4ed8] text-white flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Edit in Word &amp; Adobe Pro PDF Studio</span>
                </button>
              )}

              {downloadSuccess && (
                <div className="p-2.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Document PDF downloaded with official caption!</span>
                </div>
              )}
            </div>

            {/* Direct Portal & Serve Promotion Box */}
            <div className="p-4 rounded-lg bg-[#16161A] border-2 border-[var(--accent)] space-y-3">
              <div className="flex items-center gap-2 text-[var(--accent)] font-bold text-xs font-oswald uppercase">
                <UploadCloud className="w-4 h-4" />
                <span>Next Steps: File &amp; Serve Your Pleading</span>
              </div>
              <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
                Once your blanks are completed, launch the <strong>E-File Portal</strong> to electronically submit to King County or Odyssey File &amp; Serve, then click <strong>Serve</strong> to generate the CR 4 / CR 5 Certificate of Service.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={onOpenEFile}
                  className="py-1.5 px-2.5 rounded text-[11px] font-mono-code font-bold uppercase bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>E-File Portal</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenServe}
                  className="py-1.5 px-2.5 rounded text-[11px] font-mono-code font-bold uppercase border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Serve Documents</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
