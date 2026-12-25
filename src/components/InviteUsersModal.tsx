import React, { useState } from 'react';
import { X, UserPlus, Copy, Check, Mail } from 'lucide-react';

interface InviteUsersModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

interface PendingInvite {
  id: string;
  email: string;
  role: string;
  sentAt: string;
}

export const InviteUsersModal: React.FC<InviteUsersModalProps> = ({
  isOpen,
  onClose,
  onNotify,
}) => {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Co-Counsel / Legal Assistant');
  const [copiedLink, setCopiedLink] = useState(false);
  const [invites, setInvites] = useState<PendingInvite[]>([]);

  if (!isOpen) return null;

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setInvites((prev) => [
      {
        id: String(Date.now()),
        email: trimmed,
        role,
        sentAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev,
    ]);
    setEmail('');
    onNotify(`Workspace invite recorded for ${trimmed} (${role})`);
  };

  const handleCopyInviteLink = () => {
    const link = `${window.location.origin}/?invite=workspace-collaborator`;
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    onNotify('Copied workspace collaborator link');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#161618] border border-[var(--border)] rounded-[4px] max-w-lg w-full p-5 space-y-5 text-[var(--ink)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[var(--accent)]" />
            <h3 className="text-base font-bold text-[var(--ink)]">Invite Users to Workspace</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--ink-muted)] hover:text-[var(--ink)] p-1 rounded cursor-pointer"
            aria-label="Close invite dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
          Collaborate on Washington court pleadings, docket timelines, and commercial matter reviews with co-counsel, paralegals, or authorized team members.
        </p>

        <form onSubmit={handleSendInvite} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                Collaborator Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="colleague@firm.example"
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono-code text-[var(--ink-muted)] mb-1">
                Workspace Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] cursor-pointer"
              >
                <option value="Co-Counsel / Legal Assistant">Co-Counsel / Legal Assistant</option>
                <option value="Paralegal / Filing Clerk">Paralegal / Filing Clerk</option>
                <option value="Read-Only Reviewer">Read-Only Reviewer</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopyInviteLink}
              className="px-3 py-2 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center gap-1.5 cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[var(--accent)]" />}
              <span>{copiedLink ? 'Link Copied' : 'Copy Invite Link'}</span>
            </button>

            <button
              type="submit"
              className="px-4 py-2 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Send Invite</span>
            </button>
          </div>
        </form>

        {invites.length > 0 && (
          <div className="border-t border-[var(--border)] pt-3 space-y-2">
            <div className="text-[11px] font-mono-code text-[var(--ink-muted)]">
              Pending Invites ({invites.length})
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {invites.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-[4px] bg-[#0D0D0E] border border-[var(--border)]"
                >
                  <div className="min-w-0">
                    <div className="text-[var(--ink)] truncate">{inv.email}</div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {inv.role} · Sent {inv.sentAt}
                    </div>
                  </div>
                  <span className="text-[11px] font-mono-code text-[var(--accent)] shrink-0">Pending</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
