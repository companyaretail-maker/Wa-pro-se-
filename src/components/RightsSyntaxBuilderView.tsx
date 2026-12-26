import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  BookOpen,
  Scale,
  Upload,
  Trash2,
  Download,
  RotateCcw,
  Search,
  Plus,
  Edit3,
  Eye,
  ExternalLink,
  Copy,
  Loader2,
  CalendarPlus,
  Landmark,
  Sparkles,
  X,
  FileEdit,
  ArrowRight,
  Gavel,
} from 'lucide-react';
import {
  INITIAL_CONTRACTS,
  LEGAL_GLOSSARY,
  CSSCPSG_CODE_REFERENCE,
  LANGUAGE_OF_LAW_CITATIONS,
  ContractDocument,
  LifecycleStage,
} from '../data/legalData';
import { SDT_PRESENTS_POLICIES } from '../data/sdtPolicies';
import {
  analyzeContractText,
  ParsedToken,
  SyntaxFlag,
} from '../utils/syntaxParser';
import {
  extractTextFromFile,
  SUPPORTED_FILE_ACCEPT,
  ExtractedDocument,
  formatFileKindLabel,
  formatFileSize,
} from '../utils/documentExtractor';
import { CaseCaption, EMPTY_CAPTION, FactEntry } from '../pleading';
import { JurisdictionRecord } from '../data/jurisdictionsData';

type BuilderSubTab = 'parser' | 'risk' | 'vault' | 'glossary' | 'reference';
type AnalysisLens = 'dual' | 'standard' | 'csscpsg';
type RoleFilter = 'All' | 'Adverb' | 'Verb' | 'Verb Compound' | 'Preposition' | 'Fact / Noun';

const LIFECYCLE_STAGES: LifecycleStage[] = [
  'Pre-Contract Draft',
  'In Negotiation',
  'Active / Executed',
  'Renewal & Amendment',
  'Litigation / Dispute Audit',
];

const GLOSSARY_ROLES = [
  'All',
  'Verb Compound',
  'Adverb',
  'Preposition',
  'Fact / Noun',
  'Adjective / Modifier',
  'Latin Maxim / Phrase',
];

const CivilFlagEmblem: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="shrink-0"
  >
    <rect
      x="1.5"
      y="1.5"
      width="21"
      height="21"
      rx="3"
      fill="#FFFFFF"
      stroke="#0A3161"
      strokeWidth="1.4"
    />
    <rect x="4" y="2.2" width="2.3" height="19.6" fill="#B31942" />
    <rect x="9" y="2.2" width="2.3" height="19.6" fill="#B31942" />
    <rect x="14" y="2.2" width="2.3" height="19.6" fill="#B31942" />
    <rect x="18.5" y="2.2" width="2.3" height="19.6" fill="#B31942" />
    <rect
      x="2"
      y="2"
      width="11"
      height="10"
      rx="1.5"
      fill="#FFFFFF"
      stroke="#0A3161"
      strokeWidth="1.2"
    />
    <circle cx="5" cy="5" r="1.15" fill="#0A3161" />
    <circle cx="9.5" cy="5" r="1.15" fill="#0A3161" />
    <circle cx="7.25" cy="7.2" r="1.15" fill="#0A3161" />
    <circle cx="5" cy="9.3" r="1.15" fill="#0A3161" />
    <circle cx="9.5" cy="9.3" r="1.15" fill="#0A3161" />
  </svg>
);

function codeBadgeClasses(token: ParsedToken): string {
  if (token.isFlagged) {
    return 'bg-red-500/15 border-red-500/50 text-red-200 hover:bg-red-500/25';
  }
  switch (token.csscpsgCode) {
    case '1':
      return 'bg-red-500/12 border-red-500/40 text-red-200';
    case '2':
      return 'bg-amber-500/12 border-amber-500/40 text-amber-200';
    case '5':
      return 'bg-sky-500/12 border-sky-500/40 text-sky-200';
    case '7':
      return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200';
    case '8':
    case '9':
      return 'bg-purple-500/12 border-purple-500/35 text-purple-200';
    default:
      return 'bg-white/[0.03] border-[var(--border)] text-[var(--ink)]';
  }
}

export interface RightsSyntaxBuilderViewProps {
  documents: ContractDocument[];
  onUpdateDocuments: (next: ContractDocument[]) => void;
  activeJurisdiction: JurisdictionRecord;
  onSendToForms: (caption: CaseCaption, facts: FactEntry[]) => void;
  onOpenInProStudio: (title: string, content: string) => void;
  onLogReviewDeadline: (doc: ContractDocument) => void;
  onOpenAppeals: () => void;
  onOpenGeminiChat: () => void;
  onOpenStatesAtlas?: () => void;
  activeDocIdOverride?: string;
  onNotify: (msg: string) => void;
  initialSubTab?: BuilderSubTab;
}

export const RightsSyntaxBuilderView: React.FC<RightsSyntaxBuilderViewProps> = ({
  documents,
  onUpdateDocuments,
  activeJurisdiction,
  onSendToForms,
  onOpenInProStudio,
  onLogReviewDeadline,
  onOpenAppeals,
  onOpenGeminiChat,
  onOpenStatesAtlas,
  activeDocIdOverride,
  onNotify,
  initialSubTab = 'parser',
}) => {
  const safeDocs = documents.length > 0 ? documents : INITIAL_CONTRACTS;
  const [activeDocId, setActiveDocId] = useState<string>(
    activeDocIdOverride || safeDocs[0]?.id || INITIAL_CONTRACTS[0].id
  );

  useEffect(() => {
    if (activeDocIdOverride) {
      setActiveDocId(activeDocIdOverride);
      setSelectedSentenceIdx(0);
      setSelectedToken(null);
      setSubTab('parser');
    }
  }, [activeDocIdOverride]);
  const [subTab, setSubTab] = useState<BuilderSubTab>(initialSubTab);
  const [analysisLens, setAnalysisLens] = useState<AnalysisLens>('dual');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('All');
  const [isEditingText, setIsEditingText] = useState<boolean>(false);
  const [selectedSentenceIdx, setSelectedSentenceIdx] = useState<number>(0);
  const [selectedToken, setSelectedToken] = useState<ParsedToken | null>(null);
  const [severityFilter, setSeverityFilter] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');
  const [glossarySearch, setGlossarySearch] = useState<string>('');
  const [glossaryRoleFilter, setGlossaryRoleFilter] = useState<string>('All');
  const [lifecycleFilter, setLifecycleFilter] = useState<string>('All');
  const [appliedHistory, setAppliedHistory] = useState<Record<string, string[]>>({});
  const [policyModalId, setPolicyModalId] = useState<string | null>(null);

  // Import / New document modal state
  const [showNewModal, setShowNewModal] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCounterparty, setNewCounterparty] = useState('');
  const [newStage, setNewStage] = useState<LifecycleStage>('Litigation / Dispute Audit');
  const [newJurisdiction, setNewJurisdiction] = useState(
    `${activeJurisdiction.shortName} / ${activeJurisdiction.courtLevel}`
  );
  const [newDeadline, setNewDeadline] = useState(
    new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10)
  );
  const [newContent, setNewContent] = useState('');
  const [isExtractingFile, setIsExtractingFile] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [extractedMeta, setExtractedMeta] = useState<Omit<ExtractedDocument, 'text'> | null>(null);
  const [batchResults, setBatchResults] = useState<
    Array<{ fileName: string; kind: string; status: 'ok' | 'error'; detail: string }>
  >([]);

  const modalFileInputRef = useRef<HTMLInputElement | null>(null);
  const quickFileInputRef = useRef<HTMLInputElement | null>(null);

  const activeDoc = useMemo(
    () => safeDocs.find((d) => d.id === activeDocId) || safeDocs[0],
    [safeDocs, activeDocId]
  );

  const analysis = useMemo(
    () => analyzeContractText(activeDoc?.content || ''),
    [activeDoc?.content]
  );

  const currentSentence = useMemo(
    () => analysis.sentences[selectedSentenceIdx] || analysis.sentences[0] || null,
    [analysis.sentences, selectedSentenceIdx]
  );

  const filteredFlags = useMemo(
    () =>
      severityFilter === 'All'
        ? analysis.flags
        : analysis.flags.filter((f) => f.severity === severityFilter),
    [analysis.flags, severityFilter]
  );

  const filteredDocs = useMemo(
    () =>
      lifecycleFilter === 'All'
        ? safeDocs
        : safeDocs.filter((d) => d.stage === lifecycleFilter),
    [safeDocs, lifecycleFilter]
  );

  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    return LEGAL_GLOSSARY.filter((item) => {
      const roleMatch = glossaryRoleFilter === 'All' || item.grammaticalRole === glossaryRoleFilter;
      if (!roleMatch) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.plainLanguage.toLowerCase().includes(q) ||
        item.courtroomReality.toLowerCase().includes(q) ||
        item.aliases.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [glossarySearch, glossaryRoleFilter]);

  const activeModalPolicy = useMemo(
    () => SDT_PRESENTS_POLICIES.find((p) => p.id === policyModalId) || null,
    [policyModalId]
  );

  const updateDocContent = (newText: string) => {
    if (!activeDoc) return;
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const next = safeDocs.map((d) =>
      d.id === activeDoc.id ? { ...d, content: newText, lastModified: now } : d
    );
    onUpdateDocuments(next);
  };

  const handleApplySingleCorrection = (flag: SyntaxFlag) => {
    if (!activeDoc) return;
    if (!activeDoc.content.includes(flag.matchedText)) {
      onNotify('Clause text was already updated or modified.');
      return;
    }
    const prevStack = appliedHistory[activeDoc.id] || [];
    setAppliedHistory({
      ...appliedHistory,
      [activeDoc.id]: [...prevStack, activeDoc.content],
    });
    updateDocContent(activeDoc.content.replace(flag.matchedText, flag.suggestedCorrection));
    onNotify(`Applied redline: "${flag.suggestedCorrection.slice(0, 48)}${flag.suggestedCorrection.length > 48 ? '…' : ''}"`);
  };

  const handleApplyAllCorrections = () => {
    if (!activeDoc || analysis.flags.length === 0) return;
    const prevStack = appliedHistory[activeDoc.id] || [];
    setAppliedHistory({
      ...appliedHistory,
      [activeDoc.id]: [...prevStack, activeDoc.content],
    });
    let updatedText = activeDoc.content;
    for (const flag of analysis.flags) {
      updatedText = updatedText.replace(flag.matchedText, flag.suggestedCorrection);
    }
    updateDocContent(updatedText);
    onNotify(`Applied ${analysis.flags.length} syntax & plain-language redlines.`);
  };

  const handleUndo = () => {
    if (!activeDoc) return;
    const stack = appliedHistory[activeDoc.id] || [];
    if (stack.length === 0) return;
    const prevText = stack[stack.length - 1];
    setAppliedHistory({
      ...appliedHistory,
      [activeDoc.id]: stack.slice(0, -1),
    });
    updateDocContent(prevText);
    onNotify('Reverted to previous draft snapshot.');
  };

  const handleResetBaseline = () => {
    if (!activeDoc) return;
    const original = INITIAL_CONTRACTS.find((c) => c.id === activeDoc.id);
    if (!original) {
      onNotify('Custom imported documents have no preset baseline to restore.');
      return;
    }
    updateDocContent(original.content);
    setAppliedHistory({ ...appliedHistory, [activeDoc.id]: [] });
    onNotify('Restored original baseline document text.');
  };

  const handleExportAuditReport = () => {
    if (!activeDoc) return;
    const lines = [
      'AMERICAN PRO SE BUILDER — DEFEND YOUR RIGHTS & SYNTAX AUDIT REPORT',
      `Generated: ${new Date().toISOString()}`,
      `Active WA Jurisdiction: ${activeJurisdiction.name} (${activeJurisdiction.localRulesCode})`,
      '========================================================================',
      `Document: ${activeDoc.title}`,
      `Counterparty: ${activeDoc.counterparty}`,
      `Lifecycle Stage: ${activeDoc.stage}`,
      `Jurisdiction: ${activeDoc.jurisdiction}`,
      `Review Deadline: ${activeDoc.reviewDeadline}`,
      `Clarity Index: ${analysis.stats.clarityScore}/100`,
      `Flags: ${analysis.flags.length} (High: ${analysis.stats.highRiskCount}, Medium: ${analysis.stats.mediumRiskCount})`,
      `Adverbs [1]: ${analysis.stats.adverbCount} · Verbs [2/8]: ${analysis.stats.verbCount} · Passive Compounds: ${analysis.stats.passiveCount}`,
      '',
      '--- DOCUMENT TEXT ---',
      activeDoc.content,
      '',
      '--- FLAGGED SYNTAX & RISK FINDINGS ---',
      ...analysis.flags.map(
        (f, idx) =>
          `${idx + 1}. [${f.severity} Risk · ${f.category}] (${f.clauseHeader})\n` +
          `   Flagged Phrase: "${f.matchedText}"\n` +
          `   CSSCPSG Parse Tag: ${f.csscpsgTag}\n` +
          `   Courtroom Interpretation: ${f.courtInterpretation}\n` +
          `   Plain English: ${f.plainEnglishMeaning}\n` +
          `   Suggested Correction: "${f.suggestedCorrection}"`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rights-Syntax-Audit-${activeDoc.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported Rights & Syntax Audit Report (.txt).');
  };

  const handleSendToPleadingBuilder = () => {
    if (!activeDoc) return;
    const countyMatch = activeJurisdiction.shortName.replace(/,\s*WA$/i, '').replace(/ County$/i, '');
    const caption: CaseCaption = {
      ...EMPTY_CAPTION,
      countyName: countyMatch || 'King',
      actionType: 'other',
      petitionerName: 'Pro Se Litigant / Rights Holder',
      respondentName: activeDoc.counterparty || 'Respondent',
      documentTitle: activeDoc.title.toUpperCase(),
      signedAtState: 'Washington',
    };

    const chunks = activeDoc.content
      .split(/\n+/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !/^(SECTION|ARTICLE|CLAUSE)\s+\d+/i.test(line));

    const facts: FactEntry[] = chunks.slice(0, 20).map((desc, idx) => ({
      id: `rf-${Date.now()}-${idx}`,
      desc,
      date: activeDoc.effectiveDate || new Date().toISOString().slice(0, 10),
    }));

    onSendToForms(caption, facts);
  };

  const handleStageChange = (docId: string, nextStage: LifecycleStage) => {
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    onUpdateDocuments(
      safeDocs.map((d) => (d.id === docId ? { ...d, stage: nextStage, lastModified: now } : d))
    );
    onNotify(`Updated stage to "${nextStage}".`);
  };

  const handleDeleteDoc = (docId: string) => {
    if (safeDocs.length <= 1) {
      onNotify('Keep at least one active document in the vault.');
      return;
    }
    const next = safeDocs.filter((d) => d.id !== docId);
    onUpdateDocuments(next);
    if (activeDocId === docId) {
      setActiveDocId(next[0].id);
      setSelectedSentenceIdx(0);
      setSelectedToken(null);
    }
    onNotify('Removed document from Rights & Syntax Vault.');
  };

  const handleResetVault = () => {
    onUpdateDocuments(INITIAL_CONTRACTS);
    setActiveDocId(INITIAL_CONTRACTS[0].id);
    setAppliedHistory({});
    setSelectedSentenceIdx(0);
    setSelectedToken(null);
    onNotify('Reset Rights & Syntax Vault to baseline templates.');
  };

  const processFiles = async (files: File[], target: 'modal' | 'quick') => {
    if (files.length === 0 || isExtractingFile) return;
    setUploadError(null);
    setExtractedMeta(null);
    setBatchResults([]);
    setIsExtractingFile(true);

    if (target === 'modal' && files.length === 1) {
      const file = files[0];
      setUploadStatus(`Extracting "${file.name}" (${formatFileSize(file.size)}) locally…`);
      try {
        const res = await extractTextFromFile(file, (status) => setUploadStatus(status));
        setNewTitle(res.suggestedTitle);
        if (!newCounterparty.trim()) setNewCounterparty('Imported Document');
        setNewContent(res.text);
        setExtractedMeta({
          fileName: res.fileName,
          suggestedTitle: res.suggestedTitle,
          method: res.method,
          pageCount: res.pageCount,
          warning: res.warning,
        });
        setUploadStatus(null);
        onNotify(`Extracted "${res.fileName}" via ${res.method}.`);
      } catch (err) {
        setUploadStatus(null);
        setUploadError(
          err instanceof Error
            ? err.message
            : 'Unable to extract text. Upload a PDF, DOCX, TXT, PNG, or JPG file.'
        );
      } finally {
        setIsExtractingFile(false);
        if (modalFileInputRef.current) modalFileInputRef.current.value = '';
      }
      return;
    }

    // Batch quick import directly into the vault
    const results: Array<{ fileName: string; kind: string; status: 'ok' | 'error'; detail: string }> = [];
    const createdDocs: ContractDocument[] = [];
    const today = new Date().toISOString().slice(0, 10);
    const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      setUploadStatus(`Importing ${i + 1} of ${files.length}: ${f.name}…`);
      try {
        const res = await extractTextFromFile(f, (s) => setUploadStatus(`[${i + 1}/${files.length}] ${s}`));
        createdDocs.push({
          id: `ctr-imp-${Date.now()}-${i}`,
          title: res.suggestedTitle,
          counterparty: 'Imported Document',
          stage: 'Litigation / Dispute Audit',
          jurisdiction: `${activeJurisdiction.shortName} / ${activeJurisdiction.courtLevel}`,
          effectiveDate: today,
          reviewDeadline: new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10),
          category: 'Imported Evidence / Contract',
          content: res.text,
          lastModified: nowStamp,
        });
        results.push({
          fileName: f.name,
          kind: formatFileKindLabel(f.name),
          status: 'ok',
          detail: `${res.method}${res.pageCount ? ` · ${res.pageCount}p` : ''}`,
        });
      } catch (err) {
        results.push({
          fileName: f.name,
          kind: formatFileKindLabel(f.name),
          status: 'error',
          detail: err instanceof Error ? err.message : 'Extraction failed',
        });
      }
    }

    setBatchResults(results);
    setUploadStatus(null);
    setIsExtractingFile(false);
    if (quickFileInputRef.current) quickFileInputRef.current.value = '';
    if (modalFileInputRef.current) modalFileInputRef.current.value = '';

    if (createdDocs.length > 0) {
      const merged = [...createdDocs, ...safeDocs];
      onUpdateDocuments(merged);
      setActiveDocId(createdDocs[0].id);
      setSelectedSentenceIdx(0);
      setSelectedToken(null);
      setSubTab('parser');
      onNotify(`Imported ${createdDocs.length} document${createdDocs.length === 1 ? '' : 's'} for syntax audit.`);
    }
  };

  const handleSaveNewDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) {
      setUploadError('Please provide both a document title and text content.');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const created: ContractDocument = {
      id: `ctr-${Date.now()}`,
      title: newTitle.trim(),
      counterparty: newCounterparty.trim() || 'Counterparty',
      stage: newStage,
      jurisdiction: newJurisdiction.trim() || activeJurisdiction.shortName,
      effectiveDate: today,
      reviewDeadline: newDeadline || today,
      category: 'Rights & Contract Audit',
      content: newContent.trim(),
      lastModified: nowStamp,
    };
    onUpdateDocuments([created, ...safeDocs]);
    setActiveDocId(created.id);
    setSelectedSentenceIdx(0);
    setSelectedToken(null);
    setShowNewModal(false);
    setNewTitle('');
    setNewCounterparty('');
    setNewContent('');
    setExtractedMeta(null);
    setUploadError(null);
    setSubTab('parser');
    onNotify(`Added "${created.title}" to Rights & Syntax Vault.`);
  };

  const handleCopyText = (text: string, label: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }
    onNotify(`Copied ${label}.`);
  };

  const canUndo = Boolean(activeDoc && (appliedHistory[activeDoc.id] || []).length > 0);

  return (
    <div className="space-y-5 pb-12">
      {/* Hidden quick-import input */}
      <input
        ref={quickFileInputRef}
        type="file"
        multiple
        accept={SUPPORTED_FILE_ACCEPT}
        className="hidden"
        onChange={(e) => {
          const list = Array.from(e.target.files || []) as File[];
          if (list.length > 0) void processFiles(list, 'quick');
        }}
      />

      {/* Unified Header Banner */}
      <section className="rounded-lg border border-[var(--border)] bg-[#111113] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-[6px] overflow-hidden bg-[#0D0D0E] border border-[var(--accent)]/40 shrink-0 mt-0.5">
              <img
                src="/src/assets/images/american_pro_se_square_icon_1798209891192.jpg"
                alt="American Pro Se Builder Icon"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-mono-code text-[var(--accent)] flex-wrap">
                <span>American Pro Se Builder</span>
                <span aria-hidden="true">·</span>
                <span>Parse-Syntax [0–9]</span>
                <span aria-hidden="true">·</span>
                <span>{activeJurisdiction.shortName}</span>
              </div>
              <h1 className="font-oswald text-2xl font-bold uppercase tracking-wide text-[var(--ink)] leading-tight mt-0.5">
                Contract &amp; Pleading Syntax Defense Workbench
              </h1>
              <p className="text-xs text-[var(--ink-muted)] mt-1 max-w-3xl">
                Audit contracts, demand letters, leases, and court filings with dual-lens Standard English and CSSCPSG [0–9] syntax coding, apply one-click redlines, extract text from PDF/DOCX/image scans locally, and send clean drafts directly into the Washington GR 14 Pleading Builder.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => quickFileInputRef.current?.click()}
              disabled={isExtractingFile}
              className="px-3 py-2 rounded-[4px] border border-[var(--border)] bg-[#161618] hover:border-[var(--accent)] text-xs font-mono-code font-semibold text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {isExtractingFile ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
              ) : (
                <Upload className="w-3.5 h-3.5 text-[var(--accent)]" />
              )}
              <span>Import File / OCR</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setUploadError(null);
                setExtractedMeta(null);
                setShowNewModal(true);
              }}
              className="px-3 py-2 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Document</span>
            </button>
          </div>
        </div>

        {/* Live extraction progress banner */}
        {uploadStatus && (
          <div className="px-3 py-2 rounded-[4px] border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-xs font-mono-code text-[var(--accent)] flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span>{uploadStatus}</span>
          </div>
        )}

        {/* Active document selector + WA Pro Se Bridge Actions */}
        <div className="pt-3 border-t border-[var(--border)] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0 flex-1">
            <label htmlFor="rights-active-doc" className="text-[11px] font-mono-code text-[var(--ink-muted)] shrink-0">
              Active Draft:
            </label>
            <select
              id="rights-active-doc"
              value={activeDoc?.id || ''}
              onChange={(e) => {
                setActiveDocId(e.target.value);
                setSelectedSentenceIdx(0);
                setSelectedToken(null);
              }}
              className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] cursor-pointer min-w-0 flex-1 max-w-md"
            >
              {safeDocs.map((d) => (
                <option key={d.id} value={d.id} className="bg-[#161618]">
                  {d.title} ({d.stage})
                </option>
              ))}
            </select>
            <span className="text-[11px] font-mono-code tabular-nums text-[var(--ink-muted)] whitespace-nowrap">
              Clarity{' '}
              <strong
                className={
                  analysis.stats.clarityScore >= 75
                    ? 'text-emerald-400'
                    : analysis.stats.clarityScore >= 50
                    ? 'text-amber-400'
                    : 'text-red-400'
                }
              >
                {analysis.stats.clarityScore}/100
              </strong>
              {' · '}
              <strong className="text-red-300">{analysis.stats.highRiskCount}</strong> High
              {' · '}
              <strong className="text-amber-300">{analysis.stats.mediumRiskCount}</strong> Med
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSendToPleadingBuilder}
              className="px-2.5 py-1.5 rounded-[4px] border border-[var(--accent)]/50 bg-[var(--accent-soft)] hover:bg-[var(--accent)]/20 text-[11px] font-mono-code font-semibold text-[var(--accent)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Gavel className="w-3.5 h-3.5" />
              <span>Send to GR 14 Builder</span>
            </button>
            <button
              type="button"
              onClick={() => activeDoc && onOpenInProStudio(activeDoc.title, activeDoc.content)}
              className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] bg-[#161618] hover:border-[var(--accent)] text-[11px] font-mono-code text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileEdit className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Open in Pro Studio</span>
            </button>
            <button
              type="button"
              onClick={() => activeDoc && onLogReviewDeadline(activeDoc)}
              className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] bg-[#161618] hover:border-[var(--accent)] text-[11px] font-mono-code text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-emerald-400" />
              <span>Log Deadline</span>
            </button>
            <button
              type="button"
              onClick={handleExportAuditReport}
              className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] bg-[#161618] hover:border-[var(--accent)] text-[11px] font-mono-code text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              <span>Export Audit</span>
            </button>
          </div>
        </div>
      </section>

      {/* Sub-navigation Tabs */}
      <nav
        aria-label="Rights and Syntax Builder Sections"
        className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border)] pb-2"
      >
        {(
          [
            { id: 'parser', label: 'Syntax Parser', icon: FileText, count: analysis.sentences.length },
            { id: 'risk', label: 'Risk & Redlines', icon: AlertTriangle, count: analysis.flags.length },
            { id: 'vault', label: 'Document Vault', icon: ShieldCheck, count: safeDocs.length },
            { id: 'glossary', label: 'Courtroom Glossary', icon: BookOpen, count: LEGAL_GLOSSARY.length },
            { id: 'reference', label: 'Charter & U.S.C.S.', icon: Scale, count: LANGUAGE_OF_LAW_CITATIONS.length },
          ] as Array<{ id: BuilderSubTab; label: string; icon: React.FC<{ className?: string }>; count: number }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3 py-1.5 rounded-[4px] text-xs font-mono-code flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[var(--accent)] text-[#0D0D0E] font-bold'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.05]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
              <span className={`tabular-nums text-[10px] ${active ? 'text-[#0D0D0E]/80' : 'text-[var(--ink-muted)]'}`}>
                {tab.count}
              </span>
            </button>
          );
        })}

        <div className="ml-auto hidden sm:flex items-center gap-2">
          {onOpenStatesAtlas && (
            <>
              <button
                type="button"
                onClick={onOpenStatesAtlas}
                className="text-[11px] font-mono-code text-[var(--accent)] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Scale className="w-3 h-3" />
                <span>50 States &amp; Rights</span>
              </button>
              <span className="text-[var(--border)]">·</span>
            </>
          )}
          <button
            type="button"
            onClick={onOpenAppeals}
            className="text-[11px] font-mono-code text-amber-300 hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Landmark className="w-3 h-3" />
            <span>Appeals &amp; Due Process</span>
          </button>
          <span className="text-[var(--border)]">·</span>
          <button
            type="button"
            onClick={onOpenGeminiChat}
            className="text-[11px] font-mono-code text-[var(--accent)] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3" />
            <span>Ask Gemini AI</span>
          </button>
        </div>
      </nav>

      {/* =================================================================
          TAB 1: DUAL-LENS SYNTAX PARSER [0–9]
          ================================================================= */}
      {subTab === 'parser' && activeDoc && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left 8 cols: Interactive Tokenized Reader / Editor */}
          <div className="xl:col-span-8 space-y-4">
            {/* Compact Controls Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[#111113] p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['dual', 'standard', 'csscpsg'] as AnalysisLens[]).map((lens) => (
                  <button
                    key={lens}
                    type="button"
                    onClick={() => setAnalysisLens(lens)}
                    className={`px-2.5 py-1 rounded-[4px] text-[11px] font-mono-code cursor-pointer whitespace-nowrap border transition-colors ${
                      analysisLens === lens
                        ? 'bg-[var(--accent)] text-[#0D0D0E] border-[var(--accent)] font-bold'
                        : 'bg-[#0D0D0E] text-[var(--ink-muted)] border-[var(--border)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {lens === 'dual' ? 'Dual Lens' : lens === 'standard' ? 'Plain English' : 'CSSCPSG [0–9]'}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Highlight grammatical role"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
                  className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-2.5 py-1 text-[11px] font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                >
                  <option value="All">Highlight: All Roles</option>
                  <option value="Adverb">Adverbs [1]</option>
                  <option value="Verb">Verbs [2]</option>
                  <option value="Verb Compound">Passive / Verb Compounds</option>
                  <option value="Preposition">Prepositions [5]</option>
                  <option value="Fact / Noun">Facts / Nouns [7]</option>
                </select>

                <button
                  type="button"
                  onClick={() => setIsEditingText((v) => !v)}
                  className="px-2.5 py-1 rounded-[4px] border border-[var(--border)] bg-[#161618] hover:border-[var(--accent)] text-[11px] font-mono-code text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {isEditingText ? <Eye className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
                  <span>{isEditingText ? 'Inspect Tokens' : 'Edit Text'}</span>
                </button>
              </div>
            </div>

            {isEditingText ? (
              <div className="rounded-lg border border-[var(--border)] bg-[#111113] p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] font-mono-code">
                  <span>Editing: {activeDoc.title}</span>
                  <span className="tabular-nums">{analysis.stats.totalWords} words · Live auto-save</span>
                </div>
                <textarea
                  value={activeDoc.content}
                  onChange={(e) => updateDocContent(e.target.value)}
                  rows={16}
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] p-3 text-sm font-mono-code text-[var(--ink)] leading-relaxed focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            ) : (
              <div className="space-y-3">
                {analysis.sentences.map((sent) => {
                  const isSelected = currentSentence?.index === sent.index;
                  const sentHasHigh = sent.flags.some((f) => f.severity === 'High');
                  return (
                    <div
                      key={sent.index}
                      onClick={() => setSelectedSentenceIdx(sent.index)}
                      className={`rounded-lg border p-4 cursor-pointer transition-colors space-y-3 ${
                        isSelected
                          ? 'border-[var(--accent)] bg-[#161618]'
                          : 'border-[var(--border)] bg-[#111113] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-code">
                        <span className="text-[var(--ink-muted)] truncate">
                          S{sent.index + 1} · {sent.clauseHeader}
                        </span>
                        <span className="tabular-nums shrink-0">
                          {sent.flags.length > 0 ? (
                            <span className={sentHasHigh ? 'text-red-400 font-semibold' : 'text-amber-400 font-semibold'}>
                              {sent.flags.length} flag{sent.flags.length === 1 ? '' : 's'}
                            </span>
                          ) : (
                            <span className="text-emerald-400">Clear</span>
                          )}
                        </span>
                      </div>

                      {analysisLens !== 'standard' && (
                        <div className="flex flex-wrap gap-1.5 leading-snug">
                          {sent.tokens.map((tok) => {
                            const dimmed =
                              roleFilter !== 'All' &&
                              !(roleFilter === 'Verb Compound' ? tok.role === 'Verb Compound' : tok.role === roleFilter);
                            const isPicked = selectedToken?.id === tok.id;
                            return (
                              <button
                                key={tok.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedSentenceIdx(sent.index);
                                  setSelectedToken(tok);
                                }}
                                className={`inline-flex items-baseline gap-1 px-1.5 py-0.5 rounded-[3px] border text-xs transition-opacity cursor-pointer ${codeBadgeClasses(tok)} ${
                                  dimmed ? 'opacity-25' : 'opacity-100'
                                } ${isPicked ? 'ring-1 ring-[var(--accent)]' : ''}`}
                              >
                                <span>{tok.raw}</span>
                                <span className="text-[9px] font-mono-code tabular-nums opacity-75">
                                  {tok.csscpsgCode}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {analysisLens !== 'csscpsg' && (
                        <p className="text-xs text-[var(--ink-muted)] leading-relaxed border-t border-[var(--border)] pt-2">
                          {sent.plainSummary}
                        </p>
                      )}

                      {analysisLens === 'csscpsg' && (
                        <div className="text-[11px] font-mono-code text-[var(--ink-muted)] border-t border-[var(--border)] pt-2 break-all">
                          Formula: <span className="text-[var(--accent)]">{sent.syntaxFormula}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right 4 cols: Compact Metrics + Token / Sentence Inspector */}
          <aside className="xl:col-span-4 space-y-4">
            {/* Compact Stat Grid */}
            <div className="rounded-lg border border-[var(--border)] bg-[#111113] p-4 grid grid-cols-2 gap-3">
              <div>
                <div className="text-[10px] font-mono-code text-[var(--ink-muted)] uppercase">Clarity Index</div>
                <div className="text-xl font-bold font-mono-code tabular-nums text-[var(--ink)] mt-0.5">
                  {analysis.stats.clarityScore}/100
                </div>
              </div>
              <div>
                <div className="text-[10px] font-mono-code text-[var(--ink-muted)] uppercase">Risk Flags</div>
                <div className="text-xl font-bold font-mono-code tabular-nums text-red-400 mt-0.5">
                  {analysis.flags.length}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-mono-code text-[var(--ink-muted)] uppercase">Adverbs [1]</div>
                <div className="text-lg font-semibold font-mono-code tabular-nums text-amber-300">
                  {analysis.stats.adverbCount}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-mono-code text-[var(--ink-muted)] uppercase">Passive Verbs</div>
                <div className="text-lg font-semibold font-mono-code tabular-nums text-sky-300">
                  {analysis.stats.passiveCount}
                </div>
              </div>
            </div>

            {/* Selected Token Inspector */}
            <div className="rounded-lg border border-[var(--border)] bg-[#111113] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                <h2 className="text-xs font-mono-code font-bold uppercase text-[var(--ink)]">
                  Token Inspector
                </h2>
                {selectedToken && (
                  <span className="text-[10px] font-mono-code tabular-nums text-[var(--accent)]">
                    Code [{selectedToken.csscpsgCode}]
                  </span>
                )}
              </div>

              {selectedToken ? (
                <div className="space-y-2.5 text-xs">
                  <div>
                    <div className="text-base font-bold text-[var(--ink)]">{selectedToken.raw}</div>
                    <div className="text-[11px] font-mono-code text-[var(--ink-muted)]">
                      {selectedToken.role} · {selectedToken.isFlagged ? 'Flagged Modifier' : 'Standard Element'}
                    </div>
                  </div>
                  {selectedToken.flagReason && (
                    <div className="p-2.5 rounded-[4px] border border-red-500/35 bg-red-500/10 text-red-200 leading-relaxed">
                      {selectedToken.flagReason}
                    </div>
                  )}
                  {selectedToken.glossaryMatch && (
                    <div className="p-2.5 rounded-[4px] border border-[var(--accent)]/35 bg-[var(--accent-soft)] space-y-1">
                      <div className="font-semibold text-[var(--accent)]">
                        {selectedToken.glossaryMatch.term}
                      </div>
                      <p className="text-[var(--ink)] leading-relaxed">
                        {selectedToken.glossaryMatch.plainLanguage}
                      </p>
                      <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
                        <strong className="text-[var(--ink)]">Clearer draft:</strong>{' '}
                        {selectedToken.glossaryMatch.clearAlternative}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                  Click any word token in the active clause to inspect its CSSCPSG [0–9] classification, adverb-verb warning, and courtroom glossary match.
                </p>
              )}
            </div>

            {/* Active Sentence Flags */}
            {currentSentence && currentSentence.flags.length > 0 && (
              <div className="rounded-lg border border-[var(--border)] bg-[#111113] p-4 space-y-3">
                <h2 className="text-xs font-mono-code font-bold uppercase text-[var(--ink)] border-b border-[var(--border)] pb-2">
                  Clause Flags (S{currentSentence.index + 1})
                </h2>
                {currentSentence.flags.map((flag) => (
                  <div key={flag.id} className="space-y-2 text-xs pb-3 border-b border-[var(--border)] last:border-b-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={flag.severity === 'High' ? 'text-red-400 font-semibold' : 'text-amber-400 font-semibold'}>
                        {flag.severity} · {flag.category}
                      </span>
                    </div>
                    <div className="font-mono-code text-[11px] text-[var(--ink)]">
                      &ldquo;{flag.matchedText}&rdquo;
                    </div>
                    <p className="text-[var(--ink-muted)] leading-relaxed">{flag.plainEnglishMeaning}</p>
                    <button
                      type="button"
                      onClick={() => handleApplySingleCorrection(flag)}
                      className="w-full py-1.5 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-[11px] font-mono-code font-bold cursor-pointer"
                    >
                      Apply Suggested Correction
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* =================================================================
          TAB 2: RISK & REDLINE AUDITOR
          ================================================================= */}
      {subTab === 'risk' && activeDoc && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[#111113] p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'High', 'Medium', 'Low'] as const).map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSeverityFilter(sev)}
                  className={`px-3 py-1 rounded-[4px] text-xs font-mono-code border cursor-pointer whitespace-nowrap ${
                    severityFilter === sev
                      ? 'bg-[var(--accent)] text-[#0D0D0E] border-[var(--accent)] font-bold'
                      : 'bg-[#0D0D0E] text-[var(--ink-muted)] border-[var(--border)] hover:text-[var(--ink)]'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUndo}
                disabled={!canUndo}
                className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] bg-[#161618] text-xs font-mono-code text-[var(--ink)] hover:border-[var(--accent)] disabled:opacity-40 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={handleResetBaseline}
                className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] bg-[#161618] text-xs font-mono-code text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer whitespace-nowrap"
              >
                Reset Template
              </button>
              <button
                type="button"
                onClick={handleApplyAllCorrections}
                disabled={analysis.flags.length === 0}
                className="px-3 py-1.5 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold disabled:opacity-40 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Apply All ({analysis.flags.length})</span>
              </button>
            </div>
          </div>

          {filteredFlags.length === 0 ? (
            <div className="rounded-lg border border-[var(--border)] bg-[#111113] p-10 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <h3 className="text-sm font-bold text-[var(--ink)]">No remaining risk flags for this filter</h3>
              <p className="text-xs text-[var(--ink-muted)] max-w-md mx-auto">
                Your active draft is clear under the selected severity threshold. Send it directly to the GR 14 Pleading Builder or Pro Studio when ready.
              </p>
              <button
                type="button"
                onClick={handleSendToPleadingBuilder}
                className="mt-2 px-4 py-2 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] text-xs font-mono-code font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Open in GR 14 Pleading Builder</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFlags.map((flag) => (
                <div
                  key={flag.id}
                  className="rounded-lg border border-[var(--border)] bg-[#111113] p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                    <div className="flex items-center gap-2 text-xs font-mono-code flex-wrap">
                      <span
                        className={`font-bold ${
                          flag.severity === 'High'
                            ? 'text-red-400'
                            : flag.severity === 'Medium'
                            ? 'text-amber-400'
                            : 'text-sky-400'
                        }`}
                      >
                        {flag.severity.toUpperCase()} RISK
                      </span>
                      <span className="text-[var(--border)]">·</span>
                      <span className="text-[var(--ink)] font-semibold">{flag.category}</span>
                      <span className="text-[var(--border)]">·</span>
                      <span className="text-[var(--ink-muted)]">{flag.clauseHeader}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleApplySingleCorrection(flag)}
                      className="px-3 py-1 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-[11px] font-mono-code font-bold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Apply Correction
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-mono-code uppercase text-red-300">
                        Flagged Phrase ({flag.csscpsgTag})
                      </div>
                      <div className="p-2.5 rounded-[4px] border border-red-500/30 bg-red-500/10 text-red-100 font-mono-code">
                        &ldquo;{flag.matchedText}&rdquo;
                      </div>
                      <p className="text-[var(--ink-muted)] leading-relaxed">{flag.plainEnglishMeaning}</p>
                    </div>
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-mono-code uppercase text-emerald-300">
                        Suggested Active-Voice Replacement
                      </div>
                      <div className="p-2.5 rounded-[4px] border border-emerald-500/30 bg-emerald-500/10 text-emerald-100 font-mono-code">
                        &ldquo;{flag.suggestedCorrection}&rdquo;
                      </div>
                      <p className="text-[var(--ink-muted)] leading-relaxed">{flag.correctionExplanation}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--border)] text-[11px] text-[var(--ink-muted)] leading-relaxed">
                    <strong className="text-[var(--ink)]">Courtroom Reality:</strong> {flag.courtInterpretation}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =================================================================
          TAB 3: DOCUMENT VAULT & MULTI-FORMAT IMPORT
          ================================================================= */}
      {subTab === 'vault' && (
        <div className="space-y-4">
          {/* Drag-and-drop dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragActive(true);
            }}
            onDragLeave={() => setIsDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragActive(false);
              const list = Array.from(e.dataTransfer.files || []) as File[];
              if (list.length > 0) void processFiles(list, 'quick');
            }}
            onClick={() => quickFileInputRef.current?.click()}
            className={`rounded-lg border border-dashed p-6 text-center cursor-pointer transition-colors ${
              isDragActive
                ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                : 'border-[var(--border)] bg-[#111113] hover:border-[var(--accent)]/60'
            }`}
          >
            <Upload className="w-6 h-6 text-[var(--accent)] mx-auto mb-2" />
            <div className="text-sm font-semibold text-[var(--ink)]">
              Drop contracts, motions, PDFs, Word (.docx/.doc), or scanned photos here
            </div>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              Runs 100% locally in your browser with automatic OCR for image-only PDFs, JPG, PNG, WebP, and TIFF (up to 25 MB).
            </p>
          </div>

          {batchResults.length > 0 && (
            <div className="rounded-lg border border-[var(--border)] bg-[#111113] p-4 space-y-2 text-xs">
              <div className="font-mono-code font-bold text-[var(--ink)]">Recent Import Results</div>
              {batchResults.map((r, i) => (
                <div key={i} className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2">
                  <span className="text-[var(--ink)] truncate">
                    {r.fileName} · <span className="text-[var(--ink-muted)] font-mono-code">{r.kind}</span>
                  </span>
                  <span className={r.status === 'ok' ? 'text-emerald-400 font-mono-code' : 'text-red-400 font-mono-code'}>
                    {r.detail}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Lifecycle Filter & Vault Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {['All', ...LIFECYCLE_STAGES].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setLifecycleFilter(st)}
                  className={`px-2.5 py-1 rounded-[4px] text-[11px] font-mono-code border cursor-pointer whitespace-nowrap ${
                    lifecycleFilter === st
                      ? 'bg-[var(--accent)] text-[#0D0D0E] border-[var(--accent)] font-bold'
                      : 'bg-[#111113] text-[var(--ink-muted)] border-[var(--border)] hover:text-[var(--ink)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleResetVault}
              className="text-[11px] font-mono-code text-[var(--ink-muted)] hover:text-red-400 cursor-pointer whitespace-nowrap"
            >
              Reset Baseline Templates
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[#111113]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] bg-[#161618] text-[10px] font-mono-code uppercase text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-2.5">Document</th>
                  <th className="px-4 py-2.5">Stage</th>
                  <th className="px-4 py-2.5">Jurisdiction</th>
                  <th className="px-4 py-2.5 text-right">Clarity</th>
                  <th className="px-4 py-2.5 text-right">Flags</th>
                  <th className="px-4 py-2.5">Deadline</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredDocs.map((doc) => {
                  const docAnalysis = analyzeContractText(doc.content);
                  const isCurrent = doc.id === activeDoc?.id;
                  return (
                    <tr
                      key={doc.id}
                      className={`hover:bg-white/[0.03] ${isCurrent ? 'bg-[var(--accent-soft)]/50' : ''}`}
                    >
                      <td className="px-4 py-3 min-w-[200px]">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveDocId(doc.id);
                            setSelectedSentenceIdx(0);
                            setSelectedToken(null);
                            setSubTab('parser');
                          }}
                          className="font-semibold text-[var(--ink)] hover:text-[var(--accent)] text-left cursor-pointer"
                        >
                          {doc.title}
                        </button>
                        <div className="text-[11px] text-[var(--ink-muted)] truncate">{doc.counterparty}</div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Stage for ${doc.title}`}
                          value={doc.stage}
                          onChange={(e) => handleStageChange(doc.id, e.target.value as LifecycleStage)}
                          className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-2 py-1 text-[11px] text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                        >
                          {LIFECYCLE_STAGES.map((st) => (
                            <option key={st} value={st} className="bg-[#161618]">
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-[var(--ink-muted)]">{doc.jurisdiction}</td>
                      <td className="px-4 py-3 text-right font-mono-code tabular-nums">
                        <span
                          className={
                            docAnalysis.stats.clarityScore >= 75
                              ? 'text-emerald-400'
                              : docAnalysis.stats.clarityScore >= 50
                              ? 'text-amber-400'
                              : 'text-red-400'
                          }
                        >
                          {docAnalysis.stats.clarityScore}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono-code tabular-nums text-[var(--ink)]">
                        {docAnalysis.flags.length}
                      </td>
                      <td className="px-4 py-3 font-mono-code tabular-nums text-[var(--ink-muted)] whitespace-nowrap">
                        {doc.reviewDeadline}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onLogReviewDeadline(doc)}
                          className="p-1.5 text-[var(--ink-muted)] hover:text-emerald-400 cursor-pointer"
                          title="Log review deadline to Calendar"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDoc(doc.id)}
                          className="p-1.5 text-[var(--ink-muted)] hover:text-red-400 cursor-pointer"
                          title="Delete document"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================================================================
          TAB 4: COURTROOM GLOSSARY
          ================================================================= */}
      {subTab === 'glossary' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border border-[var(--border)] bg-[#111113] p-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={glossarySearch}
                onChange={(e) => setGlossarySearch(e.target.value)}
                placeholder="Search legal terms (e.g. indemnify, notwithstanding, prima facie)..."
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] pl-9 pr-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <select
              aria-label="Filter glossary by grammatical role"
              value={glossaryRoleFilter}
              onChange={(e) => setGlossaryRoleFilter(e.target.value)}
              className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-xs font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
            >
              {GLOSSARY_ROLES.map((r) => (
                <option key={r} value={r} className="bg-[#161618]">
                  Role: {r}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredGlossary.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-[var(--border)] bg-[#111113] p-5 space-y-2.5 text-xs"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--ink)]">{item.term}</h3>
                    <div className="text-[11px] font-mono-code text-[var(--ink-muted)] mt-0.5">
                      {item.grammaticalRole} · {item.csscpsgCode}
                    </div>
                  </div>
                  <span
                    className={`font-mono-code font-semibold text-[11px] shrink-0 ${
                      item.contractRiskLevel === 'High'
                        ? 'text-red-400'
                        : item.contractRiskLevel === 'Medium'
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {item.contractRiskLevel} Risk
                  </span>
                </div>
                <p className="text-[var(--ink)] leading-relaxed">{item.plainLanguage}</p>
                <p className="text-[var(--ink-muted)] leading-relaxed">
                  <strong className="text-[var(--ink)]">Courtroom Reality:</strong> {item.courtroomReality}
                </p>
                <div className="p-2.5 rounded-[4px] border border-emerald-500/25 bg-emerald-500/10 text-emerald-100 leading-relaxed">
                  <strong className="font-mono-code text-[10px] uppercase text-emerald-300 block mb-0.5">
                    Clear Alternative
                  </strong>
                  {item.clearAlternative}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =================================================================
          TAB 5: CHARTER, CSSCPSG [0–9] & U.S.C.S. REFERENCE + POLICIES
          ================================================================= */}
      {subTab === 'reference' && (
        <div className="space-y-6">
          {/* CSSCPSG [0-9] Table */}
          <section className="rounded-lg border border-[var(--border)] bg-[#111113] overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-1 rounded bg-white border border-[#0A3161]/30">
                  <CivilFlagEmblem size={22} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[var(--ink)] font-oswald uppercase tracking-wide">
                    CSSCPSG [0–9] Parse-Syntax Code Matrix vs. Standard Court Rules
                  </h2>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Always evaluate pleadings and contracts using both lenses before filing in Washington or Federal courts.
                  </p>
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#161618] border-b border-[var(--border)] text-[10px] font-mono-code uppercase text-[var(--ink-muted)]">
                  <tr>
                    <th className="px-4 py-2.5 w-20">Code</th>
                    <th className="px-4 py-2.5">Category &amp; Examples</th>
                    <th className="px-4 py-2.5">CSSCPSG Rule</th>
                    <th className="px-4 py-2.5">Standard Court Interpretation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {CSSCPSG_CODE_REFERENCE.map((row) => (
                    <tr key={row.code} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-mono-code font-bold text-[var(--accent)] tabular-nums">
                        [{row.code}]
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[var(--ink)]">{row.label}</div>
                        <div className="text-[11px] font-mono-code text-[var(--ink-muted)]">{row.words}</div>
                      </td>
                      <td className="px-4 py-3 text-[var(--ink-muted)] leading-relaxed">{row.csscpsgRule}</td>
                      <td className="px-4 py-3 text-[var(--ink)] leading-relaxed">{row.standardCourtRule}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Statutory Citations (U.S.C.S.) */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-[var(--ink)] font-oswald uppercase tracking-wide">
              Language of Law — Federal Statutory Citations (U.S.C.S.)
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {LANGUAGE_OF_LAW_CITATIONS.map((cite) => (
                <div
                  key={cite.codeCitation}
                  className="rounded-lg border border-[var(--border)] bg-[#111113] p-4 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] pb-2">
                    <div>
                      <div className="font-mono-code font-bold text-[var(--accent)]">{cite.codeCitation}</div>
                      <div className="font-semibold text-[var(--ink)] mt-0.5">{cite.statutoryTitle}</div>
                    </div>
                  </div>
                  <div className="font-mono-code text-[11px] text-amber-200">{cite.csscpsgEquation}</div>
                  <p className="text-[var(--ink-muted)] leading-relaxed">{cite.csscpsgInterpretation}</p>
                  <p className="text-[var(--ink)] leading-relaxed border-t border-[var(--border)] pt-2">
                    <strong className="text-[var(--accent)]">Federal &amp; State Reality:</strong>{' '}
                    {cite.federalCourtReality}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* SDTPresents.org Governance & Policies */}
          <section className="rounded-lg border border-[var(--border)] bg-[#111113] p-5 space-y-3">
            <h2 className="text-sm font-bold text-[var(--ink)] font-oswald uppercase tracking-wide">
              SDTPresents.org Terms, Privacy &amp; Administrative Policies
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {SDT_PRESENTS_POLICIES.map((pol) => (
                <div
                  key={pol.id}
                  className="rounded-[4px] border border-[var(--border)] bg-[#161618] p-3.5 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="font-semibold text-[var(--ink)]">{pol.shortTitle}</div>
                    <p className="text-[var(--ink-muted)] mt-1 leading-relaxed">{pol.summary}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                    <button
                      type="button"
                      onClick={() => setPolicyModalId(pol.id)}
                      className="text-[11px] font-mono-code text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      Read Full Policy
                    </button>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleCopyText(pol.canonicalUrl, `${pol.shortTitle} URL`)}
                        className="text-[11px] font-mono-code text-[var(--ink-muted)] hover:text-[var(--ink)] flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy URL</span>
                      </button>
                      <a
                        href={pol.canonicalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-mono-code text-[var(--ink-muted)] hover:text-[var(--ink)] flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* =================================================================
          MODAL: NEW DOCUMENT / SINGLE FILE EXTRACTION
          ================================================================= */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => !isExtractingFile && setShowNewModal(false)}
        >
          <form
            onSubmit={handleSaveNewDoc}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg border border-[var(--border)] bg-[#161618] p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div>
                <h2 className="text-base font-bold font-oswald uppercase text-[var(--ink)]">
                  Add or Import Document for Rights &amp; Syntax Audit
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Upload a PDF, Word (.docx/.doc), TXT/RTF, or image scan, or paste legal text directly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isExtractingFile && setShowNewModal(false)}
                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              ref={modalFileInputRef}
              type="file"
              accept={SUPPORTED_FILE_ACCEPT}
              className="hidden"
              onChange={(e) => {
                const list = Array.from(e.target.files || []) as File[];
                if (list.length > 0) void processFiles(list, 'modal');
              }}
            />

            <button
              type="button"
              onClick={() => modalFileInputRef.current?.click()}
              disabled={isExtractingFile}
              className="w-full py-3 rounded-[4px] border border-dashed border-[var(--border)] hover:border-[var(--accent)] bg-[#0D0D0E] text-xs font-mono-code text-[var(--ink)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isExtractingFile ? (
                <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
              ) : (
                <Upload className="w-4 h-4 text-[var(--accent)]" />
              )}
              <span>{uploadStatus || 'Upload PDF / DOCX / DOC / TXT / Image (Local OCR)'}</span>
            </button>

            {extractedMeta && (
              <div className="p-3 rounded-[4px] border border-emerald-500/35 bg-emerald-500/10 text-xs text-emerald-200 space-y-1">
                <div className="font-mono-code">
                  Extracted <strong>{extractedMeta.fileName}</strong> ({extractedMeta.method})
                </div>
                {extractedMeta.warning && (
                  <p className="text-[11px] text-amber-200">{extractedMeta.warning}</p>
                )}
              </div>
            )}

            {uploadError && (
              <div className="p-3 rounded-[4px] border border-red-500/40 bg-red-500/10 text-xs text-red-200">
                {uploadError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-mono-code text-[var(--ink-muted)] mb-1">Document Title *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Commercial Lease Demand Notice"
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="block font-mono-code text-[var(--ink-muted)] mb-1">Counterparty / Agency</label>
                <input
                  type="text"
                  value={newCounterparty}
                  onChange={(e) => setNewCounterparty(e.target.value)}
                  placeholder="e.g., Opposing Party LLC"
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="block font-mono-code text-[var(--ink-muted)] mb-1">Lifecycle Stage</label>
                <select
                  value={newStage}
                  onChange={(e) => setNewStage(e.target.value as LifecycleStage)}
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                >
                  {LIFECYCLE_STAGES.map((st) => (
                    <option key={st} value={st} className="bg-[#161618]">
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono-code text-[var(--ink-muted)] mb-1">Review Deadline</label>
                <input
                  type="date"
                  value={newDeadline}
                  onChange={(e) => setNewDeadline(e.target.value)}
                  className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-mono-code text-[var(--ink-muted)] mb-1">Jurisdiction</label>
              <input
                type="text"
                value={newJurisdiction}
                onChange={(e) => setNewJurisdiction(e.target.value)}
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="text-xs">
              <label className="block font-mono-code text-[var(--ink-muted)] mb-1">Contract or Pleading Text *</label>
              <textarea
                required
                rows={7}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Paste contract clauses, settlement terms, or motion text here..."
                className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] p-3 font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 rounded-[4px] border border-[var(--border)] text-xs font-mono-code text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold cursor-pointer"
              >
                Save &amp; Run Syntax Audit
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =================================================================
          MODAL: SDTPRESENTS.ORG POLICY READER
          ================================================================= */}
      {activeModalPolicy && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setPolicyModalId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-lg border border-[var(--border)] bg-[#161618] p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
              <div>
                <h2 className="text-base font-bold text-[var(--ink)]">{activeModalPolicy.title}</h2>
                <div className="text-[11px] font-mono-code text-[var(--ink-muted)] mt-0.5">
                  {activeModalPolicy.governingEntity} · Effective {activeModalPolicy.effectiveDate}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPolicyModalId(null)}
                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                aria-label="Close policy"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--ink)] leading-relaxed">{activeModalPolicy.summary}</p>
            <div className="space-y-3 text-xs">
              {activeModalPolicy.clauses.map((c, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="font-semibold text-[var(--accent)]">{c.heading}</div>
                  <p className="text-[var(--ink-muted)] leading-relaxed">{c.body}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[var(--border)] text-xs">
              <span className="font-mono-code text-[11px] text-[var(--ink-muted)] break-all">
                {activeModalPolicy.canonicalUrl}
              </span>
              <button
                type="button"
                onClick={() => setPolicyModalId(null)}
                className="px-4 py-1.5 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] font-mono-code font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
