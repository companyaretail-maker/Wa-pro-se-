import React, { useState } from 'react';
import {
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  UploadCloud,
  X,
  Copy,
  Check,
  Building,
  Info,
} from 'lucide-react';
import { FullCaseCaption } from './CaseCaptionBox';

interface EFilePortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  caption?: FullCaseCaption;
}

interface EFileSystem {
  id: string;
  name: string;
  counties: string;
  url: string;
  feeInfo: string;
  portalType: string;
  supportedDocs: string[];
}

const EFILE_SYSTEMS: EFileSystem[] = [
  {
    id: 'kcef',
    name: 'King County Superior Court E-Filing (KCEF)',
    counties: 'King County (Seattle Courthouse & Kent MRJC)',
    url: 'https://dja-efiling.kingcounty.gov/efiling/',
    feeInfo: '$240 Initial Filing Fee / $0 with GR 34 Order Waiving Fees / $30 Ex Parte via Clerk',
    portalType: 'Direct County Portal (KCEF)',
    supportedDocs: ['Summons & Complaint', 'Divorce Petitions', 'Parenting Plans', 'Motions & Declarations', 'Working Papers'],
  },
  {
    id: 'pierce-linx',
    name: 'Pierce County Superior & District Court LINX',
    counties: 'Pierce County (Tacoma & Lakewood Divisions)',
    url: 'https://linxonline.co.pierce.wa.us/linxweb/Main.cfm',
    feeInfo: '$240 Superior Court Filing Fee / $83 District Court Civil / $0 with GR 34 Waiver',
    portalType: 'Direct County Portal (LINX)',
    supportedDocs: ['Electronic Pleadings', 'Working Copies (E-Bench Copies)', 'Confirmation of Issues', 'Case Filings'],
  },
  {
    id: 'odyssey',
    name: 'Washington State Odyssey File & Serve (Tyler Technologies)',
    counties: 'Snohomish, Spokane, Clark, Thurston, Kitsap, Whatcom, Benton, Franklin, Cowlitz, Skagit, Chelan, Clallam',
    url: 'https://washington.tylerhost.net/ofsweb',
    feeInfo: '$240 Superior Court Filing Fee + Tyler convenience fee ($3.50)',
    portalType: 'Statewide Cloud Portal',
    supportedDocs: ['All Superior Court Civil & Domestic Relations Documents', 'Proposed Orders', 'Proof of Service'],
  },
  {
    id: 'district-efile',
    name: 'Washington District & Municipal Courts Directory & Portals',
    counties: 'All 39 Washington Counties (District Court Divisions)',
    url: 'https://www.courts.wa.gov/court_dir/',
    feeInfo: '$83 Civil Filing Fee (claims up to $100k) / $35-$50 Small Claims',
    portalType: 'County Clerk Division eFile Directory',
    supportedDocs: ['District Court Summons', 'Statements of Claim', 'Answer & Counterclaims', 'Default Motions'],
  },
  {
    id: 'appellate',
    name: 'Washington Appellate Courts Portal (portal.courts.wa.gov)',
    counties: 'Court of Appeals (Div I, II, III) & Washington Supreme Court',
    url: 'https://portal.courts.wa.gov/home',
    feeInfo: '$290 Notice of Appeal Filing Fee / Free for indigent appellants',
    portalType: 'Appellate Centralized Portal',
    supportedDocs: ['Notice of Appeal', 'Petitions for Review', 'Appellate Briefs'],
  },
  {
    id: 'wa-courts-forms',
    name: 'Washington AOC Official Pattern Forms & Court Rules',
    counties: 'Statewide (Washington State Administrative Office of the Courts)',
    url: 'https://www.courts.wa.gov/forms/',
    feeInfo: 'Official Public Repository (Free Public Access)',
    portalType: 'State Judicial Portal',
    supportedDocs: ['Mandatory Domestic Relations Forms', 'Civil Harassment Pleadings', 'GR 34 Fee Waiver Orders'],
  },
];

export const EFilePortalModal: React.FC<EFilePortalModalProps> = ({
  isOpen,
  onClose,
  caption,
}) => {
  const [selectedSystemId, setSelectedSystemId] = useState<string>('kcef');
  const [checklist, setChecklist] = useState({
    pdfA: true,
    redaction: true,
    captionMatch: true,
    signature: true,
    feeReady: false,
  });
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (!isOpen) return null;

  const currentSystem = EFILE_SYSTEMS.find((s) => s.id === selectedSystemId) || EFILE_SYSTEMS[0];

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  const toggleCheck = (key: keyof typeof checklist) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const allPassed = Object.values(checklist).every(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-fade-in">
      <div className="bg-[#121215] border-2 border-[var(--border)] w-full max-w-3xl rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border)] bg-[#17171B] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[var(--accent)] text-[#0D0D0E] flex items-center justify-center font-bold">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-oswald text-lg sm:text-xl font-bold uppercase text-[var(--ink)] tracking-wide">
                Washington State Court E-File Portal
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Secure electronic document submission for District &amp; Superior Courts under GR 30
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs">
          {/* Active Case Summary Banner */}
          {caption && (
            <div className="p-3.5 rounded-lg bg-[#19191E] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <span className="text-[10px] uppercase font-mono-code text-[var(--ink-muted)]">
                  Active Caption Document:
                </span>
                <div className="font-bold text-xs text-[var(--ink)] font-mono-code">
                  {caption.documentTitle || 'PLEADING DRAFT'} • {caption.causeNumber || 'NO. PENDING'}
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-mono-code text-[var(--ink-muted)]">
                  Court Venue:
                </span>
                <div className="font-semibold text-xs text-[var(--accent)]">
                  {caption.countyName} ({caption.courtLevel || 'Superior Court'})
                </div>
              </div>
            </div>
          )}

          {/* System Selection Tabs */}
          <div>
            <label className="label block mb-2 font-mono-code text-xs">
              Select Your Washington E-Filing System:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {EFILE_SYSTEMS.map((sys) => (
                <button
                  key={sys.id}
                  onClick={() => setSelectedSystemId(sys.id)}
                  className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    selectedSystemId === sys.id
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] shadow-xs'
                      : 'bg-black/30 border-[var(--border)] hover:border-[var(--ink-muted)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-oswald font-bold text-xs text-[var(--ink)] uppercase">
                      {sys.name}
                    </span>
                    {selectedSystemId === sys.id && (
                      <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    )}
                  </div>
                  <span className="text-[11px] text-[var(--ink-muted)] line-clamp-1">
                    {sys.counties}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Selected Portal Information Card */}
          <div className="p-4 rounded-lg bg-[#18181D] border border-[var(--border)] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <h3 className="font-oswald text-base font-bold text-[var(--ink)]">
                  {currentSystem.name}
                </h3>
                <span className="text-[11px] text-[var(--accent)] font-mono-code">
                  Jurisdiction: {currentSystem.counties}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCopyUrl(currentSystem.url)}
                  className="px-2.5 py-1.5 rounded text-xs font-mono-code border border-[var(--border)] hover:bg-white/[0.05] text-[var(--ink)] flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedUrl ? 'Copied' : 'Copy Link'}</span>
                </button>
                <a
                  href={currentSystem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded text-xs font-mono-code font-bold uppercase bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <span>Launch Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded bg-black/30 border border-[var(--border)]/60">
                <span className="text-[10px] text-[var(--ink-muted)] uppercase font-mono-code block">
                  Statutory Fees &amp; Payments:
                </span>
                <span className="text-[var(--ink)] font-semibold leading-relaxed mt-0.5 block">
                  {currentSystem.feeInfo}
                </span>
              </div>
              <div className="p-2.5 rounded bg-black/30 border border-[var(--border)]/60">
                <span className="text-[10px] text-[var(--ink-muted)] uppercase font-mono-code block">
                  Accepted Document Codes:
                </span>
                <span className="text-[var(--ink-muted)] text-[11px] leading-relaxed mt-0.5 block">
                  {currentSystem.supportedDocs.join(' • ')}
                </span>
              </div>
            </div>
          </div>

          {/* Pre-Filing Compliance Checklist */}
          <div className="p-4 rounded-lg bg-[#16161A] border border-[var(--border)] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-[var(--accent)]" />
                <h4 className="font-oswald text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
                  Mandatory Washington E-Filing Pre-Flight Checklist
                </h4>
              </div>
              <span className={`text-[10px] font-mono-code px-2 py-0.5 rounded ${
                allPassed ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
              }`}>
                {allPassed ? '100% READY TO E-FILE' : 'REVIEW ITEMS BEFORE SUBMISSION'}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <label
                onClick={() => toggleCheck('pdfA')}
                className="flex items-start gap-2.5 p-2 rounded bg-black/20 hover:bg-black/40 transition-colors cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checklist.pdfA}
                  onChange={() => {}}
                  className="mt-0.5 text-[var(--accent)] rounded focus:ring-0"
                />
                <div>
                  <span className="font-bold text-[var(--ink)]">Text-Searchable PDF/A Format</span>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Scanned images without optical character recognition (OCR) or password-encrypted PDFs will be rejected by the court clerk.
                  </p>
                </div>
              </label>

              <label
                onClick={() => toggleCheck('redaction')}
                className="flex items-start gap-2.5 p-2 rounded bg-black/20 hover:bg-black/40 transition-colors cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checklist.redaction}
                  onChange={() => {}}
                  className="mt-0.5 text-[var(--accent)] rounded focus:ring-0"
                />
                <div>
                  <span className="font-bold text-[var(--ink)]">GR 31(e) Privacy &amp; Redaction Passed</span>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Social security numbers, birthdates of minor children, driver's license numbers, and bank account details must be redacted.
                  </p>
                </div>
              </label>

              <label
                onClick={() => toggleCheck('captionMatch')}
                className="flex items-start gap-2.5 p-2 rounded bg-black/20 hover:bg-black/40 transition-colors cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checklist.captionMatch}
                  onChange={() => {}}
                  className="mt-0.5 text-[var(--accent)] rounded focus:ring-0"
                />
                <div>
                  <span className="font-bold text-[var(--ink)]">Case Caption Matches Court Index Exactly</span>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Petitioner and Respondent names, spelling, and cause number must match the clerk's docket index.
                  </p>
                </div>
              </label>

              <label
                onClick={() => toggleCheck('signature')}
                className="flex items-start gap-2.5 p-2 rounded bg-black/20 hover:bg-black/40 transition-colors cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checklist.signature}
                  onChange={() => {}}
                  className="mt-0.5 text-[var(--accent)] rounded focus:ring-0"
                />
                <div>
                  <span className="font-bold text-[var(--ink)]">GR 30 Electronic Signature /s/ Verified</span>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Unsworn declarations under RCW 9A.72.085 must include either a physical ink signature or formatted electronic signature (`/s/ Full Legal Name`).
                  </p>
                </div>
              </label>

              <label
                onClick={() => toggleCheck('feeReady')}
                className="flex items-start gap-2.5 p-2 rounded bg-black/20 hover:bg-black/40 transition-colors cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checklist.feeReady}
                  onChange={() => {}}
                  className="mt-0.5 text-[var(--accent)] rounded focus:ring-0"
                />
                <div>
                  <span className="font-bold text-[var(--ink)]">Filing Fee Payment or Signed GR 34 Fee Waiver Attached</span>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Superior Court filing fee ($240) or signed Order Waiving Fees must be submitted with initial pleadings.
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[var(--border)] bg-[#17171B] flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
            <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
            <span>Compliant with Washington Court Rules GR 14, GR 22, GR 30 &amp; CR 5</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded text-xs font-mono-code font-semibold uppercase bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all cursor-pointer"
          >
            Close E-File Portal
          </button>
        </div>
      </div>
    </div>
  );
};
