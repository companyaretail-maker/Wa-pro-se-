import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  KeyRound,
  Download,
  CreditCard,
  Building2,
  UserCheck,
  Smartphone,
  Globe,
  Laptop,
  AlertTriangle,
  FileText,
  ExternalLink,
  Copy,
  Scale
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { SDT_PRESENTS_POLICIES, SdtPolicyDocument } from '../data/sdtPolicies';

export interface LicenseRecord {
  id?: number;
  orderId: string;
  planId: string;
  planName: string;
  customerType: string;
  organizationName: string;
  billingCycle: string;
  seats: number;
  PromoCode?: string;
  promoCode?: string;
  amountCents: number;
  licenseKey: string;
  platforms: string;
  status: string;
  createdAt?: string;
}

interface PriceQuote {
  planId: string;
  planName: string;
  customerType: 'consumer' | 'business';
  billingCycle: 'monthly' | 'annual';
  seats: number;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  appliedPromo: string;
  promoLabel: string | null;
  platforms: string;
}

interface CheckoutAndSecurityViewProps {
  user: User | null;
  authToken: string | null;
  onSignInRequest: () => Promise<void>;
  onStatusMessage: (msg: string) => void;
  onOpenPolicyModal?: (policyId: string) => void;
}

const PLAN_DETAILS = [
  {
    id: 'consumer-pro',
    audience: 'For individual consumers & pro se litigants',
    name: 'American Pro Se Builder Consumer & Pro Se Edition',
    monthlyDisplay: '$49',
    annualDisplay: '$390',
    includedSeats: 1,
    maxSeats: 5,
    extraSeatMonthly: '$29/mo',
    extraSeatAnnual: '$240/yr',
    specs: [
      'Unlimited local Parse-Syntax Grammar (0–9) contract & motion scans',
      'Plain-language State & Federal courtroom terminology decoder',
      '1-click redline corrections for Adverb-Verb (1-2) and passive clauses',
      'Direct Web install on Apple iOS/macOS, Google Android & Windows (1–5 seats)',
    ],
  },
  {
    id: 'business-clm',
    audience: 'For law firms, corporate counsel & SMB teams',
    name: 'American Pro Se Builder Business & Law Firm Suite',
    monthlyDisplay: '$199',
    annualDisplay: '$1,890',
    includedSeats: 5,
    maxSeats: 100,
    extraSeatMonthly: '$35/mo',
    extraSeatAnnual: '$330/yr',
    specs: [
      '5 team seats included (expandable up to 100 seats) with encrypted Cloud SQL sync',
      'Full Pre-Contract & Active Contract Lifecycle Management (CLM) risk matrix',
      'Batch audit export (.txt) for client negotiations and litigation discovery',
      'Direct Web & Cross-Platform deployment bypassing app-store restrictions',
    ],
  },
  {
    id: 'enterprise-court',
    audience: 'For multi-office litigation practices & enterprises',
    name: 'American Pro Se Builder Enterprise Courtroom Vault',
    monthlyDisplay: '$499',
    annualDisplay: '$4,790',
    includedSeats: 25,
    maxSeats: 500,
    extraSeatMonthly: '$25/mo',
    extraSeatAnnual: '$240/yr',
    specs: [
      '25 seats included (expandable to 500 seats) with cryptographic HMAC license keys',
      '100% air-gapped offline courtroom laptop & tablet execution bundle',
      'Custom statutory & jurisdiction ruleset templates with audit trail verification',
      'Dedicated compliance SLA and zero third-party telemetry guarantee',
    ],
  },
];

function formatUsd(cents: number): string {
  return `$${(cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function CheckoutAndSecurityView({
  user,
  authToken,
  onSignInRequest,
  onStatusMessage,
  onOpenPolicyModal,
}: CheckoutAndSecurityViewProps) {
  const [audienceFilter, setAudienceFilter] = useState<'all' | 'consumer' | 'business'>('all');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('business-clm');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [seats, setSeats] = useState<number>(5);
  const [promoCode, setPromoCode] = useState<string>('HOLIDAY25');
  const [organizationName, setOrganizationName] = useState<string>('');
  const [cardholderName, setCardholderName] = useState<string>('');
  const [cardLastFourInput, setCardLastFourInput] = useState<string>('4242');
  const [billingZip, setBillingZip] = useState<string>('19801');
  const [acceptedSdtPolicies, setAcceptedSdtPolicies] = useState<boolean>(true);
  const [activePolicyTab, setActivePolicyTab] = useState<string>('late-payment-policy');

  const [quote, setQuote] = useState<PriceQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState<boolean>(false);
  const [isPurchasing, setIsPurchasing] = useState<boolean>(false);
  const [licenses, setLicenses] = useState<LicenseRecord[]>([]);

  // License signature verification state
  const [verifyInput, setVerifyInput] = useState<string>('');
  const [verifyResult, setVerifyResult] = useState<{
    checked: boolean;
    valid: boolean;
    planTag?: string;
    seats?: number;
    orderId?: string;
  } | null>(null);

  const handleSelectPlan = (planId: string) => {
    setSelectedPlanId(planId);
    const found = PLAN_DETAILS.find((p) => p.id === planId);
    if (found) {
      setSeats(found.includedSeats);
    }
  };

  useEffect(() => {
    let active = true;
    const fetchQuote = async () => {
      setQuoteLoading(true);
      try {
        const res = await fetch('/api/checkout/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            planId: selectedPlanId,
            billingCycle,
            seats,
            promoCode,
          }),
        });
        if (res.ok && active) {
          const data: PriceQuote = await res.json();
          setQuote(data);
        }
      } catch {
        // Fallback if offline
      } finally {
        if (active) setQuoteLoading(false);
      }
    };
    void fetchQuote();
    return () => {
      active = false;
    };
  }, [selectedPlanId, billingCycle, seats, promoCode]);

  useEffect(() => {
    let active = true;
    const loadLicenses = async () => {
      if (!user) {
        setLicenses([]);
        return;
      }
      try {
        const token = authToken || (await user.getIdToken());
        const res = await fetch('/api/licenses', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok && active) {
          const rows: LicenseRecord[] = await res.json();
          setLicenses(rows);
        }
      } catch {
        // Ignore network errors
      }
    };
    void loadLicenses();
    return () => {
      active = false;
    };
  }, [user, authToken]);

  const handleCompletePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptedSdtPolicies) {
      onStatusMessage(
        'Please accept the SDTPresents.org Terms & Conditions, Privacy Policy, and Henry Late Payment Policy before completing checkout.'
      );
      return;
    }
    if (!user) {
      onStatusMessage(
        'Please sign in with Google first so your cryptographic license key is linked to your account.'
      );
      await onSignInRequest();
      return;
    }

    const cleanCardholder =
      cardholderName.trim() || user.displayName || user.email || 'Authorized Licensee';
    const cleanOrg =
      organizationName.trim() ||
      (selectedPlanId === 'consumer-pro'
        ? `${cleanCardholder} (Individual)`
        : `${cleanCardholder} Legal Team`);

    if (!/^\d{4}$/.test(cardLastFourInput.trim())) {
      onStatusMessage('Enter the last 4 digits of your payment card for invoice verification.');
      return;
    }

    setIsPurchasing(true);
    try {
      const token = authToken || (await user.getIdToken());
      const res = await fetch('/api/checkout/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          planId: selectedPlanId,
          billingCycle,
          seats,
          promoCode,
          organizationName: cleanOrg,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onStatusMessage(data.error || 'Checkout transaction could not be completed.');
      } else {
        setLicenses((prev) => [data, ...prev]);
        setVerifyInput(data.licenseKey);
        onStatusMessage(
          `Activated ${data.planName} (${data.seats} seats). Cryptographic key issued: ${data.licenseKey}`
        );
      }
    } catch {
      onStatusMessage('Network error while contacting checkout verification server.');
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleVerifyLicenseKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyInput.trim()) return;
    try {
      const res = await fetch('/api/licenses/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey: verifyInput.trim() }),
      });
      const data = await res.json();
      setVerifyResult({
        checked: true,
        valid: Boolean(data.valid),
        planTag: data.planTag,
        seats: data.seats,
        orderId: data.orderId,
      });
    } catch {
      onStatusMessage('Unable to verify license key signature.');
    }
  };

  const handleCopyPolicyUrl = (url: string, label: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(url);
      onStatusMessage(`Copied ${label} URL: ${url}`);
    } else {
      onStatusMessage(`${label} URL: ${url}`);
    }
  };

  const handleDownloadPolicyBundle = () => {
    const lines = [
      'AMERICAN PRO SE BUILDER & SDTPRESENTS.ORG — MASTER LEGAL POLICIES, TERMS, PRIVACY & LATE PAYMENT SCHEDULE',
      `Generated: ${new Date().toISOString()}`,
      '==========================================================================================',
      ...SDT_PRESENTS_POLICIES.flatMap((pol) => [
        '',
        `POLICY: ${pol.title.toUpperCase()}`,
        `Canonical URL: ${pol.canonicalUrl}`,
        `Governing Office: ${pol.governingEntity} · Effective: ${pol.effectiveDate}`,
        `Summary: ${pol.summary}`,
        '------------------------------------------------------------------------------------------',
        ...pol.clauses.map((c) => `${c.heading}\n${c.body}\n`),
      ]),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SDTPresents-Republica-Policies-Terms-Privacy-LatePayment.txt';
    a.click();
    URL.revokeObjectURL(url);
    onStatusMessage('Downloaded complete SDTPresents.org Terms, Privacy & Henry Late Payment Policy packet (.txt).');
  };

  const handleDownloadLicenseReceipt = (lic: LicenseRecord) => {
    const lines = [
      'AMERICAN PRO SE BUILDER (SDTPRESENTS.ORG) — COMMERCIAL LICENSE & TAX RECEIPT',
      '====================================================================',
      `Order ID:            ${lic.orderId}`,
      `Licensee / Entity:   ${lic.organizationName}`,
      `Plan:                ${lic.planName} (${lic.customerType.toUpperCase()})`,
      `Billing Cadence:     ${lic.billingCycle.toUpperCase()}`,
      `Authorized Seats:    ${lic.seats}`,
      `Promotional Code:    ${lic.PromoCode || lic.promoCode || 'NONE'}`,
      `Total Paid (USD):    ${formatUsd(lic.amountCents)}`,
      `Authorized Platforms:${lic.platforms}`,
      `Status:              ${lic.status}`,
      '--------------------------------------------------------------------',
      'CRYPTOGRAPHIC HMAC-SHA256 LICENSE KEY:',
      `${lic.licenseKey}`,
      '--------------------------------------------------------------------',
      'GOVERNING SDTPRESENTS.ORG POLICIES & CANONICAL URLS:',
      '- Terms & Conditions:         https://sdtpresents.org/terms-and-conditions',
      '- Privacy Policy:             https://sdtpresents.org/privacy-policy',
      '- Late Payment & Henry Policy:https://sdtpresents.org/late-payment-policy',
      '- Billing & Licensing:        https://sdtpresents.org/billing-and-licensing',
      '- Legal Disclaimer:           https://sdtpresents.org/legal-disclaimer',
      '--------------------------------------------------------------------',
      'Late Payments & Henry Administrative Compliance Notice:',
      'Renewals carry a 5-business-day grace period. Balances unpaid after 5 business days incur a',
      '$25.00 USD (or 5%) Late Administrative Fee; balances over 15 days past due accrue 1.5%/mo',
      'interest and trigger automatic HMAC key suspension (PAST_DUE_SUSPENDED) managed by the',
      'Office of Henry at SDTPresents.org (billing@sdtpresents.org).',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AmericanProSeBuilder-License-${lic.orderId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    onStatusMessage(`Downloaded American Pro Se Builder receipt & SDTPresents.org license certificate for ${lic.orderId}.`);
  };

  const visiblePlans = PLAN_DETAILS.filter((p) => {
    if (audienceFilter === 'consumer') return p.id === 'consumer-pro';
    if (audienceFilter === 'business') return p.id !== 'consumer-pro';
    return true;
  });

  const activePlanSpec = PLAN_DETAILS.find((p) => p.id === selectedPlanId) || PLAN_DETAILS[1];
  const selectedPolicy: SdtPolicyDocument =
    SDT_PRESENTS_POLICIES.find((p) => p.id === activePolicyTab) || SDT_PRESENTS_POLICIES[1];

  return (
    <div className="space-y-6 bg-white text-[#0A3161]">
      {/* Holiday Season & Direct Multi-Platform Distribution Header — Pure White Background & Dark Blue Lettering */}
      <div className="bg-white border border-[#0A3161]/30 rounded-lg p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#0A3161]/20 pb-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-[#0A3161] flex-wrap">
              <span className="font-semibold text-[#0A3161]">Holiday Season Direct Licensing Event</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#0A3161]">SDTPresents.org Official Distribution</span>
              <span aria-hidden="true">·</span>
              <span>Direct Web, Apple & Google Device Support</span>
            </div>
            <h2 className="text-xl font-bold text-[#0A3161] font-display tracking-tight">
              American Pro Se Builder Commercial Licensing, Direct Web Checkout & SDTPresents.org Policies
            </h2>
            <p className="text-xs text-[#0A3161]/90 max-w-3xl leading-relaxed">
              License American Pro Se Builder directly for individual consumers, pro se litigants, law firms, and enterprise contract teams under <span className="font-semibold text-[#0A3161]">SDTPresents.org</span> commercial governance. Because American Pro Se Builder distributes directly via our hardened Web & Offline Progressive Web App architecture—without relying on Apple App Store or Google Play promotion or paying 30% store commissions—we pass a 25% Holiday Season discount (<span className="font-mono font-semibold text-[#0A3161]">HOLIDAY25</span>) straight to you.
            </p>
          </div>

          {/* Interactive Promo Selector */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setPromoCode('HOLIDAY25');
                onStatusMessage('Applied Holiday Season Direct Offer: 25% off (HOLIDAY25).');
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap bg-white text-[#0A3161] ${
                promoCode.toUpperCase() === 'HOLIDAY25'
                  ? 'border-2 border-[#0A3161] ring-1 ring-[#0A3161]'
                  : 'border-[#0A3161]/30 hover:border-[#0A3161]'
              }`}
            >
              Holiday Special: HOLIDAY25 (25% Off)
            </button>
            <button
              type="button"
              onClick={() => {
                setPromoCode('DIRECTWEB15');
                onStatusMessage('Applied Direct Web Store-Bypass Discount: 15% off (DIRECTWEB15).');
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap bg-white text-[#0A3161] ${
                promoCode.toUpperCase() === 'DIRECTWEB15'
                  ? 'border-2 border-[#0A3161] ring-1 ring-[#0A3161]'
                  : 'border-[#0A3161]/30 hover:border-[#0A3161]'
              }`}
            >
              Store-Bypass: DIRECTWEB15 (15% Off)
            </button>
          </div>
        </div>

        {/* Direct Web Install Compatibility Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 bg-white border border-[#0A3161]/25 rounded-md space-y-1">
            <div className="font-semibold text-[#0A3161] flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-[#0A3161]" />
              Apple iOS & macOS Direct Web Install
            </div>
            <p className="text-[#0A3161]/85 leading-relaxed">
              No Apple App Store listing required. Install American Pro Se Builder directly from Safari via "Add to Home Screen" or macOS Dock with 100% local offline contract parsing.
            </p>
          </div>
          <div className="p-3.5 bg-white border border-[#0A3161]/25 rounded-md space-y-1">
            <div className="font-semibold text-[#0A3161] flex items-center gap-1.5">
              <Laptop className="w-4 h-4 text-[#0A3161]" />
              Google Android & Chromebook Direct Install
            </div>
            <p className="text-[#0A3161]/85 leading-relaxed">
              No Google Play promotion dependency. Runs as a standalone encrypted web application with instant updates and zero Play Store commission fees.
            </p>
          </div>
          <div className="p-3.5 bg-white border border-[#0A3161]/25 rounded-md space-y-1">
            <div className="font-semibold text-[#0A3161] flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-[#0A3161]" />
              Direct Web & Courtroom Offline Vault
            </div>
            <p className="text-[#0A3161]/85 leading-relaxed">
              Activate seats immediately using server-signed HMAC-SHA256 license keys across Windows, macOS, Linux, and mobile browsers.
            </p>
          </div>
        </div>
      </div>

      {/* Audience Filter & Billing Cadence Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#0A3161]/25 rounded-lg p-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#0A3161]">Customer Segment:</span>
          <div className="flex items-center gap-1 p-1 bg-white border border-[#0A3161]/25 rounded-md">
            <button
              type="button"
              onClick={() => setAudienceFilter('all')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap bg-white text-[#0A3161] ${
                audienceFilter === 'all'
                  ? 'border border-[#0A3161] font-bold'
                  : 'border border-transparent hover:border-[#0A3161]/40'
              }`}
            >
              All Plans (Consumer & Business)
            </button>
            <button
              type="button"
              onClick={() => {
                setAudienceFilter('consumer');
                handleSelectPlan('consumer-pro');
              }}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap bg-white text-[#0A3161] ${
                audienceFilter === 'consumer'
                  ? 'border border-[#0A3161] font-bold'
                  : 'border border-transparent hover:border-[#0A3161]/40'
              }`}
            >
              Individual Consumers
            </button>
            <button
              type="button"
              onClick={() => {
                setAudienceFilter('business');
                handleSelectPlan('business-clm');
              }}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap bg-white text-[#0A3161] ${
                audienceFilter === 'business'
                  ? 'border border-[#0A3161] font-bold'
                  : 'border border-transparent hover:border-[#0A3161]/40'
              }`}
            >
              Businesses & Law Firms
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#0A3161]">Billing Cycle:</span>
          <div className="flex items-center gap-1 p-1 bg-white border border-[#0A3161]/25 rounded-md">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap bg-white text-[#0A3161] ${
                billingCycle === 'monthly'
                  ? 'border border-[#0A3161] font-bold'
                  : 'border border-transparent hover:border-[#0A3161]/40'
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap bg-white text-[#0A3161] ${
                billingCycle === 'annual'
                  ? 'border border-[#0A3161] font-bold'
                  : 'border border-transparent hover:border-[#0A3161]/40'
              }`}
            >
              Annual Billing (Save up to 33%)
            </button>
          </div>
        </div>
      </div>

      {/* Pricing Cards Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {visiblePlans.map((plan) => {
          const isSelected = plan.id === selectedPlanId;
          return (
            <div
              key={plan.id}
              onClick={() => handleSelectPlan(plan.id)}
              className={`bg-white rounded-lg border p-6 flex flex-col justify-between cursor-pointer transition-colors ${
                isSelected
                  ? 'border-2 border-[#0A3161] ring-1 ring-[#0A3161]'
                  : 'border-[#0A3161]/25 hover:border-[#0A3161]'
              }`}
            >
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="text-xs text-[#0A3161]/80 flex items-center gap-1.5">
                    {plan.id === 'consumer-pro' ? (
                      <UserCheck className="w-3.5 h-3.5 text-[#0A3161]" />
                    ) : (
                      <Building2 className="w-3.5 h-3.5 text-[#0A3161]" />
                    )}
                    <span>{plan.audience}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0A3161] font-display">{plan.name}</h3>
                </div>

                <div className="pt-2 border-t border-[#0A3161]/15 flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-mono tabular-nums text-[#0A3161]">
                    {billingCycle === 'annual' ? plan.annualDisplay : plan.monthlyDisplay}
                  </span>
                  <span className="text-xs text-[#0A3161]/80">
                    / {billingCycle === 'annual' ? 'year' : 'month'} · Includes {plan.includedSeats}{' '}
                    {plan.includedSeats === 1 ? 'seat' : 'seats'}
                  </span>
                </div>

                <div className="text-[11px] text-[#0A3161]/80 font-mono tabular-nums">
                  Additional seats: {billingCycle === 'annual' ? plan.extraSeatAnnual : plan.extraSeatMonthly} (up to {plan.maxSeats} seats)
                </div>

                <ul className="space-y-2.5 pt-2 text-xs text-[#0A3161]">
                  {plan.specs.map((spec, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0A3161] shrink-0 mt-0.5" />
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-5 mt-5 border-t border-[#0A3161]/15">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectPlan(plan.id);
                  }}
                  className={`w-full py-2 px-4 text-xs font-semibold rounded-md transition-colors bg-white text-[#0A3161] ${
                    isSelected
                      ? 'border-2 border-[#0A3161] font-bold'
                      : 'border border-[#0A3161]/35 hover:border-[#0A3161]'
                  }`}
                >
                  {isSelected ? 'Selected for Checkout' : 'Select Plan'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Split View: Server-Verified Checkout Form (Left 7 cols) + Backend/Frontend Security & License Verification (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Server-Authoritative Checkout Form */}
        <form
          onSubmit={handleCompletePurchase}
          className="lg:col-span-7 bg-white border border-[#0A3161]/30 rounded-lg p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#0A3161]/15 pb-3">
            <div>
              <h3 className="text-base font-bold text-[#0A3161] font-display flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#0A3161]" />
                Direct Web Commercial Checkout
              </h3>
              <p className="text-xs text-[#0A3161]/80">
                All totals and promotional discounts are calculated exclusively on the backend server to prevent client-side price tampering.
              </p>
            </div>
            <span className="text-xs font-mono text-[#0A3161] flex items-center gap-1 whitespace-nowrap">
              <Lock className="w-3.5 h-3.5 text-[#0A3161]" />
              HMAC-SHA256 Signed
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">
                Selected License Edition
              </label>
              <select
                value={selectedPlanId}
                onChange={(e) => handleSelectPlan(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#0A3161]/35 rounded-md font-medium text-[#0A3161] focus:outline-none focus:border-[#0A3161]"
              >
                {PLAN_DETAILS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">
                Authorized Seat Count ({activePlanSpec.includedSeats}–{activePlanSpec.maxSeats} seats)
              </label>
              <input
                type="number"
                min={activePlanSpec.includedSeats}
                max={activePlanSpec.maxSeats}
                value={seats}
                onChange={(e) =>
                  setSeats(
                    Math.max(
                      activePlanSpec.includedSeats,
                      Math.min(activePlanSpec.maxSeats, Number(e.target.value) || activePlanSpec.includedSeats)
                    )
                  )
                }
                className="w-full px-3 py-2 bg-white border border-[#0A3161]/35 rounded-md font-mono tabular-nums text-[#0A3161] focus:outline-none focus:border-[#0A3161]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">
                Consumer / Business / Law Firm Name
              </label>
              <input
                type="text"
                maxLength={120}
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder={
                  selectedPlanId === 'consumer-pro'
                    ? 'e.g., Jordan Taylor (Individual Licensee)'
                    : 'e.g., Taylor & Associates Law Group LLC'
                }
                className="w-full px-3 py-2 bg-white border border-[#0A3161]/35 rounded-md text-[#0A3161] focus:outline-none focus:border-[#0A3161]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">
                Holiday / Direct Web Promo Code
              </label>
              <input
                type="text"
                maxLength={32}
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="HOLIDAY25 or DIRECTWEB15"
                className="w-full px-3 py-2 bg-white border border-[#0A3161]/35 rounded-md font-mono text-[#0A3161] uppercase focus:outline-none focus:border-[#0A3161]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-2 border-t border-[#0A3161]/15">
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">Cardholder Name</label>
              <input
                type="text"
                maxLength={80}
                value={cardholderName}
                onChange={(e) => setCardholderName(e.target.value)}
                placeholder="Name on Card"
                className="w-full px-3 py-2 bg-white border border-[#0A3161]/35 rounded-md text-[#0A3161] focus:outline-none focus:border-[#0A3161]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">
                Card Last 4 Digits (Verification)
              </label>
              <input
                type="text"
                maxLength={4}
                pattern="\d{4}"
                value={cardLastFourInput}
                onChange={(e) => setCardLastFourInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="4242"
                className="w-full px-3 py-2 bg-white border border-[#0A3161]/35 rounded-md font-mono tabular-nums text-[#0A3161] focus:outline-none focus:border-[#0A3161]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">Billing ZIP / Postal</label>
              <input
                type="text"
                maxLength={12}
                value={billingZip}
                onChange={(e) => setBillingZip(e.target.value)}
                placeholder="19801"
                className="w-full px-3 py-2 bg-white border border-[#0A3161]/35 rounded-md font-mono tabular-nums text-[#0A3161] focus:outline-none focus:border-[#0A3161]"
              />
            </div>
          </div>

          {/* Server-Calculated Price Summary Box */}
          {quote && (
            <div className="p-4 bg-white border border-[#0A3161]/30 rounded-md space-y-2 text-xs">
              <div className="flex items-center justify-between text-[#0A3161]">
                <span>
                  {quote.planName} ({quote.seats} {quote.seats === 1 ? 'seat' : 'seats'} ·{' '}
                  {quote.billingCycle})
                </span>
                <span className="font-mono tabular-nums">{formatUsd(quote.subtotalCents)}</span>
              </div>

              {quote.discountCents > 0 && (
                <div className="flex items-center justify-between text-[#0A3161] font-semibold">
                  <span>{quote.promoLabel || `Promo (${quote.appliedPromo})`}</span>
                  <span className="font-mono tabular-nums text-[#0A3161]">
                    -{formatUsd(quote.discountCents)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-[#0A3161]/20 text-sm font-bold text-[#0A3161]">
                <span>Server-Verified Total Due ({quoteLoading ? 'Updating...' : 'USD'})</span>
                <span className="font-mono tabular-nums">{formatUsd(quote.totalCents)}</span>
              </div>
              <div className="text-[11px] text-[#0A3161]/80">
                Authorized Platforms: {quote.platforms}
              </div>
            </div>
          )}

          {/* Mandatory SDTPresents.org Terms, Privacy & Henry Late Payment Consent Box */}
          <div className="p-3.5 bg-white border border-[#0A3161]/30 rounded-md space-y-2 text-xs">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedSdtPolicies}
                onChange={(e) => setAcceptedSdtPolicies(e.target.checked)}
                className="mt-0.5 rounded border-[#0A3161]/40 text-[#0A3161] focus:ring-[#0A3161]"
              />
              <span className="text-[#0A3161] leading-relaxed">
                I agree to the official <span className="font-semibold text-[#0A3161]">SDTPresents.org</span> commercial licensing terms:{' '}
                <button
                  type="button"
                  onClick={() => {
                    setActivePolicyTab('terms-and-conditions');
                    onOpenPolicyModal?.('terms-and-conditions');
                  }}
                  className="text-[#0A3161] font-semibold underline"
                >
                  Terms & Conditions
                </button>{' '}
                (<span className="font-mono text-[11px]">sdtpresents.org/terms-and-conditions</span>),{' '}
                <button
                  type="button"
                  onClick={() => {
                    setActivePolicyTab('privacy-policy');
                    onOpenPolicyModal?.('privacy-policy');
                  }}
                  className="text-[#0A3161] font-semibold underline"
                >
                  Privacy Policy
                </button>{' '}
                (<span className="font-mono text-[11px]">sdtpresents.org/privacy-policy</span>), and the{' '}
                <button
                  type="button"
                  onClick={() => {
                    setActivePolicyTab('late-payment-policy');
                    onOpenPolicyModal?.('late-payment-policy');
                  }}
                  className="text-[#0A3161] font-semibold underline"
                >
                  Late Payments & Henry Administrative Policy
                </button>{' '}
                (<span className="font-mono text-[11px]">sdtpresents.org/late-payment-policy</span> · 5-day grace period, $25 or 5% late fee, 1.5%/mo overdue interest, and 15-day license key suspension).
              </span>
            </label>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="text-[11px] text-[#0A3161]/80">
              {user
                ? `Authenticated as ${user.email} · License will bind to your American Pro Se Builder account`
                : 'Sign in with Google during checkout to store your license key in Cloud SQL'}
            </div>
            <button
              type="submit"
              disabled={isPurchasing}
              className="px-5 py-2.5 text-xs font-bold text-[#0A3161] bg-white border-2 border-[#0A3161] rounded-md hover:bg-[#0A3161]/5 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {isPurchasing
                ? 'Issuing Signed License...'
                : user
                ? `Complete Purchase & Issue License (${quote ? formatUsd(quote.totalCents) : ''})`
                : 'Sign In with Google & Complete Purchase'}
            </button>
          </div>
        </form>

        {/* Right 5 Cols: Cryptographic License Verifier & Multi-Layer Security Posture */}
        <div className="lg:col-span-5 space-y-5">
          {/* Cryptographic HMAC-SHA256 License Verifier */}
          <div className="bg-white border border-[#0A3161]/30 rounded-lg p-5 space-y-4">
            <div className="border-b border-[#0A3161]/15 pb-3">
              <h3 className="text-sm font-bold text-[#0A3161] font-display flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-[#0A3161]" />
                Cryptographic License Key Verifier
              </h3>
              <p className="text-xs text-[#0A3161]/80 mt-0.5">
                Verify any American Pro Se Builder license key against our backend HMAC-SHA256 timing-safe signature validator.
              </p>
            </div>

            <form onSubmit={handleVerifyLicenseKey} className="space-y-3 text-xs">
              <input
                type="text"
                value={verifyInput}
                onChange={(e) => setVerifyInput(e.target.value)}
                placeholder="Paste license key (e.g. PSG-BIZ-5S-ORD...)"
                className="w-full px-3 py-2 font-mono bg-white border border-[#0A3161]/35 rounded-md text-[#0A3161] focus:outline-none focus:border-[#0A3161]"
              />
              <button
                type="submit"
                className="w-full py-2 px-3 text-xs font-bold text-[#0A3161] bg-white border-2 border-[#0A3161] hover:bg-[#0A3161]/5 rounded-md transition-colors"
              >
                Verify Cryptographic Signature
              </button>
            </form>

            {verifyResult && (
              <div className="p-3.5 rounded-md border border-[#0A3161] bg-white text-[#0A3161] text-xs space-y-1">
                {verifyResult.valid ? (
                  <>
                    <div className="font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#0A3161]" />
                      Authentic Server-Signed American Pro Se Builder License Key
                    </div>
                    <div className="font-mono text-[11px]">
                      Tier: {verifyResult.planTag} · Seats: {verifyResult.seats} · Order:{' '}
                      {verifyResult.orderId}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="font-semibold flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-[#0A3161]" />
                      Invalid or Tampered License Signature
                    </div>
                    <p>
                      This key failed HMAC-SHA256 cryptographic verification and cannot be activated.
                    </p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Front-End & Back-End Anti-Tamper Security Architecture */}
          <div className="bg-white border border-[#0A3161]/30 rounded-lg p-5 space-y-3.5 text-xs">
            <div className="flex items-center justify-between border-b border-[#0A3161]/15 pb-2.5">
              <h3 className="text-sm font-bold text-[#0A3161] font-display flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0A3161]" />
                Active Front-End & Back-End Security Controls
              </h3>
              <span className="font-mono text-[11px] text-[#0A3161] font-semibold">Enforced</span>
            </div>

            <div className="space-y-2.5 text-[#0A3161]/90 leading-relaxed">
              <div>
                <span className="font-semibold text-[#0A3161]">1. Server-Authoritative Pricing & Promo Engine: </span>
                Client requests cannot alter plan prices or discounts; all totals are computed from an immutable server-side catalog.
              </div>
              <div>
                <span className="font-semibold text-[#0A3161]">2. HMAC-SHA256 Timing-Safe License Signing: </span>
                License keys are cryptographically signed on the server and verified with <code className="font-mono">crypto.timingSafeEqual</code> to prevent forgery.
              </div>
              <div>
                <span className="font-semibold text-[#0A3161]">3. Firebase ID Token & Resource Ownership Checks: </span>
                Every <code className="font-mono">/api/contracts</code> and <code className="font-mono">/api/licenses</code> mutation verifies a Bearer token via Firebase Admin SDK (<code className="font-mono">verifyIdToken</code>) held strictly in memory.
              </div>
              <div>
                <span className="font-semibold text-[#0A3161]">4. Parameterized Drizzle SQL & Sliding-Window Rate Limiting: </span>
                All PostgreSQL operations use parameterized Drizzle ORM bindings, paired with per-IP rate limiting and strict control-character input sanitization.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SDTPresents.org Official Terms, Privacy, Late Payments & Henry Governance Registry */}
      <div className="bg-white border border-[#0A3161]/30 rounded-lg p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#0A3161]/15 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#0A3161]/80 flex-wrap">
              <span className="font-semibold text-[#0A3161]">SDTPresents.org Governance</span>
              <span aria-hidden="true">·</span>
              <span>Terms & Conditions URLs</span>
              <span aria-hidden="true">·</span>
              <span>Privacy Policy</span>
              <span aria-hidden="true">·</span>
              <span>Late Payments & Office of Henry</span>
            </div>
            <h3 className="text-lg font-bold text-[#0A3161] font-display flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#0A3161]" />
              SDTPresents.org Official Policy Directory, Canonical URLs & Late Payment Rules
            </h3>
          </div>

          <button
            type="button"
            onClick={handleDownloadPolicyBundle}
            className="px-3.5 py-2 text-xs font-semibold text-[#0A3161] bg-white border border-[#0A3161] rounded-md hover:bg-[#0A3161]/5 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[#0A3161]" />
            Download All SDTPresents.org Policies (.txt)
          </button>
        </div>

        {/* Canonical URL Directory Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {SDT_PRESENTS_POLICIES.map((pol) => {
            const isActive = pol.id === selectedPolicy.id;
            return (
              <div
                key={pol.id}
                onClick={() => setActivePolicyTab(pol.id)}
                className={`p-3.5 bg-white rounded-md border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                  isActive
                    ? 'border-2 border-[#0A3161] ring-1 ring-[#0A3161]'
                    : 'border-[#0A3161]/25 hover:border-[#0A3161]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0A3161] font-display">{pol.shortTitle}</span>
                    <span className="text-[11px] font-mono text-[#0A3161]/75 tabular-nums">
                      Eff. {pol.effectiveDate}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[#0A3161] break-all">
                    {pol.canonicalUrl}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#0A3161]/15">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopyPolicyUrl(pol.canonicalUrl, pol.shortTitle);
                    }}
                    className="text-[11px] font-medium text-[#0A3161] hover:underline inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    Copy URL
                  </button>
                  <a
                    href={pol.canonicalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="text-[11px] font-medium text-[#0A3161] hover:underline inline-flex items-center gap-1"
                  >
                    <span>sdtpresents.org</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Policy Full Clause Reader */}
        <div className="p-5 bg-white border border-[#0A3161]/30 rounded-lg space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#0A3161]/15 pb-3">
            <div>
              <h4 className="text-base font-bold text-[#0A3161] font-display flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#0A3161]" />
                {selectedPolicy.title}
              </h4>
              <div className="text-xs text-[#0A3161]/80 mt-0.5 flex items-center gap-2 flex-wrap">
                <span>{selectedPolicy.governingEntity}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#0A3161]">{selectedPolicy.canonicalUrl}</span>
              </div>
            </div>
            {onOpenPolicyModal && (
              <button
                type="button"
                onClick={() => onOpenPolicyModal(selectedPolicy.id)}
                className="px-3 py-1.5 text-xs font-semibold text-[#0A3161] bg-white border border-[#0A3161] rounded hover:bg-[#0A3161]/5 whitespace-nowrap shrink-0"
              >
                Open Full-Screen Policy View
              </button>
            )}
          </div>

          <p className="text-xs text-[#0A3161] leading-relaxed">{selectedPolicy.summary}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {selectedPolicy.clauses.map((clause, index) => (
              <div
                key={index}
                className="p-4 bg-white border border-[#0A3161]/25 rounded-md space-y-1.5 text-xs"
              >
                <div className="font-bold text-[#0A3161] font-display">{clause.heading}</div>
                <p className="text-[#0A3161]/90 leading-relaxed">{clause.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Issued Commercial Licenses Table */}
      <div className="bg-white border border-[#0A3161]/30 rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#0A3161] font-display">
              Issued American Pro Se Builder Commercial Licenses & Receipts
            </h3>
            <p className="text-xs text-[#0A3161]/80">
              {user
                ? `Active license keys bound to ${user.email}`
                : 'Sign in with Google to view and download your organization’s issued license certificates.'}
            </p>
          </div>
          <span className="text-xs font-mono text-[#0A3161] tabular-nums">
            {licenses.length} {licenses.length === 1 ? 'License' : 'Licenses'}
          </span>
        </div>

        {licenses.length === 0 ? (
          <div className="p-6 bg-white border border-[#0A3161]/25 rounded-md text-center text-xs text-[#0A3161]/80">
            No licenses issued under this account yet. Select a Consumer or Business plan above to generate an HMAC-signed American Pro Se Builder license key.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#0A3161]/25 bg-white text-[#0A3161] font-semibold">
                  <th className="py-2.5 px-3">Order ID</th>
                  <th className="py-2.5 px-3">Licensee / Organization</th>
                  <th className="py-2.5 px-3">Plan & Cycle</th>
                  <th className="py-2.5 px-3 text-right">Seats</th>
                  <th className="py-2.5 px-3 text-right">Total Paid</th>
                  <th className="py-2.5 px-3">Cryptographic License Key</th>
                  <th className="py-2.5 px-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0A3161]/15">
                {licenses.map((lic) => (
                  <tr key={lic.orderId} className="bg-white">
                    <td className="py-3 px-3 font-mono font-semibold text-[#0A3161] tabular-nums">
                      {lic.orderId}
                    </td>
                    <td className="py-3 px-3 text-[#0A3161]">{lic.organizationName}</td>
                    <td className="py-3 px-3 text-[#0A3161]/85">
                      {lic.planName} · {lic.billingCycle}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0A3161]">
                      {lic.seats}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#0A3161]">
                      {formatUsd(lic.amountCents)}
                    </td>
                    <td className="py-3 px-3 font-mono text-[#0A3161] tabular-nums">
                      {lic.licenseKey}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownloadLicenseReceipt(lic)}
                        className="px-2.5 py-1 text-xs font-semibold text-[#0A3161] bg-white border border-[#0A3161]/35 hover:border-[#0A3161] rounded inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Download className="w-3 h-3 text-[#0A3161]" />
                        Certificate (.txt)
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
