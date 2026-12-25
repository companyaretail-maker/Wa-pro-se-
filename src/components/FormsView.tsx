import React, { useState } from 'react';
import {
  FileText,
  Search,
  Download,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Sparkles,
  ArrowRight,
  UploadCloud,
  Send,
  Sliders,
  FolderOpen,
} from 'lucide-react';
import { MANDATORY_FORMS, WA_COUNTIES, CourtFormItem } from '../data/courtData';
import { CaseCaption, FactEntry, EMPTY_CAPTION, captionErrors } from '../pleading';
import { generateDraftPleading, fetchPaidPacket } from '../pdfGenerator';
import { CaseCaptionBox, FullCaseCaption } from './CaseCaptionBox';
import { FormTemplateView } from './FormTemplateView';

interface FormsViewProps {
  onNavigateToCheckout: () => void;
  onScanRedaction?: (text: string) => void;
  initialCaption?: CaseCaption;
  initialFacts?: FactEntry[];
  initialTemplateId?: string;
  onOpenEFile?: () => void;
  onOpenServe?: () => void;
  onOpenInProStudio?: (title: string, content: string) => void;
  hasPurchased?: boolean;
}

export const FormsView: React.FC<FormsViewProps> = ({
  onNavigateToCheckout,
  onScanRedaction,
  initialCaption,
  initialFacts,
  initialTemplateId,
  onOpenEFile,
  onOpenServe,
  onOpenInProStudio,
  hasPurchased = false,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'templates' | 'builder' | 'directory'>('templates');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTemplateForBlanks, setSelectedTemplateForBlanks] = useState<string>(
    initialTemplateId || 'cr-4-summons'
  );

  React.useEffect(() => {
    if (initialTemplateId) {
      setSelectedTemplateForBlanks(initialTemplateId);
      setActiveSubTab('templates');
    }
  }, [initialTemplateId]);

  // Unified Full Case Caption State (used across both Template Blanks and Washington Pleading Builder)
  const [fullCaption, setFullCaption] = useState<FullCaseCaption>({
    countyName: initialCaption?.countyName || '',
    courtLevel: 'Superior Court',
    actionType: (initialCaption?.actionType as any) || 'marriage',
    petitionerName: initialCaption?.petitionerName || '',
    respondentName: initialCaption?.respondentName || '',
    declarantName: initialCaption?.declarantName || '',
    causeNumber: initialCaption?.causeNumber || '',
    documentTitle: initialCaption?.documentTitle || '',
    rcwCodes: [],
    signedAtCity: initialCaption?.signedAtCity || '',
    signedAtState: initialCaption?.signedAtState || 'Washington',
  });

  const [facts, setFacts] = useState<FactEntry[]>(
    initialFacts || [
      {
        id: '1',
        date: '',
        desc: '',
      },
    ]
  );

  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [builderError, setBuilderError] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialCaption) {
      setFullCaption((prev) => ({
        ...prev,
        countyName: initialCaption.countyName || prev.countyName,
        actionType: (initialCaption.actionType as any) || prev.actionType,
        petitionerName: initialCaption.petitionerName || prev.petitionerName,
        respondentName: initialCaption.respondentName || prev.respondentName,
        declarantName: initialCaption.declarantName || prev.declarantName,
        causeNumber: initialCaption.causeNumber || prev.causeNumber,
        documentTitle: initialCaption.documentTitle || prev.documentTitle,
        signedAtCity: initialCaption.signedAtCity || prev.signedAtCity,
        signedAtState: initialCaption.signedAtState || prev.signedAtState,
      }));
    }
  }, [initialCaption]);

  React.useEffect(() => {
    if (initialFacts && initialFacts.length > 0) {
      setFacts(initialFacts);
    }
  }, [initialFacts]);

  const addFactRow = () => {
    setFacts((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        date: new Date().toISOString().split('T')[0],
        desc: '',
      },
    ]);
  };

  const removeFactRow = (id: string) => {
    setFacts((prev) => prev.filter((f) => f.id !== id));
  };

  const updateFactRow = (id: string, field: 'date' | 'desc', val: string) => {
    setFacts((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [field]: val } : f))
    );
  };

  const handleGenerateDraft = async () => {
    const pleadingCaption: CaseCaption = {
      countyName: fullCaption.countyName,
      actionType: fullCaption.actionType === 'marriage' ? 'marriage' : fullCaption.actionType === 'parentage' ? 'parentage' : 'other',
      petitionerName: fullCaption.petitionerName,
      respondentName: fullCaption.respondentName,
      causeNumber: fullCaption.causeNumber,
      documentTitle: fullCaption.documentTitle,
      declarantName: fullCaption.declarantName,
      signedAtCity: fullCaption.signedAtCity,
      signedAtState: fullCaption.signedAtState,
    };

    const errs = captionErrors(pleadingCaption);
    if (errs.length > 0) {
      setBuilderError(`Please complete mandatory caption fields: ${errs.join(', ')}`);
      return;
    }
    setBuilderError(null);
    setIsGenerating(true);
    try {
      const token = localStorage.getItem('wa_pro_se_token');
      let blob: Blob;

      if (hasPurchased && token) {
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
      a.download = `${fullCaption.documentTitle.replace(/\s+/g, '_')}_${hasPurchased ? 'OFFICIAL' : 'DRAFT'}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 4000);
    } catch (e: any) {
      setBuilderError(e.message || 'Failed to generate pleading PDF.');
    } finally {
      setIsGenerating(false);
    }
  };

  const filteredForms = MANDATORY_FORMS.filter((f) => {
    const matchesCat = selectedCategory === 'All' || f.category === selectedCategory;
    const matchesSearch =
      f.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Sub-tab Navigation Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono-code text-[var(--accent)] uppercase tracking-wider mb-1">
            <FileText className="w-3.5 h-3.5" />
            Washington Court Forms &amp; Pleadings Suite
          </div>
          <h1 className="font-oswald text-2xl sm:text-3xl font-bold text-[var(--ink)]">
            Court Form Templates &amp; Pleading Generator
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-1">
            Fill in the blanks on official Washington templates, generate court-compliant GR 14 declarations, and utilize E-File &amp; Service tools.
          </p>
        </div>

        {/* 3 Sub-tab Toggles */}
        <div className="flex items-center gap-1 bg-[#111113] p-1 rounded-md border border-[var(--border)] shrink-0 overflow-x-auto">
          <button
            onClick={() => setActiveSubTab('templates')}
            className={`px-3 py-1.5 rounded text-xs font-mono-code font-semibold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeSubTab === 'templates'
                ? 'bg-[var(--accent)] text-[#0D0D0E]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Form Templates (Fill-in Blanks)</span>
          </button>
          <button
            onClick={() => setActiveSubTab('builder')}
            className={`px-3 py-1.5 rounded text-xs font-mono-code font-semibold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeSubTab === 'builder'
                ? 'bg-[var(--accent)] text-[#0D0D0E]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Pleading &amp; Declaration Builder</span>
          </button>
          <button
            onClick={() => setActiveSubTab('directory')}
            className={`px-3 py-1.5 rounded text-xs font-mono-code font-semibold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeSubTab === 'directory'
                ? 'bg-[var(--accent)] text-[#0D0D0E]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Forms Directory</span>
          </button>
        </div>
      </div>

      {/* ===================================================================
          SUB-TAB 1: FORM TEMPLATES WITH FILL-IN-THE-BLANKS
          =================================================================== */}
      {activeSubTab === 'templates' && (
        <FormTemplateView
          onOpenEFile={onOpenEFile || (() => {})}
          onOpenServe={onOpenServe || (() => {})}
          onNavigateToCheckout={onNavigateToCheckout}
          onOpenInProStudio={onOpenInProStudio}
          caption={fullCaption}
          onChangeCaption={setFullCaption}
          selectedTemplateId={selectedTemplateForBlanks}
          hasPurchased={hasPurchased}
        />
      )}

      {/* ===================================================================
          SUB-TAB 2: WASHINGTON COURT PLEADING & DECLARATION BUILDER (GR 14)
          =================================================================== */}
      {activeSubTab === 'builder' && (
        <div className="space-y-6">
          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
            <div className="text-xs text-[var(--ink-muted)] font-mono-code">
              Washington General Rule 14 &amp; RCW 9A.72.085 Court Pleading Format
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {onOpenInProStudio && (
                <button
                  type="button"
                  onClick={() => {
                    const county = fullCaption.countyName.trim()
                      ? fullCaption.countyName.trim().toUpperCase().replace(/\s+COUNTY$/, '')
                      : '______________________';
                    const body = [
                      `IN THE ${fullCaption.courtLevel.toUpperCase()} OF THE STATE OF WASHINGTON`,
                      `IN AND FOR THE COUNTY OF ${county}`,
                      '',
                      `${fullCaption.petitionerName.trim() || '__________________________'}, Petitioner / Plaintiff,`,
                      'v.',
                      `${fullCaption.respondentName.trim() || '__________________________'}, Respondent / Defendant.`,
                      '',
                      `NO. ${fullCaption.causeNumber.trim() || '__________________'}`,
                      `${fullCaption.documentTitle.trim().toUpperCase() || 'DECLARATION'}`,
                      '',
                      ...facts.map((f, idx) => `${idx + 1}. ${f.date || '____________'}: ${f.desc || '__________________________'}`),
                      '',
                      'I declare under penalty of perjury under the laws of the State of Washington that the foregoing is true and correct.',
                      `Signed at ${fullCaption.signedAtCity.trim() || '______________________'}, ${fullCaption.signedAtState.trim() || 'Washington'} on __________________, 20___.`,
                      '',
                      '________________________________________',
                      `${fullCaption.declarantName.trim() || '__________________________'}`,
                    ].join('\n');
                    onOpenInProStudio(fullCaption.documentTitle || 'Court Declaration', body);
                  }}
                  className="px-3 py-1.5 rounded text-xs font-mono-code font-bold bg-[#2563eb] hover:bg-[#1d4ed8] text-white transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Word &amp; Adobe Pro Studio</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenEFile}
                className="px-3 py-1.5 rounded text-xs font-mono-code font-bold uppercase bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>E-File Portal</span>
              </button>
              <button
                type="button"
                onClick={onOpenServe}
                className="px-3 py-1.5 rounded text-xs font-mono-code font-bold uppercase border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Serve Documents</span>
              </button>
            </div>
          </div>

          {/* Official Washington Case Caption Box */}
          <CaseCaptionBox caption={fullCaption} onChangeCaption={setFullCaption} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Builder Form (Left Column) */}
            <div className="lg:col-span-7 space-y-6">
              {/* Factual Chronology */}
              <div className="p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-oswald text-base font-bold text-[var(--ink)] uppercase">
                      Numbered Factual Chronology
                    </h3>
                    <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                      Numbered chronological statements. Personal knowledge only under ER 602.
                    </p>
                  </div>
                  <button
                    onClick={addFactRow}
                    className="px-3 py-1.5 rounded text-xs font-mono-code font-semibold uppercase bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Fact</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {facts.map((fact, idx) => (
                    <div
                      key={fact.id}
                      className="p-3 rounded bg-black/30 border border-[var(--border)] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono-code font-bold text-[var(--accent)]">
                          Fact #{idx + 1}
                        </span>
                        <div className="flex items-center gap-2">
                          <input
                            type="date"
                            value={fact.date}
                            onChange={(e) => updateFactRow(fact.id, 'date', e.target.value)}
                            className="bg-black/50 border border-[var(--border)] rounded px-2 py-1 text-xs text-[var(--ink)] font-mono-code focus:outline-none focus:border-[var(--accent)]"
                          />
                          {facts.length > 1 && (
                            <button
                              onClick={() => removeFactRow(fact.id)}
                              className="p-1 text-[var(--ink-muted)] hover:text-red-400 cursor-pointer"
                              title="Remove fact"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <textarea
                        rows={2}
                        value={fact.desc}
                        onChange={(e) => updateFactRow(fact.id, 'desc', e.target.value)}
                        placeholder="State what happened, who was present, and what was said or observed..."
                        className="w-full bg-black/40 border border-[var(--border)] rounded p-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Declarant Signature Box */}
              <div className="p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-3">
                <h3 className="font-oswald text-base font-bold text-[var(--ink)] uppercase">
                  RCW 9A.72.085 Perjury Declaration
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  Mandatory statutory language: "I declare under penalty of perjury under the laws of the State of Washington that the foregoing is true and correct."
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <label className="label block mb-1">Declarant Full Name</label>
                    <input
                      type="text"
                      value={fullCaption.declarantName}
                      onChange={(e) => setFullCaption({ ...fullCaption, declarantName: e.target.value })}
                      placeholder="Signer's Name"
                      className="w-full bg-black/30 border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div>
                    <label className="label block mb-1">City Where Signed</label>
                    <input
                      type="text"
                      value={fullCaption.signedAtCity}
                      onChange={(e) => setFullCaption({ ...fullCaption, signedAtCity: e.target.value })}
                      placeholder="e.g. Seattle, Tacoma"
                      className="w-full bg-black/30 border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div>
                    <label className="label block mb-1">State Where Signed</label>
                    <input
                      type="text"
                      value={fullCaption.signedAtState}
                      onChange={(e) => setFullCaption({ ...fullCaption, signedAtState: e.target.value })}
                      placeholder="Washington"
                      className="w-full bg-black/30 border border-[var(--border)] rounded px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Live Document Preview & Actions (Right Column) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="sticky top-4 space-y-4">
                {/* Preview Sheet */}
                <div className="p-5 rounded-lg border border-[var(--border)] bg-[#111113] shadow-xl space-y-4 font-mono-code text-[11px]">
                  <div className="flex items-center justify-between border-b border-[var(--border)] pb-2 text-[10px] text-[var(--ink-muted)]">
                    <span>LIVE PLEADING PREVIEW (WA GR 14 RULES)</span>
                    <span className="text-[var(--accent)]">RCW 9A.72.085</span>
                  </div>

                  {/* Fact Summary */}
                  <div className="space-y-1 text-xs text-[var(--ink-muted)]">
                    <div className="text-[10px] uppercase font-bold text-[var(--ink)]">
                      Factual Statements ({facts.length} entries):
                    </div>
                    {facts.slice(0, 3).map((f, i) => (
                      <div key={f.id} className="truncate">
                        {i + 1}. [{f.date}] {f.desc || '(Empty fact statement)'}
                      </div>
                    ))}
                    {facts.length > 3 && (
                      <div className="text-[10px] text-[var(--accent)]">
                        + {facts.length - 3} more factual paragraphs
                      </div>
                    )}
                  </div>

                  {/* Signature text */}
                  <div className="pt-2 border-t border-[var(--border)] text-[10px] text-[var(--ink-muted)] space-y-1">
                    <p className="italic">
                      "I declare under penalty of perjury under the laws of the State of Washington that the foregoing is true and correct."
                    </p>
                    <p className="text-[var(--ink)]">
                      Signed at {fullCaption.signedAtCity || '[City]'}, {fullCaption.signedAtState || 'WA'} by{' '}
                      <strong>{fullCaption.declarantName || '[Declarant]'}</strong>
                    </p>
                  </div>
                </div>

                {/* Status & Validation Message */}
                {builderError && (
                  <div className="p-3 rounded bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{builderError}</span>
                  </div>
                )}

                {downloadSuccess && (
                  <div className="p-3 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Draft pleading downloaded successfully!</span>
                  </div>
                )}

                {/* Actions Card */}
                <div className="p-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-3">
                  <button
                    onClick={handleGenerateDraft}
                    disabled={isGenerating}
                    className="w-full py-2.5 rounded text-xs font-mono-code font-semibold uppercase tracking-wider bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isGenerating ? 'Rendering PDF...' : hasPurchased ? 'Download Certified Official Pleading' : 'Download Draft Pleading (Watermarked Preview)'}</span>
                  </button>

                  <div className="p-3.5 rounded bg-black/40 border border-[var(--accent)] space-y-2">
                    <div className="flex items-center gap-1.5 text-[var(--accent)] text-xs font-bold font-oswald uppercase">
                      <Sparkles className="w-4 h-4" />
                      <span>File Without Watermark ($35 Single / $99 Full Packet)</span>
                    </div>
                    <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
                      Court clerks reject documents stamped with draft watermarks. Unlock an un-watermarked, certified court-ready PDF signed with your official cause number.
                    </p>
                    <button
                      onClick={onNavigateToCheckout}
                      className="w-full mt-1 py-2 rounded text-xs font-mono-code font-bold uppercase tracking-wider border border-[var(--accent)] hover:bg-[var(--accent-soft)] text-[var(--accent)] transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Proceed to Checkout</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          SUB-TAB 3: PATTERN FORMS DIRECTORY
          =================================================================== */}
      {activeSubTab === 'directory' && (
        <div className="space-y-4">
          {/* Filter and Search Bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Washington Pattern Forms (e.g. FL All Family, Small Claims, WPF)..."
                className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-md pl-9 pr-4 py-2 text-xs text-[var(--ink)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
              {['All', 'Family Law', 'Civil', 'Small Claims', 'Protection Orders', 'General'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded text-xs font-mono-code whitespace-nowrap uppercase font-semibold cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[var(--accent)] text-[#0D0D0E]'
                      : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Form Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredForms.map((form) => (
              <div
                key={form.id}
                className="p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)] transition-all flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono-code font-bold bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]">
                      {form.code}
                    </span>
                    <span className="text-[10px] font-mono-code text-[var(--ink-muted)]">
                      {form.court} • {form.category}
                    </span>
                  </div>
                  <h3 className="font-oswald text-base font-bold text-[var(--ink)]">
                    {form.name}
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)] mt-1 leading-relaxed">
                    {form.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between">
                  <button
                    onClick={() => {
                      // Map form to template if applicable
                      if (form.code.includes('CR 4') || form.code.includes('CRLJ 01')) {
                        setSelectedTemplateForBlanks('cr-4-summons');
                      } else if (form.code.includes('201')) {
                        setSelectedTemplateForBlanks('fl-div-201');
                      } else if (form.code.includes('140')) {
                        setSelectedTemplateForBlanks('fl-parenting-140');
                      } else if (form.code.includes('130')) {
                        setSelectedTemplateForBlanks('fl-fin-130');
                      } else if (form.code.includes('34')) {
                        setSelectedTemplateForBlanks('gr-34-waiver');
                      } else {
                        setSelectedTemplateForBlanks('cr-4-summons');
                      }
                      setActiveSubTab('templates');
                    }}
                    className="text-xs font-mono-code text-[var(--accent)] hover:underline flex items-center gap-1 cursor-pointer font-bold"
                  >
                    <span>Open in Fill-in Blanks</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={onNavigateToCheckout}
                    className="px-2.5 py-1 rounded text-[10px] font-mono-code uppercase font-semibold border border-[var(--border)] hover:bg-white/[0.05] text-[var(--ink)] cursor-pointer"
                  >
                    Include in Packet
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
