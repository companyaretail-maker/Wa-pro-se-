import React, { useState, useMemo, useRef, useEffect } from 'react';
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
  ArrowRight,
  SlidersHorizontal,
  Edit3,
  Eye,
  LogIn,
  LogOut,
  User as UserIcon,
  ExternalLink,
  Copy,
  Loader2
} from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleAuthProvider } from './lib/firebase';
import {
  INITIAL_CONTRACTS,
  LEGAL_GLOSSARY,
  CSSCPSG_CODE_REFERENCE,
  LANGUAGE_OF_LAW_CITATIONS,
  ContractDocument,
  LifecycleStage
} from './data/legalData';
import { SDT_PRESENTS_POLICIES } from './data/sdtPolicies';
import {
  analyzeContractText,
  ParsedToken,
  SyntaxFlag
} from './utils/syntaxParser';
import {
  extractTextFromFile,
  SUPPORTED_FILE_ACCEPT,
  ExtractedDocument,
  formatFileKindLabel,
  formatFileSize
} from './utils/documentExtractor';
import CheckoutAndSecurityView from './components/CheckoutAndSecurityView';

type ActiveSection = 'parser' | 'risk' | 'lifecycle' | 'glossary' | 'reference' | 'checkout';
type AnalysisLens = 'dual' | 'standard' | 'csscpsg';
type RoleFilter = 'All' | 'Adverb' | 'Verb' | 'Verb Compound' | 'Preposition' | 'Fact / Noun';

const STORAGE_KEY = 'republica_local_contracts_v1';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  const [contracts, setContracts] = useState<ContractDocument[]>(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_KEY) ||
        localStorage.getItem('preamble_local_contracts_v1') ||
        localStorage.getItem('lexsyntax_local_contracts_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to initial contracts if local storage is unavailable
    }
    return INITIAL_CONTRACTS;
  });

  const [activeContractId, setActiveContractId] = useState<string>(
    () => contracts[0]?.id || INITIAL_CONTRACTS[0].id
  );
  const [activeSection, setActiveSection] = useState<ActiveSection>('parser');
  const [analysisLens, setAnalysisLens] = useState<AnalysisLens>('dual');
  const [roleHighlight, setRoleHighlight] = useState<RoleFilter>('All');
  const [isEditingText, setIsEditingText] = useState<boolean>(false);
  const [selectedSentenceIdx, setSelectedSentenceIdx] = useState<number>(0);
  const [selectedToken, setSelectedToken] = useState<ParsedToken | null>(null);
  const [severityFilter, setSeverityFilter] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');
  const [glossarySearch, setGlossarySearch] = useState<string>('');
  const [glossaryRoleFilter, setGlossaryRoleFilter] = useState<string>('All');
  const [lifecycleFilter, setLifecycleFilter] = useState<string>('All');
  const [showNewModal, setShowNewModal] = useState<boolean>(false);
  const [policyModalId, setPolicyModalId] = useState<string | null>(null);
  const [appliedHistory, setAppliedHistory] = useState<Record<string, string[]>>({});
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // New contract modal state
  const [newTitle, setNewTitle] = useState('');
  const [newCounterparty, setNewCounterparty] = useState('');
  const [newStage, setNewStage] = useState<LifecycleStage>('Pre-Contract Draft');
  const [newJurisdiction, setNewJurisdiction] = useState(
    'State of Delaware / Federal District of Delaware'
  );
  const [newContent, setNewContent] = useState('');
  const [isExtractingFile, setIsExtractingFile] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [isSidebarDragActive, setIsSidebarDragActive] = useState(false);
  const [extractedMeta, setExtractedMeta] = useState<Omit<ExtractedDocument, 'text'> | null>(null);
  const [batchResults, setBatchResults] = useState<
    Array<{ fileName: string; kind: string; status: 'ok' | 'error'; detail: string }>
  >([]);
  const [sidebarImportError, setSidebarImportError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sidebarFileInputRef = useRef<HTMLInputElement | null>(null);

  const showTemporaryStatus = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const token = await currentUser.getIdToken();
          setAuthToken(token);
          const res = await fetch('/api/contracts', {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          if (res.ok) {
            const remoteContracts: ContractDocument[] = await res.json();
            if (Array.isArray(remoteContracts) && remoteContracts.length > 0) {
              setContracts(remoteContracts);
              setActiveContractId(remoteContracts[0].id);
            } else {
              for (const initDoc of INITIAL_CONTRACTS) {
                await fetch('/api/contracts', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify(initDoc),
                });
              }
            }
          }
        } catch {
          // Keep local contracts available on any network error
        }
      } else {
        setAuthToken(null);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleAuthProvider);
      showTemporaryStatus('Signed in with Google.');
    } catch {
      showTemporaryStatus('Sign-in was cancelled or could not be completed.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setAuthToken(null);
      showTemporaryStatus('Signed out.');
    } catch {
      // ignore
    }
  };

  const syncContractToAccount = async (doc: ContractDocument) => {
    if (!user) return;
    try {
      const token = authToken || (await user.getIdToken());
      await fetch('/api/contracts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(doc),
      });
    } catch {
      // Fallback gracefully without crashing the page
    }
  };

  const saveContractsState = (updated: ContractDocument[], modifiedDoc?: ContractDocument) => {
    setContracts(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
    if (modifiedDoc && user) {
      void syncContractToAccount(modifiedDoc);
    }
  };

  const activeContract = useMemo(
    () => contracts.find((c) => c.id === activeContractId) || contracts[0],
    [contracts, activeContractId]
  );

  const analysis = useMemo(
    () => analyzeContractText(activeContract?.content || ''),
    [activeContract?.content]
  );

  const currentSentence = useMemo(
    () => analysis.sentences[selectedSentenceIdx] || analysis.sentences[0] || null,
    [analysis.sentences, selectedSentenceIdx]
  );

  const activeModalPolicy = useMemo(
    () => SDT_PRESENTS_POLICIES.find((p) => p.id === policyModalId) || null,
    [policyModalId]
  );

  const handleUpdateContractContent = (newText: string) => {
    if (!activeContract) return;
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const modifiedDoc: ContractDocument = {
      ...activeContract,
      content: newText,
      lastModified: now,
    };
    const updated = contracts.map((c) => (c.id === activeContract.id ? modifiedDoc : c));
    saveContractsState(updated, modifiedDoc);
  };

  const handleApplySingleCorrection = (flag: SyntaxFlag) => {
    if (!activeContract) return;
    const currentText = activeContract.content;
    if (!currentText.includes(flag.matchedText)) {
      showTemporaryStatus('Clause text was already modified or corrected.');
      return;
    }
    const prevStack = appliedHistory[activeContract.id] || [];
    setAppliedHistory({
      ...appliedHistory,
      [activeContract.id]: [...prevStack, currentText],
    });

    const updatedText = currentText.replace(flag.matchedText, flag.suggestedCorrection);
    handleUpdateContractContent(updatedText);
    showTemporaryStatus(`Applied correction: "${flag.suggestedCorrection}"`);
  };

  const handleApplyAllCorrections = () => {
    if (!activeContract || analysis.flags.length === 0) return;
    const currentText = activeContract.content;
    const prevStack = appliedHistory[activeContract.id] || [];
    setAppliedHistory({
      ...appliedHistory,
      [activeContract.id]: [...prevStack, currentText],
    });

    let updatedText = currentText;
    for (const flag of analysis.flags) {
      updatedText = updatedText.replace(flag.matchedText, flag.suggestedCorrection);
    }
    handleUpdateContractContent(updatedText);
    showTemporaryStatus(
      `Applied ${analysis.flags.length} syntax & plain-language redline corrections.`
    );
  };

  const handleUndoLastCorrection = () => {
    if (!activeContract) return;
    const stack = appliedHistory[activeContract.id] || [];
    if (stack.length === 0) return;
    const previousText = stack[stack.length - 1];
    setAppliedHistory({
      ...appliedHistory,
      [activeContract.id]: stack.slice(0, -1),
    });
    handleUpdateContractContent(previousText);
    showTemporaryStatus('Reverted to previous contract draft snapshot.');
  };

  const handleResetToTemplate = () => {
    if (!activeContract) return;
    const original = INITIAL_CONTRACTS.find((c) => c.id === activeContract.id);
    if (original) {
      handleUpdateContractContent(original.content);
      setAppliedHistory({ ...appliedHistory, [activeContract.id]: [] });
      showTemporaryStatus('Restored original contract text.');
    }
  };

  const handlePurgeLocalVault = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('preamble_local_contracts_v1');
      localStorage.removeItem('lexsyntax_local_contracts_v1');
    } catch {
      // ignore
    }
    setContracts(INITIAL_CONTRACTS);
    setActiveContractId(INITIAL_CONTRACTS[0].id);
    setAppliedHistory({});
    showTemporaryStatus('Local browser vault reset to baseline templates.');
  };

  const handleExportContract = () => {
    if (!activeContract) return;
    const reportLines = [
      `AMERICAN PRO SE BUILDER — CONTRACT & PARSE-SYNTAX AUDIT REPORT`,
      `Generated ${new Date().toISOString()}`,
      `Governing Policies: https://sdtpresents.org/terms-and-conditions · https://sdtpresents.org/privacy-policy · https://sdtpresents.org/late-payment-policy`,
      `===================================================================`,
      `Title: ${activeContract.title}`,
      `Counterparty: ${activeContract.counterparty}`,
      `Lifecycle Stage: ${activeContract.stage}`,
      `Jurisdiction: ${activeContract.jurisdiction}`,
      `Clarity & Structural Index: ${analysis.stats.clarityScore}/100`,
      `Remaining Flags: ${analysis.flags.length} (High: ${analysis.stats.highRiskCount}, Medium: ${analysis.stats.mediumRiskCount})`,
      `Adverbs [1]: ${analysis.stats.adverbCount} · Verbs [2/8]: ${analysis.stats.verbCount} · Verb Compounds: ${analysis.stats.verbCompoundCount}`,
      ``,
      `--- CONTRACT TEXT ---`,
      activeContract.content,
      ``,
      `--- FLAGGED SYNTAX & AMBIGUITY FINDINGS ---`,
      ...analysis.flags.map(
        (f, i) =>
          `${i + 1}. [${f.severity} Risk · ${f.category}] (${f.clauseHeader})\n` +
          `   Flagged Phrase: "${f.matchedText}"\n` +
          `   CSSCPSG Parse Tag: ${f.csscpsgTag} — ${f.csscpsgAnalysis}\n` +
          `   Courtroom Interpretation: ${f.courtInterpretation}\n` +
          `   Plain English: ${f.plainEnglishMeaning}\n` +
          `   Suggested Correction: "${f.suggestedCorrection}"`
      ),
    ];

    const blob = new Blob([reportLines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AmericanProSeBuilder-${activeContract.id}-syntax-audit.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showTemporaryStatus('Exported American Pro Se Builder contract & syntax audit report (.txt).');
  };

  const resetUploadFeedback = () => {
    setUploadStatus(null);
    setUploadError(null);
    setExtractedMeta(null);
    setBatchResults([]);
    setIsDragActive(false);
    setIsSidebarDragActive(false);
  };

  const handleCloseNewModal = () => {
    if (isExtractingFile) return;
    resetUploadFeedback();
    setShowNewModal(false);
  };

  const processContractFiles = async (fileList: File[], target: 'modal' | 'sidebar') => {
    if (fileList.length === 0 || isExtractingFile) return;

    setUploadError(null);
    setSidebarImportError(null);
    setExtractedMeta(null);
    setBatchResults([]);
    setIsExtractingFile(true);

    // Single file uploaded from inside the modal: populate fields for review + quick open
    if (target === 'modal' && fileList.length === 1) {
      const file = fileList[0];
      setUploadStatus(`Reading "${file.name}" (${formatFileSize(file.size)}) locally…`);
      try {
        const result = await extractTextFromFile(file, (status) => {
          setUploadStatus(status);
        });
        setNewTitle(result.suggestedTitle);
        if (!newCounterparty.trim()) {
          setNewCounterparty('Imported Document');
        }
        setNewContent(result.text);
        setExtractedMeta({
          fileName: result.fileName,
          suggestedTitle: result.suggestedTitle,
          method: result.method,
          pageCount: result.pageCount,
          warning: result.warning,
        });
        setUploadStatus(null);
        showTemporaryStatus(`Extracted text from "${result.fileName}" (${result.method}).`);
      } catch (err) {
        setUploadStatus(null);
        setUploadError(
          err instanceof Error
            ? err.message
            : 'Unable to extract text from this file. Please try a PDF, DOCX, TXT, JPEG, or PNG file.'
        );
      } finally {
        setIsExtractingFile(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
        if (sidebarFileInputRef.current) sidebarFileInputRef.current.value = '';
      }
      return;
    }

    // Batch import (multiple files) or direct sidebar Quick Import: extract and load straight into vault
    const importedDocs: ContractDocument[] = [];
    const results: Array<{
      fileName: string;
      kind: string;
      status: 'ok' | 'error';
      detail: string;
    }> = [];
    let lastWarning: string | null = null;

    try {
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const kindLabel = formatFileKindLabel(file.name);
        const prefix = fileList.length > 1 ? `(${i + 1}/${fileList.length}) ` : '';
        setUploadStatus(`${prefix}Reading "${file.name}" locally…`);
        try {
          const result = await extractTextFromFile(file, (status) => {
            setUploadStatus(`${prefix}${status}`);
          });
          const wordCount = result.text.trim().split(/\s+/).filter(Boolean).length;
          const doc: ContractDocument = {
            id: `ctr-local-${Date.now()}-${i}`,
            title: result.suggestedTitle,
            counterparty: 'Imported Document',
            stage: newStage,
            jurisdiction: newJurisdiction.trim() || 'State / Federal Court General Review',
            effectiveDate: new Date().toISOString().slice(0, 10),
            reviewDeadline: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
            category: `Imported ${kindLabel}`,
            lastModified: new Date().toISOString().slice(0, 16).replace('T', ' '),
            content: result.text,
          };
          importedDocs.push(doc);
          if (result.warning) {
            lastWarning = `${file.name}: ${result.warning}`;
          }
          results.push({
            fileName: file.name,
            kind: kindLabel,
            status: 'ok',
            detail: `${wordCount.toLocaleString()} words · ${result.method}${
              result.pageCount ? ` · ${result.pageCount}p` : ''
            }`,
          });
        } catch (err) {
          results.push({
            fileName: file.name,
            kind: kindLabel,
            status: 'error',
            detail:
              err instanceof Error
                ? err.message
                : 'Could not extract readable text from this file.',
          });
        }
      }

      if (importedDocs.length > 0) {
        setContracts((prev) => {
          const updated = [...importedDocs, ...prev];
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
          } catch {
            // Ignore storage quota errors
          }
          return updated;
        });
        if (user) {
          for (const doc of importedDocs) {
            void syncContractToAccount(doc);
          }
        }
        setActiveContractId(importedDocs[0].id);
        setSelectedSentenceIdx(0);
        setSelectedToken(null);
        setActiveSection('parser');
      }

      setBatchResults(results);
      const okCount = importedDocs.length;
      const failCount = results.length - okCount;

      if (target === 'sidebar' && failCount > 0) {
        const failedNames = results
          .filter((r) => r.status === 'error')
          .map((r) => `${r.fileName} (${r.detail})`)
          .join(' · ');
        setSidebarImportError(failedNames);
      }

      if (okCount > 0 && failCount === 0) {
        const msg =
          okCount === 1
            ? `Imported "${importedDocs[0].title}" (${results[0].kind} · ${results[0].detail}).${
                lastWarning ? ' Review OCR/recovery accuracy.' : ''
              }`
            : `Imported ${okCount} contracts (${results
                .map((r) => r.kind)
                .join(', ')}) into American Pro Se Builder.`;
        showTemporaryStatus(msg);
      } else if (okCount > 0 && failCount > 0) {
        showTemporaryStatus(`Imported ${okCount} of ${results.length} files (${failCount} failed).`);
      } else {
        const errMsg = results[0]?.detail || 'No files could be imported.';
        if (target === 'modal') {
          setUploadError(errMsg);
        } else {
          setSidebarImportError(errMsg);
        }
      }
    } finally {
      setUploadStatus(null);
      setIsExtractingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (sidebarFileInputRef.current) sidebarFileInputRef.current.value = '';
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0 || isExtractingFile) return;
    void processContractFiles(files, 'modal');
  };

  const handleSidebarFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0 || isExtractingFile) return;
    void processContractFiles(files, 'sidebar');
  };

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (isExtractingFile) return;
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length === 0) return;
    void processContractFiles(files, 'modal');
  };

  const handleSidebarFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsSidebarDragActive(false);
    if (isExtractingFile) return;
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length === 0) return;
    void processContractFiles(files, 'sidebar');
  };

  const handleOpenExtractedImmediately = () => {
    if (!newContent.trim() || isExtractingFile) return;
    const titleToUse = newTitle.trim() || extractedMeta?.suggestedTitle || 'Imported Contract';
    const newDoc: ContractDocument = {
      id: `ctr-local-${Date.now()}`,
      title: titleToUse,
      counterparty: newCounterparty.trim() || 'Imported Document',
      stage: newStage,
      jurisdiction: newJurisdiction.trim() || 'State / Federal Court General Review',
      effectiveDate: new Date().toISOString().slice(0, 10),
      reviewDeadline: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      category: 'Imported Contract',
      lastModified: new Date().toISOString().slice(0, 16).replace('T', ' '),
      content: newContent.trim(),
    };
    const updated = [newDoc, ...contracts];
    saveContractsState(updated, newDoc);
    setActiveContractId(newDoc.id);
    setSelectedSentenceIdx(0);
    setSelectedToken(null);
    setNewTitle('');
    setNewCounterparty('');
    setNewContent('');
    resetUploadFeedback();
    setShowNewModal(false);
    setActiveSection('parser');
    showTemporaryStatus(`Loaded "${newDoc.title}" into American Pro Se Builder workspace.`);
  };

  const handleCreateCustomContract = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim() || isExtractingFile) return;
    const newDoc: ContractDocument = {
      id: `ctr-custom-${Date.now()}`,
      title: newTitle.trim(),
      counterparty: newCounterparty.trim() || 'Counterparty Entity',
      stage: newStage,
      jurisdiction: newJurisdiction.trim() || 'State / Federal Jurisdiction',
      effectiveDate: new Date().toISOString().slice(0, 10),
      reviewDeadline: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
      category: extractedMeta ? 'Imported Contract' : 'Custom Contract Draft',
      lastModified: new Date().toISOString().slice(0, 16).replace('T', ' '),
      content: newContent.trim(),
    };
    const updated = [newDoc, ...contracts];
    saveContractsState(updated, newDoc);
    setActiveContractId(newDoc.id);
    setSelectedSentenceIdx(0);
    setSelectedToken(null);
    setNewTitle('');
    setNewCounterparty('');
    setNewContent('');
    resetUploadFeedback();
    setShowNewModal(false);
    setActiveSection('parser');
    showTemporaryStatus(`Created "${newDoc.title}" in American Pro Se Builder workspace.`);
  };

  const handleStageChange = (contractId: string, nextStage: LifecycleStage) => {
    let targetDoc: ContractDocument | undefined;
    const updated = contracts.map((c) => {
      if (c.id === contractId) {
        targetDoc = {
          ...c,
          stage: nextStage,
          lastModified: new Date().toISOString().slice(0, 16).replace('T', ' '),
        };
        return targetDoc;
      }
      return c;
    });
    saveContractsState(updated, targetDoc);
    showTemporaryStatus(`Updated contract lifecycle stage to ${nextStage}.`);
  };

  const filteredFlags = useMemo(() => {
    if (severityFilter === 'All') return analysis.flags;
    return analysis.flags.filter((f) => f.severity === severityFilter);
  }, [analysis.flags, severityFilter]);

  const filteredGlossary = useMemo(() => {
    return LEGAL_GLOSSARY.filter((item) => {
      const matchesRole =
        glossaryRoleFilter === 'All' || item.grammaticalRole === glossaryRoleFilter;
      const q = glossarySearch.trim().toLowerCase();
      if (!q) return matchesRole;
      return (
        matchesRole &&
        (item.term.toLowerCase().includes(q) ||
          item.plainLanguage.toLowerCase().includes(q) ||
          item.courtroomReality.toLowerCase().includes(q) ||
          item.aliases.some((a) => a.toLowerCase().includes(q)))
      );
    });
  }, [glossarySearch, glossaryRoleFilter]);

  const filteredContracts = useMemo(() => {
    if (lifecycleFilter === 'All') return contracts;
    return contracts.filter((c) => c.stage === lifecycleFilter);
  }, [contracts, lifecycleFilter]);

  const getTokenAppearance = (token: ParsedToken) => {
    const matchesHighlight =
      roleHighlight === 'All' ||
      token.role === roleHighlight ||
      (roleHighlight === 'Verb' && (token.role === 'Verb' || token.role === 'Past-Time')) ||
      (roleHighlight === 'Verb Compound' &&
        (token.role === 'Verb Compound' || token.role === 'Future-Time / Modal'));

    if (!matchesHighlight) {
      return 'bg-white text-[#0A3161]/35 border-transparent opacity-45';
    }

    if (token.role === 'Adverb') {
      return 'bg-white text-[#0A3161] border-2 border-[#0A3161] font-bold underline decoration-[#0A3161]';
    }
    if (token.role === 'Verb Compound') {
      return 'bg-white text-[#0A3161] border border-[#0A3161] font-semibold';
    }
    if (
      token.role === 'Verb' ||
      token.role === 'Past-Time' ||
      token.role === 'Future-Time / Modal'
    ) {
      return 'bg-white text-[#0A3161] border border-[#0A3161]/50';
    }
    if (token.role === 'Preposition') {
      return 'bg-white text-[#0A3161] border border-[#0A3161]/35';
    }
    if (token.role === 'Fact / Noun') {
      return 'bg-white text-[#0A3161] border border-[#0A3161]/60 font-medium';
    }
    return 'bg-white text-[#0A3161] border border-[#0A3161]/20';
  };

  return (
    <div className="min-h-screen bg-white text-[#0A3161] flex flex-col">
      {/* Mandatory 3-Zone Top Bar Contract — Pure White Background & Dark Blue Lettering */}
      <header className="flex items-center justify-between gap-8 px-6 py-3.5 bg-white border-b border-[#0A3161]/30 sticky top-0 z-30">
        {/* Zone 1: Minimalist US Civil Flag Shield Emblem SVG + Single Wordmark in Dark Blue */}
        <a
          href="#parser"
          onClick={(e) => {
            e.preventDefault();
            setActiveSection('parser');
          }}
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#0A3161] font-display whitespace-nowrap shrink-0"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            {/* Civil White Field Base with Dark Blue Border */}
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
            {/* US Civil Flag Vertical Stripes */}
            <rect x="4" y="2.2" width="2.3" height="19.6" fill="#B31942" />
            <rect x="9" y="2.2" width="2.3" height="19.6" fill="#B31942" />
            <rect x="14" y="2.2" width="2.3" height="19.6" fill="#B31942" />
            <rect x="18.5" y="2.2" width="2.3" height="19.6" fill="#B31942" />
            {/* US Civil Flag White Canton with Dark Blue Border & Dark Blue Stars */}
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
          <span>American Pro Se Builder</span>
        </a>

        {/* Zone 2: 5 clean single-line text navigation links in Dark Blue */}
        <nav className="flex items-center gap-6 text-sm font-medium text-[#0A3161] overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveSection('parser')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'parser'
                ? 'border-[#0A3161] text-[#0A3161] font-bold'
                : 'border-transparent text-[#0A3161]/80 hover:text-[#0A3161]'
            }`}
          >
            Syntax Parser
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('risk')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'risk'
                ? 'border-[#0A3161] text-[#0A3161] font-bold'
                : 'border-transparent text-[#0A3161]/80 hover:text-[#0A3161]'
            }`}
          >
            Risk & Redlines ({analysis.flags.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('lifecycle')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'lifecycle'
                ? 'border-[#0A3161] text-[#0A3161] font-bold'
                : 'border-transparent text-[#0A3161]/80 hover:text-[#0A3161]'
            }`}
          >
            Lifecycle Vault ({contracts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('glossary')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'glossary'
                ? 'border-[#0A3161] text-[#0A3161] font-bold'
                : 'border-transparent text-[#0A3161]/80 hover:text-[#0A3161]'
            }`}
          >
            Courtroom Glossary
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('checkout')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'checkout'
                ? 'border-[#0A3161] text-[#0A3161] font-bold'
                : 'border-transparent text-[#0A3161]/80 hover:text-[#0A3161]'
            }`}
          >
            Plans & Checkout
          </button>
        </nav>

        {/* Zone 3: 1 primary action (White background, Dark Blue font & border) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            title="Import PDF, DOCX, DOC, TXT, JPEG, PNG or draft a new contract"
            className="px-4 py-2 text-xs font-bold text-[#0A3161] bg-white border-2 border-[#0A3161] rounded-md hover:bg-[#0A3161]/5 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5 text-[#0A3161]" />
            Import Files
          </button>
        </div>
      </header>

      {/* Workspace Layout: Left Sidebar (Pure White Background & Dark Blue Text) + Main Content Canvas (Pure White Background & Dark Blue Text) */}
      <div className="flex-1 flex flex-col lg:flex-row max-w-[1440px] w-full mx-auto bg-white">
        {/* Left Sidebar: Pure White Background with Dark Blue Lettering */}
        <aside className="w-full lg:w-72 shrink-0 bg-white text-[#0A3161] border-b lg:border-b-0 lg:border-r border-[#0A3161]/25 p-5 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            {/* User Account & Authentication Box */}
            <div className="p-3.5 bg-white border border-[#0A3161]/30 rounded-md space-y-2.5">
              {authLoading ? (
                <div className="text-xs text-[#0A3161]/80">Checking account session...</div>
              ) : user ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <UserIcon className="w-4 h-4 text-[#0A3161] shrink-0" />
                      <span className="text-xs font-semibold text-[#0A3161] truncate">
                        {user.displayName || user.email || 'Signed-In Counsel'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="text-xs text-[#0A3161] hover:underline font-medium flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                  <div className="text-[11px] text-[#0A3161]/80 truncate">{user.email}</div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#0A3161] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#0A3161] shrink-0" />
                      American Pro Se Builder Counsel Vault
                    </span>
                  </div>
                  <p className="text-xs text-[#0A3161]/85 leading-relaxed">
                    Parse contracts immediately in your browser, or sign in with Google to access your saved contract portfolio across devices.
                  </p>
                  <button
                    type="button"
                    onClick={handleSignIn}
                    className="w-full py-1.5 px-3 text-xs font-bold text-[#0A3161] bg-white border-2 border-[#0A3161] rounded hover:bg-[#0A3161]/5 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Sign In with Google
                  </button>
                </div>
              )}

              <div className="pt-2 flex items-center justify-between text-[11px] text-[#0A3161]/80 border-t border-[#0A3161]/20">
                <span>Client-Side Parser</span>
                <button
                  type="button"
                  onClick={handlePurgeLocalVault}
                  className="text-[#0A3161] hover:underline font-medium flex items-center gap-1 whitespace-nowrap"
                >
                  <Trash2 className="w-3 h-3" />
                  Reset Local Drafts
                </button>
              </div>
            </div>

            {/* Active & Pre-Contract Document List */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-[#0A3161] tracking-tight font-display">
                  Pre & Active Contracts
                </h2>
                <button
                  type="button"
                  onClick={() => setShowNewModal(true)}
                  className="text-xs font-semibold text-[#0A3161] hover:underline flex items-center gap-1 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 text-[#0A3161]" />
                  Add Draft
                </button>
              </div>

              {/* Direct Quick Import Dropzone (PDF, DOCX, TXT, JPEG, PNG) */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isExtractingFile) setIsSidebarDragActive(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsSidebarDragActive(false);
                }}
                onDrop={handleSidebarFileDrop}
                className={`p-3 rounded-md border-2 border-dashed bg-white transition-colors space-y-2 ${
                  isSidebarDragActive ? 'border-[#0A3161] bg-[#0A3161]/[0.04]' : 'border-[#0A3161]/30'
                }`}
              >
                <input
                  ref={sidebarFileInputRef}
                  type="file"
                  multiple
                  accept={SUPPORTED_FILE_ACCEPT}
                  onChange={handleSidebarFileUpload}
                  disabled={isExtractingFile}
                  className="hidden"
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#0A3161] flex items-center gap-1.5">
                      {isExtractingFile ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      ) : (
                        <Upload className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>Quick Import</span>
                    </div>
                    <div className="text-[10px] font-mono text-[#0A3161]/75 mt-0.5">
                      PDF · DOCX · TXT · JPG · PNG
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isExtractingFile}
                    onClick={() => sidebarFileInputRef.current?.click()}
                    className="px-2.5 py-1 text-[11px] font-bold text-[#0A3161] bg-white border border-[#0A3161] rounded hover:bg-[#0A3161]/5 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {isExtractingFile ? 'Reading…' : 'Browse'}
                  </button>
                </div>
                {uploadStatus && !showNewModal && (
                  <p className="text-[10px] text-[#0A3161] leading-snug break-words border-t border-[#0A3161]/15 pt-1.5">
                    {uploadStatus}
                  </p>
                )}
                {sidebarImportError && !showNewModal && (
                  <div className="text-[10px] text-[#B31942] leading-snug break-words border-t border-[#B31942]/25 pt-1.5 flex items-start justify-between gap-1.5">
                    <span>{sidebarImportError}</span>
                    <button
                      type="button"
                      onClick={() => setSidebarImportError(null)}
                      className="underline shrink-0"
                    >
                      Hide
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                {contracts.map((doc) => {
                  const isSelected = doc.id === activeContract?.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        setActiveContractId(doc.id);
                        setSelectedSentenceIdx(0);
                        setSelectedToken(null);
                      }}
                      className={`w-full text-left p-3 rounded-md bg-white text-[#0A3161] transition-colors ${
                        isSelected
                          ? 'border-2 border-[#0A3161] font-bold'
                          : 'border border-[#0A3161]/25 hover:border-[#0A3161]'
                      }`}
                    >
                      <div className="text-xs font-semibold line-clamp-1">{doc.title}</div>
                      <div className="mt-1 text-[11px] flex items-center gap-1.5 flex-wrap text-[#0A3161]/80">
                        <span className="font-semibold text-[#0A3161]">{doc.stage}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{doc.counterparty}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Numbered Parts of Speech (0 through 9) — Bottom Left Sidebar Coding System */}
            <div className="space-y-2 pt-3 border-t border-[#0A3161]/20">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#0A3161] font-display">
                  Numbered Parts of Speech [0–9]
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveSection('reference')}
                  className="text-[11px] text-[#0A3161] hover:underline font-semibold whitespace-nowrap"
                >
                  Charter & U.S.C.S.
                </button>
              </div>
              <div className="grid grid-cols-1 gap-1 text-[11px] text-[#0A3161] font-mono tabular-nums bg-white border border-[#0A3161]/25 rounded p-2.5">
                <div>0 = CONJUNCTION (and, &)</div>
                <div className="font-bold">1 = ADVERB (Adverb-Verb Fiction)</div>
                <div className="font-semibold">2 = VERB (Action / Motion)</div>
                <div>3 = ADJECTIVE (Modifier)</div>
                <div>4 = PRONOUN (Pro-Fact)</div>
                <div className="font-semibold">5 = POSITION (Preposition)</div>
                <div>6 = ARTICLE (Lodial)</div>
                <div className="font-bold">7 = FACT (Verified Noun)</div>
                <div>8 = PAST-TIME (-ed)</div>
                <div className="font-semibold">9 = FUTURE-TIME (Modal)</div>
              </div>
              <p className="text-[11px] text-[#0A3161]/85 leading-relaxed">
                Assigns numbers <span className="font-mono font-semibold">[0–9]</span> to every word in a sentence—using prepositional phrases (<span className="font-mono font-semibold">~5-6-7</span>), hyphens (<span className="font-mono font-semibold">-</span>), and colons (<span className="font-mono font-semibold">:</span>)—to test mathematically whether a statement stands as a <span className="font-semibold">Fact [7]</span> or <span className="font-semibold">Adverb-Verb Fiction [1-2]</span>.
              </p>
            </div>

            {/* SDTPresents.org Quick Policies & Late Payment Notice */}
            <div className="space-y-2 pt-3 border-t border-[#0A3161]/20 text-xs">
              <div className="text-xs font-bold text-[#0A3161] font-display">
                SDTPresents.org Policies
              </div>
              <div className="space-y-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPolicyModalId('terms-and-conditions')}
                  className="block text-left text-[#0A3161] hover:underline truncate w-full"
                >
                  Terms: sdtpresents.org/terms-and-conditions
                </button>
                <button
                  type="button"
                  onClick={() => setPolicyModalId('privacy-policy')}
                  className="block text-left text-[#0A3161] hover:underline truncate w-full"
                >
                  Privacy: sdtpresents.org/privacy-policy
                </button>
                <button
                  type="button"
                  onClick={() => setPolicyModalId('late-payment-policy')}
                  className="block text-left text-[#0A3161] font-semibold hover:underline truncate w-full"
                >
                  Late Payments & Henry Policy
                </button>
              </div>
            </div>
          </div>

          {/* Methodological & Judicial Context Notice */}
          <div className="p-3 bg-white border border-[#0A3161]/30 rounded-md text-[11px] text-[#0A3161] space-y-1 leading-relaxed">
            <div className="font-bold text-[#0A3161] flex items-center gap-1.5 font-display">
              <Scale className="w-3.5 h-3.5 shrink-0" />
              Judicial Interpretation Note
            </div>
            <p>
              State and federal courts interpret contracts using standard English grammar, statutory definitions, and precedent rather than CSSCPSG numeric formulas. Use Dual Lens mode to inspect both syntax patterns and recognized court standards.
            </p>
          </div>
        </aside>

        {/* Main Content Viewport — All White Background with Dark Blue Lettering */}
        <main className="flex-1 p-6 lg:p-8 space-y-6 overflow-y-auto bg-white text-[#0A3161]">
          {/* Status Notification Bar */}
          {statusBanner && (
            <div className="px-4 py-2.5 bg-white text-[#0A3161] border-2 border-[#0A3161] text-xs font-semibold rounded-md flex items-center justify-between">
              <span>{statusBanner}</span>
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                className="text-[#0A3161] hover:underline ml-4 whitespace-nowrap"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Flag of the Correct-Sentence-Structure-Communication-Parse-Syntax-Grammar Concept Banner */}
          {activeSection !== 'checkout' && (
            <div className="bg-white border border-[#0A3161]/30 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                {/* Modified U.S. Civil Flag Graphic (Vertical Red Stripes & Blue Stars on White Canton) */}
                <svg
                  width="56"
                  height="38"
                  viewBox="0 0 56 38"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                  className="shrink-0 mt-0.5 border border-[#0A3161]"
                >
                  <rect width="56" height="38" fill="#FFFFFF" />
                  <rect x="6" y="0" width="4.5" height="38" fill="#B31942" />
                  <rect x="15" y="0" width="4.5" height="38" fill="#B31942" />
                  <rect x="24" y="0" width="4.5" height="38" fill="#B31942" />
                  <rect x="33" y="0" width="4.5" height="38" fill="#B31942" />
                  <rect x="42" y="0" width="4.5" height="38" fill="#B31942" />
                  <rect x="50" y="0" width="4.5" height="38" fill="#B31942" />
                  <rect
                    x="0.75"
                    y="0.75"
                    width="24"
                    height="19"
                    fill="#FFFFFF"
                    stroke="#0A3161"
                    strokeWidth="1.2"
                  />
                  <circle cx="5.5" cy="5.5" r="1.4" fill="#0A3161" />
                  <circle cx="12.5" cy="5.5" r="1.4" fill="#0A3161" />
                  <circle cx="19.5" cy="5.5" r="1.4" fill="#0A3161" />
                  <circle cx="9" cy="10" r="1.4" fill="#0A3161" />
                  <circle cx="16" cy="10" r="1.4" fill="#0A3161" />
                  <circle cx="5.5" cy="14.5" r="1.4" fill="#0A3161" />
                  <circle cx="12.5" cy="14.5" r="1.4" fill="#0A3161" />
                  <circle cx="19.5" cy="14.5" r="1.4" fill="#0A3161" />
                </svg>

                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#0A3161] font-display">
                    Flag of the Correct-Sentence-Structure-Communication-Parse-Syntax-Grammar
                  </div>
                  <p className="text-xs text-[#0A3161]/85 leading-relaxed max-w-4xl">
                    In Parse-Syntax Grammar (Quantum Grammar), this Civil Flag emblem represents objective factual syntax anchored in maritime and postal law venue—contrasted against standard flags and pleadings that operate under <span className="font-semibold text-[#0A3161]">"Adverb-Verb Fiction"</span> (<span className="font-mono">1-2</span> modification where an Adverb <span className="font-mono">[1]</span> colors a Verb <span className="font-mono">[2]</span> or Fact <span className="font-mono">[7]</span>).
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setActiveSection(activeSection === 'reference' ? 'parser' : 'reference')
                }
                className="px-3.5 py-2 text-xs font-bold text-[#0A3161] bg-white border-2 border-[#0A3161] rounded-md hover:bg-[#0A3161]/5 transition-colors whitespace-nowrap shrink-0"
              >
                {activeSection === 'reference'
                  ? 'Return to Syntax Parser'
                  : 'Language (of law) & [0–9] Charter'}
              </button>
            </div>
          )}

          {/* Active Contract Header & Lifecycle Metadata Bar */}
          {activeContract && activeSection !== 'checkout' && (
            <div className="bg-white border border-[#0A3161]/30 rounded-lg p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  {/* Unboxed metadata line per Zero-Pill Discipline */}
                  <div className="flex items-center gap-2 text-xs text-[#0A3161]/85 flex-wrap">
                    <span className="font-bold text-[#0A3161]">{activeContract.stage}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#0A3161]">{activeContract.counterparty}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeContract.jurisdiction}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Effective {activeContract.effectiveDate}
                    </span>
                  </div>
                  <h1 className="text-xl md:text-2xl font-bold text-[#0A3161] font-display tracking-tight">
                    {activeContract.title}
                  </h1>
                </div>

                {/* Action Controls */}
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsEditingText(!isEditingText)}
                    className="px-3 py-1.5 text-xs font-medium text-[#0A3161] bg-white border border-[#0A3161]/35 rounded-md hover:border-[#0A3161] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    {isEditingText ? <Eye className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
                    {isEditingText ? 'View Parsed Tokens' : 'Edit Raw Contract'}
                  </button>

                  {(appliedHistory[activeContract.id]?.length || 0) > 0 && (
                    <button
                      type="button"
                      onClick={handleUndoLastCorrection}
                      className="px-3 py-1.5 text-xs font-medium text-[#0A3161] bg-white border border-[#0A3161]/35 rounded-md hover:border-[#0A3161] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Undo Correction
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleResetToTemplate}
                    className="px-3 py-1.5 text-xs font-medium text-[#0A3161] bg-white border border-[#0A3161]/35 rounded-md hover:border-[#0A3161] transition-colors whitespace-nowrap shrink-0"
                  >
                    Reset Text
                  </button>

                  <button
                    type="button"
                    onClick={handleExportContract}
                    className="px-3 py-1.5 text-xs font-medium text-[#0A3161] bg-white border border-[#0A3161]/35 rounded-md hover:border-[#0A3161] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0A3161]" />
                    Export Audit (.txt)
                  </button>

                  {analysis.flags.length > 0 && (
                    <button
                      type="button"
                      onClick={handleApplyAllCorrections}
                      className="px-3.5 py-1.5 text-xs font-bold text-[#0A3161] bg-white border-2 border-[#0A3161] rounded-md hover:bg-[#0A3161]/5 transition-colors whitespace-nowrap shrink-0"
                    >
                      Apply All Redlines ({analysis.flags.length})
                    </button>
                  )}
                </div>
              </div>

              {/* Quantitative Metrics Strip (Tabular Numerals) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-4 border-t border-[#0A3161]/20 text-xs">
                <div>
                  <div className="text-[#0A3161]/80">Drafting Clarity Index</div>
                  <div className="mt-0.5 text-base font-bold font-mono tabular-nums text-[#0A3161]">
                    {analysis.stats.clarityScore}/100
                  </div>
                </div>
                <div>
                  <div className="text-[#0A3161]/80">Syntax & Risk Flags</div>
                  <div className="mt-0.5 text-base font-bold font-mono tabular-nums text-[#0A3161]">
                    {analysis.flags.length} ({analysis.stats.highRiskCount} High)
                  </div>
                </div>
                <div>
                  <div className="text-[#0A3161]/80">Adverbs [Code 1]</div>
                  <div className="mt-0.5 text-base font-bold font-mono tabular-nums text-[#0A3161]">
                    {analysis.stats.adverbCount}
                  </div>
                </div>
                <div>
                  <div className="text-[#0A3161]/80">Verbs [Code 2 / 8]</div>
                  <div className="mt-0.5 text-base font-bold font-mono tabular-nums text-[#0A3161]">
                    {analysis.stats.verbCount}
                  </div>
                </div>
                <div>
                  <div className="text-[#0A3161]/80">Verb Compounds</div>
                  <div className="mt-0.5 text-base font-bold font-mono tabular-nums text-[#0A3161]">
                    {analysis.stats.verbCompoundCount} ({analysis.stats.passiveCount} Passive)
                  </div>
                </div>
                <div>
                  <div className="text-[#0A3161]/80">Glossary Terms Found</div>
                  <div className="mt-0.5 text-base font-bold font-mono tabular-nums text-[#0A3161]">
                    {analysis.detectedTerms.length} terms
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 1: INTERACTIVE PARSE-SYNTAX & PLAIN-LANGUAGE WORKBENCH */}
          {activeSection === 'parser' && activeContract && (
            <div className="space-y-6">
              {/* Interactive Toolbar: Analysis Lens + Grammatical Role Filter */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-[#0A3161]/30 rounded-lg p-3.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-[#0A3161] flex items-center gap-1.5 mr-1">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#0A3161]" />
                    Analysis Lens:
                  </span>
                  <div className="flex items-center gap-1 p-1 bg-white border border-[#0A3161]/25 rounded-md">
                    <button
                      type="button"
                      onClick={() => setAnalysisLens('dual')}
                      className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 bg-white text-[#0A3161] ${
                        analysisLens === 'dual'
                          ? 'border border-[#0A3161] font-bold'
                          : 'border border-transparent hover:border-[#0A3161]/40'
                      }`}
                    >
                      Dual (Court Standard + CSSCPSG)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnalysisLens('standard')}
                      className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 bg-white text-[#0A3161] ${
                        analysisLens === 'standard'
                          ? 'border border-[#0A3161] font-bold'
                          : 'border border-transparent hover:border-[#0A3161]/40'
                      }`}
                    >
                      Court-Recognized Plain Language
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnalysisLens('csscpsg')}
                      className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 bg-white text-[#0A3161] ${
                        analysisLens === 'csscpsg'
                          ? 'border border-[#0A3161] font-bold'
                          : 'border border-transparent hover:border-[#0A3161]/40'
                      }`}
                    >
                      Parse-Syntax Grammar [0–9]
                    </button>
                  </div>
                </div>

                {/* Grammatical Role Filter (Adverb / Verb / Verb Compound / Preposition / Fact) */}
                <div className="flex items-center gap-1 p-1 bg-white border border-[#0A3161]/25 rounded-md overflow-x-auto">
                  {(
                    [
                      'All',
                      'Adverb',
                      'Verb',
                      'Verb Compound',
                      'Preposition',
                      'Fact / Noun',
                    ] as RoleFilter[]
                  ).map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setRoleHighlight(role)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 bg-white text-[#0A3161] ${
                        roleHighlight === role
                          ? 'border border-[#0A3161] font-bold'
                          : 'border border-transparent hover:border-[#0A3161]/40'
                      }`}
                    >
                      {role === 'Adverb'
                        ? 'Adverbs [1]'
                        : role === 'Verb'
                        ? 'Verbs [2/8]'
                        : role === 'Verb Compound'
                        ? 'Verb Compounds'
                        : role}
                    </button>
                  ))}
                </div>
              </div>

              {/* Split View: Contract Sentence & Token Map (Left 7 cols) + Inspector & Plain-Language Decoder (Right 5 cols) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Contract Canvas */}
                <div className="lg:col-span-7 bg-white border border-[#0A3161]/30 rounded-lg p-5 space-y-5">
                  <div className="flex items-center justify-between border-b border-[#0A3161]/15 pb-3">
                    <div>
                      <h2 className="text-sm font-bold text-[#0A3161] font-display">
                        Interactive Contract Syntax Map
                      </h2>
                      <p className="text-xs text-[#0A3161]/80 mt-0.5">
                        Click any sentence or individual word token to inspect its Adverb/Verb structure, courtroom meaning, and suggested redline.
                      </p>
                    </div>
                    <span className="text-xs font-mono text-[#0A3161] tabular-nums whitespace-nowrap">
                      {analysis.stats.totalSentences} Sentences · {analysis.stats.totalWords} Words
                    </span>
                  </div>

                  {isEditingText ? (
                    <div className="space-y-3">
                      <label className="block text-xs font-semibold text-[#0A3161]">
                        Direct Contract Editor (Changes parse immediately)
                      </label>
                      <textarea
                        value={activeContract.content}
                        onChange={(e) => handleUpdateContractContent(e.target.value)}
                        rows={16}
                        className="w-full p-3.5 text-sm font-mono text-[#0A3161] bg-white border border-[#0A3161]/40 rounded-md focus:outline-none focus:border-[#0A3161] leading-relaxed"
                        placeholder="Paste or type any contract clause to parse its syntax and plain-language meaning..."
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setIsEditingText(false)}
                          className="px-4 py-2 text-xs font-bold text-[#0A3161] bg-white border-2 border-[#0A3161] rounded-md hover:bg-[#0A3161]/5"
                        >
                          Done Editing — Return to Token Map
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {analysis.sentences.map((sent) => {
                        const isSelectedSent = sent.index === currentSentence?.index;
                        const hasAnyFlag = sent.flags.length > 0;

                        return (
                          <div
                            key={sent.index}
                            onClick={() => setSelectedSentenceIdx(sent.index)}
                            className={`p-4 bg-white rounded-md border transition-colors cursor-pointer space-y-3 ${
                              isSelectedSent
                                ? 'border-2 border-[#0A3161] ring-1 ring-[#0A3161]/40'
                                : 'border-[#0A3161]/25 hover:border-[#0A3161]'
                            }`}
                          >
                            {/* Sentence Metadata Header */}
                            <div className="flex items-center justify-between gap-2 text-xs text-[#0A3161]">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono font-bold text-[#0A3161] tabular-nums">
                                  Clause #{sent.index + 1}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#0A3161]/85">{sent.clauseHeader}</span>
                                {hasAnyFlag && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-bold text-[#0A3161] flex items-center gap-1">
                                      <AlertTriangle className="w-3.5 h-3.5" />
                                      {sent.flags.length}{' '}
                                      {sent.flags.length === 1 ? 'Syntax Flag' : 'Syntax Flags'}
                                    </span>
                                  </>
                                )}
                              </div>

                              {(analysisLens === 'dual' || analysisLens === 'csscpsg') && (
                                <span
                                  className="text-[11px] font-mono text-[#0A3161]/75 tabular-nums truncate max-w-[200px]"
                                  title={`CSSCPSG Sentence Formula: ${sent.syntaxFormula}`}
                                >
                                  Seq: {sent.syntaxFormula}
                                </span>
                              )}
                            </div>

                            {/* Interactive Word-by-Word Token Stream */}
                            <div className="flex flex-wrap gap-1.5 leading-relaxed">
                              {sent.tokens.map((tok) => {
                                const isSelectedTok = selectedToken?.id === tok.id;
                                const appearance = getTokenAppearance(tok);
                                return (
                                  <button
                                    key={tok.id}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedSentenceIdx(sent.index);
                                      setSelectedToken(tok);
                                    }}
                                    className={`px-1.5 py-0.5 rounded text-sm transition-all flex items-baseline gap-1 ${appearance} ${
                                      isSelectedTok ? 'ring-2 ring-[#0A3161]' : ''
                                    }`}
                                  >
                                    <span>{tok.raw}</span>
                                    {(analysisLens === 'dual' || analysisLens === 'csscpsg') &&
                                      tok.csscpsgCode !== '—' && (
                                        <sup className="text-[10px] font-mono opacity-85 tabular-nums">
                                          {tok.csscpsgCode}
                                        </sup>
                                      )}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Plain-Language Summary Line */}
                            {(analysisLens === 'dual' || analysisLens === 'standard') && (
                              <div className="pt-2 border-t border-[#0A3161]/15 text-xs text-[#0A3161]">
                                {sent.plainSummary}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Right Column: Context-Aware Word & Clause Inspector */}
                <div className="lg:col-span-5 space-y-5 sticky top-20">
                  {/* Word / Token Grammar & Courtroom Meaning Card */}
                  <div className="bg-white border border-[#0A3161]/30 rounded-lg p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#0A3161]/15 pb-3">
                      <h3 className="text-sm font-bold text-[#0A3161] font-display">
                        Word & Grammar Role Inspector
                      </h3>
                      <span className="text-xs font-mono text-[#0A3161]/80">
                        {selectedToken ? `Token: "${selectedToken.clean}"` : 'Click any word token'}
                      </span>
                    </div>

                    {selectedToken ? (
                      <div className="space-y-3 text-xs">
                        <div className="flex items-baseline justify-between gap-4">
                          <div>
                            <div className="text-[#0A3161]/80">Selected Word</div>
                            <div className="text-lg font-bold text-[#0A3161] font-mono">
                              {selectedToken.raw}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[#0A3161]/80">Grammatical Classification</div>
                            <div className="text-sm font-bold text-[#0A3161] font-mono">
                              {selectedToken.role} · Code [{selectedToken.csscpsgCode}]
                            </div>
                          </div>
                        </div>

                        {selectedToken.flagReason && (
                          <div className="p-3 bg-white border border-[#0A3161] rounded-md text-[#0A3161] space-y-1">
                            <div className="font-bold">Syntax & Ambiguity Diagnosis</div>
                            <p className="leading-relaxed text-[#0A3161]">{selectedToken.flagReason}</p>
                          </div>
                        )}

                        {selectedToken.glossaryMatch ? (
                          <div className="p-3.5 bg-white border border-[#0A3161]/30 rounded-md space-y-2.5">
                            <div className="font-bold text-[#0A3161] font-display">
                              Glossary Match: {selectedToken.glossaryMatch.term}
                            </div>
                            <div>
                              <span className="font-semibold text-[#0A3161]">Plain English: </span>
                              <span className="text-[#0A3161]">
                                {selectedToken.glossaryMatch.plainLanguage}
                              </span>
                            </div>
                            <div>
                              <span className="font-semibold text-[#0A3161]">
                                In State & Federal Court:{' '}
                              </span>
                              <span className="text-[#0A3161]">
                                {selectedToken.glossaryMatch.courtroomReality}
                              </span>
                            </div>
                            {(analysisLens === 'dual' || analysisLens === 'csscpsg') && (
                              <div>
                                <span className="font-semibold text-[#0A3161]">
                                  CSSCPSG Parse Note:{' '}
                                </span>
                                <span className="text-[#0A3161]/85">
                                  {selectedToken.glossaryMatch.csscpsgExplanation}
                                </span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-3 bg-white border border-[#0A3161]/25 rounded-md text-[#0A3161] leading-relaxed">
                            {selectedToken.role === 'Adverb' &&
                              'Adverb [Code 1]: Modifies a verb, adjective, or clause. In contract drafting, "-ly" adverbs ("promptly", "reasonably", "unconditionally") replace measurable deadlines or caps with subjective arguments.'}
                            {selectedToken.role === 'Verb' &&
                              'Action Verb [Code 2]: Expresses performance or obligation. Verify that an active party (e.g., "Provider" or "Customer") precedes the verb without an intervening softening adverb.'}
                            {selectedToken.role === 'Verb Compound' &&
                              'Verb Compound [Modal / Auxiliary + Participle]: Combines an auxiliary ("shall be", "is", "must be") with an action verb. Watch for passive voice constructions that hide who must perform the action.'}
                            {selectedToken.role === 'Future-Time / Modal' &&
                              'Modal Auxiliary [Code 9]: Projects legal duty ("shall", "must") or optional discretion ("may"). Never use "may" when an enforceable obligation is intended.'}
                            {selectedToken.role === 'Preposition' &&
                              'Preposition [Code 5]: Links nouns/facts in time, space, or condition (CSSCPSG ~5-6-7 prepositional phrase).'}
                            {selectedToken.role === 'Fact / Noun' &&
                              'Fact / Noun [Code 7]: Identifies a party, object, or defined legal concept. Capitalized terms should always be cross-checked against the contract’s Definitions section.'}
                            {selectedToken.role !== 'Adverb' &&
                              selectedToken.role !== 'Verb' &&
                              selectedToken.role !== 'Verb Compound' &&
                              selectedToken.role !== 'Future-Time / Modal' &&
                              selectedToken.role !== 'Preposition' &&
                              selectedToken.role !== 'Fact / Noun' &&
                              `Operates as a ${selectedToken.role} (CSSCPSG Code ${selectedToken.csscpsgCode}) within the clause structure.`}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-[#0A3161]/80 leading-relaxed">
                        Select any highlighted word token in the contract on the left to inspect whether it acts as an Adverb [1], Verb [2], Verb Compound, Preposition [5], or Fact [7], and view its courtroom meaning.
                      </p>
                    )}
                  </div>

                  {/* Selected Clause Structural Flags & One-Click Legal Corrections */}
                  {currentSentence && (
                    <div className="bg-white border border-[#0A3161]/30 rounded-lg p-5 space-y-4">
                      <div className="flex items-center justify-between border-b border-[#0A3161]/15 pb-3">
                        <h3 className="text-sm font-bold text-[#0A3161] font-display">
                          Clause #{currentSentence.index + 1} Diagnostics & Corrections
                        </h3>
                        <span className="text-xs font-mono text-[#0A3161] tabular-nums">
                          {currentSentence.flags.length} Found
                        </span>
                      </div>

                      {currentSentence.flags.length === 0 ? (
                        <div className="p-4 bg-white border border-[#0A3161]/30 rounded-md flex items-start gap-2.5 text-xs text-[#0A3161]">
                          <CheckCircle2 className="w-4 h-4 text-[#0A3161] shrink-0 mt-0.5" />
                          <div>
                            <div className="font-semibold">
                              No Structural or Ambiguity Flags Detected
                            </div>
                            <p className="mt-0.5 text-[#0A3161]/85">
                              This sentence uses clear actors, active verbs, and measurable terms without flagged adverb-verb distortions.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {currentSentence.flags.map((flag) => (
                            <div
                              key={flag.id}
                              className="p-4 bg-white border border-[#0A3161]/30 rounded-md space-y-3 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2 text-[#0A3161]">
                                <span className="font-bold text-[#0A3161]">
                                  {flag.category}
                                </span>
                                <span className="font-mono font-bold text-[#0A3161]">
                                  {flag.severity} Risk
                                </span>
                              </div>

                              <div className="p-2.5 bg-white border border-[#0A3161] rounded text-[#0A3161] font-mono text-xs font-semibold">
                                Flagged: "{flag.matchedText}"
                              </div>

                              {(analysisLens === 'dual' || analysisLens === 'standard') && (
                                <div className="space-y-1.5">
                                  <div>
                                    <span className="font-semibold text-[#0A3161]">
                                      What It Really Means:{' '}
                                    </span>
                                    <span className="text-[#0A3161]">
                                      {flag.plainEnglishMeaning}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="font-semibold text-[#0A3161]">
                                      Courtroom Impact:{' '}
                                    </span>
                                    <span className="text-[#0A3161]">
                                      {flag.courtInterpretation}
                                    </span>
                                  </div>
                                </div>
                              )}

                              {(analysisLens === 'dual' || analysisLens === 'csscpsg') && (
                                <div className="space-y-1 pt-1 border-t border-[#0A3161]/15">
                                  <div>
                                    <span className="font-semibold text-[#0A3161]">
                                      CSSCPSG Syntax Tag:{' '}
                                    </span>
                                    <span className="font-mono text-[#0A3161]">
                                      {flag.csscpsgTag}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="font-semibold text-[#0A3161]">
                                      Parse-Syntax Diagnosis:{' '}
                                    </span>
                                    <span className="text-[#0A3161]/85">
                                      {flag.csscpsgAnalysis}
                                    </span>
                                  </div>
                                </div>
                              )}

                              <div className="p-2.5 bg-white border border-[#0A3161]/35 rounded text-[#0A3161] space-y-1">
                                <div className="font-bold text-[#0A3161]">
                                  Suggested Unambiguous Legal Correction:
                                </div>
                                <div className="font-mono text-xs">
                                  "{flag.suggestedCorrection}"
                                </div>
                                <div className="text-[11px] text-[#0A3161]/85 pt-0.5">
                                  Why: {flag.correctionExplanation}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleApplySingleCorrection(flag)}
                                className="w-full py-2 px-3 bg-white text-[#0A3161] border-2 border-[#0A3161] font-bold rounded-md hover:bg-[#0A3161]/5 transition-colors flex items-center justify-center gap-1.5"
                              >
                                <span>Apply Correction to Contract</span>
                                <ArrowRight className="w-3.5 h-3.5 text-[#0A3161]" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Right Side: "Language (of law)" — United States Code (U.S.C.S.) Citations & CSSCPSG Definitions */}
                  <div className="bg-white border border-[#0A3161]/30 rounded-lg p-5 space-y-3.5">
                    <div className="flex items-center justify-between border-b border-[#0A3161]/15 pb-2.5">
                      <div>
                        <h3 className="text-sm font-bold text-[#0A3161] font-display">
                          Language (of law) — U.S.C.S. Legal Citations
                        </h3>
                        <p className="text-[11px] text-[#0A3161]/80">
                          United States Code sections paired with CSSCPSG definitions & courtroom standards
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveSection('reference')}
                        className="text-xs font-semibold text-[#0A3161] hover:underline whitespace-nowrap"
                      >
                        Expand All
                      </button>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      {LANGUAGE_OF_LAW_CITATIONS.slice(0, 4).map((cit) => (
                        <div
                          key={cit.codeCitation}
                          className="p-3 bg-white border border-[#0A3161]/25 rounded-md space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-[#0A3161]">
                              {cit.codeCitation}
                            </span>
                            <span className="text-[11px] text-[#0A3161]/80 truncate">
                              {cit.statutoryTitle}
                            </span>
                          </div>
                          <div className="font-mono text-[11px] font-semibold text-[#0A3161]">
                            {cit.csscpsgEquation}
                          </div>
                          <p className="text-[11px] text-[#0A3161]/85 leading-relaxed">
                            {analysisLens === 'standard'
                              ? cit.federalCourtReality
                              : cit.csscpsgInterpretation}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2: FULL CONTRACT RISK & REDLINE MATRIX */}
          {activeSection === 'risk' && activeContract && (
            <div className="space-y-6">
              <div className="bg-white border border-[#0A3161]/30 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-[#0A3161] font-display">
                    Contract Ambiguity, Syntax & Litigation Risk Matrix
                  </h2>
                  <p className="text-xs text-[#0A3161]/80 mt-0.5">
                    Review every flagged Adverb-Verb (1-2) modification, passive obligation trap, and one-sided litigation waiver across "{activeContract.title}".
                  </p>
                </div>

                {/* Severity Segmented Filter */}
                <div className="flex items-center gap-1 p-1 bg-white border border-[#0A3161]/25 rounded-md shrink-0">
                  {(['All', 'High', 'Medium', 'Low'] as const).map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverityFilter(sev)}
                      className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap bg-white text-[#0A3161] ${
                        severityFilter === sev
                          ? 'border border-[#0A3161] font-bold'
                          : 'border border-transparent hover:border-[#0A3161]/40'
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                </div>
              </div>

              {filteredFlags.length === 0 ? (
                <div className="bg-white border border-[#0A3161]/30 rounded-lg p-8 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-[#0A3161] mx-auto" />
                  <h3 className="text-sm font-bold text-[#0A3161] font-display">
                    Zero Syntax or Ambiguity Risks in Current Filter
                  </h3>
                  <p className="text-xs text-[#0A3161]/80 max-w-md mx-auto">
                    All flagged clauses have been resolved or no issues match the selected severity level.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredFlags.map((flag, idx) => (
                    <div
                      key={flag.id}
                      className="bg-white border border-[#0A3161]/30 rounded-lg p-5 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#0A3161]/15 pb-3">
                        <div className="flex items-center gap-2 text-xs text-[#0A3161] flex-wrap">
                          <span className="font-mono font-bold text-[#0A3161] tabular-nums">
                            Finding #{idx + 1}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#0A3161]">{flag.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{flag.clauseHeader}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[#0A3161]/80">{flag.csscpsgTag}</span>
                        </div>
                        <span className="text-xs font-mono font-bold text-[#0A3161] whitespace-nowrap">
                          {flag.severity} Severity
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="p-3.5 bg-white border border-[#0A3161] rounded-md space-y-1.5">
                          <div className="font-bold text-[#0A3161]">
                            Original Flagged Syntax
                          </div>
                          <div className="font-mono font-semibold text-[#0A3161]">
                            "{flag.matchedText}"
                          </div>
                          <div className="text-[#0A3161] pt-1">
                            <span className="font-semibold">Plain English Reality: </span>
                            {flag.plainEnglishMeaning}
                          </div>
                        </div>

                        <div className="p-3.5 bg-white border border-[#0A3161]/40 rounded-md space-y-1.5">
                          <div className="font-bold text-[#0A3161]">
                            Suggested Redline Correction
                          </div>
                          <div className="font-mono text-[#0A3161]">
                            "{flag.suggestedCorrection}"
                          </div>
                          <div className="text-[#0A3161] pt-1">
                            <span className="font-semibold">Legal Improvement: </span>
                            {flag.correctionExplanation}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-1 text-[#0A3161]/90">
                        <div>
                          <span className="font-semibold text-[#0A3161]">
                            State & Federal Court Analysis:{' '}
                          </span>
                          {flag.courtInterpretation}
                        </div>
                        <div>
                          <span className="font-semibold text-[#0A3161]">
                            CSSCPSG Structural Diagnosis:{' '}
                          </span>
                          {flag.csscpsgAnalysis}
                        </div>
                      </div>

                      <div className="flex justify-end gap-3 pt-2 border-t border-[#0A3161]/15">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSentenceIdx(flag.sentenceIndex);
                            setActiveSection('parser');
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-[#0A3161] bg-white border border-[#0A3161]/35 rounded-md hover:border-[#0A3161]"
                        >
                          Inspect in Sentence Map
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplySingleCorrection(flag)}
                          className="px-4 py-1.5 text-xs font-bold text-[#0A3161] bg-white border-2 border-[#0A3161] rounded-md hover:bg-[#0A3161]/5"
                        >
                          Apply Redline Correction
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* VIEW 3: CONTRACT LIFECYCLE MANAGEMENT (CLM) & VAULT */}
          {activeSection === 'lifecycle' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#0A3161]/30 rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-[#0A3161] font-display">
                    American Pro Se Builder Contract Lifecycle Vault
                  </h2>
                  <p className="text-xs text-[#0A3161]/80 mt-0.5">
                    Track drafting clarity, syntax risk density, and review deadlines across pre-signing drafts, active executed agreements, and litigation audits.
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-white border border-[#0A3161]/25 rounded-md overflow-x-auto">
                  {(
                    [
                      'All',
                      'Pre-Contract Draft',
                      'In Negotiation',
                      'Active / Executed',
                      'Litigation / Dispute Audit',
                    ] as const
                  ).map((stage) => (
                    <button
                      key={stage}
                      type="button"
                      onClick={() => setLifecycleFilter(stage)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 bg-white text-[#0A3161] ${
                        lifecycleFilter === stage
                          ? 'border border-[#0A3161] font-bold'
                          : 'border border-transparent hover:border-[#0A3161]/40'
                      }`}
                    >
                      {stage}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#0A3161]/30 rounded-lg overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#0A3161]/25 bg-white text-[#0A3161] font-semibold">
                      <th className="py-3 px-4">Contract Title & Counterparty</th>
                      <th className="py-3 px-4">Lifecycle Stage</th>
                      <th className="py-3 px-4">Jurisdiction</th>
                      <th className="py-3 px-4 text-right">Clarity Index</th>
                      <th className="py-3 px-4 text-right">Syntax Flags</th>
                      <th className="py-3 px-4 text-right">Adverbs / Verbs</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0A3161]/15">
                    {filteredContracts.map((doc) => {
                      const docAnalysis = analyzeContractText(doc.content);
                      return (
                        <tr key={doc.id} className="bg-white">
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-[#0A3161]">{doc.title}</div>
                            <div className="text-[#0A3161]/80 mt-0.5">
                              {doc.counterparty} · Review Due {doc.reviewDeadline}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <select
                              value={doc.stage}
                              onChange={(e) =>
                                handleStageChange(doc.id, e.target.value as LifecycleStage)
                              }
                              aria-label={`Lifecycle stage for ${doc.title}`}
                              className="px-2 py-1 text-xs bg-white border border-[#0A3161]/35 rounded text-[#0A3161] font-medium"
                            >
                              <option value="Pre-Contract Draft">Pre-Contract Draft</option>
                              <option value="In Negotiation">In Negotiation</option>
                              <option value="Active / Executed">Active / Executed</option>
                              <option value="Renewal & Amendment">Renewal & Amendment</option>
                              <option value="Litigation / Dispute Audit">
                                Litigation / Dispute Audit
                              </option>
                            </select>
                          </td>
                          <td className="py-3.5 px-4 text-[#0A3161]/85">{doc.jurisdiction}</td>
                          <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-[#0A3161]">
                            {docAnalysis.stats.clarityScore}/100
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#0A3161] font-semibold">
                            {docAnalysis.flags.length} ({docAnalysis.stats.highRiskCount} High)
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#0A3161]/85">
                            {docAnalysis.stats.adverbCount} Adv · {docAnalysis.stats.verbCount} Verb
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveContractId(doc.id);
                                setSelectedSentenceIdx(0);
                                setActiveSection('parser');
                              }}
                              className="px-3 py-1.5 text-xs font-bold text-[#0A3161] bg-white border border-[#0A3161] hover:bg-[#0A3161]/5 rounded transition-colors whitespace-nowrap"
                            >
                              Open in Parser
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

          {/* VIEW 4: STATE & FEDERAL COURTROOM PLAIN-LANGUAGE GLOSSARY */}
          {activeSection === 'glossary' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#0A3161]/30 rounded-lg p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-bold text-[#0A3161] font-display">
                      State & Federal Courtroom Terminology & Grammar Decoder
                    </h2>
                    <p className="text-xs text-[#0A3161]/80 mt-0.5">
                      Understand what dense legal terms actually mean in plain English, how judges and litigators use them in court, and whether a term functions as an Adverb, Verb, Verb Compound, Preposition, or Fact.
                    </p>
                  </div>

                  {/* Search Input */}
                  <div className="relative w-full md:w-72 shrink-0">
                    <Search className="w-4 h-4 text-[#0A3161] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={glossarySearch}
                      onChange={(e) => setGlossarySearch(e.target.value)}
                      placeholder="Search term (e.g. indemnify, prima facie)..."
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-[#0A3161]/35 rounded-md text-[#0A3161] focus:outline-none focus:border-[#0A3161]"
                    />
                  </div>
                </div>

                {/* Grammatical Role Filter Bar */}
                <div className="flex items-center gap-1 p-1 bg-white border border-[#0A3161]/25 rounded-md overflow-x-auto">
                  {[
                    'All',
                    'Verb Compound',
                    'Adverb',
                    'Preposition',
                    'Fact / Noun',
                    'Adjective / Modifier',
                    'Latin Maxim / Phrase',
                  ].map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setGlossaryRoleFilter(role)}
                      className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 bg-white text-[#0A3161] ${
                        glossaryRoleFilter === role
                          ? 'border border-[#0A3161] font-bold'
                          : 'border border-transparent hover:border-[#0A3161]/40'
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredGlossary.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white border border-[#0A3161]/30 rounded-lg p-5 space-y-3.5 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#0A3161]/80 border-b border-[#0A3161]/15 pb-2">
                        <span className="font-semibold text-[#0A3161]">{item.grammaticalRole}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[#0A3161]">{item.csscpsgCode}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-[#0A3161]">
                          {item.contractRiskLevel} Risk
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-[#0A3161] font-display">
                        {item.term}
                      </h3>

                      <div className="space-y-2 text-xs leading-relaxed">
                        <div>
                          <span className="font-semibold text-[#0A3161]">
                            What It Means in Plain English:{' '}
                          </span>
                          <span className="text-[#0A3161]">{item.plainLanguage}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-[#0A3161]">
                            What It Means in State & Federal Court:{' '}
                          </span>
                          <span className="text-[#0A3161]">{item.courtroomReality}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-[#0A3161]">
                            CSSCPSG Syntax Breakdown:{' '}
                          </span>
                          <span className="text-[#0A3161]/85">{item.csscpsgExplanation}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#0A3161]/15 space-y-2 text-xs">
                      <div className="text-[#0A3161]/80 font-mono text-[11px]">
                        Typical Clause: "{item.exampleInContext}"
                      </div>
                      <div className="p-2.5 bg-white border border-[#0A3161]/35 rounded text-[#0A3161]">
                        <span className="font-semibold">Clearer Drafting Alternative: </span>"
                        {item.clearAlternative}"
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 5: CSSCPSG PARSE-SYNTAX [0–9] CHARTER & "LANGUAGE (OF LAW)" U.S.C.S. CITATIONS */}
          {activeSection === 'reference' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#0A3161]/30 rounded-lg p-5 space-y-2">
                <h2 className="text-base font-bold text-[#0A3161] font-display">
                  C.-S.-S.-C.-P.-S.-G. Reference Charter: Numbered Parts of Speech [0–9] & "Language (of law)" U.S.C.S. Citations
                </h2>
                <p className="text-xs text-[#0A3161]/85 leading-relaxed max-w-4xl">
                  On the left are the 10 numbered grammatical codes (<span className="font-mono font-semibold">0 = CONJUNCTION</span> through <span className="font-mono font-semibold">9 = FUTURE-TIME</span>) used to assign numbers to every word in a sentence via prepositional phrases (<span className="font-mono">~5-6-7</span>), hyphens (<span className="font-mono">-</span>), and colons (<span className="font-mono">:</span>). On the right is the <span className="font-semibold">"Language (of law)"</span> schedule mapping United States Code citations (<span className="font-mono">Title-42: USCS-1983</span>, <span className="font-mono">Title-18: USCS-242</span>, etc.) alongside both CSSCPSG definitions (e.g., <span className="font-mono">"Coloring of the Laws = Ailing"</span>) and recognized federal courtroom interpretations.
                </p>
              </div>

              {/* Split Charter View: Left Side Numbered Parts of Speech [0-9] + Right Side "Language (of law)" U.S.C.S. Citations */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 7 Cols: Numbered Parts of Speech (0 through 9) */}
                <div className="lg:col-span-7 bg-white border border-[#0A3161]/30 rounded-lg overflow-x-auto">
                  <div className="p-4 border-b border-[#0A3161]/20">
                    <h3 className="text-sm font-bold text-[#0A3161] font-display">
                      Numbered Parts of Speech [0 through 9] — Fact vs. Adverb-Verb Fiction
                    </h3>
                  </div>
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#0A3161]/25 bg-white text-[#0A3161] font-semibold">
                        <th className="py-3 px-4">Code & Classification</th>
                        <th className="py-3 px-4">Contract Examples</th>
                        <th className="py-3 px-4">CSSCPSG Structural Rule</th>
                        <th className="py-3 px-4">State & Federal Court Rule</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#0A3161]/15">
                      {CSSCPSG_CODE_REFERENCE.map((row) => (
                        <tr key={row.code} className="bg-white">
                          <td className="py-3.5 px-4 font-mono font-bold text-[#0A3161] whitespace-nowrap tabular-nums">
                            {row.label}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[#0A3161]/85">{row.words}</td>
                          <td className="py-3.5 px-4 text-[#0A3161] leading-relaxed">
                            {row.csscpsgRule}
                          </td>
                          <td className="py-3.5 px-4 text-[#0A3161] leading-relaxed">
                            {row.standardCourtRule}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Right 5 Cols: "Language (of law)" — U.S.C.S. Legal Citations & Definitions */}
                <div className="lg:col-span-5 bg-white border border-[#0A3161]/30 rounded-lg p-5 space-y-4">
                  <div className="border-b border-[#0A3161]/20 pb-3">
                    <h3 className="text-sm font-bold text-[#0A3161] font-display">
                      Language (of law) — United States Code Citations
                    </h3>
                    <p className="text-xs text-[#0A3161]/80 mt-0.5">
                      U.S.C.S. sections paired with CSSCPSG equations (e.g., "Coloring of the Laws = Ailing") and federal courtroom definitions.
                    </p>
                  </div>

                  <div className="space-y-3.5 text-xs">
                    {LANGUAGE_OF_LAW_CITATIONS.map((cit) => (
                      <div
                        key={cit.codeCitation}
                        className="p-3.5 bg-white border border-[#0A3161]/30 rounded-md space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-[#0A3161]/15 pb-1.5">
                          <span className="font-mono font-bold text-sm text-[#0A3161]">
                            {cit.codeCitation}
                          </span>
                          <span className="font-semibold text-[#0A3161] text-right">
                            {cit.statutoryTitle}
                          </span>
                        </div>
                        <div className="font-mono font-bold text-[#0A3161] pt-0.5">
                          {cit.csscpsgEquation}
                        </div>
                        <div>
                          <span className="font-semibold text-[#0A3161]">CSSCPSG Syntax Note: </span>
                          <span className="text-[#0A3161]/90">{cit.csscpsgInterpretation}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-[#0A3161]">
                            Federal & State Court Standard:{' '}
                          </span>
                          <span className="text-[#0A3161]/90">{cit.federalCourtReality}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 6: COMMERCIAL LICENSING, HOLIDAY CHECKOUT, SECURITY & SDTPRESENTS.ORG POLICIES */}
          {activeSection === 'checkout' && (
            <CheckoutAndSecurityView
              user={user}
              authToken={authToken}
              onSignInRequest={handleSignIn}
              onStatusMessage={showTemporaryStatus}
              onOpenPolicyModal={(policyId) => setPolicyModalId(policyId)}
            />
          )}
        </main>
      </div>

      {/* Modal: Import File or Create Custom Contract */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-[#0A3161]/50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-[#0A3161] rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-xl text-[#0A3161]">
            <div className="flex items-center justify-between border-b border-[#0A3161]/20 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#0A3161] font-display">
                  Load or Draft Contract in American Pro Se Builder
                </h2>
                <p className="text-xs text-[#0A3161]/80">
                  Upload a PDF, Word doc, text file, or image—or paste clauses below. All extraction runs locally in your browser.
                </p>
              </div>
              <button
                type="button"
                disabled={isExtractingFile}
                onClick={handleCloseNewModal}
                className="text-xs font-semibold text-[#0A3161] hover:underline disabled:opacity-40 whitespace-nowrap"
              >
                Close
              </button>
            </div>

            {/* Option A: Multi-Format Local File Import (Drag-and-Drop or Browse) */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!isExtractingFile) setIsDragActive(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragActive(false);
              }}
              onDrop={handleFileDrop}
              className={`p-4 bg-white rounded-md border-2 border-dashed transition-colors space-y-3 ${
                isDragActive ? 'border-[#0A3161] bg-[#0A3161]/[0.03]' : 'border-[#0A3161]/35'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#0A3161] flex items-center gap-1.5">
                    {isExtractingFile ? (
                      <Loader2 className="w-4 h-4 text-[#0A3161] animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4 text-[#0A3161]" />
                    )}
                    <span>Drop or Import Contract Files (Single or Multiple)</span>
                  </div>
                  <p className="text-[11px] text-[#0A3161]/80 leading-relaxed">
                    Supports <span className="font-mono font-semibold">PDF</span> (text &amp; scanned OCR),{' '}
                    <span className="font-mono font-semibold">Word (.docx, .doc)</span>,{' '}
                    <span className="font-mono font-semibold">Text (.txt, .md, .rtf, .csv)</span>, and{' '}
                    <span className="font-mono font-semibold">Images (.jpeg, .jpg, .png, .webp, .tiff)</span> · Max 25 MB each.
                  </p>
                </div>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={SUPPORTED_FILE_ACCEPT}
                    onChange={handleFileUpload}
                    disabled={isExtractingFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isExtractingFile}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 text-xs font-bold text-[#0A3161] bg-white border-2 border-[#0A3161] rounded-md hover:bg-[#0A3161]/5 disabled:opacity-50 whitespace-nowrap"
                  >
                    {isExtractingFile ? 'Extracting…' : 'Choose Files'}
                  </button>
                </div>
              </div>

              {uploadStatus && (
                <div className="flex items-center gap-2 text-[11px] font-medium text-[#0A3161] border-t border-[#0A3161]/15 pt-2.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>{uploadStatus}</span>
                </div>
              )}

              {uploadError && (
                <div className="flex items-start gap-2 text-[11px] font-medium text-[#B31942] border-t border-[#B31942]/25 pt-2.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{uploadError}</span>
                </div>
              )}

              {batchResults.length > 0 && !isExtractingFile && (
                <div className="border-t border-[#0A3161]/15 pt-2.5 space-y-1.5">
                  <div className="text-[11px] font-bold text-[#0A3161]">
                    Batch Import Summary
                  </div>
                  <ul className="space-y-1 max-h-36 overflow-y-auto pr-1">
                    {batchResults.map((res, idx) => (
                      <li
                        key={`${res.fileName}-${idx}`}
                        className={`text-[11px] flex items-start gap-1.5 leading-snug ${
                          res.status === 'ok' ? 'text-[#0A3161]' : 'text-[#B31942]'
                        }`}
                      >
                        {res.status === 'ok' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        )}
                        <span className="break-words">
                          <span className="font-mono font-semibold">[{res.kind}]</span>{' '}
                          <span className="font-semibold">{res.fileName}</span> — {res.detail}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {batchResults.some((r) => r.status === 'ok') && (
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={handleCloseNewModal}
                        className="px-3 py-1 text-[11px] font-bold text-[#0A3161] bg-white border border-[#0A3161] rounded hover:bg-[#0A3161]/5"
                      >
                        View Imported Contracts
                      </button>
                    </div>
                  )}
                </div>
              )}

              {extractedMeta && !isExtractingFile && (
                <div className="border-t border-[#0A3161]/15 pt-2.5 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#0A3161]">
                    <div className="flex items-start gap-1.5 min-w-0">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#0A3161]" />
                      <span className="break-words">
                        Extracted{' '}
                        <span className="font-mono tabular-nums font-semibold">
                          {newContent.length.toLocaleString()}
                        </span>{' '}
                        characters from <span className="font-semibold">{extractedMeta.fileName}</span>{' '}
                        ({extractedMeta.method}
                        {extractedMeta.pageCount
                          ? ` · ${extractedMeta.pageCount} ${extractedMeta.pageCount === 1 ? 'page' : 'pages'}`
                          : ''}
                        ).
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenExtractedImmediately}
                      className="px-2.5 py-1 text-[11px] font-bold text-[#0A3161] bg-white border border-[#0A3161] rounded hover:bg-[#0A3161]/5 whitespace-nowrap shrink-0"
                    >
                      Open in Parser Now
                    </button>
                  </div>
                  {extractedMeta.warning && (
                    <p className="text-[11px] text-[#B31942] pl-5 leading-snug">
                      Note: {extractedMeta.warning}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Option B: Paste Custom Contract Draft or Review Extracted Text */}
            <form onSubmit={handleCreateCustomContract} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0A3161] mb-1">Contract Title</label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g., Vendor Supply & Indemnity Agreement"
                    className="w-full px-3 py-2 bg-white border border-[#0A3161]/35 rounded-md text-[#0A3161] focus:outline-none focus:border-[#0A3161]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0A3161] mb-1">Counterparty</label>
                  <input
                    type="text"
                    value={newCounterparty}
                    onChange={(e) => setNewCounterparty(e.target.value)}
                    placeholder="e.g., Apex Holdings Corp."
                    className="w-full px-3 py-2 bg-white border border-[#0A3161]/35 rounded-md text-[#0A3161] focus:outline-none focus:border-[#0A3161]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0A3161] mb-1">Lifecycle Stage</label>
                  <select
                    value={newStage}
                    onChange={(e) => setNewStage(e.target.value as LifecycleStage)}
                    className="w-full px-3 py-2 bg-white border border-[#0A3161]/35 rounded-md text-[#0A3161] focus:outline-none focus:border-[#0A3161]"
                  >
                    <option value="Pre-Contract Draft">Pre-Contract Draft</option>
                    <option value="In Negotiation">In Negotiation</option>
                    <option value="Active / Executed">Active / Executed</option>
                    <option value="Renewal & Amendment">Renewal & Amendment</option>
                    <option value="Litigation / Dispute Audit">Litigation / Dispute Audit</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#0A3161] mb-1">
                    Governing Court / Jurisdiction
                  </label>
                  <input
                    type="text"
                    value={newJurisdiction}
                    onChange={(e) => setNewJurisdiction(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#0A3161]/35 rounded-md text-[#0A3161] focus:outline-none focus:border-[#0A3161]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-[#0A3161]">
                    Contract Clauses to Parse &amp; Validate
                  </label>
                  {newContent.trim() && (
                    <span className="text-[11px] font-mono tabular-nums text-[#0A3161]/75">
                      {newContent.trim().split(/\s+/).length.toLocaleString()} words
                    </span>
                  )}
                </div>
                <textarea
                  required
                  rows={6}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Upload a file above or paste contract sections here (e.g. 'Contractor may reasonably endeavor to promptly deliver the Deliverables...')"
                  className="w-full p-3 font-mono bg-white border border-[#0A3161]/35 rounded-md text-[#0A3161] focus:outline-none focus:border-[#0A3161]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isExtractingFile}
                  onClick={handleCloseNewModal}
                  className="px-4 py-2 text-xs font-medium text-[#0A3161] bg-white border border-[#0A3161]/35 rounded-md hover:border-[#0A3161] disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isExtractingFile}
                  className="px-4 py-2 text-xs font-bold text-[#0A3161] bg-white border-2 border-[#0A3161] rounded-md hover:bg-[#0A3161]/5 disabled:opacity-40"
                >
                  Parse &amp; Save Contract
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: SDTPresents.org Official Policy, Terms, Privacy & Henry Late Payment Viewer */}
      {activeModalPolicy && (
        <div className="fixed inset-0 z-50 bg-[#0A3161]/50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-[#0A3161] rounded-lg max-w-3xl w-full p-6 space-y-5 shadow-xl max-h-[85vh] flex flex-col text-[#0A3161]">
            <div className="flex items-start justify-between gap-4 border-b border-[#0A3161]/20 pb-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-[#0A3161]/80 flex-wrap">
                  <span className="font-semibold text-[#0A3161]">SDTPresents.org Official Policy</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeModalPolicy.governingEntity}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">Eff. {activeModalPolicy.effectiveDate}</span>
                </div>
                <h2 className="text-lg font-bold text-[#0A3161] font-display">
                  {activeModalPolicy.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPolicyModalId(null)}
                className="px-3 py-1 text-xs font-semibold text-[#0A3161] bg-white border border-[#0A3161]/35 rounded hover:border-[#0A3161]"
              >
                Close
              </button>
            </div>

            {/* Policy Switcher Bar inside Modal */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {SDT_PRESENTS_POLICIES.map((pol) => (
                <button
                  key={pol.id}
                  type="button"
                  onClick={() => setPolicyModalId(pol.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 bg-white text-[#0A3161] ${
                    pol.id === activeModalPolicy.id
                      ? 'border-2 border-[#0A3161] font-bold'
                      : 'border border-[#0A3161]/25 hover:border-[#0A3161]'
                  }`}
                >
                  {pol.shortTitle}
                </button>
              ))}
            </div>

            {/* Canonical URL Bar */}
            <div className="p-3 bg-white border border-[#0A3161]/25 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="font-mono text-[#0A3161] break-all">
                Canonical URL: {activeModalPolicy.canonicalUrl}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.clipboard) {
                      void navigator.clipboard.writeText(activeModalPolicy.canonicalUrl);
                    }
                    showTemporaryStatus(`Copied URL: ${activeModalPolicy.canonicalUrl}`);
                  }}
                  className="text-xs font-semibold text-[#0A3161] hover:underline inline-flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy URL
                </button>
                <a
                  href={activeModalPolicy.canonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#0A3161] hover:underline inline-flex items-center gap-1"
                >
                  <span>Open sdtpresents.org</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Clauses Content */}
            <div className="overflow-y-auto space-y-3 pr-1 text-xs">
              <p className="text-[#0A3161] leading-relaxed font-medium">
                {activeModalPolicy.summary}
              </p>
              {activeModalPolicy.clauses.map((c, idx) => (
                <div
                  key={idx}
                  className="p-4 bg-white border border-[#0A3161]/25 rounded-md space-y-1.5"
                >
                  <div className="font-bold text-[#0A3161] font-display">{c.heading}</div>
                  <p className="text-[#0A3161]/90 leading-relaxed">{c.body}</p>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#0A3161]/15 text-xs">
              <span className="text-[#0A3161]/80">
                Administered by SDTPresents.org · Office of Henry
              </span>
              <button
                type="button"
                onClick={() => setPolicyModalId(null)}
                className="px-4 py-2 text-xs font-bold text-[#0A3161] bg-white border-2 border-[#0A3161] rounded-md hover:bg-[#0A3161]/5"
              >
                Acknowledge & Return
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Footer — Pure White Background with Red Letters (#B31942) */}
      <footer className="mt-auto border-t border-[#B31942]/40 bg-white px-6 py-4 text-xs text-[#B31942] font-medium flex flex-col lg:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap justify-center lg:justify-start text-[#B31942]">
          <FileText className="w-3.5 h-3.5 text-[#B31942]" />
          <span className="font-display font-bold text-[#B31942]">American Pro Se Builder</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#B31942]">
            SDTPresents.org Constitutional & Contract Parse-Syntax Workbench
          </span>
        </div>
        <div className="flex items-center gap-3 flex-wrap justify-center text-[#B31942]">
          <button
            type="button"
            onClick={() => setPolicyModalId('terms-and-conditions')}
            className="text-[#B31942] hover:underline whitespace-nowrap"
          >
            Terms & Conditions (sdtpresents.org)
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setPolicyModalId('privacy-policy')}
            className="text-[#B31942] hover:underline whitespace-nowrap"
          >
            Privacy Policy
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setPolicyModalId('late-payment-policy')}
            className="text-[#B31942] font-bold hover:underline whitespace-nowrap"
          >
            Late Payments & Henry Policy
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setPolicyModalId('legal-disclaimer')}
            className="text-[#B31942] hover:underline whitespace-nowrap"
          >
            Legal Disclaimer
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setActiveSection('checkout')}
            className="text-[#B31942] hover:underline flex items-center gap-1 whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#B31942]" />
            Plans & Policies
          </button>
        </div>
      </footer>
    </div>
  );
}
