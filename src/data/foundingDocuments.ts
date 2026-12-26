export interface DeclarationPrinciple {
  id: string;
  title: string;
  excerpt: string;
  commonLawApplication: string;
  draftingClause: string;
}

export interface BillOfRightsAmendment {
  number: number;
  roman: string;
  title: string;
  text: string;
  coreGuarantees: string[];
  commonLawBasis: string;
  proceduralApplication: string;
  draftingClause: string;
}

export interface CommonLawPrinciple {
  id: string;
  maxim: string;
  plainEnglish: string;
  legalBasis: string;
  whenToInvoke: string;
}

export interface LibertyCaseCitation {
  caseName: string;
  citation: string;
  year: number;
  holding: string;
}

export interface LibertyProtectionRule {
  id: string;
  title: string;
  constitutionalSource: string;
  summary: string;
  applicabilityNote: string;
  cases: LibertyCaseCitation[];
  draftingClause: string;
}

export const CORE_LIBERTY_GUARDS: LibertyProtectionRule[] = [
  {
    id: 'face-accuser',
    title: 'Right to Face & Confront Your Accuser',
    constitutionalSource: 'U.S. Bill of Rights, Amendment VI · Fourteenth Amendment Due Process · State Confrontation Clauses',
    summary:
      'In criminal prosecutions, the accused has the constitutional right to face adverse witnesses in open court and cross-examine them directly rather than being judged on unchallenged out-of-court accusations or bare paperwork.',
    applicabilityNote:
      'Applies directly to criminal prosecutions in both federal and state courts (incorporated via Pointer v. Texas). In civil and administrative hearings, Due Process similarly supports demanding firsthand testimony and challenging hearsay.',
    cases: [
      {
        caseName: 'Crawford v. Washington',
        citation: '541 U.S. 36',
        year: 2004,
        holding: 'Testimonial out-of-court statements are barred unless the witness is unavailable and the accused had a prior opportunity for cross-examination.',
      },
      {
        caseName: 'Coy v. Iowa',
        citation: '487 U.S. 1012',
        year: 1988,
        holding: 'The Confrontation Clause guarantees the accused a face-to-face meeting with witnesses appearing before the trier of fact.',
      },
      {
        caseName: 'Pointer v. Texas',
        citation: '380 U.S. 400',
        year: 1965,
        holding: 'Makes the Sixth Amendment right to confront and cross-examine adverse witnesses fully binding on all 50 states through the Fourteenth Amendment.',
      },
      {
        caseName: 'Maryland v. Craig',
        citation: '497 U.S. 836',
        year: 1990,
        holding: 'Face-to-face confrontation may be modified only upon a case-specific finding of necessity to further an important public policy—and reliability/cross-examination must remain preserved.',
      },
    ],
    draftingClause:
      'Pursuant to Amendment VI (Confrontation Clause) and Amendment XIV of the United States Constitution, as applied to all 50 states under Pointer v. Texas, 380 U.S. 400 (1965), the undersigned demands the right to face and cross-examine every complaining witness and accuser in open court, and objects to any unchallenged testimonial hearsay under Crawford v. Washington, 541 U.S. 36 (2004) and Coy v. Iowa, 487 U.S. 1012 (1988).',
  },
  {
    id: 'no-harm-no-crime',
    title: 'No Harm, No Crime — Concrete Injury & Corpus Delicti',
    constitutionalSource: 'Common Law Standing & Corpus Delicti · U.S. Const. Art. III · Amendments V & VII',
    summary:
      'At common law and under Article III standing doctrine, a valid claim requires proof of a real, concrete, particularized injury (harm)—not a bare technical label or speculation. In criminal law, the corpus delicti rule requires independent proof that an actual loss, harm, or offense occurred before an uncorroborated confession or assertion can convict.',
    applicabilityNote:
      'Accurate court framing: Courts strictly enforce "no concrete harm, no standing" for civil/federal plaintiffs (TransUnion, Spokeo, Lujan) and require corroboration of actual harm/offense under corpus delicti (Smith, Opper). Note that in statutory criminal cases, legislatures may also prosecute offenses defined as public/regulatory harm even without a named private victim—so tie your argument to the exact statutory elements and missing proof of concrete injury.',
    cases: [
      {
        caseName: 'TransUnion LLC v. Ramirez',
        citation: '594 U.S. 413',
        year: 2021,
        holding: '"No concrete harm, no standing." A plaintiff cannot recover or invoke judicial power without a real, concrete injury—even if a statute was technically violated.',
      },
      {
        caseName: 'Spokeo, Inc. v. Robins',
        citation: '578 U.S. 330',
        year: 2016,
        holding: 'A bare procedural violation divorced from any concrete harm does not satisfy the injury-in-fact requirement.',
      },
      {
        caseName: 'Lujan v. Defenders of Wildlife',
        citation: '504 U.S. 555',
        year: 1992,
        holding: 'Establishes the three-part standing rule requiring an actual or imminent, concrete and particularized injury-in-fact fairly traceable to the challenged conduct.',
      },
      {
        caseName: 'Smith v. United States',
        citation: '348 U.S. 147',
        year: 1954,
        holding: 'Affirms the corpus delicti principle: the prosecution must introduce independent evidence corroborating that a tangible injury or offense actually occurred.',
      },
      {
        caseName: 'Opper v. United States',
        citation: '348 U.S. 84',
        year: 1954,
        holding: 'Requires substantial independent evidence establishing the trustworthiness of any admission and proving actual elements of the alleged offense.',
      },
      {
        caseName: 'Marbury v. Madison',
        citation: '5 U.S. (1 Cranch) 137',
        year: 1803,
        holding: 'Recognizes the common-law baseline that courts exist to furnish a remedy where a vested legal right suffers an actual injury.',
      },
    ],
    draftingClause:
      'Under Common Law standing principles, corpus delicti proof rules, and binding U.S. Supreme Court precedent, the party bringing any claim or charge bears the burden of proving an actual, concrete, particularized harm or injury—not a bare statutory or procedural label. See TransUnion LLC v. Ramirez, 594 U.S. 413 (2021) ("No concrete harm, no standing"); Spokeo, Inc. v. Robins, 578 U.S. 330 (2016); Lujan v. Defenders of Wildlife, 504 U.S. 555 (1992); Smith v. United States, 348 U.S. 147 (1954); and Opper v. United States, 348 U.S. 84 (1954).',
  },
  {
    id: 'notice-heard-before-jail',
    title: 'Notice, Opportunity to Be Heard & Counsel Before Jail',
    constitutionalSource: 'U.S. Bill of Rights, Amendments V, VI & XIV (Due Process & Liberty)',
    summary:
      'No person may lawfully be jailed, detained, or stripped of liberty without clear written notice of the allegation, a meaningful opportunity to be heard before a neutral judge, a prompt probable-cause determination, and—where jail or a suspended jail sentence is possible—the right to counsel unless knowingly waived.',
    applicabilityNote:
      'Applies to criminal incarceration, bail/pretrial detention, probation/parole revocations, and civil-contempt jail orders (such as unpaid fines or support enforcement).',
    cases: [
      {
        caseName: 'Mullane v. Central Hanover Bank & Trust Co.',
        citation: '339 U.S. 306',
        year: 1950,
        holding: 'Due process requires notice reasonably calculated under all circumstances to inform interested parties of the action and give them a fair chance to present objections.',
      },
      {
        caseName: 'Mathews v. Eldridge',
        citation: '424 U.S. 319',
        year: 1976,
        holding: 'The fundamental requirement of due process is the opportunity to be heard "at a meaningful time and in a meaningful manner."',
      },
      {
        caseName: 'Turner v. Rogers',
        citation: '564 U.S. 431',
        year: 2011,
        holding: 'Before incarcerating a person for civil contempt, courts must provide notice, fair procedural safeguards, a hearing, and an express finding on ability to pay.',
      },
      {
        caseName: 'Bearden v. Georgia',
        citation: '461 U.S. 660',
        year: 1983,
        holding: 'A court may not automatically revoke probation and jail someone for failing to pay fines or restitution without holding a hearing and inquiring into whether nonpayment was willful.',
      },
      {
        caseName: 'Morrissey v. Brewer',
        citation: '408 U.S. 471',
        year: 1972,
        holding: 'Before revoking parole and returning a person to custody, due process requires written notice of alleged violations, disclosure of evidence, and an opportunity to be heard.',
      },
      {
        caseName: 'Argersinger v. Hamlin',
        citation: '407 U.S. 25',
        year: 1972,
        holding: 'Absent a knowing and intelligent waiver, no person may be imprisoned for any offense—misdemeanor or felony—unless represented by counsel at trial.',
      },
      {
        caseName: 'Alabama v. Shelton',
        citation: '535 U.S. 654',
        year: 2002,
        holding: 'Extends Argersinger to suspended jail sentences that could later result in actual incarceration.',
      },
      {
        caseName: 'Gerstein v. Pugh',
        citation: '420 U.S. 103',
        year: 1975,
        holding: 'Requires a fair and reliable judicial determination of probable cause as a condition for any significant pretrial restraint on liberty.',
      },
      {
        caseName: 'County of Riverside v. McLaughlin',
        citation: '500 U.S. 44',
        year: 1991,
        holding: 'Establishes that a judicial probable-cause hearing after a warrantless arrest must generally occur within 48 hours.',
      },
    ],
    draftingClause:
      'Pursuant to Amendments V, VI, and XIV of the United States Constitution, liberty is the norm and no incarceration, detention, or revocation of liberty may occur without written notice, a meaningful hearing before a neutral judicial officer, a prompt probable-cause determination, an inquiry into willfulness/ability to pay before any fine-based jailing, and counsel where jail or a suspended sentence is at stake. See Mullane v. Central Hanover Bank & Trust Co., 339 U.S. 306 (1950); Mathews v. Eldridge, 424 U.S. 319 (1976); Turner v. Rogers, 564 U.S. 431 (2011); Bearden v. Georgia, 461 U.S. 660 (1983); Morrissey v. Brewer, 408 U.S. 471 (1972); Argersinger v. Hamlin, 407 U.S. 25 (1972); Alabama v. Shelton, 535 U.S. 654 (2002); Gerstein v. Pugh, 420 U.S. 103 (1975); and County of Riverside v. McLaughlin, 500 U.S. 44 (1991).',
  },
];

export const DECLARATION_PRINCIPLES: DeclarationPrinciple[] = [
  {
    id: 'decl-equality',
    title: 'Self-Evident Equality & Unalienable Rights (1776)',
    excerpt:
      'We hold these truths to be self-evident, that all men are created equal, that they are endowed by their Creator with certain unalienable Rights, that among these are Life, Liberty and the pursuit of Happiness.',
    commonLawApplication:
      'Establishes the natural-rights baseline that fundamental rights pre-exist legislative statutes and administrative codes. Courts and governments serve to protect inherent rights rather than grant them as revocable privileges.',
    draftingClause:
      'Anchored in the founding principles of the Declaration of Independence (1776), recognizing inherent and unalienable rights to Life, Liberty, and the pursuit of Happiness, all claims and defenses herein invoke pre-existing substantive rights protected at common law.',
  },
  {
    id: 'decl-consent',
    title: 'Consent of the Governed & Securing Rights',
    excerpt:
      'That to secure these rights, Governments are instituted among Men, deriving their just powers from the consent of the governed.',
    commonLawApplication:
      'Under common-law constitutionalism, lawful authority must be traced to express constitutional delegation and accountable procedure—never arbitrary discretion or unilateral presumption.',
    draftingClause:
      'Pursuant to the founding doctrine of consent of the governed articulated in the Declaration of Independence (1776), official authority is strictly bounded by the U.S. Constitution, the applicable State Constitution, and verified record facts.',
  },
  {
    id: 'decl-redress',
    title: 'Duty to Redress Injury & Open Justice',
    excerpt:
      'Our repeated Petitions have been answered only by repeated injury... submitted to a candid world.',
    commonLawApplication:
      'Reflects the ancient common-law right to petition for redress of grievances, demand a factual record of alleged injuries, and obtain an impartial determination in open court.',
    draftingClause:
      'The undersigned submits this verified statement of facts on the open public record to seek lawful redress of injury and preserve complete appellate review.',
  },
];

export const BILL_OF_RIGHTS: BillOfRightsAmendment[] = [
  {
    number: 1,
    roman: 'I',
    title: 'First Amendment — Speech, Press, Assembly & Redress',
    text: 'Congress shall make no law respecting an establishment of religion, or prohibiting the free exercise thereof; or abridging the freedom of speech, or of the press; or the right of the people peaceably to assemble, and to petition the Government for a redress of grievances.',
    coreGuarantees: [
      'Free Exercise & Religious Liberty',
      'Freedom of Speech & Press',
      'Peaceable Assembly',
      'Right to Petition for Redress of Grievances',
    ],
    commonLawBasis:
      'Protects the ancient right of conscience, free public inquiry, and petitioning courts and public officials without retaliation or prior restraint.',
    proceduralApplication:
      'Use local procedural rules solely to file timely notices, motions, and petitions on the docket; statutory filing formats cannot suppress protected speech or petition rights.',
    draftingClause:
      'Pursuant to Amendment I to the United States Constitution (Bill of Rights), the right to speak freely, assemble peaceably, and petition this Court and public officers for redress of grievances is expressly preserved.',
  },
  {
    number: 2,
    roman: 'II',
    title: 'Second Amendment — Right to Keep and Bear Arms',
    text: 'A well regulated Militia, being necessary to the security of a free State, the right of the people to keep and bear Arms, shall not be infringed.',
    coreGuarantees: [
      'Individual Right to Keep and Bear Arms',
      'Self-Defense of Person & Household',
      'Protection Against Infringement',
    ],
    commonLawBasis:
      'Rooted in the common-law right of self-preservation and defense of home, family, and lawful liberty.',
    proceduralApplication:
      'State and county hearing timelines govern only how petitions and challenges are calendared and served—not the existence of the underlying constitutional right.',
    draftingClause:
      'Pursuant to Amendment II to the United States Constitution (Bill of Rights) and the corresponding State Constitution arms guarantee, the individual right to keep and bear arms for lawful self-defense shall not be infringed.',
  },
  {
    number: 3,
    roman: 'III',
    title: 'Third Amendment — Quartering of Soldiers',
    text: 'No Soldier shall, in time of peace be quartered in any house, without the consent of the Owner, nor in time of war, but in a manner to be prescribed by law.',
    coreGuarantees: [
      'Inviolability of the Home',
      'Consent of the Owner',
      'Domestic Privacy & Property Autonomy',
    ],
    commonLawBasis:
      'Reinforces the classic common-law doctrine that a person’s home is their castle—free from unconsented physical intrusion by state agents.',
    proceduralApplication:
      'Supports broader structural privacy and property-rights pleadings alongside the Fourth Amendment.',
    draftingClause:
      'Pursuant to Amendment III to the United States Constitution (Bill of Rights), the sanctity of the private dwelling and the requirement of owner consent remain inviolable.',
  },
  {
    number: 4,
    roman: 'IV',
    title: 'Fourth Amendment — Search, Seizure & Warrants',
    text: 'The right of the people to be secure in their persons, houses, papers, and effects, against unreasonable searches and seizures, shall not be violated, and no Warrants shall issue, but upon probable cause, supported by Oath or affirmation, and particularly describing the place to be searched, and the persons or things to be seized.',
    coreGuarantees: [
      'Security in Persons, Houses, Papers & Effects',
      'Probable Cause Requirement',
      'Oath or Affirmation & Particularity',
    ],
    commonLawBasis:
      'Rejects general warrants and writs of assistance; requires sworn factual particularity before any entry, search, or seizure.',
    proceduralApplication:
      'Invoke statutory motion-to-suppress and discovery procedures strictly as vehicles to challenge warrantless or overbroad seizures.',
    draftingClause:
      'Pursuant to Amendment IV to the United States Constitution (Bill of Rights), the undersigned asserts full security in person, house, papers, and effects, demanding sworn probable cause and particularized authority for any search or seizure.',
  },
  {
    number: 5,
    roman: 'V',
    title: 'Fifth Amendment — Due Process, Grand Jury & Just Compensation',
    text: 'No person shall be held to answer for a capital, or otherwise infamous crime, unless on a presentment or indictment of a Grand Jury, except in cases arising in the land or naval forces, or in the Militia, when in actual service in time of War or public danger; nor shall any person be subject for the same offence to be twice put in jeopardy of life or limb; nor shall be compelled in any criminal case to be a witness against himself, nor be deprived of life, liberty, or property, without due process of law; nor shall private property be taken for public use, without just compensation.',
    coreGuarantees: [
      'Due Process of Law',
      'Protection Against Self-Incrimination',
      'Double Jeopardy Bar',
      'Just Compensation for Private Property',
    ],
    commonLawBasis:
      'Direct descendant of Magna Carta’s "law of the land" guarantee: notice (Mullane), a meaningful opportunity to be heard before any deprivation or jail (Mathews, Turner, Bearden, Morrissey), and protection of vested private property.',
    proceduralApplication:
      'State procedural rules for notice, service of process, and response deadlines exist to operationalize—never curtail—Fifth Amendment due process before any loss of liberty, jail, or property.',
    draftingClause:
      'Pursuant to Amendment V to the United States Constitution (Bill of Rights), no deprivation of life, liberty, or property—and no incarceration or detention—may lawfully occur without proper written notice, a meaningful hearing before a neutral judge, and just compensation for any taking (Mullane v. Central Hanover, 339 U.S. 306; Mathews v. Eldridge, 424 U.S. 319; Turner v. Rogers, 564 U.S. 431; Bearden v. Georgia, 461 U.S. 660).',
  },
  {
    number: 6,
    roman: 'VI',
    title: 'Sixth Amendment — Face Your Accuser, Fair Trial & Counsel',
    text: 'In all criminal prosecutions, the accused shall enjoy the right to a speedy and public trial, by an impartial jury of the State and district wherein the crime shall have been committed, which district shall have been previously ascertained by law, and to be informed of the nature and cause of the accusation; to be confronted with the witnesses against him; to have compulsory process for obtaining witnesses in his favor, and to have the Assistance of Counsel for his defence.',
    coreGuarantees: [
      'Right to Face & Confront Your Accuser',
      'Speedy & Public Trial by Impartial Jury',
      'Notice of Nature & Cause of Accusation',
      'Right to Counsel Before Jail (Argersinger)',
    ],
    commonLawBasis:
      'Ensures transparent, fact-based adjudication by peers in the local community with face-to-face confrontation of accusing witnesses (Crawford v. Washington; Coy v. Iowa; Pointer v. Texas) rather than secret proceedings or unchallenged hearsay.',
    proceduralApplication:
      'County venue, witness-subpoena forms, and calendaring rules provide the procedural mechanism to enforce Sixth Amendment confrontation and counsel rights.',
    draftingClause:
      'Pursuant to Amendment VI to the United States Constitution (Bill of Rights), the undersigned demands clear written notice of the exact nature and cause of any claim or accusation, public proceedings, the right to face and cross-examine every accuser and witness in open court (Crawford v. Washington, 541 U.S. 36; Coy v. Iowa, 487 U.S. 1012; Pointer v. Texas, 380 U.S. 400), and counsel before any jail sentence (Argersinger v. Hamlin, 407 U.S. 25).',
  },
  {
    number: 7,
    roman: 'VII',
    title: 'Seventh Amendment — Trial by Jury in Common Law Suits',
    text: 'In Suits at common law, where the value in controversy shall exceed twenty dollars, the right of trial by jury shall be preserved, and no fact tried by a jury, shall be otherwise re-examined in any Court of the United States, than according to the rules of the common law.',
    coreGuarantees: [
      'Preservation of Common-Law Jury Trial',
      'Protection of Jury Fact-Finding',
      'Strict Common-Law Review Standard',
    ],
    commonLawBasis:
      'Explicitly incorporates the rules of the common law directly into the Bill of Rights as the safeguard of civil fact-finding against judicial overreach.',
    proceduralApplication:
      'Note: Check local state/federal procedural rules solely for timely written jury-demand filing deadlines so the constitutional right is never waived by omission.',
    draftingClause:
      'Pursuant to Amendment VII to the United States Constitution (Bill of Rights) and the State Constitution civil jury guarantee, trial by jury on all disputed questions of fact at common law is expressly demanded and NOT waived.',
  },
  {
    number: 8,
    roman: 'VIII',
    title: 'Eighth Amendment — Bail, Fines & Cruel or Unusual Punishments',
    text: 'Excessive bail shall not be required, nor excessive fines imposed, nor cruel and unusual punishments inflicted.',
    coreGuarantees: [
      'No Excessive Bail',
      'No Excessive Fines or Penalties',
      'Prohibition on Cruel & Unusual Punishments',
    ],
    commonLawBasis:
      'Derived from the English Bill of Rights (1689) and Magna Carta proportionality norms barring punitive forfeiture or oppressive assessments.',
    proceduralApplication:
      'Applies equally when challenging disproportionate administrative penalties, forfeitures, or liquidated penalty clauses via timely motion practice.',
    draftingClause:
      'Pursuant to Amendment VIII to the United States Constitution (Bill of Rights), any excessive bail, fine, civil forfeiture, or disproportionate penalty is constitutionally barred and formally objected to.',
  },
  {
    number: 9,
    roman: 'IX',
    title: 'Ninth Amendment — Unenumerated Rights Retained by the People',
    text: 'The enumeration in the Constitution, of certain rights, shall not be construed to deny or disparage others retained by the people.',
    coreGuarantees: [
      'Protection of Unenumerated Natural Rights',
      'Bar Against Restrictive Construction',
      'Popular Retention of Residual Liberty',
    ],
    commonLawBasis:
      'Confirms that the Bill of Rights is a floor, not a ceiling: customary common-law liberties (liberty of contract, family autonomy, freedom of movement, bodily integrity) remain retained by the people.',
    proceduralApplication:
      'Pair with state constitutional "retained rights" clauses (often Art. I § 30 or § 29) when statutes are silent or overreaching.',
    draftingClause:
      'Pursuant to Amendment IX to the United States Constitution (Bill of Rights), the enumeration of specific constitutional protections shall not be construed to deny or disparage other unenumerated common-law and natural rights retained by the people.',
  },
  {
    number: 10,
    roman: 'X',
    title: 'Tenth Amendment — Powers Reserved to the States & the People',
    text: 'The powers not delegated to the United States by the Constitution, nor prohibited by it to the States, are reserved to the States respectively, or to the people.',
    coreGuarantees: [
      'Limited & Enumerated Federal Powers',
      'State Constitutional Sovereignty',
      'Powers Reserved to the People',
    ],
    commonLawBasis:
      'Protects local self-governance and county-level accountability by confining every level of government to its expressly delegated constitutional sphere.',
    proceduralApplication:
      'Guides proper choice of venue between federal district court and state/county courts of general jurisdiction.',
    draftingClause:
      'Pursuant to Amendment X to the United States Constitution (Bill of Rights), all powers not expressly delegated by the Constitution remain reserved to the respective State and to the people.',
  },
];

export const COMMON_LAW_PRINCIPLES: CommonLawPrinciple[] = [
  {
    id: 'cl-remedy',
    maxim: 'Ubi jus, ibi remedium — Where there is a right, there is a remedy.',
    plainEnglish:
      'No lawful injury or violation of a vested right may be left without an enforceable remedy in an open court.',
    legalBasis: 'Classic Common Law & State "Open Courts / Certain Remedy" Constitutional Clauses',
    whenToInvoke:
      'When challenging dismissal motions, procedural technicalities used to block substantive claims, or agency inaction.',
  },
  {
    id: 'cl-due-process',
    maxim: 'Audi alteram partem — Hear the other side.',
    plainEnglish:
      'No decision affecting rights, liberty, or property is valid without proper notice and a fair chance to be heard before an impartial decision-maker.',
    legalBasis: 'Common Law Natural Justice · 5th & 14th Amendments · State Due Process Clauses',
    whenToInvoke:
      'Default judgments, ex parte orders, defective service of process, or agency notices lacking a hearing.',
  },
  {
    id: 'cl-good-faith',
    maxim: 'Pacta sunt servanda — Agreements made in good faith must be kept.',
    plainEnglish:
      'Voluntary contracts entered into by competent parties with full disclosure and mutual consideration create binding obligations.',
    legalBasis: 'Common Law of Contracts · U.S. Const. Art. I § 10 (Contracts Clause)',
    whenToInvoke:
      'Breach of contract, unilateral modification clauses, hidden adhesion waivers, and unconscionable liquidated penalties.',
  },
  {
    id: 'cl-onus',
    maxim: 'Ei incumbit probatio qui dicit — The burden of proof rests on the one who asserts.',
    plainEnglish:
      'The party asserting a claim, debt, jurisdiction, or obligation must prove it with admissible, sworn firsthand facts—not bare assertions or assumptions.',
    legalBasis: 'Common Law Evidence · Trial by Jury (Amendment VII)',
    whenToInvoke:
      'Debt collection defenses, unsupported administrative fines, or complaints relying on unverified allegations.',
  },
  {
    id: 'cl-equity',
    maxim: 'Equity regards substance rather than form.',
    plainEnglish:
      'Courts must look to the actual factual truth and fairness of a dispute rather than letting empty labels or form-over-substance traps destroy justice.',
    legalBasis: 'Common Law Equity Maxims',
    whenToInvoke:
      'Motions to vacate technical defaults, contract ambiguity audits, and equitable relief claims.',
  },
  {
    id: 'cl-waiver',
    maxim: 'A waiver of a constitutional right must be knowing, voluntary, and unambiguous.',
    plainEnglish:
      'Fundamental rights (such as trial by jury, due process, or access to court) are never presumed surrendered by silence or boilerplate fine print.',
    legalBasis: 'U.S. Bill of Rights · Common Law Non-Waiver Doctrine',
    whenToInvoke:
      'Disputing one-sided arbitration clauses, forced releases of future unknown claims, or fine-print jury waivers.',
  },
  {
    id: 'cl-no-harm',
    maxim: 'No harm, no crime — actual injury & corpus delicti required.',
    plainEnglish:
      'Courts require real, concrete injury-in-fact for standing and independent corroboration of actual harm or offense (corpus delicti) before penalizing someone on bare assertions.',
    legalBasis: 'TransUnion LLC v. Ramirez, 594 U.S. 413 (2021) · Spokeo, 578 U.S. 330 (2016) · Lujan, 504 U.S. 555 (1992) · Smith v. U.S., 348 U.S. 147 (1954)',
    whenToInvoke:
      'Moving to dismiss claims or charges lacking concrete injury, a damaged party, or corroborated physical/factual proof.',
  },
];

export interface RightsFirstDraftInput {
  stateName: string;
  stateCode: string;
  stateConstitutionTitle: string;
  stateRightsCitation: string;
  countyName: string;
  proceduralRulesName: string;
  selectedAmendments: number[];
  partyName?: string;
  counterparty?: string;
  factualSummary?: string;
  includeDeclaration?: boolean;
}

export function buildRightsFirstDocument(input: RightsFirstDraftInput): string {
  const today = new Date().toISOString().slice(0, 10);
  const pickedAmendments = BILL_OF_RIGHTS.filter((a) =>
    input.selectedAmendments.length > 0
      ? input.selectedAmendments.includes(a.number)
      : [1, 4, 5, 7, 9, 10].includes(a.number)
  );
  const party = input.partyName?.trim() || 'Rights Holder / Self-Represented Litigant';
  const opp = input.counterparty?.trim() || 'Respondent / Counterparty';
  const facts =
    input.factualSummary?.trim() ||
    '[State the specific, dated, firsthand factual events giving rise to this claim, notice, or defense using clear active verbs and objective quantities.]';

  const cleanStateName = input.stateName.trim().replace(/^state of\s+/i, '').replace(/\s+state$/i, '');
  const stateLabel = `${cleanStateName} State`;

  const lines: string[] = [
    `IN ${input.countyName.toUpperCase()}, ${stateLabel.toUpperCase()}`,
    `${party.toUpperCase()} v. ${opp.toUpperCase()}`,
    `DATE: ${today}`,
    ``,
    `NOTICE OF CONSTITUTIONAL RIGHTS, COMMON LAW RESERVATION & FACTUAL RECORD`,
    `(Procedural Filing Format Only: ${input.proceduralRulesName})`,
    ``,
    `SECTION 1. FOUNDING AUTHORITY — DECLARATION OF INDEPENDENCE (1776).`,
    `1.1 Pursuant to the self-evident truths affirmed in the Declaration of Independence (1776), all persons are endowed with unalienable rights—including Life, Liberty, and the pursuit of Happiness—and lawful governance exists solely to secure those rights by consent of the governed.`,
    ``,
    `SECTION 2. SUPREME FEDERAL AUTHORITY — U.S. BILL OF RIGHTS.`,
    ...pickedAmendments.map(
      (am, i) => `2.${i + 1} (${am.roman}) ${am.draftingClause}`
    ),
    ``,
    `SECTION 3. STATE CONSTITUTIONAL CHARTER & COUNTY VENUE.`,
    `3.1 This matter is situated in ${input.countyName}, ${stateLabel}, under the authority of the ${input.stateConstitutionTitle}, specifically ${input.stateRightsCitation}. All protections enumerated therein apply independently and cumulatively with the U.S. Bill of Rights.`,
    ``,
    `SECTION 4. SUBSTANTIVE COMMON LAW FOUNDATION.`,
    `4.1 All substantive claims, defenses, remedies, property interests, and contractual obligations herein proceed under the Common Law: no right without a remedy (ubi jus, ibi remedium); no judgment without notice and fair hearing (audi alteram partem); strict proof by sworn firsthand fact; and explicit non-waiver of fundamental rights.`,
    `4.2 Statutory and local court rules (${input.proceduralRulesName}) are invoked strictly for procedural mechanics (captioning, service of process, calendaring, and filing deadlines) and shall not be construed to abridge, diminish, or supersede any right guaranteed by the Declaration of Independence, U.S. Bill of Rights, or ${input.stateConstitutionTitle}.`,
    ``,
    `SECTION 5. CONFRONTATION, CONCRETE HARM & PRE-INCARCERATION DUE PROCESS (CASE LAW).`,
    `5.1 Right to Face Your Accuser: ${CORE_LIBERTY_GUARDS[0].draftingClause}`,
    `5.2 No Harm, No Crime (Concrete Injury & Corpus Delicti): ${CORE_LIBERTY_GUARDS[1].draftingClause}`,
    `5.3 Notice, Hearing & Counsel Before Jail: ${CORE_LIBERTY_GUARDS[2].draftingClause}`,
    ``,
    `SECTION 6. STATEMENT OF VERIFIED FACTS.`,
    `6.1 ${facts}`,
    ``,
    `SECTION 7. RESERVATION OF RIGHTS & DEMAND FOR REDRESS.`,
    `7.1 ${party} expressly reserves all rights at common law, in equity, under the U.S. Bill of Rights, and under ${input.stateRightsCitation}. Trial by jury on all disputed issues of fact is demanded and NOT waived.`,
    ``,
    `VERIFICATION UNDER PENALTY OF PERJURY (28 U.S.C. § 1746 / State Equivalent):`,
    `I declare under penalty of perjury under the laws of ${stateLabel} and the United States of America that the foregoing statement of facts is true and correct.`,
    ``,
    `Signed on ${today} in ${input.countyName}, ${stateLabel}.`,
    `____________________________________________`,
    `${party}`,
  ];

  return lines.join('\n');
}
