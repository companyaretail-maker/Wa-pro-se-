import { ContractDocument, INITIAL_CONTRACTS } from '../data/legalData';

export type PracticeSection =
  | 'matters'
  | 'contacts'
  | 'tasks'
  | 'calendar'
  | 'activities'
  | 'communications'
  | 'jurisdictions';

export type WorkSubView = 'work' | 'editor' | 'docket' | 'library';

export interface ClioMatter {
  id: string;
  matterNumber: string;
  title: string;
  clientName: string;
  opposingParty: string;
  causeNumber: string;
  practiceArea: string;
  jurisdictionId: string;
  jurisdictionName: string;
  courtLevel: string;
  status: 'Open' | 'Pending Filing' | 'In Appeal' | 'Closed';
  openedDate: string;
  nextDeadline: string;
  notes: string;
}

export interface ClioTask {
  id: string;
  title: string;
  matterId: string;
  matterLabel: string;
  dueDate: string;
  priority: 'High' | 'Normal' | 'Low';
  status: 'Pending' | 'In Progress' | 'Completed';
  ruleCitation: string;
}

export interface ClioCalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  matterId: string;
  matterLabel: string;
  jurisdictionName: string;
  category: 'Hearing' | 'Filing Deadline' | 'Appeal Cutoff' | 'Service Cutoff' | 'Conference';
  location: string;
}

export interface ClioContact {
  id: string;
  name: string;
  role:
    | 'Litigant / Client'
    | 'Opposing Party'
    | 'Opposing Counsel'
    | 'Court Clerk'
    | 'Judicial Officer'
    | 'Witness / Process Server';
  organization: string;
  email: string;
  phone: string;
  address: string;
  jurisdictionName: string;
}

export interface ClioActivityEntry {
  id: string;
  type: 'Time' | 'Court Fee / Expense';
  date: string;
  matterId: string;
  matterLabel: string;
  description: string;
  durationMinutes: number;
  amount: number;
  status: 'Paid' | 'Waived (GR 34)' | 'Logged';
}

export interface ClioCommunication {
  id: string;
  date: string;
  direction: 'Outgoing' | 'Incoming' | 'Court Notice';
  channel:
    | 'Certified Mail (CR 5)'
    | 'E-Service / Portal'
    | 'Public Records Act (RCW 42.56)'
    | 'Email'
    | 'Phone Call';
  contactName: string;
  matterLabel: string;
  subject: string;
  summary: string;
}

export interface GrowIntakeLead {
  id: string;
  contactName: string;
  email: string;
  phone: string;
  caseType: string;
  jurisdictionId: string;
  jurisdictionLabel: string;
  stage:
    | 'New Intake'
    | 'Conflict & Jurisdiction Check'
    | 'Documents Pending'
    | 'Converted to Matter';
  estimatedValue: string;
  createdAt: string;
  notes: string;
}

export interface WorkChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  skillUsed?: string;
  jurisdictionUsed?: string;
  attachmentName?: string;
  sources?: Array<{ title: string; uri: string }>;
}

export interface WorkConversation {
  id: string;
  title: string;
  matterId: string;
  matterLabel: string;
  jurisdictionId: string;
  skill: string;
  updatedAt: string;
  attachmentName?: string;
  attachmentExcerpt?: string;
  messages: WorkChatMessage[];
}

export interface WorkEditorDoc {
  id: string;
  title: string;
  matterId: string;
  matterLabel: string;
  jurisdictionLabel: string;
  updatedAt: string;
  content: string;
}

export interface DocketEntry {
  id: string;
  docketNumber: string;
  filingDate: string;
  matterId: string;
  matterLabel: string;
  jurisdiction: string;
  filedBy: string;
  description: string;
  ruleRef: string;
  status: 'Filed' | 'Noted for Hearing' | 'Served' | 'Order Entered' | 'Pending Clerk';
}

export interface LibraryClauseItem {
  id: string;
  category:
    | 'WA Civil & Motions'
    | 'Appellate (RAP / RALJ)'
    | 'Constitutional & Oath'
    | 'Federal (FRCP)'
    | 'Commercial & Delaware';
  citation: string;
  title: string;
  summary: string;
  clauseText: string;
  promptTemplate: string;
}

export interface UnifiedWorkspaceState {
  matters: ClioMatter[];
  tasks: ClioTask[];
  events: ClioCalendarEvent[];
  contacts: ClioContact[];
  activities: ClioActivityEntry[];
  communications: ClioCommunication[];
  growLeads: GrowIntakeLead[];
  conversations: WorkConversation[];
  editorDocs: WorkEditorDoc[];
  docketEntries: DocketEntry[];
  rightsDocuments: ContractDocument[];
}

export const LEGAL_LIBRARY_ITEMS: LibraryClauseItem[] = [
  {
    id: 'lib-rcw-9a72085',
    category: 'WA Civil & Motions',
    citation: 'RCW 9A.72.085',
    title: 'Washington Unsworn Declaration Under Penalty of Perjury',
    summary: 'Mandatory statutory perjury certification replacing notarized affidavits in all Washington courts.',
    clauseText:
      'I declare under penalty of perjury under the laws of the State of Washington that the foregoing is true and correct.\n\nSigned at __________________, Washington, on __________________, 20____.\n\n________________________________________\nDeclarant (Pro Se)',
    promptTemplate:
      'Draft a Washington State Declaration under RCW 9A.72.085 supporting my motion with numbered factual paragraphs.',
  },
  {
    id: 'lib-cr12b',
    category: 'WA Civil & Motions',
    citation: 'CR 12(b)(1)–(5)',
    title: 'Special Appearance & Challenge to Jurisdiction / Service',
    summary: 'Preserves objections to subject matter jurisdiction, personal jurisdiction, and insufficient service of process.',
    clauseText:
      'SPECIAL APPEARANCE & JURISDICTIONAL OBJECTION (CR 12(b)): The undersigned appears specially and solely to contest subject matter jurisdiction, personal jurisdiction, and sufficiency of service of process pursuant to CR 4 and CR 12(b)(1)–(5), without waiving any jurisdictional defect.',
    promptTemplate:
      'Draft a CR 12(b) motion to dismiss challenging defective service under CR 4 and lack of jurisdiction in Washington Superior Court.',
  },
  {
    id: 'lib-gr22',
    category: 'WA Civil & Motions',
    citation: 'GR 22 / GR 31',
    title: 'Personal Identifier Redaction & Sealed Financial Notice',
    summary: 'Compliance statement confirming redaction of SSNs, DOBs, and financial account numbers under GR 22 and GR 31.',
    clauseText:
      'CERTIFICATION OF COMPLIANCE WITH GR 22 & GR 31: The undersigned certifies that all restricted personal identifiers (Social Security numbers, dates of birth, and full financial account numbers) have been redacted from this public filing or submitted under Sealed Financial Source Documents cover sheet (FL All Family 011).',
    promptTemplate:
      'Review my Washington court declaration for GR 22 and GR 31 redaction compliance and draft a Sealed Financial Source cover notice.',
  },
  {
    id: 'lib-rap52',
    category: 'Appellate (RAP / RALJ)',
    citation: 'RAP 5.2 / RALJ 2.4',
    title: '30-Day Notice of Appeal & Preservation of Record',
    summary: 'Statutory notice invoking Washington Court of Appeals (RAP) or Superior Court (RALJ) appellate jurisdiction.',
    clauseText:
      'NOTICE OF APPEAL: Pursuant to RAP 5.2(a) / RALJ 2.4(a), Appellant seeks review by the appellate court of the final judgment and written orders entered on [DATE], together with all interlocutory rulings prejudicially affecting the decision, and demands preservation of the complete electronic recording and verbatim report of proceedings.',
    promptTemplate:
      'Draft a Washington Notice of Appeal under RAP 5.2 / RALJ 2.4 with Designation of Clerk’s Papers and Statement of Arrangements.',
  },
  {
    id: 'lib-oath-art4',
    category: 'Constitutional & Oath',
    citation: 'WA Const. Art. IV § 28',
    title: 'Judicial Oath & Public Records Verification Clause',
    summary: 'Formal statutory verification referencing WA Const. Art. IV § 28, RCW 2.08.080, and RCW 42.56.',
    clauseText:
      'STATUTORY PUBLIC RECORDS & OATH VERIFICATION (RCW 42.56 / WA Const. Art. IV § 28): Requesting certified copies of the subscribed and filed oath of office (RCW 2.08.080 / RCW 3.34.080) and any applicable bond or appointment record maintained by the Secretary of State or County Auditor.',
    promptTemplate:
      'Draft a clean RCW 42.56 Public Records Act request for certified judicial oath of office records under WA Const. Art. IV § 28.',
  },
  {
    id: 'lib-frcp6',
    category: 'Federal (FRCP)',
    citation: 'FRCP 6 / W.D. Wash. LCR 7',
    title: 'Federal Motion Certification & Word Count Compliance',
    summary: 'Required Local Civil Rule 7(e) word-count certification for Western District of Washington filings.',
    clauseText:
      'WORD COUNT CERTIFICATION (W.D. Wash. LCR 7(e)): I certify that this memorandum contains [COUNT] words, in compliance with the Local Civil Rules for the United States District Court for the Western District of Washington.',
    promptTemplate:
      'Format my federal motion and Local Civil Rule 7(e) certification for U.S. District Court, Western District of Washington.',
  },
  {
    id: 'lib-de-ucc1',
    category: 'Commercial & Delaware',
    citation: '6 Del. C. Art. 9',
    title: 'Delaware Governing Law & UCC-1 Reservation of Rights',
    summary: 'Commercial reservation of rights and secured collateral notice under Delaware UCC Article 9.',
    clauseText:
      'RESERVATION OF RIGHTS & GOVERNING LAW (6 Del. C. § 1-308 & Art. 9): All rights, remedies, and perfected security interests under the Delaware Uniform Commercial Code are expressly reserved. Nothing herein constitutes a waiver or novation of any commercial obligation or UCC-1 financing statement.',
    promptTemplate:
      'Draft a Delaware commercial notice of default and UCC-1 collateral reservation letter citing 6 Del. C. Article 9.',
  },
];

const STORAGE_KEY = 'wa_prose_unified_workspace_v2';

const DEFAULT_WORKSPACE_STATE: UnifiedWorkspaceState = {
  matters: [
    {
      id: 'm-default-1',
      matterNumber: 'WA-2026-001',
      title: 'King County Civil Contract & Lien Enforcement',
      clientName: 'Pro Se Litigant',
      opposingParty: 'Respondent / Defendant',
      causeNumber: '26-2-04182-7 SEA',
      practiceArea: 'Civil Litigation',
      jurisdictionId: 'king-county',
      jurisdictionName: 'King County, WA',
      courtLevel: 'Superior & District Court',
      status: 'Open',
      openedDate: '2026-01-15',
      nextDeadline: '',
      notes: 'Special appearance & CR 12(b) jurisdiction review pending; KCLR 7 9-day motion calendar applies.',
    },
  ],
  tasks: [
    {
      id: 't-default-1',
      title: 'Verify GR 22 redactions before e-filing declaration',
      matterId: 'm-default-1',
      matterLabel: 'WA-2026-001 · King County Civil Contract & Lien',
      dueDate: '2026-12-20',
      priority: 'High',
      status: 'Pending',
      ruleCitation: 'GR 22 / GR 14',
    },
  ],
  events: [
    {
      id: 'ev-default-1',
      title: 'Civil Motion Confirmation Cutoff (12:00 PM)',
      date: '2026-12-22',
      time: '12:00 PM',
      matterId: 'm-default-1',
      matterLabel: 'WA-2026-001 · King County Civil Contract & Lien',
      jurisdictionName: 'King County, WA',
      category: 'Filing Deadline',
      location: 'King County Superior Court E-Filing (KCEF)',
    },
  ],
  contacts: [
    {
      id: 'c-default-1',
      name: 'King County Superior Court Clerk (DJA)',
      role: 'Court Clerk',
      organization: 'King County Courthouse, Room E-609',
      email: '',
      phone: '(206) 296-9300',
      address: '516 Third Ave, Room E-609, Seattle, WA 98104',
      jurisdictionName: 'King County, WA',
    },
  ],
  activities: [
    {
      id: 'a-default-1',
      type: 'Court Fee / Expense',
      date: '2026-01-15',
      matterId: 'm-default-1',
      matterLabel: 'WA-2026-001 · King County Civil Contract & Lien',
      description: 'Superior Court Civil Filing Fee (RCW 36.18.020)',
      durationMinutes: 0,
      amount: 240,
      status: 'Paid',
    },
  ],
  communications: [
    {
      id: 'cm-default-1',
      date: '2026-01-16',
      direction: 'Outgoing',
      channel: 'Certified Mail (CR 5)',
      contactName: 'Opposing Party',
      matterLabel: 'WA-2026-001 · King County Civil Contract & Lien',
      subject: 'Service of Summons & Complaint',
      summary: 'Served via certified mail with CR 5 Declaration of Service prepared for court docket.',
    },
  ],
  growLeads: [
    {
      id: 'lead-default-1',
      contactName: 'Puget Sound Commercial Framing Dispute',
      email: '',
      phone: '',
      caseType: 'Civil Litigation / Construction Lien',
      jurisdictionId: 'king-county',
      jurisdictionLabel: 'King County, WA',
      stage: 'Conflict & Jurisdiction Check',
      estimatedValue: '$45,000',
      createdAt: '2026-01-14',
      notes: 'Verify RCW 60.04.091 90-day construction lien recording window and Superior Court venue.',
    },
  ],
  conversations: [],
  editorDocs: [
    {
      id: 'doc-default-1',
      title: 'GR 14 Motion & Declaration Draft',
      matterId: 'm-default-1',
      matterLabel: 'WA-2026-001 · King County Civil Contract & Lien',
      jurisdictionLabel: 'King County, WA (KCLR)',
      updatedAt: '2026-01-15',
      content:
        'SUPERIOR COURT OF WASHINGTON FOR KING COUNTY\n\nPRO SE LITIGANT,\n                    Plaintiff,\n       v.\nRESPONDENT / DEFENDANT,\n                    Defendant.\n\nNO. 26-2-04182-7 SEA\nMOTION AND DECLARATION IN SUPPORT OF RELIEF\n\n1. RELIEF REQUESTED\nPlaintiff respectfully moves the Court for the relief described herein pursuant to CR 7 and KCLR 7.\n\n2. DECLARATION UNDER PENALTY OF PERJURY (RCW 9A.72.085)\nI declare under penalty of perjury under the laws of the State of Washington that the foregoing is true and correct.\n',
    },
  ],
  docketEntries: [
    {
      id: 'dk-default-1',
      docketNumber: 'DKT-001',
      filingDate: '2026-01-15',
      matterId: 'm-default-1',
      matterLabel: 'WA-2026-001 · King County Civil Contract & Lien',
      jurisdiction: 'King County, WA',
      filedBy: 'Pro Se Litigant',
      description: 'Complaint & 20-Day Civil Summons (CR 4)',
      ruleRef: 'CR 4 / GR 14',
      status: 'Filed',
    },
  ],
  rightsDocuments: INITIAL_CONTRACTS,
};

function loadLegacyRepublicaDocs(): ContractDocument[] | null {
  try {
    const raw =
      localStorage.getItem('republica_local_contracts_v1') ||
      localStorage.getItem('preamble_local_contracts_v1') ||
      localStorage.getItem('lexsyntax_local_contracts_v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function loadUnifiedWorkspace(): UnifiedWorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const legacy = loadLegacyRepublicaDocs();
      return legacy ? { ...DEFAULT_WORKSPACE_STATE, rightsDocuments: legacy } : DEFAULT_WORKSPACE_STATE;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_WORKSPACE_STATE;
    const legacy = loadLegacyRepublicaDocs();
    return {
      matters: Array.isArray(parsed.matters) ? parsed.matters : DEFAULT_WORKSPACE_STATE.matters,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : DEFAULT_WORKSPACE_STATE.tasks,
      events: Array.isArray(parsed.events) ? parsed.events : DEFAULT_WORKSPACE_STATE.events,
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : DEFAULT_WORKSPACE_STATE.contacts,
      activities: Array.isArray(parsed.activities) ? parsed.activities : DEFAULT_WORKSPACE_STATE.activities,
      communications: Array.isArray(parsed.communications)
        ? parsed.communications
        : DEFAULT_WORKSPACE_STATE.communications,
      growLeads: Array.isArray(parsed.growLeads) ? parsed.growLeads : DEFAULT_WORKSPACE_STATE.growLeads,
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : DEFAULT_WORKSPACE_STATE.conversations,
      editorDocs: Array.isArray(parsed.editorDocs) ? parsed.editorDocs : DEFAULT_WORKSPACE_STATE.editorDocs,
      docketEntries: Array.isArray(parsed.docketEntries) ? parsed.docketEntries : DEFAULT_WORKSPACE_STATE.docketEntries,
      rightsDocuments:
        Array.isArray(parsed.rightsDocuments) && parsed.rightsDocuments.length > 0
          ? parsed.rightsDocuments
          : legacy || DEFAULT_WORKSPACE_STATE.rightsDocuments,
    };
  } catch {
    return DEFAULT_WORKSPACE_STATE;
  }
}

export function saveUnifiedWorkspace(state: UnifiedWorkspaceState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}
