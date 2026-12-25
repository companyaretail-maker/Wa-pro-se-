import React, { useState } from 'react';
import {
  Building2,
  Scale,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  FileText,
  MapPin,
  Clock,
  ArrowRight,
  Shield,
  HelpCircle,
} from 'lucide-react';
import { WA_COUNTIES } from '../data/courtData';

interface DistrictCourtViewProps {
  onNavigateToForms: () => void;
  onNavigateToCases: () => void;
  onNavigateToCheckout: () => void;
}

export const DistrictCourtView: React.FC<DistrictCourtViewProps> = ({
  onNavigateToForms,
  onNavigateToCases,
  onNavigateToCheckout,
}) => {
  const [selectedCounty, setSelectedCounty] = useState<string>('King County');

  const activeCountyInfo = WA_COUNTIES.find((c) => c.name === selectedCounty) || WA_COUNTIES[0];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono-code text-[var(--accent)] uppercase tracking-wider mb-1">
            <Building2 className="w-3.5 h-3.5" />
            Washington Courts of Limited Jurisdiction
          </div>
          <h1 className="font-oswald text-2xl sm:text-3xl font-bold text-[var(--ink)]">
            District Court Self-Help Portal
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-1">
            Jurisdictional limits, small claims procedures up to $10,000, civil disputes under $100,000, and county court locations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onNavigateToCases}
            className="px-3.5 py-2 rounded text-xs font-mono-code font-semibold uppercase tracking-wider bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all cursor-pointer"
          >
            Browse District Cases
          </button>
        </div>
      </div>

      {/* Jurisdictional Limits Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Small Claims */}
        <div className="p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="p-2 rounded bg-[var(--accent-soft)] text-[var(--accent)]">
              <DollarSign className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-black/40 text-[var(--accent)] border border-[var(--border)]">
              RCW 12.40
            </span>
          </div>
          <h3 className="font-oswald text-lg font-bold text-[var(--ink)]">
            Small Claims Division
          </h3>
          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
            Recovery of money damages up to <strong>$10,000</strong> for natural persons ($5,000 for corporations/collection agencies).
          </p>
          <div className="p-2.5 rounded bg-black/30 text-[11px] text-[var(--ink-muted)] space-y-1">
            <div>• No lawyers permitted without judge approval</div>
            <div>• Low filing fees ($14 - $29)</div>
            <div>• Mandatory informal dispute mediation</div>
          </div>
        </div>

        {/* Civil Actions */}
        <div className="p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="p-2 rounded bg-blue-500/10 text-blue-400">
              <Scale className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-black/40 text-blue-400 border border-[var(--border)]">
              RCW 3.66.020
            </span>
          </div>
          <h3 className="font-oswald text-lg font-bold text-[var(--ink)]">
            Civil Lawsuits (≤ $100k)
          </h3>
          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
            Breach of contract, property damage, debt claims, and personal injury where the amount does not exceed <strong>$100,000</strong>.
          </p>
          <div className="p-2.5 rounded bg-black/30 text-[11px] text-[var(--ink-muted)] space-y-1">
            <div>• Governed by Civil Rules (CRLJ)</div>
            <div>• 20-day answer deadline from service</div>
            <div>• 6-person jury upon demand and fee</div>
          </div>
        </div>

        {/* Anti-Harassment & Infractions */}
        <div className="p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="p-2 rounded bg-emerald-500/10 text-emerald-400">
              <Shield className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-black/40 text-emerald-400 border border-[var(--border)]">
              RCW 7.105
            </span>
          </div>
          <h3 className="font-oswald text-lg font-bold text-[var(--ink)]">
            Anti-Harassment &amp; Name Changes
          </h3>
          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
            Civil protection orders against non-intimate partners (neighbors, acquaintances) and official petitions for legal name change.
          </p>
          <div className="p-2.5 rounded bg-black/30 text-[11px] text-[var(--ink-muted)] space-y-1">
            <div>• Emergency ex parte orders available</div>
            <div>• Traffic &amp; municipal code infraction hearings</div>
            <div>• Criminal misdemeanor trials</div>
          </div>
        </div>
      </div>

      {/* Small Claims Step-by-Step Guide */}
      <div className="p-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-4">
        <h2 className="font-oswald text-xl font-bold text-[var(--ink)] uppercase flex items-center gap-2">
          <span>Washington Small Claims Court Process ($10,000 Max)</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded bg-black/30 border border-[var(--border)] space-y-1">
            <div className="text-[10px] font-mono-code text-[var(--accent)] font-bold">STEP 1</div>
            <h4 className="font-bold text-xs text-[var(--ink)]">File Notice of Claim</h4>
            <p className="text-[11px] text-[var(--ink-muted)]">
              File in the District Court where the defendant lives or where the claim arose. Pay filing fee ($14-$29).
            </p>
          </div>

          <div className="p-3.5 rounded bg-black/30 border border-[var(--border)] space-y-1">
            <div className="text-[10px] font-mono-code text-[var(--accent)] font-bold">STEP 2</div>
            <h4 className="font-bold text-xs text-[var(--ink)]">Serve Defendant</h4>
            <p className="text-[11px] text-[var(--ink-muted)]">
              Serve via certified mail (return receipt requested) or sheriff/process server at least 10 days before hearing.
            </p>
          </div>

          <div className="p-3.5 rounded bg-black/30 border border-[var(--border)] space-y-1">
            <div className="text-[10px] font-mono-code text-[var(--accent)] font-bold">STEP 3</div>
            <h4 className="font-bold text-xs text-[var(--ink)]">Mediation</h4>
            <p className="text-[11px] text-[var(--ink-muted)]">
              Meet with a trained court mediator. If a settlement is reached, the judge signs a binding agreement.
            </p>
          </div>

          <div className="p-3.5 rounded bg-black/30 border border-[var(--border)] space-y-1">
            <div className="text-[10px] font-mono-code text-[var(--accent)] font-bold">STEP 4</div>
            <h4 className="font-bold text-xs text-[var(--ink)]">Judge Hearing</h4>
            <p className="text-[11px] text-[var(--ink-muted)]">
              Present photos, receipts, estimates, contracts, and witness statements directly to the judge.
            </p>
          </div>
        </div>
      </div>

      {/* County Court Finder */}
      <div className="p-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-oswald text-lg font-bold text-[var(--ink)] uppercase flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[var(--accent)]" />
              <span>County District Court Facility Directory</span>
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Locate your local county District Court seat and filing division.
            </p>
          </div>

          <select
            value={selectedCounty}
            onChange={(e) => setSelectedCounty(e.target.value)}
            className="bg-black/40 border border-[var(--border)] rounded px-3 py-1.5 text-xs text-[var(--ink)] font-mono-code focus:outline-none focus:border-[var(--accent)]"
          >
            {WA_COUNTIES.map((c) => (
              <option key={c.name} value={c.name} className="bg-[#161618]">
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="p-4 rounded bg-black/30 border border-[var(--border)] space-y-2 text-xs">
          <div className="font-bold text-sm text-[var(--accent)]">{activeCountyInfo.name} District Court</div>
          <div className="text-[var(--ink-muted)]">
            <strong>District Court Divisions / Facilities:</strong> {activeCountyInfo.districtSeat}
          </div>
          <div className="text-[var(--ink-muted)]">
            <strong>Superior Court Seat:</strong> {activeCountyInfo.superiorSeat}
          </div>
          <p className="text-[11px] text-[var(--ink-muted)] pt-1 border-t border-[var(--border)]">
            Note: Most District Courts accept in-person filings at the clerk's window or e-filing via the county's court portal (e.g. King County E-Filing, Odyssey Portal).
          </p>
        </div>
      </div>

      {/* Fee Waiver & Indigency */}
      <div className="p-4 rounded-lg border border-[var(--border)] bg-black/40 flex items-start gap-3 text-xs text-[var(--ink-muted)]">
        <HelpCircle className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
        <div>
          <strong className="text-[var(--ink)]">Cannot afford filing fees? (GR 34 Fee Waiver):</strong> If you receive public assistance (TANF, SNAP, SSI) or your household income is under 125% of the federal poverty guidelines, you can file form <em>WPF GR 34.0100 (Motion and Declaration for Waiver of Civil Filing Fees)</em> with your initial claim to ask the judge to waive all court fees and surcharges.
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <span className="text-xs text-[var(--ink-muted)]">
          Ready to prepare your Washington District Court claim, answer, or declaration?
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={onNavigateToForms}
            className="px-3.5 py-1.5 rounded text-xs font-mono-code font-semibold uppercase tracking-wider bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Open Pleading Builder</span>
          </button>
          <button
            onClick={onNavigateToCheckout}
            className="px-3.5 py-1.5 rounded text-xs font-mono-code font-semibold uppercase tracking-wider border border-[var(--border)] hover:bg-white/[0.05] text-[var(--ink)] transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <span>Unlock Court Packets ($99)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
