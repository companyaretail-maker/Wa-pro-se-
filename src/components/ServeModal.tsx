import React, { useState } from 'react';
import {
  Send,
  X,
  Calendar,
  Clock,
  MapPin,
  User,
  CheckCircle2,
  FileText,
  Copy,
  Check,
  Download,
  AlertCircle,
  Shield,
} from 'lucide-react';
import { FullCaseCaption } from './CaseCaptionBox';
import { generateDraftPleading, fetchPaidPacket } from '../pdfGenerator';
import { CaseCaption } from '../pleading';

interface ServeModalProps {
  isOpen: boolean;
  onClose: () => void;
  caption?: FullCaseCaption;
}

export const ServeModal: React.FC<ServeModalProps> = ({
  isOpen,
  onClose,
  caption,
}) => {
  const [serviceType, setServiceType] = useState<'personal' | 'mail' | 'electronic'>('personal');
  const [isOutOfState, setIsOutOfState] = useState<boolean>(false);

  const [serverName, setServerName] = useState<string>('Marcus Tyler Reynolds');
  const [serverAddress, setServerAddress] = useState<string>('701 5th Ave, Suite 4000, Seattle, WA 98104');
  const [recipientName, setRecipientName] = useState<string>(caption?.respondentName || 'Opposing Party / Counsel');
  const [serviceAddress, setServiceAddress] = useState<string>('1420 4th Ave, Seattle, WA 98101');
  const [serviceDate, setServiceDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [serviceTime, setServiceTime] = useState<string>('02:30 PM');
  const [documentsServed, setDocumentsServed] = useState<string>(
    caption?.documentTitle
      ? `${caption.documentTitle}, Case Information Cover Sheet, Notice of Hearing`
      : 'Civil Summons, Verified Complaint, Case Information Sheet'
  );

  const [copiedText, setCopiedText] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  if (!isOpen) return null;

  // Calculate Response Deadline under CR 4, CR 5 & CR 6
  const computeDeadline = () => {
    try {
      const baseDate = new Date(serviceDate);
      if (isNaN(baseDate.getTime())) return { days: 20, dateStr: 'Invalid Date' };

      let daysToAdd = 20; // Default Washington in-state personal service
      if (isOutOfState) {
        daysToAdd = 60; // RCW 4.28.180
      } else if (serviceType === 'mail') {
        daysToAdd = 23; // 20 days + 3 days for mail under CR 6(e)
      }

      const deadline = new Date(baseDate);
      deadline.setDate(deadline.getDate() + daysToAdd);

      // CR 6(a) Weekend / Holiday Roll-Forward: If deadline lands on Sat or Sun, rolls to Monday
      const dayOfWeek = deadline.getDay();
      let rollOverNote = '';
      if (dayOfWeek === 6) {
        // Saturday -> Monday (+2)
        deadline.setDate(deadline.getDate() + 2);
        rollOverNote = ' (Rolled over from Saturday under CR 6(a))';
      } else if (dayOfWeek === 0) {
        // Sunday -> Monday (+1)
        deadline.setDate(deadline.getDate() + 1);
        rollOverNote = ' (Rolled over from Sunday under CR 6(a))';
      }

      return {
        days: daysToAdd,
        dateStr: deadline.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        }) + rollOverNote,
      };
    } catch {
      return { days: 20, dateStr: 'Calculation Error' };
    }
  };

  const deadlineInfo = computeDeadline();

  // Generate Washington Certificate of Service Text
  const generateCertificateText = () => {
    const county = caption?.countyName || '';
    const cause = caption?.causeNumber || '';
    const pet = caption?.petitionerName || '';
    const resp = caption?.respondentName || '';

    return `SUPERIOR COURT OF WASHINGTON IN AND FOR THE COUNTY OF ${county.toUpperCase().replace(/\s+COUNTY$/, '')}
--------------------------------------------------------------------------------
${pet}, Plaintiff/Petitioner,         | NO. ${cause}
                                      |
v. / and                              | CERTIFICATE / PROOF OF SERVICE
                                      | (CR 4 / CR 5 / GR 30)
${resp}, Defendant/Respondent.        | RCW 9A.72.085
The Declarant: ${serverName}          |
--------------------------------------------------------------------------------

1. SERVER IDENTIFICATION & COMPETENCY (RCW 5.60 & CR 4(c))
I, ${serverName}, certify that I am a citizen of the United States, a resident of Washington State, over the age of 18 years, and NOT a party to this action. I am fully competent to testify to the facts stated herein.

2. SERVICE DETAILS & MANNER
On ${serviceDate} at approximately ${serviceTime}, I served true and correct copies of the documents listed below upon:
Recipient: ${recipientName}
At the following location / address:
${serviceAddress}

Manner of Service:
${
  serviceType === 'personal'
    ? '[X] PERSONAL SERVICE: Handed directly to the recipient in person under CR 4(e).'
    : serviceType === 'mail'
    ? '[X] SERVICE BY MAIL: Placed in the United States Mail, postage prepaid, addressed as stated above under CR 5(b)(1).'
    : '[X] ELECTRONIC SERVICE: Transmitted electronically via County E-Filing System / agreed electronic service under GR 30.'
}

3. DOCUMENTS SERVED
${documentsServed}

4. STATUTORY RESPONSE DEADLINE
Based upon service on ${serviceDate}, the statutory answer / appearance deadline under CR 4(a)(2) / CR 6(e) is:
${deadlineInfo.dateStr} (${deadlineInfo.days} calendar days).

I declare under penalty of perjury under the laws of the State of Washington that the foregoing is true and correct.

Signed at Seattle, Washington on ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}.


________________________________________
${serverName}, Process Server / Declarant`;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generateCertificateText());
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2500);
  };

  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    try {
      const pleadingCaption: CaseCaption = {
        countyName: caption?.countyName || '',
        actionType: 'other',
        petitionerName: caption?.petitionerName || '',
        respondentName: caption?.respondentName || '',
        causeNumber: caption?.causeNumber || '',
        documentTitle: 'CERTIFICATE AND PROOF OF SERVICE (CR 5 / CR 4)',
        declarantName: serverName,
        signedAtCity: caption?.signedAtCity || '',
        signedAtState: caption?.signedAtState || 'Washington',
      };

      const facts = [
        {
          id: '1',
          date: serviceDate,
          desc: `Server Competency: I, ${serverName}, certify that I am a resident of the state of Washington, over 18 years of age, and not a party to this cause.`,
        },
        {
          id: '2',
          date: serviceDate,
          desc: `Service Accomplished: On ${serviceDate} at ${serviceTime}, I served ${recipientName} at ${serviceAddress} via ${serviceType.toUpperCase()} service.`,
        },
        {
          id: '3',
          date: serviceDate,
          desc: `Documents Delivered: ${documentsServed}. Statutory response deadline is ${deadlineInfo.dateStr}.`,
        },
      ];

      const token = localStorage.getItem('wa_pro_se_token');
      let blob: Blob;

      if (token) {
        try {
          blob = await fetchPaidPacket(token, pleadingCaption, facts);
        } catch {
          const pdfBytes = await generateDraftPleading(pleadingCaption, facts);
          blob = new Blob([pdfBytes], { type: 'application/pdf' });
        }
      } else {
        const pdfBytes = await generateDraftPleading(pleadingCaption, facts);
        blob = new Blob([pdfBytes], { type: 'application/pdf' });
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Proof_of_Service_${caption?.causeNumber || 'Certificate'}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3500);
    } catch (e) {
      console.error(e);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-fade-in">
      <div className="bg-[#121215] border-2 border-[var(--border)] w-full max-w-3xl rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[var(--border)] bg-[#17171B] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[var(--accent)] text-[#0D0D0E] flex items-center justify-center font-bold">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-oswald text-lg sm:text-xl font-bold uppercase text-[var(--ink)] tracking-wide">
                Serve &amp; Proof of Service Engine
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Washington CR 4 Personal Service • CR 5 Mail / E-Service • CR 6 Statutory Deadlines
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
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* Method of Service Selector */}
          <div>
            <label className="label block mb-2 font-mono-code text-xs">
              Manner of Service (Washington Civil Rules):
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setServiceType('personal');
                  setIsOutOfState(false);
                }}
                className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                  serviceType === 'personal'
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                    : 'bg-black/30 border-[var(--border)] hover:border-[var(--ink-muted)]'
                }`}
              >
                <div className="font-oswald font-bold text-xs text-[var(--ink)] uppercase">
                  Personal In-Hand (CR 4)
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] mt-1">
                  Non-party adult 18+ hands document directly to party. Required for Summons/Complaint.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setServiceType('mail')}
                className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                  serviceType === 'mail'
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                    : 'bg-black/30 border-[var(--border)] hover:border-[var(--ink-muted)]'
                }`}
              >
                <div className="font-oswald font-bold text-xs text-[var(--ink)] uppercase">
                  Service by Mail (CR 5)
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] mt-1">
                  First Class Mail, postage prepaid. Adds +3 calendar days to response deadline under CR 6(e).
                </div>
              </button>

              <button
                type="button"
                onClick={() => setServiceType('electronic')}
                className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                  serviceType === 'electronic'
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                    : 'bg-black/30 border-[var(--border)] hover:border-[var(--ink-muted)]'
                }`}
              >
                <div className="font-oswald font-bold text-xs text-[var(--ink)] uppercase">
                  Electronic Service (GR 30)
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] mt-1">
                  Via County E-Filing portal or mutual written electronic service agreement.
                </div>
              </button>
            </div>
          </div>

          {/* Out-of-State Service Toggle */}
          {serviceType === 'personal' && (
            <label className="flex items-center gap-2 p-2.5 rounded bg-black/30 border border-[var(--border)] cursor-pointer">
              <input
                type="checkbox"
                checked={isOutOfState}
                onChange={(e) => setIsOutOfState(e.target.checked)}
                className="rounded text-[var(--accent)] focus:ring-0"
              />
              <span className="text-xs text-[var(--ink)]">
                Defendant served outside Washington State (Grants 60-day response window under RCW 4.28.180)
              </span>
            </label>
          )}

          {/* Statutory Response Deadline Banner */}
          <div className="p-4 rounded-lg bg-[#18181D] border-2 border-[var(--accent)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
            <div>
              <div className="flex items-center gap-2 text-[10px] uppercase font-mono-code text-[var(--accent)] font-bold">
                <Calendar className="w-3.5 h-3.5" />
                <span>Statutory Answer / Response Deadline</span>
              </div>
              <div className="font-oswald text-base sm:text-lg font-bold text-[var(--ink)] mt-0.5">
                {deadlineInfo.dateStr}
              </div>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                {deadlineInfo.days} calendar days from date of service ({serviceDate}) under Washington CR 4 / CR 6.
              </p>
            </div>
            <span className="px-3 py-1.5 rounded text-xs font-mono-code font-bold bg-[var(--accent)] text-[#0D0D0E] self-start sm:self-center shrink-0">
              {deadlineInfo.days} DAYS STATUTORY
            </span>
          </div>

          {/* Service Information Form Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="label block mb-1">Server Full Name (Adult Non-Party)</label>
              <input
                type="text"
                value={serverName}
                onChange={(e) => setServerName(e.target.value)}
                placeholder="Full name of process server"
                className="w-full bg-black/40 border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="label block mb-1">Recipient Name (Party / Counsel Served)</label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Name of person served"
                className="w-full bg-black/40 border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="label block mb-1">Date of Service</label>
              <input
                type="date"
                value={serviceDate}
                onChange={(e) => setServiceDate(e.target.value)}
                className="w-full bg-black/40 border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--ink)] font-mono-code focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="label block mb-1">Time of Service</label>
              <input
                type="text"
                value={serviceTime}
                onChange={(e) => setServiceTime(e.target.value)}
                placeholder="e.g. 02:30 PM"
                className="w-full bg-black/40 border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--ink)] font-mono-code focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label block mb-1">Service Address / Location / Email</label>
              <input
                type="text"
                value={serviceAddress}
                onChange={(e) => setServiceAddress(e.target.value)}
                placeholder="Street address, city, state, zip or designated e-service email"
                className="w-full bg-black/40 border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label block mb-1">Documents Served</label>
              <input
                type="text"
                value={documentsServed}
                onChange={(e) => setDocumentsServed(e.target.value)}
                placeholder="List of pleadings served"
                className="w-full bg-black/40 border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          {/* Formatted Proof of Service Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-oswald text-xs font-bold uppercase text-[var(--ink)] tracking-wider">
                Official Proof of Service Document Preview:
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="px-2.5 py-1 rounded text-xs font-mono-code border border-[var(--border)] hover:bg-white/[0.05] text-[var(--ink)] flex items-center gap-1.5 cursor-pointer"
              >
                {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedText ? 'Copied' : 'Copy Text'}</span>
              </button>
            </div>
            <pre className="p-3.5 rounded bg-black/50 border border-[var(--border)] text-[11px] font-mono-code text-[var(--ink-muted)] whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
              {generateCertificateText()}
            </pre>
          </div>

          {downloadSuccess && (
            <div className="p-3 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Proof of Service PDF draft downloaded successfully!</span>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-[var(--border)] bg-[#17171B] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
            <Shield className="w-4 h-4 text-[var(--accent)]" />
            <span>RCW 9A.72.085 Perjury Verification Included</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloading}
              className="px-3.5 py-2 rounded text-xs font-mono-code font-bold uppercase bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloading ? 'Generating...' : 'Download Proof PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded text-xs font-mono-code border border-[var(--border)] hover:bg-white/[0.05] text-[var(--ink)] transition-all cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
