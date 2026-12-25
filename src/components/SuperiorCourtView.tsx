import React, { useState } from 'react';
import {
  Landmark,
  Scale,
  Users,
  Calendar,
  FileText,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Clock,
  ArrowRight,
  Shield,
  HelpCircle,
} from 'lucide-react';
import { WA_COUNTIES } from '../data/courtData';

interface SuperiorCourtViewProps {
  onNavigateToForms: () => void;
  onNavigateToCases: () => void;
  onNavigateToCheckout: () => void;
  onOpenDeadlineCalculator?: () => void;
}

export const SuperiorCourtView: React.FC<SuperiorCourtViewProps> = ({
  onNavigateToForms,
  onNavigateToCases,
  onNavigateToCheckout,
  onOpenDeadlineCalculator,
}) => {
  const [selectedCounty, setSelectedCounty] = useState<string>('King County');

  const activeCountyInfo = WA_COUNTIES.find((c) => c.name === selectedCounty) || WA_COUNTIES[0];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono-code text-[var(--accent)] uppercase tracking-wider mb-1">
            <Landmark className="w-3.5 h-3.5" />
            Washington Courts of General Jurisdiction
          </div>
          <h1 className="font-oswald text-2xl sm:text-3xl font-bold text-[var(--ink)]">
            Superior Court Self-Help Portal
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-1">
            Family law (Title 26 RCW), major civil lawsuits (&gt; $100k), probate, court commissioner rules, and mandatory parenting seminars.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onNavigateToForms}
            className="px-3.5 py-2 rounded text-xs font-mono-code font-semibold uppercase tracking-wider bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Generate Pleading</span>
          </button>
        </div>
      </div>

      {/* Superior Court Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Family Law */}
        <div className="p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="p-2 rounded bg-purple-500/10 text-purple-400">
              <Users className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-black/40 text-purple-400 border border-[var(--border)]">
              Title 26 RCW
            </span>
          </div>
          <h3 className="font-oswald text-lg font-bold text-[var(--ink)]">
            Family Law &amp; Domestic
          </h3>
          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
            Exclusive jurisdiction over dissolution of marriage, legal separation, child custody, parenting plans, child support, and adoption.
          </p>
          <div className="p-2.5 rounded bg-black/30 text-[11px] text-[var(--ink-muted)] space-y-1">
            <div>• Mandatory 90-day statutory waiting period</div>
            <div>• Mandatory 4-hour parenting class</div>
            <div>• Financial Declarations with paystubs/taxes</div>
          </div>
        </div>

        {/* Major Civil Litigation */}
        <div className="p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="p-2 rounded bg-blue-500/10 text-blue-400">
              <Scale className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-black/40 text-blue-400 border border-[var(--border)]">
              CR 1 - 86
            </span>
          </div>
          <h3 className="font-oswald text-lg font-bold text-[var(--ink)]">
            Major Civil Claims (&gt; $100k)
          </h3>
          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
            Commercial disputes, real property title, equity, injunctions, and claims exceeding the District Court $100,000 limit.
          </p>
          <div className="p-2.5 rounded bg-black/30 text-[11px] text-[var(--ink-muted)] space-y-1">
            <div>• Formal Washington court pleading format (GR 14)</div>
            <div>• Civil Rules CR 4 (Service) &amp; CR 6 (Deadlines)</div>
            <div>• 12-person jury option</div>
          </div>
        </div>

        {/* Probate & Guardianship */}
        <div className="p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="p-2 rounded bg-emerald-500/10 text-emerald-400">
              <Shield className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-black/40 text-emerald-400 border border-[var(--border)]">
              Title 11 RCW
            </span>
          </div>
          <h3 className="font-oswald text-lg font-bold text-[var(--ink)]">
            Probate &amp; Guardianship
          </h3>
          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
            Estate administration, letters testamentary, non-probate notice to creditors, minor guardianship, and adult protective arrangements.
          </p>
          <div className="p-2.5 rounded bg-black/30 text-[11px] text-[var(--ink-muted)] space-y-1">
            <div>• Small Estate Affidavits (under $100k)</div>
            <div>• Ex parte probate presentation</div>
            <div>• Notice to Department of Social &amp; Health Services</div>
          </div>
        </div>
      </div>

      {/* Critical Superior Court Rules */}
      <div className="p-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-4">
        <h2 className="font-oswald text-xl font-bold text-[var(--ink)] uppercase flex items-center gap-2">
          <span>Critical Superior Court Practice Rules for Pro Se Litigants</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded bg-black/30 border border-[var(--border)] space-y-2">
            <div className="flex items-center gap-2 text-[var(--accent)] font-bold text-xs font-mono-code">
              <Clock className="w-4 h-4" />
              <span>THE 90-DAY COOLING-OFF PERIOD (RCW 26.09.030)</span>
            </div>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              In Washington, a divorce cannot be finalized until at least <strong>90 full calendar days</strong> have elapsed after both the petition is filed AND the summons/petition are personally served (or joinder is filed). Even if you and your spouse agree on everything, the court cannot enter the final decree early.
            </p>
          </div>

          <div className="p-4 rounded bg-black/30 border border-[var(--border)] space-y-2">
            <div className="flex items-center gap-2 text-[var(--accent)] font-bold text-xs font-mono-code">
              <Calendar className="w-4 h-4" />
              <span>CIVIL RULE 6(a) TIME COMPUTATION</span>
            </div>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              When counting procedural days under Civil Rules: the day of the triggering act is not counted. If the period is less than 7 days, intermediate weekends and RCW 1.16.050 legal holidays are excluded. The last day rolls forward if it falls on a non-judicial day.
            </p>
            {onOpenDeadlineCalculator && (
              <button
                onClick={onOpenDeadlineCalculator}
                className="mt-2 text-xs font-mono-code text-[var(--accent)] hover:underline flex items-center gap-1 cursor-pointer font-bold"
              >
                <span>Launch CR 6 Deadline Calculator &rarr;</span>
              </button>
            )}
          </div>

          <div className="p-4 rounded bg-black/30 border border-[var(--border)] space-y-2">
            <div className="flex items-center gap-2 text-yellow-400 font-bold text-xs font-mono-code">
              <AlertTriangle className="w-4 h-4" />
              <span>COMMISSIONERS VS. JUDGES (MOTION FOR REVISION)</span>
            </div>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              Most family law motions are heard by Court Commissioners. If you disagree with a commissioner's ruling, you have only <strong>10 calendar days</strong> from entry of the order to file a <em>Motion for Revision</em> under RCW 2.24.050 to have an elected Superior Court Judge review the record de novo.
            </p>
          </div>

          <div className="p-4 rounded bg-black/30 border border-[var(--border)] space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs font-mono-code">
              <Users className="w-4 h-4" />
              <span>FAMILY LAW FACILITATORS</span>
            </div>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              Nearly every Washington Superior Court operates a Family Law Facilitator office. Facilitators cannot give legal advice, but for a small fee ($20-$35), they will review your completed forms for technical completeness before you present them to a commissioner.
            </p>
          </div>
        </div>
      </div>

      {/* County Superior Court Directory */}
      <div className="p-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-oswald text-lg font-bold text-[var(--ink)] uppercase flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[var(--accent)]" />
              <span>County Superior Court Courthouse Directory</span>
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Select your county to verify the courthouse seat.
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
          <div className="font-bold text-sm text-[var(--accent)]">{activeCountyInfo.name} Superior Court</div>
          <div className="text-[var(--ink-muted)]">
            <strong>Main Courthouse / Judicial Seat:</strong> {activeCountyInfo.superiorSeat}
          </div>
          <div className="text-[var(--ink-muted)]">
            <strong>Family Court / Unified Family Court (UFC):</strong> Most filings go through the Superior Court Clerk's Office. King County has two major branches: Seattle (King County Courthouse) and South County (Maleng Regional Justice Center in Kent).
          </div>
          <div className="pt-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono-code text-[var(--ink-muted)]">
              Always check your county's Local Court Rules (e.g. KCLR, PCLR, SCLR) for local page limits and hearing scheduling times.
            </span>
            <button
              onClick={onNavigateToForms}
              className="text-xs font-mono-code text-[var(--accent)] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Build Washington Pleading</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <span className="text-xs text-[var(--ink-muted)]">
          Need official Washington Superior Court civil or domestic relation pleadings?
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
