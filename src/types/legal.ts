export type CourtLevel =
  | 'Superior Court'
  | 'District Court'
  | 'Small Claims'
  | 'Municipal Court';

export type CaseCategory =
  | 'Civil / Contract'
  | 'Housing / Landlord-Tenant'
  | 'Small Claims (≤ $10,000)'
  | 'Family Law'
  | 'Protection Order';

export type PartyRole = 'Plaintiff / Petitioner' | 'Defendant / Respondent';

export interface ReadinessItem {
  id: string;
  stage: string;
  title: string;
  ruleCitation: string;
  guidance: string;
  completed: boolean;
}

export interface DeadlineItem {
  id: string;
  title: string;
  ruleCitation: string;
  triggerDate: string;
  dueDate: string;
  status: 'Upcoming' | 'Due Soon' | 'Completed';
  notes: string;
}

export interface ExhibitItem {
  id: string;
  label: string;
  title: string;
  category:
    | 'Contract / Lease'
    | 'Correspondence'
    | 'Payment / Receipt'
    | 'Photo / Inspection'
    | 'Sworn Statement';
  dateObtained: string;
  redactedGR31: boolean;
  authenticated: boolean;
  includedInPacket: boolean;
  description: string;
}

export type PleadingTemplateType =
  | 'Notice of Appearance (Pro Se)'
  | 'Answer & Affirmative Defenses'
  | 'Motion & Declaration for Fee Waiver (GR 34)'
  | 'General Motion & Declaration (CR 7)'
  | 'Certificate of Service (CR 5)';

export interface PleadingDraft {
  id: string;
  templateType: PleadingTemplateType;
  title: string;
  reliefRequested: string;
  factsBody: string;
  signingCity: string;
  signingDate: string;
  updatedAt: string;
}

export interface HearingOutline {
  openingStatement: string;
  keyFacts: string;
  legalBasis: string;
  requestedRelief: string;
  checkedEtiquette: string[];
}

export interface CaseMatter {
  id: string;
  title: string;
  county: string;
  courtLevel: CourtLevel;
  caseCategory: CaseCategory;
  causeNumber: string;
  department: string;
  partyRole: PartyRole;
  petitionerName: string;
  respondentName: string;
  opposingCounsel: string;
  filingCity: string;
  nextHearingDate: string;
  readiness: ReadinessItem[];
  deadlines: DeadlineItem[];
  exhibits: ExhibitItem[];
  drafts: PleadingDraft[];
  hearingOutline: HearingOutline;
}

export interface CourtFormRef {
  code: string;
  title: string;
  category:
    | 'Civil'
    | 'Family Law'
    | 'Small Claims'
    | 'Protection Orders'
    | 'Eviction / Housing'
    | 'Fee Waivers & Service';
  courtLevel: string;
  feeNote: string;
  serviceRule: string;
  summary: string;
  keySteps: string[];
}

export interface CountyDirectoryEntry {
  county: string;
  courthouseName: string;
  address: string;
  localRules: string;
  eFiling: string;
  facilitatorInfo: string;
}

export interface DeadlineRulePreset {
  id: string;
  label: string;
  ruleCitation: string;
  days: number;
  direction: 'after' | 'before';
  countMethod: 'calendar' | 'court';
  description: string;
}
