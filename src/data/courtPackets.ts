import { CaseCaption, FactEntry } from '../pleading';

export interface CourtPacketData {
  id: 'civil-packet' | 'family-packet' | 'custody-5050-packet';
  title: string;
  tagline: string;
  court: 'District Court' | 'Superior Court' | 'Both';
  statutoryAuthority: string;
  estimatedFee: string;
  description: string;
  accentColor: string;
  badge: string;
  mandatoryForms: {
    code: string;
    title: string;
    mandatoryReason: string;
    statutoryRef?: string;
  }[];
  filingSteps: {
    step: number;
    title: string;
    description: string;
  }[];
  defaultCaption: CaseCaption;
  defaultFacts: FactEntry[];
  custodySchedules?: {
    id: string;
    name: string;
    pattern: string;
    description: string;
    pros: string[];
    exchangeTimes: string;
  }[];
  holidayProvisions?: {
    holiday: string;
    evenYears: string;
    oddYears: string;
  }[];
  decisionMakingProvisions?: {
    category: string;
    allocation: string;
    disputeProtocol: string;
  }[];
}

export const COURT_PACKETS: Record<string, CourtPacketData> = {
  'civil-packet': {
    id: 'civil-packet',
    title: 'Civil Case Action & Response Packet',
    tagline: 'Civil claims, breach of contract, property damages & debt defense',
    court: 'Both',
    statutoryAuthority: 'RCW 3.66.020 (District Court $100k) · Title 4 RCW · CR 4 & CR 7 · CRLJ Rules',
    estimatedFee: '$83 to $240 (or $0 with GR 34 Fee Waiver)',
    description: 'Complete verified pleading packet for initiating or defending civil disputes in Washington courts. Includes mandatory 20-day civil summons, formal complaint, answer with affirmative defenses, and proof of service.',
    accentColor: '#38bdf8', // Sky blue
    badge: 'Civil Pleading & Defense',
    mandatoryForms: [
      {
        code: 'CR 4.0100 / CRLJ 01.0100',
        title: 'Civil Summons (Notice to Defendant)',
        mandatoryReason: 'Mandatory notice under CR 4; establishes strict 20-day answer deadline (60 days if out of state).',
        statutoryRef: 'CR 4(a) / RCW 4.28.080',
      },
      {
        code: 'CR 7.0100 / CRLJ 01.0200',
        title: 'Civil Complaint / Statement of Claim',
        mandatoryReason: 'Commences civil action setting forth parties, jurisdiction, causes of action, and prayer for relief.',
        statutoryRef: 'CR 3 / CR 8',
      },
      {
        code: 'CR 12.0100 / CRLJ 01.0300',
        title: 'Answer & Affirmative Defenses',
        mandatoryReason: 'Mandatory defense pleading asserting denials and affirmative defenses (Statute of Limitations, Accord & Satisfaction).',
        statutoryRef: 'CR 8(c) / CR 12(b)',
      },
      {
        code: 'WPF GR 14.0100',
        title: 'Washington Court Pleading Declaration (GR 14)',
        mandatoryReason: 'Washington GR 14 format declaration signed under penalty of perjury under RCW 9A.72.085.',
        statutoryRef: 'GR 14 / RCW 9A.72.085',
      },
      {
        code: 'WPF GR 34.0100',
        title: 'Motion & Declaration for Waiver of Filing Fees',
        mandatoryReason: 'Provides 100% waiver of filing fees and surcharges for income-qualified litigants.',
        statutoryRef: 'GR 34',
      },
      {
        code: 'CR 5.0100',
        title: 'Certificate of Service by Mail / Electronic Means',
        mandatoryReason: 'Evidences proper service of pleadings upon opposing counsel or self-represented party.',
        statutoryRef: 'CR 5(b)(2)',
      },
    ],
    filingSteps: [
      {
        step: 1,
        title: 'Draft Civil Summons & Complaint',
        description: 'Verify cause of action within statute of limitations (RCW 4.16: 6 years for written contract, 3 years for oral contract or injury).',
      },
      {
        step: 2,
        title: 'File with Court Clerk & Pay / Waive Fee',
        description: 'File with Superior Court ($240) or District Court ($83-$103). If low-income, submit GR 34 Fee Waiver simultaneously.',
      },
      {
        step: 3,
        title: 'Effectuate Personal Service',
        description: 'Have a non-party adult (or sheriff/process server) hand-deliver summons and complaint to defendant. File return of service.',
      },
      {
        step: 4,
        title: 'Compute CR 6 Deadlines & Case Schedule',
        description: 'Track the 20-day answer deadline. If defendant fails to appear or answer, file Motion for Default Judgment under CR 55.',
      },
    ],
    defaultCaption: {
      countyName: '',
      actionType: 'other',
      petitionerName: '',
      respondentName: '',
      causeNumber: '',
      documentTitle: "PLAINTIFF'S VERIFIED COMPLAINT FOR DAMAGES (BREACH OF CONTRACT)",
      declarantName: '',
      signedAtCity: '',
      signedAtState: 'Washington',
    },
    defaultFacts: [{ id: '1', date: '', desc: '' }],
  },

  'family-packet': {
    id: 'family-packet',
    title: 'Family Court Dissolution & Relief Packet',
    tagline: 'Divorce petition, summons, financial declaration & confidential information',
    court: 'Superior Court',
    statutoryAuthority: 'Title 26 RCW · RCW 26.09.020 · GR 22 Sealed Records · 90-Day Waiting Period',
    estimatedFee: '$314 to $374 (GR 34 Fee Waiver available)',
    description: 'Mandatory pattern form suite for Washington dissolution of marriage, legal separation, and spousal relief. Enforces GR 22 sealed financial record protections and mandatory 90-day statutory cooling-off compliance.',
    accentColor: '#fbbf24', // Amber/gold
    badge: 'Divorce & Family Relief',
    mandatoryForms: [
      {
        code: 'FL Divorce 201',
        title: 'Petition for Divorce (Dissolution of Marriage)',
        mandatoryReason: 'Mandatory pattern form establishing jurisdictional facts, marriage breakdown, asset/debt division, and spousal support.',
        statutoryRef: 'RCW 26.09.020',
      },
      {
        code: 'FL Divorce 200',
        title: 'Summons: Notice About Marriage / Partnership',
        mandatoryReason: 'Statutory 20-day notice served on respondent; cautions against disposing of community property.',
        statutoryRef: 'CR 4 / RCW 26.09.030',
      },
      {
        code: 'FL All Family 001',
        title: 'Confidential Information Form (CIF)',
        mandatoryReason: 'Required under GR 22 to safeguard SSNs, birth dates, and driver license numbers in sealed clerk envelope.',
        statutoryRef: 'GR 22(b)',
      },
      {
        code: 'FL All Family 130',
        title: 'Financial Declaration',
        mandatoryReason: 'Sworn disclosure of monthly gross income, allowable deductions, living expenses, and community debt obligations.',
        statutoryRef: 'Local Court Rules (PCLR / KCLR)',
      },
      {
        code: 'FL All Family 140',
        title: 'Declaration in Support of Temporary Orders',
        mandatoryReason: 'Sworn Washington pleading declaration (GR 14) requesting immediate temporary spousal support, property use, or fee advances.',
        statutoryRef: 'RCW 9A.72.085 / CR 65',
      },
      {
        code: 'FL All Family 141',
        title: 'Proof of Personal Service',
        mandatoryReason: 'Sworn declaration by server verifying personal delivery of petition and summons.',
        statutoryRef: 'CR 4(g)',
      },
    ],
    filingSteps: [
      {
        step: 1,
        title: 'Complete Mandatory Pattern Forms',
        description: 'Prepare Petition (FL Divorce 201), Summons (FL Divorce 200), and Confidential Information Form (FL All Family 001).',
      },
      {
        step: 2,
        title: 'File Initial Action with Superior Court Clerk',
        description: 'Pay filing fee or file GR 34 fee waiver. Clerk assigns cause number and judicial department.',
      },
      {
        step: 3,
        title: 'Serve Respondent Personally',
        description: 'Have non-party adult hand-deliver petition and summons to spouse. File Proof of Service immediately.',
      },
      {
        step: 4,
        title: 'Mandatory 90-Day Statutory Waiting Period',
        description: 'RCW 26.09.030 prohibits entry of any final dissolution order until at least 90 days have elapsed from service and filing.',
      },
      {
        step: 5,
        title: 'Mediation & Final Decrees',
        description: 'Complete mandatory county family law mediation. Finalize Findings and Conclusions and Final Divorce Order.',
      },
    ],
    defaultCaption: {
      countyName: '',
      actionType: 'marriage',
      petitionerName: '',
      respondentName: '',
      causeNumber: '',
      documentTitle: 'PETITION FOR DISSOLUTION OF MARRIAGE (RCW 26.09.020)',
      declarantName: '',
      signedAtCity: '',
      signedAtState: 'Washington',
    },
    defaultFacts: [{ id: '1', date: '', desc: '' }],
  },

  'custody-5050-packet': {
    id: 'custody-5050-packet',
    title: '50/50 Equal Custody & Parenting Plan Packet',
    tagline: 'Equal shared residential schedule, joint legal decision-making & holiday matrix',
    court: 'Superior Court',
    statutoryAuthority: 'RCW 26.09.181 · RCW 26.09.187 (Best Interests Criteria) · RCW 26.09.260',
    estimatedFee: '$56 to $260 (or $0 if responding / filing inside open dissolution)',
    description: 'Specialized equal-time custody suite implementing balanced 50/50 residential schedules (2-2-3 rotation, 2-2-5-5, alternating weeks), mutual joint legal decision-making protocols, and alternate-year holiday matrices.',
    accentColor: '#34d399', // Emerald/mint green
    badge: '50/50 Equal Shared Custody',
    custodySchedules: [
      {
        id: 'schedule-223',
        name: '2-2-3 Alternating Rotation (Recommended for Young Children)',
        pattern: 'Week 1: Parent A (Mon/Tue), Parent B (Wed/Thu), Parent A (Fri/Sat/Sun). Week 2: Parent B (Mon/Tue), Parent A (Wed/Thu), Parent B (Fri/Sat/Sun).',
        description: 'Children spend equal time with each parent (7 days each over a 14-day cycle) without ever being away from either parent for more than 3 consecutive days.',
        pros: ['Frequent contact with both parents', 'No long separations', 'Alternating 3-day weekends'],
        exchangeTimes: 'School drop-off or 5:00 PM on exchange days at designated agreed location or school.',
      },
      {
        id: 'schedule-2255',
        name: '2-2-5-5 Predictable Weekday Schedule',
        pattern: 'Parent A always has Mon/Tue; Parent B always has Wed/Thu; parents alternate 3-day weekends (Fri/Sat/Sun).',
        description: 'Fixed weekday schedule gives parents predictable weekly work and extracurricular routines while providing equal 50/50 parenting time over every two-week cycle.',
        pros: ['Fixed weekly activity nights', 'Predictable daycare/sports routines', 'Equal weekend distribution'],
        exchangeTimes: 'Mondays after school and Wednesdays after school, weekend returns Sunday 7:00 PM or Monday morning.',
      },
      {
        id: 'schedule-alt-weeks',
        name: 'Alternating Weeks (7-on / 7-off) (Recommended for School Age & Teens)',
        pattern: 'One week with Parent A, next week with Parent B, alternating on Friday after school.',
        description: 'Minimizes transitions during the school week, allows uninterrupted focus on homework and projects, and gives parents a full week of continuous parenting.',
        pros: ['Only one transition per week', 'Fewer packing/baggage transfers', 'Uninterrupted school weeks'],
        exchangeTimes: 'Fridays at dismissal from school or 4:00 PM.',
      },
    ],
    decisionMakingProvisions: [
      {
        category: 'Major Non-Emergency Healthcare',
        allocation: 'Joint / Mutual Consent (50/50)',
        disputeProtocol: 'Both parents must consult with child’s pediatrician. In emergency, parent with physical custody acts immediately and notifies other parent within 2 hours.',
      },
      {
        category: 'Education & School Enrollment',
        allocation: 'Joint / Mutual Consent (50/50)',
        disputeProtocol: 'Child shall remain in current public school district unless both parents agree in writing. Both parents have equal portal and teacher conference access.',
      },
      {
        category: 'Religious Upbringing & Spiritual Guidance',
        allocation: 'Joint / Each Parent During Residential Time',
        disputeProtocol: 'Each parent may guide religious upbringing during their respective residential time without disparagement.',
      },
      {
        category: 'Extracurricular Activities',
        allocation: 'Joint Agreement if Requiring Mutual Cost / Transportation',
        disputeProtocol: 'Activities that overlap parenting time require 14 days advance written consent. Costs shared pro rata or 50/50.',
      },
    ],
    holidayProvisions: [
      { holiday: 'Thanksgiving Holiday (Wed 5 PM - Sun 6 PM)', evenYears: 'Parent A', oddYears: 'Parent B' },
      { holiday: 'Winter Break Part 1 (Dec 23 - Dec 28)', evenYears: 'Parent B', oddYears: 'Parent A' },
      { holiday: 'Winter Break Part 2 / New Year (Dec 28 - Jan 2)', evenYears: 'Parent A', oddYears: 'Parent B' },
      { holiday: 'Spring Break (Full week)', evenYears: 'Parent B', oddYears: 'Parent A' },
      { holiday: "Mother's Day Weekend", evenYears: 'Mother (Every Year)', oddYears: 'Mother (Every Year)' },
      { holiday: "Father's Day Weekend", evenYears: 'Father (Every Year)', oddYears: 'Father (Every Year)' },
      { holiday: 'Summer Uninterrupted Vacation (2 weeks)', evenYears: 'Agreed 14 days by May 1', oddYears: 'Agreed 14 days by May 1' },
    ],
    mandatoryForms: [
      {
        code: 'FL All Family 140',
        title: 'Proposed Parenting Plan (50/50 Schedule)',
        mandatoryReason: 'Mandatory Washington parenting plan specifying residential schedule, decision-making, dispute resolution, and relocation provisions.',
        statutoryRef: 'RCW 26.09.181',
      },
      {
        code: 'FL All Family 140 / Dec',
        title: 'Declaration in Support of 50/50 Custody',
        mandatoryReason: 'Sworn Washington declaration (GR 14) proving that 50/50 custody satisfies the statutory best interests factors under RCW 26.09.187.',
        statutoryRef: 'RCW 26.09.187(3)',
      },
      {
        code: 'WSCSS - Schedule',
        title: 'Washington Child Support Worksheets (50/50 Deviation)',
        mandatoryReason: 'Worksheets calculating child support with residential credit deviation request for equal physical custody.',
        statutoryRef: 'RCW 26.19.075(1)(d)',
      },
      {
        code: 'FL All Family 130',
        title: 'Financial Declaration',
        mandatoryReason: 'Mandatory disclosure of incomes for determining proportionate health insurance, daycare, and extracurricular expense sharing.',
        statutoryRef: 'Local Court Rules',
      },
    ],
    filingSteps: [
      {
        step: 1,
        title: 'Select 50/50 Residential Schedule Pattern',
        description: 'Choose 2-2-3 rotation, 2-2-5-5, or alternating weeks based on children’s ages and school distance.',
      },
      {
        step: 2,
        title: 'Formulate Joint Decision-Making & Dispute Resolution',
        description: 'Draft specific 48-hour consultation protocols and mandatory mediation provisions pursuant to RCW 26.09.187.',
      },
      {
        step: 3,
        title: 'Complete Alternate-Year Holiday & Vacation Matrix',
        description: 'Assign even/odd years for Thanksgiving, Winter Break, and 14 days of summer vacation time.',
      },
      {
        step: 4,
        title: 'Calculate Child Support Residential Credit',
        description: 'Request a residential credit deviation under RCW 26.19.075 because the child spends 50% of overnight time with each parent.',
      },
      {
        step: 5,
        title: 'File & Present to Superior Court Commissioner',
        description: 'Present agreed plan for ex parte entry, or file for temporary orders hearing if contested.',
      },
    ],
    defaultCaption: {
      countyName: '',
      actionType: 'marriage',
      petitionerName: '',
      respondentName: '',
      causeNumber: '',
      documentTitle: 'PROPOSED PARENTING PLAN (50/50 EQUAL RESIDENTIAL SCHEDULE)',
      declarantName: '',
      signedAtCity: '',
      signedAtState: 'Washington',
    },
    defaultFacts: [{ id: '1', date: '', desc: '' }],
  },
};
