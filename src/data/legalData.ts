export type LifecycleStage =
  | 'Pre-Contract Draft'
  | 'In Negotiation'
  | 'Active / Executed'
  | 'Renewal & Amendment'
  | 'Litigation / Dispute Audit';

export interface ContractDocument {
  id: string;
  title: string;
  counterparty: string;
  stage: LifecycleStage;
  jurisdiction: string;
  effectiveDate: string;
  reviewDeadline: string;
  category: string;
  content: string;
  lastModified: string;
}

export interface LegalGlossaryTerm {
  id: string;
  term: string;
  aliases: string[];
  grammaticalRole:
    | 'Verb'
    | 'Verb Compound'
    | 'Adverb'
    | 'Preposition'
    | 'Fact / Noun'
    | 'Adjective / Modifier'
    | 'Latin Maxim / Phrase';
  csscpsgCode: string;
  csscpsgExplanation: string;
  plainLanguage: string;
  courtroomReality: string;
  contractRiskLevel: 'High' | 'Medium' | 'Low';
  exampleInContext: string;
  clearAlternative: string;
}

export const INITIAL_CONTRACTS: ContractDocument[] = [
  {
    id: 'ctr-wa-rights-2026',
    title: 'American Pro Se Civil Demand & Contract Notice',
    counterparty: 'Respondent / Counterparty LLC',
    stage: 'Litigation / Dispute Audit',
    jurisdiction: 'King County, WA / Superior & District Court',
    effectiveDate: '2026-12-15',
    reviewDeadline: '2026-12-28',
    category: 'WA Civil Rights & Defense',
    lastModified: '2026-12-20 09:00',
    content: `SECTION 1. PERFORMANCE OBLIGATIONS AND NOTICE.
1.1 Provider may reasonably endeavor to promptly deliver the contracted services without material interruption. Notwithstanding anything to the contrary hereinafter set forth, Provider shall not be liable for any indirect or consequential damages arising out of delayed delivery.

SECTION 2. INDEMNIFICATION AND RIGHTS WAIVER.
2.1 Customer hereby agrees to unconditionally indemnify, defend, and hold harmless Provider and its affiliates from and against any and all claims, liabilities, or expenses allegedly caused by Customer's unauthorized usage of the System.

SECTION 3. DISPUTE RESOLUTION AND VENUE.
3.1 Any controversy or claim arising out of this contract shall be resolved prima facie through binding arbitration, and Customer irrevocably waives any right to trial by jury in state or federal court.`,
  },
  {
    id: 'ctr-msa-2026',
    title: 'Master Services & Data Processing Agreement',
    counterparty: 'Vanguard Cloud Infrastructure LLC',
    stage: 'Pre-Contract Draft',
    jurisdiction: 'State of Delaware / Federal District of Delaware',
    effectiveDate: '2026-12-15',
    reviewDeadline: '2026-12-10',
    category: 'Enterprise SaaS & Data',
    lastModified: '2026-12-01 09:15',
    content: `SECTION 1. PERFORMANCE OBLIGATIONS AND SCOPE.
1.1 Provider may reasonably endeavor to promptly deliver the Hosted Services to Customer without material interruption. Notwithstanding anything to the contrary hereinafter set forth, Provider shall not be liable for any indirect or consequential damages arising out of delayed delivery.

SECTION 2. INDEMNIFICATION AND HOLD HARMLESS.
2.1 Customer hereby agrees to unconditionally indemnify, defend, and hold harmless Provider and its affiliates from and against any and all claims, liabilities, or expenses allegedly caused by Customer's unauthorized usage of the System.

SECTION 3. TERM, TERMINATION, AND AUTOMATIC RENEWAL.
3.1 This Agreement shall automatically renew for successive twenty-four (24) month periods unless written notice is provided by Customer prior to expiration. Upon termination, all confidential materials must be destroyed immediately.

SECTION 4. DISPUTE RESOLUTION AND VENUE.
4.1 Any controversy or claim arising out of this contract shall be resolved prima facie through binding arbitration, and Customer irrevocably waives any right to trial by jury in state or federal court.`,
  },
  {
    id: 'ctr-lease-2026',
    title: 'Commercial Industrial Facility Lease & Rider',
    counterparty: 'Meridian Logistics Properties LP',
    stage: 'In Negotiation',
    jurisdiction: 'State of New York / S.D.N.Y.',
    effectiveDate: '2027-01-01',
    reviewDeadline: '2026-12-18',
    category: 'Real Estate & Facilities',
    lastModified: '2026-11-29 16:40',
    content: `SECTION 1. MAINTENANCE AND STRUCTURAL REPAIRS.
1.1 Tenant shall diligently maintain the Premises in good condition. Structural defects shall be repaired within a reasonable time after written notification is received by Landlord, provided that Landlord solely determines whether such defect is structural.

SECTION 2. FORCE MAJEURE AND RENT ABATEMENT.
2.1 Neither party shall be deemed in default if performance is substantially prevented by force majeure. However, Tenant's obligation to timely pay Base Rent shall unconditionally continue notwithstanding any casualty or governmental shutdown.

SECTION 3. SUBROGATION AND LIABILITY WAIVER.
3.1 Landlord and Tenant mutually waive rights of subrogation to the extent losses are covered by insurance policies then in force, without prejudice to third-party environmental claims.`,
  },
  {
    id: 'ctr-exec-ip-2025',
    title: 'Active Intellectual Property & Joint Development Agreement',
    counterparty: 'Aether Robotics & Automation Inc.',
    stage: 'Active / Executed',
    jurisdiction: 'State of California / N.D. Cal.',
    effectiveDate: '2025-06-01',
    reviewDeadline: '2026-12-22',
    category: 'Intellectual Property',
    lastModified: '2026-11-25 11:20',
    content: `SECTION 1. FOREGROUND INTELLECTUAL PROPERTY OWNERSHIP.
1.1 All inventions, algorithms, and derivative works jointly developed hereunder shall be owned by Developer, provided that Client is hereby granted a non-exclusive license to utilize the Deliverables internally.

SECTION 2. LIQUIDATED DAMAGES AND INJUNCTIVE RELIEF.
2.1 Any breach of confidentiality shall irreparably harm Developer, entitling Developer to liquidated damages of $250,000 per incident in addition to equitable estoppel and preliminary injunctive relief without posting bond.`,
  },
  {
    id: 'ctr-lit-settlement-2026',
    title: 'Pre-Litigation Settlement & Mutual Release Stipulation',
    counterparty: 'Northstar Supply Chain Group',
    stage: 'Litigation / Dispute Audit',
    jurisdiction: 'State of Texas / N.D. Tex.',
    effectiveDate: '2026-12-05',
    reviewDeadline: '2026-12-03',
    category: 'Litigation & Settlement',
    lastModified: '2026-11-30 14:05',
    content: `SECTION 1. SETTLEMENT PAYMENT AND DISMISSAL WITH PREJUDICE.
1.1 Respondent shall remit the Settlement Sum within ten (10) business days after execution. Upon clearance of funds, Claimant will promptly file a stipulation of dismissal with prejudice in the pending federal action.

SECTION 2. GENERAL RELEASE OF UNKNOWN CLAIMS.
2.1 The Parties hereby forever release and discharge each other from any and all past, present, or future causes of action, whether known or unknown, ostensibly arising out of the Master Supply Contract.`,
  },
];

export const LEGAL_GLOSSARY: LegalGlossaryTerm[] = [
  {
    id: 'term-indemnify',
    term: 'Indemnify, Defend, and Hold Harmless',
    aliases: ['indemnify', 'indemnification', 'hold harmless', 'defend'],
    grammaticalRole: 'Verb Compound',
    csscpsgCode: '2-0-2-0-2 (Compound Action Triplet)',
    csscpsgExplanation:
      'Classified as a compound verb triplet. In CSSCPSG syntax parsing, chaining three separate verbs ("indemnify", "defend", "hold harmless") without separating prepositional facts creates overlapping performance obligations.',
    plainLanguage:
      'A promise to pay for the other side’s legal fees, court judgments, and settlement costs if a lawsuit or claim arises.',
    courtroomReality:
      'In state and federal courts, "Indemnify" means reimbursing actual losses after the fact; "Defend" is an immediate duty to hire and pay defense lawyers as soon as a lawsuit is filed; "Hold Harmless" waives the right to sue the other party for those losses.',
    contractRiskLevel: 'High',
    exampleInContext:
      'Customer agrees to unconditionally indemnify, defend, and hold harmless Provider from any claims.',
    clearAlternative:
      'Customer shall reimburse Provider for direct third-party damages finally awarded by a court of competent jurisdiction to the extent caused by Customer’s gross negligence.',
  },
  {
    id: 'term-notwithstanding',
    term: 'Notwithstanding anything to the contrary',
    aliases: ['notwithstanding', 'notwithstanding the foregoing'],
    grammaticalRole: 'Preposition',
    csscpsgCode: '5 (Overriding Prepositional Modifier / Negation Prefix)',
    csscpsgExplanation:
      'In CSSCPSG, words prefixed with "not-" act as negative condition modifiers ("no-contract" markers) that override prior stated facts in the document.',
    plainLanguage:
      '"Even if another section of this contract says the exact opposite, THIS rule wins."',
    courtroomReality:
      'Courts treat "notwithstanding" as a trump card (super-priority clause). It silently overrides liability caps, notice protections, or payment limits written elsewhere in the agreement unless explicitly cross-referenced.',
    contractRiskLevel: 'High',
    exampleInContext:
      'Notwithstanding anything to the contrary hereinafter set forth, Provider shall not be liable...',
    clearAlternative:
      'Except for the indemnification obligations in Section 2.1, Provider’s total liability under this Agreement is limited to...',
  },
  {
    id: 'term-shall-may',
    term: 'Shall vs. May vs. Will',
    aliases: ['shall', 'may', 'will', 'must'],
    grammaticalRole: 'Verb Compound',
    csscpsgCode: '9-2 (Future-Time Auxiliary + Action Verb)',
    csscpsgExplanation:
      'In CSSCPSG parse syntax, modal auxiliaries project into Future-Time (9), which strict CSSCPSG flags as non-present-fact unless anchored to a current condition.',
    plainLanguage:
      '"Shall" or "Must" means a mandatory legal duty. "May" means optional permission (they can choose not to do it).',
    courtroomReality:
      'One of the most litigated ambiguities in federal and state courts. When drafters combine "may" with softening adverbs ("may reasonably endeavor"), the party has zero strict legal requirement to deliver.',
    contractRiskLevel: 'High',
    exampleInContext:
      'Provider may reasonably endeavor to promptly deliver the Hosted Services.',
    clearAlternative:
      'Provider must deliver the Hosted Services with at least 99.9% monthly uptime.',
  },
  {
    id: 'term-reasonably-promptly',
    term: 'Reasonably / Promptly / Diligently',
    aliases: ['reasonably', 'promptly', 'diligently', 'unconditionally', 'allegedly', 'substantially', 'ostensibly'],
    grammaticalRole: 'Adverb',
    csscpsgCode: '1 (Adverb — Modifier of Action or Fact)',
    csscpsgExplanation:
      'In CSSCPSG (Parse Syntax Grammar), any "-ly" Adverb (1) placed before a Verb (2) or Fact/Noun (7) alters the factual certainty of the word (flagged as "1-2 Adverb-Verb Modification" or "1-7 Adverb-Fact Modification").',
    plainLanguage:
      'Vague qualifiers that replace exact numbers, deadlines, or measurable standards with subjective opinions.',
    courtroomReality:
      'In court, words like "promptly" or "reasonably" have no fixed meaning on their own—resolving whether 30 days is "prompt" requires expensive fact discovery or a trial. Replacing "-ly" adverbs with exact calendar days eliminates litigation risk.',
    contractRiskLevel: 'High',
    exampleInContext:
      'Provider may reasonably endeavor to promptly deliver the Hosted Services.',
    clearAlternative:
      'Provider must deliver the Hosted Services within five (5) business days of the Effective Date.',
  },
  {
    id: 'term-prima-facie',
    term: 'Prima Facie',
    aliases: ['prima facie'],
    grammaticalRole: 'Latin Maxim / Phrase',
    csscpsgCode: '3-7 (Descriptive Modifier + Fact Phrase)',
    csscpsgExplanation:
      'Foreign/Latin compound term that operates as an undefined modifier unless explicitly defined in the contract glossary.',
    plainLanguage:
      '"At first look" or "enough initial evidence to prove a point unless the other side disproves it."',
    courtroomReality:
      'In state and federal litigation, establishing a "prima facie case" means presenting enough baseline evidence on each required legal element to survive an immediate motion to dismiss.',
    contractRiskLevel: 'Medium',
    exampleInContext:
      'Any controversy shall be resolved prima facie through binding arbitration.',
    clearAlternative:
      'Any dispute arising under this Agreement must first be submitted to mediation before initiating binding arbitration.',
  },
  {
    id: 'term-with-prejudice',
    term: 'With Prejudice vs. Without Prejudice',
    aliases: ['with prejudice', 'without prejudice'],
    grammaticalRole: 'Preposition',
    csscpsgCode: '5-7 (Preposition + Fact)',
    csscpsgExplanation:
      'Prepositional phrase defining the permanent or temporary procedural finality of a claim.',
    plainLanguage:
      '"With Prejudice" means final and permanent—the lawsuit is over forever and cannot be re-filed. "Without Prejudice" means temporary—the claim is reserved and can be brought back later.',
    courtroomReality:
      'In federal (FRCP 41) and state court procedure, signing a "Dismissal With Prejudice" permanently bars you under res judicata from ever suing on that claim again.',
    contractRiskLevel: 'High',
    exampleInContext:
      'Claimant will promptly file a stipulation of dismissal with prejudice.',
    clearAlternative:
      'Within three (3) business days after receiving the Settlement Sum in cleared funds, Claimant must file a dismissal with prejudice of Case No. 26-CV-0419.',
  },
  {
    id: 'term-force-majeure',
    term: 'Force Majeure',
    aliases: ['force majeure', 'act of god'],
    grammaticalRole: 'Fact / Noun',
    csscpsgCode: '7 (Condition Fact / Excuse Event)',
    csscpsgExplanation:
      'Foreign-language noun compound that requires explicit enumeration of factual events (flood, war, grid failure) to avoid structural vagueness.',
    plainLanguage:
      'Extreme, unforeseeable disasters outside anyone’s control (like earthquakes, wars, or government lockdowns) that excuse a party from performing on time.',
    courtroomReality:
      'Courts interpret Force Majeure clauses narrowly: if an event (e.g., supply chain inflation or pandemic) is not specifically listed in the clause, courts usually refuse to excuse non-performance.',
    contractRiskLevel: 'Medium',
    exampleInContext:
      'Neither party shall be deemed in default if performance is substantially prevented by force majeure.',
    clearAlternative:
      'Neither party is liable for delays directly caused by natural disasters, war, or government orders, provided the affected party gives written notice within 48 hours.',
  },
  {
    id: 'term-liquidated-damages',
    term: 'Liquidated Damages',
    aliases: ['liquidated damages'],
    grammaticalRole: 'Adjective / Modifier',
    csscpsgCode: '3-7 (Past-Participle Modifier + Fact)',
    csscpsgExplanation:
      'Notice "liquidated" uses an "-ed" suffix (Past-Time / Adjective 3 modifying Damages 7), pre-fixing a monetary penalty prior to an actual factual breach.',
    plainLanguage:
      'A pre-agreed dollar amount a party must pay if they break a specific rule in the contract.',
    courtroomReality:
      'State and federal courts will strike down liquidated damages as an illegal "penalty" if the dollar amount is grossly disproportionate to actual foreseeable harm at the time of signing.',
    contractRiskLevel: 'High',
    exampleInContext:
      'entitling Developer to liquidated damages of $250,000 per incident',
    clearAlternative:
      'entitling Developer to recover actual, direct damages proven in court, up to a maximum cap of $100,000.',
  },
  {
    id: 'term-subrogation',
    term: 'Subrogation',
    aliases: ['subrogation', 'waiver of subrogation'],
    grammaticalRole: 'Fact / Noun',
    csscpsgCode: '7 (Substituted Claim Fact)',
    csscpsgExplanation:
      'Nominalized action noun ("-tion") representing the transfer of recovery rights from an insured party to an insurer.',
    plainLanguage:
      'The legal right of an insurance company, after paying for your loss, to step into your shoes and sue the person who caused the damage.',
    courtroomReality:
      'A "waiver of subrogation" prevents your insurance company from suing your contract partner to recover payouts—make sure your insurance policy permits this waiver or you could void coverage.',
    contractRiskLevel: 'Medium',
    exampleInContext:
      'Landlord and Tenant mutually waive rights of subrogation.',
    clearAlternative:
      'Each party waives recovery rights on behalf of its insurers for property losses covered by valid insurance policies.',
  },
  {
    id: 'term-estoppel',
    term: 'Equitable Estoppel / Promissory Estoppel',
    aliases: ['estoppel', 'equitable estoppel', 'promissory estoppel'],
    grammaticalRole: 'Fact / Noun',
    csscpsgCode: '3-7 (Adjective + Legal Fact)',
    csscpsgExplanation:
      'A procedural bar preventing a party from asserting a fact or right that contradicts their prior stated fact or conduct.',
    plainLanguage:
      'A legal rule that stops someone from going back on their word or denying a fact if you reasonably relied on their promise to your detriment.',
    courtroomReality:
      'Used in litigation both as a shield (stopping someone from contradicting an earlier signed statement) and as a backup claim when a formal contract is missing a technical requirement.',
    contractRiskLevel: 'Medium',
    exampleInContext:
      'in addition to equitable estoppel and preliminary injunctive relief',
    clearAlternative:
      'in addition to seeking a temporary restraining order or preliminary injunction from a court of competent jurisdiction.',
  },
  {
    id: 'term-hereinafter',
    term: 'Hereinafter / Hereunder / Hereby',
    aliases: ['hereinafter', 'hereunder', 'hereby', 'hereto', 'thereof', 'whereof'],
    grammaticalRole: 'Adverb',
    csscpsgCode: '1 (Compound Positional Adverb)',
    csscpsgExplanation:
      'In CSSCPSG, archaic compound adverbs ("hereby", "hereinafter", "hereunder") are flagged as Adverb (1) modifiers that obscure which specific clause, document, or timeline is being referenced.',
    plainLanguage:
      '"In the rest of this document" (hereinafter), "under this specific agreement" (hereunder), or "by signing this right now" (hereby).',
    courtroomReality:
      '"Hereunder" frequently triggers litigation over whether it means "anywhere in this entire 60-page contract" or "only within Section 1.1." Modern legal drafting replaces it with "under Section X."',
    contractRiskLevel: 'Medium',
    exampleInContext:
      'All inventions jointly developed hereunder shall be owned by Developer.',
    clearAlternative:
      'All inventions jointly developed under Section 1 of this Agreement are owned equally by Developer and Client.',
  },
];

export interface LanguageOfLawCitation {
  codeCitation: string;
  statutoryTitle: string;
  csscpsgEquation: string;
  csscpsgInterpretation: string;
  federalCourtReality: string;
}

export const LANGUAGE_OF_LAW_CITATIONS: LanguageOfLawCitation[] = [
  {
    codeCitation: 'Title-42: USCS-1983',
    statutoryTitle: 'Civil Action for Deprivation of Rights Under Color of Law',
    csscpsgEquation: 'Coloring of the Laws = Ailing (Adverb-Verb Modification of Fact)',
    csscpsgInterpretation:
      'In CSSCPSG parse syntax, "Coloring of the Laws = Ailing": placing an Adverb [1] or Adjective [3] before a statutory Fact [7] "colors" the law into an adverb-verb fiction rather than an objective constitutional fact.',
    federalCourtReality:
      'In federal and state courts, 42 U.S.C. § 1983 provides a civil cause of action for damages or injunctive relief against any person who, acting "under color of state law," deprives a plaintiff of rights secured by the U.S. Constitution or federal statutes.',
  },
  {
    codeCitation: 'Title-18: USCS-242',
    statutoryTitle: 'Deprivation of Rights Under Color of Law (Criminal)',
    csscpsgEquation: 'Color of Authority = Willful Modification of Constitutional Fact [7]',
    csscpsgInterpretation:
      'Flags the use of colorable maritime or administrative presumption ("adverb-verb fiction") to override a party’s verified positional facts (~5-6-7).',
    federalCourtReality:
      '18 U.S.C. § 242 is the federal criminal counterpart to § 1983, making it a federal crime for anyone acting under color of law to willfully deprive a person of constitutional rights.',
  },
  {
    codeCitation: 'Title-18: USCS-241',
    statutoryTitle: 'Conspiracy Against Rights',
    csscpsgEquation: 'Collusion in Fiction = Two or More Actors Joining in Adverb-Verb Fiction',
    csscpsgInterpretation:
      'Identifies two or more contracting or governmental actors combining colorable syntax to injure, oppress, or strip a Fact-Holder of verified rights.',
    federalCourtReality:
      '18 U.S.C. § 241 makes it a federal felony for two or more persons to conspire to injure, oppress, threaten, or intimidate any person in the free exercise or enjoyment of any right or privilege secured by the Constitution or laws of the United States.',
  },
  {
    codeCitation: 'Title-18: USCS-1001',
    statutoryTitle: 'Statements or Entries Generally (False Statements & Concealment)',
    csscpsgEquation: 'Fictitious Conveyance = Concealing Material Fact [7] via Trick or Scheme',
    csscpsgInterpretation:
      'In Quantum Grammar, substituting an Adverb-Verb [1-2] presumption or omitting a required prepositional Fact [7] constitutes structural concealment of fact.',
    federalCourtReality:
      '18 U.S.C. § 1001 criminalizes knowingly and willfully falsifying, concealing, or covering up by any trick, scheme, or device a material fact, or making materially false or fraudulent statements in any matter within federal jurisdiction.',
  },
  {
    codeCitation: 'Title-18: USCS-1341',
    statutoryTitle: 'Frauds and Swindles (Postal & Mail Jurisdiction)',
    csscpsgEquation: 'Postal Jurisdiction = Fraudulent Syntax Transmitted Across Postal Venue',
    csscpsgInterpretation:
      'Ties directly to the CSSCPSG thesis that contract and legal jurisdiction is anchored to postal and maritime venue whenever documents move through postal channels.',
    federalCourtReality:
      '18 U.S.C. § 1341 prohibits using the United States Postal Service or commercial interstate carriers to execute any scheme or artifice to defraud or obtain money or property by false or fraudulent pretenses.',
  },
  {
    codeCitation: 'Title-28: USCS-1746',
    statutoryTitle: 'Unsworn Declarations Under Penalty of Perjury',
    csscpsgEquation: 'Verification of Fact = True-Correct-Sentence-Structure Without Colorable Oath',
    csscpsgInterpretation:
      'Allows a party to certify present-time Facts [7] directly under penalty of perjury without submitting to a third-party notary jurat (aligned with Washington RCW 9A.72.085).',
    federalCourtReality:
      '28 U.S.C. § 1746 permits any affidavit, verification, or sworn statement required in federal proceedings to be satisfied by an unsworn written declaration subscribed by the declarant as "true and correct under penalty of perjury."',
  },
  {
    codeCitation: 'Title-15: USCS-1125',
    statutoryTitle: 'False Designations of Origin & False Descriptions of Fact',
    csscpsgEquation: 'Commercial Fiction = Misleading Description or Representation of Fact [7]',
    csscpsgInterpretation:
      'Flags deceptive commercial contract terms where adverbs and undefined modifiers misrepresent the underlying goods, services, or obligations.',
    federalCourtReality:
      '15 U.S.C. § 1125 (Lanham Act § 43(a)) creates federal civil liability for anyone who uses false or misleading descriptions of fact or false representations in commercial transactions.',
  },
];

export const CSSCPSG_CODE_REFERENCE = [
  {
    code: '0',
    label: '0 = CONJUNCTION',
    words: 'and, &',
    csscpsgRule:
      'Joins two equal facts or prepositional phrases without subordination ("or" / "but" are flagged as disjunctive alternatives).',
    standardCourtRule:
      'Courts carefully distinguish conjunctive ("and" = all conditions required) from disjunctive ("or" = any single condition suffices).',
  },
  {
    code: '1',
    label: '1 = ADVERB',
    words: 'promptly, reasonably, unconditionally, allegedly, hereby, hereinafter, not',
    csscpsgRule:
      'Modifies a verb (1-2) or fact (1-7) into "Adverb-Verb Fiction." CSSCPSG flags adverbs as subjective modifiers that destroy objective factual certainty.',
    standardCourtRule:
      'Courts interpret adverbs like "reasonably" or "promptly" as creating a fact question for a jury, increasing litigation cost and uncertainty.',
  },
  {
    code: '2',
    label: '2 = VERB (Action / Thinking)',
    words: 'deliver, indemnify, defend, pay, maintain, waive, release, is, are',
    csscpsgRule:
      'Denotes motion or action. In CSSCPSG, a verb must be anchored to a verified Fact without a preceding adverb (1-2 violation) or hyphenated as a compound fact.',
    standardCourtRule:
      'Active verbs with an explicit subject ("Customer must pay") create enforceable duties; passive verbs ("notice is provided") obscure who is legally responsible.',
  },
  {
    code: '3',
    label: '3 = ADJECTIVE',
    words: 'material, indirect, consequential, structural, binding, unauthorized',
    csscpsgRule:
      'Colors or limits a Fact/Noun (3-7). CSSCPSG flags standalone adjectives as "coloring" a fact unless joined by hyphens into a defined compound noun.',
    standardCourtRule:
      'Undefined adjectives ("material interruption", "structural defect") are major sources of breach-of-contract lawsuits.',
  },
  {
    code: '4',
    label: '4 = PRONOUN',
    words: 'it, its, they, their, each, neither, such',
    csscpsgRule:
      'Pro-Fact standing in for a noun without naming it directly; flagged in CSSCPSG as an unverified fact when the antecedent is ambiguous.',
    standardCourtRule:
      'Ambiguous pronouns ("it", "such defect") cause interpretation disputes under the last-antecedent canon.',
  },
  {
    code: '5',
    label: '5 = POSITION (Preposition)',
    words: 'for, from, with, within, by, under, of, to, into, upon, without',
    csscpsgRule:
      'Initiates a mathematical positional phrase (~5-6-7: Position + Article + Fact) framed with colons (:) and hyphens (-) to prove a statement is Fact rather than Fiction.',
    standardCourtRule:
      'Prepositional scope determines which items in a series a condition modifies (e.g., series-qualifier canon in federal statutory and contract interpretation).',
  },
  {
    code: '6',
    label: '6 = ARTICLE (Lodial)',
    words: 'the, a, an, this, these, any, all',
    csscpsgRule:
      'Lodges or specifies a Fact/Noun (6-7) inside a ~5-6-7 prepositional phrase.',
    standardCourtRule:
      '"The" points to a specific, previously identified item, whereas "a" or "any" broadens scope to an entire class.',
  },
  {
    code: '7',
    label: '7 = FACT (Noun)',
    words: 'Agreement, Provider, Customer, Premises, Services, Rent, Damages, Court',
    csscpsgRule:
      'An objective person, place, or thing. In Quantum Grammar, compound facts are joined with hyphens (-) and introduced after a Position [5] and Article [6] (~5-6-7).',
    standardCourtRule:
      'Capitalized nouns carry the exact legal definition assigned in the contract’s Definitions section.',
  },
  {
    code: '8',
    label: '8 = PAST-TIME',
    words: 'caused, developed, covered, received, prevented (-ed verbs)',
    csscpsgRule:
      'Denotes completed past action or condition; flagged in CSSCPSG if used where a present-time Fact [7] or active obligation is required.',
    standardCourtRule:
      'Past-tense participles often signal passive voice ("is received", "was caused") or conditions precedent.',
  },
  {
    code: '9',
    label: '9 = FUTURE-TIME',
    words: 'shall, will, may, must (modal projections)',
    csscpsgRule:
      'Projects action into future time [9]. CSSCPSG treats unanchored future projections as speculative fiction unless bound to a present positional contract condition.',
    standardCourtRule:
      'In standard contract law, contracts exist specifically to bind future performance; "must" / "shall" creates a binding duty, while "may" grants discretion.',
  },
];
