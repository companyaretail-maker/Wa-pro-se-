import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  Plus,
  ChevronDown,
  Wand2,
  FileEdit,
  Mic,
  MicOff,
  ArrowRight,
  Search,
  FileSearch,
  PenTool,
  MoreVertical,
  Circle,
  Loader2,
  Copy,
  Check,
  Trash2,
  BookOpen,
  Gavel,
  ArrowLeft,
  Paperclip,
  X,
  Globe,
  ExternalLink,
  Briefcase,
  Sparkles,
} from 'lucide-react';
import {
  UnifiedWorkspaceState,
  WorkSubView,
  WorkConversation,
  WorkEditorDoc,
  DocketEntry,
  LEGAL_LIBRARY_ITEMS,
  LibraryClauseItem,
  ClioMatter,
} from '../types/workspaceState';
import { JURISDICTIONS, JurisdictionRecord } from '../data/jurisdictionsData';
import { DocumentProStudio } from './DocumentProStudio';
import { buildBlankCaptionTemplate } from '../utils/documentStudioUtils';

interface WorkWorkspaceViewProps {
  activeSubView: WorkSubView;
  onChangeSubView: (sub: WorkSubView) => void;
  workspace: UnifiedWorkspaceState;
  onUpdateWorkspace: (next: UnifiedWorkspaceState) => void;
  matters: ClioMatter[];
  activeJurisdiction: JurisdictionRecord;
  onSelectJurisdiction: (jurisdiction: JurisdictionRecord) => void;
  onOpenForms: (templateId?: string) => void;
  onOpenCourtTools: () => void;
  onOpenAppeals: () => void;
  activeEditorDocId?: string;
  hasPurchased?: boolean;
  onNotify: (msg: string) => void;
}

const SKILLS_LIST = [
  { id: 'WA Pleading Drafter (GR 14)', desc: 'Drafts GR 14 / RCW 9A.72.085 Washington court pleadings' },
  { id: 'Document & Pleading Analysis', desc: 'Reviews uploaded PDFs, agreements & opposing filings' },
  { id: 'Jurisdiction & CR 12(b) Auditor', desc: 'Checks subject matter, personal service & venue defects' },
  { id: 'RAP / RALJ Appellate Analyst', desc: 'Evaluates 30-day appeal deadlines & record preservation' },
  { id: 'Contract & Commercial Review', desc: 'Delaware governing law, UCC-1 & receivable terms review' },
  { id: 'RCW 42.56 PRA & Judicial Oath', desc: 'Statutory public records & WA Const. Art. IV § 28 checks' },
];

const RESEARCH_PRESETS = [
  {
    label: 'Case Law & RCW Statutory Research',
    prompt: 'Research applicable Washington Revised Code (RCW) statutes, court rules, and controlling appellate precedent for: ',
  },
  {
    label: 'Verify Jurisdiction & Venue Rules',
    prompt: 'Verify subject matter jurisdiction limits, monetary caps, and local venue rules (KCLR/PCLR/CR 12(b)) for: ',
  },
  {
    label: 'RAP / RALJ Appellate Standards of Review',
    prompt: 'Explain the Washington appellate standard of review and 30-day jurisdictional preservation rules (RAP 5.2 / RALJ 2.4) for: ',
  },
  {
    label: 'Delaware Commercial & UCC-1 Authority',
    prompt: 'Research Delaware governing law (6 Del. C. Art. 9 / UCC-1 perfection) and commercial default notice requirements for: ',
  },
];

const ANALYZE_PRESETS = [
  {
    label: 'Analyze Uploaded PDF / Agreement',
    prompt: 'Analyze the attached document for legal risks, key dates, missing signatures, governing law, and procedural defects.',
  },
  {
    label: 'Audit Pleading for CR 12(b) Defects',
    prompt: "Audit the opposing party's pleading for subject matter jurisdiction defects (CR 12(b)(1)), defective CR 4 service, or failure to state a claim.",
  },
  {
    label: 'Extract Statutory Dates & CR 6 Deadlines',
    prompt: 'Extract every deadline, notice period, and statutory response window under CR 6, RAP 5.2, or FRCP 6 from this matter.',
  },
];

const DRAFT_PRESETS = [
  {
    label: 'Draft GR 14 Motion & Declaration',
    prompt: 'Draft a complete Washington GR 14 formatted motion and RCW 9A.72.085 sworn declaration for: ',
  },
  {
    label: 'Draft Notice of Appeal (RAP 5.2 / RALJ 2.4)',
    prompt: 'Draft a formal Washington Notice of Appeal with assignments of error and verbatim transcript demand for: ',
  },
  {
    label: 'Draft RCW 42.56 Public Records & Oath Demand',
    prompt: 'Draft a clean statutory RCW 42.56 Public Records Act request for certified judicial oath and bond records for: ',
  },
  {
    label: 'Draft Commercial Notice & UCC-1 Reservation',
    prompt: 'Draft a Delaware-governed commercial notice of default and UCC-1 collateral reservation letter for: ',
  },
];

export const WorkWorkspaceView: React.FC<WorkWorkspaceViewProps> = ({
  activeSubView,
  onChangeSubView,
  workspace,
  onUpdateWorkspace,
  matters,
  activeJurisdiction,
  onSelectJurisdiction,
  onOpenForms,
  onOpenCourtTools,
  onOpenAppeals,
  activeEditorDocId,
  onNotify,
}) => {
  // Work AI Hub State
  const [selectedMatterId, setSelectedMatterId] = useState<string>('');
  const [promptInput, setPromptInput] = useState<string>('');
  const [selectedSkill, setSelectedSkill] = useState<string>(SKILLS_LIST[0].id);
  const [skillsOpen, setSkillsOpen] = useState<boolean>(false);
  const [jurisdictionPickerOpen, setJurisdictionPickerOpen] = useState<boolean>(false);
  const [openWorkflowMenu, setOpenWorkflowMenu] = useState<'research' | 'analyze' | 'draft' | 'more' | null>(null);
  const [attachedFile, setAttachedFile] = useState<{ name: string; content: string } | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Editor State
  const [selectedDocId, setSelectedDocId] = useState<string>(activeEditorDocId || workspace.editorDocs[0]?.id || '');

  useEffect(() => {
    if (activeEditorDocId) {
      setSelectedDocId(activeEditorDocId);
    }
  }, [activeEditorDocId]);

  // Docket State
  const [docketSearch, setDocketSearch] = useState<string>('');
  const [showNewDocketForm, setShowNewDocketForm] = useState<boolean>(false);
  const [newDocketDesc, setNewDocketDesc] = useState<string>('');
  const [newDocketRule, setNewDocketRule] = useState<string>('CR 7 / KCLR 7');
  const [newDocketFiledBy, setNewDocketFiledBy] = useState<string>('Pro Se Litigant');
  const [newDocketMatterId, setNewDocketMatterId] = useState<string>(matters[0]?.id || '');

  // Library State
  const [librarySearch, setLibrarySearch] = useState<string>('');
  const [libraryCategory, setLibraryCategory] = useState<string>('All');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const activeConversation = useMemo(
    () => workspace.conversations.find((c) => c.id === activeConversationId) || null,
    [workspace.conversations, activeConversationId]
  );

  const activeDoc = useMemo(
    () => workspace.editorDocs.find((d) => d.id === selectedDocId) || workspace.editorDocs[0] || null,
    [workspace.editorDocs, selectedDocId]
  );

  const selectedMatter = useMemo(
    () => matters.find((m) => m.id === selectedMatterId) || null,
    [matters, selectedMatterId]
  );

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    let excerpt = `[Attached document: ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)]`;
    if (file.type.startsWith('text/') || file.name.endsWith('.txt') || file.name.endsWith('.md') || file.name.endsWith('.csv')) {
      try {
        const text = await file.text();
        excerpt = text.slice(0, 6000);
      } catch {
        // fallback
      }
    }
    setAttachedFile({ name: file.name, content: excerpt });
    onNotify(`Attached ${file.name} to Work prompt`);
    e.target.value = '';
  };

  const handleToggleMic = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result || '').split(',')[1];
          if (!base64) return;
          try {
            const res = await fetch('/api/gemini/transcribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ audioBase64: base64, mimeType: 'audio/webm' }),
            });
            const data = await res.json();
            if (data.text) {
              setPromptInput((prev) => (prev ? `${prev} ${data.text}` : data.text));
              onNotify('Voice dictation transcribed');
            }
          } catch {
            onNotify('Voice transcription unavailable right now');
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      onNotify('Microphone permission is required for voice dictation');
    }
  };

  const handleEnhancePrompt = () => {
    const base = promptInput.trim();
    const matterCtx = selectedMatter ? ` for matter ${selectedMatter.matterNumber} (${selectedMatter.title})` : '';
    if (!base) {
      setPromptInput(
        `Draft a ${activeJurisdiction.shortName} (${activeJurisdiction.localRulesCode}) court-ready motion${matterCtx} using ${selectedSkill}, citing controlling statutes, filing deadlines, and verification blocks.`
      );
      onNotify('Generated structured legal prompt');
      return;
    }
    setPromptInput(
      `${base}\n\nRequirements: Apply ${activeJurisdiction.name} (${activeJurisdiction.localRulesCode}) procedural rules${matterCtx}; structure with numbered legal authority, deadline checkpoints, and court-ready formatting.`
    );
    onNotify('Enhanced prompt with jurisdiction & procedural structure');
  };

  const handleSubmitPrompt = async (overridePrompt?: string) => {
    const text = (overridePrompt ?? promptInput).trim();
    if (!text || isSending) return;

    setIsSending(true);
    setOpenWorkflowMenu(null);
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const today = new Date().toISOString().split('T')[0];

    const userMsg = {
      id: `m-${Date.now()}`,
      role: 'user' as const,
      content: text,
      timestamp: nowTime,
      skillUsed: selectedSkill,
      jurisdictionUsed: activeJurisdiction.shortName,
      attachmentName: attachedFile?.name,
    };

    let targetConvId = activeConversationId;
    let updatedConvs = [...workspace.conversations];

    if (!targetConvId) {
      const newTitle = attachedFile?.name || (text.length > 52 ? `${text.slice(0, 52)}...` : text);
      const newConv: WorkConversation = {
        id: `conv-${Date.now()}`,
        title: newTitle,
        matterId: selectedMatter?.id || '',
        matterLabel: selectedMatter ? `${selectedMatter.matterNumber} · ${selectedMatter.title}` : 'No matter assigned',
        jurisdictionId: activeJurisdiction.id,
        skill: selectedSkill,
        updatedAt: today,
        attachmentName: attachedFile?.name,
        attachmentExcerpt: attachedFile?.content,
        messages: [userMsg],
      };
      targetConvId = newConv.id;
      updatedConvs = [newConv, ...updatedConvs];
      setActiveConversationId(newConv.id);
    } else {
      updatedConvs = updatedConvs.map((c) =>
        c.id === targetConvId ? { ...c, updatedAt: today, messages: [...c.messages, userMsg] } : c
      );
    }

    onUpdateWorkspace({ ...workspace, conversations: updatedConvs });
    setPromptInput('');
    const currentAttachment = attachedFile;
    setAttachedFile(null);

    try {
      const convForHistory = updatedConvs.find((c) => c.id === targetConvId);
      const contextPrefix = [
        `Active Jurisdiction: ${activeJurisdiction.name} (${activeJurisdiction.localRulesCode}, ${activeJurisdiction.courtLevel}).`,
        `Selected Skill: ${selectedSkill}.`,
        selectedMatter
          ? `Linked Matter: ${selectedMatter.matterNumber} — ${selectedMatter.title} (Cause: ${selectedMatter.causeNumber}, Opposing: ${selectedMatter.opposingParty}).`
          : '',
        currentAttachment ? `Attached Document (${currentAttachment.name}):\n${currentAttachment.content}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const apiMessages = (convForHistory?.messages || [userMsg]).map((m, idx) => ({
        role: m.role,
        content: idx === 0 && m.role === 'user' ? `${contextPrefix}\n\nRequest:\n${m.content}` : m.content,
      }));

      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          model: 'gemini-4-hydrogen',
          useSearch: true,
          rolePreset: selectedSkill,
        }),
      });
      const data = await res.json();
      const replyText =
        data.content ||
        data.text ||
        data.error ||
        'Completed procedural review. Click "Open in Editor" to refine and format your filing.';

      const assistantMsg = {
        id: `m-${Date.now() + 1}`,
        role: 'assistant' as const,
        content: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sources: Array.isArray(data.sources) ? data.sources : undefined,
      };

      const finalConvs = updatedConvs.map((c) =>
        c.id === targetConvId ? { ...c, messages: [...c.messages, assistantMsg] } : c
      );
      onUpdateWorkspace({ ...workspace, conversations: finalConvs });
    } catch {
      const fallbackMsg = {
        id: `m-${Date.now() + 1}`,
        role: 'assistant' as const,
        content:
          'Unable to reach the live AI endpoint right now. Your prompt has been saved — you can open it in the Editor or retry shortly.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      const finalConvs = updatedConvs.map((c) =>
        c.id === targetConvId ? { ...c, messages: [...c.messages, fallbackMsg] } : c
      );
      onUpdateWorkspace({ ...workspace, conversations: finalConvs });
    } finally {
      setIsSending(false);
    }
  };

  const handleOpenTextInEditor = (title: string, content: string) => {
    const newDoc: WorkEditorDoc = {
      id: `doc-${Date.now()}`,
      title: title || 'Untitled Legal Draft',
      matterId: selectedMatter?.id || '',
      matterLabel: selectedMatter ? `${selectedMatter.matterNumber} · ${selectedMatter.title}` : 'Unassigned Draft',
      jurisdictionLabel: `${activeJurisdiction.shortName} (${activeJurisdiction.localRulesCode})`,
      updatedAt: new Date().toISOString().split('T')[0],
      content:
        content ||
        `${buildBlankCaptionTemplate({
          jurisdiction: activeJurisdiction,
          county: '',
          documentTitle: title || 'MOTION / PLEADING DRAFT',
        })}\n1. RELIEF REQUESTED:\n\n2. STATEMENT OF FACTS:\n\n3. LEGAL AUTHORITY (${activeJurisdiction.localRulesCode}):\n\nDATED this _____ day of _______________, 20___.\n\n__________________________________________\nSignature (Pro Se / Counsel)\n`,
    };
    onUpdateWorkspace({ ...workspace, editorDocs: [newDoc, ...workspace.editorDocs] });
    setSelectedDocId(newDoc.id);
    onChangeSubView('editor');
    onNotify(`Opened "${newDoc.title}" in Word & Adobe Pro Studio`);
  };

  const handleDeleteConversation = (id: string) => {
    onUpdateWorkspace({ ...workspace, conversations: workspace.conversations.filter((c) => c.id !== id) });
    if (activeConversationId === id) setActiveConversationId(null);
    setOpenRowMenuId(null);
    onNotify('Deleted conversation');
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    onNotify('Copied to clipboard');
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleAddDocketEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocketDesc.trim()) return;
    const linked = matters.find((m) => m.id === newDocketMatterId);
    const entry: DocketEntry = {
      id: `dk-${Date.now()}`,
      docketNumber: `DKT-${String(workspace.docketEntries.length + 1).padStart(3, '0')}`,
      filingDate: new Date().toISOString().split('T')[0],
      matterId: linked?.id || '',
      matterLabel: linked ? `${linked.matterNumber} · ${linked.title}` : activeJurisdiction.shortName,
      jurisdiction: activeJurisdiction.shortName,
      filedBy: newDocketFiledBy.trim() || 'Pro Se Litigant',
      description: newDocketDesc.trim(),
      ruleRef: newDocketRule.trim() || 'GR 14',
      status: 'Filed',
    };
    onUpdateWorkspace({ ...workspace, docketEntries: [entry, ...workspace.docketEntries] });
    setNewDocketDesc('');
    setShowNewDocketForm(false);
    onNotify(`Logged docket entry ${entry.docketNumber}`);
  };

  const handleCycleDocketStatus = (entry: DocketEntry) => {
    const order: DocketEntry['status'][] = ['Filed', 'Noted for Hearing', 'Served', 'Order Entered', 'Pending Clerk'];
    const next = order[(order.indexOf(entry.status) + 1) % order.length];
    onUpdateWorkspace({
      ...workspace,
      docketEntries: workspace.docketEntries.map((d) => (d.id === entry.id ? { ...d, status: next } : d)),
    });
  };

  const filteredDocket = useMemo(() => {
    const q = docketSearch.trim().toLowerCase();
    return workspace.docketEntries.filter(
      (d) =>
        !q ||
        d.description.toLowerCase().includes(q) ||
        d.docketNumber.toLowerCase().includes(q) ||
        d.matterLabel.toLowerCase().includes(q) ||
        d.ruleRef.toLowerCase().includes(q)
    );
  }, [workspace.docketEntries, docketSearch]);

  const filteredLibrary = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    return LEGAL_LIBRARY_ITEMS.filter((item) => {
      if (libraryCategory !== 'All' && item.category !== libraryCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.citation.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
      );
    });
  }, [librarySearch, libraryCategory]);

  const handleInsertClauseToEditor = (item: LibraryClauseItem) => {
    if (activeDoc) {
      const updated = workspace.editorDocs.map((d) =>
        d.id === activeDoc.id
          ? { ...d, updatedAt: new Date().toISOString().split('T')[0], content: `${d.content}\n\n${item.clauseText}` }
          : d
      );
      onUpdateWorkspace({ ...workspace, editorDocs: updated });
      onChangeSubView('editor');
      onNotify(`Inserted "${item.title}" into Editor`);
    } else {
      handleOpenTextInEditor(item.title, item.clauseText);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Sub-view Switcher Bar (Work | Editor | Docket | Library) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'work', label: 'Work AI', icon: <Sparkles className="w-3.5 h-3.5" /> },
              { id: 'editor', label: 'Editor', icon: <FileEdit className="w-3.5 h-3.5" /> },
              { id: 'docket', label: 'Docket', icon: <Gavel className="w-3.5 h-3.5" /> },
              { id: 'library', label: 'Library', icon: <BookOpen className="w-3.5 h-3.5" /> },
            ] as const
          ).map((tab) => {
            const active = activeSubView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeSubView(tab.id)}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-mono-code flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--accent)] text-[#0D0D0E] font-bold'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.05]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="text-xs font-mono-code text-[var(--ink-muted)] flex items-center gap-2">
          <span>{activeJurisdiction.shortName}</span>
          <span aria-hidden="true">·</span>
          <span>{activeJurisdiction.localRulesCode}</span>
        </div>
      </div>

      {/* =====================================================================
          SUB-VIEW 1: WORK AI LEGAL HUB (MATCHING CLIO WORK INTERFACE)
          ===================================================================== */}
      {activeSubView === 'work' && (
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Select Matter Dropdown (Full Width Top Selector) */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Briefcase className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Select Matter for Work AI Session"
                value={selectedMatterId}
                onChange={(e) => setSelectedMatterId(e.target.value)}
                className="w-full bg-[#161618] border border-[var(--border)] rounded-[4px] pl-9 pr-4 py-2.5 text-xs font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] cursor-pointer"
              >
                <option value="" className="bg-[#161618]">
                  Select Matter (Optional — Link to Case &amp; Jurisdiction)
                </option>
                {matters.map((m) => (
                  <option key={m.id} value={m.id} className="bg-[#161618]">
                    {m.matterNumber} — {m.title} ({m.jurisdictionName})
                  </option>
                ))}
              </select>
            </div>
            {activeConversation && (
              <button
                type="button"
                onClick={() => setActiveConversationId(null)}
                className="px-3 py-2.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Conversations</span>
              </button>
            )}
          </div>

          {/* Active Conversation Thread (When Opened) */}
          {activeConversation && (
            <div className="bg-[#161618] border border-[var(--border)] rounded-[4px] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                <div>
                  <div className="text-sm font-bold text-[var(--ink)]">{activeConversation.title}</div>
                  <div className="text-[11px] font-mono-code text-[var(--ink-muted)]">
                    {activeConversation.matterLabel} · {activeConversation.skill} · {activeConversation.updatedAt}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const lastAssistant = [...activeConversation.messages]
                      .reverse()
                      .find((m) => m.role === 'assistant');
                    handleOpenTextInEditor(
                      activeConversation.title,
                      lastAssistant?.content || activeConversation.messages.map((m) => m.content).join('\n\n')
                    );
                  }}
                  className="px-3 py-1.5 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <FileEdit className="w-3.5 h-3.5" />
                  <span>Open in Editor</span>
                </button>
              </div>

              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {activeConversation.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3.5 rounded-[4px] border text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#0D0D0E] border-[var(--accent)]/30 text-[var(--ink)]'
                        : 'bg-[#111113] border-[var(--border)] text-[var(--ink)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5 text-[11px] font-mono-code text-[var(--ink-muted)]">
                      <span>
                        {msg.role === 'user' ? 'You' : 'Work Legal AI'} · {msg.timestamp}
                        {msg.attachmentName ? ` · ${msg.attachmentName}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.content, msg.id)}
                        className="text-[var(--accent)] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === msg.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-[var(--border)] flex flex-wrap gap-3 text-[11px]">
                        {msg.sources.slice(0, 4).map((s, idx) => (
                          <a
                            key={idx}
                            href={s.uri}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[var(--accent)] hover:underline flex items-center gap-1"
                          >
                            <span>{s.title}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {isSending && (
                  <div className="p-3 rounded-[4px] border border-[var(--border)] bg-[#111113] text-xs font-mono-code text-[var(--accent)] flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing statutes &amp; drafting response for {activeJurisdiction.shortName}...</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Multi-Action Legal Prompt Composer */}
          <div className="bg-[#161618] border border-[var(--border)] focus-within:border-[var(--accent)] rounded-[6px] p-4 space-y-3 transition-colors">
            {attachedFile && (
              <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-[4px] bg-[#0D0D0E] border border-[var(--accent)]/40 text-xs font-mono-code">
                <span className="flex items-center gap-1.5 text-[var(--accent)] truncate">
                  <Paperclip className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{attachedFile.name}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setAttachedFile(null)}
                  className="text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                  aria-label="Remove attachment"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <textarea
              rows={3}
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmitPrompt();
                }
              }}
              placeholder="Ask any question or say what you would like to do..."
              className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none resize-none leading-relaxed"
            />

            {/* Composer Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
              <div className="flex items-center gap-1.5 flex-wrap relative">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.doc,.docx,.csv"
                  onChange={handleFilePick}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-8 h-8 flex items-center justify-center rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                  title="Attach PDF, contract, or court filing"
                  aria-label="Attach file"
                >
                  <Plus className="w-4 h-4" />
                </button>

                {/* Skills Picker */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setSkillsOpen((prev) => !prev);
                      setJurisdictionPickerOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <span className="truncate max-w-[165px]">Skills: {selectedSkill.split(' ')[0]}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                  </button>
                  {skillsOpen && (
                    <div className="absolute left-0 top-full mt-1.5 w-72 bg-[#161618] border border-[var(--border)] rounded-[4px] shadow-2xl py-1 z-40">
                      {SKILLS_LIST.map((sk) => (
                        <button
                          key={sk.id}
                          type="button"
                          onClick={() => {
                            setSelectedSkill(sk.id);
                            setSkillsOpen(false);
                            onNotify(`Selected skill: ${sk.id}`);
                          }}
                          className={`w-full text-left px-3 py-2 hover:bg-[var(--accent-soft)] cursor-pointer ${
                            selectedSkill === sk.id ? 'bg-[var(--accent-soft)]' : ''
                          }`}
                        >
                          <div className="text-xs font-semibold text-[var(--ink)]">{sk.id}</div>
                          <div className="text-[11px] text-[var(--ink-muted)]">{sk.desc}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Enhance Prompt Wand */}
                <button
                  type="button"
                  onClick={handleEnhancePrompt}
                  className="w-8 h-8 flex items-center justify-center rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--accent)] cursor-pointer"
                  title="Enhance prompt with Washington/Delaware statutory structure"
                  aria-label="Enhance prompt"
                >
                  <Wand2 className="w-4 h-4" />
                </button>

                {/* Open in Editor */}
                <button
                  type="button"
                  onClick={() =>
                    handleOpenTextInEditor(
                      attachedFile?.name || 'Work Legal Draft',
                      promptInput.trim() || attachedFile?.content || ''
                    )
                  }
                  className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <FileEdit className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>Open in Editor</span>
                </button>
              </div>

              {/* Right Controls: Jurisdiction Switcher + Mic + Submit */}
              <div className="flex items-center gap-1.5 relative">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setJurisdictionPickerOpen((prev) => !prev);
                      setSkillsOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Globe className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span className="truncate max-w-[140px]">{activeJurisdiction.shortName}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                  </button>
                  {jurisdictionPickerOpen && (
                    <div className="absolute right-0 top-full mt-1.5 w-64 max-h-72 overflow-y-auto bg-[#161618] border border-[var(--border)] rounded-[4px] shadow-2xl py-1 z-40">
                      {JURISDICTIONS.map((j) => (
                        <button
                          key={j.id}
                          type="button"
                          onClick={() => {
                            onSelectJurisdiction(j);
                            setJurisdictionPickerOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 text-xs hover:bg-[var(--accent-soft)] cursor-pointer ${
                            j.id === activeJurisdiction.id ? 'text-[var(--accent)] font-bold' : 'text-[var(--ink)]'
                          }`}
                        >
                          <div>{j.shortName}</div>
                          <div className="text-[10px] font-mono-code text-[var(--ink-muted)]">{j.localRulesCode}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleToggleMic}
                  className={`w-8 h-8 flex items-center justify-center rounded-[4px] border transition-colors cursor-pointer ${
                    isRecording
                      ? 'bg-red-500/20 border-red-400 text-red-300'
                      : 'border-[var(--border)] hover:border-[var(--accent)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                  title={isRecording ? 'Stop dictation' : 'Voice dictation'}
                  aria-label="Voice dictation"
                >
                  {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  disabled={isSending || !promptInput.trim()}
                  onClick={() => handleSubmitPrompt()}
                  className="w-8 h-8 flex items-center justify-center rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] disabled:opacity-40 cursor-pointer"
                  title="Send prompt"
                  aria-label="Send prompt"
                >
                  {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* 4 Workflow Quick-Action Buttons: Research, Analyze, Draft, More */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 relative">
            {/* Research */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenWorkflowMenu(openWorkflowMenu === 'research' ? null : 'research')}
                className="px-4 py-2 rounded-[4px] bg-[#161618] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Research</span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
              </button>
              {openWorkflowMenu === 'research' && (
                <div className="absolute left-0 top-full mt-1.5 w-72 bg-[#161618] border border-[var(--border)] rounded-[4px] shadow-2xl py-1 z-40">
                  {RESEARCH_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setPromptInput(p.prompt);
                        setOpenWorkflowMenu(null);
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Analyze */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenWorkflowMenu(openWorkflowMenu === 'analyze' ? null : 'analyze')}
                className="px-4 py-2 rounded-[4px] bg-[#161618] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <FileSearch className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Analyze</span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
              </button>
              {openWorkflowMenu === 'analyze' && (
                <div className="absolute left-0 top-full mt-1.5 w-72 bg-[#161618] border border-[var(--border)] rounded-[4px] shadow-2xl py-1 z-40">
                  {ANALYZE_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setPromptInput(p.prompt);
                        setOpenWorkflowMenu(null);
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Draft */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenWorkflowMenu(openWorkflowMenu === 'draft' ? null : 'draft')}
                className="px-4 py-2 rounded-[4px] bg-[#161618] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <PenTool className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Draft</span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
              </button>
              {openWorkflowMenu === 'draft' && (
                <div className="absolute left-0 top-full mt-1.5 w-72 bg-[#161618] border border-[var(--border)] rounded-[4px] shadow-2xl py-1 z-40">
                  {DRAFT_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setPromptInput(p.prompt);
                        setOpenWorkflowMenu(null);
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* More -> */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenWorkflowMenu(openWorkflowMenu === 'more' ? null : 'more')}
                className="px-4 py-2 rounded-[4px] bg-[#161618] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>More</span>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--accent)]" />
              </button>
              {openWorkflowMenu === 'more' && (
                <div className="absolute right-0 top-full mt-1.5 w-64 bg-[#161618] border border-[var(--border)] rounded-[4px] shadow-2xl py-1 z-40">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenWorkflowMenu(null);
                      onOpenForms();
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] cursor-pointer"
                  >
                    Open GR 14 Master Pleading Builder
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenWorkflowMenu(null);
                      onOpenAppeals();
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] cursor-pointer"
                  >
                    Launch Appeals &amp; Due Process Hub
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenWorkflowMenu(null);
                      onOpenCourtTools();
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] cursor-pointer"
                  >
                    CR 6 Deadline Calculator &amp; GR 22 Scanner
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenWorkflowMenu(null);
                      onChangeSubView('library');
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] cursor-pointer"
                  >
                    Browse Statutory Clause Library
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Recent Conversations List */}
          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono-code font-semibold text-[var(--ink-muted)]">
                Recent conversations ({workspace.conversations.length})
              </h3>
            </div>
            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[#161618]">
              {workspace.conversations.map((conv) => (
                <div
                  key={conv.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition-colors relative"
                >
                  <button
                    type="button"
                    onClick={() => setActiveConversationId(conv.id)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <Circle className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[var(--ink)] truncate">{conv.title}</div>
                      <div className="text-[11px] font-mono-code text-[var(--ink-muted)] truncate">
                        {conv.matterLabel} · {conv.skill} · {conv.updatedAt}
                      </div>
                    </div>
                  </button>

                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setOpenRowMenuId(openRowMenuId === conv.id ? null : conv.id)}
                      className="p-1.5 rounded-[4px] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/5 cursor-pointer"
                      aria-label={`Options for ${conv.title}`}
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                    {openRowMenuId === conv.id && (
                      <div className="absolute right-0 top-full mt-1 w-44 bg-[#161618] border border-[var(--border)] rounded-[4px] shadow-2xl py-1 z-30">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveConversationId(conv.id);
                            setOpenRowMenuId(null);
                          }}
                          className="w-full text-left px-3 py-1.5 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] cursor-pointer"
                        >
                          Open conversation
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const text = conv.messages.map((m) => m.content).join('\n\n');
                            handleOpenTextInEditor(conv.title, text);
                            setOpenRowMenuId(null);
                          }}
                          className="w-full text-left px-3 py-1.5 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] cursor-pointer"
                        >
                          Send to Editor
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteConversation(conv.id)}
                          className="w-full text-left px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-VIEW 2: WORK -> EDITOR
          ===================================================================== */}
      {activeSubView === 'editor' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Document List Sidebar */}
          <div className="lg:col-span-1 space-y-2">
            <button
              type="button"
              onClick={() => handleOpenTextInEditor('New Legal Pleading Draft', '')}
              className="w-full py-2 px-3 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Draft</span>
            </button>
            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[#161618]">
              {workspace.editorDocs.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setSelectedDocId(doc.id)}
                  className={`w-full text-left p-3 transition-colors cursor-pointer ${
                    activeDoc?.id === doc.id ? 'bg-[var(--accent-soft)]' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="text-xs font-semibold text-[var(--ink)] truncate">{doc.title}</div>
                  <div className="text-[11px] font-mono-code text-[var(--ink-muted)] truncate mt-0.5">
                    {doc.updatedAt} · {doc.jurisdictionLabel}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Active Draft Editor — Full Microsoft Word Tools & Adobe Pro PDF Tools Studio */}
          <div className="lg:col-span-3 space-y-3">
            {activeDoc ? (
              <>
                {/* Quick Clause Insert Strip */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <span className="text-[11px] font-mono-code text-[var(--ink-muted)] shrink-0">Insert Clause:</span>
                  {LEGAL_LIBRARY_ITEMS.slice(0, 5).map((cl) => (
                    <button
                      key={cl.id}
                      type="button"
                      onClick={() => handleInsertClauseToEditor(cl)}
                      className="px-2 py-1 rounded-[4px] bg-[#161618] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-mono-code text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      + {cl.citation}
                    </button>
                  ))}
                </div>

                <DocumentProStudio
                  title={activeDoc.title}
                  onChangeTitle={(nextTitle) => {
                    const next = workspace.editorDocs.map((d) =>
                      d.id === activeDoc.id ? { ...d, title: nextTitle } : d
                    );
                    onUpdateWorkspace({ ...workspace, editorDocs: next });
                  }}
                  content={activeDoc.content}
                  onChangeContent={(nextContent) => {
                    const next = workspace.editorDocs.map((d) =>
                      d.id === activeDoc.id
                        ? { ...d, updatedAt: new Date().toISOString().split('T')[0], content: nextContent }
                        : d
                    );
                    onUpdateWorkspace({ ...workspace, editorDocs: next });
                  }}
                  activeJurisdiction={activeJurisdiction}
                  onSelectJurisdiction={onSelectJurisdiction}
                  onOpenInWorkAi={() => {
                    setPromptInput(`Refine and strengthen this legal draft for ${activeJurisdiction.shortName}:\n\n${activeDoc.content}`);
                    onChangeSubView('work');
                  }}
                  onNotify={onNotify}
                />
              </>
            ) : (
              <div className="bg-[#161618] border border-[var(--border)] rounded-[4px] p-10 text-center text-xs text-[var(--ink-muted)]">
                Select or create a legal draft to begin editing with Microsoft Word &amp; Adobe Pro PDF Tools.
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-VIEW 3: WORK -> DOCKET
          ===================================================================== */}
      {activeSubView === 'docket' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={docketSearch}
                onChange={(e) => setDocketSearch(e.target.value)}
                placeholder="Search docket filings, rule refs, or matters..."
                className="w-full bg-[#161618] border border-[var(--border)] rounded-[4px] pl-8 pr-3 py-2 text-xs font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowNewDocketForm((prev) => !prev)}
              className="px-3.5 py-2 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Docket Filing</span>
            </button>
          </div>

          {showNewDocketForm && (
            <form onSubmit={handleAddDocketEntry} className="bg-[#161618] border border-[var(--accent)]/40 rounded-[4px] p-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input required value={newDocketDesc} onChange={(e) => setNewDocketDesc(e.target.value)} placeholder="Filing / Order Description *" className="sm:col-span-2 bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
                <input value={newDocketRule} onChange={(e) => setNewDocketRule(e.target.value)} placeholder="Rule Ref (e.g. RAP 5.2)" className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] font-mono-code" />
                <select value={newDocketMatterId} onChange={(e) => setNewDocketMatterId(e.target.value)} className="bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)] cursor-pointer">
                  <option value="">Unassigned</option>
                  {matters.map((m) => (
                    <option key={m.id} value={m.id}>{m.matterNumber}</option>
                  ))}
                </select>
                <input value={newDocketFiledBy} onChange={(e) => setNewDocketFiledBy(e.target.value)} placeholder="Filed By" className="sm:col-span-4 bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-3 py-2 text-[var(--ink)]" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowNewDocketForm(false)} className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] text-[var(--ink-muted)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-1.5 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] font-mono-code font-bold cursor-pointer">Save Entry</button>
              </div>
            </form>
          )}

          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[#161618]">
            {filteredDocket.map((entry) => (
              <div key={entry.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02]">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-code text-xs text-[var(--accent)] tabular-nums">{entry.docketNumber}</span>
                    <span className="text-[var(--ink-muted)]" aria-hidden="true">·</span>
                    <span className="text-sm font-semibold text-[var(--ink)]">{entry.description}</span>
                  </div>
                  <div className="text-xs text-[var(--ink-muted)] flex flex-wrap items-center gap-2">
                    <span className="font-mono-code tabular-nums">{entry.filingDate}</span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.matterLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-code">{entry.ruleRef}</span>
                    <span aria-hidden="true">·</span>
                    <span>Filed by {entry.filedBy}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCycleDocketStatus(entry)}
                    className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] cursor-pointer whitespace-nowrap"
                  >
                    {entry.status}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateWorkspace({
                        ...workspace,
                        docketEntries: workspace.docketEntries.filter((x) => x.id !== entry.id),
                      });
                      onNotify(`Deleted docket entry ${entry.docketNumber}`);
                    }}
                    className="p-1.5 rounded-[4px] text-[var(--ink-muted)] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-VIEW 4: WORK -> LIBRARY
          ===================================================================== */}
      {activeSubView === 'library' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="Search Washington RCWs, RAP/RALJ, FRCP, Delaware UCC-1 clauses..."
                className="w-full bg-[#161618] border border-[var(--border)] rounded-[4px] pl-8 pr-3 py-2 text-xs font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {['All', 'WA Civil & Motions', 'Appellate (RAP / RALJ)', 'Constitutional & Oath', 'Federal (FRCP)', 'Commercial & Delaware'].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setLibraryCategory(cat)}
                    className={`px-2.5 py-1.5 rounded-[4px] text-[11px] font-mono-code cursor-pointer whitespace-nowrap ${
                      libraryCategory === cat
                        ? 'bg-[var(--accent)] text-[#0D0D0E] font-bold'
                        : 'bg-[#161618] border border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredLibrary.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-[4px] bg-[#161618] border border-[var(--border)] flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="text-xs font-mono-code text-[var(--accent)]">
                    {item.category} · {item.citation}
                  </div>
                  <h3 className="text-sm font-bold text-[var(--ink)]">{item.title}</h3>
                  <p className="text-xs text-[var(--ink-muted)]">{item.summary}</p>
                  <pre className="p-3 rounded-[4px] bg-[#0D0D0E] border border-[var(--border)] text-[11px] font-mono-code text-[var(--ink-muted)] whitespace-pre-wrap leading-relaxed max-h-36 overflow-y-auto">
                    {item.clauseText}
                  </pre>
                </div>

                <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => handleInsertClauseToEditor(item)}
                    className="px-3 py-1.5 rounded-[4px] bg-[var(--accent)] text-[#0D0D0E] text-xs font-mono-code font-bold cursor-pointer whitespace-nowrap"
                  >
                    Insert in Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPromptInput(item.promptTemplate);
                      onChangeSubView('work');
                    }}
                    className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono-code text-[var(--ink)] cursor-pointer whitespace-nowrap"
                  >
                    Run in Work AI
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.clauseText, item.id)}
                    className="ml-auto text-xs font-mono-code text-[var(--ink-muted)] hover:text-[var(--ink)] flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === item.id ? 'Copied' : 'Copy'}</span>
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
