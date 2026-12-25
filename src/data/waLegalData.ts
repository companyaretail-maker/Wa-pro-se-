import type {
  CaseMatter,
  CountyDirectoryEntry,
  CourtFormRef,
  DeadlineRulePreset,
} from '../types/legal';

export const WA_COUNTIES: string[] = [
  'Adams',
  'Asotin',
  'Benton',
  'Chelan',
  'Clallam',
  'Clark',
  'Columbia',
  'Cowlitz',
  'Douglas',
  'Ferry',
  'Franklin',
  'Garfield',
  'Grant',
  'Grays Harbor',
  'Island',
  'Jefferson',
  'King',
  'Kitsap',
  'Kittitas',
  'Klickitat',
  'Lewis',
  'Lincoln',
  'Mason',
  'Okanogan',
  'Pacific',
  'Pend Oreille',
  'Pierce',
  'San Juan',
  'Skagit',
  'Skamania',
  'Snohomish',
  'Spokane',
  'Stevens',
  'Thurston',
  'Wahkiakum',
  'Walla Walla',
  'Whatcom',
  'Whitman',
  'Yakima',
];

// 125% Federal Poverty Guidelines monthly thresholds (used by WA Courts under GR 34)
export const GR34_MONTHLY_125_FPL: Record<number, number> = {
  1: 1630,
  2: 2203,
  3: 2776,
  4: 3349,
  5: 3922,
  6: 4495,
  7: 5068,
  8: 5641,
};

export const DEADLINE_PRESETS: DeadlineRulePreset[] = [
  {
    id: 'cr12-answer-instate',
    label: 'Answer to Summons & Complaint (Personal Service in WA)',
    ruleCitation: 'WA CR 12(a)(1)',
    days: 20,
    direction: 'after',
    countMethod: 'calendar',
    description: 'Defendant has 20 calendar days after personal service within Washington State to serve an Answer or Notice of Appearance.',
  },
  {
    id: 'cr12-answer-outstate',
    label: 'Answer to Summons (Served Outside WA / Publication)',
    ruleCitation: 'WA CR 12(a)(3)-(4)',
    days: 60,
    direction: 'after',
    countMethod: 'calendar',
    description: '60 calendar days after out-of-state personal service or first publication.',
  },
  {
    id: 'lcr7-nondispositive',
    label: 'File & Serve Non-Dispositive Motion (King County LCR 7)',
    ruleCitation: 'King County LCR 7(b)(4)',
    days: 9,
    direction: 'before',
    countMethod: 'court',
    description: 'Moving party files and serves motion, declaration, and proposed order at least 9 court days before the hearing.',
  },
  {
    id: 'lcr7-response',
    label: 'File & Serve Response to Non-Dispositive Motion',
    ruleCitation: 'King County LCR 7(b)(4)(D)',
    days: 4,
    direction: 'before',
    countMethod: 'court',
    description: 'Opposing party files and serves response papers by noon 4 court days before the scheduled hearing.',
  },
  {
    id: 'lcr7-reply',
    label: 'File & Serve Reply Brief (Strict Reply)',
    ruleCitation: 'King County LCR 7(b)(4)(E)',
    days: 2,
    direction: 'before',
    countMethod: 'court',
    description: 'Moving party may file a strict reply by noon 2 court days before the hearing.',
  },
  {
    id: 'cr56-summary-judgment',
    label: 'Summary Judgment Motion Filing Deadline',
    ruleCitation: 'WA CR 56(c)',
    days: 28,
    direction: 'before',
    countMethod: 'calendar',
    description: 'Motion and supporting affidavits must be filed and served not later than 28 calendar days before the hearing.',
  },
  {
    id: 'cr56-opposition',
    label: 'Summary Judgment Opposition Filing Deadline',
    ruleCitation: 'WA CR 56(c)',
    days: 11,
    direction: 'before',
    countMethod: 'calendar',
    description: 'Adverse party may file and serve opposing affidavits not later than 11 calendar days before the hearing.',
  },
  {
    id: 'rcw1240-small-claims',
    label: 'Serve Small Claims Notice of Claim Before Hearing',
    ruleCitation: 'RCW 12.40.050',
    days: 10,
    direction: 'before',
    countMethod: 'calendar',
    description: 'Notice of Small Claim must be served on the defendant at least 10 days before the scheduled court appearance.',
  },
  {
    id: 'rap52-appeal',
    label: 'Notice of Appeal from Final Judgment',
    ruleCitation: 'WA RAP 5.2(a)',
    days: 30,
    direction: 'after',
    countMethod: 'calendar',
    description: 'Must be filed in the trial court within 30 calendar days after entry of the final decision.',
  },
];

function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getNthWeekdayOfMonth(
  year: number,
  monthZeroIdx: number,
  weekday: number,
  nth: number
): string {
  const first = new Date(year, monthZeroIdx, 1);
  const offset = (weekday - first.getDay() + 7) % 7;
  const day = 1 + offset + (nth - 1) * 7;
  return formatISODate(new Date(year, monthZeroIdx, day));
}

function getLastWeekdayOfMonth(
  year: number,
  monthZeroIdx: number,
  weekday: number
): string {
  const last = new Date(year, monthZeroIdx + 1, 0);
  const offset = (last.getDay() - weekday + 7) % 7;
  const day = last.getDate() - offset;
  return formatISODate(new Date(year, monthZeroIdx, day));
}

function observeFixedHoliday(year: number, monthZeroIdx: number, day: number): string {
  const d = new Date(year, monthZeroIdx, day);
  if (d.getDay() === 6) {
    d.setDate(d.getDate() - 1);
  } else if (d.getDay() === 0) {
    d.setDate(d.getDate() + 1);
  }
  return formatISODate(d);
}

export function getWAStateHolidays(year: number): Set<string> {
  const holidays = new Set<string>([
    observeFixedHoliday(year, 0, 1), // New Year's Day
    getNthWeekdayOfMonth(year, 0, 1, 3), // MLK Jr. Day
    getNthWeekdayOfMonth(year, 1, 1, 3), // Presidents' Day
    getLastWeekdayOfMonth(year, 4, 1), // Memorial Day
    observeFixedHoliday(year, 5, 19), // Juneteenth
    observeFixedHoliday(year, 6, 4), // Independence Day
    getNthWeekdayOfMonth(year, 8, 1, 1), // Labor Day
    observeFixedHoliday(year, 10, 11), // Veterans Day
  ]);

  // Thanksgiving (4th Thursday of Nov) + Native American Heritage Day (Friday after)
  const thanksgivingStr = getNthWeekdayOfMonth(year, 10, 4, 4);
  holidays.add(thanksgivingStr);
  const tDate = new Date(`${thanksgivingStr}T12:00:00`);
  tDate.setDate(tDate.getDate() + 1);
  holidays.add(formatISODate(tDate));

  holidays.add(observeFixedHoliday(year, 11, 25)); // Christmas Day
  return holidays;
}

export function isWACourtHolidayOrWeekend(date: Date): boolean {
  const day = date.getDay();
  if (day === 0 || day === 6) return true;
  const iso = formatISODate(date);
  const year = date.getFullYear();
  return (
    getWAStateHolidays(year).has(iso) ||
    getWAStateHolidays(year + 1).has(iso) ||
    getWAStateHolidays(year - 1).has(iso)
  );
}

export interface DeadlineCalculationResult {
  dueDate: string;
  formattedDueDate: string;
  dayOfWeek: string;
  adjustedForWeekendOrHoliday: boolean;
  mailDaysAdded: number;
  explanation: string;
}

export function calculateWACourtDeadline(
  triggerDateStr: string,
  days: number,
  direction: 'after' | 'before',
  countMethod: 'calendar' | 'court',
  servedByMail: boolean
): DeadlineCalculationResult {
  const base = new Date(`${triggerDateStr}T12:00:00`);
  const step = direction === 'after' ? 1 : -1;
  const effectiveMethod =
    countMethod === 'court' || (days < 7 && countMethod === 'calendar')
      ? 'court'
      : 'calendar';

  const cursor = new Date(base);

  if (effectiveMethod === 'court') {
    let remaining = days;
    while (remaining > 0) {
      cursor.setDate(cursor.getDate() + step);
      if (!isWACourtHolidayOrWeekend(cursor)) {
        remaining -= 1;
      }
    }
  } else {
    cursor.setDate(cursor.getDate() + step * days);
  }

  let mailDaysAdded = 0;
  if (servedByMail) {
    mailDaysAdded = 3;
    cursor.setDate(cursor.getDate() + step * 3);
  }

  let adjustedForWeekendOrHoliday = false;
  while (isWACourtHolidayOrWeekend(cursor)) {
    adjustedForWeekendOrHoliday = true;
    // Per WA CR 6(a), if deadline falls on weekend/holiday, roll to next court day (or prior court day if counting backwards)
    cursor.setDate(cursor.getDate() + (direction === 'after' ? 1 : -1));
  }

  const dueDate = formatISODate(cursor);
  const formattedDueDate = cursor.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const dayOfWeek = cursor.toLocaleDateString('en-US', { weekday: 'long' });

  const notes: string[] = [];
  if (effectiveMethod === 'court') {
    notes.push('Excluded weekends and RCW 1.16.050 Washington legal holidays per CR 6(a).');
  } else {
    notes.push('Counted calendar days per CR 6(a).');
  }
  if (servedByMail) {
    notes.push('Added 3 days for service by mail per CR 6(e).');
  }
  if (adjustedForWeekendOrHoliday) {
    notes.push('Rolled off a weekend or state court holiday to the adjacent court business day.');
  }

  return {
    dueDate,
    formattedDueDate,
    dayOfWeek,
    adjustedForWeekendOrHoliday,
    mailDaysAdded,
    explanation: notes.join(' '),
  };
}

export const WA_COURT_FORMS: CourtFormRef[] = [
  {
    code: 'GR 34 / WPF All Cases 01.0300',
    title: 'Motion & Declaration for Waiver of Civil Filing Fees and Surcharges',
    category: 'Fee Waivers & Service',
    courtLevel: 'Superior, District & Municipal Courts',
    feeNote: 'Free to file — waives initial civil filing fees ($240 Superior / $83 District / $50 Small Claims)',
    serviceRule: 'Presented ex parte to the Clerk or Judge at initial filing; no service required before approval.',
    summary:
      'Mandatory statewide form under Washington General Rule 34 when a self-represented party receives means-tested public assistance or earns at or below 125% of the Federal Poverty Guidelines.',
    keySteps: [
      'Complete Financial Statement (WPF All Cases 01.0320) detailing monthly net income and household size.',
      'Attach proof of qualifying benefits (DSHS award letter, SSI, Apple Health) if applicable.',
      'Submit proposed Order (WPF All Cases 01.0330) with your initial complaint or answer.',
    ],
  },
  {
    code: 'CR 4 / Summons',
    title: 'Civil Summons (20-Day Personal Service)',
    category: 'Civil',
    courtLevel: 'Superior Court',
    feeNote: 'Issued by plaintiff; $240 Superior Court civil filing fee (unless waived via GR 34)',
    serviceRule: 'Must be personally served by someone over age 18 who is NOT a party to the case (CR 4(c)).',
    summary:
      'Notifies the defendant that a civil lawsuit has been filed or commenced in Washington Superior Court and starts the 20-day clock to respond.',
    keySteps: [
      'Include a reliable Washington mailing address where you can receive legal papers.',
      'Have a non-party adult, registered process server, or County Sheriff serve Summons + Complaint.',
      'File the signed Return / Proof of Service with the court clerk.',
    ],
  },
  {
    code: 'CR 5 / Certificate of Service',
    title: 'Declaration / Certificate of Service',
    category: 'Fee Waivers & Service',
    courtLevel: 'All Washington State Courts',
    feeNote: 'No filing fee',
    serviceRule: 'Required for every motion, answer, or brief filed after the initial Summons (CR 5(b)).',
    summary:
      'Sworn declaration under penalty of perjury (RCW 9A.72.085) proving how and when copies of your filing were delivered to the opposing party or their attorney.',
    keySteps: [
      'Confirm whether the opposing party consented in writing to email e-service (CR 5(b)(7)).',
      'If serving by USPS first-class mail, add 3 calendar days to response deadlines (CR 6(e)).',
      'Sign and date with the Washington city where executed.',
    ],
  },
  {
    code: 'SC-100 / RCW 12.40',
    title: 'Notice of Small Claim (Up to $10,000 for Individuals)',
    category: 'Small Claims',
    courtLevel: 'District Court — Small Claims Dept.',
    feeNote: '$35–$50 filing fee depending on county surcharge',
    serviceRule: 'Serve at least 10 days before the hearing via personal service or certified mail (RCW 12.40.050).',
    summary:
      'Streamlined, attorney-free forum in Washington District Courts for money damages up to $10,000 (for natural persons; $5,000 for businesses).',
    keySteps: [
      'Verify defendant resides, works, or operates a business in that District Court county.',
      'Complete Notice of Small Claim and pay the clerk fee or file GR 34.',
      'Prepare organized payment receipts, leases, or photos for mandatory mediation or hearing.',
    ],
  },
  {
    code: 'FL All Family 101 & 135',
    title: 'Proof of Personal Service & Family Law Declaration',
    category: 'Family Law',
    courtLevel: 'Superior Court — Family Law',
    feeNote: 'Initial dissolution/parentage petition $314 (waivable via GR 34); motions no separate fee',
    serviceRule: 'Initial petitions require personal service; subsequent motions follow CR 5 & local LCR 7.',
    summary:
      'Core mandatory Washington Pattern Forms used in parenting plans, child support modifications, and dissolution proceedings.',
    keySteps: [
      'Check county-specific Family Law Facilitator rules before noting a motion on the commissioner calendar.',
      'Redact confidential financial account numbers and SSNs per GR 31; use FL All Family 011 Sealed Financial Source Documents.',
      'Deliver judge working copies to the court clerk or designated box by the local LCR deadline.',
    ],
  },
  {
    code: 'PO 001 / RCW 7.105',
    title: 'Petition for Protection Order (Civil Harassment / Domestic Violence / Stalking)',
    category: 'Protection Orders',
    courtLevel: 'Superior or District Court',
    feeNote: '$0 filing fee for Domestic Violence, Sexual Assault, Stalking, and Vulnerable Adult orders (RCW 7.105.105)',
    serviceRule: 'Law enforcement serves respondent without cost in qualifying RCW 7.105 petitions.',
    summary:
      'Unified Washington civil protection order petition under RCW Chapter 7.105 covering temporary immediate orders and full 1-year+ orders.',
    keySteps: [
      'Describe specific recent incidents with dates, times, and direct quotes in chronological order.',
      'Request Temporary Protection Order if immediate safety risk exists pending the 14-day full hearing.',
      'Attach screenshot/message exhibits cleanly labeled and dated.',
    ],
  },
  {
    code: 'NJP Housing / RCW 59.18',
    title: 'Answer & Notice of Appearance (Unlawful Detainer / Eviction)',
    category: 'Eviction / Housing',
    courtLevel: 'Superior Court',
    feeNote: 'Free to file an Answer before entry of default; indigent tenants qualify for appointed counsel under RCW 59.18.640',
    serviceRule: 'Must be delivered to Landlord’s attorney by the deadline stated on the Eviction Summons.',
    summary:
      'Prevents automatic default judgment in a Washington residential unlawful detainer action and preserves your right to a Show Cause hearing.',
    keySteps: [
      'File and serve your written Answer/Notice of Appearance immediately—eviction summons deadlines can be as short as 7 days.',
      'Call the Washington Eviction Defense Screening Line (855-657-8387) to check eligibility for free appointed counsel.',
      'Gather lease, 14-day pay-or-vacate notice, rent ledger, and repair requests.',
    ],
  },
  {
    code: 'CR 12(a) / Answer',
    title: 'Defendant’s Answer and Affirmative Defenses',
    category: 'Civil',
    courtLevel: 'Superior & District Courts',
    feeNote: 'No separate fee in most counties unless filing a Counterclaim or Jury Demand',
    serviceRule: 'Serve on plaintiff’s counsel (or plaintiff pro se) within 20 days of personal service; file with Clerk.',
    summary:
      'Responds paragraph-by-paragraph to a civil Complaint (Admit, Deny, or Lack Sufficient Information) and asserts affirmative defenses such as statute of limitations, accord & satisfaction, or failure to mitigate.',
    keySteps: [
      'Address every numbered paragraph of the Complaint explicitly—unanswered allegations may be deemed admitted (CR 8(d)).',
      'List all affirmative defenses under CR 8(c) so they are not waived.',
      'Include a signed Certificate of Service (CR 5).',
    ],
  },
];

export const COUNTY_DIRECTORY: CountyDirectoryEntry[] = [
  {
    county: 'King',
    courthouseName: 'King County Superior Court (Seattle & Maleng RJC)',
    address: '516 Third Ave, Room E-609, Seattle, WA 98104 · 401 4th Ave N, Kent, WA 98032',
    localRules: 'King County LCR 7 (9 court days notice for motions; working copies to Judges Mailroom C-203)',
    eFiling: 'Mandatory for attorneys; optional free e-filing via KC Script / Clerk Portal for pro se litigants',
    facilitatorInfo: 'Family Law Facilitators: Seattle W-382 & Kent RJC 2D · King County Law Library W-621',
  },
  {
    county: 'Pierce',
    courthouseName: 'Pierce County Superior & District Court (County-City Bldg)',
    address: '930 Tacoma Ave S, Room 110, Tacoma, WA 98402',
    localRules: 'Pierce County LCR 7 & PCLR 40 (LINX electronic filing & note for motion calendar)',
    eFiling: 'LINX e-filing available; fee-waived parties may file at Clerk Counter Room 110',
    facilitatorInfo: 'Tacoma Pierce County Bar Volunteer Legal Services & Court Facilitator Room 239',
  },
  {
    county: 'Snohomish',
    courthouseName: 'Snohomish County Superior Court',
    address: '3000 Rockefeller Ave, M/S 605, Everett, WA 98201',
    localRules: 'Snohomish County SCLCR 7 (Confirm motions by noon 2 court days prior)',
    eFiling: 'Odyssey File & Serve optional for self-represented litigants; in-person Clerk Counter Room M-206',
    facilitatorInfo: 'Snohomish County Law Library (Courthouse 1st Floor) & Legal Services Clinic',
  },
  {
    county: 'Spokane',
    courthouseName: 'Spokane County Superior Court',
    address: '1116 W Broadway Ave, Spokane, WA 99260',
    localRules: 'Spokane LCR 40 & LCR 7 (Note for Motion calendar filing 14 days prior)',
    eFiling: 'Counter filing & Odyssey e-filing supported; Small Claims in District Court Annex',
    facilitatorInfo: 'Spokane County Law Library & Volunteer Lawyers Program',
  },
  {
    county: 'Clark',
    courthouseName: 'Clark County Superior & District Court',
    address: '1200 Franklin St, Vancouver, WA 98660',
    localRules: 'Clark County LCR 7 (Deliver Judge working copies to Clerk Room 164)',
    eFiling: 'In-person Clerk filing & Odyssey e-File options available',
    facilitatorInfo: 'Clark County Volunteer Lawyers Program & Family Law Facilitator',
  },
  {
    county: 'Thurston',
    courthouseName: 'Thurston County Superior Court (Main Campus & FJC)',
    address: '2000 Lakeridge Dr SW, Bldg 2, Olympia, WA 98502',
    localRules: 'Thurston County LCR 7 & LFLR 5 (Note for Calendar deadlines strictly enforced)',
    eFiling: 'Electronic filing via Thurston Clerk Portal; Family & Juvenile Court at 2801 32nd Ave SW, Tumwater',
    facilitatorInfo: 'Thurston County Volunteer Legal Clinic & Courthouse Facilitator',
  },
];

export const INITIAL_CASES: CaseMatter[] = [
  {
    id: 'case-king-housing',
    title: 'Security Deposit & Habitability Claim',
    county: 'King',
    courtLevel: 'Small Claims',
    caseCategory: 'Small Claims (≤ $10,000)',
    causeNumber: '26-1-04819-34 KNT',
    department: 'Seattle District Court — Small Claims Dept. 3',
    partyRole: 'Plaintiff / Petitioner',
    petitionerName: 'Jordan Vance (Pro Se)',
    respondentName: 'Soundview Residential Properties LLC',
    opposingCounsel: 'Unrepresented (Small Claims — RCW 12.40.080)',
    filingCity: 'Seattle, WA',
    nextHearingDate: '2026-06-18',
    readiness: [
      {
        id: 'r1',
        stage: '01. Jurisdiction',
        title: 'Confirm Venue & $10,000 Small Claims Cap',
        ruleCitation: 'RCW 12.40.010',
        guidance: 'Claim is $3,450 for withheld security deposit and statutory double damages under RCW 59.18.280 — well under the $10,000 individual limit.',
        completed: true,
      },
      {
        id: 'r2',
        stage: '02. Filing & Fee Waiver',
        title: 'File Notice of Small Claim or GR 34 Fee Waiver',
        ruleCitation: 'GR 34 / RCW 12.40.020',
        guidance: 'Filed at King County District Court (Seattle Division) with $50 filing fee receipt.',
        completed: true,
      },
      {
        id: 'r3',
        stage: '03. Service of Process',
        title: 'Serve Notice on Registered Agent ≥ 10 Days Prior',
        ruleCitation: 'RCW 12.40.050 / CR 4',
        guidance: 'Serve Soundview Residential Properties LLC registered agent in Olympia or Seattle and file signed Proof of Service.',
        completed: false,
      },
      {
        id: 'r4',
        stage: '04. Evidence & Redaction',
        title: 'Redact Account Numbers & Organize 3 Exhibit Binders',
        ruleCitation: 'WA GR 31',
        guidance: 'Prepare move-out photos, 21-day accounting demand letter, and rent receipts in 3 identical sets.',
        completed: false,
      },
      {
        id: 'r5',
        stage: '05. Mediation & Hearing',
        title: 'Complete Mandatory Mediation Outline & 3-Min Opening',
        ruleCitation: 'King County LCRD / RCW 12.40',
        guidance: 'Distill timeline to lease end date, 31-day statutory response failure under RCW 59.18.280, and exact itemized sum.',
        completed: false,
      },
    ],
    deadlines: [
      {
        id: 'd1',
        title: 'Serve Notice of Small Claim on Registered Agent',
        ruleCitation: 'RCW 12.40.050',
        triggerDate: '2026-06-18',
        dueDate: '2026-06-08',
        status: 'Due Soon',
        notes: 'Must be served at least 10 calendar days prior to the June 18 hearing.',
      },
      {
        id: 'd2',
        title: 'File Signed Proof of Service with District Court Clerk',
        ruleCitation: 'CR 4(g)',
        triggerDate: '2026-06-08',
        dueDate: '2026-06-12',
        status: 'Upcoming',
        notes: 'Upload via District Court portal or deliver to Room E-327.',
      },
      {
        id: 'd3',
        title: 'Send 31-Day Security Deposit Accounting Demand',
        ruleCitation: 'RCW 59.18.280',
        triggerDate: '2026-04-01',
        dueDate: '2026-05-02',
        status: 'Completed',
        notes: 'Sent via certified mail and email; landlord failed to itemize within 30 days.',
      },
    ],
    exhibits: [
      {
        id: 'ex1',
        label: 'Ex. 1',
        title: 'Signed Residential Lease Agreement & Move-In Checklist',
        category: 'Contract / Lease',
        dateObtained: '2025-04-01',
        redactedGR31: true,
        authenticated: true,
        includedInPacket: true,
        description: 'Shows $1,725 refundable security deposit paid on move-in and pristine initial unit condition.',
      },
      {
        id: 'ex2',
        label: 'Ex. 2',
        title: 'Move-Out Inspection Photos (Timestamped April 1, 2026)',
        category: 'Photo / Inspection',
        dateObtained: '2026-04-01',
        redactedGR31: true,
        authenticated: true,
        includedInPacket: true,
        description: '14 high-resolution photos of kitchen, bath, and hardwood flooring prior to key return.',
      },
      {
        id: 'ex3',
        label: 'Ex. 3',
        title: 'Certified Mail Return Receipt & Deposit Demand Letter',
        category: 'Correspondence',
        dateObtained: '2026-05-04',
        redactedGR31: false,
        authenticated: true,
        includedInPacket: true,
        description: 'USPS tracking confirming forwarding address provided on April 1 and no accounting received within 30 days.',
      },
    ],
    drafts: [
      {
        id: 'draft-1',
        templateType: 'General Motion & Declaration (CR 7)',
        title: 'Plaintiff’s Pre-Hearing Summary & Statutory Damages Statement',
        reliefRequested: 'Judgment in the principal sum of $3,450.00 ($1,725 deposit plus $1,725 statutory double damages under RCW 59.18.280), plus $50.00 filing costs.',
        factsBody:
          '1. On April 1, 2025, Plaintiff entered into a written residential lease for Unit 408 at 1420 E Pike St, Seattle, WA, and paid a refundable security deposit of $1,725.00.\n2. Plaintiff vacated the premises on April 1, 2026, returned all keys, and provided a forwarding address in writing on the same date.\n3. Under RCW 59.18.280, Defendant had 30 days (until May 1, 2026) to return the deposit or provide a full and specific statement of the basis for retaining any portion.\n4. Defendant sent no itemized statement and failed to refund any portion of the deposit, entitling Plaintiff to full refund and statutory up-to-double damages.',
        signingCity: 'Seattle',
        signingDate: '2026-05-28',
        updatedAt: '2026-05-28',
      },
    ],
    hearingOutline: {
      openingStatement:
        'Your Honor, this is a straightforward residential security deposit claim under RCW 59.18.280. I vacated on April 1, left the unit clean as shown in Exhibit 2, gave my forwarding address in writing, and received neither my $1,725 deposit nor an itemized accounting within 30 days.',
      keyFacts:
        '• Lease & $1,725 deposit confirmed (Ex. 1)\n• Keys returned & forwarding address sent April 1, 2026 (Ex. 3)\n• 30-day statutory deadline expired May 1, 2026 with zero itemized statement',
      legalBasis:
        'RCW 59.18.280(1) requires the landlord to give a full and specific statement and refund within 30 days after termination of tenancy. Under RCW 59.18.280(2), intentional refusal authorizes recovery up to twice the amount of the deposit.',
      requestedRelief:
        'Judgment against Soundview Residential Properties LLC for $3,450.00 plus $50.00 court filing costs.',
      checkedEtiquette: ['three_copies', 'redacted_gr31'],
    },
  },
  {
    id: 'case-pierce-civil',
    title: 'Contractor Breach of Written Estimate Defense',
    county: 'Pierce',
    courtLevel: 'Superior Court',
    caseCategory: 'Civil / Contract',
    causeNumber: '26-2-08114-5',
    department: 'Pierce County Superior Court — Dept. 11',
    partyRole: 'Defendant / Respondent',
    petitionerName: 'Apex Cascade Remodeling Inc.',
    respondentName: 'Maya Chen (Pro Se)',
    opposingCounsel: 'L. Mercer, WSBA #49102',
    filingCity: 'Tacoma, WA',
    nextHearingDate: '2026-07-10',
    readiness: [
      {
        id: 'pc1',
        stage: '01. Appearance',
        title: 'File Notice of Appearance within 20 Days of Service',
        ruleCitation: 'WA CR 4 / CR 12(a)',
        guidance: 'Prevents default judgment under CR 55 while preparing Answer & Affirmative Defenses.',
        completed: true,
      },
      {
        id: 'pc2',
        stage: '02. Responsive Pleading',
        title: 'Serve Answer & Affirmative Defenses (RCW 18.27)',
        ruleCitation: 'WA CR 8(c) / CR 12',
        guidance: 'Raise failure to provide mandatory contractor disclosure notice under RCW 18.27.114 and unapproved change orders.',
        completed: false,
      },
      {
        id: 'pc3',
        stage: '03. Discovery & Exhibits',
        title: 'Compile Signed Estimate, Wire Receipts & City Inspection',
        ruleCitation: 'WA CR 26 / CR 34',
        guidance: 'Preserve all text messages and Tacoma permit inspection logs.',
        completed: false,
      },
    ],
    deadlines: [
      {
        id: 'pcd1',
        title: 'Serve & File Defendant’s Answer and Affirmative Defenses',
        ruleCitation: 'WA CR 12(a)(1)',
        triggerDate: '2026-05-20',
        dueDate: '2026-06-09',
        status: 'Due Soon',
        notes: '20 calendar days from personal service on May 20, 2026.',
      },
    ],
    exhibits: [
      {
        id: 'pce1',
        label: 'Ex. A',
        title: 'Fixed-Price Roof & Siding Contract ($18,400)',
        category: 'Contract / Lease',
        dateObtained: '2025-11-12',
        redactedGR31: true,
        authenticated: true,
        includedInPacket: true,
        description: 'Requires written signed change orders prior to billing any work above $18,400.',
      },
    ],
    drafts: [],
    hearingOutline: {
      openingStatement:
        'Your Honor, Plaintiff seeks $11,200 in unapproved change orders barred by the parties’ written fixed-price contract and by RCW 18.27.114.',
      keyFacts:
        '• Written contract requires signed change orders (Ex. A)\n• Defendant paid the full $18,400 contract price\n• Plaintiff failed to deliver mandatory RCW 18.27.114 disclosure statement',
      legalBasis:
        'WA CR 8(c) affirmative defenses of breach of express written condition precedent and statutory non-compliance under RCW 18.27.114.',
      requestedRelief:
        'Dismissal of Plaintiff’s claims for unapproved extras with prejudice and award of statutory costs.',
      checkedEtiquette: ['three_copies'],
    },
  },
];
