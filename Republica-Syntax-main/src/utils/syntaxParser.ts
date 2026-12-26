import { LEGAL_GLOSSARY, LegalGlossaryTerm } from '../data/legalData';

export type GrammarRole =
  | 'Conjunctive'
  | 'Adverb'
  | 'Verb'
  | 'Verb Compound'
  | 'Adjective'
  | 'Pronoun'
  | 'Preposition'
  | 'Article'
  | 'Fact / Noun'
  | 'Past-Time'
  | 'Future-Time / Modal'
  | 'Punctuation';

export interface ParsedToken {
  id: string;
  raw: string;
  clean: string;
  role: GrammarRole;
  csscpsgCode: string;
  isFlagged: boolean;
  flagReason?: string;
  glossaryMatch?: LegalGlossaryTerm;
}

export interface SyntaxFlag {
  id: string;
  matchedText: string;
  sentenceIndex: number;
  clauseHeader: string;
  severity: 'High' | 'Medium' | 'Low';
  category:
    | 'Adverb-Verb Modification (1-2)'
    | 'Verb Compound & Modal Ambiguity'
    | 'Passive Voice / Unclear Actor'
    | 'Archaic Positional Adverb'
    | 'Subjective / Unbounded Standard'
    | 'High-Risk Litigation / Waiver Clause';
  csscpsgTag: string;
  csscpsgAnalysis: string;
  courtInterpretation: string;
  plainEnglishMeaning: string;
  suggestedCorrection: string;
  correctionExplanation: string;
}

export interface ParsedSentence {
  index: number;
  clauseHeader: string;
  rawText: string;
  tokens: ParsedToken[];
  flags: SyntaxFlag[];
  plainSummary: string;
  syntaxFormula: string;
}

export interface ContractAnalysisResult {
  sentences: ParsedSentence[];
  flags: SyntaxFlag[];
  stats: {
    totalWords: number;
    totalSentences: number;
    adverbCount: number;
    verbCount: number;
    verbCompoundCount: number;
    passiveCount: number;
    highRiskCount: number;
    mediumRiskCount: number;
    lowRiskCount: number;
    clarityScore: number;
  };
  detectedTerms: LegalGlossaryTerm[];
}

const CONJUNCTIVES = new Set(['and', '&']);
const DISJUNCTIVES = new Set(['or', 'nor', 'but', 'yet']);
const ARTICLES = new Set(['the', 'a', 'an', 'this', 'that', 'these', 'those', 'any', 'all', 'every', 'no']);
const PRONOUNS = new Set(['it', 'its', 'they', 'them', 'their', 'we', 'us', 'our', 'you', 'your', 'each', 'neither', 'either', 'such', 'which', 'who', 'whom', 'whose']);
const PREPOSITIONS = new Set([
  'in', 'on', 'at', 'by', 'for', 'with', 'without', 'from', 'to', 'into', 'onto',
  'of', 'off', 'out', 'over', 'under', 'upon', 'within', 'through', 'throughout',
  'during', 'before', 'after', 'prior', 'pursuant', 'notwithstanding', 'against',
  'between', 'among', 'per', 'via', 'about', 'around'
]);
const MODALS = new Set(['shall', 'will', 'may', 'must', 'should', 'can', 'could', 'would', 'might']);
const AUXILIARIES = new Set(['be', 'is', 'are', 'was', 'were', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did']);

const KNOWN_VERBS = new Set([
  'deliver', 'endeavor', 'indemnify', 'defend', 'hold', 'agrees', 'agree', 'renew',
  'provided', 'provide', 'destroyed', 'destroy', 'resolved', 'resolve', 'waives',
  'waive', 'maintain', 'repaired', 'repair', 'received', 'receive', 'determines',
  'determine', 'deemed', 'deem', 'prevented', 'prevent', 'pay', 'continue',
  'covered', 'cover', 'developed', 'develop', 'owned', 'own', 'granted', 'grant',
  'utilize', 'use', 'harm', 'entitling', 'entitle', 'posting', 'post', 'remit',
  'file', 'release', 'discharge', 'arising', 'arise', 'caused', 'cause', 'set',
  'perform', 'terminate', 'breach', 'comply', 'notify', 'execute', 'govern', 'construe'
]);

const KNOWN_ADVERBS = new Set([
  'not', 'never', 'hereby', 'hereinafter', 'hereunder', 'hereto', 'hereof',
  'thereof', 'therein', 'thereunder', 'whereof', 'forever', 'immediately',
  'mutually', 'jointly', 'solely', 'promptly', 'reasonably', 'unconditionally',
  'allegedly', 'diligently', 'substantially', 'timely', 'internally', 'irreparably',
  'irrevocably', 'ostensibly', 'automatically', 'prior', 'only', 'also', 'then'
]);

const KNOWN_ADJECTIVES = new Set([
  'material', 'indirect', 'consequential', 'delayed', 'harmless', 'unauthorized',
  'successive', 'written', 'confidential', 'binding', 'state', 'federal', 'good',
  'structural', 'reasonable', 'base', 'governmental', 'third-party', 'environmental',
  'non-exclusive', 'liquidated', 'equitable', 'preliminary', 'injunctive',
  'pending', 'past', 'present', 'future', 'known', 'unknown', 'master', 'hosted',
  'competent', 'direct', 'gross', 'valid', 'applicable', 'liable', 'default'
]);

interface PatternRule {
  idPrefix: string;
  regex: RegExp;
  severity: 'High' | 'Medium' | 'Low';
  category: SyntaxFlag['category'];
  csscpsgTag: string;
  csscpsgAnalysis: string;
  courtInterpretation: string;
  plainEnglishMeaning: string;
  suggestedCorrection: string;
  correctionExplanation: string;
}

const PATTERN_RULES: PatternRule[] = [
  {
    idPrefix: 'rule-may-reasonably',
    regex: /\bmay\s+reasonably\s+endeavor\s+to\s+promptly\s+deliver\b/gi,
    severity: 'High',
    category: 'Verb Compound & Modal Ambiguity',
    csscpsgTag: '9-1-2-5-1-2 (Modal + Adverb-Verb + Adverb-Verb)',
    csscpsgAnalysis: 'Double 1-2 Adverb-Verb modification ("reasonably endeavor", "promptly deliver") coupled with permissive modal "may" (9). In CSSCPSG, this contains zero enforceable factual commitment.',
    courtInterpretation: 'In state and federal courts, "may reasonably endeavor" is non-binding aspirational language, and "promptly" sets no calendar deadline. The provider cannot easily be held in breach for late delivery.',
    plainEnglishMeaning: '"We might try to deliver this when we feel it is convenient, with no firm deadline."',
    suggestedCorrection: 'shall deliver within five (5) business days',
    correctionExplanation: 'Replaces permissive modal + double adverbs with a mandatory duty ("shall deliver") and a measurable 5-business-day timeframe.'
  },
  {
    idPrefix: 'rule-notwithstanding-hereinafter',
    regex: /\bNotwithstanding\s+anything\s+to\s+the\s+contrary\s+hereinafter\s+set\s+forth\b/gi,
    severity: 'High',
    category: 'Archaic Positional Adverb',
    csscpsgTag: '5-7-5-6-7-1-8 (Negation Preposition + Positional Adverb 1)',
    csscpsgAnalysis: 'Combines negative preposition "Notwithstanding" with archaic positional adverb "hereinafter" (1) and participle "set forth" (8), overriding facts elsewhere in the contract without naming which clauses are overridden.',
    courtInterpretation: 'Creates a sweeping "super-priority" override that wipes out protections in later clauses and breeds litigation over which specific sections are trumped.',
    plainEnglishMeaning: '"Ignore anything later in this contract that disagrees with this sentence."',
    suggestedCorrection: 'Subject strictly to the liability cap in Section 2.1',
    correctionExplanation: 'Eliminates the blanket "notwithstanding / hereinafter" override and explicitly cross-references the exact section number.'
  },
  {
    idPrefix: 'rule-unconditionally-indemnify',
    regex: /\bhereby\s+agrees\s+to\s+unconditionally\s+indemnify,\s+defend,\s+and\s+hold\s+harmless\b/gi,
    severity: 'High',
    category: 'Adverb-Verb Modification (1-2)',
    csscpsgTag: '1-2-5-1-2-0-2-0-2-3 (Positional Adverb + Adverb-Modified Verb Triplet)',
    csscpsgAnalysis: 'Contains two Adverb-Verb modifications ("hereby agrees" [1-2] and "unconditionally indemnify" [1-2]) plus a triple compound verb sequence. Removing conditions via "unconditionally" strips proportional fault limits.',
    courtInterpretation: 'Forces the customer to pay 100% of legal defense costs and judgments immediately upon a claim being filed, even before fault is proven and without a monetary cap.',
    plainEnglishMeaning: '"You must pay all our legal bills and lawsuit losses with zero limits or conditions."',
    suggestedCorrection: 'shall indemnify and defend',
    correctionExplanation: 'Removes the redundant "hereby agrees to" and the dangerous "unconditionally" adverb so indemnification stays bounded by actual proven fault.'
  },
  {
    idPrefix: 'rule-allegedly-caused',
    regex: /\ballegedly\s+caused\s+by\b/gi,
    severity: 'High',
    category: 'Adverb-Verb Modification (1-2)',
    csscpsgTag: '1-8-5 (Adverb Modifying Past-Time Participle)',
    csscpsgAnalysis: 'Adverb "allegedly" (1) modifies past participle "caused" (8), converting an objective causation requirement into an unverified allegation.',
    courtInterpretation: 'Triggering indemnity on mere "allegations" rather than proven causation means anyone’s baseless accusation triggers your payment obligation.',
    plainEnglishMeaning: '"Even if someone merely accuses you without proof, you still have to pay."',
    suggestedCorrection: 'directly caused by',
    correctionExplanation: 'Requires direct, factual causation rather than unproven allegations.'
  },
  {
    idPrefix: 'rule-passive-notice-provided',
    regex: /\bunless\s+written\s+notice\s+is\s+provided\s+by\s+Customer\s+prior\s+to\s+expiration\b/gi,
    severity: 'Medium',
    category: 'Passive Voice / Unclear Actor',
    csscpsgTag: '5-3-7-2-8-5-7 (Passive Auxiliary + Past Participle without Advance Window)',
    csscpsgAnalysis: 'Passive verb compound ("is provided") paired with an unspecified lead time ("prior to expiration").',
    courtInterpretation: 'Does not specify how many days before expiration notice must arrive or how it must be delivered, creating disputes over automatic 24-month lock-ins.',
    plainEnglishMeaning: '"This contract locks you in for another 2 years unless you send a cancellation letter before it ends."',
    suggestedCorrection: 'unless Customer delivers written non-renewal notice at least thirty (30) days before the current term expires',
    correctionExplanation: 'Uses active voice ("Customer delivers") and establishes an exact 30-day notice window.'
  },
  {
    idPrefix: 'rule-passive-destroyed-immediately',
    regex: /\ball\s+confidential\s+materials\s+must\s+be\s+destroyed\s+immediately\b/gi,
    severity: 'Medium',
    category: 'Passive Voice / Unclear Actor',
    csscpsgTag: '6-3-7-9-2-8-1 (Agentless Passive Verb Compound + Adverb 1)',
    csscpsgAnalysis: 'Agentless passive verb compound ("must be destroyed" [9-2-8]) followed by temporal adverb "immediately" (1). Fails to state WHICH party must perform the action or define the exact hour/day limit.',
    courtInterpretation: 'When a passive obligation omits the actor ("by Provider" or "by receiving party"), parties dispute whether automated cloud backups must be purged and within how many days.',
    plainEnglishMeaning: '"Someone has to delete confidential files right away, though it doesn’t say who or within how many days."',
    suggestedCorrection: 'the receiving party shall permanently delete all confidential materials within seven (7) calendar days',
    correctionExplanation: 'Names the responsible actor ("the receiving party"), uses active voice, and replaces "immediately" with "within seven (7) calendar days".'
  },
  {
    idPrefix: 'rule-prima-facie-jury-waiver',
    regex: /\bshall\s+be\s+resolved\s+prima\s+facie\s+through\s+binding\s+arbitration,\s+and\s+Customer\s+irrevocably\s+waives\s+any\s+right\s+to\s+trial\s+by\s+jury\b/gi,
    severity: 'High',
    category: 'High-Risk Litigation / Waiver Clause',
    csscpsgTag: '9-2-8-3-7-5-3-7-0-7-1-2 (Passive Verb + Latin Modifier + Adverb-Modified Waiver)',
    csscpsgAnalysis: 'Combines passive verb compound ("shall be resolved"), misused Latin phrase ("prima facie"), and adverb-modified unilateral waiver ("irrevocably waives" [1-2]).',
    courtInterpretation: 'First, "prima facie" refers to an evidentiary threshold, not an arbitration procedure. Second, notice that ONLY Customer waives a jury trial—making the waiver one-sided rather than mutual.',
    plainEnglishMeaning: '"You give up your constitutional right to a court and jury trial forever, while the other side keeps their options open."',
    suggestedCorrection: 'shall be resolved by final, binding arbitration under AAA Commercial Rules, and both Parties mutually waive any right to a trial by jury',
    correctionExplanation: 'Removes the misused "prima facie" term, specifies the arbitration rules, and makes the jury trial waiver mutual for both parties.'
  },
  {
    idPrefix: 'rule-diligently-maintain',
    regex: /\bshall\s+diligently\s+maintain\s+the\s+Premises\s+in\s+good\s+condition\b/gi,
    severity: 'Medium',
    category: 'Adverb-Verb Modification (1-2)',
    csscpsgTag: '9-1-2-6-7-5-3-7 (Modal + Adverb-Verb + Subjective Adjective-Fact)',
    csscpsgAnalysis: 'Adverb "diligently" (1) modifies verb "maintain" (2), and adjective "good" (3) modifies fact "condition" (7) without an objective inspection standard.',
    courtInterpretation: '"Diligently" and "good condition" are subjective standards that frequently lead to security-deposit and lease-end lawsuits unless normal wear and tear is excluded.',
    plainEnglishMeaning: '"You must keep the building in nice shape, without defining what counts as normal wear and tear."',
    suggestedCorrection: 'shall maintain the Premises in clean working order, ordinary wear and tear excepted',
    correctionExplanation: 'Removes the vague adverb "diligently" and adds the crucial legal protection "ordinary wear and tear excepted".'
  },
  {
    idPrefix: 'rule-reasonable-time-solely',
    regex: /\bshall\s+be\s+repaired\s+within\s+a\s+reasonable\s+time\s+after\s+written\s+notification\s+is\s+received\s+by\s+Landlord,\s+provided\s+that\s+Landlord\s+solely\s+determines\s+whether\s+such\s+defect\s+is\s+structural\b/gi,
    severity: 'High',
    category: 'Subjective / Unbounded Standard',
    csscpsgTag: '9-2-8-5-6-3-7 (Double Passive Voice + Unilateral Adverb-Verb "solely determines" 1-2)',
    csscpsgAnalysis: 'Contains two passive verb structures ("shall be repaired", "is received by"), subjective adjective ("reasonable time"), and adverb-modified unilateral discretion ("solely determines" [1-2]).',
    courtInterpretation: 'Giving Landlord sole discretion to decide whether a roof or foundation leak is "structural," with no fixed repair deadline, leaves Tenant with an unenforceable repair promise.',
    plainEnglishMeaning: '"The landlord fixes major building defects whenever they feel is reasonable—and the landlord alone decides if a defect even counts."',
    suggestedCorrection: 'Landlord shall commence repairs of structural defects within ten (10) business days after receiving written notice from Tenant, as verified by an independent licensed structural engineer',
    correctionExplanation: 'Converts passive voice to active duty ("Landlord shall commence repairs"), sets a 10-day deadline, and replaces unilateral discretion with an objective engineer standard.'
  },
  {
    idPrefix: 'rule-substantially-prevented-unconditionally',
    regex: /\bsubstantially\s+prevented\s+by\s+force\s+majeure\.\s+However,\s+Tenant's\s+obligation\s+to\s+timely\s+pay\s+Base\s+Rent\s+shall\s+unconditionally\s+continue\s+notwithstanding\s+any\s+casualty\b/gi,
    severity: 'High',
    category: 'Adverb-Verb Modification (1-2)',
    csscpsgTag: '1-8-5-7 ... 1-2 ... 9-1-2-5 (Multiple Adverb-Verb Modifiers + Casualty Carve-out)',
    csscpsgAnalysis: 'Stacks three adverbs ("substantially prevented" [1-8], "timely pay" [1-2], "unconditionally continue" [1-2]) with overriding preposition "notwithstanding".',
    courtInterpretation: 'Even if the building is destroyed by a fire or government shutdown ("casualty"), Tenant must keep paying full rent with zero abatement.',
    plainEnglishMeaning: '"Even if the building burns down or is shut down by the government, you must keep paying 100% of the rent on time."',
    suggestedCorrection: 'prevented by Force Majeure Events. If a casualty or government order renders the Premises unusable for more than five (5) consecutive business days, Base Rent shall abate proportionally until access is restored',
    correctionExplanation: 'Replaces unilateral unconditional rent obligation during casualty with proportional rent abatement when the facility is unusable.'
  },
  {
    idPrefix: 'rule-jointly-developed-hereunder',
    regex: /\bjointly\s+developed\s+hereunder\s+shall\s+be\s+owned\s+by\s+Developer\b/gi,
    severity: 'High',
    category: 'Archaic Positional Adverb',
    csscpsgTag: '1-8-1-9-2-8-5-7 (Adverb + Participle + Positional Adverb "hereunder" + Passive Verb)',
    csscpsgAnalysis: 'Combines adverb "jointly" (1), archaic positional adverb "hereunder" (1), and passive verb compound "shall be owned by" (9-2-8-5). Contradicts "jointly developed" by assigning 100% ownership to one party.',
    courtInterpretation: 'Even though Client co-created and paid for the invention ("jointly developed"), this clause hands 100% of patent and copyright ownership exclusively to Developer.',
    plainEnglishMeaning: '"Even if you help invent it, the Developer owns 100% of it."',
    suggestedCorrection: 'jointly developed under Section 1 of this Agreement shall be jointly owned by Developer and Client without duty of accounting',
    correctionExplanation: 'Replaces "hereunder" with an explicit section reference and aligns ownership with joint creation.'
  },
  {
    idPrefix: 'rule-irreparably-harm-liquidated',
    regex: /\bshall\s+irreparably\s+harm\s+Developer,\s+entitling\s+Developer\s+to\s+liquidated\s+damages\s+of\s+\$250,000\s+per\s+incident\s+in\s+addition\s+to\s+equitable\s+estoppel\b/gi,
    severity: 'High',
    category: 'High-Risk Litigation / Waiver Clause',
    csscpsgTag: '9-1-2-7 ... 3-7 (Modal + Adverb-Verb "irreparably harm" 1-2 + Pre-Fixed Penalty)',
    csscpsgAnalysis: 'Adverb "irreparably" (1) modifies verb "harm" (2) to pre-determine a factual finding before any breach occurs, paired with a $250,000 fixed penalty and misapplied "equitable estoppel".',
    courtInterpretation: 'Courts frequently find a contradiction when a contract claims harm is "irreparable" (cannot be measured in money, justifying an injunction) while simultaneously fixing an exact $250,000 monetary figure.',
    plainEnglishMeaning: '"If any confidential info leaks, you automatically owe $250,000 per leak plus face an immediate court order without the other side proving actual loss."',
    suggestedCorrection: 'may cause harm for which monetary damages are inadequate, entitling the non-breaching party to seek injunctive relief and recover proven direct damages',
    correctionExplanation: 'Removes the unenforceable $250,000 automatic penalty and the misapplied "equitable estoppel" term while preserving standard court remedies.'
  },
  {
    idPrefix: 'rule-will-promptly-file',
    regex: /\bwill\s+promptly\s+file\s+a\s+stipulation\s+of\s+dismissal\s+with\s+prejudice\b/gi,
    severity: 'Medium',
    category: 'Adverb-Verb Modification (1-2)',
    csscpsgTag: '9-1-2-6-7-5-7 (Modal + Adverb-Verb "promptly file" 1-2)',
    csscpsgAnalysis: 'Adverb "promptly" (1) modifies verb "file" (2) after payment is already remitted, leaving the dismissal date unanchored in time.',
    courtInterpretation: 'In settlement agreements, after the respondent wires money, leaving the dismissal deadline at "promptly" risks the lawsuit lingering on the federal docket.',
    plainEnglishMeaning: '"After you pay the settlement money, they will dismiss the lawsuit whenever they consider it prompt."',
    suggestedCorrection: 'shall file a stipulation of dismissal with prejudice within three (3) business days',
    correctionExplanation: 'Replaces "will promptly file" with a mandatory 3-business-day deadline after funds clear.'
  },
  {
    idPrefix: 'rule-forever-release-ostensibly',
    regex: /\bhereby\s+forever\s+release\s+and\s+discharge\s+each\s+other\s+from\s+any\s+and\s+all\s+past,\s+present,\s+or\s+future\s+causes\s+of\s+action,\s+whether\s+known\s+or\s+unknown,\s+ostensibly\s+arising\b/gi,
    severity: 'High',
    category: 'Adverb-Verb Modification (1-2)',
    csscpsgTag: '1-1-2-0-2 ... 1-2 (Double Adverb-Verb "hereby forever release" + "ostensibly arising" + Future Claim Waiver)',
    csscpsgAnalysis: 'Stacks double adverbs ("hereby forever" [1-1]) before compound verbs ("release and discharge" [2-0-2]), waves "future" unknown claims (9), and uses speculative adverb "ostensibly" (1).',
    courtInterpretation: 'Releasing "future" causes of action (events that haven’t happened yet) and claims "ostensibly arising" is overbroad and often unenforceable under state statutes (like Cal. Civ. Code § 1542) unless limited to events occurring on or before the effective date.',
    plainEnglishMeaning: '"You waive the right to ever sue even for future misconduct that hasn’t happened yet, or things that only loosely seem related."',
    suggestedCorrection: 'mutually release and discharge each other from all claims, known or unknown, existing on or before the Effective Date and directly arising',
    correctionExplanation: 'Limits the release to claims existing on or before the Effective Date (protecting against future breaches) and replaces "ostensibly arising" with "directly arising".'
  }
];

function classifyWord(rawWord: string): { role: GrammarRole; code: string; isFlagged: boolean; flagReason?: string } {
  const clean = rawWord.replace(/^[^a-zA-Z0-9$]+|[^a-zA-Z0-9$]+$/g, '').toLowerCase();

  if (!clean) {
    return { role: 'Punctuation', code: '—', isFlagged: false };
  }

  if (CONJUNCTIVES.has(clean)) {
    return { role: 'Conjunctive', code: '0', isFlagged: false };
  }
  if (DISJUNCTIVES.has(clean)) {
    return {
      role: 'Conjunctive',
      code: '0*',
      isFlagged: clean === 'or',
      flagReason: clean === 'or' ? 'Disjunctive "or" creates alternative branching paths in CSSCPSG.' : undefined
    };
  }
  if (MODALS.has(clean)) {
    return {
      role: 'Future-Time / Modal',
      code: '9',
      isFlagged: clean === 'may',
      flagReason: clean === 'may' ? 'Permissive modal "may" (9) grants optional discretion rather than mandatory duty.' : undefined
    };
  }
  if (KNOWN_ADVERBS.has(clean) || (clean.endsWith('ly') && clean.length > 4 && clean !== 'supply' && clean !== 'apply' && clean !== 'comply' && clean !== 'family')) {
    return {
      role: 'Adverb',
      code: '1',
      isFlagged: true,
      flagReason: `Adverb (1) "${clean}" introduces subjective or positional modification when placed before a Verb (2) or Fact (7).`
    };
  }
  if (PREPOSITIONS.has(clean)) {
    return {
      role: 'Preposition',
      code: '5',
      isFlagged: clean === 'notwithstanding',
      flagReason: clean === 'notwithstanding' ? 'Overriding negative preposition that trumps conflicting contract clauses.' : undefined
    };
  }
  if (ARTICLES.has(clean)) {
    return { role: 'Article', code: '6', isFlagged: false };
  }
  if (PRONOUNS.has(clean)) {
    return {
      role: 'Pronoun',
      code: '4',
      isFlagged: clean === 'such',
      flagReason: clean === 'such' ? 'Demonstrative pro-fact "such" can create antecedent ambiguity if multiple nouns precede it.' : undefined
    };
  }
  if (AUXILIARIES.has(clean)) {
    return { role: 'Verb', code: '2', isFlagged: false };
  }
  if (KNOWN_VERBS.has(clean)) {
    if (clean.endsWith('ed')) {
      return { role: 'Past-Time', code: '8', isFlagged: false };
    }
    return { role: 'Verb', code: '2', isFlagged: false };
  }
  if (KNOWN_ADJECTIVES.has(clean)) {
    return {
      role: 'Adjective',
      code: '3',
      isFlagged: clean === 'reasonable' || clean === 'material' || clean === 'good',
      flagReason: (clean === 'reasonable' || clean === 'material' || clean === 'good')
        ? `Subjective Adjective (3) "${clean}" modifies a Fact (7) without measurable criteria.`
        : undefined
    };
  }
  if (clean.endsWith('ed') && clean.length > 4) {
    return { role: 'Past-Time', code: '8', isFlagged: false };
  }
  if (clean.endsWith('ing') && clean.length > 5) {
    return { role: 'Verb', code: '2', isFlagged: false };
  }

  return { role: 'Fact / Noun', code: '7', isFlagged: false };
}

function findGlossaryMatch(cleanWord: string, fullSentenceLower: string): LegalGlossaryTerm | undefined {
  if (!cleanWord || cleanWord.length < 3) return undefined;
  return LEGAL_GLOSSARY.find((term) =>
    term.aliases.some((alias) => {
      const aliasLower = alias.toLowerCase();
      if (aliasLower === cleanWord) return true;
      if (aliasLower.includes(' ') && aliasLower.split(/\s+/).includes(cleanWord) && fullSentenceLower.includes(aliasLower)) {
        return true;
      }
      return false;
    })
  );
}

function generatePlainEnglishSummary(rawSentence: string): string {
  const s = rawSentence.trim();
  const lower = s.toLowerCase();

  if (lower.includes('indemnify') && lower.includes('hold harmless')) {
    return 'Plain translation: One party promises to pay the other side’s legal defense bills and lawsuit damages if a covered claim occurs.';
  }
  if (lower.includes('notwithstanding') && lower.includes('liable')) {
    return 'Plain translation: Even if other clauses say otherwise, the provider excludes responsibility for indirect or delayed-delivery financial losses.';
  }
  if (lower.includes('may reasonably endeavor')) {
    return 'Plain translation: The provider says it will try to deliver the service, but makes no binding promise or firm deadline.';
  }
  if (lower.includes('automatically renew')) {
    return 'Plain translation: This contract will roll over into a new multi-year commitment automatically unless cancelled in writing beforehand.';
  }
  if (lower.includes('arbitration') && lower.includes('jury')) {
    return 'Plain translation: Disputes must be decided by a private arbitrator behind closed doors instead of a public judge and jury.';
  }
  if (lower.includes('solely determines') && lower.includes('structural')) {
    return 'Plain translation: The landlord promises to fix structural problems in a "reasonable" timeframe, but keeps 100% power to decide what counts as structural.';
  }
  if (lower.includes('force majeure') || lower.includes('base rent')) {
    return 'Plain translation: Extreme disasters excuse performance delays, except the tenant still has to keep paying rent without interruption.';
  }
  if (lower.includes('subrogation')) {
    return 'Plain translation: Both sides agree that their insurance companies cannot sue the other party to recover paid insurance claims.';
  }
  if (lower.includes('jointly developed') && lower.includes('owned by')) {
    return 'Plain translation: Even when both sides build new technology together, one side takes sole legal ownership and grants the other a basic internal use right.';
  }
  if (lower.includes('liquidated damages')) {
    return 'Plain translation: Breaking confidentiality triggers a pre-set $250,000 penalty per incident plus an immediate court-ordered freeze.';
  }
  if (lower.includes('dismissal with prejudice')) {
    return 'Plain translation: Once the settlement payment clears, the claimant will permanently close the lawsuit so it can never be re-filed.';
  }
  if (lower.includes('release and discharge') && lower.includes('known or unknown')) {
    return 'Plain translation: Both parties permanently drop all legal claims against each other—including problems they don’t even know about yet.';
  }
  return 'Plain translation: Establishes a contractual condition, duty, or allocation of legal responsibility between the parties.';
}

export function analyzeContractText(content: string): ContractAnalysisResult {
  const lines = content.split('\n');
  let currentHeader = 'General Provisions';
  const sentences: ParsedSentence[] = [];
  const allFlags: SyntaxFlag[] = [];

  let totalWords = 0;
  let adverbCount = 0;
  let verbCount = 0;
  let verbCompoundCount = 0;
  let passiveCount = 0;

  let sentenceGlobalIdx = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (/^(SECTION|ARTICLE|CLAUSE)\s+\d+/i.test(trimmed) || (trimmed === trimmed.toUpperCase() && trimmed.length > 6 && !/\d+\.\d+/.test(trimmed))) {
      currentHeader = trimmed;
      continue;
    }

    // Split line into sentences while preserving section numbering like "1.1"
    const rawSentences = trimmed
      .replace(/(\d+)\.(\d+)/g, '$1__DOT__$2')
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.replace(/__DOT__/g, '.').trim())
      .filter(Boolean);

    for (const rawSent of rawSentences) {
      const sentenceIdx = sentenceGlobalIdx++;
      const rawWords = rawSent.split(/\s+/).filter(Boolean);
      const lowerSent = rawSent.toLowerCase();

      const tokens: ParsedToken[] = rawWords.map((rw, wIdx) => {
        const clean = rw.replace(/^[^a-zA-Z0-9$]+|[^a-zA-Z0-9$]+$/g, '').toLowerCase();
        const classification = classifyWord(rw);
        const glossaryMatch = findGlossaryMatch(clean, lowerSent);

        return {
          id: `tok-${sentenceIdx}-${wIdx}`,
          raw: rw,
          clean,
          role: classification.role,
          csscpsgCode: classification.code,
          isFlagged: classification.isFlagged,
          flagReason: classification.flagReason,
          glossaryMatch
        };
      });

      // Second pass on tokens: detect Verb Compounds (Modal + Verb, Auxiliary + Past-Participle, or Adverb-Verb 1-2 pairs)
      for (let i = 0; i < tokens.length - 1; i++) {
        const curr = tokens[i];
        const next = tokens[i + 1];

        // Detect 1-2 Adverb-Verb or 1-8 Adverb-Participle sequence
        if (curr.csscpsgCode === '1' && (next.csscpsgCode === '2' || next.csscpsgCode === '8')) {
          curr.isFlagged = true;
          next.isFlagged = true;
          curr.flagReason = `CSSCPSG 1-2 Violation: Adverb "${curr.clean}" (1) directly modifies Verb/Action "${next.clean}" (${next.csscpsgCode}), creating subjective enforcement ambiguity.`;
          next.flagReason = `Modified by preceding Adverb "${curr.clean}" (1-2 sequence).`;
        }

        // Detect Modal + Verb or Passive Auxiliary + Past-Time (Verb Compound)
        if (
          (curr.csscpsgCode === '9' && (next.csscpsgCode === '2' || next.csscpsgCode === '1')) ||
          (AUXILIARIES.has(curr.clean) && next.csscpsgCode === '8')
        ) {
          verbCompoundCount++;
          if (AUXILIARIES.has(curr.clean) && next.csscpsgCode === '8') {
            passiveCount++;
            curr.role = 'Verb Compound';
            next.role = 'Verb Compound';
            curr.isFlagged = true;
            next.isFlagged = true;
            curr.flagReason = `Passive Verb Compound ("${curr.clean} ${next.clean}"): obscures the active party responsible for performing the duty.`;
            next.flagReason = `Passive Verb Compound ("${curr.clean} ${next.clean}").`;
          }
        }
      }

      // Count roles
      for (const t of tokens) {
        if (t.role !== 'Punctuation') totalWords++;
        if (t.role === 'Adverb') adverbCount++;
        if (t.role === 'Verb' || t.role === 'Verb Compound' || t.role === 'Past-Time') verbCount++;
      }

      // Apply pattern rules to sentence
      const sentenceFlags: SyntaxFlag[] = [];
      for (const rule of PATTERN_RULES) {
        rule.regex.lastIndex = 0;
        const match = rule.regex.exec(rawSent);
        if (match) {
          const flag: SyntaxFlag = {
            id: `${rule.idPrefix}-s${sentenceIdx}`,
            matchedText: match[0],
            sentenceIndex: sentenceIdx,
            clauseHeader: currentHeader,
            severity: rule.severity,
            category: rule.category,
            csscpsgTag: rule.csscpsgTag,
            csscpsgAnalysis: rule.csscpsgAnalysis,
            courtInterpretation: rule.courtInterpretation,
            plainEnglishMeaning: rule.plainEnglishMeaning,
            suggestedCorrection: rule.suggestedCorrection,
            correctionExplanation: rule.correctionExplanation
          };
          sentenceFlags.push(flag);
          allFlags.push(flag);
        }
      }

      // Fallback dynamic detector for custom user-typed sentences that contain 1-2 Adverb-Verb or Passive Voice not covered by preset templates
      if (sentenceFlags.length === 0) {
        for (let i = 0; i < tokens.length - 1; i++) {
          const curr = tokens[i];
          const next = tokens[i + 1];
          if (curr.csscpsgCode === '1' && (next.csscpsgCode === '2' || next.csscpsgCode === '8') && curr.clean.endsWith('ly')) {
            const matchedPair = `${curr.raw} ${next.raw.replace(/[.,;:]$/, '')}`;
            const cleanNext = next.raw.replace(/[.,;:]$/, '');
            const dynamicFlag: SyntaxFlag = {
              id: `dyn-1-2-s${sentenceIdx}-w${i}`,
              matchedText: matchedPair,
              sentenceIndex: sentenceIdx,
              clauseHeader: currentHeader,
              severity: 'Medium',
              category: 'Adverb-Verb Modification (1-2)',
              csscpsgTag: `1-${next.csscpsgCode} (Adverb + Action Verb)`,
              csscpsgAnalysis: `In CSSCPSG parse syntax, Adverb "${curr.clean}" (1) modifies Verb "${next.clean}" (${next.csscpsgCode}), turning an objective factual action into a subjective modifier.`,
              courtInterpretation: `Qualifying a contractual verb with "${curr.clean}" creates a subjective performance standard that requires fact-finding in litigation.`,
              plainEnglishMeaning: `Performs "${cleanNext}" according to an undefined "${curr.clean}" opinion rather than a measurable deadline or specification.`,
              suggestedCorrection: cleanNext,
              correctionExplanation: `Removes the subjective "-ly" adverb "${curr.clean}" so the verb "${cleanNext}" stands as a direct, measurable obligation.`
            };
            sentenceFlags.push(dynamicFlag);
            allFlags.push(dynamicFlag);
            break;
          }
        }
      }

      const syntaxFormula = tokens
        .filter((t) => t.csscpsgCode !== '—')
        .map((t) => t.csscpsgCode)
        .join('-');

      sentences.push({
        index: sentenceIdx,
        clauseHeader: currentHeader,
        rawText: rawSent,
        tokens,
        flags: sentenceFlags,
        plainSummary: generatePlainEnglishSummary(rawSent),
        syntaxFormula
      });
    }
  }

  const highRiskCount = allFlags.filter((f) => f.severity === 'High').length;
  const mediumRiskCount = allFlags.filter((f) => f.severity === 'Medium').length;
  const lowRiskCount = allFlags.filter((f) => f.severity === 'Low').length;

  const rawPenalty = highRiskCount * 14 + mediumRiskCount * 7 + lowRiskCount * 3 + adverbCount * 1.5 + passiveCount * 2;
  const clarityScore = Math.max(12, Math.min(100, Math.round(100 - rawPenalty)));

  // Gather all glossary terms detected in the full contract
  const lowerFull = content.toLowerCase();
  const detectedTerms = LEGAL_GLOSSARY.filter((term) =>
    term.aliases.some((alias) => lowerFull.includes(alias.toLowerCase()))
  );

  return {
    sentences,
    flags: allFlags,
    stats: {
      totalWords,
      totalSentences: sentences.length,
      adverbCount,
      verbCount,
      verbCompoundCount,
      passiveCount,
      highRiskCount,
      mediumRiskCount,
      lowRiskCount,
      clarityScore
    },
    detectedTerms
  };
}
