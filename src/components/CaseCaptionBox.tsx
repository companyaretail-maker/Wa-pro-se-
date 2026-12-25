import React, { useState } from 'react';
import { Edit3, Check, Scale } from 'lucide-react';
import { WA_COUNTIES } from '../data/courtData';

export interface FullCaseCaption {
  countyName: string;
  courtLevel: 'Superior Court' | 'District Court';
  actionType: 'civil' | 'marriage' | 'parentage' | 'other';
  petitionerName: string; // Plaintiff / Petitioner ("Plenty")
  respondentName: string; // Defendant / Respondent
  declarantName: string;  // The Declarant ("The Clarence")
  causeNumber: string;    // Case Number / Cause
  documentTitle: string;  // Pleading Title / Cause
  rcwCodes: string[];     // RCW / Court Rules codes ("RCE codes")
  signedAtCity: string;
  signedAtState: string;
}

interface CaseCaptionBoxProps {
  caption: FullCaseCaption;
  onChangeCaption: (newCaption: FullCaseCaption) => void;
  readOnly?: boolean;
}

export const CaseCaptionBox: React.FC<CaseCaptionBoxProps> = ({
  caption,
  onChangeCaption,
  readOnly = false,
}) => {
  const [isEditing, setIsEditing] = useState(false);

  const countyClean = caption.countyName.trim()
    ? caption.countyName.trim().toUpperCase().replace(/\s+COUNTY$/, '')
    : '______________________';

  const getActionHeading = () => {
    switch (caption.actionType) {
      case 'marriage':
        return 'In re the Marriage of:';
      case 'parentage':
        return 'In re the Parentage of:';
      case 'civil':
      default:
        return 'Civil Action:';
    }
  };

  const getPetitionerTag = () => {
    switch (caption.actionType) {
      case 'marriage':
      case 'parentage':
        return 'Petitioner,';
      case 'civil':
      default:
        return 'Plaintiff,';
    }
  };

  const getRespondentTag = () => {
    switch (caption.actionType) {
      case 'marriage':
      case 'parentage':
        return 'Respondent.';
      case 'civil':
      default:
        return 'Defendant.';
    }
  };

  return (
    <div
      id="wa-case-caption-block"
      className="rounded-lg bg-[#0F0F12] border-2 border-[var(--border)] overflow-hidden shadow-lg transition-all"
    >
      {/* Caption Top Bar / Court Identification */}
      <div className="bg-[#18181C] px-4 py-2.5 border-b border-[var(--border)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-mono-code text-[var(--accent)] font-bold uppercase tracking-wider">
          <Scale className="w-4 h-4" />
          <span>Washington State Official Case Caption (GR 14 / CR 10)</span>
        </div>
        {!readOnly && (
          <button
            type="button"
            onClick={() => setIsEditing(!isEditing)}
            className="px-2.5 py-1 rounded text-[11px] font-mono-code uppercase font-semibold flex items-center gap-1.5 border border-[var(--border)] bg-black/40 hover:bg-white/[0.08] text-[var(--ink)] cursor-pointer transition-colors"
          >
            {isEditing ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Done Editing</span>
              </>
            ) : (
              <>
                <Edit3 className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Edit Caption</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Court Heading Center */}
      <div className="text-center py-3.5 px-4 bg-black/25 border-b border-[var(--border)]">
        <div className="font-oswald text-xs sm:text-sm font-bold uppercase tracking-widest text-[var(--ink)]">
          IN THE {caption.courtLevel ? caption.courtLevel.toUpperCase() : 'SUPERIOR COURT'} OF THE STATE OF WASHINGTON
        </div>
        <div className="font-oswald text-xs font-bold uppercase tracking-wider text-[var(--accent)] mt-0.5">
          IN AND FOR THE COUNTY OF {countyClean}
        </div>
      </div>

      {/* Editing Form when active */}
      {isEditing && (
        <div className="p-4 bg-[#141417] border-b-2 border-[var(--accent)] space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="label block mb-1">County Court</label>
              <select
                value={caption.countyName}
                onChange={(e) => onChangeCaption({ ...caption, countyName: e.target.value })}
                className="w-full bg-black/40 border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="" className="bg-[#1a1a1e]">
                  -- Select County (leave blank for COUNTY OF ________) --
                </option>
                {WA_COUNTIES.map((c) => (
                  <option key={c.name} value={c.name} className="bg-[#1a1a1e]">
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label block mb-1">Court Level</label>
              <select
                value={caption.courtLevel}
                onChange={(e) =>
                  onChangeCaption({
                    ...caption,
                    courtLevel: e.target.value as 'Superior Court' | 'District Court',
                  })
                }
                className="w-full bg-black/40 border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="Superior Court" className="bg-[#1a1a1e]">Superior Court</option>
                <option value="District Court" className="bg-[#1a1a1e]">District Court</option>
              </select>
            </div>

            <div>
              <label className="label block mb-1">Action Type / Proceeding</label>
              <select
                value={caption.actionType}
                onChange={(e) =>
                  onChangeCaption({
                    ...caption,
                    actionType: e.target.value as 'civil' | 'marriage' | 'parentage' | 'other',
                  })
                }
                className="w-full bg-black/40 border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="civil" className="bg-[#1a1a1e]">Civil / General (Plaintiff vs. Defendant)</option>
                <option value="marriage" className="bg-[#1a1a1e]">In re the Marriage of (Petitioner &amp; Respondent)</option>
                <option value="parentage" className="bg-[#1a1a1e]">In re the Parentage of</option>
                <option value="other" className="bg-[#1a1a1e]">Other Action</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="label block mb-1">Plaintiff / Petitioner (Left)</label>
              <input
                type="text"
                value={caption.petitionerName}
                onChange={(e) => onChangeCaption({ ...caption, petitionerName: e.target.value })}
                placeholder="Full Name (Plaintiff / Petitioner)"
                className="w-full bg-black/40 border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] font-mono-code"
              />
            </div>

            <div>
              <label className="label block mb-1">Defendant / Respondent (Left)</label>
              <input
                type="text"
                value={caption.respondentName}
                onChange={(e) => onChangeCaption({ ...caption, respondentName: e.target.value })}
                placeholder="Full Name (Defendant / Respondent)"
                className="w-full bg-black/40 border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] font-mono-code"
              />
            </div>

            <div>
              <label className="label block mb-1">The Declarant / Moving Party (Left)</label>
              <input
                type="text"
                value={caption.declarantName}
                onChange={(e) => onChangeCaption({ ...caption, declarantName: e.target.value })}
                placeholder="Name of Signer / Declarant"
                className="w-full bg-black/40 border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] font-mono-code"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="label block mb-1">Case Number / Cause No. (Right)</label>
              <input
                type="text"
                value={caption.causeNumber}
                onChange={(e) => onChangeCaption({ ...caption, causeNumber: e.target.value })}
                placeholder="e.g. 25-2-09412-1 SEA"
                className="w-full bg-black/40 border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] font-mono-code"
              />
            </div>

            <div>
              <label className="label block mb-1">Document Title / Cause (Right)</label>
              <input
                type="text"
                value={caption.documentTitle}
                onChange={(e) => onChangeCaption({ ...caption, documentTitle: e.target.value })}
                placeholder="e.g. CIVIL SUMMONS (20-DAY NOTICE)"
                className="w-full bg-black/40 border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] font-mono-code uppercase"
              />
            </div>

            <div>
              <label className="label block mb-1">RCW Codes / Court Rules (Right)</label>
              <input
                type="text"
                value={caption.rcwCodes.join(', ')}
                onChange={(e) =>
                  onChangeCaption({
                    ...caption,
                    rcwCodes: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                placeholder="e.g. RCW 4.28.080, CR 4"
                className="w-full bg-black/40 border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] font-mono-code"
              />
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          SPLIT CASE CAPTION:
          LEFT SIDE: Plaintiff / Petitioner, Defendant / Respondent, Declarant
          LINE DOWN THE MIDDLE: Vertical divider rule
          RIGHT SIDE: Case Number, Cause / Document Title, RCW Codes
          BOTTOM LINE: Horizontal border across the bottom of the caption
          =================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 relative border-b-2 border-[var(--border)] bg-[#111114]">
        {/* LEFT SIDE: Plaintiff/Petitioner, Defendant/Respondent, The Declarant */}
        <div className="p-4 sm:p-5 space-y-3 font-mono-code text-xs md:border-r-2 md:border-[var(--border)]">
          <div className="text-[var(--ink-muted)] italic text-[11px]">
            {getActionHeading()}
          </div>

          <div className="space-y-1">
            <div className="font-bold text-sm text-[var(--ink)] tracking-wide">
              {caption.petitionerName.trim() || '__________________________'}
            </div>
            <div className="text-[11px] text-[var(--ink-muted)]">
              {getPetitionerTag()}
            </div>
          </div>

          <div className="text-[11px] font-semibold text-[var(--accent)] pl-3">
            v. / and
          </div>

          <div className="space-y-1">
            <div className="font-bold text-sm text-[var(--ink)] tracking-wide">
              {caption.respondentName.trim() || '__________________________'}
            </div>
            <div className="text-[11px] text-[var(--ink-muted)]">
              {getRespondentTag()}
            </div>
          </div>

          {/* The Declarant / Moving Party on left */}
          <div className="pt-2 border-t border-[var(--border)]/60 flex items-center justify-between text-[11px]">
            <span className="text-[var(--ink-muted)]">The Declarant:</span>
            <span className="font-semibold text-[var(--ink)] text-right">
              {caption.declarantName.trim() || '__________________________'}
            </span>
          </div>
        </div>

        {/* RIGHT SIDE: Case Number, Document Cause, and RCW Codes */}
        <div className="p-4 sm:p-5 space-y-3.5 font-mono-code text-xs flex flex-col justify-between bg-black/10">
          <div className="space-y-3">
            {/* Case / Cause Number */}
            <div className="pb-2 border-b border-[var(--border)]/60 flex items-center justify-between">
              <span className="text-[11px] text-[var(--ink-muted)] uppercase tracking-wider">
                Case / Cause No.
              </span>
              <span className="font-bold text-sm text-[var(--accent)] font-mono-code">
                {caption.causeNumber.trim() || 'NO. __________________'}
              </span>
            </div>

            {/* Document Title / Cause */}
            <div className="space-y-1">
              <span className="text-[10px] text-[var(--ink-muted)] uppercase tracking-wider block">
                Pleading Document Title / Cause:
              </span>
              <div className="font-oswald text-sm sm:text-base font-bold text-[var(--ink)] uppercase leading-snug tracking-wide">
                {caption.documentTitle.trim() || '__________________________'}
              </div>
            </div>
          </div>

          {/* RCW & Court Rules Codes that go with it */}
          <div className="pt-2.5 border-t border-[var(--border)]/60">
            <div className="text-[10px] text-[var(--ink-muted)] uppercase tracking-wider mb-1">
              Statutory Authority / RCW Codes:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {caption.rcwCodes && caption.rcwCodes.length > 0 ? (
                caption.rcwCodes.map((code, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/50 text-[10px] font-bold font-mono-code whitespace-nowrap"
                  >
                    {code}
                  </span>
                ))
              ) : (
                <span className="text-[11px] text-[var(--ink-muted)]">
                  RCW 9A.72.085 • CR 10
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Caption Bottom Bar Indicator */}
      <div className="px-4 py-1.5 bg-[#0A0A0C] flex items-center justify-between text-[10px] font-mono-code text-[var(--ink-muted)]">
        <span>LEFT: Parties &amp; Declarant | RIGHT: Case No, Cause &amp; RCW Codes</span>
        <span className="text-[var(--accent)]">Line down the middle &bull; Line across bottom</span>
      </div>
    </div>
  );
};
