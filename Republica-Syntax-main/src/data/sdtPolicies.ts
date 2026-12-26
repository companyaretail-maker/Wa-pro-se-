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
      'Governs all Consumer, Pro Se, Business, and Enterprise licenses of the American Pro Se Builder Parse-Syntax Grammar [0–9] & Plain-Language Legal Workbench distributed via SDTPresents.org.',
    clauses: [
      {
        heading: '1. Scope of License & Authorized Seats',
        body: 'Upon checkout verification and issuance of an HMAC-SHA256 cryptographic license key, SDTPresents.org grants the licensee a revocable, non-exclusive, non-transferable license to install and execute American Pro Se Builder across the authorized number of seats on Direct Web, Apple iOS/macOS (Safari PWA), Google Android/Chromebook, and desktop systems.',
      },
      {
        heading: '2. Direct Web Distribution & Store-Bypass Architecture',
        body: 'American Pro Se Builder is distributed directly by SDTPresents.org as a hardened web and offline Progressive Web Application without dependency on third-party mobile app stores. License keys are bound to the registered account holder and organization.',
      },
      {
        heading: '3. Anti-Tampering & Cryptographic Key Integrity',
        body: 'Licensees may not reverse-engineer, forge, share, or resell HMAC-SHA256 license keys (`PSG-*`). Attempting to bypass server-authoritative pricing or key verification results in immediate license revocation without refund.',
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
      'Mandatory policy governing late subscription renewals, dishonored payments, late fees, interest accrual, grace periods, and administrative account hold notices managed by Henry / SDTPresents.org.',
    clauses: [
      {
        heading: '1. Payment Due Dates & 5-Business-Day Grace Period',
        body: 'All monthly and annual commercial licensing fees are due on the scheduled billing renewal date. SDTPresents.org provides a five (5) business-day grace period for electronic settlement before late-payment penalties attach.',
      },
      {
        heading: '2. Late Payment Fee & Default Interest Schedule',
        body: 'Any invoice or renewal balance remaining unpaid after the 5-business-day grace period is assessed an automatic Late Administrative Fee of $25.00 USD or 5% of the past-due balance (whichever is greater). Balances overdue by more than fifteen (15) calendar days accrue late interest at 1.5% per month (18% per annum) or the maximum rate permitted under applicable law.',
      },
      {
        heading: '3. Cryptographic License Key Suspension & Reactivation Fee',
        body: 'If an account remains past due for fifteen (15) calendar days, the associated HMAC-SHA256 license key is placed on administrative hold (`PAST_DUE_SUSPENDED`), suspending multi-seat Cloud SQL sync and batch audit exports while preserving read-only access to local browser drafts. Full seat restoration requires payment of past-due principal, accrued late fees, and a $15.00 USD key reactivation fee.',
      },
      {
        heading: '4. Henry Administrative Governance & Hardship Cure Notices',
        body: 'All late-payment cure notices, chargeback inquiries, payment extension requests, and formal billing compliance reviews are administered under the authority of Henry at SDTPresents.org (https://sdtpresents.org/late-payment-policy · billing@sdtpresents.org). Written cure requests must include your Order ID (`ORD-*`) and cryptographic license key.',
      },
    ],
  },
  {
    id: 'privacy-policy',
    title: 'SDTPresents.org Privacy & Local-First Data Protection Policy',
    shortTitle: 'Privacy Policy',
    canonicalUrl: 'https://sdtpresents.org/privacy-policy',
    effectiveDate: '2026-01-01',
    governingEntity: 'SDTPresents.org · Data Privacy & Security Office',
    summary:
      'Zero third-party data harvesting guarantee, local-first browser contract parsing, and encrypted Cloud SQL vault standards.',
    clauses: [
      {
        heading: '1. 100% Client-Side Parse-Syntax Execution',
        body: 'By default, all contract clauses, motions, and legal drafts pasted or uploaded into American Pro Se Builder are tokenized and analyzed locally inside your browser memory and `localStorage` without external exposure.',
      },
      {
        heading: '2. Authenticated Cloud SQL Vault & Account Records',
        body: 'When you optionally sign in with Google, your saved contracts and issued commercial license keys are stored in an isolated, parameterized PostgreSQL Cloud SQL database scoped strictly to your Firebase UID.',
      },
      {
        heading: '3. Zero Data Selling & Instant Vault Purge',
        body: 'SDTPresents.org never sells, rents, or shares your contract text or litigation notes with third parties or external AI training corpora. Users can purge their local vault or delete remote drafts at any time with one click.',
      },
    ],
  },
  {
    id: 'refund-and-billing',
    title: 'SDTPresents.org Direct Web Billing, Promo & Cancellation Policy',
    shortTitle: 'Billing & Cancellation Policy',
    canonicalUrl: 'https://sdtpresents.org/billing-and-licensing',
    effectiveDate: '2026-01-01',
    governingEntity: 'SDTPresents.org · Commercial Licensing Division',
    summary:
      'Rules governing Holiday Season (HOLIDAY25) and Direct Web (DIRECTWEB15) promotional discounts, seat expansions, and subscription cancellations.',
    clauses: [
      {
        heading: '1. Promotional Discounts (HOLIDAY25 & DIRECTWEB15)',
        body: 'Promotional codes apply to initial direct-web orders and first-term annual commitments verified by the server pricing engine. Discounts cannot be retroactively combined after an HMAC-SHA256 license certificate is issued.',
      },
      {
        heading: '2. Cancellation & Non-Refundable Cryptographic Issuance',
        body: 'Because cryptographic HMAC-SHA256 license keys grant immediate offline and multi-platform access upon generation, issued license keys are non-refundable once activated, except where required by statutory consumer protection laws. Subscriptions may be cancelled prior to any renewal date to prevent future billing.',
      },
    ],
  },
  {
    id: 'legal-disclaimer',
    title: 'SDTPresents.org Non-Representation & Judicial Interpretation Disclosure',
    shortTitle: 'Legal Disclaimer',
    canonicalUrl: 'https://sdtpresents.org/legal-disclaimer',
    effectiveDate: '2026-01-01',
    governingEntity: 'SDTPresents.org · Compliance & Ethics Notice',
    summary:
      'Educational and contract drafting utility notice clarifying that American Pro Se Builder does not constitute formal legal representation.',
    clauses: [
      {
        heading: '1. No Attorney-Client Relationship',
        body: 'Use of American Pro Se Builder or any SDTPresents.org parse-syntax resource does not create an attorney-client relationship. American Pro Se Builder is an automated syntax diagnostic and plain-language translation workbench.',
      },
      {
        heading: '2. State & Federal Courtroom Standard Disclosure',
        body: 'State and federal courts adjudicate contracts using standard English grammar, statutory rules, and judicial precedent rather than CSSCPSG numeric formulas. Always use Dual Lens mode and consult licensed legal counsel in your jurisdiction before filing pleadings or executing binding contracts.',
      },
    ],
  },
];
