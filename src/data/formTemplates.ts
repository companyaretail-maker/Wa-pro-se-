export interface TemplateBlank {
  id: string;
  label: string;
  placeholder: string;
  defaultValue?: string;
  type?: 'text' | 'number' | 'date' | 'textarea' | 'select';
  options?: string[];
  helperText?: string;
}

export interface FormTemplateSection {
  heading: string;
  content: string; // Text containing placeholder tokens like {{blank_id}} or instructions
  blanks: TemplateBlank[];
}

export interface FormTemplate {
  id: string;
  code: string;
  title: string;
  court: 'District Court' | 'Superior Court' | 'Both';
  category: 'Civil' | 'Family Law' | 'Small Claims' | 'Eviction' | 'General';
  rcwCodes: string[];
  description: string;
  defaultActionType: 'civil' | 'marriage' | 'parentage' | 'other';
  defaultPetitionerLabel: string;
  defaultRespondentLabel: string;
  sections: FormTemplateSection[];
}

export const FORM_TEMPLATES: FormTemplate[] = [
  {
    id: 'cr-4-summons',
    code: 'CR 4.0100',
    title: 'Civil Summons (20-Day Notice)',
    court: 'Both',
    category: 'Civil',
    rcwCodes: ['RCW 4.28.080', 'CR 4', 'CRLJ 4'],
    description: 'Official notice to defendant of lawsuit commenced against them. Demands formal written answer within 20 days (or 60 days if served out-of-state).',
    defaultActionType: 'civil',
    defaultPetitionerLabel: 'Plaintiff',
    defaultRespondentLabel: 'Defendant',
    sections: [
      {
        heading: 'TO THE DEFENDANT(S)',
        content: 'A lawsuit has been started against you in the above-entitled Court by Plaintiff. Plaintiff\'s claims are stated in the written Complaint, a copy of which is served upon you with this Summons.',
        blanks: [
          {
            id: 'defendant_address',
            label: 'Defendant Known Service Address',
            placeholder: 'e.g. 1234 Main St, Apt 2B, Seattle, WA 98101',
            type: 'text',
            helperText: 'Physical location where summons is served under CR 4(e)',
          },
        ],
      },
      {
        heading: 'MANDATORY 20-DAY RESPONSE DEADLINE',
        content: 'In order to defend against this lawsuit, you must respond to the Complaint by stating your defense in writing, and by serving a copy upon the person signing this Summons within {{response_days}} days after the service of this Summons, excluding the day of service, or a default judgment may be entered against you without notice.',
        blanks: [
          {
            id: 'response_days',
            label: 'Statutory Response Window (Days)',
            placeholder: '20',
            defaultValue: '20',
            type: 'select',
            options: ['20 (Served within Washington State under CR 4)', '60 (Served outside Washington State under RCW 4.28.180)'],
            helperText: 'CR 4(a)(2) grants 20 days for in-state service; RCW 4.28.180 grants 60 days out-of-state',
          },
        ],
      },
      {
        heading: 'NATURE OF CLAIMS & MONETARY RELIEF SOUGHT',
        content: 'This action involves claims for {{claim_summary}} in the principal sum of ${{claim_amount}}, together with statutory interest, filing costs, and lawful disbursements under Title 4 RCW.',
        blanks: [
          {
            id: 'claim_summary',
            label: 'Summary of Claim / Cause of Action',
            placeholder: 'e.g. Breach of written contract for unperformed services / Property damage from water leak',
            type: 'text',
            helperText: 'Brief statement of claim nature under CR 8(a)',
          },
          {
            id: 'claim_amount',
            label: 'Total Damages Claim Amount ($)',
            placeholder: '12,500.00',
            defaultValue: '10,000.00',
            type: 'text',
            helperText: 'District Court cap is $100,000 under RCW 3.66.020',
          },
        ],
      },
      {
        heading: 'PLAINTIFF PRO SE SERVICE ADDRESS',
        content: 'You may serve your response by personal delivery, mail, or electronic means to Plaintiff\'s designated service address stated below:',
        blanks: [
          {
            id: 'plaintiff_service_address',
            label: 'Plaintiff Contact / Service Address',
            placeholder: 'Street Address, City, WA Zip Code, and Phone Number',
            type: 'text',
            helperText: 'Under CR 4(a)(1), the summons must state plaintiff\'s street address',
          },
          {
            id: 'plaintiff_email',
            label: 'Plaintiff Email for GR 30 Electronic Service',
            placeholder: 'plaintiff@example.com',
            type: 'text',
            helperText: 'Optional email for consented electronic service under GR 30',
          },
        ],
      },
    ],
  },
  {
    id: 'cr-7-complaint',
    code: 'CR 7.0100',
    title: 'Verified Civil Complaint & Statement of Claim',
    court: 'Both',
    category: 'Civil',
    rcwCodes: ['RCW 3.66.020', 'RCW 4.16', 'CR 7', 'CR 8'],
    description: 'Initial pleading stating jurisdiction, factual grounds, causes of action, and specific monetary damages requested from the Court.',
    defaultActionType: 'civil',
    defaultPetitionerLabel: 'Plaintiff',
    defaultRespondentLabel: 'Defendant',
    sections: [
      {
        heading: 'I. PARTIES & JURISDICTION',
        content: '1. Plaintiff is an individual residing in {{plaintiff_county}} County, Washington.\n2. Defendant is an individual or business entity residing or doing business in {{defendant_county}} County, Washington.\n3. The events, occurrences, and breaches giving rise to this lawsuit took place within this County, conferring proper jurisdiction and venue under RCW 4.12.020.',
        blanks: [
          {
            id: 'plaintiff_county',
            label: 'Plaintiff County of Residence',
            placeholder: 'e.g. King County',
            defaultValue: 'King County',
            type: 'text',
          },
          {
            id: 'defendant_county',
            label: 'Defendant County of Residence',
            placeholder: 'e.g. King County',
            defaultValue: 'King County',
            type: 'text',
          },
        ],
      },
      {
        heading: 'II. STATEMENT OF FACTS',
        content: '4. On or about {{incident_date}}, Plaintiff and Defendant entered into an agreement or relationship wherein {{factual_basis}}.\n5. Defendant failed, refused, or neglected to perform the obligations required, causing direct monetary loss to Plaintiff on {{breach_date}}.',
        blanks: [
          {
            id: 'incident_date',
            label: 'Date of Agreement or Incident',
            placeholder: 'YYYY-MM-DD',
            type: 'date',
          },
          {
            id: 'factual_basis',
            label: 'Factual Background of Transaction or Incident',
            placeholder: 'Describe the contract, sale, debt, or incident that occurred...',
            type: 'textarea',
          },
          {
            id: 'breach_date',
            label: 'Date of Default or Damage',
            placeholder: 'YYYY-MM-DD',
            type: 'date',
          },
        ],
      },
      {
        heading: 'III. CAUSES OF ACTION & DAMAGES',
        content: '6. Defendant\'s conduct constitutes {{cause_of_action_name}} under Washington law.\n7. As a direct and proximate result, Plaintiff has suffered actual economic damages in the principal sum of ${{damages_amount}}.\n8. This action is timely filed within the applicable statute of limitations under RCW 4.16.',
        blanks: [
          {
            id: 'cause_of_action_name',
            label: 'Primary Legal Cause of Action',
            placeholder: 'e.g. Breach of Written Contract (RCW 4.16.040) / Unjust Enrichment / Conversion',
            defaultValue: 'Breach of Written Contract (RCW 4.16.040)',
            type: 'text',
          },
          {
            id: 'damages_amount',
            label: 'Total Damages Claimed ($)',
            placeholder: '15,000.00',
            defaultValue: '12,500.00',
            type: 'text',
          },
        ],
      },
      {
        heading: 'IV. PRAYER FOR RELIEF',
        content: 'WHEREFORE, Plaintiff respectfully prays that this Court enter judgment against Defendant as follows:\n(a) Actual economic damages in the sum of ${{damages_amount}};\n(b) Pre-judgment and post-judgment interest at the maximum statutory rate under RCW 19.52.020;\n(c) Statutory filing fees, service costs, and allowable court disbursements under RCW 4.84.010;\n(d) For such other and further relief as the Court deems just and equitable.',
        blanks: [],
      },
    ],
  },
  {
    id: 'cr-12-answer',
    code: 'CR 12.0100',
    title: 'Answer & Affirmative Defenses',
    court: 'Both',
    category: 'Civil',
    rcwCodes: ['CR 8(c)', 'CR 12', 'RCW 4.16'],
    description: 'Defendant\'s formal written answer responding to each numbered allegation, asserting affirmative defenses (Statute of Limitations, Accord & Satisfaction), and counterclaims.',
    defaultActionType: 'civil',
    defaultPetitionerLabel: 'Plaintiff',
    defaultRespondentLabel: 'Defendant',
    sections: [
      {
        heading: 'I. RESPONSE TO COMPLAINT ALLEGATIONS',
        content: '1. Defendant ADMITS the allegations of Paragraphs: {{admitted_paragraphs}}.\n2. Defendant DENIES the allegations of Paragraphs: {{denied_paragraphs}}.\n3. Defendant lacks sufficient knowledge or information to form a belief as to the truth of Paragraphs: {{lacks_knowledge_paragraphs}}, and on that basis denies the same.',
        blanks: [
          {
            id: 'admitted_paragraphs',
            label: 'Admitted Paragraph Numbers',
            placeholder: 'e.g. 1, 2',
            defaultValue: '1, 2',
            type: 'text',
          },
          {
            id: 'denied_paragraphs',
            label: 'Denied Paragraph Numbers',
            placeholder: 'e.g. 4, 5, 6, 7',
            defaultValue: '4, 5, 6, 7',
            type: 'text',
          },
          {
            id: 'lacks_knowledge_paragraphs',
            label: 'Lacks Sufficient Knowledge Paragraphs',
            placeholder: 'e.g. 3, 8',
            defaultValue: '3',
            type: 'text',
          },
        ],
      },
      {
        heading: 'II. AFFIRMATIVE DEFENSES (CR 8(c))',
        content: 'Defendant asserts the following statutory affirmative defenses bars or reduces Plaintiff\'s claims:\n{{affirmative_defense_selection}}\nFactual basis for affirmative defenses: {{affirmative_defense_facts}}',
        blanks: [
          {
            id: 'affirmative_defense_selection',
            label: 'Selected Affirmative Defenses',
            placeholder: 'Select primary defense',
            defaultValue: 'Statute of Limitations (RCW 4.16) - Claims barred by expiration of statutory filing period.',
            type: 'select',
            options: [
              'Statute of Limitations (RCW 4.16) - Claims barred by expiration of statutory filing period.',
              'Accord and Satisfaction - Parties resolved and discharged dispute via prior payment/settlement.',
              'Failure to State a Claim (CR 12(b)(6)) - Complaint fails to set forth actionable legal grounds.',
              'Failure to Mitigate Damages - Plaintiff unreasonably failed to avoid unnecessary economic losses.',
              'Payment and Full Discharge - Obligation was previously satisfied in full.',
            ],
          },
          {
            id: 'affirmative_defense_facts',
            label: 'Factual Grounds for Affirmative Defense',
            placeholder: 'Explain specifically why the affirmative defense applies to Plaintiff\'s claim...',
            type: 'textarea',
          },
        ],
      },
      {
        heading: 'III. PRAYER FOR DISMISSAL',
        content: 'WHEREFORE, Defendant requests that Plaintiff take nothing by way of Complaint, that this action be dismissed with prejudice, and that Defendant be awarded statutory costs under RCW 4.84.010.',
        blanks: [],
      },
    ],
  },
  {
    id: 'fl-div-201',
    code: 'FL Divorce 201',
    title: 'Petition for Divorce (Dissolution of Marriage)',
    court: 'Superior Court',
    category: 'Family Law',
    rcwCodes: ['Title 26 RCW', 'RCW 26.09.020', 'RCW 26.09.030'],
    description: 'Mandatory petition initiating dissolution of marriage. Requires 90-day cooling off period under RCW 26.09.030 prior to final decree entry.',
    defaultActionType: 'marriage',
    defaultPetitionerLabel: 'Petitioner',
    defaultRespondentLabel: 'Respondent',
    sections: [
      {
        heading: '1. MARRIAGE JURISDICTION & DATES',
        content: 'Petitioner and Respondent were married on {{marriage_date}} at {{marriage_city_state}} and separated on {{separation_date}}.\nThe marriage is irretrievably broken under RCW 26.09.020.',
        blanks: [
          {
            id: 'marriage_date',
            label: 'Date of Marriage',
            placeholder: 'YYYY-MM-DD',
            type: 'date',
          },
          {
            id: 'marriage_city_state',
            label: 'City & State of Marriage',
            placeholder: 'e.g. Seattle, WA',
            type: 'text',
          },
          {
            id: 'separation_date',
            label: 'Date of Physical Separation',
            placeholder: 'YYYY-MM-DD',
            type: 'date',
          },
        ],
      },
      {
        heading: '2. MINOR CHILDREN OF THE MARRIAGE',
        content: 'The parties have {{minor_children_count}} dependent child(ren) born of or adopted during this marriage:\n{{children_details}}\nWashington State has exclusive Home State jurisdiction under the UCCJEA (RCW 26.27).',
        blanks: [
          {
            id: 'minor_children_count',
            label: 'Number of Minor Children',
            placeholder: 'e.g. 2',
            defaultValue: '1',
            type: 'select',
            options: ['0 (No minor children)', '1', '2', '3', '4+'],
          },
          {
            id: 'children_details',
            label: 'Child(ren) Initials / Ages (Protect full DOB under GR 22)',
            placeholder: 'e.g. Child 1: Initials J.D., Age 8; Child 2: Initials M.D., Age 5',
            type: 'textarea',
          },
        ],
      },
      {
        heading: '3. PROPERTY & DEBT DIVISION (RCW 26.09.080)',
        content: 'Petitioner requests that the Court make a fair and equitable division of all community and separate property and liabilities as follows:\n{{property_division_summary}}',
        blanks: [
          {
            id: 'property_division_summary',
            label: 'Proposed Division of Real Property, Vehicles & Debts',
            placeholder: 'Describe proposed division of family home, vehicles, retirement accounts, and credit card liabilities...',
            type: 'textarea',
          },
        ],
      },
      {
        heading: '4. SPOUSAL MAINTENANCE / ALIMONY (RCW 26.09.090)',
        content: 'Spousal maintenance request: {{spousal_maintenance_request}}',
        blanks: [
          {
            id: 'spousal_maintenance_request',
            label: 'Spousal Maintenance Proposal',
            placeholder: 'Select proposal',
            defaultValue: 'No spousal maintenance requested by either party.',
            type: 'select',
            options: [
              'No spousal maintenance requested by either party.',
              'Petitioner requests spousal maintenance from Respondent based on need and ability to pay.',
              'Respondent should be barred from requesting spousal maintenance.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'fl-parenting-140',
    code: 'FL All Family 140',
    title: 'Proposed Parenting Plan (50/50 Custody)',
    court: 'Superior Court',
    category: 'Family Law',
    rcwCodes: ['RCW 26.09.181', 'RCW 26.09.187', 'RCW 26.19.075'],
    description: 'Equal 50/50 physical custody schedule (2-2-3, 2-2-5-5, or alternating weeks), joint legal decision-making authority, and alternate-year holiday matrix.',
    defaultActionType: 'parentage',
    defaultPetitionerLabel: 'Parent A (Petitioner)',
    defaultRespondentLabel: 'Parent B (Respondent)',
    sections: [
      {
        heading: '1. RESIDENTIAL SCHEDULE (50/50 EQUAL OVERNIGHT DIVISION)',
        content: 'The children shall reside with Parent A and Parent B on an equal 50/50 shared residential rotation as follows: {{custody_rotation_model}}.\nExchange Location & Time: {{exchange_details}}.',
        blanks: [
          {
            id: 'custody_rotation_model',
            label: '50/50 Residential Rotation Model',
            placeholder: 'Select schedule rotation',
            defaultValue: '2-2-3 Schedule: Parent A Mon/Tue, Parent B Wed/Thu, alternating Fri-Sun weekend.',
            type: 'select',
            options: [
              '2-2-3 Schedule: Parent A Mon/Tue, Parent B Wed/Thu, alternating Fri-Sun weekend.',
              '2-2-5-5 Schedule: Parent A fixed Mon/Tue, Parent B fixed Wed/Thu, alternating 5-day weekends.',
              'Alternating Weeks: Week on / Week off with Friday after-school exchange.',
            ],
          },
          {
            id: 'exchange_details',
            label: 'Exchange Time & Neutral Location',
            placeholder: 'e.g. School drop-off/pick-up, or local library parking lot at 5:00 PM',
            defaultValue: 'School drop-off / pick-up; or neutral public location at 5:00 PM on non-school days.',
            type: 'text',
          },
        ],
      },
      {
        heading: '2. JOINT MAJOR DECISION-MAKING (RCW 26.09.187)',
        content: 'Major decisions regarding the children\'s education, non-emergency healthcare, and religious upbringing shall be JOINT (both parents must agree).\nDispute Resolution: In the event of an impasse, parents agree to consult {{dispute_resolution_method}} before filing court motions.',
        blanks: [
          {
            id: 'dispute_resolution_method',
            label: 'Dispute Resolution / Mediation Mechanism',
            placeholder: 'e.g. Family Law Mediation at King County DRC / Joint Parent Coordinator',
            defaultValue: 'Court-approved professional Family Law Mediator with costs shared 50/50.',
            type: 'text',
          },
        ],
      },
      {
        heading: '3. ALTERNATE-YEAR HOLIDAY SCHEDULE',
        content: 'Thanksgiving: Even years with Parent A; Odd years with Parent B.\nWinter Break Part 1 (Christmas Eve/Day): Even years Parent B; Odd years Parent A.\nWinter Break Part 2 (New Year\'s): Even years Parent A; Odd years Parent B.\nSummer Vacation: Each parent is entitled to {{summer_vacation_weeks}} consecutive uninterrupted weeks during summer break upon 30 days written notice.',
        blanks: [
          {
            id: 'summer_vacation_weeks',
            label: 'Summer Vacation Block (Weeks per Parent)',
            placeholder: '2',
            defaultValue: '2',
            type: 'select',
            options: ['2 weeks', '3 weeks', '4 weeks'],
          },
        ],
      },
    ],
  },
  {
    id: 'fl-fin-130',
    code: 'FL All Family 130',
    title: 'Sworn Financial Declaration',
    court: 'Superior Court',
    category: 'Family Law',
    rcwCodes: ['Title 26 RCW', 'RCW 26.19', 'LFLR 10'],
    description: 'Mandatory sworn financial disclosure of income, payroll deductions, living expenses, and debts under local court rules for child support and maintenance.',
    defaultActionType: 'marriage',
    defaultPetitionerLabel: 'Petitioner',
    defaultRespondentLabel: 'Respondent',
    sections: [
      {
        heading: '1. MONTHLY GROSS INCOME',
        content: 'Monthly Gross Wages / Salary: ${{gross_monthly_income}}\nOther Income (Overtime, Bonuses, Interest, Rental): ${{other_monthly_income}}\nEmployer Name & Occupation: {{employer_occupation}}.',
        blanks: [
          {
            id: 'gross_monthly_income',
            label: 'Monthly Gross Income ($)',
            placeholder: '5,500.00',
            defaultValue: '5,000.00',
            type: 'text',
          },
          {
            id: 'other_monthly_income',
            label: 'Other Monthly Income ($)',
            placeholder: '0.00',
            defaultValue: '0.00',
            type: 'text',
          },
          {
            id: 'employer_occupation',
            label: 'Employer Name & Job Title',
            placeholder: 'e.g. Boeing - Machinist / Freelance Consultant',
            type: 'text',
          },
        ],
      },
      {
        heading: '2. MANDATORY DEDUCTIONS (WSCSS)',
        content: 'Federal Income Tax: ${{fed_tax_monthly}}\nFICA / Medicare / Social Security: ${{fica_monthly}}\nMandatory Pension / Union Dues: ${{pension_monthly}}\nHealth Insurance for Children: ${{child_health_ins_monthly}}.',
        blanks: [
          {
            id: 'fed_tax_monthly',
            label: 'Federal Income Tax Withholding ($)',
            placeholder: '650.00',
            defaultValue: '600.00',
            type: 'text',
          },
          {
            id: 'fica_monthly',
            label: 'FICA / Social Security ($)',
            placeholder: '382.50',
            defaultValue: '382.50',
            type: 'text',
          },
          {
            id: 'pension_monthly',
            label: 'Union / Mandatory Retirement ($)',
            placeholder: '150.00',
            defaultValue: '0.00',
            type: 'text',
          },
          {
            id: 'child_health_ins_monthly',
            label: 'Children Health Insurance Premium ($)',
            placeholder: '220.00',
            defaultValue: '180.00',
            type: 'text',
          },
        ],
      },
      {
        heading: '3. MONTHLY LIVING EXPENSES',
        content: 'Rent or Mortgage: ${{housing_monthly}}\nUtilities (Water, Power, Heat, Internet): ${{utilities_monthly}}\nFood & Household Supplies: ${{food_monthly}}\nTransportation (Loan, Gas, Insurance): ${{transport_monthly}}.',
        blanks: [
          {
            id: 'housing_monthly',
            label: 'Rent or Mortgage Payment ($)',
            placeholder: '1,850.00',
            defaultValue: '1,800.00',
            type: 'text',
          },
          {
            id: 'utilities_monthly',
            label: 'Monthly Utilities ($)',
            placeholder: '350.00',
            defaultValue: '300.00',
            type: 'text',
          },
          {
            id: 'food_monthly',
            label: 'Food & Groceries ($)',
            placeholder: '600.00',
            defaultValue: '550.00',
            type: 'text',
          },
          {
            id: 'transport_monthly',
            label: 'Transportation & Vehicle ($)',
            placeholder: '450.00',
            defaultValue: '400.00',
            type: 'text',
          },
        ],
      },
    ],
  },
  {
    id: 'gr-34-waiver',
    code: 'WPF GR 34.0100',
    title: 'Motion & Declaration for Waiver of Filing Fees',
    court: 'Both',
    category: 'General',
    rcwCodes: ['GR 34', 'RCW 36.18.022'],
    description: 'Mandatory Washington General Rule 34 motion requesting $0 court filing fees based on receipt of need-based public assistance or income at or below 125% of the federal poverty guidelines.',
    defaultActionType: 'civil',
    defaultPetitionerLabel: 'Moving Party (Plaintiff/Petitioner)',
    defaultRespondentLabel: 'Non-Moving Party',
    sections: [
      {
        heading: '1. BASIS FOR WAIVER REQUEST (GR 34)',
        content: 'I am the moving party in this action. I ask the court to waive my civil court filing fees, surcharges, and statutory presentation costs because:\n{{qualification_basis}}.',
        blanks: [
          {
            id: 'qualification_basis',
            label: 'Statutory Eligibility Grounds',
            placeholder: 'Select qualification basis',
            defaultValue: 'I receive public assistance from a need-based government assistance program (SNAP, TANF, SSI, Medicaid).',
            type: 'select',
            options: [
              'I receive public assistance from a need-based government assistance program (SNAP, TANF, SSI, Medicaid).',
              'My household income is at or below 125% of the federal poverty guideline.',
              'I have recurring basic living expenses that leave me unable to pay filing fees without hardship.',
            ],
          },
        ],
      },
      {
        heading: '2. PUBLIC ASSISTANCE BENEFITS',
        content: 'I receive the following public assistance program benefits:\n{{public_benefits_list}}.',
        blanks: [
          {
            id: 'public_benefits_list',
            label: 'Public Assistance Programs Received',
            placeholder: 'e.g. Washington Apple Health (Medicaid), Basic Food (SNAP), SSI ($914/mo)',
            defaultValue: 'Washington Apple Health (Medicaid) & Basic Food (SNAP)',
            type: 'text',
          },
        ],
      },
      {
        heading: '3. HOUSEHOLD SIZE & INCOME',
        content: 'Total number of dependents in household: {{household_size}}.\nTotal monthly net household income from all sources: ${{net_monthly_income}}.',
        blanks: [
          {
            id: 'household_size',
            label: 'Household Size (Number of Persons)',
            placeholder: 'e.g. 2',
            defaultValue: '2',
            type: 'text',
          },
          {
            id: 'net_monthly_income',
            label: 'Total Net Monthly Household Income ($)',
            placeholder: '1,450.00',
            defaultValue: '1,200.00',
            type: 'text',
          },
        ],
      },
    ],
  },
  {
    id: 'cr-5-service',
    code: 'CR 5.0100 / FL 141',
    title: 'Certificate & Proof of Service',
    court: 'Both',
    category: 'General',
    rcwCodes: ['CR 4', 'CR 5', 'GR 30', 'RCW 9A.72.085'],
    description: 'Sworn affidavit of process server or adult non-party certifying date, time, address, and method of delivering pleadings to opposing party.',
    defaultActionType: 'civil',
    defaultPetitionerLabel: 'Plaintiff / Petitioner',
    defaultRespondentLabel: 'Defendant / Respondent',
    sections: [
      {
        heading: '1. SERVER QUALIFICATIONS (ADULT NON-PARTY)',
        content: 'I, {{server_full_name}}, certify that I am a citizen of the United States, over the age of 18 years, and NOT a party to this action. I am competent to be a witness under RCW 5.60.',
        blanks: [
          {
            id: 'server_full_name',
            label: 'Server Full Legal Name',
            placeholder: 'Full legal name of adult who served',
            defaultValue: 'Robert Alan Vance',
            type: 'text',
          },
        ],
      },
      {
        heading: '2. DETAILS OF SERVICE',
        content: 'On {{service_date}} at {{service_time}}, I served {{person_served_name}} at the following location:\nAddress: {{service_address}}\nManner of Service: {{manner_of_service}}.',
        blanks: [
          {
            id: 'service_date',
            label: 'Date Service Accomplished',
            placeholder: 'YYYY-MM-DD',
            type: 'date',
          },
          {
            id: 'service_time',
            label: 'Time of Service',
            placeholder: 'e.g. 2:45 PM',
            defaultValue: '2:15 PM',
            type: 'text',
          },
          {
            id: 'person_served_name',
            label: 'Name of Person Served',
            placeholder: 'Name of party or resident of suitable age',
            type: 'text',
          },
          {
            id: 'service_address',
            label: 'Physical Address or Email Where Served',
            placeholder: 'Street Address, City, State, Zip',
            type: 'text',
          },
          {
            id: 'manner_of_service',
            label: 'Manner / Method of Service',
            placeholder: 'Select manner of service',
            defaultValue: 'Personal In-Hand Delivery to Defendant/Respondent in person under CR 4(e).',
            type: 'select',
            options: [
              'Personal In-Hand Delivery to Defendant/Respondent in person under CR 4(e).',
              'Substituted Service at defendant\'s usual abode with person of suitable age under CR 4(d)(2).',
              'First-Class US Mail, postage prepaid with return receipt requested under CR 5(b)(1).',
              'Electronic Service via County E-Filing System / agreed email under GR 30.',
            ],
          },
        ],
      },
      {
        heading: '3. DOCUMENTS SERVED',
        content: 'Documents served in this transaction:\n{{documents_served_list}}',
        blanks: [
          {
            id: 'documents_served_list',
            label: 'List of Pleadings and Documents Served',
            placeholder: 'e.g. Civil Summons, Verified Complaint, Order to Show Cause',
            defaultValue: 'Civil Summons, Verified Complaint, Case Information Sheet',
            type: 'textarea',
          },
        ],
      },
    ],
  },
  {
    id: 'wpf-gr-14',
    code: 'WPF GR 14.0100',
    title: 'Washington Court Pleading Declaration (GR 14)',
    court: 'Both',
    category: 'General',
    rcwCodes: ['RCW 9A.72.085', 'GR 14', 'CR 10'],
    description: 'Universal Washington GR 14 court pleading declaration. Conforms to Washington State court format (3-inch top margin for clerk stamp, double spaced, standard caption and perjury certification under RCW 9A.72.085).',
    defaultActionType: 'other',
    defaultPetitionerLabel: 'Plaintiff / Petitioner',
    defaultRespondentLabel: 'Defendant / Respondent',
    sections: [
      {
        heading: '1. PERSONAL KNOWLEDGE (ER 602)',
        content: 'I, {{declarant_full_name}}, make this declaration based upon my own personal knowledge. I am competent to testify to the matters stated herein.',
        blanks: [
          {
            id: 'declarant_full_name',
            label: 'Declarant Name',
            placeholder: 'Full legal name',
            type: 'text',
          },
        ],
      },
      {
        heading: '2. FACTUAL STATEMENTS',
        content: '{{factual_body_text}}',
        blanks: [
          {
            id: 'factual_body_text',
            label: 'Factual Chronology / Statements (Numbered paragraphs)',
            placeholder: '1. On [Date], I observed...\n2. On [Date], the opposing party stated...\n3. The financial records show...',
            type: 'textarea',
          },
        ],
      },
    ],
  },
  {
    id: 'ralj-notice-of-appeal',
    code: 'RALJ 2.4',
    title: 'Notice of Appeal to Superior Court (RALJ)',
    court: 'District Court',
    category: 'General',
    rcwCodes: ['RALJ 2.1', 'RALJ 2.4', 'RALJ 2.6', 'RCW 3.02.020', 'RCW 3.66.020'],
    description: 'Official notice appealing a final judgment, order, or conviction of a court of limited jurisdiction (District or Municipal Court) to the Washington Superior Court under Rules for Appeal of Decisions of Courts of Limited Jurisdiction (RALJ). Must be filed within 30 days of judgment entry.',
    defaultActionType: 'civil',
    defaultPetitionerLabel: 'Appellant / Plaintiff',
    defaultRespondentLabel: 'Appellee / Defendant',
    sections: [
      {
        heading: 'I. NOTICE OF APPEAL FILED UNDER RALJ 2.1 & 2.4',
        content: 'COMES NOW the Appellant, {{appellant_name}}, pro se, and hereby gives formal Notice of Appeal to the Superior Court of the State of Washington for {{county_name}} County from the final judgment, order, or ruling entered in the {{court_of_limited_jurisdiction_name}} on {{date_of_judgment}}, entitled "{{title_of_judgment_or_order}}", rendered by the Honorable {{trial_judge_name}}.',
        blanks: [
          {
            id: 'appellant_name',
            label: 'Appellant Full Legal Name',
            placeholder: 'e.g. John Doe',
            type: 'text',
            helperText: 'Party bringing the appeal (Appellant)',
          },
          {
            id: 'county_name',
            label: 'County of Superior Court',
            placeholder: 'e.g. King County',
            defaultValue: 'King County',
            type: 'text',
          },
          {
            id: 'court_of_limited_jurisdiction_name',
            label: 'Lower Trial Court Name & Division',
            placeholder: 'e.g. King County District Court, Seattle Division',
            defaultValue: 'District Court',
            type: 'text',
          },
          {
            id: 'date_of_judgment',
            label: 'Date Judgment / Order Entered',
            placeholder: 'YYYY-MM-DD',
            type: 'date',
            helperText: 'RALJ 2.4(a): Must be within 30 days of entry of final order',
          },
          {
            id: 'title_of_judgment_or_order',
            label: 'Exact Title of Judgment / Order Appealed From',
            placeholder: 'e.g. Final Judgment of Eviction / Civil Money Judgment',
            defaultValue: 'Final Judgment and Order',
            type: 'text',
          },
          {
            id: 'trial_judge_name',
            label: 'Name of Presiding Judge or Commissioner',
            placeholder: 'e.g. Judge Jane Smith',
            type: 'text',
          },
        ],
      },
      {
        heading: 'II. STATEMENT OF ERRORS ASSIGNED (RALJ 2.4(c))',
        content: 'Appellant assigns the following errors of law and procedural defects committed by the lower court:\n{{errors_assigned}}',
        blanks: [
          {
            id: 'errors_assigned',
            label: 'Numbered Statement of Errors',
            placeholder: '1. The lower court erred by denying Due Process...\n2. The lower court lacked subject matter jurisdiction...\n3. The lower court misapplied statutory standards under RCW...',
            defaultValue: '1. The lower court erred as a matter of law by entering judgment without requisite subject matter jurisdiction under Title 3 RCW.\n2. The lower court violated Appellant\'s procedural Due Process rights under WA Const. Art. I, § 3 and the 14th Amendment by failing to conduct a full hearing on disputed material facts.\n3. The lower court\'s findings are unsupported by substantial evidence in the verbatim record.',
            type: 'textarea',
          },
        ],
      },
      {
        heading: 'III. RELIEF SOUGHT ON APPEAL & DESIGNATION OF RECORD',
        content: 'Appellant requests that the Superior Court reverse, vacate, or remand the judgment appealed from, award statutory costs and reasonable attorney fees if applicable, and order {{appellant_relief_sought}}.\nAppellant hereby requests transmission of the electronic recording or verbatim report of proceedings pursuant to RALJ 2.6.',
        blanks: [
          {
            id: 'appellant_relief_sought',
            label: 'Specific Relief Requested',
            placeholder: 'e.g. immediate reversal and dismissal with prejudice, and return of property',
            defaultValue: 'complete reversal of the judgment and immediate dismissal of all claims with prejudice.',
            type: 'text',
          },
        ],
      },
    ],
  },
  {
    id: 'rap-notice-of-appeal',
    code: 'RAP 5.1 & 5.2',
    title: 'Notice of Appeal to Court of Appeals (RAP)',
    court: 'Superior Court',
    category: 'General',
    rcwCodes: ['RAP 5.1', 'RAP 5.2', 'RAP 5.3', 'WA Const. Art. IV § 30', 'RCW 2.06.020'],
    description: 'Official notice seeking review by the Washington Court of Appeals of a final judgment, decree, or appealable order entered by the Washington Superior Court. Governed by Rules of Appellate Procedure (RAP). Jurisdictional deadline is 30 days after entry of judgment.',
    defaultActionType: 'civil',
    defaultPetitionerLabel: 'Appellant / Plaintiff',
    defaultRespondentLabel: 'Appellee / Defendant',
    sections: [
      {
        heading: 'I. NOTICE OF APPEAL UNDER RAP 5.1 & 5.2',
        content: 'COMES NOW the Appellant, {{rap_appellant_name}}, pro se, and gives notice of appeal to the Court of Appeals of the State of Washington, {{court_of_appeals_division}}, from the final judgment, order, or decision described in Section II below, entered in the Superior Court of the State of Washington for {{superior_court_county}} County.',
        blanks: [
          {
            id: 'rap_appellant_name',
            label: 'Appellant Legal Name',
            placeholder: 'Full legal name',
            type: 'text',
          },
          {
            id: 'court_of_appeals_division',
            label: 'Target Court of Appeals Division',
            placeholder: 'Select Division',
            defaultValue: 'Division I (Seattle - King, Snohomish, Skagit, Whatcom, Island, San Juan)',
            type: 'select',
            options: [
              'Division I (Seattle - King, Snohomish, Skagit, Whatcom, Island, San Juan)',
              'Division II (Tacoma - Pierce, Thurston, Kitsap, Clark, Cowlitz, Grays Harbor, Lewis, Mason, Pacific, Skamania, Wahkiakum)',
              'Division III (Spokane - Spokane, Yakima, Benton, Franklin, Chelan, Douglas, Grant, Kittitas, Okanogan, Adams, Asotin, Columbia, Ferry, Garfield, Lincoln, Pend Oreille, Stevens, Walla Walla, Whitman)',
              'Supreme Court of the State of Washington (Direct Review / Fundamental Constitutional Importance under RAP 4.2)',
            ],
          },
          {
            id: 'superior_court_county',
            label: 'Superior Court County',
            placeholder: 'e.g. King County',
            defaultValue: 'King County',
            type: 'text',
          },
        ],
      },
      {
        heading: 'II. IDENTIFICATION OF DECISION APPEALED FROM (RAP 5.3(a))',
        content: 'The decision that Appellant seeks review of is the {{rap_decision_title}}, entered on {{rap_decision_date}}, by Superior Court Judge {{rap_superior_judge_name}} under Cause No. {{rap_superior_cause_no}}.\nA copy of the decision is attached hereto as Exhibit A.',
        blanks: [
          {
            id: 'rap_decision_title',
            label: 'Title of Decision / Final Order / Decree',
            placeholder: 'e.g. Order Granting Summary Judgment / Decree of Dissolution',
            defaultValue: 'Final Judgment and Order',
            type: 'text',
          },
          {
            id: 'rap_decision_date',
            label: 'Date of Entry of Decision',
            placeholder: 'YYYY-MM-DD',
            type: 'date',
            helperText: 'RAP 5.2(a): Notice must be filed within 30 days of entry of decision',
          },
          {
            id: 'rap_superior_judge_name',
            label: 'Presiding Superior Court Judge',
            placeholder: 'Honorable Judge Name',
            type: 'text',
          },
          {
            id: 'rap_superior_cause_no',
            label: 'Superior Court Cause Number',
            placeholder: 'e.g. 24-2-12345-6 SEA',
            type: 'text',
          },
        ],
      },
      {
        heading: 'III. STATEMENT OF RELIEF SOUGHT & DESIGNATION NOTICE',
        content: 'Appellant seeks reversal or remand with instructions from the Court of Appeals on the grounds that the Superior Court committed reversible legal error and abridged Appellant\'s constitutional Due Process protections.\nAppellant is concurrently preparing the Statement of Arrangements for the Verbatim Report of Proceedings pursuant to RAP 9.2 and the Designation of Clerk\'s Papers pursuant to RAP 9.6.',
        blanks: [
          {
            id: 'rap_grounds_summary',
            label: 'Concise Statement of Grounds for Reversal',
            placeholder: 'e.g. Misapplication of contract law, improper exclusion of defense evidence, denial of jury trial right',
            defaultValue: 'The trial court committed reversible error of law and deprived Appellant of protected procedural due process rights guaranteed by WA Const. Art. I, § 3.',
            type: 'textarea',
          },
        ],
      },
    ],
  },
  {
    id: 'demand-judicial-oath',
    code: 'WA Const. Art. IV § 28',
    title: 'Motion & Demand for Judicial Oath of Office & Bond',
    court: 'Both',
    category: 'General',
    rcwCodes: ['WA Const. Art. IV § 28', 'RCW 2.08.080', 'RCW 3.34.080', 'RCW 3.42.020', 'U.S. Const. Art. VI cl. 3', 'RCW 42.56'],
    description: 'Formal legal motion, demand, and praecipe for production and confirmation on the record of the presiding Judicial Officer\'s official statutory Oath of Office and Surety Bond/Surety Coverage, pursuant to Article IV, Section 28 of the Washington Constitution, RCW 2.08.080 (Superior Court), RCW 3.34.080 (District Court), and Article VI, Clause 3 of the United States Constitution.',
    defaultActionType: 'other',
    defaultPetitionerLabel: 'Movant / Pro Se Litigant',
    defaultRespondentLabel: 'Opposing Party',
    sections: [
      {
        heading: 'I. RELIEF REQUESTED & STATUTORY DEMAND',
        content: 'COMES NOW {{movant_name}}, appearing pro se before this Court, and respectfully moves this Court and the Clerk of the Court for an Order and formal confirmation on the judicial record of the official qualifications, Oath of Office, and official surety bond (or statutory risk pool bond coverage) of the presiding judicial officer, {{presiding_judge_name}}, sitting as {{judicial_office_capacity}} in the above-captioned proceeding.\n\nMovant formally requests:\n1. A certified copy of the signed and subscribed Constitutional Oath of Office executed by the presiding judicial officer pursuant to Washington Constitution Article IV, Section 28, RCW 2.08.080, RCW 3.34.080, and U.S. Constitution Article VI, Clause 3.\n2. Confirmation of the filing date and repository of said Oath with the Washington Secretary of State, County Auditor, or County Clerk.\n3. A certified copy of the official surety bond executed pursuant to RCW 3.34.080 and Title 42 RCW, or proof of qualification under the county risk management master bond.',
        blanks: [
          {
            id: 'movant_name',
            label: 'Movant Legal Name',
            placeholder: 'Full legal name',
            type: 'text',
          },
          {
            id: 'presiding_judge_name',
            label: 'Name of Presiding Judicial Officer',
            placeholder: 'e.g. Judge John Smith / Commissioner Jane Davis',
            type: 'text',
          },
          {
            id: 'judicial_office_capacity',
            label: 'Judicial Capacity / Office',
            placeholder: 'e.g. Superior Court Judge / District Court Judge / Court Commissioner / Judge Pro Tempore',
            defaultValue: 'Elected Judge / Appointed Commissioner',
            type: 'select',
            options: [
              'Superior Court Judge (RCW 2.08.080 / WA Const. Art. IV § 28)',
              'District Court Judge (RCW 3.34.080 / WA Const. Art. IV § 28)',
              'Court Commissioner (RCW 3.42.020 / WA Const. Art. IV § 23)',
              'Judge Pro Tempore (WA Const. Art. IV § 7 / RCW 2.08.180)',
              'Municipal Court Judge (RCW 35.20.180 / RCW 35A.20.020)',
            ],
          },
        ],
      },
      {
        heading: 'II. CONSTITUTIONAL & STATUTORY GROUNDS',
        content: '1. Washington Constitution Article IV, Section 28 mandates:\n"Every judge of the supreme court, and every judge of a superior court shall, before entering upon the duties of his office, take and subscribe an oath that he will support the constitution of the United States and the constitution of the state of Washington, and will faithfully and impartially discharge the duties of judge to the best of his ability, which oath shall be filed in the office of the secretary of state."\n\n2. For courts of limited jurisdiction, RCW 3.34.080 mandates:\n"Each district judge, judge pro tempore and court commissioner shall, before entering upon the duties of the office, take and subscribe the oath of office prescribed by the state constitution... which oath shall be filed with the county auditor. Every district judge shall also give bond to the state, in such sum and with such sureties as the board of county commissioners shall direct and approve..."\n\n3. United States Constitution, Article VI, Clause 3 mandates:\n"The Senators and Representatives before mentioned, and the Members of the several State Legislatures, and all executive and judicial Officers, both of the United States and of the several States, shall be bound by Oath or Affirmation, to support this Constitution..."\n\n4. Public Records Act & Judicial Integrity: Under RCW 42.56 and Washington judicial canons, every judicial officer acting under the power of the State is a public trustee. Confirmation of the lawful execution and filing of the constitutional oath is an essential prerequisite to the exercise of sovereign judicial power over citizens.',
        blanks: [],
      },
      {
        heading: 'III. RESERVATION OF RIGHTS & GOOD FAITH PURPOSE',
        content: 'Movant brings this motion in good faith to preserve constitutional Due Process under Washington Constitution Article I, Section 3 and the 14th Amendment of the United States Constitution, ensuring that all rulings, orders, and decrees emanating from this tribunal carry lawful judicial authority and de jure legal effect. Movant explicitly reserves all objections to jurisdiction until lawful compliance is established on the record.',
        blanks: [],
      },
    ],
  },
  {
    id: 'challenge-to-jurisdiction',
    code: 'CR 12(b) & CR 12(h)(3)',
    title: 'Special Appearance & Challenge to Jurisdiction',
    court: 'Both',
    category: 'General',
    rcwCodes: ['CR 12(b)(1)', 'CR 12(b)(2)', 'CR 12(h)(3)', 'RAP 2.5(a)(1)', 'WA Const. Art. IV § 6', 'RCW 3.66.020'],
    description: 'Formal special appearance pleading and motion to dismiss or demand proof on the record of subject matter jurisdiction and personal jurisdiction. Subject matter jurisdiction cannot be waived and can be challenged at any time (CR 12(h)(3); Skagit County v. State, 93 Wn.2d 742).',
    defaultActionType: 'civil',
    defaultPetitionerLabel: 'Plaintiff / Petitioner',
    defaultRespondentLabel: 'Defendant / Special Appearance Movant',
    sections: [
      {
        heading: 'I. SPECIAL APPEARANCE & CONTEST OF JURISDICTION',
        content: 'COMES NOW {{movant_name}}, appearing SPECIALLY AND NOT GENERALLY, without submitting to the jurisdiction of this Court, and hereby files this formal Plea to the Jurisdiction and Motion to Dismiss pursuant to Superior Court Civil Rule 12(b)(1) & (2) (or CRLJ 12(b)) and Civil Rule 12(h)(3).\n\nMovant challenges:\n[X] Subject Matter Jurisdiction: The statutory and constitutional authority of this tribunal to adjudicate the subject matter of the dispute.\n[X] In Personam (Personal) Jurisdiction: The power of this tribunal over Movant\'s person due to {{jurisdictional_defect_description}}.',
        blanks: [
          {
            id: 'movant_name',
            label: 'Movant Legal Name',
            placeholder: 'Full legal name',
            type: 'text',
          },
          {
            id: 'jurisdictional_defect_description',
            label: 'Specific Jurisdictional Defect',
            placeholder: 'e.g. failure of statutory service of process under CR 4 / lack of minimum contacts in WA',
            defaultValue: 'defective service of process under CR 4 and lack of minimum statutory contacts.',
            type: 'text',
          },
        ],
      },
      {
        heading: 'II. LEGAL AUTHORITIES ESTABLISHING JURISDICTIONAL PREREQUISITES',
        content: '1. Jurisdiction Cannot Be Presumed: Courts of limited jurisdiction in Washington possess only those powers expressly granted by the Legislature (RCW 3.66.020). For Superior Courts, while possessing original general jurisdiction under WA Const. Art. IV, § 6, that jurisdiction must be properly invoked according to statutory prerequisites.\n\n2. Mandatory Dismissal under CR 12(h)(3):\n"Whenever it appears by suggestion of the parties or otherwise that the court lacks jurisdiction of the subject matter, the court SHALL dismiss the action." (Emphasis added).\n\n3. Subject Matter Jurisdiction Cannot Be Waived:\nAs established by the Washington Supreme Court in Skagit County v. State, 93 Wn.2d 742 (1980), subject matter jurisdiction may not be conferred by consent, agreement, stipulation, or procedural waiver, and may be raised at any point in the litigation, including for the first time on appeal under RAP 2.5(a)(1).\n\n4. Specific Factual and Statutory Deficiencies:\n{{specific_jurisdictional_grounds}}',
        blanks: [
          {
            id: 'specific_jurisdictional_grounds',
            label: 'Numbered Factual Grounds for Lack of Jurisdiction',
            placeholder: '1. The amount in controversy exceeds the $100,000 District Court cap under RCW 3.66.020...\n2. No valid CR 4 summons was ever personally served...\n3. The statutory prerequisite of 30-day pre-suit notice was never satisfied...',
            defaultValue: '1. The initiating party has failed to establish proper statutory standing and subject matter authority under Title 4 / Title 26 RCW.\n2. Personal service was never effectuated in accordance with RCW 4.28.080 and CR 4, depriving this Court of personal jurisdiction.\n3. The initiating pleadings fail to assert a cognizable case or controversy within the territorial jurisdiction of this county.',
            type: 'textarea',
          },
        ],
      },
      {
        heading: 'III. DEMAND FOR PROOF ON THE RECORD & PRAYER FOR DISMISSAL',
        content: 'WHEREFORE, Movant demands that the initiating party and this Court establish on the record by verified evidence and citation to legislative authority the lawful existence of subject matter and personal jurisdiction. If such lawful jurisdiction cannot be conclusively established upon the record, Movant prays that this Court immediately dismiss this matter with prejudice, quash all pending orders, and award statutory costs pursuant to RCW 4.84.',
        blanks: [],
      },
    ],
  },
  {
    id: 'demand-due-process',
    code: 'WA Const. Art. I § 3',
    title: 'Demand for Procedural Due Process & Verbatim Record',
    court: 'Both',
    category: 'General',
    rcwCodes: ['WA Const. Art. I § 3', 'U.S. Const. Amend. XIV', 'RCW 2.32.200', 'CRLJ 80', 'CR 52(a)', 'Mathews v. Eldridge'],
    description: 'Formal demand for complete procedural due process of law, mandatory electronic or stenographic verbatim recordation of all hearings (RCW 2.32.200 / CRLJ 80), written Findings of Fact and Conclusions of Law (CR 52), and protection against arbitrary summary deprivation.',
    defaultActionType: 'other',
    defaultPetitionerLabel: 'Movant / Litigant',
    defaultRespondentLabel: 'Opposing Party',
    sections: [
      {
        heading: 'I. FORMAL DEMAND FOR PROCEDURAL DUE PROCESS',
        content: 'COMES NOW {{due_process_litigant_name}}, pro se, and hereby files this formal Demand for Procedural Due Process of Law pursuant to Article I, Section 3 of the Constitution of the State of Washington and the Fourteenth Amendment to the Constitution of the United States of America.\n\nMovant formally demands that in all proceedings conducted in this cause:\n1. An Impartial and Disinterested Magistrate: Full adherence to Canon 2 of the Washington Code of Judicial Conduct and the constitutional guarantee of a fair and neutral tribunal without bias or prejudgment.\n2. Adequate and Timely Notice: Enforcement of all statutory motion notice deadlines under CR 6(d) and Local Court Rules prior to any evidentiary hearing or dispositive ruling.\n3. Meaningful Opportunity to Present Evidence & Confront Witnesses: Full opportunity to introduce documentary evidence, call witnesses, and conduct cross-examination in accordance with the Washington Rules of Evidence (ER).\n4. Complete Verbatim Recordation: Mandatory audio/electronic recording or certified court reporter stenography of all proceedings pursuant to RCW 2.32.200, CRLJ 80, and GR 31.',
        blanks: [
          {
            id: 'due_process_litigant_name',
            label: 'Litigant Full Name',
            placeholder: 'Full legal name',
            type: 'text',
          },
        ],
      },
      {
        heading: 'II. MANDATORY WRITTEN FINDINGS & CONCLUSIONS (CR 52(a))',
        content: 'Pursuant to Civil Rule 52(a), Movant demands that in deciding any contested motion, hearing, or trial, this Court enter written Findings of Fact and separate Conclusions of Law addressing each contested element, so that the factual and legal basis of any deprivation of property, rights, or liberty is preserved for appellate review under RAP 2.2 and RALJ 2.2.',
        blanks: [],
      },
      {
        heading: 'III. SPECIFIC DUE PROCESS OBJECTIONS NOTED ON RECORD',
        content: 'Movant notes the following specific due process objections and concerns regarding the handling of this matter:\n{{due_process_objections_list}}\n\nMovant objects to any proceeding conducted off the record, in chambers without court reporter transcription, or without full statutory notice.',
        blanks: [
          {
            id: 'due_process_objections_list',
            label: 'Specific Objections to Date (Numbered)',
            placeholder: '1. Denial of adequate time to review opposing party\'s untimely reply declarations...\n2. Failure to activate the digital recording system during prior hearing...\n3. Premature rulings without permitting oral argument on contested material facts...',
            defaultValue: '1. Movant demands that all oral statements, objections, and bench colloquy be fully captured on the official verbatim record.\n2. Movant objects to any informal or truncated procedures that bypass statutory evidentiary requirements under the Washington Rules of Evidence.\n3. Movant asserts the constitutional right to adequate preparation time and full disclosure of all exhibits and authorities relied upon by the opposing party.',
            type: 'textarea',
          },
        ],
      },
    ],
  },
];
