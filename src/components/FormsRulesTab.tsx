import React, { useMemo, useState } from 'react';
import { ArrowRight, Building2, Check, Search } from 'lucide-react';
import {
  COUNTY_DIRECTORY,
  GR34_MONTHLY_125_FPL,
  WA_COURT_FORMS,
} from '../data/waLegalData';
import type { CourtFormRef, PleadingTemplateType } from '../types/legal';

interface FormsRulesTabProps {
  activeCounty: string;
  onDraftGR34Motion: (prefill: {
    templateType: PleadingTemplateType;
    title: string;
    reliefRequested: string;
    factsBody: string;
  }) => void;
}

const CATEGORIES: Array<'All' | CourtFormRef['category']> = [
  'All',
  'Fee Waivers & Service',
  'Civil',
  'Small Claims',
  'Eviction / Housing',
  'Family Law',
  'Protection Orders',
];

export const FormsRulesTab: React.FC<FormsRulesTabProps> = ({
  activeCounty,
  onDraftGR34Motion,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    'All' | CourtFormRef['category']
  >('All');

  // GR 34 Fee Waiver Estimator state
  const [householdSize, setHouseholdSize] = useState(2);
  const [monthlyIncome, setMonthlyIncome] = useState(1950);
  const [receivesBenefits, setReceivesBenefits] = useState(false);

  const fplThreshold = GR34_MONTHLY_125_FPL[householdSize] ?? 2203;
  const qualifiesAutomatic = receivesBenefits || monthlyIncome <= fplThreshold;

  const filteredForms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WA_COURT_FORMS.filter((f) => {
      const catMatch =
        selectedCategory === 'All' || f.category === selectedCategory;
      const textMatch =
        !q ||
        f.code.toLowerCase().includes(q) ||
        f.title.toLowerCase().includes(q) ||
        f.summary.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [searchQuery, selectedCategory]);

  const sortedCounties = useMemo(() => {
    return [...COUNTY_DIRECTORY].sort((a, b) => {
      if (a.county === activeCounty) return -1;
      if (b.county === activeCounty) return 1;
      return a.county.localeCompare(b.county);
    });
  }, [activeCounty]);

  const handleLaunchGR34Draft = () => {
    const basis = receivesBenefits
      ? 'I currently receive qualifying means-tested public assistance (such as Basic Food/SNAP, Apple Health/Medicaid, SSI, TANF, or ABD).'
      : `My household size is ${householdSize} and my net monthly household income is $${monthlyIncome.toLocaleString()}, which is ${
          monthlyIncome <= fplThreshold
            ? `at or below the 125% Federal Poverty Guideline threshold of $${fplThreshold.toLocaleString()}/month`
            : `insufficient after essential living expenses to pay court fees without financial hardship`
        }.`;

    onDraftGR34Motion({
      templateType: 'Motion & Declaration for Fee Waiver (GR 34)',
      title:
        'MOTION AND DECLARATION FOR WAIVER OF CIVIL FILING FEES AND SURCHARGES (GR 34)',
      reliefRequested:
        'Pursuant to Washington General Rule 34, the moving party requests an Order waiving all civil filing fees, clerk surcharges, and sheriff service fees.',
      factsBody: `1. I am a self-represented party appearing Pro Se in ${activeCounty} County.\n2. ${basis}\n3. Requiring payment of civil filing fees would deprive me of funds needed for basic household necessities (GR 34(a)(3)).`,
    });
  };

  return (
    <div className="space-y-8">
      {/* GR 34 Fee Waiver Interactive Calculator */}
      <section className="bg-white border border-[#E2E0D8] rounded-xl p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-semibold text-[#141E28]">
              WA GR 34 Civil Fee Waiver Estimator
            </h1>
            <p className="text-sm text-[#5A6572] mt-1 leading-relaxed">
              Under Washington General Rule 34, courts must waive filing fees if
              you receive qualifying public assistance or earn at or below 125%
              of Federal Poverty Guidelines (or face financial hardship).
            </p>
          </div>
          <button
            type="button"
            onClick={handleLaunchGR34Draft}
            className="h-10 px-4 text-sm font-medium rounded-lg bg-[#1B4D3E] text-white hover:bg-[#153D31] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span>Draft GR 34 Motion</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 pt-6 border-t border-[#E2E0D8] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A5563] mb-1.5">
                Household Size (Adults + Dependents)
              </label>
              <select
                value={householdSize}
                onChange={(e) => setHouseholdSize(Number(e.target.value))}
                className="w-full h-10 px-3 text-sm font-mono border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'person' : 'people'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5563] mb-1.5">
                Monthly Net Household Income (USD)
              </label>
              <input
                type="number"
                min={0}
                step={50}
                value={monthlyIncome}
                onChange={(e) =>
                  setMonthlyIncome(Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full h-10 px-3 text-sm font-mono tabular-nums border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none"
              />
            </div>
            <label className="sm:col-span-2 p-3.5 border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={receivesBenefits}
                onChange={(e) => setReceivesBenefits(e.target.checked)}
                className="w-4 h-4 accent-[#1B4D3E]"
              />
              <span className="text-sm text-[#141E28]">
                Household receives SNAP/Basic Food, TANF, SSI, Apple Health
                (Medicaid), or HEN
              </span>
            </label>
          </div>

          <div className="lg:col-span-5 bg-[#F8F7F4] border border-[#E2E0D8] rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#5A6572]">
              <span>125% FPL Monthly Limit ({householdSize} person)</span>
              <span className="font-mono tabular-nums font-medium text-[#141E28]">
                ${fplThreshold.toLocaleString()}/mo
              </span>
            </div>
            <p
              className={`text-lg font-semibold flex items-center gap-2 ${
                qualifiesAutomatic ? 'text-[#16A34A]' : 'text-[#9A6B16]'
              }`}
            >
              {qualifiesAutomatic && <Check className="w-5 h-5 shrink-0" />}
              <span>
                {qualifiesAutomatic
                  ? 'Likely Eligible for Mandatory GR 34 Waiver'
                  : 'May Apply Under GR 34(a)(3)(C) Hardship'}
              </span>
            </p>
            <p className="text-xs text-[#4A5563] leading-relaxed">
              {qualifiesAutomatic
                ? 'Under GR 34(a)(3)(A)-(B), meeting means-tested benefits or ≤125% FPL establishes presumptive indigency.'
                : 'Above 125% FPL, you may still petition under GR 34(a)(3)(C) by itemizing rent, medical, childcare, and utility obligations on Form WPF All Cases 01.0320.'}
            </p>
          </div>
        </div>
      </section>

      {/* Official Washington Court Forms & Rules Directory */}
      <section className="bg-white border border-[#E2E0D8] rounded-xl p-6 lg:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-[#E2E0D8]">
          <div>
            <h2 className="text-xl font-semibold text-[#141E28]">
              Washington Pattern Forms & Civil Rules Index
            </h2>
            <p className="text-sm text-[#5A6572] mt-0.5">
              Essential statewide forms, filing fees, and CR 4 / CR 5 service
              requirements.
            </p>
          </div>
          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-[#7B8694] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Search form code or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-3 text-sm border border-[#D7D4CA] rounded-lg bg-[#F8F7F4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/30"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#1B4D3E] text-white'
                  : 'bg-[#F1EFEA] text-[#4A5563] hover:text-[#141E28]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredForms.map((form) => (
            <article
              key={form.code}
              className="border border-[#E2E0D8] rounded-xl p-5 flex flex-col justify-between space-y-4 bg-[#FCFBF9]"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6572]">
                  <span className="font-mono font-medium text-[#1B4D3E]">
                    {form.code}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{form.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{form.courtLevel}</span>
                </div>
                <h3 className="text-base font-semibold text-[#141E28]">
                  {form.title}
                </h3>
                <p className="text-sm text-[#4A5563] leading-relaxed">
                  {form.summary}
                </p>
              </div>

              <div className="pt-3 border-t border-[#E2E0D8] space-y-2 text-xs">
                <p className="text-[#141E28]">
                  <span className="font-semibold">Fee:</span> {form.feeNote}
                </p>
                <p className="text-[#4A5563]">
                  <span className="font-semibold text-[#141E28]">
                    Service:
                  </span>{' '}
                  {form.serviceRule}
                </p>
                <ul className="list-disc pl-4 space-y-1 text-[#5A6572] pt-1">
                  {form.keySteps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* WA County Clerk & Local Rules Directory */}
      <section className="bg-white border border-[#E2E0D8] rounded-xl p-6 lg:p-8 space-y-5">
        <div className="flex items-center gap-2.5 pb-4 border-b border-[#E2E0D8]">
          <Building2 className="w-5 h-5 text-[#1B4D3E]" />
          <div>
            <h2 className="text-xl font-semibold text-[#141E28]">
              Washington County Clerk & Local Rules (LCR) Directory
            </h2>
            <p className="text-xs text-[#5A6572]">
              Showing {activeCounty} County first based on your active matter.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#ECEAE4]">
          {sortedCounties.map((entry) => (
            <div
              key={entry.county}
              className="py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
            >
              <div className="lg:col-span-4">
                <p className="text-sm font-semibold text-[#141E28]">
                  {entry.county} County
                  {entry.county === activeCounty ? ' (Active Matter)' : ''}
                </p>
                <p className="text-xs text-[#4A5563] mt-0.5">
                  {entry.courthouseName}
                </p>
                <p className="text-xs text-[#5A6572] mt-1">{entry.address}</p>
              </div>
              <div className="lg:col-span-4 text-xs text-[#4A5563] space-y-1">
                <p className="font-semibold text-[#141E28]">
                  Local Rules & Working Copies
                </p>
                <p>{entry.localRules}</p>
              </div>
              <div className="lg:col-span-4 text-xs text-[#4A5563] space-y-1">
                <p className="font-semibold text-[#141E28]">
                  E-Filing & Self-Help
                </p>
                <p>{entry.eFiling}</p>
                <p className="text-[#1B4D3E]">{entry.facilitatorInfo}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
