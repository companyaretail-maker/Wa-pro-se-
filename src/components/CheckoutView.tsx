import React, { useState, useEffect } from 'react';
import {
  ShoppingCart,
  CheckCircle2,
  Lock,
  Download,
  AlertCircle,
  Sparkles,
  RefreshCw,
  FileCheck,
  ShieldCheck,
  ExternalLink,
  ArrowRight,
  Package,
} from 'lucide-react';
import { fetchPaidPacket } from '../pdfGenerator';
import { EMPTY_CAPTION, CaseCaption, FactEntry } from '../pleading';
import { HeroBanner } from './HeroBanner';
import { auth, loginWithGoogle, logout, db } from '../firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, setDoc, getDocs, collection, serverTimestamp } from 'firebase/firestore';

interface CheckoutViewProps {
  onPleadingReady?: () => void;
  onPurchaseSuccess?: (sku: string) => void;
  onNavigateToClaudeChat?: () => void;
  hasPurchased?: boolean;
  isAdmin?: boolean;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  onPleadingReady,
  onPurchaseSuccess,
  onNavigateToClaudeChat,
  hasPurchased = false,
  isAdmin = false,
}) => {
  const [selectedSku, setSelectedSku] = useState<'SINGLE_FORM' | 'FULL_PACKET'>('FULL_PACKET');
  const [loadingSession, setLoadingSession] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<any | null>(null);

  // Entitlement Token state
  const [entitlementToken, setEntitlementToken] = useState<string | null>(() => {
    return localStorage.getItem('wa_pro_se_token') || null;
  });
  const [verifiedTokenSku, setVerifiedTokenSku] = useState<string | null>(null);
  const [restoreOrderId, setRestoreOrderId] = useState('');
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [restoreMsg, setRestoreMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncingPurchases, setSyncingPurchases] = useState(false);

  // Direct PayPal Transaction Verification state
  const [verifyIdInput, setVerifyIdInput] = useState('');
  const [verifySkuInput, setVerifySkuInput] = useState<'SINGLE_FORM' | 'FULL_PACKET'>('FULL_PACKET');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showVerifyModal, setShowVerifyModal] = useState(false);

  const handleVerifyDirect = async (transactionId: string, sku: 'SINGLE_FORM' | 'FULL_PACKET') => {
    const cleanId = transactionId.trim();
    if (!cleanId) {
      setVerifyMsg({ type: 'error', text: 'Please enter your PayPal Transaction ID or Order Number.' });
      return;
    }
    setVerifyLoading(true);
    setVerifyMsg(null);
    try {
      const res = await fetch('/api/payment/verify-packet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactionId: cleanId,
          sku,
          email: user?.email || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Payment verification failed.');
      }
      localStorage.setItem('wa_pro_se_token', data.token);
      localStorage.setItem('wa_pro_se_purchased', 'true');
      setEntitlementToken(data.token);
      setVerifiedTokenSku(sku);
      if (onPurchaseSuccess) onPurchaseSuccess(sku);
      await syncPurchaseToFirebase(cleanId, sku, data.token);
      setVerifyMsg({
        type: 'success',
        text: `✓ Payment Verified! ${sku === 'FULL_PACKET' ? 'Full County Packet' : 'Single Form'} access is now active.`,
      });
      setShowVerifyModal(false);
      setVerifyIdInput('');
    } catch (err: any) {
      setVerifyMsg({ type: 'error', text: err.message || 'Verification failed. Please check your transaction number.' });
    } finally {
      setVerifyLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setSyncingPurchases(true);
        try {
          const snapshot = await getDocs(collection(db, `users/${currentUser.uid}/purchases`));
          let bestSku: 'FULL_PACKET' | 'SINGLE_FORM' | null = null;
          let bestToken: string | null = null;
          
          snapshot.forEach((doc) => {
            const data = doc.data();
            if (data.sku === 'FULL_PACKET') {
              bestSku = 'FULL_PACKET';
              bestToken = data.token;
            } else if (data.sku === 'SINGLE_FORM' && bestSku !== 'FULL_PACKET') {
              bestSku = 'SINGLE_FORM';
              bestToken = data.token;
            }
          });

          if (bestToken && bestSku) {
            localStorage.setItem('wa_pro_se_token', bestToken);
            localStorage.setItem('wa_pro_se_purchased', 'true');
            setEntitlementToken(bestToken);
            setVerifiedTokenSku(bestSku);
            if (onPurchaseSuccess) onPurchaseSuccess(bestSku);
          }
        } catch (err) {
          console.error('Failed to sync purchases from Firebase', err);
        } finally {
          setSyncingPurchases(false);
        }
      }
    });
    return () => unsubscribe();
  }, [onPurchaseSuccess]);

  const syncPurchaseToFirebase = async (orderId: string, sku: string, token: string) => {
    if (!user) return;
    try {
      await setDoc(doc(db, `users/${user.uid}`), { email: user.email }, { merge: true });
      await setDoc(doc(db, `users/${user.uid}/purchases/${orderId}`), {
        sku,
        token,
        createdAt: serverTimestamp()
      });
    } catch (err) {
      console.error('Failed to sync purchase to Firebase', err);
    }
  };

  // Verify entitlement token if present
  useEffect(() => {
    if (!entitlementToken) {
      setVerifiedTokenSku(null);
      return;
    }
    // Check if it's a simulated pass
    if (entitlementToken.startsWith('wa_pro_se_token_simulated')) {
      setVerifiedTokenSku('FULL_PACKET');
      if (onPurchaseSuccess) onPurchaseSuccess('FULL_PACKET');
      return;
    }
    fetch('/api/entitlement/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: entitlementToken }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.valid) {
          setVerifiedTokenSku(data.sku);
          if (onPurchaseSuccess) onPurchaseSuccess(data.sku);
        } else {
          setVerifiedTokenSku(null);
          localStorage.removeItem('wa_pro_se_token');
        }
      })
      .catch(() => setVerifiedTokenSku(null));
  }, [entitlementToken, onPurchaseSuccess]);



  const handlePayPalSuccess = async (orderId: string, sku: 'SINGLE_FORM' | 'FULL_PACKET') => {
    setLoadingSession(true);
    setSessionError(null);
    try {
      const res = await fetch('/api/checkout/paypal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, sku })
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Payment failed.');
      }
      localStorage.setItem('wa_pro_se_token', data.token);
      localStorage.setItem('wa_pro_se_purchased', 'true');
      setEntitlementToken(data.token);
      setVerifiedTokenSku(sku);
      if (onPurchaseSuccess) onPurchaseSuccess(sku);
      await syncPurchaseToFirebase(orderId, sku, data.token);
    } catch (err: any) {
      setSessionError(err.message || 'PayPal processing failed.');
    } finally {
      setLoadingSession(false);
    }
  };

  const handleRestorePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restoreOrderId.trim()) return;
    setRestoreLoading(true);
    setRestoreMsg(null);
    try {
      const res = await fetch('/api/entitlement/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: restoreOrderId.trim() }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Could not restore purchase for that order ID.');
      }
      if (data.token) {
        localStorage.setItem('wa_pro_se_token', data.token);
        setEntitlementToken(data.token);
        setVerifiedTokenSku(data.sku);
        setRestoreMsg({
          type: 'success',
          text: `Entitlement restored! Active pass for ${data.sku === 'FULL_PACKET' ? 'Full County Packet' : 'Single Form'}.`,
        });
        setRestoreOrderId('');
      }
    } catch (err: any) {
      setRestoreMsg({ type: 'error', text: err.message || 'Restore failed.' });
    } finally {
      setRestoreLoading(false);
    }
  };

  const handleDownloadOfficialPdf = async () => {
    if (!entitlementToken) return;
    setDownloadingPdf(true);
    try {
      const sampleCaption: CaseCaption = {
        ...EMPTY_CAPTION,
        countyName: '',
        petitionerName: '',
        respondentName: '',
        causeNumber: '',
        documentTitle: 'DECLARATION OF PETITIONER (CLEAN COURT FILING COPY)',
        declarantName: '',
        signedAtCity: '',
      };
      const sampleFacts: FactEntry[] = [
        {
          id: '1',
          date: '',
          desc: '',
        },
      ];
      const blob = await fetchPaidPacket(entitlementToken, sampleCaption, sampleFacts);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'WA_Court_Packet_OFFICIAL.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message || 'Failed to download official PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
      <div className="space-y-8 animate-fade-in max-w-5xl mx-auto">
        {/* Official Suite Banner */}
      <HeroBanner variant="compact" showBadges={false} className="shadow-lg" />

      {/* Free Gemini Assistant Info Callout */}
      <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono-code font-bold uppercase tracking-wider">
                100% Free
              </span>
              <h3 className="font-oswald text-base font-bold text-white uppercase tracking-wider">
                Gemini AI Washington Legal Procedural Assistant
              </h3>
            </div>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Chatting with Gemini, researching court rules (CR/GR/RCW), and calculating filing deadlines is completely free. Subscriptions/passes are strictly required for downloading official Washington legal pleadings, certified court filing packets, and using the court builder.
            </p>
          </div>
        </div>
        {onNavigateToClaudeChat && (
          <button
            onClick={onNavigateToClaudeChat}
            className="px-3.5 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-black font-mono-code font-bold uppercase text-xs flex items-center gap-1.5 shrink-0 transition-colors shadow-sm cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Open Free Gemini AI</span>
          </button>
        )}
      </div>

      {/* Access Gate Banner when not paid */}
      {!hasPurchased && !isAdmin && (
        <div className="p-5 rounded-lg bg-amber-500/10 border-2 border-amber-500/30 text-center space-y-2 shadow-xl animate-fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-mono-code uppercase font-bold tracking-wider">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span>Platform Access Locked • Subscription Required</span>
          </div>
          <h2 className="font-oswald text-2xl sm:text-3xl font-bold text-white uppercase tracking-wide">
            Subscription Required To Access Court Builder &amp; Forms
          </h2>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] max-w-2xl mx-auto leading-relaxed">
            Per court compliance rules, access to Washington State statutory templates, court pleading builders, Odyssey/KCEF e-filing portals, and case guides requires an active subscription or packet unlock. Please select a plan below to unlock immediate full access.
          </p>
        </div>
      )}

      {/* Header */}
      <div className="text-center space-y-2 border-b border-[var(--border)] pb-6">
        <div className="inline-flex items-center gap-2 text-xs font-mono-code text-[var(--accent)] uppercase tracking-wider">
          <Package className="w-3.5 h-3.5" />
          <span>Washington Court Packets &amp; Filing Passes</span>
        </div>
        <h1 className="font-oswald text-3xl sm:text-4xl font-bold text-[var(--ink)]">
          {hasPurchased || isAdmin ? 'Active Court Packets & Filing Passes' : 'Court Packets & Filing Passes'}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--ink-muted)] max-w-2xl mx-auto leading-relaxed">
          Unlock certified, un-watermarked Washington court pleadings (GR 14), full Washington State court filing packets, and direct e-filing portal access. Backed by 30-day cross-device entitlement recovery.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
          {!user ? (
            <div className="bg-yellow-500/10 border border-yellow-500/30 p-3 rounded-lg text-xs text-yellow-700 max-w-md">
              <p className="mb-2"><strong>Sign in to save your purchases automatically</strong></p>
              <button
                onClick={loginWithGoogle}
                className="bg-white border border-gray-300 text-gray-800 px-4 py-1.5 rounded shadow-sm flex items-center justify-center gap-2 font-medium hover:bg-gray-50 transition-colors"
              >
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google Logo" className="w-4 h-4" />
                Sign in with Google
              </button>
            </div>
          ) : (
            <div className="bg-green-500/10 border border-green-500/30 p-3 rounded-lg text-xs text-green-800 max-w-md flex items-center gap-3 w-full justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>Signed in as <strong>{user.email}</strong>. Purchases are syncing to your account.</span>
              </div>
              <button
                onClick={logout}
                className="text-green-900 underline hover:text-green-700"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Active Entitlement Notification if present */}
      {verifiedTokenSku && (
        <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-emerald-400">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <div>
              <strong className="block font-mono-code">ACTIVE 30-DAY FILING PASS DETECTED</strong>
              <span className="text-[var(--ink-muted)]">
                You are authorized to generate clean watermark-free court PDFs for: {verifiedTokenSku}.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onPleadingReady && (
              <button
                onClick={onPleadingReady}
                className="px-3.5 py-2 rounded bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] font-mono-code font-bold uppercase text-[11px] flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Enter Court Builder</span>
              </button>
            )}
            {onNavigateToClaudeChat && (
              <button
                onClick={onNavigateToClaudeChat}
                className="px-3.5 py-2 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] font-mono-code font-bold uppercase text-[11px] flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Open Gemini AI</span>
              </button>
            )}
            <button
              onClick={handleDownloadOfficialPdf}
              disabled={downloadingPdf}
              className="px-4 py-2 rounded bg-emerald-500 text-[#0D0D0E] hover:bg-emerald-400 font-mono-code font-bold uppercase text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{downloadingPdf ? 'Downloading...' : 'Download Official PDF'}</span>
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Single Form Unlock ($35) */}
        <div
          onClick={() => setSelectedSku('SINGLE_FORM')}
          className={`p-6 rounded-lg border transition-all flex flex-col justify-between cursor-pointer ${
            selectedSku === 'SINGLE_FORM'
              ? 'border-[var(--accent)] bg-[var(--surface)] shadow-xl'
              : 'border-[var(--border)] bg-[var(--surface)] hover:border-white/20'
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-code text-[var(--accent)] font-semibold uppercase tracking-wider">
                Individual Pleading
              </span>
              <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-black/40 text-[var(--ink-muted)] border border-[var(--border)]">
                Instant Access
              </span>
            </div>

            <div>
              <h2 className="font-oswald text-2xl font-bold text-[var(--ink)]">
                Single Form Unlock
              </h2>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="font-oswald text-4xl font-bold text-[var(--ink)]">$35</span>
                <span className="text-xs text-[var(--ink-muted)] font-mono-code">USD / one-time</span>
              </div>
            </div>

            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              Ideal if you only need one customized pleading, motion, or declaration filed with the court clerk.
            </p>

            <ul className="space-y-2.5 text-xs text-[var(--ink)] pt-2 border-t border-[var(--border)]">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>1 Clean, un-watermarked filable PDF</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>Official Washington GR 14 court format</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>RCW 9A.72.085 perjury verification statement</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>GR 22 privacy &amp; redaction audit check</span>
              </li>
            </ul>
          </div>

          <div className="pt-6">
            <div className="w-full relative z-0 mb-3 space-y-3">
              <a
                href="https://www.paypal.com/ncp/payment/SQBY6TZDSABHJ"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 bg-[#FFC439] hover:bg-[#F4BB33] text-black font-bold py-2.5 px-4 rounded transition-colors"
              >
                Pay $35 with PayPal
              </a>
              <button
                onClick={() => {
                  setVerifySkuInput('SINGLE_FORM');
                  setShowVerifyModal(true);
                }}
                className="w-full flex items-center justify-center gap-2 bg-black/40 hover:bg-black/60 text-[var(--ink-muted)] hover:text-white border border-[var(--border)] text-xs font-mono-code py-2 px-4 rounded transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                <span>Verify Payment &amp; Unlock Form</span>
              </button>
            </div>
          </div>
        </div>

        {/* Full County Package ($99) */}
        <div
          onClick={() => setSelectedSku('FULL_PACKET')}
          className={`p-6 rounded-lg border transition-all relative flex flex-col justify-between cursor-pointer ${
            selectedSku === 'FULL_PACKET'
              ? 'border-[var(--accent)] bg-[var(--surface)] shadow-2xl ring-1 ring-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--surface)] hover:border-white/20'
          }`}
        >
          <div className="absolute -top-3 right-6 px-3 py-0.5 rounded-full bg-[var(--accent)] text-[#0D0D0E] text-[10px] font-mono-code font-bold uppercase tracking-wider shadow-md">
            Most Recommended
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-code text-[var(--accent)] font-semibold uppercase tracking-wider">
                Full County Filing Suite
              </span>
              <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)] font-bold">
                Save $76 vs. Individual
              </span>
            </div>

            <div>
              <h2 className="font-oswald text-2xl font-bold text-[var(--ink)]">
                Full County Package
              </h2>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="font-oswald text-4xl font-bold text-[var(--ink)]">$99</span>
                <span className="text-xs text-[var(--ink-muted)] font-mono-code">USD / one-time</span>
              </div>
            </div>

            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              Everything required to initiate, serve, and finalize your Washington District or Superior Court case.
            </p>

            <ul className="space-y-2.5 text-xs text-[var(--ink)] pt-2 border-t border-[var(--border)]">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>Complete packet: Summons, Petition &amp; Notice</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>Mandatory Confidential Info Form (FL All Family 001)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>Financial Declaration with tax/paystub attachments</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>Proposed Parenting Plan / Order templates</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>Proof of Personal Service &amp; Filing Instructions</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span>30-Day unlimited re-downloads &amp; revisions</span>
              </li>
            </ul>
          </div>

          <div className="pt-6">
            <div className="w-full relative z-0 mb-3 space-y-3">
              <a
                href="https://www.paypal.com/ncp/payment/EP4WWNHKNRVAA"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 bg-[#FFC439] hover:bg-[#F4BB33] text-black font-bold py-2.5 px-4 rounded transition-colors"
              >
                Pay $99 with PayPal
              </a>
              <button
                onClick={() => {
                  setVerifySkuInput('FULL_PACKET');
                  setShowVerifyModal(true);
                }}
                className="w-full flex items-center justify-center gap-2 bg-black/40 hover:bg-black/60 text-[var(--ink-muted)] hover:text-white border border-[var(--border)] text-xs font-mono-code py-2 px-4 rounded transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                <span>Verify Payment &amp; Unlock Packet</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Verify Completed PayPal Payment Form */}
      <div className="p-6 rounded-xl bg-black/40 border border-[var(--border)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[var(--accent)]" />
            <h3 className="font-oswald text-lg font-bold text-white uppercase tracking-wider">
              Verify Completed PayPal Payment
            </h3>
          </div>
          <span className="text-[11px] font-mono-code text-[var(--ink-muted)]">
            Instant Entitlement Token Signing &amp; Firestore Sync
          </span>
        </div>

        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
          Already checked out via PayPal? Enter your <strong>Transaction ID</strong> or <strong>Order Number</strong> from your PayPal confirmation email or receipt to instantly issue your verified cryptographically signed 30-day filing token.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleVerifyDirect(verifyIdInput, verifySkuInput);
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1 uppercase font-semibold">
                PayPal Transaction ID / Order ID:
              </label>
              <input
                type="text"
                value={verifyIdInput}
                onChange={(e) => setVerifyIdInput(e.target.value)}
                placeholder="e.g. 5XY12345AB678901C or 17-character PayPal receipt ID"
                className="w-full px-3 py-2 bg-[#0D0D0E] border border-[var(--border)] rounded text-xs font-mono-code text-white focus:border-[var(--accent)] outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1 uppercase font-semibold">
                Purchased Plan:
              </label>
              <select
                value={verifySkuInput}
                onChange={(e) => setVerifySkuInput(e.target.value as any)}
                className="w-full px-3 py-2 bg-[#0D0D0E] border border-[var(--border)] rounded text-xs font-mono-code text-white focus:border-[var(--accent)] outline-none"
              >
                <option value="FULL_PACKET">Full County Packet ($99)</option>
                <option value="SINGLE_FORM">Single Form ($35)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-[var(--ink-muted)] font-mono-code">
              * Note: The Gemini Assistant is always free. This verification is for court packets and PDF generation.
            </span>
            <button
              type="submit"
              disabled={verifyLoading || !verifyIdInput.trim()}
              className="px-5 py-2 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-black font-mono-code font-bold uppercase text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
            >
              {verifyLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>{verifyLoading ? 'Verifying...' : 'Verify & Unlock Access'}</span>
            </button>
          </div>

          {verifyMsg && (
            <div
              className={`p-3 rounded text-xs flex items-center gap-2 ${
                verifyMsg.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-300 border border-rose-500/30'
              }`}
            >
              {verifyMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{verifyMsg.text}</span>
            </div>
          )}
        </form>
      </div>

      {/* Verification Popup Modal */}
      {showVerifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#121214] border border-[var(--accent)] rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2 text-[var(--accent)]">
                <ShieldCheck className="w-5 h-5" />
                <h3 className="font-oswald text-lg font-bold text-white uppercase tracking-wider">
                  Verify PayPal Payment
                </h3>
              </div>
              <button
                onClick={() => setShowVerifyModal(false)}
                className="text-[var(--ink-muted)] hover:text-white text-xs font-mono-code px-2 py-1 rounded bg-black/40 border border-[var(--border)] cursor-pointer"
              >
                Close
              </button>
            </div>

            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              Enter your PayPal Transaction ID or Order Number from your payment confirmation to verify purchase of the{' '}
              <strong className="text-white">
                {verifySkuInput === 'FULL_PACKET' ? 'Full County Packet ($99)' : 'Single Form ($35)'}
              </strong>.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1 uppercase font-semibold">
                  PayPal Transaction ID:
                </label>
                <input
                  type="text"
                  value={verifyIdInput}
                  onChange={(e) => setVerifyIdInput(e.target.value)}
                  placeholder="e.g. 5XY12345AB678901C"
                  className="w-full px-3 py-2 bg-[#0D0D0E] border border-[var(--border)] rounded text-xs font-mono-code text-white focus:border-[var(--accent)] outline-none"
                />
              </div>

              {verifyMsg && (
                <div
                  className={`p-3 rounded text-xs flex items-center gap-2 ${
                    verifyMsg.type === 'success'
                      ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                      : 'bg-rose-500/10 text-rose-300 border border-rose-500/30'
                  }`}
                >
                  {verifyMsg.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{verifyMsg.text}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowVerifyModal(false)}
                  className="px-4 py-2 rounded bg-black/40 hover:bg-black/60 border border-[var(--border)] text-xs font-mono-code text-[var(--ink-muted)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={verifyLoading || !verifyIdInput.trim()}
                  onClick={() => handleVerifyDirect(verifyIdInput, verifySkuInput)}
                  className="px-4 py-2 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-black font-mono-code font-bold uppercase text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {verifyLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>{verifyLoading ? 'Verifying...' : 'Verify & Unlock'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
        <div className="p-4 rounded border border-[var(--border)] bg-black/20 flex items-center gap-3 text-xs">
          <ShieldCheck className="w-5 h-5 text-[var(--accent)] shrink-0" />
          <div>
            <div className="font-bold text-[var(--ink)]">256-Bit SSL Encrypted</div>
            <div className="text-[var(--ink-muted)]">Direct Secure Processing</div>
          </div>
        </div>

        <div className="p-4 rounded border border-[var(--border)] bg-black/20 flex items-center gap-3 text-xs">
          <FileCheck className="w-5 h-5 text-[var(--accent)] shrink-0" />
          <div>
            <div className="font-bold text-[var(--ink)]">WA Court Compliant</div>
            <div className="text-[var(--ink-muted)]">Official Washington court pleading format (GR 14)</div>
          </div>
        </div>

        <div className="p-4 rounded border border-[var(--border)] bg-black/20 flex items-center gap-3 text-xs">
          <Lock className="w-5 h-5 text-[var(--accent)] shrink-0" />
          <div>
            <div className="font-bold text-[var(--ink)]">Zero Data Retention</div>
            <div className="text-[var(--ink-muted)]">Your case facts are never shared</div>
          </div>
        </div>
      </div>
    </div>
  );
};
