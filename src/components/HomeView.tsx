import React, { useState } from 'react';
import {
  Scale,
  FileText,
  Building2,
  Landmark,
  ShoppingCart,
  Calendar,
  ShieldAlert,
  Bot,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Download,
  Sparkles,
  Users,
  Lock,
  ShieldCheck,
  Briefcase,
} from 'lucide-react';
import { HeroBanner } from './HeroBanner';
import { CourtPacketModal } from './CourtPacketModal';
import { COURT_PACKETS } from '../data/courtPackets';
import { CaseCaption, FactEntry } from '../pleading';
import { generateDraftPleading, fetchPaidPacket } from '../pdfGenerator';
import { AdminAuthModal } from './AdminAuthModal';
import { HomeAuthPaymentHub } from './HomeAuthPaymentHub';
import { ConstructionReviewsSection } from './ConstructionReviewsSection';
import { downloadImageAsFormat, ImageDownloadFormat } from '../utils/imageDownload';

interface HomeViewProps {
  onNavigate: (
    tab:
      | 'home'
      | 'rights-builder'
      | 'states-atlas'
      | 'work'
      | 'grow'
      | 'practice'
      | 'court-cases'
      | 'forms'
      | 'district-court'
      | 'superior-court'
      | 'appeals'
      | 'checkout'
      | 'tools'
      | 'gemini-chat'
      | 'admin'
      | 'reviews',
    toolOption?: 'motion-deadline' | 'day-counter' | 'deadline' | 'redaction' | 'assistant'
  ) => void;
  onLoadPacket?: (caption: CaseCaption, facts: FactEntry[]) => void;
  isAdmin?: boolean;
  hasPurchased?: boolean;
  onUnlockAdmin?: () => void;
  onSimulatePurchase?: () => void;
  onPaymentVerified?: (sku?: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  onLoadPacket,
  isAdmin = false,
  hasPurchased = false,
  onUnlockAdmin,
  onSimulatePurchase,
  onPaymentVerified,
}) => {
  const [showAdminAuthModal, setShowAdminAuthModal] = useState<boolean>(false);
  const [selectedPacketModal, setSelectedPacketModal] = useState<'civil-packet' | 'family-packet' | 'custody-5050-packet' | null>(null);
  const [quickDownloadingId, setQuickDownloadingId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [downloadingAssetKey, setDownloadingAssetKey] = useState<string | null>(null);

  const notify = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 3500);
  };

  const handleDownloadAsset = async (
    srcUrl: string,
    baseFilename: string,
    format: ImageDownloadFormat,
    label: string
  ) => {
    const key = `${baseFilename}-${format}`;
    setDownloadingAssetKey(key);
    try {
      await downloadImageAsFormat(srcUrl, baseFilename, format);
      notify(`Downloaded ${label} as .${format.toUpperCase()}`);
    } catch (err) {
      console.error('Failed to download image:', err);
      notify(`Could not export ${label} as .${format.toUpperCase()}`);
    } finally {
      setDownloadingAssetKey(null);
    }
  };

  const handleQuickDownloadPacket = async (packetId: 'civil-packet' | 'family-packet' | 'custody-5050-packet') => {
    if (!hasPurchased && !isAdmin) {
      setSelectedPacketModal(packetId);
      return;
    }
    setQuickDownloadingId(packetId);
    try {
      const pkt = COURT_PACKETS[packetId];
      const token = localStorage.getItem('wa_pro_se_token');
      let blob: Blob;

      if (token) {
        try {
          blob = await fetchPaidPacket(token, pkt.defaultCaption, pkt.defaultFacts);
        } catch {
          const pdfBytes = await generateDraftPleading(pkt.defaultCaption, pkt.defaultFacts);
          blob = new Blob([pdfBytes], { type: 'application/pdf' });
        }
      } else {
        const pdfBytes = await generateDraftPleading(pkt.defaultCaption, pkt.defaultFacts);
        blob = new Blob([pdfBytes], { type: 'application/pdf' });
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `WA_${packetId.replace(/-/g, '_').toUpperCase()}_Official_Packet.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      console.error('Error quick downloading packet draft:', err);
    } finally {
      setQuickDownloadingId(null);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {statusNotice && (
        <div className="fixed top-16 right-6 z-50 bg-[#161618] border border-[var(--gold-400)] text-[var(--ink)] px-4 py-2.5 rounded-md shadow-2xl flex items-center gap-2.5 text-xs font-mono-code animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-[var(--gold-400)] shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* ===================================================================
          PANORAMIC ILLUMINATED HERO BANNER & LITIGANT LOGIN / SIGN UP PORTAL
          =================================================================== */}
      <HeroBanner variant="full" showBadges={true} />

      {/* Primary Home Page Litigant Account Login / Sign Up & Payment Verification Hub */}
      <HomeAuthPaymentHub
        hasPurchased={hasPurchased}
        onPaymentVerified={() => {
          if (onPaymentVerified) onPaymentVerified();
        }}
        onNavigateToCheckout={() => onNavigate('checkout')}
        onNavigateToForms={() => onNavigate('forms')}
        onSelectPacketModal={(pkt) => setSelectedPacketModal(pkt)}
        isAdmin={isAdmin}
      />

      {/* ===================================================================
          MASTER HERO PREVIEW (Washington Pleading Automation Suite)
          =================================================================== */}
      <header className="wa-hero shadow-2xl">
        {/* Combined App Logo Crest */}
        <div className="flex flex-col items-center gap-2.5 mb-3">
          <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-2xl overflow-hidden border border-[var(--gold-400)]/50 bg-[#0D0D0E] shadow-2xl">
            <img
              src="/src/assets/images/american_pro_se_square_icon_1798209891192.jpg"
              alt="American Pro Se Builder Square App Icon"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] font-mono-code">
            {(
              [
                {
                  label: 'Square Icon',
                  src: '/app-icon.jpg',
                  baseName: 'american-pro-se-builder-square-icon',
                },
                {
                  label: 'Logo',
                  src: '/app-logo.jpg',
                  baseName: 'american-pro-se-builder-logo',
                },
                {
                  label: 'Banner',
                  src: '/american-pro-se-banner.jpg',
                  baseName: 'american-pro-se-builder-banner',
                },
              ] as const
            ).map((asset) => (
              <div
                key={asset.baseName}
                className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#111113] border border-[var(--border)]"
              >
                <Download className="w-3 h-3 text-[var(--gold-400)] shrink-0" />
                <span className="text-[var(--ink-muted)] mr-1 whitespace-nowrap">
                  {asset.label}:
                </span>
                {(['jpg', 'jpeg', 'png'] as ImageDownloadFormat[]).map((fmt) => {
                  const key = `${asset.baseName}-${fmt}`;
                  const isBusy = downloadingAssetKey === key;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDownloadAsset(asset.src, asset.baseName, fmt, asset.label)}
                      className="px-1.5 py-0.5 rounded bg-[#161618] hover:bg-[var(--gold-400)]/20 border border-[var(--gold-400)]/30 text-[var(--gold-300)] hover:text-[var(--gold-200)] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 uppercase"
                    >
                      {isBusy ? '...' : fmt}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Hero Title & Tag */}
        <h1 className="wa-hero-title">American Pro Se Builder</h1>
        <p className="wa-hero-tag">50-State Constitutional Rights, Courts &amp; Pleading Suite</p>

        {/* Live Status Pills */}
        <div className="wa-pills">
          <span className="wa-pill live">
            <i className="wa-pill-dot" />
            Built to GR 14 standards
          </span>
          <span className="wa-pill text-[var(--gold-300)] border-[rgba(216,180,114,0.3)]">
            Forms only · GR 24(b)
          </span>
        </div>

        {/* Lede */}
        <p className="wa-lede">
          Statutory forms, Washington court pleading paper (GR 14), CR 6 deadline computation, and GR 22 redaction for Washington District &amp; Superior Courts.
        </p>

        {/* Action Buttons */}
        <div className="wa-acts">
          {isAdmin ? (
            <>
              <button
                id="hero-launch-matrix-btn"
                onClick={() => onNavigate('admin')}
                className="wa-btn primary bg-amber-500 hover:bg-amber-400 text-black border-amber-400 font-bold shadow-md"
                title="Open Owner Admin Console"
              >
                <ShieldCheck className="w-3.5 h-3.5 fill-current" />
                <span>Owner Admin Console</span>
              </button>
              <button
                id="hero-work-ai-btn"
                onClick={() => onNavigate('work')}
                className="wa-btn ghost border-[var(--gold-400)]/40 hover:border-[var(--gold-400)]"
                title="Open Work AI Legal Workspace"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--gold-400)]" />
                <span>Work AI Hub</span>
              </button>
              <button
                id="hero-full-suite-btn"
                onClick={() => onNavigate('court-cases')}
                className="wa-btn ghost border-[var(--gold-400)]/40 hover:border-[var(--gold-400)]"
                title="Explore Civil, Family Law & 50/50 Custody Court Suites"
              >
                <Scale className="w-3.5 h-3.5 text-[var(--gold-400)]" />
                <span>Court Suites</span>
              </button>
            </>
          ) : (
            <>
              <button
                id="hero-launch-matrix-btn"
                onClick={() => onNavigate('forms')}
                className="wa-btn primary"
                title="Launch Washington State Court Pleading Paper Generator (GR 14)"
              >
                <FileText className="w-3.5 h-3.5 fill-current" />
                <span>Court Pleading Builder</span>
              </button>
              <button
                id="hero-rights-builder-btn"
                onClick={() => onNavigate('rights-builder')}
                className="wa-btn ghost border-[var(--gold-400)]/60 hover:border-[var(--gold-300)]"
                title="Launch Defend Your Rights & Parse-Syntax [0–9] Builder"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--gold-400)]" />
                <span>Rights &amp; Syntax Builder</span>
              </button>
              <button
                id="hero-full-suite-btn"
                onClick={() => onNavigate('court-cases')}
                className="wa-btn ghost"
                title="Explore Civil, Family Law & 50/50 Custody Court Suites"
              >
                <Scale className="w-3.5 h-3.5 text-[var(--gold-400)]" />
                <span>Court Cases &amp; Packets</span>
              </button>
              <button
                id="hero-appeals-btn"
                onClick={() => onNavigate('appeals')}
                className="wa-btn ghost border-amber-500/40 hover:border-amber-400 text-amber-300"
                title="Washington Court Appeals (RAP/RALJ), Judicial Oaths (WA Const. Art. IV § 28) & Due Process"
              >
                <Landmark className="w-3.5 h-3.5 text-amber-400" />
                <span>Appeals &amp; Due Process</span>
              </button>
              <button
                id="hero-gemini-chat-btn"
                onClick={() => onNavigate('gemini-chat')}
                className="wa-btn primary border-[var(--gold-400)] text-[#0D0D0E] shadow-md"
                title="Open Washington Procedural AI Legal Assistant (Free)"
                style={{ background: 'linear-gradient(135deg, var(--gold-400) 0%, var(--gold-300) 100%)' }}
              >
                <Sparkles className="w-3.5 h-3.5 text-black" />
                <span>Gemini AI Chat</span>
              </button>
              <button
                id="hero-checkout-btn"
                onClick={() => onNavigate('checkout')}
                className="wa-btn ghost"
                title="Unlock Official Court Packets & Filable PDFs ($35 / $99)"
              >
                <ShoppingCart className="w-3.5 h-3.5 text-[var(--gold-400)]" />
                <span>{hasPurchased ? 'Manage Passes' : 'Court Pass ($35/$99)'}</span>
              </button>
              <button
                id="hero-admin-gate-btn"
                onClick={() => setShowAdminAuthModal(true)}
                className="p-2 rounded hover:bg-white/10 text-[var(--ink-muted)] hover:text-amber-400 transition-colors cursor-pointer"
                title="App Owner Administration Login (a1retailco00@gmail.com)"
              >
                <Lock className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>

        {/* Downstream Surfaces / Court Packets Section */}
        <div className="wa-demo">
          {/* Section Header */}
          <div className="text-center mb-6 space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--surface-sunken)] border border-[var(--gold-400)]/40 text-[var(--gold-300)] text-[10px] font-mono-code uppercase tracking-widest shadow-sm">
              <Scale className="w-3 h-3 text-[var(--gold-400)]" />
              <span>MANDATORY WASHINGTON PRO SE CASE PACKETS</span>
            </div>
            <h2 className="font-oswald text-xl sm:text-2xl font-bold text-[var(--ink)] tracking-wide">
              Civil Case, Family Court &amp; 50/50 Custody Suites
            </h2>
            <p className="text-xs text-[var(--ink-muted)] max-w-2xl mx-auto leading-relaxed">
              Instant access to verified pattern forms, Washington GR 14 pleading paper, calculation worksheets, and local rule filing requirements.
            </p>
          </div>

          {/* 3 Prominent Packet Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {/* 1. Civil Case Packet */}
            <div
              id="card-civil-case-packet"
              className="p-4 rounded-xl bg-[#0c1411] border border-sky-500/30 hover:border-sky-400/70 shadow-lg hover:shadow-sky-500/10 transition-all flex flex-col justify-between group cursor-pointer"
              onClick={() => setSelectedPacketModal('civil-packet')}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-mono-code font-bold uppercase tracking-wider bg-sky-500/10 text-sky-400 border border-sky-500/30">
                      Civil Action &amp; Defense
                    </span>
                    {hasPurchased || isAdmin ? (
                      <span className="text-[9px] font-mono-code px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 font-bold">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Unlocked
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono-code px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1 font-bold">
                        <Lock className="w-2.5 h-2.5" /> $99 Packet
                      </span>
                    )}
                  </div>
                  <Scale className="w-4 h-4 text-sky-400 opacity-80 group-hover:opacity-100 transition-opacity" />
                </div>

                <div>
                  <h3 className="font-oswald text-lg font-bold text-white group-hover:text-sky-300 transition-colors">
                    Civil Case Packet
                  </h3>
                  <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed mt-1">
                    District Court ($100k limit) &amp; Superior Court complaints, 20-day summons, affirmative defense answers, and fee waivers.
                  </p>
                </div>

                {/* Key Pattern Forms */}
                <div className="space-y-1.5 pt-1 border-t border-[var(--border)]">
                  <div className="text-[10px] font-mono-code text-[var(--gold-400)] uppercase font-semibold">
                    Included Mandatory Forms:
                  </div>
                  <div className="text-[11px] font-mono-code text-[var(--parchment)] space-y-1">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-sky-400 shrink-0" />
                      <span>CR 4 / CRLJ 01 - 20-Day Civil Summons</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-sky-400 shrink-0" />
                      <span>CR 7 - Verified Complaint &amp; Damages</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-sky-400 shrink-0" />
                      <span>CR 12 - Formal Answer &amp; Defenses</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-sky-400 shrink-0" />
                      <span>WPF GR 34 - Fee Waiver Declaration</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleQuickDownloadPacket('civil-packet');
                  }}
                  disabled={quickDownloadingId === 'civil-packet'}
                  className={`px-2.5 py-1.5 rounded border text-[11px] font-mono-code flex items-center gap-1 transition-colors cursor-pointer ${
                    hasPurchased || isAdmin
                      ? 'bg-black/40 hover:bg-black/70 border-sky-500/30 text-sky-300'
                      : 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/40 text-amber-300'
                  }`}
                  title={hasPurchased || isAdmin ? "Download Official PDF" : "Locked: Purchase Required"}
                >
                  {hasPurchased || isAdmin ? <Download className="w-3 h-3" /> : <Lock className="w-3 h-3 text-amber-400" />}
                  <span>{quickDownloadingId === 'civil-packet' ? 'Generating...' : hasPurchased || isAdmin ? 'PDF Official' : 'Unlock ($99)'}</span>
                </button>

                <span className="text-xs font-mono-code font-bold text-sky-400 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  <span>Open Packet</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>

            {/* 2. Family Court Packet */}
            <div
              id="card-family-court-packet"
              className="p-4 rounded-xl bg-[#141208] border border-[var(--gold-400)]/40 hover:border-[var(--gold-300)] shadow-lg hover:shadow-amber-500/10 transition-all flex flex-col justify-between group cursor-pointer"
              onClick={() => setSelectedPacketModal('family-packet')}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-mono-code font-bold uppercase tracking-wider bg-[var(--gold-400)]/10 text-[var(--gold-300)] border border-[var(--gold-400)]/30">
                      Divorce &amp; Dissolution
                    </span>
                    {hasPurchased || isAdmin ? (
                      <span className="text-[9px] font-mono-code px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 font-bold">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Unlocked
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono-code px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1 font-bold">
                        <Lock className="w-2.5 h-2.5" /> $99 Packet
                      </span>
                    )}
                  </div>
                  <FileText className="w-4 h-4 text-[var(--gold-400)] opacity-80 group-hover:opacity-100 transition-opacity" />
                </div>

                <div>
                  <h3 className="font-oswald text-lg font-bold text-white group-hover:text-[var(--gold-200)] transition-colors">
                    Family Court Packet
                  </h3>
                  <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed mt-1">
                    Complete Title 26 RCW dissolution suite with mandatory summons, 90-day waiting period compliance, and GR 22 sealed financial declarations.
                  </p>
                </div>

                {/* Key Pattern Forms */}
                <div className="space-y-1.5 pt-1 border-t border-[var(--border)]">
                  <div className="text-[10px] font-mono-code text-[var(--gold-400)] uppercase font-semibold">
                    Included Mandatory Forms:
                  </div>
                  <div className="text-[11px] font-mono-code text-[var(--parchment)] space-y-1">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-[var(--gold-400)] shrink-0" />
                      <span>FL Divorce 201 - Petition for Divorce</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-[var(--gold-400)] shrink-0" />
                      <span>FL Divorce 200 - Statutory Summons</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-[var(--gold-400)] shrink-0" />
                      <span>FL All Family 001 - Confidential Info (GR 22)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-[var(--gold-400)] shrink-0" />
                      <span>FL All Family 130 - Financial Declaration</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleQuickDownloadPacket('family-packet');
                  }}
                  disabled={quickDownloadingId === 'family-packet'}
                  className={`px-2.5 py-1.5 rounded border text-[11px] font-mono-code flex items-center gap-1 transition-colors cursor-pointer ${
                    hasPurchased || isAdmin
                      ? 'bg-black/40 hover:bg-black/70 border-[var(--gold-400)]/30 text-[var(--gold-300)]'
                      : 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/40 text-amber-300'
                  }`}
                  title={hasPurchased || isAdmin ? "Download Official PDF" : "Locked: Purchase Required"}
                >
                  {hasPurchased || isAdmin ? <Download className="w-3 h-3" /> : <Lock className="w-3 h-3 text-amber-400" />}
                  <span>{quickDownloadingId === 'family-packet' ? 'Generating...' : hasPurchased || isAdmin ? 'PDF Official' : 'Unlock ($99)'}</span>
                </button>

                <span className="text-xs font-mono-code font-bold text-[var(--gold-300)] flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  <span>Open Packet</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>

            {/* 3. 50/50 Custody Packet */}
            <div
              id="card-custody-5050-packet"
              className="p-4 rounded-xl bg-[#091712] border border-emerald-500/40 hover:border-emerald-400 shadow-lg hover:shadow-emerald-500/10 transition-all flex flex-col justify-between group cursor-pointer"
              onClick={() => setSelectedPacketModal('custody-5050-packet')}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-mono-code font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      50/50 Equal Custody
                    </span>
                    {hasPurchased || isAdmin ? (
                      <span className="text-[9px] font-mono-code px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 font-bold">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Unlocked
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono-code px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1 font-bold">
                        <Lock className="w-2.5 h-2.5" /> $99 Packet
                      </span>
                    )}
                  </div>
                  <Users className="w-4 h-4 text-emerald-400 opacity-80 group-hover:opacity-100 transition-opacity" />
                </div>

                <div>
                  <h3 className="font-oswald text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">
                    50/50 Custody Packet
                  </h3>
                  <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed mt-1">
                    Equal shared residential schedule (2-2-3 rotation, 2-2-5-5, alternating weeks), joint decision-making, and alternate-year holiday matrices.
                  </p>
                </div>

                {/* Key Pattern Forms */}
                <div className="space-y-1.5 pt-1 border-t border-[var(--border)]">
                  <div className="text-[10px] font-mono-code text-[var(--gold-400)] uppercase font-semibold">
                    Included Custody Tools:
                  </div>
                  <div className="text-[11px] font-mono-code text-[var(--parchment)] space-y-1">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>FL All Family 140 - Proposed Parenting Plan</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>2-2-3 &amp; 2-2-5-5 Visual Schedules</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>50/50 Joint Legal Authority Protocols</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>Alternate Year Holiday &amp; Vacation Matrix</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleQuickDownloadPacket('custody-5050-packet');
                  }}
                  disabled={quickDownloadingId === 'custody-5050-packet'}
                  className={`px-2.5 py-1.5 rounded border text-[11px] font-mono-code flex items-center gap-1 transition-colors cursor-pointer ${
                    hasPurchased || isAdmin
                      ? 'bg-black/40 hover:bg-black/70 border-emerald-500/30 text-emerald-300'
                      : 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/40 text-amber-300'
                  }`}
                  title={hasPurchased || isAdmin ? "Download Official PDF" : "Locked: Purchase Required"}
                >
                  {hasPurchased || isAdmin ? <Download className="w-3 h-3" /> : <Lock className="w-3 h-3 text-amber-400" />}
                  <span>{quickDownloadingId === 'custody-5050-packet' ? 'Generating...' : hasPurchased || isAdmin ? 'PDF Official' : 'Unlock ($99)'}</span>
                </button>

                <span className="text-xs font-mono-code font-bold text-emerald-400 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  <span>Open Packet</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </div>

          {/* Unified Workspace Quick-Launch Bar (Work AI · Matters · Appeals · Gemini AI) */}
          <div className="mt-6 pt-5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-oswald text-lg font-bold text-white uppercase tracking-wide">
                Unified Legal Workspace &amp; AI Assistants
              </h3>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Launch Work AI (Editor, Docket, Library), track Matters &amp; Jurisdictions, or open the full Appeals &amp; Due Process workflow.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('rights-builder')}
                className="px-3.5 py-2 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Rights &amp; Syntax</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('states-atlas')}
                className="px-3.5 py-2 rounded-[4px] bg-[#161618] hover:bg-white/[0.06] border border-[var(--accent)]/50 text-xs font-mono-code font-semibold text-[var(--accent)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Landmark className="w-3.5 h-3.5" />
                <span>50 States &amp; Rights</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('work')}
                className="px-3.5 py-2 rounded-[4px] bg-[#161618] hover:bg-white/[0.06] border border-[var(--border)] text-xs font-mono-code font-semibold text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Scale className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Open Work AI</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('practice')}
                className="px-3.5 py-2 rounded-[4px] bg-[#161618] hover:bg-white/[0.06] border border-[var(--border)] text-xs font-mono-code font-semibold text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Briefcase className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Matters &amp; Manage</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('appeals')}
                className="px-3.5 py-2 rounded-[4px] bg-[#161618] hover:bg-white/[0.06] border border-amber-500/40 text-xs font-mono-code font-semibold text-amber-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Landmark className="w-3.5 h-3.5 text-amber-400" />
                <span>Appeals &amp; Due Process</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('gemini-chat')}
                className="px-3.5 py-2 rounded-[4px] bg-[#161618] hover:bg-white/[0.06] border border-[var(--border)] text-xs font-mono-code font-semibold text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Gemini AI Chat</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ===================================================================
          PRIMARY LEGAL WORKFLOW CARDS
          =================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
        {/* Court Cases */}
        <div
          id="nav-card-court-cases"
          onClick={() => onNavigate('court-cases')}
          className="group p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--gold-400)] hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-[6px] bg-[var(--accent-soft)] flex items-center justify-center text-[var(--gold-300)] mb-3 group-hover:scale-105 transition-transform">
              <Scale className="w-5 h-5" />
            </div>
            <h3 className="font-oswald text-lg font-bold text-[var(--ink)] group-hover:text-[var(--gold-300)] transition-colors">
              Court Cases
            </h3>
            <p className="text-xs text-[var(--ink-muted)] mt-1.5 leading-relaxed">
              Divorce, custody, small claims, civil disputes, eviction defense, and protection orders with step-by-step procedural roadmaps.
            </p>
          </div>
          <div className="pt-4 mt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-mono-code text-[var(--gold-300)]">
            <span>Browse 7 Categories</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* Mandatory Forms */}
        <div
          id="nav-card-forms"
          onClick={() => onNavigate('forms')}
          className="group p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--gold-400)] hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-[6px] bg-[var(--accent-soft)] flex items-center justify-center text-[var(--gold-300)] mb-3 group-hover:scale-105 transition-transform">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="font-oswald text-lg font-bold text-[var(--ink)] group-hover:text-[var(--gold-300)] transition-colors">
              Forms &amp; Pleading Builder
            </h3>
            <p className="text-xs text-[var(--ink-muted)] mt-1.5 leading-relaxed">
              Washington State Pattern Forms and GR 14 court pleading paper format aligned with Washington State Law to protect your rights.
            </p>
          </div>
          <div className="pt-4 mt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-mono-code text-[var(--gold-300)]">
            <span>Open Pleading Generator</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* District Court */}
        <div
          id="nav-card-district-court"
          onClick={() => onNavigate('district-court')}
          className="group p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--gold-400)] hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-[6px] bg-[var(--accent-soft)] flex items-center justify-center text-[var(--gold-300)] mb-3 group-hover:scale-105 transition-transform">
              <Building2 className="w-5 h-5" />
            </div>
            <h3 className="font-oswald text-lg font-bold text-[var(--ink)] group-hover:text-[var(--gold-300)] transition-colors">
              District Court
            </h3>
            <p className="text-xs text-[var(--ink-muted)] mt-1.5 leading-relaxed">
              Courts of limited jurisdiction. Small claims up to $10,000, civil claims up to $100,000, traffic infractions, and anti-harassment.
            </p>
          </div>
          <div className="pt-4 mt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-mono-code text-[var(--gold-300)]">
            <span>District Court Hub</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* Superior Court */}
        <div
          id="nav-card-superior-court"
          onClick={() => onNavigate('superior-court')}
          className="group p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--gold-400)] hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-[6px] bg-[var(--accent-soft)] flex items-center justify-center text-[var(--gold-300)] mb-3 group-hover:scale-105 transition-transform">
              <Landmark className="w-5 h-5" />
            </div>
            <h3 className="font-oswald text-lg font-bold text-[var(--ink)] group-hover:text-[var(--gold-300)] transition-colors">
              Superior Court
            </h3>
            <p className="text-xs text-[var(--ink-muted)] mt-1.5 leading-relaxed">
              General jurisdiction. Family law, dissolution of marriage, parenting plans, major civil &gt; $100k, probate, and Title 26 RCW.
            </p>
          </div>
          <div className="pt-4 mt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-mono-code text-[var(--gold-300)]">
            <span>Superior Court Hub</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </div>

      {/* ===================================================================
          DISTRICT COURT VS. SUPERIOR COURT JURISDICTION COMPARISON
          =================================================================== */}
      <div className="p-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <div>
            <h2 className="font-oswald text-xl font-bold text-[var(--ink)] uppercase">
              Which Court Has Jurisdiction Over Your Case?
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Filing in the incorrect court can result in dismissal or transfer delays. Check statutory thresholds:
            </p>
          </div>
          <span className="text-[11px] font-mono-code px-2.5 py-1 rounded bg-black/40 border border-[var(--border)] text-[var(--gold-300)]">
            Washington Court Hierarchy
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {/* District Court Box */}
          <div className="p-4 rounded-md border border-[var(--border)] bg-black/30 space-y-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[var(--gold-400)]" />
              <h4 className="font-bold text-sm text-[var(--ink)]">District Court (Limited Jurisdiction)</h4>
            </div>
            <ul className="space-y-2 text-xs text-[var(--ink-muted)]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--forest-300)] mt-0.5 shrink-0" />
                <span><strong>Small Claims:</strong> Dollar claims up to $10,000 (No attorneys allowed without court permission).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--forest-300)] mt-0.5 shrink-0" />
                <span><strong>Civil Lawsuits:</strong> Breach of contract, personal injury up to $100,000 (RCW 3.66.020).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--forest-300)] mt-0.5 shrink-0" />
                <span><strong>Protection Orders:</strong> Anti-harassment and stalking (unless connected to divorce/children).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--forest-300)] mt-0.5 shrink-0" />
                <span><strong>Traffic &amp; Infractions:</strong> Contested hearings for municipal and state citations.</span>
              </li>
            </ul>
            <button
              onClick={() => onNavigate('district-court')}
              className="w-full mt-2 py-1.5 rounded text-xs font-mono-code font-semibold border border-[var(--border)] hover:bg-white/[0.04] text-[var(--ink)] cursor-pointer"
            >
              View District Court Procedures &rarr;
            </button>
          </div>

          {/* Superior Court Box */}
          <div className="p-4 rounded-md border border-[var(--border)] bg-black/30 space-y-3">
            <div className="flex items-center gap-2">
              <Landmark className="w-4 h-4 text-[var(--gold-400)]" />
              <h4 className="font-bold text-sm text-[var(--ink)]">Superior Court (General Jurisdiction)</h4>
            </div>
            <ul className="space-y-2 text-xs text-[var(--ink-muted)]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--forest-300)] mt-0.5 shrink-0" />
                <span><strong>Family Law / Title 26:</strong> Divorce, legal separation, child custody, parenting plans, child support.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--forest-300)] mt-0.5 shrink-0" />
                <span><strong>Major Civil Litigation:</strong> Any claim where amount in controversy exceeds $100,000.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--forest-300)] mt-0.5 shrink-0" />
                <span><strong>Real Property &amp; Equity:</strong> Land title disputes, quiet title, and residential unlawful detainer (evictions).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--forest-300)] mt-0.5 shrink-0" />
                <span><strong>Probate &amp; Guardianship:</strong> Estate administration, will contests, vulnerable adult protection.</span>
              </li>
            </ul>
            <button
              onClick={() => onNavigate('superior-court')}
              className="w-full mt-2 py-1.5 rounded text-xs font-mono-code font-semibold border border-[var(--border)] hover:bg-white/[0.04] text-[var(--ink)] cursor-pointer"
            >
              View Superior Court Procedures &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* ===================================================================
          LITIGANT TOOLS BAR
          =================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          onClick={() => onNavigate('tools', 'motion-deadline')}
          className="p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--gold-400)] transition-all cursor-pointer flex items-start gap-3"
        >
          <div className="p-2 rounded bg-[var(--accent-soft)] text-[var(--gold-400)] shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-sm text-[var(--ink)]">Motion &amp; CR 6 Deadline Calculator</h4>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
               Computes CR 6 response &amp; reply cutoffs by county and document type, skipping legal holidays &amp; weekends.
            </p>
          </div>
        </div>

        <div
          onClick={() => onNavigate('tools', 'redaction')}
          className="p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--gold-400)] transition-all cursor-pointer flex items-start gap-3"
        >
          <div className="p-2 rounded bg-[var(--accent-soft)] text-[var(--gold-400)] shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-sm text-[var(--ink)]">GR 22 Redaction Scanner</h4>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
               Scans declarations to catch SSNs, DOBs, and account numbers before filing into public records.
            </p>
          </div>
        </div>

        <div
          onClick={() => onNavigate('tools', 'assistant')}
          className="p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--gold-400)] transition-all cursor-pointer flex items-start gap-3"
        >
          <div className="p-2 rounded bg-[var(--accent-soft)] text-[var(--gold-400)] shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-sm text-[var(--ink)]">Procedural AI Assistant</h4>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
               Answers Washington court rule questions, form names, and filing rules under GR 24 guidelines.
            </p>
          </div>
        </div>
      </div>

      {/* ===================================================================
          CONSTRUCTION TRADES REVIEWS, RATINGS & PAYPAL DONATION SECTION
          =================================================================== */}
      <ConstructionReviewsSection onNotify={(msg) => notify(msg)} />

      {/* ===================================================================
          NOTICE / GR 24 DISCLAIMER BANNER
          =================================================================== */}
      <div className="p-4 rounded-md border border-[var(--border)] bg-black/40 flex items-start gap-3 text-xs text-[var(--ink-muted)]">
        <HelpCircle className="w-4 h-4 text-[var(--gold-400)] shrink-0 mt-0.5" />
        <p>
          <strong>Notice for Pro Se Litigants:</strong> This application provides self-help procedural resources, mandatory pattern form templates, and document generation tools. It does not provide legal advice or establish an attorney-client relationship. If you need substantive legal advice, consult a licensed attorney or your county court's Family Law Facilitator.
        </p>
      </div>

      {/* Admin Authentication Modal */}
      <AdminAuthModal
        isOpen={showAdminAuthModal}
        onClose={() => setShowAdminAuthModal(false)}
        onAuthenticated={() => {
          setShowAdminAuthModal(false);
          if (onUnlockAdmin) onUnlockAdmin();
          onNavigate('admin');
        }}
      />

      {/* Court Packet Detail Modal */}
      {selectedPacketModal && (
        <CourtPacketModal
          packetId={selectedPacketModal}
          onClose={() => setSelectedPacketModal(null)}
          hasPurchased={hasPurchased || isAdmin}
          onPaymentVerified={() => {
            if (onSimulatePurchase) onSimulatePurchase();
          }}
          onLoadIntoBuilder={(caption, facts) => {
            if (onLoadPacket) {
              onLoadPacket(caption, facts);
            } else {
              onNavigate('forms');
            }
          }}
          onNavigateToCheckout={() => onNavigate('checkout')}
        />
      )}
    </div>
  );
};
