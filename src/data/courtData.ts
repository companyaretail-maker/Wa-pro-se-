export interface CourtCaseCategory {
  id: string;
  title: string;
  court: 'District Court' | 'Superior Court' | 'Both';
  shortDesc: string;
  jurisdictionInfo: string;
  filingFeeEst: string;
  keyForms: { code: string; name: string; url?: string }[];
  steps: { title: string; desc: string }[];
  rules: string[];
}

export interface CourtFormItem {
  id: string;
  code: string;
  name: string;
  court: 'District Court' | 'Superior Court' | 'Both';
  category: 'Family Law' | 'Civil' | 'Small Claims' | 'Protection Orders' | 'Probate' | 'General';
  description: string;
  downloadUrl?: string;
  isCustomPleadingBuilder?: boolean;
}

export const COURT_CASES: CourtCaseCategory[] = [
  {
    id: 'civil-case-packet',
    title: 'Civil Case Packet (District & Superior)',
    court: 'Both',
    shortDesc: 'Complete civil litigation packet: 20-day summons, complaint, verified statement of claim, answer & affirmative defenses, and GR 34 fee waiver.',
    jurisdictionInfo: 'District Court ($100,000 cap under RCW 3.66.020) and Superior Court (original general jurisdiction under WA Const. Art. IV, Sec. 6). Governed by Washington Civil Rules (CR 4, CR 7, CR 12) and CRLJ.',
    filingFeeEst: '$83 to $240 (or $0 with GR 34 Fee Waiver)',
    keyForms: [
      { code: 'CR 4.0100 / CRLJ 01.0100', name: 'Civil Summons (20-Day Notice)' },
      { code: 'CR 7.0100 / CRLJ 01.0200', name: 'Civil Complaint / Statement of Claim' },
      { code: 'CR 12.0100 / CRLJ 01.0300', name: 'Answer and Affirmative Defenses' },
      { code: 'WPF GR 14.0100', name: 'Washington Pleading Paper Declaration (GR 14)' },
      { code: 'WPF GR 34.0100', name: 'Motion and Declaration for Waiver of Filing Fees' },
      { code: 'CR 5.0100', name: 'Certificate of Service by Mail / Electronic Means' },
    ],
    steps: [
      { title: '1. Prepare Summons & Complaint', desc: 'State jurisdictional facts, parties, numbered causes of action, and specific damages within the statute of limitations.' },
      { title: '2. File with Court Clerk & Pay / Waive Fee', desc: 'File in District or Superior Court. Submit GR 34 Fee Waiver if eligible based on income.' },
      { title: '3. Effectuate Personal Service', desc: 'Have a non-party adult (or professional process server) serve the defendant and complete the Proof of Service.' },
      { title: '4. Answer or Default Judgment', desc: 'Track the 20-day statutory response window. If defendant defaults, file CR 55 motion for default judgment.' },
    ],
    rules: ['RCW 3.66.020 ($100k cap)', 'CR 4 (Summons & Service)', 'CR 12 (Defenses & Objections)', 'GR 14 (Format of Pleadings)'],
  },
  {
    id: 'family-court-packet',
    title: 'Family Court Packet (Dissolution & Relief)',
    court: 'Superior Court',
    shortDesc: 'Mandatory family court suite: divorce petition, summons, GR 22 sealed financial declaration, and temporary support orders.',
    jurisdictionInfo: 'Exclusive jurisdiction in Washington Superior Court (Title 26 RCW). Subject to mandatory 90-day statutory cooling-off period from service/filing before decree entry.',
    filingFeeEst: '$314 to $374 (GR 34 Fee Waiver available)',
    keyForms: [
      { code: 'FL Divorce 201', name: 'Petition for Divorce (Dissolution of Marriage)' },
      { code: 'FL Divorce 200', name: 'Summons: Notice About Marriage / Partnership' },
      { code: 'FL All Family 001', name: 'Confidential Information Form (GR 22 Sealed)' },
      { code: 'FL All Family 130', name: 'Sworn Financial Declaration' },
      { code: 'FL All Family 140', name: 'Declaration in Support of Temporary Relief' },
      { code: 'FL All Family 141', name: 'Proof of Personal Service' },
    ],
    steps: [
      { title: '1. Draft Mandatory Forms', desc: 'Complete Petition (FL Divorce 201), Summons (FL Divorce 200), and Confidential Info (FL All Family 001).' },
      { title: '2. File & Serve Personally', desc: 'Pay filing fee or file fee waiver. Serve spouse personally with adult non-party server.' },
      { title: '3. 90-Day Cooling-Off Clock', desc: 'RCW 26.09.030 prohibits final order entry until 90 days have elapsed from both service and filing.' },
      { title: '4. Temporary Orders & Mediation', desc: 'File motions for temporary relief if needed; attend mandatory county family law mediation.' },
      { title: '5. Entry of Final Decree', desc: 'Finalize Findings and Conclusions and Final Divorce Order.' },
    ],
    rules: ['Title 26 RCW (Domestic Relations)', 'RCW 26.09.030 (90-Day Waiting Period)', 'GR 22 (Sealed Records)'],
  },
  {
    id: 'custody-5050-packet',
    title: '50/50 Custody & Parenting Plan Packet',
    court: 'Superior Court',
    shortDesc: 'Equal shared residential schedule (2-2-3 rotation, 2-2-5-5, alternating weeks), joint legal decision-making, and alternate-year holiday matrix.',
    jurisdictionInfo: 'Washington Superior Court (RCW 26.09.181 & RCW 26.09.187). Standard requires establishing that 50/50 equal custody advances the best interests of the children.',
    filingFeeEst: '$56 to $260 (or $0 if filing inside open dissolution)',
    keyForms: [
      { code: 'FL All Family 140', name: 'Proposed Parenting Plan (50/50 Schedule)' },
      { code: 'FL All Family 140 / Dec', name: 'Declaration in Support of 50/50 Custody' },
      { code: 'WSCSS - Worksheets', name: 'Child Support Worksheets (Residential Credit Deviation)' },
      { code: 'FL All Family 130', name: 'Financial Declaration' },
    ],
    steps: [
      { title: '1. Select 50/50 Residential Rotation', desc: 'Pick 2-2-3 rotation, 2-2-5-5, or alternating weeks based on child age and parental proximity.' },
      { title: '2. Joint Legal Authority Protocols', desc: 'Designate mutual 50/50 decision-making for healthcare and education with 48-hr dispute consultation.' },
      { title: '3. Alternate-Year Holiday Matrix', desc: 'Even/odd year allocation of Thanksgiving, Winter Break Part 1/2, and two weeks uninterrupted summer vacation.' },
      { title: '4. Child Support Deviation Credit', desc: 'Calculate child support residential credit deviation under RCW 26.19.075 for equal overnight division.' },
      { title: '5. Ex Parte or Hearing Presentation', desc: 'Present agreed parenting plan to commissioner, or schedule contested temporary orders hearing.' },
    ],
    rules: ['RCW 26.09.187 (Best Interests Criteria)', 'RCW 26.19.075 (Residential Credit Deviation)', 'Local Court Rules'],
  },
  {
    id: 'divorce-custody',
    title: 'Divorce & Legal Separation',
    court: 'Superior Court',
    shortDesc: 'Dissolution of marriage, division of property/debt, spousal support, and parenting plans.',
    jurisdictionInfo: 'Exclusive jurisdiction in Washington Superior Court (Title 26 RCW). Mandatory 90-day statutory cooling-off period from service/filing before a decree can be entered.',
    filingFeeEst: '$314 to $374 (varies by county, GR 34 fee waiver available)',
    keyForms: [
      { code: 'FL Divorce 201', name: 'Petition for Divorce (Dissolution)' },
      { code: 'FL All Family 001', name: 'Confidential Information Form' },
      { code: 'FL Divorce 200', name: 'Summons: Notice About a Marriage or Domestic Partnership' },
      { code: 'FL All Family 140', name: 'Declaration (General)' },
      { code: 'FL All Family 130', name: 'Financial Declaration' },
      { code: 'FL All Family 141', name: 'Proof of Personal Service' },
    ],
    steps: [
      { title: '1. Prepare & File Initial Documents', desc: 'File Summons, Petition, and Confidential Information Form with the Superior Court Clerk.' },
      { title: '2. Serve Other Party', desc: 'Have an adult other than yourself personally serve the filed documents. File the signed Proof of Personal Service.' },
      { title: '3. 90-Day Waiting Period', desc: 'RCW 26.09.030 requires 90 days from service/filing before any final orders may be signed.' },
      { title: '4. Temporary Motions (Optional)', desc: 'File motions for temporary parenting plans, child support, or restraining orders if urgent relief is needed.' },
      { title: '5. Entry of Final Decree', desc: 'Submit Findings of Fact, Final Divorce Order, and (if children) Final Parenting Plan & Child Support Order.' },
    ],
    rules: ['RCW 26.09 (Dissolution)', 'CR 4 (Process & Service)', 'CR 6 (Time Computation)', 'Local Court Rules (PCLR, KCLR, SCLR)'],
  },
  {
    id: 'parenting-plan',
    title: 'Parenting Plan & Custody Modification',
    court: 'Superior Court',
    shortDesc: 'Establish residential schedules, decision-making authority, and dispute resolution for minor children.',
    jurisdictionInfo: 'Washington Superior Court holds exclusive authority over child custody, parentage, and residential schedules (RCW 26.09.260 / RCW 26.26A).',
    filingFeeEst: '$56 to $260 depending on petition type (or $0 if responding)',
    keyForms: [
      { code: 'FL All Family 140', name: 'Declaration in Support of Adequate Cause' },
      { code: 'FL Modify 601', name: 'Petition to Change a Parenting Plan' },
      { code: 'FL All Family 140', name: 'Proposed Parenting Plan' },
      { code: 'FL All Family 130', name: 'Financial Declaration (if child support affected)' },
    ],
    steps: [
      { title: '1. Adequate Cause Threshold', desc: 'In modifications, you must file a detailed declaration showing substantial change in circumstances before the court allows a full trial.' },
      { title: '2. Serve & Schedule Adequate Cause Hearing', desc: 'Serve the other parent with the petition, proposed plan, and factual declarations at least 14 court days in advance.' },
      { title: '3. Court Hearing / Commissioner', desc: 'Argue adequate cause before a Superior Court commissioner or judge.' },
      { title: '4. Mediation / Trial', desc: 'Participate in mandatory county family law mediation or proceed to evidentiary trial.' },
    ],
    rules: ['RCW 26.09.260 (Modification Standard)', 'CR 60 (Relief from Order)', 'Washington GR 22 (Sealed Records)'],
  },
  {
    id: 'small-claims',
    title: 'Small Claims ($10,000 or Less)',
    court: 'District Court',
    shortDesc: 'Recovery of money damages up to $10,000 for individuals ($5,000 for corporations/businesses).',
    jurisdictionInfo: 'District Court has exclusive jurisdiction for Small Claims. No attorneys are permitted to represent either party without judge permission.',
    filingFeeEst: '$14 to $29 depending on county',
    keyForms: [
      { code: 'DC-SC-100', name: 'Notice of Small Claim' },
      { code: 'DC-SC-101', name: 'Affidavit of Service (Small Claims)' },
      { code: 'DC-SC-105', name: 'Counterclaim (Small Claims)' },
    ],
    steps: [
      { title: '1. File Notice of Small Claim', desc: 'File in the District Court where defendant resides or where the dispute/contract occurred.' },
      { title: '2. Formal Service', desc: 'Serve via certified/registered mail (return receipt requested) or sheriff/process server at least 10 days before mediation/hearing.' },
      { title: '3. Mandatory Mediation', desc: 'Most Washington counties require informal dispute resolution prior to judge appearance.' },
      { title: '4. Informal Hearing', desc: 'Present receipts, contracts, photos, and witnesses directly to the District Court judge.' },
    ],
    rules: ['RCW 12.40 (Small Claims)', 'CRLJ (Civil Rules for Courts of Limited Jurisdiction)', 'No Lawyers Allowed without Leave'],
  },
  {
    id: 'district-civil',
    title: 'Civil Lawsuits ($100,000 or Less)',
    court: 'District Court',
    shortDesc: 'Breach of contract, property damage, debt collection, and personal injury within $100,000 limit.',
    jurisdictionInfo: 'District Court handles civil actions where amount claimed is $100,000 or less (excluding costs/interest) under RCW 3.66.020.',
    filingFeeEst: '$83 to $103',
    keyForms: [
      { code: 'CRLJ 01.0100', name: 'Civil Summons' },
      { code: 'CRLJ 01.0200', name: 'Civil Complaint' },
      { code: 'CRLJ 01.0300', name: 'Answer to Complaint' },
      { code: 'CRLJ 01.0400', name: 'Notice of Appearance' },
    ],
    steps: [
      { title: '1. File & Serve Complaint', desc: 'Serve defendant with Civil Summons giving 20 days to answer (60 days if out of state).' },
      { title: '2. Review Answer / Default', desc: 'If defendant fails to answer within deadline, apply for Motion for Default Judgment.' },
      { title: '3. Discovery & Pre-Trial', desc: 'Engage in interrogatories and document requests under CRLJ rules.' },
      { title: '4. Bench or Jury Trial', desc: 'District Court jury consists of 6 jurors upon demand and fee payment.' },
    ],
    rules: ['RCW 3.66.020 (Jurisdictional Cap $100k)', 'CRLJ Rules of Limited Jurisdiction'],
  },
  {
    id: 'superior-civil',
    title: 'Major Civil Lawsuits (Over $100,000)',
    court: 'Superior Court',
    shortDesc: 'Substantial commercial disputes, title to real property, injunctions, and claims exceeding $100,000.',
    jurisdictionInfo: 'Superior Court has original general jurisdiction in all cases where value exceeds $100,000 and all cases involving equity or real estate title.',
    filingFeeEst: '$240 to $260',
    keyForms: [
      { code: 'CR 4.0100', name: 'Superior Court Summons' },
      { code: 'CR 7.0100', name: 'Civil Complaint' },
      { code: 'CR 12.0100', name: 'Answer and Affirmative Defenses' },
      { code: 'CR 56.0100', name: 'Motion for Summary Judgment' },
    ],
    steps: [
      { title: '1. Commence Action', desc: 'Action is commenced by service of summons or filing of complaint under CR 3.' },
      { title: '2. Case Schedule Order', desc: 'Superior Court assigns a strict Case Schedule with discovery and trial dates.' },
      { title: '3. Motion Practice', desc: 'File formal motions with conforming Washington pleading format (GR 14), captions, and affidavits.' },
      { title: '4. Trial (Judge or 12-person Jury)', desc: 'Formal trial subject to Washington Rules of Evidence (ER).' },
    ],
    rules: ['WA Constitution Art. IV, Sec. 6', 'Washington Civil Rules (CR 1-86)', 'Evidence Rules (ER)'],
  },
  {
    id: 'protection-orders',
    title: 'Protection Orders & Anti-Harassment',
    court: 'Both',
    shortDesc: 'Civil protection orders for domestic violence, anti-harassment, stalking, vulnerable adults, and extreme risk.',
    jurisdictionInfo: 'Under RCW 7.105 (effective July 2022), civil protection orders are unified. District Court handles anti-harassment; Superior Court handles DV with minor children or real property disputes.',
    filingFeeEst: '$0 (No fee for DV, sexual assault, stalking, or harassment with physical violence)',
    keyForms: [
      { code: 'PO 001', name: 'Petition for Protection Order' },
      { code: 'PO 002', name: 'Temporary Protection Order and Notice of Hearing' },
      { code: 'PO 003', name: 'Law Enforcement and Confidential Information (LECIF)' },
      { code: 'PO 004', name: 'Declaration in Support of Protection Order' },
    ],
    steps: [
      { title: '1. Complete Unified Petition', desc: 'Describe specific incidents of harm, dates, threats, and police incident numbers.' },
      { title: '2. Ex Parte Emergency Review', desc: 'Judge or commissioner reviews on same day without respondent present for immediate 14-day temporary order.' },
      { title: '3. Law Enforcement Service', desc: 'Sheriff or police serve respondent free of charge along with notice of full hearing.' },
      { title: '4. Full Contested Hearing', desc: 'Both parties present testimony; court determines whether to issue a 1-year, multi-year, or permanent order.' },
    ],
    rules: ['RCW 7.105 (Uniform Protection Orders Act)', 'GR 22 (Personal Identifiers Redaction)'],
  },
  {
    id: 'appeals-due-process-packet',
    title: 'Appellate Practice, Judicial Oaths & Due Process Packet',
    court: 'Both',
    shortDesc: 'Appellate filings under RAP (Superior Court to Court of Appeals/Supreme Court) and RALJ (District/Municipal to Superior Court), demands for Judicial Oath of Office & Bond, challenges to Subject Matter & Personal Jurisdiction, and Due Process enforcement.',
    jurisdictionInfo: 'Direct appeals from District/Municipal courts governed by RALJ within 30 days (RALJ 2.4). Superior Court appeals to Court of Appeals/Supreme Court governed by RAP within 30 days (RAP 5.2). Judicial oaths required under WA Const. Art. IV § 28 and RCW 2.08.080/RCW 3.34.080. Subject matter jurisdiction may be raised at any time under CR 12(h)(3) & RAP 2.5(a)(1).',
    filingFeeEst: '$290 (Court of Appeals / Supreme Court RAP 5.1) or $240 (Superior Court RALJ); $0 with GR 34 fee waiver',
    keyForms: [
      { code: 'RALJ 2.4', name: 'Notice of Appeal to Superior Court (RALJ)' },
      { code: 'RAP 5.1 & 5.2', name: 'Notice of Appeal to Court of Appeals (RAP)' },
      { code: 'WA Const. Art. IV § 28', name: 'Motion & Demand for Judicial Oath of Office & Official Bond' },
      { code: 'CR 12(b) & (h)(3)', name: 'Special Appearance & Plea to Subject Matter/Personal Jurisdiction' },
      { code: 'WA Const. Art. I § 3', name: 'Formal Demand for Procedural Due Process & Verbatim Recordation' },
      { code: 'RAP 9.2 & 9.6', name: 'Statement of Arrangements & Designation of Clerk\'s Papers' },
    ],
    steps: [
      { title: '1. Strict 30-Day Jurisdictional Clock', desc: 'File Notice of Appeal with the trial court clerk within 30 days of entry of final judgment or appealable order (RAP 5.2 / RALJ 2.4).' },
      { title: '2. Demand Judicial Credentials & Recordation', desc: 'Demand certified proof of the presiding judicial officer\'s constitutional oath of office (Art. IV § 28) and verbatim electronic recording (RCW 2.32.200).' },
      { title: '3. Special Appearance / Jurisdictional Challenge', desc: 'Plead lack of subject matter or personal jurisdiction under CR 12(b)(1)/(2) without waiving special appearance (CR 12(h)(3)).' },
      { title: '4. Transmit Record & Briefing', desc: 'Order verbatim report of proceedings (RAP 9.2) and clerk\'s papers (RAP 9.6); prepare opening brief within 45 days (RAP 10.3).' },
    ],
    rules: [
      'RAP (Rules of Appellate Procedure)',
      'RALJ (Rules for Appeal of Decisions of Courts of Limited Jurisdiction)',
      'WA Const. Art. IV § 28 (Judicial Oath)',
      'CR 12(h)(3) & RAP 2.5(a)(1) (Subject Matter Jurisdiction Non-Waivability)',
      'WA Const. Art. I § 3 (Due Process)',
    ],
  },
];

export const MANDATORY_FORMS: CourtFormItem[] = [
  {
    id: 'fl-dec-140',
    code: 'FL All Family 140',
    name: 'Declaration of Party / Witness',
    court: 'Superior Court',
    category: 'Family Law',
    description: 'The standard Washington declaration signed under penalty of perjury under RCW 9A.72.085. Supports motions, parenting plans, and adequate cause.',
    isCustomPleadingBuilder: true,
  },
  {
    id: 'fl-div-201',
    code: 'FL Divorce 201',
    name: 'Petition for Divorce (Dissolution)',
    court: 'Superior Court',
    category: 'Family Law',
    description: 'Mandatory pattern form to initiate a divorce proceeding in any Washington Superior Court.',
  },
  {
    id: 'ralj-appeal-notice',
    code: 'RALJ 2.4',
    name: 'Notice of Appeal to Superior Court (RALJ)',
    court: 'District Court',
    category: 'General',
    description: 'Notice appealing a District or Municipal Court decision to Superior Court within 30 days under RALJ 2.4.',
  },
  {
    id: 'rap-appeal-notice',
    code: 'RAP 5.1 & 5.2',
    name: 'Notice of Appeal to Court of Appeals (RAP)',
    court: 'Superior Court',
    category: 'General',
    description: 'Notice appealing a Superior Court decision to the WA Court of Appeals or Supreme Court within 30 days under RAP 5.2.',
  },
  {
    id: 'demand-oath-notice',
    code: 'WA Const. Art. IV § 28',
    name: 'Motion & Demand for Judicial Oath of Office & Bond',
    court: 'Both',
    category: 'General',
    description: 'Formal demand for certified copy of presiding judge/commissioner oath and official surety bond under WA Const. Art. IV § 28 and RCW 2.08.080 / RCW 3.34.080.',
  },
  {
    id: 'jurisdiction-challenge-notice',
    code: 'CR 12(b) & (h)(3)',
    name: 'Special Appearance & Challenge to Jurisdiction',
    court: 'Both',
    category: 'General',
    description: 'Motion to dismiss for lack of subject matter or personal jurisdiction under CR 12(b) and CR 12(h)(3).',
  },
  {
    id: 'due-process-demand-notice',
    code: 'WA Const. Art. I § 3',
    name: 'Formal Demand for Procedural Due Process & Recordation',
    court: 'Both',
    category: 'General',
    description: 'Pleading demanding fair hearing, verbatim recordation under RCW 2.32.200 / CRLJ 80, and written findings under CR 52.',
  },
  {
    id: 'fl-all-001',
    code: 'FL All Family 001',
    name: 'Confidential Information Form',
    court: 'Superior Court',
    category: 'Family Law',
    description: 'Mandatory GR 22 form for storing private personal identifiers (SSNs, DOBs, driver license numbers) away from public inspection.',
  },
  {
    id: 'fl-all-130',
    code: 'FL All Family 130',
    name: 'Financial Declaration',
    court: 'Superior Court',
    category: 'Family Law',
    description: 'Required for any child support, spousal maintenance, or attorney fee motion. Requires 2 years of tax returns and 6 months of pay stubs.',
  },
  {
    id: 'dc-sc-100',
    code: 'DC-SC-100',
    name: 'Notice of Small Claim',
    court: 'District Court',
    category: 'Small Claims',
    description: 'Official District Court small claims complaint for recovery of money up to $10,000.',
  },
  {
    id: 'crlj-01-01',
    code: 'CRLJ 01.0100',
    name: 'District Court Civil Summons',
    court: 'District Court',
    category: 'Civil',
    description: 'Notice to defendant in civil actions up to $100,000 with 20-day answer deadline.',
  },
  {
    id: 'po-001',
    code: 'PO 001',
    name: 'Petition for Protection Order (Unified)',
    court: 'Both',
    category: 'Protection Orders',
    description: 'Unified Washington petition covering domestic violence, anti-harassment, stalking, and sexual assault under RCW 7.105.',
  },
  {
    id: 'gr-34-waiver',
    code: 'WPF GR 34.0100',
    name: 'Motion and Declaration for Waiver of Civil Filing Fees',
    court: 'Both',
    category: 'General',
    description: 'Allows indigent litigants with income under 125% of poverty guidelines or on public assistance to waive all filing fees and surcharges.',
  },
];

export const WA_COUNTIES = [
  { name: 'King County', superiorSeat: 'Seattle & Kent (Regional Justice Center)', districtSeat: 'Seattle, Bellevue, Burien, Redmond, Shoreline' },
  { name: 'Pierce County', superiorSeat: 'Tacoma (County-City Bldg)', districtSeat: 'Tacoma' },
  { name: 'Snohomish County', superiorSeat: 'Everett (Courthouse)', districtSeat: 'Everett, Lynnwood, Arlington, Monroe' },
  { name: 'Spokane County', superiorSeat: 'Spokane (Courthouse)', districtSeat: 'Spokane (Public Safety Bldg)' },
  { name: 'Clark County', superiorSeat: 'Vancouver (Courthouse)', districtSeat: 'Vancouver' },
  { name: 'Thurston County', superiorSeat: 'Olympia (Main Campus)', districtSeat: 'Olympia' },
  { name: 'Kitsap County', superiorSeat: 'Port Orchard', districtSeat: 'Port Orchard' },
  { name: 'Yakima County', superiorSeat: 'Yakima', districtSeat: 'Yakima & Grandview' },
  { name: 'Whatcom County', superiorSeat: 'Bellingham', districtSeat: 'Bellingham' },
  { name: 'Benton County', superiorSeat: 'Prosser & Kennewick', districtSeat: 'Kennewick' },
];
