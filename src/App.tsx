import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  UploadCloud,
  Send,
  Lock,
  Star,
  Menu,
  Search,
  MapPin,
  Clock,
  Play,
  Square,
  Plus,
  X,
  Briefcase,
  Scale,
  FileText,
  Gavel,
  Sprout,
  Calendar,
  CheckSquare,
  Users,
} from 'lucide-react';
import { AppSidebar, SidebarNavId, QuickCreateAction } from './components/AppSidebar';
import { HomeView } from './components/HomeView';
import { CourtCasesView } from './components/CourtCasesView';
import { FormsView } from './components/FormsView';
import { DistrictCourtView } from './components/DistrictCourtView';
import { SuperiorCourtView } from './components/SuperiorCourtView';
import { AppealsDueProcessView, AppealLogPayload } from './components/AppealsDueProcessView';
import { CheckoutView } from './components/CheckoutView';
import { CourtToolsView } from './components/CourtToolsView';
import { GeminiChatBot } from './components/GeminiChatBot';
import { AdminOwnerConsole } from './components/AdminOwnerConsole';
import { AdminAuthModal } from './components/AdminAuthModal';
import { ConstructionReviewsSection } from './components/ConstructionReviewsSection';
import { EFilePortalModal } from './components/EFilePortalModal';
import { ServeModal } from './components/ServeModal';
import { PracticeManageView } from './components/PracticeManageView';
import { WorkWorkspaceView } from './components/WorkWorkspaceView';
import { ClioGrowView } from './components/ClioGrowView';
import { InviteUsersModal } from './components/InviteUsersModal';
import { RightsSyntaxBuilderView } from './components/RightsSyntaxBuilderView';
import { FiftyStatesConstitutionView } from './components/FiftyStatesConstitutionView';
import { ALL_STATE_CONSTITUTIONS, getTotalCountyCount, formatStateLabel } from './data/stateConstitutions';
import { ContractDocument, LEGAL_GLOSSARY } from './data/legalData';
import { CaseCaption, FactEntry } from './pleading';
import { auth, loginWithGoogle, logout, db } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, getDocs } from 'firebase/firestore';
import { JURISDICTIONS, JurisdictionRecord } from './data/jurisdictionsData';
import { FORM_TEMPLATES } from './data/formTemplates';
import {
  UnifiedWorkspaceState,
  PracticeSection,
  WorkSubView,
  GrowIntakeLead,
  loadUnifiedWorkspace,
  saveUnifiedWorkspace,
} from './types/workspaceState';

export type NavTab =
  | 'home'
  | 'rights-builder'
  | 'states-atlas'
  | 'work'
  | 'grow'
  | 'practice'
  | 'court-cases'
  | 'forms'
  | 'district-court'
  | 'superior-court'
  | 'appeals'
  | 'checkout'
  | 'tools'
  | 'gemini-chat'
  | 'reviews'
  | 'admin';

const JURISDICTION_STORAGE_KEY = 'wa_prose_active_jurisdiction_v2';

const formatCompactTimer = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export default function App() {
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    return localStorage.getItem('wa_admin_access') === 'true';
  });
  const [hasPurchased, setHasPurchased] = useState<boolean>(() => {
    return (
      localStorage.getItem('wa_admin_access') === 'true' ||
      (localStorage.getItem('wa_pro_se_purchased') === 'true' && !!localStorage.getItem('wa_pro_se_token'))
    );
  });

  // Unified Navigation State
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [practiceSection, setPracticeSection] = useState<PracticeSection>('matters');
  const [workSubView, setWorkSubView] = useState<WorkSubView>('work');
  const [activeEditorDocId, setActiveEditorDocId] = useState<string>('');
  const [activeRightsDocId, setActiveRightsDocId] = useState<string>('');
  const [activeAtlasStateCode, setActiveAtlasStateCode] = useState<string>('WA');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [triggerCreateToken, setTriggerCreateToken] = useState<number>(0);

  // Unified Practice + Work + Grow State
  const [workspace, setWorkspace] = useState<UnifiedWorkspaceState>(() => loadUnifiedWorkspace());
  const [activeJurisdiction, setActiveJurisdiction] = useState<JurisdictionRecord>(() => {
    try {
      const savedId = localStorage.getItem(JURISDICTION_STORAGE_KEY);
      const found = JURISDICTIONS.find((j) => j.id === savedId);
      return found || JURISDICTIONS[0];
    } catch {
      return JURISDICTIONS[0];
    }
  });

  // Top-bar utilities: Global Search (Ctrl+K), Quick Create menu, Live Work Timer, Invite Users
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [topCreateOpen, setTopCreateOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);

  // Legacy Court Suite State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [loadedCaption, setLoadedCaption] = useState<CaseCaption | undefined>(undefined);
  const [loadedFacts, setLoadedFacts] = useState<FactEntry[] | undefined>(undefined);
  const [showAdminAuthModal, setShowAdminAuthModal] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [activeTool, setActiveTool] = useState<'motion-deadline' | 'day-counter' | 'deadline' | 'redaction' | 'assistant'>('motion-deadline');
  const [activeTemplateId, setActiveTemplateId] = useState<string | undefined>(undefined);
  const [isEFileOpen, setIsEFileOpen] = useState<boolean>(false);
  const [isServeOpen, setIsServeOpen] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleCloudWorkspaceSync = (nextWorkspace: UnifiedWorkspaceState, nextJurId: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(async () => {
      try {
        const idToken = await currentUser.getIdToken();
        await fetch('/api/workspace', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            activeJurisdictionId: nextJurId,
            workspaceData: nextWorkspace,
          }),
        });
      } catch {
        // Silent fallback to local persistence; never crash UI
      }
    }, 650);
  };

  const updateWorkspace = (next: UnifiedWorkspaceState) => {
    setWorkspace(next);
    saveUnifiedWorkspace(next);
    scheduleCloudWorkspaceSync(next, activeJurisdiction.id);
  };

  const handleSelectJurisdiction = (jurisdiction: JurisdictionRecord) => {
    setActiveJurisdiction(jurisdiction);
    try {
      localStorage.setItem(JURISDICTION_STORAGE_KEY, jurisdiction.id);
    } catch {
      // ignore storage errors
    }
    scheduleCloudWorkspaceSync(workspace, jurisdiction.id);
    showToast(`Active Jurisdiction set to ${jurisdiction.shortName}`);
  };

  // Live timer tick
  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen]);

  // Check auth state & auto-restore purchases from Firestore
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const snapshot = await getDocs(collection(db, `users/${currentUser.uid}/purchases`));
          let validToken: string | null = null;
          let bestSku = 'FULL_PACKET';
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            if (data.token) {
              validToken = data.token;
              if (data.sku) bestSku = data.sku;
            }
          });
          if (validToken) {
            setHasPurchased(true);
            localStorage.setItem('wa_pro_se_token', validToken);
            localStorage.setItem('wa_pro_se_purchased', 'true');
            showToast(`Active court packet pass verified (${bestSku})! Full access granted.`);
          }
        } catch (err) {
          console.error('Failed to sync purchase from Firestore:', err);
        }

        // Hydrate authenticated user's persisted workspace from Cloud SQL (token kept in memory only)
        try {
          const idToken = await currentUser.getIdToken();
          const res = await fetch('/api/workspace', {
            headers: {
              Authorization: `Bearer ${idToken}`,
            },
          });
          if (res.ok) {
            const payload = await res.json();
            const snap = payload?.snapshot;
            if (snap?.workspaceData && typeof snap.workspaceData === 'object') {
              setWorkspace((prev) => {
                const merged = { ...prev, ...snap.workspaceData };
                saveUnifiedWorkspace(merged);
                return merged;
              });
            }
            if (snap?.activeJurisdictionId) {
              const found = JURISDICTIONS.find((j) => j.id === snap.activeJurisdictionId);
              if (found) {
                setActiveJurisdiction(found);
                try {
                  localStorage.setItem(JURISDICTION_STORAGE_KEY, found.id);
                } catch {
                  // ignore
                }
              }
            }
          }
        } catch {
          // Graceful fallback to local state
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Check entitlement on mount via server verify
  useEffect(() => {
    const token = localStorage.getItem('wa_pro_se_token');
    if (token) {
      fetch('/api/entitlement/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.valid) {
            setHasPurchased(true);
            localStorage.setItem('wa_pro_se_purchased', 'true');
          } else if (!isAdmin) {
            setHasPurchased(false);
            localStorage.removeItem('wa_pro_se_purchased');
            localStorage.removeItem('wa_pro_se_token');
          }
        })
        .catch(() => {});
    } else if (!isAdmin && localStorage.getItem('wa_pro_se_purchased') === 'true') {
      setHasPurchased(false);
      localStorage.removeItem('wa_pro_se_purchased');
    }
  }, [isAdmin]);

  // Unified tab router
  const navigateTab = (
    tab: NavTab,
    toolOption?: 'motion-deadline' | 'day-counter' | 'deadline' | 'redaction' | 'assistant',
    templateId?: string
  ) => {
    if (toolOption) setActiveTool(toolOption);
    if (templateId) setActiveTemplateId(templateId);
    if (tab === 'admin') {
      if (isAdmin) {
        setActiveTab('admin');
      } else {
        setShowAdminAuthModal(true);
      }
      return;
    }
    setActiveTab(tab);
  };

  // Map SidebarNavId -> activeTab + sub-views
  const activeSidebarNav: SidebarNavId = useMemo(() => {
    if (activeTab === 'practice') return `practice-${practiceSection}` as SidebarNavId;
    if (activeTab === 'work') {
      if (workSubView === 'editor') return 'work-editor';
      if (workSubView === 'docket') return 'work-docket';
      if (workSubView === 'library') return 'work-library';
      return 'work-home';
    }
    return activeTab as SidebarNavId;
  }, [activeTab, practiceSection, workSubView]);

  const handleSelectSidebarNav = (navId: SidebarNavId) => {
    if (navId.startsWith('practice-')) {
      const sec = navId.replace('practice-', '') as PracticeSection;
      setPracticeSection(sec);
      setActiveTab('practice');
      return;
    }
    if (navId === 'work-home') {
      setWorkSubView('work');
      setActiveTab('work');
      return;
    }
    if (navId === 'work-editor') {
      setWorkSubView('editor');
      setActiveTab('work');
      return;
    }
    if (navId === 'work-docket') {
      setWorkSubView('docket');
      setActiveTab('work');
      return;
    }
    if (navId === 'work-library') {
      setWorkSubView('library');
      setActiveTab('work');
      return;
    }
    navigateTab(navId as NavTab);
  };

  const handleQuickCreate = (action: QuickCreateAction) => {
    setTopCreateOpen(false);
    if (action === 'new-pleading') {
      navigateTab('forms');
      return;
    }
    if (action === 'new-rights-audit') {
      navigateTab('rights-builder');
      return;
    }
    if (action === 'new-rights-first') {
      navigateTab('states-atlas');
      return;
    }
    if (action === 'new-work') {
      setWorkSubView('work');
      setActiveTab('work');
      return;
    }
    if (action === 'new-docket') {
      setWorkSubView('docket');
      setActiveTab('work');
      return;
    }
    if (action === 'new-lead') {
      setActiveTab('grow');
      return;
    }
    setPracticeSection(action);
    setActiveTab('practice');
    setTriggerCreateToken((prev) => prev + 1);
  };

  const handleLogTimerToActivities = (matterId: string, description: string) => {
    const minutes = Math.max(1, Math.round(timerSeconds / 60));
    const matter = workspace.matters.find((m) => m.id === matterId);
    const entry = {
      id: `a-${Date.now()}`,
      type: 'Time' as const,
      date: new Date().toISOString().split('T')[0],
      matterId: matter?.id || '',
      matterLabel: matter ? `${matter.matterNumber} · ${matter.title}` : 'General Pro Se Research',
      description: description || 'Logged active workspace session',
      durationMinutes: minutes,
      amount: 0,
      status: 'Logged' as const,
    };
    updateWorkspace({
      ...workspace,
      activities: [entry, ...workspace.activities],
    });
    setTimerRunning(false);
    setTimerSeconds(0);
    showToast(`Logged ${minutes} min to Time & Fees.`);
  };

  const handleConvertLeadToMatter = (lead: GrowIntakeLead) => {
    const matterNum = `WA-${new Date().getFullYear()}-${String(workspace.matters.length + 1).padStart(3, '0')}`;
    const matchedJurisdiction = JURISDICTIONS.find((j) => j.id === lead.jurisdictionId) || activeJurisdiction;
    const newMatter = {
      id: `m-${Date.now()}`,
      matterNumber: matterNum,
      title: `${lead.contactName} — ${lead.caseType}`,
      clientName: lead.contactName,
      opposingParty: 'TBD',
      causeNumber: 'Pending Filing',
      practiceArea: lead.caseType,
      jurisdictionId: matchedJurisdiction.id,
      jurisdictionName: matchedJurisdiction.shortName,
      courtLevel: matchedJurisdiction.courtLevel,
      status: 'Open' as const,
      openedDate: new Date().toISOString().split('T')[0],
      nextDeadline: '',
      notes: lead.notes,
    };
    const updatedLeads = workspace.growLeads.map((l) =>
      l.id === lead.id ? { ...l, stage: 'Converted to Matter' as const } : l
    );
    updateWorkspace({
      ...workspace,
      matters: [newMatter, ...workspace.matters],
      growLeads: updatedLeads,
    });
    setPracticeSection('matters');
    setActiveTab('practice');
    showToast(`Converted intake lead to Matter ${matterNum}`);
  };

  const handleLogAppealToWorkspace = (payload: AppealLogPayload) => {
    const newEvent = {
      id: `ev-${Date.now()}`,
      title: payload.title,
      date: payload.deadlineDate,
      time: '04:30 PM',
      matterId: '',
      matterLabel: `${payload.tier} Appeal · ${payload.causeNo || 'Pending Cause No.'}`,
      jurisdictionName: `${payload.county} County, WA`,
      category: 'Appeal Cutoff' as const,
      location: payload.tier === 'RALJ' ? `${payload.county} County Superior Court Clerk` : 'WA Court of Appeals Portal (ac.courts.wa.gov)',
    };
    const newDocket = {
      id: `dk-${Date.now() + 1}`,
      docketNumber: `DKT-${String(workspace.docketEntries.length + 1).padStart(3, '0')}`,
      filingDate: new Date().toISOString().split('T')[0],
      matterId: '',
      matterLabel: `${payload.tier} Appeal · ${payload.causeNo || 'Pending Cause No.'}`,
      jurisdiction: `${payload.county} County, WA`,
      filedBy: 'Appellant (Pro Se)',
      description: `${payload.title} (Deadline: ${payload.deadlineDate})`,
      ruleRef: payload.ruleRef,
      status: 'Pending Clerk' as const,
    };
    updateWorkspace({
      ...workspace,
      events: [newEvent, ...workspace.events],
      docketEntries: [newDocket, ...workspace.docketEntries],
    });
    showToast(`Logged 30-day ${payload.tier} deadline (${payload.deadlineDate}) to Calendar & Docket.`);
  };

  const handleLoadPacket = (caption: CaseCaption, facts: FactEntry[]) => {
    setLoadedCaption(caption);
    setLoadedFacts(facts);
    setActiveTab('forms');
    showToast('Loaded packet into Washington Court Pleading Builder!');
  };

  const handleOpenMatterInForms = (caption: CaseCaption) => {
    setLoadedCaption(caption);
    setActiveTab('forms');
    showToast(`Opened ${caption.countyName || 'Washington Court'} caption in Documents / Pleading Builder.`);
  };

  const handleOpenInProStudio = (title: string, content: string) => {
    const newDoc = {
      id: `doc-${Date.now()}`,
      title: title || 'Court Filing Draft',
      matterId: '',
      matterLabel: 'Court Filing Studio',
      jurisdictionLabel: `${activeJurisdiction.shortName} (${activeJurisdiction.localRulesCode})`,
      updatedAt: new Date().toISOString().split('T')[0],
      content,
    };
    updateWorkspace({
      ...workspace,
      editorDocs: [newDoc, ...workspace.editorDocs],
    });
    setActiveEditorDocId(newDoc.id);
    setWorkSubView('editor');
    setActiveTab('work');
    showToast(`Opened "${newDoc.title}" in Microsoft Word & Adobe Pro PDF Studio`);
  };

  const handleLogRightsDeadline = (doc: ContractDocument) => {
    const dueDate = doc.reviewDeadline || new Date().toISOString().split('T')[0];
    const newEvent = {
      id: `ev-r-${Date.now()}`,
      title: `Syntax & Rights Review: ${doc.title}`,
      date: dueDate,
      time: '05:00 PM',
      matterId: '',
      matterLabel: `${doc.stage} · ${doc.counterparty}`,
      jurisdictionName: doc.jurisdiction || activeJurisdiction.shortName,
      category: 'Filing Deadline' as const,
      location: 'Rights & Syntax Builder',
    };
    const newTask = {
      id: `t-r-${Date.now() + 1}`,
      title: `Complete syntax audit & redlines for "${doc.title}"`,
      matterId: '',
      matterLabel: doc.counterparty || 'Rights Audit',
      dueDate,
      priority: 'High' as const,
      status: 'Pending' as const,
      ruleCitation: 'CSSCPSG / GR 14',
    };
    updateWorkspace({
      ...workspace,
      events: [newEvent, ...workspace.events],
      tasks: [newTask, ...workspace.tasks],
    });
    showToast(`Logged review deadline (${dueDate}) to Calendar & Tasks.`);
  };

  const handleOpenDraftInSyntaxBuilder = (doc: ContractDocument) => {
    const existing = workspace.rightsDocuments || [];
    updateWorkspace({
      ...workspace,
      rightsDocuments: [doc, ...existing],
    });
    setActiveRightsDocId(doc.id);
    setActiveTab('rights-builder');
    showToast(`Opened "${doc.title}" in Rights & Syntax Builder.`);
  };

  const handleUnlockAdmin = () => {
    setIsAdmin(true);
    setHasPurchased(true);
    localStorage.setItem('wa_admin_access', 'true');
    showToast('Admin access verified for a1retailco00@gmail.com');
  };

  const handlePurchaseSuccess = (sku?: string) => {
    setHasPurchased(true);
    localStorage.setItem('wa_pro_se_purchased', 'true');
    showToast(`Subscription active (${sku || 'FULL_PACKET'})! Full Washington Court Suite unlocked.`);
    setActiveTab('home');
  };

  // Global search results across the entire unified workspace
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const results: Array<{
      id: string;
      type: string;
      title: string;
      subtitle: string;
      onSelect: () => void;
    }> = [];

    if (!q) {
      return [
        {
          id: 'quick-rights-builder',
          type: 'Rights Builder',
          title: 'Defend Your Rights · Parse-Syntax [0–9] Workbench',
          subtitle: 'Audit contracts & motions, OCR import PDF/DOCX/images, apply redlines & export',
          onSelect: () => navigateTab('rights-builder'),
        },
        {
          id: 'quick-states-atlas',
          type: '50 States',
          title: '50-State Constitutional Atlas & Common Law Builder',
          subtitle: `50 state constitutions · ${getTotalCountyCount().toLocaleString()} counties · Declaration (1776) & Bill of Rights (I–X)`,
          onSelect: () => navigateTab('states-atlas'),
        },
        {
          id: 'quick-appeals',
          type: 'Court Suite',
          title: 'Appeals & Due Process (7-Stage Lifecycle + 10 Forms)',
          subtitle: 'RAP 5.2 / RALJ 2.4 deadlines, Judicial Oath, Jurisdiction & Bench Scripts',
          onSelect: () => navigateTab('appeals'),
        },
        {
          id: 'quick-work',
          type: 'Work AI',
          title: 'Work AI Legal Hub',
          subtitle: 'Research, Analyze, Draft, Editor, Docket & Library',
          onSelect: () => handleSelectSidebarNav('work-home'),
        },
        {
          id: 'quick-matters',
          type: 'Manage',
          title: 'Matters & Case Pipeline',
          subtitle: `${workspace.matters.length} active matters tracked`,
          onSelect: () => handleSelectSidebarNav('practice-matters'),
        },
        {
          id: 'quick-jurisdictions',
          type: 'Manage',
          title: 'Jurisdictions Directory',
          subtitle: `${JURISDICTIONS.length} WA County, Appellate, Federal & Delaware rules`,
          onSelect: () => handleSelectSidebarNav('practice-jurisdictions'),
        },
      ];
    }

    workspace.matters
      .filter((m) => m.title.toLowerCase().includes(q) || m.causeNumber.toLowerCase().includes(q) || m.matterNumber.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((m) => {
        results.push({
          id: m.id,
          type: 'Matter',
          title: `${m.matterNumber} · ${m.title}`,
          subtitle: `${m.jurisdictionName} · ${m.causeNumber}`,
          onSelect: () => handleSelectSidebarNav('practice-matters'),
        });
      });

    workspace.conversations
      .filter((c) => c.title.toLowerCase().includes(q) || c.skill.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((c) => {
        results.push({
          id: c.id,
          type: 'Work Chat',
          title: c.title,
          subtitle: `${c.skill} · ${c.matterLabel}`,
          onSelect: () => handleSelectSidebarNav('work-home'),
        });
      });

    workspace.editorDocs
      .filter((d) => d.title.toLowerCase().includes(q) || d.content.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((d) => {
        results.push({
          id: d.id,
          type: 'Editor Draft',
          title: d.title,
          subtitle: d.jurisdictionLabel,
          onSelect: () => handleSelectSidebarNav('work-editor'),
        });
      });

    JURISDICTIONS.filter((j) => j.name.toLowerCase().includes(q) || j.localRulesCode.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((j) => {
        results.push({
          id: j.id,
          type: 'Jurisdiction',
          title: j.name,
          subtitle: `${j.localRulesCode} · ${j.tier}`,
          onSelect: () => {
            handleSelectJurisdiction(j);
            handleSelectSidebarNav('practice-jurisdictions');
          },
        });
      });

    FORM_TEMPLATES.filter((t) => t.title.toLowerCase().includes(q) || t.code.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((t) => {
        results.push({
          id: t.id,
          type: 'Court Form',
          title: `${t.code} — ${t.title}`,
          subtitle: `${t.court} · ${t.category}`,
          onSelect: () => navigateTab('forms', undefined, t.id),
        });
      });

    workspace.tasks
      .filter((t) => t.title.toLowerCase().includes(q) || t.ruleCitation.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((t) => {
        results.push({
          id: t.id,
          type: 'Task',
          title: t.title,
          subtitle: `Due ${t.dueDate} · ${t.ruleCitation}`,
          onSelect: () => handleSelectSidebarNav('practice-tasks'),
        });
      });

    workspace.contacts
      .filter((c) => c.name.toLowerCase().includes(q) || c.organization.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((c) => {
        results.push({
          id: c.id,
          type: 'Contact',
          title: c.name,
          subtitle: `${c.role} · ${c.organization}`,
          onSelect: () => handleSelectSidebarNav('practice-contacts'),
        });
      });

    (workspace.rightsDocuments || [])
      .filter((d) => d.title.toLowerCase().includes(q) || d.counterparty.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((d) => {
        results.push({
          id: d.id,
          type: 'Syntax Vault',
          title: d.title,
          subtitle: `${d.stage} · ${d.jurisdiction}`,
          onSelect: () => navigateTab('rights-builder'),
        });
      });

    LEGAL_GLOSSARY.filter((g) => g.term.toLowerCase().includes(q) || g.plainLanguage.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((g) => {
        results.push({
          id: g.id,
          type: 'Glossary',
          title: g.term,
          subtitle: `${g.grammaticalRole} · ${g.contractRiskLevel} Risk`,
          onSelect: () => navigateTab('rights-builder'),
        });
      });

    ALL_STATE_CONSTITUTIONS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase() === q ||
        s.capital.toLowerCase().includes(q) ||
        s.billOfRightsCitation.toLowerCase().includes(q)
    )
      .slice(0, 4)
      .forEach((s) => {
        results.push({
          id: `state-${s.code}`,
          type: 'State Charter',
          title: `${formatStateLabel(s.name)} (${s.code}) — ${s.constitutionTitle}`,
          subtitle: `${s.billOfRightsCitation} · Common Law`,
          onSelect: () => {
            setActiveAtlasStateCode(s.code);
            navigateTab('states-atlas');
          },
        });
      });

    return results;
  }, [searchQuery, workspace]);

  // Breadcrumb label for current view
  const currentBreadcrumb = useMemo(() => {
    const map: Record<SidebarNavId, string> = {
      home: 'Home · Overview',
      'rights-builder': 'Defend Your Rights · Syntax Builder',
      'states-atlas': '50 States · Bill of Rights & Common Law',
      'practice-matters': 'Matters',
      'practice-contacts': 'Contacts',
      forms: 'Documents & GR 14 Builder',
      'work-home': 'Work · Legal AI Hub',
      'work-editor': 'Work · Document Editor',
      'work-docket': 'Work · Court Docket',
      'work-library': 'Work · Clause Library',
      grow: 'Grow · Intake Pipeline',
      'practice-tasks': 'Manage · Tasks',
      'practice-calendar': 'Manage · Calendar & Deadlines',
      'practice-activities': 'Manage · Time & Fees',
      'practice-communications': 'Manage · Communications',
      'practice-jurisdictions': 'Manage · Jurisdictions',
      'court-cases': 'Court Cases',
      'district-court': 'District Court',
      'superior-court': 'Superior Court',
      appeals: 'Appeals & Due Process',
      tools: 'Court Tools',
      'gemini-chat': 'Gemini AI Assistant',
      checkout: 'Court Packets & Plans',
      reviews: 'Reviews & PayPal Donate',
      admin: 'Owner Admin Console',
    };
    return map[activeSidebarNav] || 'Workspace';
  }, [activeSidebarNav]);

  const openMattersCount = workspace.matters.filter((m) => m.status !== 'Closed').length;
  const pendingTasksCount = workspace.tasks.filter((t) => t.status !== 'Completed').length;
  const upcomingEventsCount = workspace.events.length;
  const growLeadsCount = workspace.growLeads.filter((l) => l.stage !== 'Converted to Matter').length;
  const docketCount = workspace.docketEntries.length;

  const showPaywallBanner =
    !hasPurchased &&
    !isAdmin &&
    activeTab !== 'home' &&
    activeTab !== 'rights-builder' &&
    activeTab !== 'states-atlas' &&
    activeTab !== 'work' &&
    activeTab !== 'grow' &&
    activeTab !== 'practice' &&
    activeTab !== 'reviews' &&
    activeTab !== 'checkout';

  return (
    <div className="h-screen w-screen overflow-hidden bg-[var(--bg)] text-[var(--ink)] flex font-sans selection:bg-[var(--accent)] selection:text-[var(--bg)]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-12 right-6 z-50 bg-[#161618] text-[var(--ink)] border border-[var(--accent)] px-4 py-2.5 rounded-[4px] shadow-2xl flex items-center gap-2.5 text-xs font-mono-code animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ===================================================================
          UNIFIED PERSISTENT LEFT SIDEBAR
          =================================================================== */}
      <AppSidebar
        activeNav={activeSidebarNav}
        onSelectNav={handleSelectSidebarNav}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        activeJurisdiction={activeJurisdiction}
        onChangeJurisdiction={handleSelectJurisdiction}
        onQuickCreate={handleQuickCreate}
        onOpenInviteUsers={() => setInviteModalOpen(true)}
        openMattersCount={openMattersCount}
        pendingTasksCount={pendingTasksCount}
        upcomingEventsCount={upcomingEventsCount}
        growLeadsCount={growLeadsCount}
        docketCount={docketCount}
        isAdmin={isAdmin}
        hasPurchased={hasPurchased}
      />

      {/* ===================================================================
          RIGHT WORKSPACE SHELL (TOP UTILITY BAR + MAIN + FOOTER)
          =================================================================== */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Clean Single-Row Top Bar */}
        <header className="w-full h-13 border-b border-[var(--border)] px-3 sm:px-5 bg-[#111113] flex items-center justify-between gap-2.5 shrink-0 z-20">
          {/* Left: Mobile Drawer Button + Contextual Breadcrumb + Active Jurisdiction */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-8 h-8 rounded-[4px] border border-[var(--border)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/5 cursor-pointer shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="min-w-0 flex items-center gap-2">
              <span className="text-xs sm:text-sm font-semibold text-[var(--ink)] truncate">
                {currentBreadcrumb}
              </span>
              <span className="hidden md:inline text-[var(--border)]">·</span>
              <button
                type="button"
                onClick={() => handleSelectSidebarNav('practice-jurisdictions')}
                className="hidden md:inline-flex items-center gap-1 text-[11px] font-mono-code text-[var(--accent)] hover:underline cursor-pointer truncate max-w-[200px]"
                title="View or switch active court jurisdiction"
              >
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{activeJurisdiction.shortName}</span>
              </button>
            </div>
          </div>

          {/* Center: Global Command Search Trigger (Ctrl + K) */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden sm:flex items-center justify-between gap-3 px-3 py-1.5 w-64 lg:w-80 bg-[#0D0D0E] border border-[var(--border)] hover:border-[var(--accent)]/60 rounded-[4px] text-xs text-[var(--ink-muted)] transition-colors cursor-pointer"
            title="Search Matters, Work Chats, Editor Drafts, Jurisdictions, Forms & Tasks (Ctrl+K)"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Search workspace, rules, forms...</span>
            </span>
            <span className="text-[10px] font-mono-code text-[var(--ink-muted)] shrink-0">Ctrl K</span>
          </button>

          {/* Right: Live Timer, E-File, Serve Docs, Quick +, Auth */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Compact Live Work Timer */}
            <div className="hidden xl:flex items-center gap-1.5 px-2 py-1 rounded-[4px] bg-[#0D0D0E] border border-[var(--border)] text-[11px] font-mono-code tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              <span className="text-[var(--ink)]">{formatCompactTimer(timerSeconds)}</span>
              <button
                type="button"
                onClick={() => setTimerRunning((prev) => !prev)}
                className={`p-0.5 rounded cursor-pointer ${
                  timerRunning ? 'text-amber-300 hover:text-amber-200' : 'text-emerald-400 hover:text-emerald-300'
                }`}
                title={timerRunning ? 'Pause work timer' : 'Start work timer'}
              >
                {timerRunning ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
              </button>
              {timerSeconds > 0 && !timerRunning && (
                <button
                  type="button"
                  onClick={() => handleLogTimerToActivities(workspace.matters[0]?.id || '', 'Active workspace legal prep')}
                  className="text-[10px] text-[var(--accent)] hover:underline cursor-pointer pl-1 border-l border-[var(--border)]"
                  title="Log timer entry to Time & Fees"
                >
                  Log
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="sm:hidden w-8 h-8 rounded-[4px] border border-[var(--border)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              aria-label="Search workspace"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              id="header-efile-portal-btn"
              type="button"
              onClick={() => setIsEFileOpen(true)}
              className="px-2.5 py-1.5 text-[11px] font-mono-code font-bold bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] rounded-[4px] transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Launch Washington State Courts E-Filing Systems (KCEF / Odyssey / LINX)"
            >
              <UploadCloud className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">E-File</span>
            </button>

            <button
              id="header-serve-portal-btn"
              type="button"
              onClick={() => setIsServeOpen(true)}
              className="px-2.5 py-1.5 text-[11px] font-mono-code font-semibold bg-[#161618] hover:bg-white/[0.08] text-[var(--ink)] border border-[var(--border)] hover:border-[var(--accent)] rounded-[4px] transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Washington State Proof of Service & Service of Process Wizard (CR 4 / CR 5)"
            >
              <Send className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              <span className="hidden sm:inline">Serve</span>
            </button>

            {/* Quick Add Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setTopCreateOpen((prev) => !prev)}
                className="w-8 h-8 rounded-[4px] border border-[var(--border)] bg-[#161618] hover:border-[var(--accent)] text-[var(--ink)] flex items-center justify-center cursor-pointer"
                title="Quick Add"
                aria-label="Quick Add"
              >
                <Plus className="w-4 h-4" />
              </button>
              {topCreateOpen && (
                <div className="absolute right-0 mt-1.5 w-52 bg-[#161618] border border-[var(--border)] rounded-[4px] shadow-2xl py-1.5 z-40">
                  <button
                    type="button"
                    onClick={() => handleQuickCreate('new-work')}
                    className="w-full text-left px-3 py-1.5 text-xs text-[var(--accent)] font-semibold hover:bg-[var(--accent-soft)] flex items-center gap-2 cursor-pointer"
                  >
                    <Scale className="w-3.5 h-3.5" /> New Work AI Session
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickCreate('matters')}
                    className="w-full text-left px-3 py-1.5 text-xs text-[var(--ink)] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                  >
                    <Briefcase className="w-3.5 h-3.5" /> New Matter
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickCreate('new-lead')}
                    className="w-full text-left px-3 py-1.5 text-xs text-[var(--ink)] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                  >
                    <Sprout className="w-3.5 h-3.5" /> New Grow Intake Lead
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickCreate('new-docket')}
                    className="w-full text-left px-3 py-1.5 text-xs text-[var(--ink)] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                  >
                    <Gavel className="w-3.5 h-3.5" /> New Docket Entry
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickCreate('tasks')}
                    className="w-full text-left px-3 py-1.5 text-xs text-[var(--ink)] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                  >
                    <CheckSquare className="w-3.5 h-3.5" /> New Filing Task
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickCreate('calendar')}
                    className="w-full text-left px-3 py-1.5 text-xs text-[var(--ink)] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5" /> New Court Deadline
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickCreate('contacts')}
                    className="w-full text-left px-3 py-1.5 text-xs text-[var(--ink)] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" /> New Contact
                  </button>
                  <div className="border-t border-[var(--border)] my-1" />
                  <button
                    type="button"
                    onClick={() => handleQuickCreate('new-pleading')}
                    className="w-full text-left px-3 py-1.5 text-xs text-[var(--ink)] hover:bg-white/[0.06] flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" /> Draft GR 14 Pleading
                  </button>
                </div>
              )}
            </div>

            {/* User Sign In / Out */}
            {!user ? (
              <button
                type="button"
                onClick={loginWithGoogle}
                className="px-2.5 py-1.5 text-[11px] font-mono-code font-bold bg-white text-gray-900 rounded-[4px] hover:bg-gray-100 transition-colors cursor-pointer whitespace-nowrap"
                title="Sign In with Google to save filings & purchases"
              >
                Sign In
              </button>
            ) : (
              <div className="flex items-center gap-2 border-l border-[var(--border)] pl-2">
                <span className="text-[11px] text-[var(--ink-muted)] hidden 2xl:inline-block truncate max-w-[140px]">
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="px-2.5 py-1.5 text-[11px] font-mono-code font-semibold border border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/5 rounded-[4px] transition-colors cursor-pointer whitespace-nowrap"
                  title="Sign Out"
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Paywall Alert Banner (Only on gated court-packet tabs when unpurchased) */}
        {showPaywallBanner && (
          <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 py-1.5 text-center text-xs font-mono-code text-amber-300 flex items-center justify-center gap-2 z-10 shrink-0">
            <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="font-bold">COURT PACKET ACCESS LOCKED:</span>
            <span className="text-gray-200 hidden sm:inline">
              Drafting &amp; Work AI are open; an active court pass unlocks official watermark-free packet exports.
            </span>
            <button
              type="button"
              onClick={() => navigateTab('checkout')}
              className="underline font-bold text-amber-300 hover:text-amber-200 ml-1 cursor-pointer"
            >
              Choose a Court Packet Plan &rarr;
            </button>
          </div>
        )}

        {/* ===================================================================
            MAIN CONTENT VIEW
            =================================================================== */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 w-full relative z-10">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'home' && (
              <HomeView
                onNavigate={(tab, toolOption) => navigateTab(tab, toolOption)}
                onLoadPacket={handleLoadPacket}
                isAdmin={isAdmin}
                hasPurchased={hasPurchased}
                onUnlockAdmin={handleUnlockAdmin}
                onPaymentVerified={handlePurchaseSuccess}
              />
            )}

            {activeTab === 'rights-builder' && (
              <RightsSyntaxBuilderView
                documents={workspace.rightsDocuments || []}
                onUpdateDocuments={(nextDocs) =>
                  updateWorkspace({ ...workspace, rightsDocuments: nextDocs })
                }
                activeJurisdiction={activeJurisdiction}
                onSendToForms={handleLoadPacket}
                onOpenInProStudio={handleOpenInProStudio}
                onLogReviewDeadline={handleLogRightsDeadline}
                onOpenAppeals={() => navigateTab('appeals')}
                onOpenGeminiChat={() => navigateTab('gemini-chat')}
                onOpenStatesAtlas={() => navigateTab('states-atlas')}
                activeDocIdOverride={activeRightsDocId}
                onNotify={showToast}
              />
            )}

            {activeTab === 'states-atlas' && (
              <FiftyStatesConstitutionView
                initialStateCode={activeAtlasStateCode}
                onOpenInSyntaxBuilder={handleOpenDraftInSyntaxBuilder}
                onOpenInProStudio={handleOpenInProStudio}
                onSendToForms={handleLoadPacket}
                onNotify={showToast}
              />
            )}

            {activeTab === 'work' && (
              <WorkWorkspaceView
                activeSubView={workSubView}
                onChangeSubView={setWorkSubView}
                workspace={workspace}
                onUpdateWorkspace={updateWorkspace}
                matters={workspace.matters}
                activeJurisdiction={activeJurisdiction}
                onSelectJurisdiction={handleSelectJurisdiction}
                onOpenForms={(templateId) => navigateTab('forms', undefined, templateId)}
                onOpenCourtTools={() => navigateTab('tools', 'motion-deadline')}
                onOpenAppeals={() => navigateTab('appeals')}
                activeEditorDocId={activeEditorDocId}
                hasPurchased={hasPurchased || isAdmin}
                onNotify={showToast}
              />
            )}

            {activeTab === 'grow' && (
              <ClioGrowView
                leads={workspace.growLeads}
                onUpdateLeads={(nextLeads) => updateWorkspace({ ...workspace, growLeads: nextLeads })}
                activeJurisdiction={activeJurisdiction}
                onConvertLeadToMatter={handleConvertLeadToMatter}
                onNotify={showToast}
              />
            )}

            {activeTab === 'practice' && (
              <PracticeManageView
                activeSection={practiceSection}
                onChangeSection={setPracticeSection}
                workspace={workspace}
                onUpdateWorkspace={updateWorkspace}
                activeJurisdiction={activeJurisdiction}
                onSelectActiveJurisdiction={handleSelectJurisdiction}
                triggerCreateToken={triggerCreateToken}
                onOpenMatterInForms={handleOpenMatterInForms}
                onOpenAppeals={() => navigateTab('appeals')}
                onOpenDeadlineCalculator={() => navigateTab('tools', 'motion-deadline')}
                onOpenEFile={() => setIsEFileOpen(true)}
                onOpenServe={() => setIsServeOpen(true)}
                onNotify={showToast}
                timerRunning={timerRunning}
                timerSeconds={timerSeconds}
                onToggleTimer={() => setTimerRunning((prev) => !prev)}
                onLogTimerToActivities={handleLogTimerToActivities}
              />
            )}

            {activeTab === 'court-cases' && (
              <CourtCasesView
                onNavigateToForms={() => navigateTab('forms')}
                onNavigateToCheckout={() => navigateTab('checkout')}
              />
            )}

            {activeTab === 'forms' && (
              <FormsView
                onNavigateToCheckout={() => navigateTab('checkout')}
                initialCaption={loadedCaption}
                initialFacts={loadedFacts}
                initialTemplateId={activeTemplateId}
                onOpenEFile={() => setIsEFileOpen(true)}
                onOpenServe={() => setIsServeOpen(true)}
                onOpenInProStudio={handleOpenInProStudio}
                hasPurchased={hasPurchased || isAdmin}
              />
            )}

            {activeTab === 'district-court' && (
              <DistrictCourtView
                onNavigateToForms={() => navigateTab('forms')}
                onNavigateToCases={() => navigateTab('court-cases')}
                onNavigateToCheckout={() => navigateTab('checkout')}
              />
            )}

            {activeTab === 'superior-court' && (
              <SuperiorCourtView
                onNavigateToForms={() => navigateTab('forms')}
                onNavigateToCases={() => navigateTab('court-cases')}
                onNavigateToCheckout={() => navigateTab('checkout')}
                onOpenDeadlineCalculator={() => navigateTab('tools', 'motion-deadline')}
              />
            )}

            {activeTab === 'appeals' && (
              <AppealsDueProcessView
                onNavigateToForms={(templateId) => navigateTab('forms', undefined, templateId)}
                onNavigateToCheckout={() => navigateTab('checkout')}
                onLogAppealToWorkspace={handleLogAppealToWorkspace}
                onOpenInProStudio={handleOpenInProStudio}
                activeJurisdiction={activeJurisdiction}
                onSelectJurisdiction={handleSelectJurisdiction}
                hasPurchased={hasPurchased || isAdmin}
              />
            )}

            {activeTab === 'checkout' && (
              <CheckoutView
                onPurchaseSuccess={handlePurchaseSuccess}
                onNavigateToClaudeChat={() => navigateTab('gemini-chat')}
                onPleadingReady={() => navigateTab('forms')}
                hasPurchased={hasPurchased}
                isAdmin={isAdmin}
              />
            )}

            {activeTab === 'tools' && (
              <CourtToolsView
                onNavigateToForms={() => navigateTab('forms')}
                onNavigateToAppeals={() => navigateTab('appeals')}
                initialTool={activeTool}
              />
            )}

            {activeTab === 'gemini-chat' && <GeminiChatBot />}

            {activeTab === 'reviews' && (
              <div className="space-y-6 animate-fade-in pb-12">
                <div className="bg-[#111113] border border-amber-400/30 rounded-xl p-6 shadow-xl">
                  <span className="text-xs font-mono-code text-amber-400 font-bold uppercase tracking-wider">
                    Community Feedback &amp; Support Hub
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-oswald font-bold uppercase text-white mt-1">
                    Washington Construction Trades &amp; Litigant Reviews
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-300 mt-1 max-w-2xl">
                    Rate our statutory pleading forms, share your Washington court experience, or contribute a PayPal donation (cfo@pugetsound.work.gd) to support ongoing development for self-represented builders and tradespeople.
                  </p>
                </div>
                <ConstructionReviewsSection onNotify={showToast} />
              </div>
            )}

            {activeTab === 'admin' && isAdmin && (
              <AdminOwnerConsole
                onSignOut={() => {
                  localStorage.removeItem('wa_admin_access');
                  setIsAdmin(false);
                  setActiveTab('home');
                  showToast('Admin session signed out');
                }}
                onNavigateToPublicApp={() => navigateTab('home')}
              />
            )}
          </div>
        </main>

        {/* Compact Status Footer */}
        <footer className="bg-[#111113] border-t border-[var(--border)] px-4 sm:px-6 py-2 flex flex-wrap justify-between items-center gap-3 shrink-0 z-20">
          <div className="label text-[var(--ink-muted)]">
            AMERICAN PRO SE BUILDER &copy; 2026 · 50-STATE RIGHTS · WORK · GROW · MANAGE
          </div>
          <div className="flex items-center gap-3">
            {isAdmin ? (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className="label flex items-center gap-1.5 text-amber-300 font-mono-code cursor-pointer hover:underline"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                <span>Owner Mode (a1retailco00)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAdminAuthModal(true)}
                className="label text-[var(--ink-muted)] hover:text-amber-300 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Lock className="w-3 h-3" />
                <span>Admin</span>
              </button>
            )}
            <span className="text-[var(--border)]">·</span>
            <button
              type="button"
              onClick={() => navigateTab('reviews')}
              className="label text-amber-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <span className="font-bold">Reviews &amp; Donate</span>
            </button>
            <span className="text-[var(--border)] hidden sm:inline">·</span>
            <span className="label text-[var(--ink-muted)] hidden sm:inline">
              RCW 9A.72.085 · CR 6 · GR 14 · GR 22 · RAP / RALJ
            </span>
          </div>
        </footer>
      </div>

      {/* ===================================================================
          GLOBAL SEARCH MODAL (Ctrl + K)
          =================================================================== */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-start justify-center pt-16 sm:pt-24 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-[#161618] border border-[var(--border)] rounded-[4px] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--border)] bg-[#111113]">
              <Search className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Matters, Work Chats, Editor Drafts, Jurisdictions, Forms, Tasks..."
                className="flex-1 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto divide-y divide-[var(--border)]">
              {searchResults.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-[var(--ink-muted)]">
                  No matching records found for &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      item.onSelect();
                      setSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-white/[0.05] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--ink)] truncate">{item.title}</div>
                      <div className="text-[11px] text-[var(--ink-muted)] truncate mt-0.5">{item.subtitle}</div>
                    </div>
                    <span className="text-[10px] font-mono-code text-[var(--accent)] shrink-0">{item.type}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODALS: E-FILE, SERVE, INVITE USERS, ADMIN AUTH
          =================================================================== */}
      <EFilePortalModal isOpen={isEFileOpen} onClose={() => setIsEFileOpen(false)} />
      <ServeModal isOpen={isServeOpen} onClose={() => setIsServeOpen(false)} />
      <InviteUsersModal
        isOpen={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        onNotify={showToast}
      />
      <AdminAuthModal
        isOpen={showAdminAuthModal}
        onClose={() => setShowAdminAuthModal(false)}
        onAuthenticated={() => {
          setShowAdminAuthModal(false);
          setIsAdmin(true);
          setHasPurchased(true);
          localStorage.setItem('wa_admin_access', 'true');
          setActiveTab('admin');
          showToast('Admin verified: a1retailco00@gmail.com');
        }}
      />
    </div>
  );
}
