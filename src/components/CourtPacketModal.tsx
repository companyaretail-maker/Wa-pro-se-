import React, { useState } from 'react';
import {
  X,
  FileText,
  Scale,
  Calendar,
  ShieldCheck,
  Download,
  ArrowRight,
  CheckCircle2,
  Clock,
  Users,
  HeartHandshake,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Printer,
  Sparkles,
  Layers,
  Lock,
  CreditCard,
  KeyRound,
  Loader2,
} from 'lucide-react';
import { COURT_PACKETS, CourtPacketData } from '../data/courtPackets';
import { CaseCaption, FactEntry, captionErrors } from '../pleading';
import { generateDraftPleading, fetchPaidPacket } from '../pdfGenerator';
import { auth, db } from '../firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

interface CourtPacketModalProps {
  packetId: 'civil-packet' | 'family-packet' | 'custody-5050-packet' | null;
  onClose: () => void;
  onLoadIntoBuilder?: (caption: CaseCaption, facts: FactEntry[]) => void;
  onNavigateToCheckout?: () => void;
  hasPurchased?: boolean;
  onPaymentVerified?: (sku: string, token: string) => void;
}

export const CourtPacketModal: React.FC<CourtPacketModalProps> = ({
  packetId,
  onClose,
  onLoadIntoBuilder,
  onNavigateToCheckout,
  hasPurchased = false,
  onPaymentVerified,
}) => {
  if (!packetId) return null;
  const packet = COURT_PACKETS[packetId];
  if (!packet) return null;

  const [activeTab, setActiveTab] = useState<'overview' | 'schedule' | 'pleading'>('overview');
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>('schedule-223');
  const [caption, setCaption] = useState<CaseCaption>(packet.defaultCaption);
  const [facts, setFacts] = useState<FactEntry[]>(packet.defaultFacts);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  // Payment Verification State
  const [localVerified, setLocalVerified] = useState<boolean>(hasPurchased);
  const [verifyInput, setVerifyInput] = useState<string>('');
  const [isVerifyingPayment, setIsVerifyingPayment] = useState<boolean>(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifySuccess, setVerifySuccess] = useState<string | null>(null);

  const isUnlocked = hasPurchased || localVerified;

  const handleVerifyPayment = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanId = verifyInput.trim();
    if (!cleanId) {
      setVerifyError('Please enter your PayPal Transaction ID or Order Number.');
      return;
    }

    setIsVerifyingPayment(true);
    setVerifyError(null);
    setVerifySuccess(null);

    try {
      const res = await fetch('/api/payment/verify-packet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactionId: cleanId,
          sku: 'FULL_PACKET',
          email: auth.currentUser?.email || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Payment verification failed.');
      }

      // Save token locally
      localStorage.setItem('wa_pro_se_token', data.token);
      localStorage.setItem('wa_pro_se_purchased', 'true');
      setLocalVerified(true);
      setVerifySuccess('✓ Payment Verified! Packet has been unlocked for your account.');

      // Sync to Firebase if user is logged in
      if (auth.currentUser) {
        try {
          await setDoc(doc(db, `users/${auth.currentUser.uid}`), { email: auth.currentUser.email }, { merge: true });
          await setDoc(doc(db, `users/${auth.currentUser.uid}/purchases/${cleanId}`), {
            sku: data.sku || 'FULL_PACKET',
            token: data.token,
            orderId: cleanId,
            verifiedAt: serverTimestamp(),
          });
        } catch (fbErr) {
          console.error('Failed to sync verified purchase to Firebase:', fbErr);
        }
      }

      if (onPaymentVerified) {
        onPaymentVerified(data.sku || 'FULL_PACKET', data.token);
      }
    } catch (err: any) {
      setVerifyError(err.message || 'Verification failed. Please check your transaction number.');
    } finally {
      setIsVerifyingPayment(false);
    }
  };

  const selectedSchedule = packet.custodySchedules?.find((s) => s.id === selectedScheduleId);

  const handleDownloadPdf = async () => {
    if (!isUnlocked) {
      setVerifyError('Payment verification required: Please enter your PayPal Transaction ID or complete payment to download official court documents.');
      setActiveTab('overview');
      return;
    }

    setIsGeneratingPdf(true);
    try {
      const token = localStorage.getItem('wa_pro_se_token');
      let blob: Blob;

      if (token) {
        try {
          blob = await fetchPaidPacket(token, caption, facts);
        } catch (fetchErr) {
          console.warn('Fallback to local pleading generator:', fetchErr);
          const pdfBytes = await generateDraftPleading(caption, facts);
          blob = new Blob([pdfBytes], { type: 'application/pdf' });
        }
      } else {
        const pdfBytes = await generateDraftPleading(caption, facts);
        blob = new Blob([pdfBytes], { type: 'application/pdf' });
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `WA_${packet.id.replace(/-/g, '_').toUpperCase()}_Official_Packet.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3500);
    } catch (err) {
      console.error('Error generating PDF:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleExportText = () => {
    if (!isUnlocked) {
      setVerifyError('Payment verification required: Please verify your payment to export the packet summary and pleadings.');
      setActiveTab('overview');
      return;
    }

    const textLines = [
      `WASHINGTON STATE PRO SE COURT PACKET: ${packet.title.toUpperCase()}`,
      `Statutory Authority: ${packet.statutoryAuthority}`,
      `Court Jurisdiction: ${packet.court}`,
      `Generated: ${new Date().toLocaleDateString()}`,
      '='.repeat(70),
      '',
      'IN THE SUPERIOR/DISTRICT COURT OF THE STATE OF WASHINGTON',
      `FOR THE COUNTY OF ${caption.countyName.toUpperCase()}`,
      '',
      `${caption.petitionerName},`,
      '           Petitioner/Plaintiff,',
      '     vs.                               NO. ' + (caption.causeNumber || '25-2-XXXXX-X'),
      `${caption.respondentName},`,
      '           Respondent/Defendant.      ' + caption.documentTitle,
      '',
      'STATEMENT OF FACTS AND STATUTORY BASIS:',
      ...facts.map((f, i) => `${i + 1}. [${f.date}] ${f.desc}`),
      '',
      'MANDATORY PERJURY DECLARATION (RCW 9A.72.085):',
      'I declare under penalty of perjury under the laws of the State of Washington that the foregoing is true and correct.',
      `Signed at ${caption.signedAtCity}, ${caption.signedAtState} on ${new Date().toLocaleDateString()}.`,
      '',
      `Declarant Signature: _______________________ (${caption.declarantName})`,
      '='.repeat(70),
      '',
      'MANDATORY PATTERN FORMS INCLUDED IN THIS PACKET:',
      ...packet.mandatoryForms.map((f) => `- [${f.code}] ${f.title}: ${f.mandatoryReason}`),
    ];

    if (packet.custodySchedules) {
      textLines.push(
        '',
        '='.repeat(70),
        '50/50 CUSTODY SCHEDULE & DECISION MAKING PROVISIONS:',
        ...packet.custodySchedules.map((s) => `Schedule: ${s.name}\nPattern: ${s.pattern}\nExchange: ${s.exchangeTimes}\n`)
      );
    }

    const blob = new Blob([textLines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `WA_${packet.id}_Packet_Summary.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleOpenInBuilder = () => {
    if (!isUnlocked) {
      setVerifyError('Payment verification required: Please verify your payment to load court packet pleadings into the Washington Pleading Builder.');
      setActiveTab('overview');
      return;
    }

    if (onLoadIntoBuilder) {
      onLoadIntoBuilder(caption, facts);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative max-w-5xl w-full bg-[#0d1210] border border-[var(--gold-400)]/40 rounded-xl overflow-hidden shadow-2xl animate-fade-in my-auto flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Ribbon */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 bg-[#111815] border-b border-[var(--border)] shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center font-bold shadow-md shrink-0"
              style={{
                backgroundColor: `${packet.accentColor}20`,
                border: `1px solid ${packet.accentColor}50`,
                color: packet.accentColor,
              }}
            >
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-mono-code font-bold uppercase tracking-wider"
                  style={{
                    backgroundColor: `${packet.accentColor}15`,
                    color: packet.accentColor,
                    border: `1px solid ${packet.accentColor}30`,
                  }}
                >
                  {packet.badge}
                </span>
                <span className="text-[11px] font-mono-code text-[var(--ink-muted)]">
                  {packet.court}
                </span>
              </div>
              <h2 className="font-oswald text-xl sm:text-2xl font-bold text-[var(--ink)] tracking-wide">
                {packet.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isUnlocked ? (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-mono-code font-bold uppercase tracking-wider">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Verified &amp; Unlocked</span>
              </span>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-mono-code font-bold uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>Payment Required</span>
              </span>
            )}

            <button
              onClick={onClose}
              className="p-1.5 rounded-md bg-white/5 hover:bg-white/10 text-[var(--ink-muted)] hover:text-white transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Subtabs */}
        <div className="px-6 py-2.5 bg-[#0b100e] border-b border-[var(--border)] flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1.5 rounded text-xs font-mono-code uppercase font-semibold tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'overview'
                ? 'bg-[var(--gold-400)] text-[#0d1210] shadow-sm'
                : 'text-[var(--ink-muted)] hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Mandatory Forms &amp; Checklist</span>
          </button>

          {packet.custodySchedules && (
            <button
              onClick={() => setActiveTab('schedule')}
              className={`px-3 py-1.5 rounded text-xs font-mono-code uppercase font-semibold tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'schedule'
                  ? 'bg-[var(--gold-400)] text-[#0d1210] shadow-sm'
                  : 'text-[var(--ink-muted)] hover:text-white'
              }`}
            >
              {isUnlocked ? (
                <Calendar className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>50/50 Residential Schedules &amp; Holidays</span>
              {!isUnlocked && (
                <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 ml-1">
                  Locked
                </span>
              )}
            </button>
          )}

          <button
            onClick={() => setActiveTab('pleading')}
            className={`px-3 py-1.5 rounded text-xs font-mono-code uppercase font-semibold tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'pleading'
                ? 'bg-[var(--gold-400)] text-[#0d1210] shadow-sm'
                : 'text-[var(--ink-muted)] hover:text-white'
            }`}
          >
            {isUnlocked ? (
              <Printer className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span>WA Court Pleading Draft (GR 14)</span>
            {!isUnlocked && (
              <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 ml-1">
                Locked
              </span>
            )}
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Payment Verification Banner when locked */}
          {!isUnlocked && (
            <div className="p-5 rounded-xl bg-gradient-to-br from-[#1a150c] to-[#0f1412] border-2 border-amber-500/40 shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-oswald text-lg font-bold text-amber-300 uppercase tracking-wide">
                      Payment Verification Required To Unlock Packet
                    </h3>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Downloading court-ready Washington pleadings and loading data into the builder requires a verified Washington Court Packet purchase ($99 Full Packet or $35 Single Form).
                    </p>
                  </div>
                </div>

                <a
                  href="https://www.paypal.com/ncp/payment/EP4WWNHKNRVAA"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-lg bg-[#FFC439] hover:bg-[#F4BB33] text-black font-bold text-xs font-mono-code uppercase tracking-wider flex items-center gap-1.5 shrink-0 shadow-md transition-transform hover:-translate-y-0.5"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Pay $99 On PayPal</span>
                  <ExternalLink className="w-3.5 h-3.5 ml-0.5" />
                </a>
              </div>

              {/* Transaction ID Verification Form */}
              <form onSubmit={handleVerifyPayment} className="pt-3 border-t border-amber-500/20 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <KeyRound className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={verifyInput}
                    onChange={(e) => setVerifyInput(e.target.value)}
                    placeholder="Already paid? Enter PayPal Transaction ID or Order # (e.g. 9AB12345CD67890E)"
                    className="w-full pl-9 pr-3 py-2 bg-black/60 border border-amber-500/30 rounded-lg text-xs font-mono-code text-white placeholder-[var(--ink-muted)]/70 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isVerifyingPayment}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-mono-code font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 transition-colors"
                >
                  {isVerifyingPayment ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Verify &amp; Unlock Packet</span>
                    </>
                  )}
                </button>
              </form>

              {verifyError && (
                <div className="p-2.5 rounded bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{verifyError}</span>
                </div>
              )}

              {verifySuccess && (
                <div className="p-2.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{verifySuccess}</span>
                </div>
              )}
            </div>
          )}
          {/* TAB 1: OVERVIEW & FORMS */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Summary Banner */}
              <div className="p-4 rounded-lg bg-[#141f1a] border border-[var(--gold-400)]/30 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-code text-[var(--gold-300)]">
                  <span>STATUTORY CITATION: {packet.statutoryAuthority}</span>
                  <span className="text-[var(--forest-300)] font-semibold">FILING FEE: {packet.estimatedFee}</span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--ink)] leading-relaxed">
                  {packet.description}
                </p>
              </div>

              {/* Mandatory Forms Table */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-oswald text-base font-bold text-[var(--gold-200)] uppercase tracking-wider flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[var(--gold-400)]" />
                    Mandatory Washington Pattern Forms (WPF) in this Packet
                  </h3>
                  <span className="text-[11px] font-mono-code text-[var(--ink-muted)]">
                    {packet.mandatoryForms.length} Required Pleadings
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {packet.mandatoryForms.map((form) => (
                    <div
                      key={form.code}
                      className="p-3.5 rounded-lg bg-[#0e1613] border border-[var(--border)] hover:border-[var(--gold-400)]/40 transition-all space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded bg-black/40 text-[10px] font-mono-code font-bold text-[var(--gold-300)] border border-[var(--gold-400)]/20">
                          {form.code}
                        </span>
                        {form.statutoryRef && (
                          <span className="text-[10px] font-mono-code text-[var(--ink-muted)]">
                            {form.statutoryRef}
                          </span>
                        )}
                      </div>
                      <h4 className="font-medium text-xs text-[var(--ink)]">
                        {form.title}
                      </h4>
                      <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
                        {form.mandatoryReason}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Procedural Step Checklist */}
              <div className="space-y-3 pt-2">
                <h3 className="font-oswald text-base font-bold text-[var(--gold-200)] uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[var(--forest-300)]" />
                  Statutory Filing Sequence &amp; Court Deadlines
                </h3>

                <div className="space-y-2.5">
                  {packet.filingSteps.map((step) => (
                    <div
                      key={step.step}
                      className="flex items-start gap-3 p-3 rounded-lg bg-black/30 border border-[var(--border)]"
                    >
                      <div className="w-6 h-6 rounded-full bg-[var(--forest-400)]/20 text-[var(--forest-200)] border border-[var(--forest-400)]/30 flex items-center justify-center text-xs font-bold font-mono-code shrink-0 mt-0.5">
                        {step.step}
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-xs font-semibold text-[var(--ink)] font-oswald tracking-wide">
                          {step.title}
                        </div>
                        <div className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
                          {step.description}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: 50/50 CUSTODY SCHEDULES (IF CUSTODY PACKET) */}
          {activeTab === 'schedule' && packet.custodySchedules && (
            !isUnlocked ? (
              <div className="p-8 rounded-xl bg-gradient-to-br from-[#1a150c] to-[#0c120f] border-2 border-amber-500/50 text-center space-y-5 animate-fade-in my-6">
                <div className="w-16 h-16 rounded-full bg-amber-500/20 border-2 border-amber-500/40 flex items-center justify-center text-amber-400 mx-auto shadow-lg">
                  <Lock className="w-8 h-8" />
                </div>
                <div className="max-w-xl mx-auto space-y-2">
                  <h3 className="font-oswald text-2xl font-bold text-amber-300 uppercase tracking-wide">
                    50/50 Custody Schedules &amp; Holiday Matrix Locked
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                    Access to statutory 50/50 residential schedules (2-2-3, 2-2-5-5, Week-on/Week-off), RCW 26.09.187 decision-making protocols, and alternating holiday schedules requires a verified Washington Court Pass.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <a
                    href="https://www.paypal.com/ncp/payment/EP4WWNHKNRVAA"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 rounded-lg bg-[#FFC439] hover:bg-[#F4BB33] text-black font-bold text-xs font-mono-code uppercase tracking-wider flex items-center gap-2 shadow-lg transition-transform hover:-translate-y-0.5"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Unlock For $99 On PayPal</span>
                    <ExternalLink className="w-3.5 h-3.5 ml-0.5" />
                  </a>
                  {onNavigateToCheckout && (
                    <button
                      onClick={() => {
                        onClose();
                        onNavigateToCheckout();
                      }}
                      className="px-4 py-2.5 rounded-lg border border-[var(--border)] bg-white/5 hover:bg-white/10 text-white font-mono-code text-xs uppercase tracking-wider cursor-pointer"
                    >
                      View All Plans ($35 / $99)
                    </button>
                  )}
                </div>
                <p className="text-[11px] font-mono-code text-amber-400/80">
                  Already paid? Use the verification form at the top to enter your PayPal Transaction ID or Order Number.
                </p>
              </div>
            ) : (
            <div className="space-y-6">
              {/* Schedule Pattern Selector */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-oswald text-base font-bold text-[var(--gold-200)] uppercase tracking-wider flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[var(--gold-400)]" />
                    Select 50/50 Equal Residential Schedule Pattern
                  </h3>
                  <span className="text-[11px] font-mono-code text-[var(--forest-300)]">
                    RCW 26.09.187 Standard
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {packet.custodySchedules.map((sched) => {
                    const isSelected = selectedScheduleId === sched.id;
                    return (
                      <div
                        key={sched.id}
                        onClick={() => setSelectedScheduleId(sched.id)}
                        className={`p-3.5 rounded-lg border text-left cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-[#14261f] border-[var(--forest-300)] shadow-lg'
                            : 'bg-[#0e1613] border-[var(--border)] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className={`text-xs font-bold font-oswald tracking-wide ${isSelected ? 'text-[var(--forest-200)]' : 'text-[var(--ink)]'}`}>
                            {sched.name.split('(')[0]}
                          </span>
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-[var(--forest-300)] shrink-0" />}
                        </div>
                        <p className="text-[11px] text-[var(--ink-muted)] line-clamp-2 leading-relaxed">
                          {sched.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Selected Schedule Deep Dive */}
              {selectedSchedule && (
                <div className="p-4 rounded-xl bg-[#0f1b16] border border-[var(--forest-400)]/40 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--forest-400)]/20 pb-3">
                    <div>
                      <span className="text-[10px] font-mono-code uppercase tracking-wider text-[var(--forest-300)] font-bold">
                        ACTIVE 50/50 RESIDENTIAL ROTATION
                      </span>
                      <h4 className="font-oswald text-lg font-bold text-white">
                        {selectedSchedule.name}
                      </h4>
                    </div>
                    <span className="px-2.5 py-1 rounded bg-black/40 text-[11px] font-mono-code text-[var(--gold-300)] border border-[var(--gold-400)]/30">
                      Exchange: {selectedSchedule.exchangeTimes}
                    </span>
                  </div>

                  {/* 14-Day Visual Rotation Strip */}
                  <div className="space-y-2">
                    <div className="text-xs font-mono-code text-[var(--ink-muted)] uppercase tracking-wider">
                      Two-Week 50/50 Equal Division (14-Day Cycle):
                    </div>
                    <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs font-mono-code">
                      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                        <div key={day} className="py-1 bg-black/40 rounded text-[10px] text-[var(--ink-muted)] font-semibold">
                          {day}
                        </div>
                      ))}

                      {/* Week 1 */}
                      {selectedScheduleId === 'schedule-223' ? (
                        <>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                          <div className="p-2 rounded bg-emerald-900/40 border border-emerald-500/40 text-emerald-300 font-bold text-[11px]">Parent B</div>
                          <div className="p-2 rounded bg-emerald-900/40 border border-emerald-500/40 text-emerald-300 font-bold text-[11px]">Parent B</div>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                        </>
                      ) : selectedScheduleId === 'schedule-2255' ? (
                        <>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                          <div className="p-2 rounded bg-emerald-900/40 border border-emerald-500/40 text-emerald-300 font-bold text-[11px]">Parent B</div>
                          <div className="p-2 rounded bg-emerald-900/40 border border-emerald-500/40 text-emerald-300 font-bold text-[11px]">Parent B</div>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                        </>
                      ) : (
                        <>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                          <div className="p-2 rounded bg-blue-900/40 border border-blue-500/40 text-blue-300 font-bold text-[11px]">Parent A</div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
                    {selectedSchedule.pros.map((pro, i) => (
                      <div key={i} className="flex items-center gap-2 text-[var(--parchment)]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--forest-300)] shrink-0" />
                        <span>{pro}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Joint Legal Decision Making Table */}
              {packet.decisionMakingProvisions && (
                <div className="space-y-3">
                  <h3 className="font-oswald text-base font-bold text-[var(--gold-200)] uppercase tracking-wider flex items-center gap-2">
                    <HeartHandshake className="w-4 h-4 text-[var(--gold-400)]" />
                    Joint Legal Decision-Making Protocols (50/50 Equal Authority)
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {packet.decisionMakingProvisions.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-lg bg-[#0e1613] border border-[var(--border)] space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[var(--gold-200)]">
                            {item.category}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono-code">
                            {item.allocation}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
                          {item.disputeProtocol}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Alternate Year Holiday Matrix */}
              {packet.holidayProvisions && (
                <div className="space-y-3">
                  <h3 className="font-oswald text-base font-bold text-[var(--gold-200)] uppercase tracking-wider flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[var(--forest-300)]" />
                    Holiday &amp; School Vacation Alternating Matrix
                  </h3>

                  <div className="rounded-lg border border-[var(--border)] overflow-hidden">
                    <table className="w-full text-left text-xs font-mono-code">
                      <thead className="bg-[#111815] text-[var(--gold-300)] border-b border-[var(--border)]">
                        <tr>
                          <th className="py-2.5 px-3 font-semibold">Holiday / Vacation Event</th>
                          <th className="py-2.5 px-3 font-semibold">Even-Numbered Years</th>
                          <th className="py-2.5 px-3 font-semibold">Odd-Numbered Years</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)] bg-[#0c120f]">
                        {packet.holidayProvisions.map((h, i) => (
                          <tr key={i} className="hover:bg-white/[0.02]">
                            <td className="py-2 px-3 text-[var(--ink)] font-sans">{h.holiday}</td>
                            <td className="py-2 px-3 text-blue-300">{h.evenYears}</td>
                            <td className="py-2 px-3 text-emerald-300">{h.oddYears}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
            )
          )}

          {/* TAB 3: WA COURT PLEADING DRAFT (GR 14) */}
          {activeTab === 'pleading' && (
            !isUnlocked ? (
              <div className="p-8 rounded-xl bg-gradient-to-br from-[#1a150c] to-[#0c120f] border-2 border-amber-500/50 text-center space-y-5 animate-fade-in my-6">
                <div className="w-16 h-16 rounded-full bg-amber-500/20 border-2 border-amber-500/40 flex items-center justify-center text-amber-400 mx-auto shadow-lg">
                  <Lock className="w-8 h-8" />
                </div>
                <div className="max-w-xl mx-auto space-y-2">
                  <h3 className="font-oswald text-2xl font-bold text-amber-300 uppercase tracking-wide">
                    Official Washington State Court Pleading Draft Locked
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                    Official Washington State GR 14 compliant pleading drafts (standard double-spaced format, 3-inch top margin for clerk stamp, caption block), verified statements of facts, and RCW 9A.72.085 perjury declarations are locked documents reserved for paying court litigants.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <a
                    href="https://www.paypal.com/ncp/payment/EP4WWNHKNRVAA"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 rounded-lg bg-[#FFC439] hover:bg-[#F4BB33] text-black font-bold text-xs font-mono-code uppercase tracking-wider flex items-center gap-2 shadow-lg transition-transform hover:-translate-y-0.5"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Unlock Official Packet ($99)</span>
                    <ExternalLink className="w-3.5 h-3.5 ml-0.5" />
                  </a>
                  {onNavigateToCheckout && (
                    <button
                      onClick={() => {
                        onClose();
                        onNavigateToCheckout();
                      }}
                      className="px-4 py-2.5 rounded-lg border border-[var(--border)] bg-white/5 hover:bg-white/10 text-white font-mono-code text-xs uppercase tracking-wider cursor-pointer"
                    >
                      View All Plans ($35 / $99)
                    </button>
                  )}
                </div>
                <p className="text-[11px] font-mono-code text-amber-400/80">
                  Already paid? Enter your PayPal Transaction ID or Order Number in the verification bar above.
                </p>
              </div>
            ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[#141f1a] border border-[var(--gold-400)]/30">
                <div className="text-xs text-[var(--parchment)] space-y-0.5">
                  <span className="font-bold text-[var(--gold-200)]">Official Washington Court Pleading Format (GR 14):</span>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Complies with GR 14 margin rules (3" top margin on first page for clerk's stamp, 1" side/bottom margins), double spacing, and RCW 9A.72.085 place/date certification.
                  </p>
                </div>
                <button
                  onClick={handleDownloadPdf}
                  disabled={isGeneratingPdf}
                  className="px-3 py-1.5 rounded bg-[var(--gold-400)] hover:bg-[var(--gold-300)] text-[#0d1210] font-mono-code font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-md shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isGeneratingPdf ? 'Generating...' : 'Download Draft PDF'}</span>
                </button>
              </div>

              {/* Pleading Preview Sheet */}
              <div className="p-6 rounded-lg bg-[#080c0a] border border-[var(--gold-400)]/30 font-mono-code text-xs text-[var(--parchment)] leading-loose shadow-inner overflow-x-auto">
                <div className="text-center font-bold text-[var(--gold-300)] border-b border-[var(--border)] pb-2 mb-4">
                  IN THE SUPERIOR COURT OF THE STATE OF WASHINGTON IN AND FOR THE COUNTY OF {caption.countyName.toUpperCase()}
                </div>

                {/* Caption Block */}
                <div className="grid grid-cols-2 border border-[var(--border)] mb-4 p-3 bg-black/40">
                  <div className="space-y-1 border-r border-[var(--border)] pr-3">
                    <p className="font-bold">{caption.petitionerName || '[PETITIONER NAME]'},</p>
                    <p className="text-[var(--ink-muted)] text-[10px]">Petitioner / Plaintiff,</p>
                    <p className="text-center text-[var(--ink-muted)] my-1">vs.</p>
                    <p className="font-bold">{caption.respondentName || '[RESPONDENT NAME]'},</p>
                    <p className="text-[var(--ink-muted)] text-[10px]">Respondent / Defendant.</p>
                  </div>
                  <div className="pl-3 space-y-1">
                    <p className="text-[10px] text-[var(--ink-muted)]">CAUSE NO: {caption.causeNumber || '25-2-XXXXX-X'}</p>
                    <p className="font-bold text-[var(--gold-200)] mt-2">{caption.documentTitle}</p>
                  </div>
                </div>

                {/* Statement of Facts */}
                <div className="space-y-3">
                  <p className="font-bold text-[var(--gold-300)] uppercase tracking-wider">
                    I. STATEMENT OF FACTS AND STATUTORY BASIS
                  </p>
                  {facts.map((f, i) => (
                    <div key={f.id} className="flex items-start gap-3">
                      <span className="text-[var(--gold-400)] w-6 text-right shrink-0">{i + 1}.</span>
                      <p className="flex-1">
                        <span className="text-[var(--gold-200)] font-semibold">[{f.date}]: </span>
                        {f.desc}
                      </p>
                    </div>
                  ))}
                </div>

                {/* RCW 9A.72.085 Perjury Declaration */}
                <div className="mt-6 pt-4 border-t border-[var(--border)] space-y-2">
                  <p className="font-bold text-[var(--gold-300)] uppercase tracking-wider">
                    II. DECLARATION UNDER PENALTY OF PERJURY (RCW 9A.72.085)
                  </p>
                  <p className="italic text-[var(--parchment)]">
                    "I declare under penalty of perjury under the laws of the State of Washington that the foregoing statements are true and correct to the best of my knowledge and belief."
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-3 text-[11px]">
                    <span>Signed at: <strong className="text-[var(--gold-200)]">{caption.signedAtCity}, {caption.signedAtState}</strong></span>
                    <span>Date: <strong className="text-[var(--gold-200)]">{new Date().toLocaleDateString()}</strong></span>
                  </div>
                  <div className="pt-4 flex items-center justify-between border-t border-dashed border-[var(--border)]">
                    <span className="text-[var(--ink-muted)]">Declarant Signature: ________________________________</span>
                    <span className="text-[var(--gold-200)] font-bold">{caption.declarantName}</span>
                  </div>
                </div>
              </div>
            </div>
            )
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="px-6 py-4 bg-[#111815] border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportText}
              className={`px-3 py-1.5 rounded border text-xs font-mono-code transition-colors flex items-center gap-1.5 cursor-pointer ${
                isUnlocked
                  ? 'border-[var(--border)] bg-black/40 hover:bg-black/60 text-[var(--ink-muted)] hover:text-white'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
              }`}
            >
              {isUnlocked ? <FileText className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5 text-amber-400" />}
              <span>{isUnlocked ? 'Export Text (.txt)' : 'Export (Payment Required)'}</span>
            </button>

            <button
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className={`px-3.5 py-1.5 rounded border text-xs font-mono-code font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                isUnlocked
                  ? 'border-[var(--gold-400)]/40 bg-[var(--gold-400)]/10 hover:bg-[var(--gold-400)]/20 text-[var(--gold-300)]'
                  : 'border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300'
              }`}
            >
              {isUnlocked ? <Download className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5 text-amber-400" />}
              <span>
                {isGeneratingPdf
                  ? 'Generating...'
                  : isUnlocked
                  ? 'Download Official PDF'
                  : 'Download PDF (Payment Required)'}
              </span>
            </button>

            {downloadSuccess && (
              <span className="text-xs font-mono-code text-[var(--forest-300)] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> PDF Downloaded!
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenInBuilder}
              className={`px-4 py-2 rounded font-mono-code font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-lg transition-transform hover:-translate-y-0.5 ${
                isUnlocked
                  ? 'bg-gradient-to-r from-[var(--gold-300)] to-[var(--gold-500)] hover:from-[var(--gold-200)] hover:to-[var(--gold-400)] text-[#12100a]'
                  : 'bg-amber-500/30 border border-amber-500/60 text-amber-200 hover:bg-amber-500/40'
              }`}
            >
              {isUnlocked ? (
                <Sparkles className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-amber-300" />
              )}
              <span>{isUnlocked ? 'Load Into Pleading Builder →' : 'Load Into Builder (Locked)'}</span>
            </button>

            {onNavigateToCheckout && !isUnlocked && (
              <button
                onClick={() => {
                  onClose();
                  onNavigateToCheckout();
                }}
                className="px-3.5 py-2 rounded border border-[var(--forest-400)]/60 bg-[var(--forest-500)]/20 hover:bg-[var(--forest-500)]/30 text-[var(--forest-200)] font-mono-code font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Verify Payment ($99)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
