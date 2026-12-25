import React, { useState, useMemo } from 'react';
import {
  Scale,
  Landmark,
  ShieldAlert,
  ShieldCheck,
  FileText,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  Download,
  ExternalLink,
  Clock,
  BookOpen,
  Sparkles,
  Printer,
  Sliders,
  Plus,
  FileEdit,
} from 'lucide-react';
import { countDays, parseLocalDate } from '../deadlineCalculator';
import { type CaseCaption, type FactEntry } from '../pleading';
import { WA_COUNTIES } from '../data/courtData';
import { generateDraftPleading, fetchPaidPacket } from '../pdfGenerator';
import { JURISDICTIONS, type JurisdictionRecord } from '../data/jurisdictionsData';
import {
  BLANK_LINE,
  BLANK_SHORT,
  buildDynamicCourtHeader,
} from '../utils/documentStudioUtils';

export interface AppealLogPayload {
  title: string;
  deadlineDate: string;
  tier: 'RALJ' | 'RAP';
  causeNo: string;
  county: string;
  ruleRef: string;
}

interface AppealsDueProcessViewProps {
  onNavigateToForms: (templateId?: string) => void;
  onNavigateToCheckout: () => void;
  onLogAppealToWorkspace?: (payload: AppealLogPayload) => void;
  onOpenInProStudio?: (title: string, content: string) => void;
  activeJurisdiction?: JurisdictionRecord;
  onSelectJurisdiction?: (jur: JurisdictionRecord) => void;
  hasPurchased?: boolean;
}

type WorkshopFormId =
  | 'ralj-appeal'
  | 'rap-appeal'
  | 'cr59-reconsideration'
  | 'record-designation'
  | 'stay-supersedeas'
  | 'judicial-oath'
  | 'pra-letter'
  | 'cr12-jurisdiction'
  | 'due-process-demand'
  | 'judge-disqualification';

const PROGRESS_STORAGE_KEY = 'wa_prose_appeals_process_steps_v1';

const FULL_PROCESS_STEPS: Array<{
  id: string;
  stepNum: string;
  stage: string;
  window: string;
  rule: string;
  title: string;
  description: string;
  actionLabel: string;
  targetForm: WorkshopFormId;
}> = [
  {
    id: 'step-1',
    stepNum: '01',
    stage: 'Preservation & Tolling',
    window: 'Days 0–10 / 14',
    rule: 'CR 59 / CR 52(a) / RCW 2.32.200',
    title: 'Preserve Verbatim Record, Demand CR 52 Findings & File CR 59 Reconsideration',
    description:
      'Confirm verbatim audio/transcript recordation, demand separate written Findings of Fact & Conclusions of Law, and file a timely CR 59 Motion for Reconsideration within 10 days (14 days in some local rules) to toll the 30-day appeal clock under RAP 5.2(e).',
    actionLabel: 'Draft CR 59 Reconsideration',
    targetForm: 'cr59-reconsideration',
  },
  {
    id: 'step-2',
    stepNum: '02',
    stage: 'Authority & Due Process',
    window: 'Before / At Hearing',
    rule: 'WA Const. Art. IV § 28 / CR 12(b) / RCW 4.12.050',
    title: 'Verify Judicial Oath, Jurisdiction & Impartial Tribunal',
    description:
      'Verify the presiding officer’s subscribed oath & official bond via RCW 42.56 Public Records Act (Secretary of State or County Auditor), assert non-waivable subject matter jurisdiction objections under CR 12(b)(1) & (h)(3), or file a statutory Notice of Disqualification under RCW 4.12.050 before discretionary rulings.',
    actionLabel: 'Draft Oath / PRA Demand',
    targetForm: 'judicial-oath',
  },
  {
    id: 'step-3',
    stepNum: '03',
    stage: 'Jurisdictional Filing',
    window: 'Strict 30-Day Cutoff',
    rule: 'RAP 5.1, RAP 5.2(a) / RALJ 2.4(a)',
    title: 'File Notice of Appeal in Trial Court Clerk Office + Fee or GR 34 Waiver',
    description:
      'File the Notice of Appeal with the TRIAL court clerk within 30 calendar days of entry of the final order/judgment (extended to next judicial business day under CR 6(a)/RAP 18.6 if Day 30 falls on a weekend/holiday). Pay statutory filing fee ($290 RAP / $230 RALJ) or file GR 34 Indigency Waiver.',
    actionLabel: 'Draft Notice of Appeal',
    targetForm: 'rap-appeal',
  },
  {
    id: 'step-4',
    stepNum: '04',
    stage: 'Enforcement Protection',
    window: 'Immediately Upon Appeal',
    rule: 'RAP 8.1 / RALJ 3.1',
    title: 'Move for Stay of Execution & Supersedeas Bond',
    description:
      'Filing a Notice of Appeal does NOT automatically pause collection, garnishment, or eviction enforcement. File a Motion for Stay of Execution and Supersedeas Bond (or cash deposit) to freeze judgment enforcement while the appeal is pending.',
    actionLabel: 'Draft Stay / Supersedeas Motion',
    targetForm: 'stay-supersedeas',
  },
  {
    id: 'step-5',
    stepNum: '05',
    stage: 'Record Perfection',
    window: 'Days 30–60',
    rule: 'RAP 9.2, RAP 9.6 / RALJ 2.6',
    title: 'Designate Clerk’s Papers & Arrange Verbatim Report of Proceedings (VRP)',
    description:
      'Order the verbatim audio/court reporter transcript (RAP 9.2 Statement of Arrangements) and file the Designation of Clerk’s Papers (RAP 9.6) specifying every motion, declaration, exhibit, and order the clerk must transmit to the appellate court.',
    actionLabel: 'Draft RAP 9.2 / 9.6 Designation',
    targetForm: 'record-designation',
  },
  {
    id: 'step-6',
    stepNum: '06',
    stage: 'Appellate Briefing',
    window: '45 Days After Record Filed',
    rule: 'RAP 10.2, RAP 10.3 / RALJ 7.2',
    title: 'File Appellant’s Opening Brief, Assignments of Error & Reply Brief',
    description:
      'File your Opening Brief with Table of Contents, Table of Authorities, Assignments of Error, Issues Pertaining to Assignments of Error, Statement of the Case with exact VRP/CP citations, Legal Argument, and Conclusion. After Respondent files their brief (30 days), file your Reply Brief (30 days).',
    actionLabel: 'Open Due Process Demand',
    targetForm: 'due-process-demand',
  },
  {
    id: 'step-7',
    stepNum: '07',
    stage: 'Decision & Supreme Court',
    window: '20 / 30 Days Post-Opinion',
    rule: 'RAP 12.4 / RAP 13.4',
    title: 'Oral Argument, Reconsideration (20 Days) & Petition for Review (30 Days)',
    description:
      'After the Court of Appeals issues its written opinion, you have 20 days to file a Motion for Reconsideration (RAP 12.4) or 30 days to file a Petition for Review to the Washington Supreme Court (RAP 13.4) citing constitutional questions or appellate conflicts.',
    actionLabel: 'Draft CR 12(b) Jurisdiction Plea',
    targetForm: 'cr12-jurisdiction',
  },
];

const JURISDICTION_DEFECT_ITEMS = [
  {
    id: 'lack-of-subject-matter',
    title: 'Lack of Statutory Subject Matter Authority (CR 12(b)(1))',
    detail: 'No legislative or constitutional statute confers authority for the relief requested; mandatory dismissal required under CR 12(h)(3).',
    text: 'Lack of Subject Matter Jurisdiction (CR 12(b)(1) & CR 12(h)(3)): The court lacks constitutional or statutory authority over the subject matter of this dispute, requiring mandatory dismissal.',
  },
  {
    id: 'district-cap-exceeded',
    title: 'Exceeds District Court $100,000 Cap (RCW 3.66.020)',
    detail: 'Total damages claimed exceed the statutory $100,000 limit of courts of limited jurisdiction.',
    text: 'Exceeds Statutory Monetary Limit (RCW 3.66.020): The amount in controversy exceeds the $100,000 jurisdictional limit of Washington District Court.',
  },
  {
    id: 'improper-service',
    title: 'Defective Personal Service of Process (CR 4 / RCW 4.28.080)',
    detail: 'Summons and complaint were never lawfully served by a qualified non-party adult or valid statutory substitute service.',
    text: 'Insufficient Service of Process & Lack of Personal Jurisdiction (CR 12(b)(2), CR 12(b)(5), CR 4, RCW 4.28.080): No lawful personal service was completed upon Movant.',
  },
  {
    id: 'condition-precedent',
    title: 'Failure of Mandatory Statutory Condition Precedent',
    detail: 'Initiating party failed to provide required statutory pre-suit notice, cure window, or mandatory mediation.',
    text: 'Failure of Statutory Condition Precedent: The initiating party failed to comply with mandatory pre-suit notice and statutory prerequisites prior to invoking court jurisdiction.',
  },
];

const DUE_PROCESS_PILLAR_ITEMS = [
  {
    id: 'verbatim-record',
    title: 'Pillar 1: Mandatory Verbatim Recordation (RCW 2.32.200 / CRLJ 80)',
    rule: 'RCW 2.32.200, CRLJ 80, RAP 9.2',
    summary: 'Every oral statement, objection, argument, and ruling must be recorded verbatim by digital audio or certified court reporter. Never consent to off-the-record rulings.',
    clause: 'MANDATORY VERBATIM RECORDATION (RCW 2.32.200 & CRLJ 80): Movant demands that every hearing, objection, argument, and ruling be recorded verbatim on the official court record and objects to any off-the-record determinations.',
  },
  {
    id: 'cr52-findings',
    title: 'Pillar 2: Separate Written Findings & Conclusions (CR 52(a))',
    rule: 'CR 52(a), RAP 2.2, RALJ 2.2',
    summary: 'Civil Rule 52(a) requires separate written Findings of Fact and Conclusions of Law on contested factual actions and injunctions so an appellate court can meaningfully review the ruling.',
    clause: 'WRITTEN FINDINGS OF FACT & CONCLUSIONS OF LAW (CR 52(a)): Movant demands entry of separate written Findings of Fact and Conclusions of Law addressing each contested material issue to preserve a complete appellate record.',
  },
  {
    id: 'cr6-notice',
    title: 'Pillar 3: Timely Statutory Notice & Opportunity to Respond (CR 6(d))',
    rule: 'WA Const. Art. I § 3, CR 6(d), Local Motion Rules',
    summary: 'Due process forbids ambush hearings. Motions and supporting declarations must be served within statutory CR 6 / local rule notice windows or stricken / continued.',
    clause: 'TIMELY STATUTORY NOTICE (CR 6(d) & LOCAL RULES): Movant objects to any untimely motions, surprise declarations, or undisclosed exhibits served outside mandatory notice windows and demands strict compliance or a continuance.',
  },
  {
    id: 'impartial-judge',
    title: 'Pillar 4: Impartial Tribunal & Statutory Disqualification (RCW 4.12.050)',
    rule: 'RCW 4.12.040, RCW 4.12.050, CJC Canon 2',
    summary: 'Washington litigants have a statutory right to file one Notice of Disqualification to change judges as a matter of right before the judge makes a discretionary ruling.',
    clause: 'IMPARTIAL TRIBUNAL & FAIR HEARING (WA Const. Art. I § 3, RCW 4.12.050, CJC Canon 2): Movant asserts the right to an unbiased, neutral judicial officer free of conflict or prejudgment and reserves all statutory disqualification rights.',
  },
];

export const AppealsDueProcessView: React.FC<AppealsDueProcessViewProps> = ({
  onNavigateToForms,
  onLogAppealToWorkspace,
  onOpenInProStudio,
  activeJurisdiction,
  onSelectJurisdiction,
  hasPurchased = false,
}) => {
  const [activeTab, setActiveTab] = useState<
    'appeals-engine' | 'appeals-forms' | 'judicial-oath' | 'jurisdiction-challenge' | 'due-process' | 'courtroom-script'
  >('appeals-engine');

  // Persisted 7-step end-to-end process tracker
  const [completedSteps, setCompletedSteps] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const toggleCompletedStep = (stepId: string) => {
    setCompletedSteps((prev) => {
      const next = prev.includes(stepId) ? prev.filter((id) => id !== stepId) : [...prev, stepId];
      try {
        localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Appeals Engine State (intentionally blank — no pre-filled names, dates, or counties)
  const [appealTier, setAppealTier] = useState<'RALJ' | 'RAP'>('RAP');
  const [judgmentDate, setJudgmentDate] = useState<string>('');
  const [selectedDivision, setSelectedDivision] = useState<string>('Division I (Seattle)');
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Common Case Caption State (blank placeholders until user enters or selects jurisdiction/county)
  const [captionCounty, setCaptionCounty] = useState<string>('');
  const [captionCauseNo, setCaptionCauseNo] = useState<string>('');
  const [appellantName, setAppellantName] = useState<string>('');
  const [appelleeName, setAppelleeName] = useState<string>('');
  const [trialCourtName, setTrialCourtName] = useState<string>('');
  const [orderTitle, setOrderTitle] = useState<string>('');
  const [judgeName, setJudgeName] = useState<string>('');
  const [judgeCapacity, setJudgeCapacity] = useState<string>('Superior Court Judge');
  const [errorsAssigned, setErrorsAssigned] = useState<string>('');
  const [reliefSought, setReliefSought] = useState<string>('');

  // Jurisdictional Challenge State (Dynamically wired to checkboxes + custom notes!)
  const [jurisdictionDefects, setJurisdictionDefects] = useState<string[]>([
    'lack-of-subject-matter',
    'improper-service',
  ]);
  const [customJurisdictionNotes, setCustomJurisdictionNotes] = useState<string>('');

  // Due Process State (Dynamically wired to checkboxes + custom objections!)
  const [dueProcessPillars, setDueProcessPillars] = useState<string[]>([
    'verbatim-record',
    'cr52-findings',
    'cr6-notice',
    'impartial-judge',
  ]);
  const [customDueProcessNotes, setCustomDueProcessNotes] = useState<string>('');

  // Supersedeas / Record Designation fields (blank until user enters)
  const [bondAmount, setBondAmount] = useState<string>('');
  const [hearingDatesForTranscript, setHearingDatesForTranscript] = useState<string>('');

  const [workshopSelectedForm, setWorkshopSelectedForm] = useState<WorkshopFormId>('rap-appeal');

  const notify = (msg: string) => {
    setActionSuccessMsg(msg);
    setTimeout(() => setActionSuccessMsg(null), 3000);
  };

  const toggleJurisdictionDefect = (defectId: string) => {
    setJurisdictionDefects((prev) =>
      prev.includes(defectId) ? prev.filter((d) => d !== defectId) : [...prev, defectId]
    );
  };

  const toggleDueProcessPillar = (pillarId: string) => {
    setDueProcessPillars((prev) =>
      prev.includes(pillarId) ? prev.filter((p) => p !== pillarId) : [...prev, pillarId]
    );
  };

  // Calculate 30-day jurisdictional deadline under RAP 5.2 / RALJ 2.4 + 10-day CR 59 tolling cutoff
  const appealDeadlineResult = useMemo(() => {
    if (!judgmentDate) return null;
    try {
      const parsed = parseLocalDate(judgmentDate);
      if (Number.isNaN(parsed.getTime())) return null;
      return countDays(parsed, 30, { mode: 'calendar', direction: 'forward' });
    } catch {
      return null;
    }
  }, [judgmentDate]);

  const cr59DeadlineResult = useMemo(() => {
    if (!judgmentDate) return null;
    try {
      const parsed = parseLocalDate(judgmentDate);
      if (Number.isNaN(parsed.getTime())) return null;
      return countDays(parsed, 10, { mode: 'calendar', direction: 'forward' });
    } catch {
      return null;
    }
  }, [judgmentDate]);

  const handleCopyText = (text: string, sectionId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionId);
    notify('Copied formatted legal pleading to clipboard');
    setTimeout(() => setCopiedSection(null), 2200);
  };

  const downloadTextFile = (filename: string, text: string) => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify(`Downloaded ${filename}`);
  };

  const handleDownloadPdf = async (docTitle: string, text: string) => {
    setIsGeneratingPdf(true);
    try {
      const pleadingCaption: CaseCaption = {
        countyName: captionCounty,
        actionType: 'other',
        petitionerName: appellantName,
        respondentName: appelleeName,
        causeNumber: captionCauseNo,
        documentTitle: docTitle.toUpperCase(),
        declarantName: appellantName,
        signedAtCity: '',
        signedAtState: activeJurisdiction?.state === 'Delaware' ? 'Delaware' : 'Washington',
      };

      const facts: FactEntry[] = text
        .split('\n')
        .filter((l) => l.trim().length > 0)
        .slice(0, 18)
        .map((line, idx) => ({
          id: String(idx + 1),
          date: '',
          desc: line.slice(0, 210),
        }));

      const token = localStorage.getItem('wa_pro_se_token');
      let blob: Blob;
      if (hasPurchased && token) {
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
      a.download = `${docTitle.replace(/[^a-zA-Z0-9_-]/g, '_')}_${captionCauseNo || 'Draft'}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify(`Generated ${docTitle} PDF`);
    } catch (err) {
      console.error('PDF error:', err);
      notify('Unable to generate PDF right now');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Dynamic blank-placeholder display helpers (zero hardcoded party names or counties)
  const countyProse = captionCounty.trim()
    ? captionCounty.trim().replace(/\s+county$/i, '')
    : '______________________';
  const causeDisplay = captionCauseNo.trim() || BLANK_SHORT;
  const appellantDisplay = appellantName.trim() || BLANK_LINE;
  const appelleeDisplay = appelleeName.trim() || BLANK_LINE;
  const trialCourtDisplay = trialCourtName.trim() || '__________________________ Court';
  const orderTitleDisplay = orderTitle.trim() || '__________________________';
  const judgeDisplay = judgeName.trim() || 'Hon. ______________________';
  const judgmentDateDisplay = judgmentDate.trim() || '_______________, 20___';
  const errorsDisplay =
    errorsAssigned.trim() ||
    [
      '1. _________________________________________________________________________',
      '2. _________________________________________________________________________',
      '3. _________________________________________________________________________',
    ].join('\n');
  const reliefDisplay =
    reliefSought.trim() ||
    '___________________________________________________________________________.';
  const bondDisplay = bondAmount.trim() || '$__________________ (or Waiver Under RAP 8.1(c) / GR 34)';
  const transcriptDatesDisplay =
    hearingDatesForTranscript.trim() || '______________________________________________________';

  const getHeader = (courtLevel: string) =>
    buildDynamicCourtHeader({
      jurisdiction: activeJurisdiction,
      county: captionCounty,
      courtLevel,
    });

  // =========================================================================
  // 10 COMPLETE PLEADING GENERATORS COVERING ENTIRE APPEALS & DUE PROCESS FLOW
  // =========================================================================
  const buildRaljNoticeText = () =>
    [
      ...getHeader('DISTRICT COURT'),
      ``,
      `--------------------------------------------------------------------------------`,
      `${appellantDisplay}, Appellant / Plaintiff,         | NO. ${causeDisplay}`,
      `v.                                              | NOTICE OF APPEAL UNDER RALJ 2.4`,
      `${appelleeDisplay}, Appellee / Defendant.           | (DISTRICT COURT TO SUPERIOR COURT)`,
      `                                                | RCW 3.02.020, RALJ 2.1, RALJ 2.4`,
      `--------------------------------------------------------------------------------`,
      ``,
      `TO: THE CLERK OF THE DISTRICT COURT, ALL PARTIES, AND COUNSEL OF RECORD:`,
      ``,
      `I. NOTICE OF APPEAL (RALJ 2.1 & 2.4)`,
      `COMES NOW the Appellant, ${appellantDisplay}, appearing pro se, and gives formal Notice of Appeal to the Superior Court in and for the County of ${countyProse} from the final judgment or ruling entered in ${trialCourtDisplay} on ${judgmentDateDisplay}, entitled "${orderTitleDisplay}", rendered by ${judgeDisplay}.`,
      ``,
      `II. STATEMENT OF ASSIGNED ERRORS (RALJ 2.4(c))`,
      errorsDisplay,
      ``,
      `III. RELIEF SOUGHT & ELECTRONIC RECORD REQUEST (RALJ 2.6)`,
      `Appellant requests that the Superior Court grant ${reliefDisplay}`,
      `Appellant demands transmission of the electronic verbatim recording and lower court file pursuant to RALJ 2.6.`,
      ``,
      `DATED this _____ day of _______________, 20___.`,
      ``,
      `__________________________________________`,
      `${appellantDisplay}, Appellant Pro Se`,
    ].join('\n');

  const buildRapNoticeText = () =>
    [
      ...getHeader('SUPERIOR COURT'),
      ``,
      `--------------------------------------------------------------------------------`,
      `${appellantDisplay}, Appellant / Plaintiff,         | NO. ${causeDisplay}`,
      `v.                                              | NOTICE OF APPEAL UNDER RAP 5.1 & 5.2`,
      `${appelleeDisplay}, Appellee / Defendant.           | (SUPERIOR COURT TO COURT OF APPEALS)`,
      `                                                | RAP 5.1, RAP 5.2, RAP 5.3`,
      `--------------------------------------------------------------------------------`,
      ``,
      `TO: THE CLERK OF THE SUPERIOR COURT, ALL PARTIES, AND COUNSEL OF RECORD:`,
      ``,
      `I. NOTICE OF APPEAL UNDER RAP 5.1 & 5.2`,
      `COMES NOW the Appellant, ${appellantDisplay}, appearing pro se, and gives formal Notice of Appeal to the Court of Appeals of the State of Washington, ${selectedDivision}, from the final judgment or appealable order entitled "${orderTitleDisplay}", entered on ${judgmentDateDisplay} by ${judgeDisplay}.`,
      ``,
      `II. DECISION APPEALED FROM (RAP 5.3(a))`,
      `A conformed copy of the final judgment and order appealed from is attached hereto as Exhibit A.`,
      ``,
      `III. ASSIGNMENTS OF ERROR & RELIEF REQUESTED`,
      errorsDisplay,
      ``,
      `Appellant requests ${reliefDisplay}`,
      `Appellant is concurrently filing the RAP 9.2 Statement of Arrangements and RAP 9.6 Designation of Clerk's Papers.`,
      ``,
      `DATED this _____ day of _______________, 20___.`,
      ``,
      `__________________________________________`,
      `${appellantDisplay}, Appellant Pro Se`,
    ].join('\n');

  const buildCr59ReconsiderationText = () =>
    [
      ...getHeader('SUPERIOR/DISTRICT COURT'),
      ``,
      `--------------------------------------------------------------------------------`,
      `${appellantDisplay}, Movant Pro Se,                 | NO. ${causeDisplay}`,
      `v.                                              | MOTION FOR RECONSIDERATION UNDER CR 59`,
      `${appelleeDisplay}, Opposing Party.                 | AND NOTICE OF TOLLING OF APPEAL CLOCK`,
      `                                                | (CR 59(a)(1),(7),(8),(9); RAP 5.2(e))`,
      `--------------------------------------------------------------------------------`,
      ``,
      `I. RELIEF REQUESTED`,
      `Movant ${appellantDisplay} moves the Court pursuant to CR 59(a)(1), (7), (8), and (9) [or CRLJ 59] to reconsider and vacate its order entitled "${orderTitleDisplay}" entered on ${judgmentDateDisplay}.`,
      ``,
      `II. TOLLING OF APPELLATE DEADLINE (RAP 5.2(e) / RALJ 2.5)`,
      `This Motion is timely filed within ten (10) days of entry of judgment and expressly tolls the thirty (30) day time to file a Notice of Appeal until entry of the Court's written order deciding this Motion.`,
      ``,
      `III. GROUNDS FOR RECONSIDERATION & DUE PROCESS ERRORS`,
      errorsDisplay,
      ``,
      `IV. REQUEST FOR WRITTEN FINDINGS (CR 52(a))`,
      `If the Court denies reconsideration, Movant requests written Findings of Fact and Conclusions of Law specifying the factual and legal basis for denial.`,
      ``,
      `I declare under penalty of perjury under the laws of the State of Washington that the foregoing is true and correct.`,
      ``,
      `DATED this _____ day of _______________, 20___ at __________________, Washington.`,
      ``,
      `__________________________________________`,
      `${appellantDisplay}, Movant Pro Se`,
    ].join('\n');

  const buildRecordDesignationText = () =>
    [
      ...getHeader('SUPERIOR COURT'),
      ``,
      `--------------------------------------------------------------------------------`,
      `${appellantDisplay}, Appellant Pro Se,              | NO. ${causeDisplay}`,
      `v.                                              | STATEMENT OF ARRANGEMENTS (RAP 9.2)`,
      `${appelleeDisplay}, Respondent / Appellee.          | AND DESIGNATION OF CLERK'S PAPERS (RAP 9.6)`,
      `                                                | Court of Appeals: ${selectedDivision}`,
      `--------------------------------------------------------------------------------`,
      ``,
      `I. RAP 9.2 STATEMENT OF ARRANGEMENTS FOR VERBATIM REPORT OF PROCEEDINGS`,
      `Appellant ${appellantDisplay} certifies that arrangements have been made with the official court reporter / transcriptionist for preparation and filing of the Verbatim Report of Proceedings covering:`,
      `  • ${transcriptDatesDisplay}`,
      ``,
      `II. RAP 9.6 DESIGNATION OF CLERK'S PAPERS`,
      `Appellant directs the Clerk of the Superior Court for the County of ${countyProse} to prepare and transmit certified Clerk's Papers containing:`,
      `  1. Initiating Complaint / Petition and Summons with Proof of Service`,
      `  2. Movant's Notice of Special Appearance & CR 12(b) Plea to Jurisdiction`,
      `  3. Formal Demand for Procedural Due Process, Verbatim Recordation & CR 52 Findings`,
      `  4. All Declarations, Exhibits, and Memoranda filed by the Parties`,
      `  5. "${orderTitleDisplay}" entered on ${judgmentDateDisplay}`,
      `  6. CR 59 Motion for Reconsideration and Order thereon (if any)`,
      `  7. Notice of Appeal and Certificate of Service`,
      ``,
      `DATED this _____ day of _______________, 20___.`,
      ``,
      `__________________________________________`,
      `${appellantDisplay}, Appellant Pro Se`,
    ].join('\n');

  const buildStaySupersedeasText = () =>
    [
      ...getHeader('SUPERIOR/DISTRICT COURT'),
      ``,
      `--------------------------------------------------------------------------------`,
      `${appellantDisplay}, Appellant / Movant,            | NO. ${causeDisplay}`,
      `v.                                              | MOTION FOR STAY OF EXECUTION &`,
      `${appelleeDisplay}, Appellee / Respondent.          | APPROVAL OF SUPERSEDEAS BOND`,
      `                                                | (RAP 8.1(b) / RALJ 3.1 / CR 62)`,
      `--------------------------------------------------------------------------------`,
      ``,
      `I. RELIEF REQUESTED`,
      `Appellant ${appellantDisplay} moves the Court pursuant to RAP 8.1(b), CR 62, and RALJ 3.1 for an Order Staying Enforcement and Execution of the judgment entitled "${orderTitleDisplay}" entered on ${judgmentDateDisplay} pending final resolution of the appeal in ${selectedDivision}.`,
      ``,
      `II. SUPERSEDEAS SECURITY / PRESERVATION OF STATUS QUO`,
      `Proposed security / bond amount: ${bondDisplay}.`,
      `Without a stay, immediate execution, garnishment, or enforcement would cause irreparable injury and render appellate relief ineffective.`,
      ``,
      `III. PRAYER FOR RELIEF`,
      `Movant requests an immediate Order staying all collection, writ, or enforcement proceedings pending issuance of the appellate mandate.`,
      ``,
      `DATED this _____ day of _______________, 20___.`,
      ``,
      `__________________________________________`,
      `${appellantDisplay}, Appellant Pro Se`,
    ].join('\n');

  const buildOathMotionText = () =>
    [
      ...getHeader('SUPERIOR/DISTRICT COURT'),
      ``,
      `--------------------------------------------------------------------------------`,
      `${appellantDisplay}, Movant / Litigant Pro Se,      | NO. ${causeDisplay}`,
      `v.                                              | PRAECIPE & DEMAND FOR CONFIRMATION OF`,
      `${appelleeDisplay}, Opposing Party.                 | JUDICIAL OATH OF OFFICE & OFFICIAL BOND`,
      `                                                | (WA Const. Art. IV § 28, RCW 2.08.080, RCW 3.34.080)`,
      `--------------------------------------------------------------------------------`,
      ``,
      `COMES NOW ${appellantDisplay}, appearing pro se, and respectfully requests confirmation upon the official record of the statutory credentials of ${judgeDisplay}, sitting as ${judgeCapacity}.`,
      ``,
      `I. CONSTITUTIONAL & STATUTORY MANDATE`,
      `1. WA Const. Art. IV, § 28 requires every Supreme and Superior Court Judge to take and subscribe the constitutional oath before entering upon official duties.`,
      `2. RCW 2.08.080 requires Superior Court Judges to file their subscribed oath with the Washington Secretary of State.`,
      `3. RCW 3.34.080 requires District Court Judges, Judges Pro Tempore, and Commissioners to file their subscribed oath and approved official bond with the County Auditor.`,
      `4. WA Const. Art. IV, § 7 requires written party stipulation for any Judge Pro Tempore to preside over a Superior Court cause.`,
      ``,
      `II. REQUESTED RECORD CONFIRMATION`,
      `Movant requests confirmation of (a) subscribed Oath of Office, (b) filing repository (Secretary of State or County Auditor), and (c) official surety bond / risk pool certificate.`,
      ``,
      `DATED this _____ day of _______________, 20___.`,
      ``,
      `__________________________________________`,
      `${appellantDisplay}, Pro Se Litigant`,
    ].join('\n');

  const buildPraRequestLetter = () => {
    const isDistrict = judgeCapacity.includes('District') || judgeCapacity.includes('Municipal');
    const recipient = isDistrict
      ? `County Auditor & Public Records Officer, County of ${countyProse}`
      : `Washington Secretary of State — Elections & Records Division`;
    const statute = isDistrict ? `RCW 3.34.080 & Title 42 RCW` : `RCW 2.08.080 & WA Const. Art. IV § 28`;

    return [
      `FORMAL PUBLIC RECORDS ACT REQUEST (CHAPTER 42.56 RCW)`,
      `DATE: _______________, 20___`,
      ``,
      `TO: ${recipient}`,
      `RE: CERTIFIED COPY OF JUDICIAL OATH OF OFFICE & OFFICIAL BOND (${judgeDisplay})`,
      ``,
      `Dear Public Records Officer:`,
      ``,
      `Pursuant to the Washington Public Records Act, Chapter 42.56 RCW, I request copies of the following identifiable public records:`,
      `1. The signed, subscribed Constitutional Oath of Office on file for ${judgeDisplay}, serving as ${judgeCapacity} in the County of ${countyProse}.`,
      `2. The filing stamp or certificate of election/appointment deposited pursuant to ${statute}.`,
      `3. The official surety bond or county risk pool certificate filed pursuant to RCW 3.34.080 and Chapter 42.08 RCW.`,
      ``,
      `Pursuant to RCW 42.56.520, please respond within five (5) business days.`,
      ``,
      `Sincerely,`,
      `__________________________________________`,
      `${appellantDisplay}, Requester`,
    ].join('\n');
  };

  const buildJurisdictionText = () => {
    const selectedDefectLines = JURISDICTION_DEFECT_ITEMS.filter((item) =>
      jurisdictionDefects.includes(item.id)
    ).map((item, idx) => `${idx + 1}. ${item.text}`);

    return [
      ...getHeader('SUPERIOR/DISTRICT COURT'),
      ``,
      `--------------------------------------------------------------------------------`,
      `${appellantDisplay}, Special Appearance Movant,     | NO. ${causeDisplay}`,
      `v.                                              | NOTICE OF SPECIAL APPEARANCE &`,
      `${appelleeDisplay}, Initiating Party.               | PLEA TO JURISDICTION / MOTION TO DISMISS`,
      `                                                | (CR 12(b)(1), CR 12(b)(2), CR 12(h)(3))`,
      `--------------------------------------------------------------------------------`,
      ``,
      `COMES NOW ${appellantDisplay}, appearing SPECIALLY AND NOT GENERALLY, solely to contest subject matter and personal jurisdiction without consenting to jurisdiction.`,
      ``,
      `I. CONTROLLING WASHINGTON AUTHORITY`,
      `1. CR 12(h)(3): Whenever it appears that the court lacks subject matter jurisdiction, the court SHALL dismiss the action.`,
      `2. Skagit County v. State, 93 Wn.2d 742 (1980): Subject matter jurisdiction cannot be waived or conferred by consent and may be raised at any time, including for the first time on appeal (RAP 2.5(a)(1)).`,
      ``,
      `II. SPECIFIC JURISDICTIONAL DEFECTS RAISED ON THE RECORD`,
      ...(selectedDefectLines.length > 0
        ? selectedDefectLines
        : ['1. Movant demands strict statutory proof of subject matter and personal jurisdiction on the record.']),
      customJurisdictionNotes.trim() ? `\nSupplemental Factual Grounds:\n${customJurisdictionNotes.trim()}` : '',
      ``,
      `III. PRAYER FOR RELIEF`,
      `Movant demands proof of lawful jurisdiction on the record and, absent strict statutory authority, moves for immediate dismissal with statutory costs under RCW 4.84.`,
      ``,
      `DATED this _____ day of _______________, 20___.`,
      ``,
      `__________________________________________`,
      `${appellantDisplay}, Movant Appearing Specially`,
    ]
      .filter((line) => line !== undefined)
      .join('\n');
  };

  const buildDueProcessText = () => {
    const selectedPillarClauses = DUE_PROCESS_PILLAR_ITEMS.filter((item) =>
      dueProcessPillars.includes(item.id)
    ).map((item, idx) => `${idx + 1}. ${item.clause}`);

    return [
      ...getHeader('SUPERIOR/DISTRICT COURT'),
      ``,
      `--------------------------------------------------------------------------------`,
      `${appellantDisplay}, Litigant Pro Se,               | NO. ${causeDisplay}`,
      `v.                                              | FORMAL DEMAND FOR PROCEDURAL DUE PROCESS,`,
      `${appelleeDisplay}, Opposing Party.                 | MANDATORY VERBATIM RECORDATION (RCW 2.32.200),`,
      `                                                | AND WRITTEN FINDINGS OF FACT (CR 52(a))`,
      `--------------------------------------------------------------------------------`,
      ``,
      `COMES NOW ${appellantDisplay}, pro se, and demands full procedural Due Process of Law pursuant to WA Const. Art. I, § 3 and the Fourteenth Amendment to the U.S. Constitution.`,
      ``,
      `I. ASSERTED CONSTITUTIONAL & STATUTORY DUE PROCESS SAFEGUARDS`,
      ...(selectedPillarClauses.length > 0
        ? selectedPillarClauses
        : ['1. Movant asserts full procedural due process under WA Const. Art. I, § 3.']),
      ``,
      `II. SPECIFIC OBJECTIONS FOR RECORD PRESERVATION`,
      customDueProcessNotes.trim() || 'Movant preserves all procedural objections for appellate review under RAP 2.5 and RALJ 2.2.',
      ``,
      `DATED this _____ day of _______________, 20___.`,
      ``,
      `__________________________________________`,
      `${appellantDisplay}, Pro Se Litigant`,
    ].join('\n');
  };

  const buildJudgeDisqualificationText = () =>
    [
      ...getHeader('SUPERIOR/DISTRICT COURT'),
      ``,
      `--------------------------------------------------------------------------------`,
      `${appellantDisplay}, Movant Pro Se,                 | NO. ${causeDisplay}`,
      `v.                                              | NOTICE OF DISQUALIFICATION OF JUDGE`,
      `${appelleeDisplay}, Opposing Party.                 | PURSUANT TO RCW 4.12.040 & RCW 4.12.050`,
      `                                                | (RIGHT TO IMPARTIAL TRIBUNAL — ART. I § 3)`,
      `--------------------------------------------------------------------------------`,
      ``,
      `TO: THE CLERK OF THE COURT, PRESIDING JUDGE, AND ALL PARTIES:`,
      ``,
      `NOTICE IS HEREBY GIVEN pursuant to RCW 4.12.040 and RCW 4.12.050 that ${appellantDisplay} formally disqualifies ${judgeDisplay} from presiding over any further proceedings in the above-captioned cause.`,
      ``,
      `STATUTORY CERTIFICATION (RCW 4.12.050):`,
      `1. No prior Notice of Disqualification has been filed by the undersigned in this action.`,
      `2. This Notice is timely filed before the named judge has made any discretionary ruling in this case.`,
      `3. Upon filing of this Notice, the judge loses authority to take further action except to transfer the case to another department.`,
      ``,
      `I declare under penalty of perjury under the laws of the State of Washington that the foregoing is true and correct.`,
      ``,
      `DATED this _____ day of _______________, 20___ at __________________, Washington.`,
      ``,
      `__________________________________________`,
      `${appellantDisplay}, Pro Se Litigant`,
    ].join('\n');

  const getWorkshopDocument = (formId: WorkshopFormId): { title: string; filename: string; masterTemplateId: string; text: string } => {
    switch (formId) {
      case 'ralj-appeal':
        return { title: 'RALJ Notice of Appeal', filename: 'RALJ_Notice_of_Appeal.txt', masterTemplateId: 'ralj-notice-of-appeal', text: buildRaljNoticeText() };
      case 'rap-appeal':
        return { title: 'RAP Notice of Appeal', filename: 'RAP_Notice_of_Appeal.txt', masterTemplateId: 'rap-notice-of-appeal', text: buildRapNoticeText() };
      case 'cr59-reconsideration':
        return { title: 'CR 59 Motion for Reconsideration', filename: 'CR59_Motion_for_Reconsideration.txt', masterTemplateId: 'rap-notice-of-appeal', text: buildCr59ReconsiderationText() };
      case 'record-designation':
        return { title: 'RAP 9.2 & 9.6 Record Designation', filename: 'RAP_9_2_9_6_Record_Designation.txt', masterTemplateId: 'rap-notice-of-appeal', text: buildRecordDesignationText() };
      case 'stay-supersedeas':
        return { title: 'Motion for Stay & Supersedeas Bond', filename: 'Motion_for_Stay_Supersedeas_Bond.txt', masterTemplateId: 'rap-notice-of-appeal', text: buildStaySupersedeasText() };
      case 'judicial-oath':
        return { title: 'Demand for Judicial Oath & Bond', filename: 'Demand_Judicial_Oath_Bond.txt', masterTemplateId: 'demand-judicial-oath', text: buildOathMotionText() };
      case 'pra-letter':
        return { title: 'RCW 42.56 PRA Oath Request', filename: 'RCW_42_56_PRA_Oath_Request.txt', masterTemplateId: 'demand-judicial-oath', text: buildPraRequestLetter() };
      case 'cr12-jurisdiction':
        return { title: 'CR 12(b) Challenge to Jurisdiction', filename: 'CR12b_Jurisdiction_Challenge.txt', masterTemplateId: 'challenge-to-jurisdiction', text: buildJurisdictionText() };
      case 'due-process-demand':
        return { title: 'Demand for Procedural Due Process', filename: 'Demand_Procedural_Due_Process.txt', masterTemplateId: 'demand-due-process', text: buildDueProcessText() };
      case 'judge-disqualification':
        return { title: 'RCW 4.12.050 Notice of Disqualification', filename: 'RCW_4_12_050_Disqualification.txt', masterTemplateId: 'demand-due-process', text: buildJudgeDisqualificationText() };
    }
  };

  const handleLaunchInWorkshop = (formType: WorkshopFormId) => {
    setWorkshopSelectedForm(formType);
    setActiveTab('appeals-forms');
  };

  const activeWorkshopDoc = getWorkshopDocument(workshopSelectedForm);

  return (
    <div className="space-y-6 pb-12">
      {actionSuccessMsg && (
        <div className="fixed bottom-12 right-6 z-50 bg-[#161618] text-white border border-emerald-400 px-4 py-2.5 rounded-[4px] shadow-2xl flex items-center gap-2 text-xs font-mono-code">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {/* Header & Tabs */}
      <div className="bg-[#161618] border border-[var(--border)] rounded-[4px] p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono-code text-[var(--accent)]">
              Washington Appellate &amp; Constitutional Hub · RAP 5.2 / RALJ 2.4 · WA Const. Art. I § 3 &amp; Art. IV § 28
            </div>
            <h1 className="text-xl sm:text-2xl font-oswald font-bold text-[var(--ink)] mt-1">
              Appeals, Judicial Oaths, Jurisdiction &amp; Due Process
            </h1>
            <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-1 max-w-3xl">
              Complete 7-stage Washington appellate and due process workflow with 10 fillable GR 14 filings, 30-day deadline calculation, judicial oath/bond PRA requests, CR 12(b) challenges, and courtroom bench scripts.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => handleLaunchInWorkshop(appealTier === 'RAP' ? 'rap-appeal' : 'ralj-appeal')}
              className="px-3.5 py-2 text-xs font-mono-code font-bold bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] rounded-[4px] transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>10-Form Workshop</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateToForms(appealTier === 'RAP' ? 'rap-notice-of-appeal' : 'ralj-notice-of-appeal')}
              className="px-3 py-2 text-xs font-mono-code font-semibold border border-[var(--border)] hover:border-[var(--accent)] text-[var(--ink)] rounded-[4px] transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Documents Suite</span>
            </button>
          </div>
        </div>

        {/* 6 Functional Sub-Tabs */}
        <div className="flex items-center gap-1 border-t border-[var(--border)] pt-3 overflow-x-auto">
          {(
            [
              { id: 'appeals-engine', label: 'Full Process & Deadlines', icon: <Scale className="w-3.5 h-3.5" /> },
              { id: 'appeals-forms', label: 'Forms Workshop (10)', icon: <Sliders className="w-3.5 h-3.5" /> },
              { id: 'judicial-oath', label: 'Judicial Oath & Bond', icon: <Landmark className="w-3.5 h-3.5" /> },
              { id: 'jurisdiction-challenge', label: 'Jurisdiction (CR 12(b))', icon: <ShieldAlert className="w-3.5 h-3.5" /> },
              { id: 'due-process', label: 'Due Process & Record', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
              { id: 'courtroom-script', label: 'Bench Scripts', icon: <BookOpen className="w-3.5 h-3.5" /> },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-mono-code transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-[var(--accent)] text-[#0D0D0E] font-bold'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.05]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ===================================================================
          TAB 1: FULL 7-STAGE APPEALS & DUE PROCESS ROADMAP + DEADLINE ENGINE
          =================================================================== */}
      {activeTab === 'appeals-engine' && (
        <div className="space-y-6">
          {/* Pathway Selector */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setAppealTier('RALJ')}
              className={`text-left p-4 rounded-[4px] border transition-colors cursor-pointer ${
                appealTier === 'RALJ'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border)] bg-[#161618] hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-mono-code">
                <span className="text-[var(--accent)] font-bold">RALJ Pathway · Limited Jurisdiction</span>
                <span className="text-[var(--ink-muted)] tabular-nums">30 Days (RALJ 2.4)</span>
              </div>
              <h3 className="text-base font-bold text-[var(--ink)] mt-1.5">
                District / Municipal Court &rarr; Superior Court
              </h3>
              <p className="text-xs text-[var(--ink-muted)] mt-1">
                Appeals from Small Claims, civil disputes up to $100,000, anti-harassment orders, and traffic/misdemeanor rulings.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setAppealTier('RAP')}
              className={`text-left p-4 rounded-[4px] border transition-colors cursor-pointer ${
                appealTier === 'RAP'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border)] bg-[#161618] hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-mono-code">
                <span className="text-[var(--accent)] font-bold">RAP Pathway · General Jurisdiction</span>
                <span className="text-[var(--ink-muted)] tabular-nums">30 Days (RAP 5.2)</span>
              </div>
              <h3 className="text-base font-bold text-[var(--ink)] mt-1.5">
                Superior Court &rarr; WA Court of Appeals / Supreme Court
              </h3>
              <p className="text-xs text-[var(--ink-muted)] mt-1">
                Appeals from civil trials, summary judgments, dissolution/custody decrees, and injunctions (Divisions I, II, or III).
              </p>
            </button>
          </div>

          {/* Interactive 30-Day Appeal & 10-Day CR 59 Tolling Calculator */}
          <div className="bg-[#161618] border border-[var(--border)] rounded-[4px] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[var(--accent)]" />
                <h3 className="text-base font-bold text-[var(--ink)]">
                  Statutory Appeal &amp; Reconsideration Deadline Calculator
                </h3>
              </div>
              <span className="text-xs font-mono-code text-[var(--ink-muted)]">CR 6(a) · RAP 18.6 · WA Holidays</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                  Date Judgment / Order Entered
                </label>
                <input
                  type="date"
                  value={judgmentDate}
                  onChange={(e) => setJudgmentDate(e.target.value)}
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 font-mono-code text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                  Appellate Pathway
                </label>
                <select
                  value={appealTier}
                  onChange={(e) => setAppealTier(e.target.value as 'RALJ' | 'RAP')}
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 font-mono-code text-[var(--ink)] cursor-pointer"
                >
                  <option value="RALJ">RALJ (District to Superior Court)</option>
                  <option value="RAP">RAP (Superior to Court of Appeals)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                  Appellate Forum / Division
                </label>
                {appealTier === 'RAP' ? (
                  <select
                    value={selectedDivision}
                    onChange={(e) => setSelectedDivision(e.target.value)}
                    className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 font-mono-code text-[var(--ink)] cursor-pointer"
                  >
                    <option value="Division I (Seattle)">Division I (Seattle)</option>
                    <option value="Division II (Tacoma)">Division II (Tacoma)</option>
                    <option value="Division III (Spokane)">Division III (Spokane)</option>
                    <option value="WA Supreme Court (Olympia)">WA Supreme Court (Direct Review)</option>
                  </select>
                ) : (
                  <input
                    type="text"
                    disabled
                    value={
                      captionCounty.trim()
                        ? `${captionCounty.trim()} Superior Court (RALJ Dept.)`
                        : 'County of ______________________ Superior Court (RALJ Dept.)'
                    }
                    className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 font-mono-code text-[var(--ink-muted)]"
                  />
                )}
              </div>
            </div>

            {appealDeadlineResult ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
                <div className="p-4 rounded-[4px] bg-[#0D0D0E] border border-[var(--accent)]/40 space-y-1">
                  <div className="text-[11px] font-mono-code text-[var(--accent)] font-bold">
                    30-DAY NOTICE OF APPEAL CUTOFF ({appealTier === 'RAP' ? 'RAP 5.2(a)' : 'RALJ 2.4(a)'})
                  </div>
                  <div className="text-lg font-mono-code font-bold tabular-nums text-[var(--ink)]">
                    {appealDeadlineResult.date.toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </div>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {appealDeadlineResult.rolledForward
                      ? 'Adjusted forward under CR 6(a) / RAP 18.6 because Day 30 landed on a weekend or WA holiday.'
                      : 'Strict jurisdictional filing deadline in the trial court clerk office (30 calendar days).'}
                  </p>
                </div>

                {cr59DeadlineResult && (
                  <div className="p-4 rounded-[4px] bg-[#0D0D0E] border border-[var(--border)] space-y-1">
                    <div className="text-[11px] font-mono-code text-[var(--ink-muted)] font-bold">
                      10-DAY CR 59 RECONSIDERATION TOLLING CUTOFF (RAP 5.2(e))
                    </div>
                    <div className="text-lg font-mono-code font-bold tabular-nums text-[var(--ink)]">
                      {cr59DeadlineResult.date.toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </div>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Timely filing a CR 59 motion pauses the 30-day appeal clock until the reconsideration order is entered.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-[4px] bg-[#0D0D0E] border border-dashed border-[var(--border)] text-xs text-[var(--ink-muted)]">
                Select the <strong className="text-[var(--ink)]">Date Judgment / Order Entered</strong> above to compute your 30-day {appealTier} appeal cutoff and 10-day CR 59 tolling deadline.
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleLaunchInWorkshop(appealTier === 'RAP' ? 'rap-appeal' : 'ralj-appeal')}
                className="px-3.5 py-2 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold cursor-pointer whitespace-nowrap"
              >
                Open {appealTier} Notice Form
              </button>
              {onLogAppealToWorkspace && appealDeadlineResult && (
                <button
                  type="button"
                  onClick={() => {
                    const d = appealDeadlineResult.date;
                    const isoLocal = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    onLogAppealToWorkspace({
                      title: `${appealTier} 30-Day Appeal Cutoff${captionCauseNo ? ` — ${captionCauseNo}` : ''}`,
                      deadlineDate: isoLocal,
                      tier: appealTier,
                      causeNo: captionCauseNo,
                      county: captionCounty || 'County TBD',
                      ruleRef: appealTier === 'RAP' ? 'RAP 5.2(a)' : 'RALJ 2.4(a)',
                    });
                    notify('Logged appeal cutoff to Calendar & Docket');
                  }}
                  className="px-3 py-2 rounded-[4px] border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-soft)] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log Cutoff to Docket &amp; Calendar</span>
                </button>
              )}
            </div>
          </div>

          {/* Complete 7-Step Interactive Appeals & Due Process Tracker */}
          <div className="bg-[#161618] border border-[var(--border)] rounded-[4px] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <h3 className="text-base font-bold text-[var(--ink)] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[var(--accent)]" />
                  <span>Complete 7-Stage Washington Appeals &amp; Due Process Checklist</span>
                </h3>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Track every mandatory step from trial-court due process preservation through appellate briefing and Supreme Court review.
                </p>
              </div>
              <span className="text-xs font-mono-code tabular-nums text-[var(--accent)] font-bold">
                {completedSteps.length} / {FULL_PROCESS_STEPS.length} Completed
              </span>
            </div>

            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[#0D0D0E]">
              {FULL_PROCESS_STEPS.map((step) => {
                const done = completedSteps.includes(step.id);
                return (
                  <div key={step.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleCompletedStep(step.id)}
                        className={`mt-0.5 w-5 h-5 rounded-[3px] border flex items-center justify-center shrink-0 cursor-pointer ${
                          done
                            ? 'bg-emerald-500 border-emerald-500 text-[#0D0D0E]'
                            : 'border-[var(--border)] hover:border-[var(--accent)]'
                        }`}
                        aria-label={`Mark ${step.title} complete`}
                      >
                        {done && <Check className="w-3.5 h-3.5" />}
                      </button>
                      <div className="space-y-1 min-w-0">
                        <div className="text-xs font-mono-code flex flex-wrap items-center gap-2">
                          <span className="text-[var(--accent)] font-bold tabular-nums">Step {step.stepNum}</span>
                          <span className="text-[var(--ink-muted)]" aria-hidden="true">·</span>
                          <span className="text-[var(--ink)]">{step.stage}</span>
                          <span className="text-[var(--ink-muted)]" aria-hidden="true">·</span>
                          <span className="text-[var(--ink-muted)]">{step.window}</span>
                          <span className="text-[var(--ink-muted)]" aria-hidden="true">·</span>
                          <span className="text-[var(--ink-muted)]">{step.rule}</span>
                        </div>
                        <div className={`text-sm font-semibold ${done ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink)]'}`}>
                          {step.title}
                        </div>
                        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">{step.description}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleLaunchInWorkshop(step.targetForm)}
                      className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer whitespace-nowrap self-start lg:self-center shrink-0"
                    >
                      {step.actionLabel} &rarr;
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 2: COMPLETE 10-FORM APPEALS & DUE PROCESS WORKSHOP
          =================================================================== */}
      {activeTab === 'appeals-forms' && (
        <div className="bg-[#161618] border border-[var(--border)] rounded-[4px] p-5 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div>
              <h3 className="text-base font-bold text-[var(--ink)]">
                Appeals &amp; Due Process Interactive Pleading Workshop (10 Fillable Filings)
              </h3>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Every form dynamically syncs with your case caption, dates, judicial officer, and assignments of error.
              </p>
            </div>
            <select
              aria-label="Select Appellate or Due Process Form"
              value={workshopSelectedForm}
              onChange={(e) => setWorkshopSelectedForm(e.target.value as WorkshopFormId)}
              className="bg-[#0D0D0E] border border-[var(--accent)]/60 rounded-[4px] px-3 py-2 text-xs font-mono-code font-bold text-[var(--ink)] cursor-pointer"
            >
              <option value="rap-appeal">1. RAP 5.2 Notice of Appeal (Superior &rarr; Court of Appeals)</option>
              <option value="ralj-appeal">2. RALJ 2.4 Notice of Appeal (District &rarr; Superior Court)</option>
              <option value="cr59-reconsideration">3. CR 59 Motion for Reconsideration (Tolls Appeal Clock)</option>
              <option value="record-designation">4. RAP 9.2 Statement of Arrangements &amp; RAP 9.6 Clerk Papers</option>
              <option value="stay-supersedeas">5. Motion for Stay of Execution &amp; Supersedeas Bond (RAP 8.1)</option>
              <option value="judicial-oath">6. Praecipe &amp; Demand for Judicial Oath &amp; Bond (Art. IV § 28)</option>
              <option value="pra-letter">7. RCW 42.56 Public Records Act Oath &amp; Bond Letter</option>
              <option value="cr12-jurisdiction">8. CR 12(b) Special Appearance &amp; Plea to Jurisdiction</option>
              <option value="due-process-demand">9. Demand for Procedural Due Process, Verbatim Record &amp; CR 52</option>
              <option value="judge-disqualification">10. RCW 4.12.050 Notice of Disqualification of Judge</option>
            </select>
          </div>

          {/* Jurisdiction & Caption Fields (leave any field blank to keep clean underline placeholders) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {onSelectJurisdiction && (
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                  Court Jurisdiction (adapts caption header)
                </label>
                <select
                  aria-label="Select Court Jurisdiction"
                  value={activeJurisdiction?.id || ''}
                  onChange={(e) => {
                    const found = JURISDICTIONS.find((j) => j.id === e.target.value);
                    if (found) onSelectJurisdiction(found);
                  }}
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 font-mono-code text-[var(--ink)] cursor-pointer"
                >
                  {JURISDICTIONS.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.name} ({j.localRulesCode})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className={onSelectJurisdiction ? 'sm:col-span-2' : ''}>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                County (leave blank for COUNTY OF ________)
              </label>
              <select
                aria-label="Select County"
                value={captionCounty}
                onChange={(e) => setCaptionCounty(e.target.value)}
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 font-mono-code text-[var(--ink)] cursor-pointer"
              >
                <option value="">County of ______________________ (Blank Placeholder)</option>
                {WA_COUNTIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Cause Number</label>
              <input
                value={captionCauseNo}
                onChange={(e) => setCaptionCauseNo(e.target.value)}
                placeholder="Leave blank for NO. ________"
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 font-mono-code text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Appellant / Movant</label>
              <input
                value={appellantName}
                onChange={(e) => setAppellantName(e.target.value)}
                placeholder="Leave blank for ________"
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 font-mono-code text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Opposing Party</label>
              <input
                value={appelleeName}
                onChange={(e) => setAppelleeName(e.target.value)}
                placeholder="Leave blank for ________"
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 font-mono-code text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Order / Judgment Title</label>
              <input
                value={orderTitle}
                onChange={(e) => setOrderTitle(e.target.value)}
                placeholder="Leave blank for ________"
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 font-mono-code text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Presiding Judge</label>
              <input
                value={judgeName}
                onChange={(e) => setJudgeName(e.target.value)}
                placeholder="Leave blank for Hon. ________"
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 font-mono-code text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Judgment Date</label>
              <input
                type="date"
                value={judgmentDate}
                onChange={(e) => setJudgmentDate(e.target.value)}
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 font-mono-code text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                {workshopSelectedForm === 'stay-supersedeas'
                  ? 'Supersedeas Bond Amount'
                  : workshopSelectedForm === 'record-designation'
                    ? 'Hearing Dates for Transcript'
                    : 'Trial Court Name'}
              </label>
              {workshopSelectedForm === 'stay-supersedeas' ? (
                <input
                  value={bondAmount}
                  onChange={(e) => setBondAmount(e.target.value)}
                  placeholder="Leave blank for $________"
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 font-mono-code text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60"
                />
              ) : workshopSelectedForm === 'record-designation' ? (
                <input
                  value={hearingDatesForTranscript}
                  onChange={(e) => setHearingDatesForTranscript(e.target.value)}
                  placeholder="Enter hearing dates or leave blank"
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 font-mono-code text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60"
                />
              ) : (
                <input
                  value={trialCourtName}
                  onChange={(e) => setTrialCourtName(e.target.value)}
                  placeholder="Leave blank for ________ Court"
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 font-mono-code text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60"
                />
              )}
            </div>
          </div>

          {(workshopSelectedForm === 'rap-appeal' ||
            workshopSelectedForm === 'ralj-appeal' ||
            workshopSelectedForm === 'cr59-reconsideration') && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                  Assigned Errors &amp; Due Process Grounds (Optional — blank lines inserted if empty)
                </label>
                <textarea
                  rows={3}
                  value={errorsAssigned}
                  onChange={(e) => setErrorsAssigned(e.target.value)}
                  placeholder="Enter numbered errors assigned on appeal, or leave blank for write-in lines..."
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] p-2.5 font-mono-code text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                  Relief Requested on Appeal (Optional — blank line inserted if empty)
                </label>
                <textarea
                  rows={3}
                  value={reliefSought}
                  onChange={(e) => setReliefSought(e.target.value)}
                  placeholder="Describe appellate relief requested, or leave blank..."
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] p-2.5 font-mono-code text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60"
                />
              </div>
            </div>
          )}

          {/* Export Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
            <span className="text-xs font-mono-code font-bold text-[var(--ink)]">
              Live GR 14 Preview: {activeWorkshopDoc.title}
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {onOpenInProStudio && (
                <button
                  type="button"
                  onClick={() => onOpenInProStudio(activeWorkshopDoc.title, activeWorkshopDoc.text)}
                  className="px-3.5 py-1.5 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <FileEdit className="w-3.5 h-3.5" />
                  <span>Edit in Word &amp; Adobe Pro Studio</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleCopyText(activeWorkshopDoc.text, 'workshop-copy')}
                className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center gap-1.5 cursor-pointer"
              >
                {copiedSection === 'workshop-copy' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSection === 'workshop-copy' ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(activeWorkshopDoc.filename, activeWorkshopDoc.text)}
                className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>.txt</span>
              </button>
              <button
                type="button"
                disabled={isGeneratingPdf}
                onClick={() => handleDownloadPdf(activeWorkshopDoc.title, activeWorkshopDoc.text)}
                className="px-3.5 py-1.5 rounded-[4px] border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-soft)] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isGeneratingPdf ? 'Generating...' : 'Download PDF'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] text-xs font-mono-code text-[var(--ink-muted)] hover:text-[var(--ink)] flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateToForms(activeWorkshopDoc.masterTemplateId)}
                className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--ink-muted)] hover:text-[var(--ink)] text-xs font-mono-code flex items-center gap-1 cursor-pointer"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Master Forms</span>
              </button>
            </div>
          </div>

          <pre className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] p-4 font-mono-code text-xs text-gray-200 overflow-x-auto max-h-96 leading-relaxed whitespace-pre-wrap">
            {activeWorkshopDoc.text}
          </pre>
        </div>
      )}

      {/* ===================================================================
          TAB 3: JUDICIAL OATH OF OFFICE & BOND INQUIRY
          =================================================================== */}
      {activeTab === 'judicial-oath' && (
        <div className="space-y-5">
          <div className="bg-[#161618] border border-[var(--border)] rounded-[4px] p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[var(--ink-muted)]">
              <div className="p-4 rounded-[4px] bg-[#0D0D0E] border border-[var(--border)] space-y-1.5">
                <div className="font-mono-code font-bold text-[var(--accent)]">
                  Superior Court Judges · WA Const. Art. IV § 28 &amp; RCW 2.08.080
                </div>
                <p>
                  Every Supreme and Superior Court Judge must take and subscribe the constitutional oath before assuming duties. Repository: <strong>Washington Secretary of State</strong>.
                </p>
              </div>
              <div className="p-4 rounded-[4px] bg-[#0D0D0E] border border-[var(--border)] space-y-1.5">
                <div className="font-mono-code font-bold text-[var(--accent)]">
                  District / Pro Tem / Commissioners · RCW 3.34.080 &amp; Art. IV § 7
                </div>
                <p>
                  Must file subscribed constitutional oath and approved official surety bond with the <strong>County Auditor</strong>. Judges Pro Tempore require written party consent.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-[4px] bg-red-500/10 border border-red-500/30 flex items-start gap-2.5 text-xs text-red-200">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>
                <strong>Statutory Practice Discipline:</strong> Keep judicial credential inquiries strictly within Washington statutory law (WA Const. Art. IV § 28, RCW 2.08.080, RCW 3.34.080, and RCW 42.56 PRA). Avoid non-statutory arguments that trigger CR 11 sanctions.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Judicial Officer</label>
                <input
                  value={judgeName}
                  onChange={(e) => setJudgeName(e.target.value)}
                  placeholder="Leave blank for Hon. ________"
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 font-mono-code text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Capacity</label>
                <select value={judgeCapacity} onChange={(e) => setJudgeCapacity(e.target.value)} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 font-mono-code text-[var(--ink)] cursor-pointer">
                  <option value="Superior Court Judge">Superior Court Judge (RCW 2.08.080)</option>
                  <option value="District Court Judge">District Court Judge (RCW 3.34.080)</option>
                  <option value="Court Commissioner">Court Commissioner (RCW 3.42.020)</option>
                  <option value="Judge Pro Tempore">Judge Pro Tempore (WA Const. Art. IV § 7)</option>
                  <option value="Municipal Court Judge">Municipal Court Judge (RCW 35.20.180)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">County</label>
                <select
                  aria-label="Select County for Oath Inquiry"
                  value={captionCounty}
                  onChange={(e) => setCaptionCounty(e.target.value)}
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 font-mono-code text-[var(--ink)] cursor-pointer"
                >
                  <option value="">County of ______________________ (Blank)</option>
                  {WA_COUNTIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">Cause Number</label>
                <input
                  value={captionCauseNo}
                  onChange={(e) => setCaptionCauseNo(e.target.value)}
                  placeholder="Leave blank for NO. ________"
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 font-mono-code text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2 flex-wrap">
                  <span className="text-xs font-mono-code font-bold text-[var(--accent)]">Court Praecipe / Oath Demand</span>
                  <div className="flex items-center gap-1.5">
                    {onOpenInProStudio && (
                      <button
                        type="button"
                        onClick={() => onOpenInProStudio('Demand for Judicial Oath & Bond', buildOathMotionText())}
                        className="px-2 py-1 rounded-[4px] border border-[var(--accent)] text-[var(--accent)] text-[11px] font-mono-code font-bold cursor-pointer"
                      >
                        Word / PDF Studio
                      </button>
                    )}
                    <button type="button" onClick={() => handleCopyText(buildOathMotionText(), 'oath-motion')} className="px-2 py-1 rounded-[4px] border border-[var(--border)] text-[11px] font-mono-code text-[var(--ink)] cursor-pointer">
                      {copiedSection === 'oath-motion' ? 'Copied' : 'Copy'}
                    </button>
                    <button type="button" onClick={() => handleDownloadPdf('Demand_Judicial_Oath_Bond', buildOathMotionText())} className="px-2 py-1 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] text-[11px] font-mono-code font-bold cursor-pointer">
                      PDF
                    </button>
                  </div>
                </div>
                <pre className="text-[11px] font-mono-code text-[var(--ink-muted)] whitespace-pre-wrap max-h-64 overflow-y-auto leading-relaxed">
                  {buildOathMotionText()}
                </pre>
              </div>

              <div className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2 flex-wrap">
                  <span className="text-xs font-mono-code font-bold text-[var(--accent)]">RCW 42.56 Public Records Request</span>
                  <div className="flex items-center gap-1.5">
                    {onOpenInProStudio && (
                      <button
                        type="button"
                        onClick={() => onOpenInProStudio('RCW 42.56 PRA Oath Request', buildPraRequestLetter())}
                        className="px-2 py-1 rounded-[4px] border border-[var(--accent)] text-[var(--accent)] text-[11px] font-mono-code font-bold cursor-pointer"
                      >
                        Word / PDF Studio
                      </button>
                    )}
                    <button type="button" onClick={() => handleCopyText(buildPraRequestLetter(), 'oath-pra')} className="px-2 py-1 rounded-[4px] border border-[var(--border)] text-[11px] font-mono-code text-[var(--ink)] cursor-pointer">
                      {copiedSection === 'oath-pra' ? 'Copied' : 'Copy'}
                    </button>
                    <button type="button" onClick={() => downloadTextFile('RCW_42_56_Oath_Request.txt', buildPraRequestLetter())} className="px-2 py-1 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] text-[11px] font-mono-code font-bold cursor-pointer">
                      .txt
                    </button>
                  </div>
                </div>
                <pre className="text-[11px] font-mono-code text-[var(--ink-muted)] whitespace-pre-wrap max-h-64 overflow-y-auto leading-relaxed">
                  {buildPraRequestLetter()}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 4: JURISDICTION CHALLENGE (DYNAMICALLY WIRED TO CHECKBOXES)
          =================================================================== */}
      {activeTab === 'jurisdiction-challenge' && (
        <div className="bg-[#161618] border border-[var(--border)] rounded-[4px] p-5 space-y-5">
          <div className="border-b border-[var(--border)] pb-3">
            <h3 className="text-base font-bold text-[var(--ink)]">
              Special Appearance &amp; Challenge to Jurisdiction (CR 12(b)(1), CR 12(b)(2), CR 12(h)(3))
            </h3>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Toggle the jurisdictional defects below — the pleading text updates live and exports to PDF or .txt.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {JURISDICTION_DEFECT_ITEMS.map((item) => {
              const checked = jurisdictionDefects.includes(item.id);
              return (
                <label
                  key={item.id}
                  className={`flex items-start gap-2.5 p-3 rounded-[4px] border cursor-pointer transition-colors ${
                    checked ? 'bg-[var(--accent-soft)] border-[var(--accent)]' : 'bg-[#0D0D0E] border-[var(--border)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleJurisdictionDefect(item.id)}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="font-semibold text-[var(--ink)]">{item.title}</div>
                    <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">{item.detail}</div>
                  </div>
                </label>
              );
            })}
          </div>

          <div>
            <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
              Supplemental Factual Grounds (Synced Live into Motion)
            </label>
            <textarea
              rows={2}
              value={customJurisdictionNotes}
              onChange={(e) => setCustomJurisdictionNotes(e.target.value)}
              placeholder="Optional supplemental facts regarding service defects, statutory venue, or monetary limits..."
              className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] p-2.5 text-xs font-mono-code text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60"
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-[var(--border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono-code font-bold text-[var(--ink)]">
                Live CR 12(b) Special Appearance &amp; Plea to Jurisdiction
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                {onOpenInProStudio && (
                  <button
                    type="button"
                    onClick={() => onOpenInProStudio('CR 12(b) Challenge to Jurisdiction', buildJurisdictionText())}
                    className="px-3 py-1.5 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileEdit className="w-3.5 h-3.5" />
                    <span>Edit in Word &amp; Adobe Pro Studio</span>
                  </button>
                )}
                <button type="button" onClick={() => handleCopyText(buildJurisdictionText(), 'cr12-copy')} className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] text-xs font-mono-code text-[var(--ink)] cursor-pointer">
                  {copiedSection === 'cr12-copy' ? 'Copied' : 'Copy'}
                </button>
                <button type="button" onClick={() => downloadTextFile('CR12b_Jurisdiction_Challenge.txt', buildJurisdictionText())} className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] text-xs font-mono-code text-[var(--ink)] cursor-pointer">
                  .txt
                </button>
                <button type="button" onClick={() => handleDownloadPdf('CR12b_Plea_to_Jurisdiction', buildJurisdictionText())} className="px-3.5 py-1.5 rounded-[4px] border border-[var(--accent)] text-[var(--accent)] text-xs font-mono-code font-bold cursor-pointer">
                  Download PDF
                </button>
              </div>
            </div>
            <pre className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] p-4 font-mono-code text-xs text-gray-200 overflow-x-auto max-h-80 leading-relaxed whitespace-pre-wrap">
              {buildJurisdictionText()}
            </pre>
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 5: DUE PROCESS & VERBATIM RECORD (DYNAMICALLY WIRED TO CHECKBOXES)
          =================================================================== */}
      {activeTab === 'due-process' && (
        <div className="bg-[#161618] border border-[var(--border)] rounded-[4px] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
            <div>
              <h3 className="text-base font-bold text-[var(--ink)]">
                Constitutional Due Process Safeguards (WA Const. Art. I § 3 &amp; 14th Amendment)
              </h3>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Select the due process pillars to assert in your live filing — or launch the RCW 4.12.050 Disqualification Notice.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleLaunchInWorkshop('judge-disqualification')}
              className="px-3 py-1.5 rounded-[4px] border border-[var(--accent)] text-[var(--accent)] text-xs font-mono-code font-bold cursor-pointer whitespace-nowrap"
            >
              RCW 4.12.050 Judge Disqualification &rarr;
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {DUE_PROCESS_PILLAR_ITEMS.map((item) => {
              const checked = dueProcessPillars.includes(item.id);
              return (
                <label
                  key={item.id}
                  className={`flex items-start gap-2.5 p-3.5 rounded-[4px] border cursor-pointer transition-colors ${
                    checked ? 'bg-[var(--accent-soft)] border-[var(--accent)]' : 'bg-[#0D0D0E] border-[var(--border)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleDueProcessPillar(item.id)}
                    className="mt-0.5"
                  />
                  <div className="space-y-1">
                    <div className="font-semibold text-[var(--ink)]">{item.title}</div>
                    <div className="text-[11px] font-mono-code text-[var(--accent)]">{item.rule}</div>
                    <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">{item.summary}</p>
                  </div>
                </label>
              );
            })}
          </div>

          <div>
            <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
              Specific Due Process Objections to Preserve on the Record (Editable)
            </label>
            <textarea
              rows={2}
              value={customDueProcessNotes}
              onChange={(e) => setCustomDueProcessNotes(e.target.value)}
              placeholder="Optional specific procedural objections to preserve on the record..."
              className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] p-2.5 text-xs font-mono-code text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60"
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-[var(--border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono-code font-bold text-[var(--ink)]">
                Live Demand for Procedural Due Process &amp; Verbatim Record
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                {onOpenInProStudio && (
                  <button
                    type="button"
                    onClick={() => onOpenInProStudio('Demand for Procedural Due Process', buildDueProcessText())}
                    className="px-3 py-1.5 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileEdit className="w-3.5 h-3.5" />
                    <span>Edit in Word &amp; Adobe Pro Studio</span>
                  </button>
                )}
                <button type="button" onClick={() => handleCopyText(buildDueProcessText(), 'dp-copy')} className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] text-xs font-mono-code text-[var(--ink)] cursor-pointer">
                  {copiedSection === 'dp-copy' ? 'Copied' : 'Copy'}
                </button>
                <button type="button" onClick={() => downloadTextFile('Due_Process_Demand.txt', buildDueProcessText())} className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] text-xs font-mono-code text-[var(--ink)] cursor-pointer">
                  .txt
                </button>
                <button type="button" onClick={() => handleDownloadPdf('Demand_Procedural_Due_Process', buildDueProcessText())} className="px-3.5 py-1.5 rounded-[4px] border border-[var(--accent)] text-[var(--accent)] text-xs font-mono-code font-bold cursor-pointer">
                  Download PDF
                </button>
              </div>
            </div>
            <pre className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] p-4 font-mono-code text-xs text-gray-200 overflow-x-auto max-h-80 leading-relaxed whitespace-pre-wrap">
              {buildDueProcessText()}
            </pre>
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 6: PRO SE BENCH SCRIPTS
          =================================================================== */}
      {activeTab === 'courtroom-script' && (
        <div className="bg-[#161618] border border-[var(--border)] rounded-[4px] p-5 space-y-4">
          <div className="border-b border-[var(--border)] pb-3">
            <h3 className="text-base font-bold text-[var(--ink)]">Pro Se Courtroom Bench Scripts</h3>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Polite, strictly statutory oral record scripts for hearings in Washington District and Superior Courts.
            </p>
          </div>

          {[
            {
              id: 'script-1',
              title: '1. Preserving Special Appearance & Jurisdiction (CR 12(b))',
              why: 'Prevents opposing counsel from claiming your appearance waived CR 12(b)(2) personal jurisdiction defenses.',
              quote: `"Your Honor, for the record, my name is ${appellantDisplay}. I am appearing specially today and not generally pursuant to Civil Rule 12(b). I preserve all objections to subject matter jurisdiction and insufficiency of service under CR 4, and my appearance shall not waive jurisdictional defects."`,
            },
            {
              id: 'script-2',
              title: '2. Confirming Verbatim Recordation Before Proceeding (RCW 2.32.200)',
              why: 'Ensures every objection and ruling is preserved for a RAP 9.2 / RALJ 2.6 verbatim transcript.',
              quote: `"Your Honor, before we proceed on the merits, I respectfully request confirmation that the official digital recording system or court reporter is active pursuant to RCW 2.32.200 and CRLJ 80 so that a complete verbatim record is preserved."`,
            },
            {
              id: 'script-3',
              title: '3. Requesting Written Findings & Preserving Appeal Rights (CR 52(a))',
              why: 'Creates an appealable factual record and avoids implied findings on contested motions.',
              quote: `"Your Honor, for purposes of appellate preservation under CR 52(a) and RAP 2.5, I respectfully request that the Court enter separate written Findings of Fact and Conclusions of Law stating the factual and statutory basis for today's ruling."`,
            },
            {
              id: 'script-4',
              title: '4. Respectful Inquiry Regarding Pro Tem Consent (WA Const. Art. IV § 7)',
              why: 'A Judge Pro Tempore in Superior Court cannot preside without written stipulation of the parties.',
              quote: `"Your Honor, with full respect for the Court, may the record reflect whether you are sitting as an elected judge, a court commissioner, or a judge pro tempore? If pro tempore, I have not executed written consent under WA Const. Art. IV § 7 and respectfully request reassignment to an elected judge."`,
            },
          ].map((s) => (
            <div key={s.id} className="p-4 rounded-[4px] bg-[#0D0D0E] border border-[var(--border)] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono-code font-bold text-[var(--accent)]">{s.title}</span>
                <button
                  type="button"
                  onClick={() => handleCopyText(s.quote, s.id)}
                  className="text-xs font-mono-code text-[var(--ink-muted)] hover:text-[var(--ink)] flex items-center gap-1 cursor-pointer"
                >
                  {copiedSection === s.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSection === s.id ? 'Copied' : 'Copy Script'}</span>
                </button>
              </div>
              <p className="text-xs font-mono-code text-[var(--ink)] leading-relaxed">{s.quote}</p>
              <div className="text-[11px] text-[var(--ink-muted)]">{s.why}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
