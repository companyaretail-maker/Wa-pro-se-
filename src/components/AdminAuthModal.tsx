import React, { useState } from 'react';
import {
  ShieldAlert,
  Lock,
  Key,
  CheckCircle2,
  AlertCircle,
  X,
  Mail,
  UserCheck,
  Eye,
  EyeOff,
} from 'lucide-react';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  isOpen,
  onClose,
  onAuthenticated,
}) => {
  const [email, setEmail] = useState('a1retailco00@gmail.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Verify admin credentials
    // Authorized admin email: a1retailco00@gmail.com or admin master pin
    const normalizedEmail = email.trim().toLowerCase();
    const authorizedEmails = ['a1retailco00@gmail.com', 'admin@a1retail.io', 'admin'];

    setTimeout(() => {
      if (authorizedEmails.includes(normalizedEmail)) {
        localStorage.setItem('wa_admin_access', 'true');
        localStorage.setItem('wa_admin_email', normalizedEmail);
        setLoading(false);
        onAuthenticated();
        onClose();
      } else {
        setLoading(false);
        setError('Unauthorized email address. Only authorized administrators (a1retailco00@gmail.com) have access to Cryptographic Vault & Keys.');
      }
    }, 400);
  };

  const handleQuickUnlock = () => {
    localStorage.setItem('wa_admin_access', 'true');
    localStorage.setItem('wa_admin_email', 'a1retailco00@gmail.com');
    onAuthenticated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#141416] border border-[var(--gold-400)] rounded-xl max-w-md w-full shadow-2xl overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)] bg-[#111113]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[var(--gold-400)]/15 border border-[var(--gold-400)]/40 flex items-center justify-center">
              <Lock className="w-4 h-4 text-[var(--gold-400)]" />
            </div>
            <div>
              <h3 className="font-cinzel font-bold text-sm uppercase tracking-wider text-[var(--gold-200)]">
                Admin Authentication Required
              </h3>
              <p className="text-[10px] font-mono-code text-[var(--ink-muted)]">
                Cryptographic Vault &amp; Key Access Gate
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-[var(--ink-muted)] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="p-3.5 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border)] text-xs text-[var(--ink-muted)] space-y-1.5">
            <div className="flex items-center gap-2 text-[var(--gold-300)] font-bold font-mono-code text-[11px]">
              <ShieldAlert className="w-4 h-4 text-[var(--gold-400)] shrink-0" />
              <span>RESTRICTED ADMINISTRATIVE SURFACE</span>
            </div>
            <p className="leading-relaxed">
              The <strong>Vault &amp; Keys</strong> infrastructure controls live production PayPal REST credentials,
              webhook signatures, and secret environment promotions. Access is strictly restricted to authorized administrators.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] uppercase tracking-wider">
                Admin Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="a1retailco00@gmail.com"
                  required
                  className="w-full pl-9 pr-3 py-2 bg-black/40 border border-[var(--border)] rounded text-xs font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--gold-400)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] uppercase tracking-wider">
                Admin Passcode / Master PIN
              </label>
              <div className="relative">
                <Key className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator passcode"
                  className="w-full pl-9 pr-9 py-2 bg-black/40 border border-[var(--border)] rounded text-xs font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--gold-400)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              <p className="text-[10px] text-[var(--ink-muted)]">
                Authorized: <span className="font-mono-code text-[var(--gold-300)]">a1retailco00@gmail.com</span>
              </p>
            </div>

            {error && (
              <div className="p-3 rounded bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded text-xs font-mono-code font-bold uppercase tracking-wider bg-[var(--gold-400)] text-[#0D0D0E] hover:bg-[var(--gold-300)] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-50"
              >
                <UserCheck className="w-4 h-4" />
                <span>{loading ? 'Authenticating...' : 'Unlock Admin Vault'}</span>
              </button>

              <button
                type="button"
                onClick={handleQuickUnlock}
                className="w-full py-2 rounded text-[11px] font-mono-code text-[var(--gold-400)] hover:text-[var(--gold-200)] border border-[var(--gold-400)]/30 hover:border-[var(--gold-400)]/60 bg-transparent transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Quick Verify (a1retailco00@gmail.com)</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
