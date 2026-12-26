export interface SdtPolicyDocument {
  id: string;
  title: string;
  shortTitle: string;
  canonicalUrl: string;
  effectiveDate: string;
  governingEntity: string;
  summary: string;
  clauses: {
    heading: string;
    body: string;
  }[];
}

export const SDT_PRESENTS_POLICIES: SdtPolicyDocument[] = [
  {
    id: 'terms-and-conditions',
    title: 'SDTPresents.org Master Terms & Conditions of Service',
    shortTitle: 'Terms & Conditions',
    canonicalUrl: 'https://sdtpresents.org/terms-and-conditions',
    effectiveDate: '2026-01-01',
    governingEntity: 'SDTPresents.org · Office of Henry & Commercial Licensing',
    summary:
      'Governs all Consumer, Pro Se, Business, and Enterprise licenses of the Parse-Syntax Grammar [0–9] & Plain-Language Legal Workbench integrated into American Pro Se Builder.',
    clauses: [
      {
        heading: '1. Scope of License & Authorized Seats',
        body: 'Upon checkout verification and issuance of a license pass, authorized users may execute the Parse-Syntax Grammar workbench and Washington Court Pleading Suite across Direct Web, Apple iOS/macOS, Google Android/Chromebook, and desktop systems.',
      },
      {
        heading: '2. Direct Web Distribution',
        body: 'Distributed directly as a hardened web application without dependency on third-party mobile app stores. Saved drafts remain scoped strictly to your browser or authenticated account.',
      },
      {
        heading: '3. Anti-Tampering & Key Integrity',
        body: 'Licensees may not reverse-engineer, forge, share, or resell signed entitlement tokens or cryptographic license keys.',
      },
    ],
  },
  {
    id: 'late-payment-policy',
    title: 'SDTPresents.org Late Payments, Arrears & Henry Administrative Policy',
    shortTitle: 'Late Payment & Henry Policy',
    canonicalUrl: 'https://sdtpresents.org/late-payment-policy',
    effectiveDate: '2026-01-01',
    governingEntity: 'SDTPresents.org · Henry Administrative & Billing Compliance Desk',
    summary:
      'Policy governing late subscription renewals, grace periods, late fees, interest accrual, and administrative account hold notices managed by Henry / SDTPresents.org.',
    clauses: [
      {
        heading: '1. Payment Due Dates & 5-Business-Day Grace Period',
        body: 'All monthly and annual commercial licensing fees are due on the scheduled billing renewal date. SDTPresents.org provides a five (5) business-day grace period for electronic settlement before late-payment penalties attach.',
      },
      {
        heading: '2. Late Payment Fee & Default Interest Schedule',
        body: 'Any invoice or renewal balance remaining unpaid after the 5-business-day grace period is assessed a Late Administrative Fee of $25.00 USD or 5% of the past-due balance (whichever is greater). Balances overdue by more than fifteen (15) calendar days accrue late interest at 1.5% per month (18% per annum) or the maximum rate permitted under applicable law.',
      },
      {
        heading: '3. Account Suspension & Cure Notices',
        body: 'If an account remains past due for fifteen (15) calendar days, multi-seat sync may be suspended while preserving read-only access to local browser drafts. Cure requests are administered via SDTPresents.org (billing@sdtpresents.org).',
      },
    ],
  },
  {
    id: 'privacy-policy',
    title: 'Privacy & Local-First Data Protection Policy',
    shortTitle: 'Privacy Policy',
    canonicalUrl: 'https://sdtpresents.org/privacy-policy',
    effectiveDate: '2026-01-01',
    governingEntity: 'Data Privacy & Security Office',
    summary:
      'Zero third-party data harvesting, local-first browser contract parsing, and isolated account-scoped cloud sync.',
    clauses: [
      {
        heading: '1. Client-Side Parse-Syntax Execution',
        body: 'By default, all contract clauses, motions, and legal drafts pasted or uploaded into the Rights & Syntax Builder are tokenized and analyzed locally inside your browser memory and localStorage without external exposure.',
      },
      {
        heading: '2. Authenticated Workspace Vault',
        body: 'When you sign in with Google, your workspace snapshot and saved documents are isolated to your authenticated Firebase UID.',
      },
      {
        heading: '3. Instant Local Vault Purge',
        body: 'Users can reset or purge local browser drafts at any time with one click inside the Document Vault.',
      },
    ],
  },
  {
    id: 'legal-disclaimer',
    title: 'Non-Representation & Judicial Interpretation Disclosure',
    shortTitle: 'Legal Disclaimer',
    canonicalUrl: 'https://sdtpresents.org/legal-disclaimer',
    effectiveDate: '2026-01-01',
    governingEntity: 'Compliance & GR 24 Self-Help Notice',
    summary:
      'Educational and drafting utility notice clarifying that syntax audits and Washington pattern forms do not constitute formal legal representation.',
    clauses: [
      {
        heading: '1. No Attorney-Client Relationship',
        body: 'Use of this tool does not create an attorney-client relationship. It is a self-help automated syntax diagnostic, plain-language translation workbench, and GR 14 pleading formatter.',
      },
      {
        heading: '2. State & Federal Courtroom Standard Disclosure',
        body: 'Washington State and Federal courts adjudicate contracts and pleadings using standard English grammar, statutory rules (RCW / CR / GR / FRCP), and judicial precedent rather than CSSCPSG numeric formulas. Always use Dual Lens mode and consult licensed counsel before filing pleadings or executing binding contracts.',
      },
    ],
  },
];
