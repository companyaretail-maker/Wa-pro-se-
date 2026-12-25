import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Unlock,
  CheckCircle2,
  AlertCircle,
  LogIn,
  UserPlus,
  LogOut,
  Sparkles,
  ArrowRight,
  FileText,
  RefreshCw,
  Mail,
  User as UserIcon,
  Check,
  CreditCard,
  Scale,
} from 'lucide-react';
import {
  auth,
  db,
  loginWithGoogle,
  loginWithEmail,
  registerWithEmail,
  logout,
} from '../firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, getDocs, doc, setDoc, serverTimestamp } from 'firebase/firestore';

interface HomeAuthPaymentHubProps {
  hasPurchased: boolean;
  onPaymentVerified: () => void;
  onNavigateToCheckout: () => void;
  onNavigateToForms: () => void;
  onSelectPacketModal?: (packetId: 'civil-packet' | 'family-packet' | 'custody-5050-packet') => void;
  isAdmin?: boolean;
}

export const HomeAuthPaymentHub: React.FC<HomeAuthPaymentHubProps> = ({
  hasPurchased,
  onPaymentVerified,
  onNavigateToCheckout,
  onNavigateToForms,
  onSelectPacketModal,
  isAdmin = false,
}) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  // Payment Verification State
  const [transactionId, setTransactionId] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifySuccess, setVerifySuccess] = useState<string | null>(null);
  const [userPurchases, setUserPurchases] = useState<any[]>([]);

  // Listen for Firebase auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        loadUserPurchases(user.uid);
      } else {
        setUserPurchases([]);
      }
    });
    return () => unsubscribe();
  }, []);

  const loadUserPurchases = async (uid: string) => {
    try {
      const snapshot = await getDocs(collection(db, `users/${uid}/purchases`));
      const list: any[] = [];
      snapshot.forEach((d) => {
        list.push({ id: d.id, ...d.data() });
      });
      setUserPurchases(list);
      if (list.length > 0 && !hasPurchased) {
        onPaymentVerified();
      }
    } catch (e) {
      console.warn('Could not load user purchases from Firestore:', e);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const result = await loginWithGoogle();
      setAuthSuccess(`Welcome, ${result.user.displayName || result.user.email}!`);
      setTimeout(() => setAuthSuccess(null), 4000);
      if (result.user) {
        await loadUserPurchases(result.user.uid);
      }
    } catch (err: any) {
      console.error('Google Auth error:', err);
      setAuthError(err.message || 'Google sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);

    if (!email.trim() || !password.trim()) {
      setAuthError('Please enter both email and password.');
      return;
    }

    if (authMode === 'signup' && password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }

    if (authMode === 'signup' && password.length < 6) {
      setAuthError('Password must be at least 6 characters long.');
      return;
    }

    setAuthLoading(true);
    try {
      if (authMode === 'signin') {
        const res = await loginWithEmail(email.trim(), password);
        setAuthSuccess(`Signed in as ${res.user.email}`);
        await loadUserPurchases(res.user.uid);
      } else {
        const res = await registerWithEmail(email.trim(), password);
        setAuthSuccess(`Account created! Signed in as ${res.user.email}`);
        // Create user doc in Firestore
        try {
          await setDoc(doc(db, `users/${res.user.uid}`), {
            email: res.user.email,
            createdAt: serverTimestamp(),
          });
        } catch (ignored) {}
      }
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setTimeout(() => setAuthSuccess(null), 4000);
    } catch (err: any) {
      console.error('Auth error:', err);
      let msg = err.message || 'Authentication failed.';
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
        msg = 'Invalid email or password.';
      } else if (err.code === 'auth/email-already-in-use') {
        msg = 'This email is already registered. Please switch to Sign In.';
      } else if (err.code === 'auth/weak-password') {
        msg = 'Password is too weak. Please use at least 6 characters.';
      }
      setAuthError(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      setAuthSuccess('Signed out successfully.');
      setTimeout(() => setAuthSuccess(null), 3000);
    } catch (e: any) {
      setAuthError(e.message || 'Failed to sign out.');
    }
  };

  // Payment Verification Handler
  const handleVerifyPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = transactionId.trim();
    if (!cleanId) {
      setVerifyError('Please enter your PayPal Transaction ID or Order Number from your receipt.');
      return;
    }

    setVerifyLoading(true);
    setVerifyError(null);
    setVerifySuccess(null);

    try {
      const response = await fetch('/api/payment/verify-packet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactionId: cleanId,
          email: currentUser?.email || 'unauthenticated-buyer',
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Could not verify payment with the provided transaction ID.');
      }

      // Valid payment! Save to local storage
      if (data.token) {
        localStorage.setItem('wa_pro_se_token', data.token);
        localStorage.setItem('wa_pro_se_purchased', 'true');
      }

      // Save to Firebase Firestore if logged in
      if (currentUser) {
        try {
          await setDoc(doc(db, `users/${currentUser.uid}/purchases/${cleanId}`), {
            sku: data.sku || 'FULL_PACKET',
            token: data.token,
            createdAt: serverTimestamp(),
            orderId: cleanId,
          });
          await loadUserPurchases(currentUser.uid);
        } catch (fsErr) {
          console.warn('Firestore write warning:', fsErr);
        }
      }

      setVerifySuccess(`Payment verified! ${data.sku === 'SINGLE_FORM' ? 'Single Form Pass ($35)' : 'Full Washington Court Packet Pass ($99)'} is now active.`);
      setTransactionId('');
      onPaymentVerified();
    } catch (err: any) {
      console.error('Verification error:', err);
      setVerifyError(err.message || 'Payment verification failed. Please check your transaction ID.');
    } finally {
      setVerifyLoading(false);
    }
  };

  return (
    <div id="home-auth-payment-portal" className="mt-4 mb-8 space-y-5">
      {/* Top Banner */}
      <div className="p-4 sm:p-5 rounded-xl border border-[var(--gold-400)]/30 bg-gradient-to-r from-[#0d1412] via-[#12161a] to-[#15120a] shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-mono-code text-[var(--gold-300)] uppercase tracking-wider">
              <Scale className="w-3.5 h-3.5 text-[var(--gold-400)]" />
              <span>Washington Litigant Account &amp; Verification Portal</span>
            </div>
            <h2 className="font-oswald text-xl sm:text-2xl font-bold text-[var(--ink)]">
              Log In, Sign Up &amp; Verify Court Packet Payment
            </h2>
            <p className="text-xs text-[var(--ink-muted)] max-w-2xl leading-relaxed">
              Authenticate to save your case captions, restore purchases across devices, and verify whether you have an active paid packet pass.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasPurchased || isAdmin ? (
              <div className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-mono-code font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>PAYMENT VERIFIED: ACTIVE</span>
              </div>
            ) : (
              <div className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-mono-code font-bold flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-400" />
                <span>STATUS: UNVERIFIED / NOT PAID</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Grid: Left Column Auth, Right Column Payment Verification */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ===================================================================
            COLUMN 1: LOG IN OR SIGN UP (5 COLS)
            =================================================================== */}
        <div className="lg:col-span-5 p-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-lg flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2">
                <UserIcon className="w-4 h-4 text-[var(--gold-400)]" />
                <h3 className="font-oswald text-base font-bold text-[var(--ink)] uppercase">
                  {currentUser ? 'Your Litigant Profile' : 'Account Access'}
                </h3>
              </div>
              {currentUser ? (
                <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Signed In
                </span>
              ) : (
                <span className="text-[10px] font-mono-code text-[var(--ink-muted)]">
                  Secure Firebase Auth
                </span>
              )}
            </div>

            {/* Auth Notifications */}
            {authError && (
              <div className="mt-3 p-2.5 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {authSuccess && (
              <div className="mt-3 p-2.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{authSuccess}</span>
              </div>
            )}

            {currentUser ? (
              /* LOGGED IN VIEW */
              <div className="mt-4 space-y-4 text-xs font-mono-code">
                <div className="p-3.5 rounded-lg bg-black/40 border border-[var(--border)] space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[var(--gold-400)]/20 border border-[var(--gold-400)] flex items-center justify-center font-bold text-[var(--gold-300)] text-sm">
                      {currentUser.displayName
                        ? currentUser.displayName.slice(0, 2).toUpperCase()
                        : (currentUser.email?.slice(0, 2).toUpperCase() || 'WA')}
                    </div>
                    <div className="overflow-hidden">
                      <div className="font-bold text-[var(--ink)] truncate">
                        {currentUser.displayName || currentUser.email}
                      </div>
                      <div className="text-[10px] text-[var(--ink-muted)] truncate">
                        {currentUser.email}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--border)] text-[10px] text-[var(--ink-muted)] flex items-center justify-between">
                    <span>User ID:</span>
                    <span className="text-[var(--gold-300)] truncate max-w-[160px]">
                      {currentUser.uid}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 text-[11px] text-[var(--ink-muted)]">
                  <div className="flex items-center gap-1.5 text-[var(--ink)] font-bold">
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Cross-device cloud synchronization active</span>
                  </div>
                  <p className="text-[10px] pl-5">
                    Your purchases, verified tokens, and custom case filings are tied to this account.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full py-2 rounded border border-[var(--border)] hover:border-red-400/50 hover:bg-red-500/10 text-[var(--ink-muted)] hover:text-red-300 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              /* LOGGED OUT: SIGN IN / SIGN UP VIEW */
              <div className="mt-4 space-y-4">
                {/* 1-Click Google Sign In */}
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={authLoading}
                  className="w-full py-2.5 rounded-lg bg-white hover:bg-gray-100 text-gray-900 text-xs font-semibold flex items-center justify-center gap-2.5 shadow transition-all cursor-pointer disabled:opacity-50"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <div className="flex items-center gap-2 my-2">
                  <div className="flex-1 h-px bg-[var(--border)]" />
                  <span className="text-[10px] font-mono-code text-[var(--ink-muted)] uppercase">
                    or with email
                  </span>
                  <div className="flex-1 h-px bg-[var(--border)]" />
                </div>

                {/* Sub-tab Toggle: Sign In vs Sign Up */}
                <div className="grid grid-cols-2 p-1 rounded-lg bg-black/40 border border-[var(--border)] text-xs font-mono-code">
                  <button
                    type="button"
                    onClick={() => setAuthMode('signin')}
                    className={`py-1.5 rounded text-center transition-all cursor-pointer ${
                      authMode === 'signin'
                        ? 'bg-[var(--accent)] text-[#0D0D0E] font-bold shadow-xs'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    Log In
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('signup')}
                    className={`py-1.5 rounded text-center transition-all cursor-pointer ${
                      authMode === 'signup'
                        ? 'bg-[var(--accent)] text-[#0D0D0E] font-bold shadow-xs'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {/* Form */}
                <form onSubmit={handleEmailAuth} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 absolute left-3 top-3 text-[var(--ink-muted)]" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full pl-9 pr-3 py-2 bg-black/50 border border-[var(--border)] rounded text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 bg-black/50 border border-[var(--border)] rounded text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>

                  {authMode === 'signup' && (
                    <div>
                      <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3 py-2 bg-black/50 border border-[var(--border)] rounded text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-2.5 rounded text-xs font-mono-code font-bold uppercase tracking-wider bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-md"
                  >
                    {authLoading ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : authMode === 'signin' ? (
                      <LogIn className="w-3.5 h-3.5" />
                    ) : (
                      <UserPlus className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {authLoading
                        ? 'Authenticating...'
                        : authMode === 'signin'
                        ? 'Log In to Court Portal'
                        : 'Sign Up & Create Account'}
                    </span>
                  </button>
                </form>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--border)] text-[10px] text-[var(--ink-muted)]">
            <strong>GR 24 Notice:</strong> Washington Pro Se Builder provides automated form formatting and statutory calculations. Procedural assistance is free for all users.
          </div>
        </div>

        {/* ===================================================================
            COLUMN 2: PAYMENT VERIFICATION & ENTITLEMENT STATUS (7 COLS)
            =================================================================== */}
        <div className="lg:col-span-7 p-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-lg flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[var(--gold-400)]" />
                <h3 className="font-oswald text-base font-bold text-[var(--ink)] uppercase">
                  Court Packet Payment Verification
                </h3>
              </div>
              <span className="text-[10px] font-mono-code text-[var(--gold-300)]">
                PayPal Automated HMAC Verification
              </span>
            </div>

            {/* Status Card */}
            <div className="mt-4">
              {hasPurchased || isAdmin ? (
                /* PAID & VERIFIED VIEW */
                <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/40 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-oswald text-lg font-bold text-white uppercase">
                            Payment Verified &amp; Active
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-500/30 text-emerald-300 text-[10px] font-mono-code font-bold">
                            UNLOCKED
                          </span>
                        </div>
                        <p className="text-xs text-emerald-200/80 mt-0.5">
                          {isAdmin
                            ? 'Owner Administrator Bypass Active (a1retailco00@gmail.com)'
                            : 'Full Court Packet & Certified Pleading Entitlement Activated.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded bg-black/40 border border-emerald-500/20 text-xs font-mono-code space-y-1.5 text-gray-300">
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--ink-muted)]">Unlocked Access:</span>
                      <span className="text-emerald-300 font-bold">Civil, Family &amp; Custody Packets</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--ink-muted)]">Watermark Status:</span>
                      <span className="text-emerald-300 font-bold">Clean / Certified Court-Ready</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--ink-muted)]">Entitlement Duration:</span>
                      <span className="text-gray-400">30-Day Auto Cross-Device Sync</span>
                    </div>
                  </div>

                  {/* Quick Unlocked Action Links */}
                  <div className="pt-2 border-t border-emerald-500/20 space-y-2">
                    <div className="text-[11px] font-mono-code text-emerald-400 uppercase font-semibold">
                      Your Available Court Packets:
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        onClick={() => onSelectPacketModal && onSelectPacketModal('civil-packet')}
                        className="p-2.5 rounded bg-black/50 hover:bg-black/80 border border-emerald-500/30 text-left text-xs transition-colors cursor-pointer group"
                      >
                        <span className="block font-bold text-white group-hover:text-emerald-300 truncate">
                          Civil Case Packet
                        </span>
                        <span className="text-[10px] text-gray-400 flex items-center gap-1 mt-1">
                          Open Packet <ArrowRight className="w-2.5 h-2.5" />
                        </span>
                      </button>

                      <button
                        onClick={() => onSelectPacketModal && onSelectPacketModal('family-packet')}
                        className="p-2.5 rounded bg-black/50 hover:bg-black/80 border border-emerald-500/30 text-left text-xs transition-colors cursor-pointer group"
                      >
                        <span className="block font-bold text-white group-hover:text-emerald-300 truncate">
                          Family Court Packet
                        </span>
                        <span className="text-[10px] text-gray-400 flex items-center gap-1 mt-1">
                          Open Packet <ArrowRight className="w-2.5 h-2.5" />
                        </span>
                      </button>

                      <button
                        onClick={() => onSelectPacketModal && onSelectPacketModal('custody-5050-packet')}
                        className="p-2.5 rounded bg-black/50 hover:bg-black/80 border border-emerald-500/30 text-left text-xs transition-colors cursor-pointer group"
                      >
                        <span className="block font-bold text-white group-hover:text-emerald-300 truncate">
                          50/50 Custody Packet
                        </span>
                        <span className="text-[10px] text-gray-400 flex items-center gap-1 mt-1">
                          Open Packet <ArrowRight className="w-2.5 h-2.5" />
                        </span>
                      </button>
                    </div>

                    <button
                      onClick={onNavigateToForms}
                      className="w-full mt-2 py-2 rounded text-xs font-mono-code font-bold uppercase bg-emerald-500 hover:bg-emerald-400 text-black transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Launch Washington Pleading Builder (GR 14 - No Watermark)</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* UNPAID / UNVERIFIED VIEW */
                <div className="p-4 rounded-xl bg-amber-950/25 border border-amber-500/40 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 shrink-0">
                      <ShieldAlert className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-oswald text-lg font-bold text-amber-200 uppercase">
                          Payment Not Yet Verified
                        </span>
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono-code font-bold">
                          LOCKED
                        </span>
                      </div>
                      <p className="text-xs text-amber-200/80 mt-1 leading-relaxed">
                        Official Washington court packets ($99) and certified filable pleadings ($35) require verified payment. If you already completed payment via PayPal, enter your receipt number below to verify and unlock immediately.
                      </p>
                    </div>
                  </div>

                  {/* Verification Form */}
                  <form onSubmit={handleVerifyPayment} className="space-y-3 pt-2 border-t border-amber-500/30">
                    <div>
                      <label className="block text-xs font-mono-code font-bold text-amber-200 mb-1">
                        Already Paid? Enter PayPal Transaction ID or Order Number:
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={transactionId}
                          onChange={(e) => setTransactionId(e.target.value)}
                          placeholder="e.g. 9AB12345CD67890EF or receipt # from PayPal"
                          className="flex-1 bg-black/60 border border-amber-500/50 rounded px-3 py-2 text-xs font-mono-code text-[var(--ink)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
                        />
                        <button
                          type="submit"
                          disabled={verifyLoading || !transactionId.trim()}
                          className="px-4 py-2 rounded text-xs font-mono-code font-bold uppercase bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          {verifyLoading ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          <span>{verifyLoading ? 'Verifying...' : 'Verify & Unlock'}</span>
                        </button>
                      </div>
                      <p className="text-[10px] text-[var(--ink-muted)] mt-1">
                        Found in your PayPal email receipt or PayPal activity dashboard.
                      </p>
                    </div>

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
                  </form>

                  {/* Purchase Link CTA */}
                  <div className="p-3 rounded-lg bg-black/40 border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="font-oswald text-sm font-bold text-[var(--ink)] uppercase">
                        Need to purchase a Court Packet?
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        $99 Full Packet Pass (Civil, Family, Custody) or $35 Single Form.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onNavigateToCheckout}
                      className="px-4 py-2 rounded text-xs font-mono-code font-bold uppercase tracking-wider bg-[var(--gold-400)] text-black hover:bg-[var(--gold-300)] transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-md"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Proceed to Payment</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Free Assistant Reassurance */}
          <div className="p-3 rounded-lg bg-sky-950/20 border border-sky-500/30 text-xs flex items-center gap-2 text-sky-200">
            <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
            <span>
              <strong>Gemini Assistant is 100% Free:</strong> You can always ask procedural court questions, calculate CR 6 deadlines, and scan for GR 22 redactions with no payment required.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
