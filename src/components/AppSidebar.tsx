import React, { useState } from 'react';
import {
  Home,
  Briefcase,
  CheckSquare,
  Calendar,
  Users,
  Clock,
  MessageSquare,
  MapPin,
  Scale,
  Building2,
  Landmark,
  FolderOpen,
  Wrench,
  Sparkles,
  Package,
  Star,
  ShieldCheck,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  X,
  Gavel,
  Sprout,
  TrendingUp,
  UserPlus,
  FileEdit,
  BookOpen,
  FileText,
} from 'lucide-react';
import { JURISDICTIONS, JurisdictionRecord } from '../data/jurisdictionsData';
import { PracticeSection } from '../types/workspaceState';

export type SidebarNavId =
  | 'home'
  | 'practice-matters'
  | 'practice-contacts'
  | 'forms'
  | 'rights-builder'
  | 'states-atlas'
  | 'work-home'
  | 'work-editor'
  | 'work-docket'
  | 'work-library'
  | 'grow'
  | 'practice-tasks'
  | 'practice-calendar'
  | 'practice-activities'
  | 'practice-communications'
  | 'practice-jurisdictions'
  | 'court-cases'
  | 'district-court'
  | 'superior-court'
  | 'appeals'
  | 'tools'
  | 'gemini-chat'
  | 'checkout'
  | 'reviews'
  | 'admin';

export type QuickCreateAction =
  | PracticeSection
  | 'new-pleading'
  | 'new-rights-audit'
  | 'new-rights-first'
  | 'new-work'
  | 'new-lead'
  | 'new-docket';

interface AppSidebarProps {
  activeNav: SidebarNavId;
  onSelectNav: (navId: SidebarNavId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeJurisdiction: JurisdictionRecord;
  onChangeJurisdiction: (jurisdiction: JurisdictionRecord) => void;
  onQuickCreate: (action: QuickCreateAction) => void;
  onOpenInviteUsers: () => void;
  openMattersCount: number;
  pendingTasksCount: number;
  upcomingEventsCount: number;
  growLeadsCount: number;
  docketCount: number;
  isAdmin: boolean;
  hasPurchased: boolean;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  activeNav,
  onSelectNav,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  activeJurisdiction,
  onChangeJurisdiction,
  onQuickCreate,
  onOpenInviteUsers,
  openMattersCount,
  pendingTasksCount,
  upcomingEventsCount,
  growLeadsCount,
  docketCount,
  isAdmin,
  hasPurchased,
}) => {
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [workExpanded, setWorkExpanded] = useState(true);
  const [manageExpanded, setManageExpanded] = useState(true);

  const handleNavClick = (id: SidebarNavId) => {
    onSelectNav(id);
    onCloseMobile();
  };

  const handleCreateAction = (action: QuickCreateAction) => {
    setCreateMenuOpen(false);
    onQuickCreate(action);
    onCloseMobile();
  };

  const isWorkActive =
    activeNav === 'work-home' ||
    activeNav === 'work-editor' ||
    activeNav === 'work-docket' ||
    activeNav === 'work-library';

  const isManageActive =
    activeNav === 'practice-tasks' ||
    activeNav === 'practice-calendar' ||
    activeNav === 'practice-activities' ||
    activeNav === 'practice-communications' ||
    activeNav === 'practice-jurisdictions';

  const primaryStack: Array<{
    id: SidebarNavId;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    { id: 'rights-builder', label: 'Rights & Syntax', icon: <ShieldCheck className="w-4 h-4 shrink-0" /> },
    { id: 'states-atlas', label: '50 States & Rights', icon: <Landmark className="w-4 h-4 shrink-0" />, count: 50 },
    { id: 'practice-matters', label: 'Matters', icon: <Briefcase className="w-4 h-4 shrink-0" />, count: openMattersCount },
    { id: 'practice-contacts', label: 'Contacts', icon: <Users className="w-4 h-4 shrink-0" /> },
    { id: 'forms', label: 'Documents', icon: <FolderOpen className="w-4 h-4 shrink-0" /> },
  ];

  const workSubItems: Array<{
    id: SidebarNavId;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    { id: 'work-editor', label: 'Editor', icon: <FileEdit className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'work-docket', label: 'Docket', icon: <Gavel className="w-3.5 h-3.5 shrink-0" />, count: docketCount },
    { id: 'work-library', label: 'Library', icon: <BookOpen className="w-3.5 h-3.5 shrink-0" /> },
  ];

  const manageSubItems: Array<{
    id: SidebarNavId;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    { id: 'practice-tasks', label: 'Tasks', icon: <CheckSquare className="w-3.5 h-3.5 shrink-0" />, count: pendingTasksCount },
    { id: 'practice-calendar', label: 'Calendar', icon: <Calendar className="w-3.5 h-3.5 shrink-0" />, count: upcomingEventsCount },
    { id: 'practice-activities', label: 'Time & Fees', icon: <Clock className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'practice-communications', label: 'Communications', icon: <MessageSquare className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'practice-jurisdictions', label: 'Jurisdictions', icon: <MapPin className="w-3.5 h-3.5 shrink-0" /> },
  ];

  const courtSuiteItems: Array<{
    id: SidebarNavId;
    label: string;
    icon: React.ReactNode;
    accentText?: string;
  }> = [
    { id: 'home', label: 'Home', icon: <Home className="w-4 h-4 shrink-0" /> },
    { id: 'court-cases', label: 'Court Cases', icon: <Gavel className="w-4 h-4 shrink-0" /> },
    { id: 'district-court', label: 'District Court', icon: <Building2 className="w-4 h-4 shrink-0" /> },
    { id: 'superior-court', label: 'Superior Court', icon: <Landmark className="w-4 h-4 shrink-0" /> },
    { id: 'appeals', label: 'Appeals & Due Process', icon: <Scale className="w-4 h-4 shrink-0" /> },
    { id: 'tools', label: 'Court Tools', icon: <Wrench className="w-4 h-4 shrink-0" /> },
    { id: 'gemini-chat', label: 'Gemini AI', icon: <Sparkles className="w-4 h-4 shrink-0" /> },
    {
      id: 'checkout',
      label: 'Court Packets',
      icon: <Package className="w-4 h-4 shrink-0" />,
      accentText: hasPurchased || isAdmin ? 'Active' : '$99',
    },
    { id: 'reviews', label: 'Reviews & Donate', icon: <Star className="w-4 h-4 shrink-0" /> },
    { id: 'admin', label: isAdmin ? 'Admin Console' : 'Admin', icon: <ShieldCheck className="w-4 h-4 shrink-0" /> },
  ];

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#111113] border-r border-[var(--border)] text-[var(--ink)] select-none">
      {/* Brand Lockup + Collapse Toggle */}
      <div className="px-3 py-3 border-b border-[var(--border)] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left"
          title="American Pro Se Builder Home"
        >
          <div className="w-9 h-9 rounded-[6px] overflow-hidden shrink-0 border border-[var(--accent)]/40 bg-[#0D0D0E] flex items-center justify-center">
            <img
              src="/src/assets/images/american_pro_se_square_icon_1798209891192.jpg"
              alt="American Pro Se Builder App Icon"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-oswald text-base font-bold uppercase tracking-wide text-[var(--ink)] leading-tight truncate">
                American Pro Se Builder
              </div>
              <div className="text-[10px] font-mono-code text-[var(--ink-muted)] truncate">
                Work · Grow · Manage
              </div>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden lg:flex w-7 h-7 items-center justify-center rounded-[4px] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/5 transition-colors cursor-pointer shrink-0"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden w-8 h-8 flex items-center justify-center rounded-[4px] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/5 cursor-pointer shrink-0"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Create Button */}
      <div className="px-3 pt-3 pb-2 relative shrink-0">
        <button
          type="button"
          onClick={() => setCreateMenuOpen((prev) => !prev)}
          className={`w-full py-2 px-3 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] font-mono-code text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
            collapsed ? 'px-0' : ''
          }`}
          title="Create New Work Session, Matter, Task, Deadline, Lead, Docket, or Pleading"
        >
          <Plus className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Create New</span>}
        </button>

        {createMenuOpen && (
          <div
            className={`absolute z-40 mt-1.5 bg-[#161618] border border-[var(--border)] rounded-[4px] shadow-2xl py-1.5 ${
              collapsed ? 'left-14 top-2 w-56' : 'left-3 right-3'
            }`}
          >
            <div className="px-3 py-1 text-[10px] font-mono-code text-[var(--ink-muted)] border-b border-[var(--border)]">
              Quick Add to Workspace
            </div>
            <button
              type="button"
              onClick={() => handleCreateAction('new-work')}
              className="w-full text-left px-3 py-2 text-xs text-[var(--accent)] font-semibold hover:bg-[var(--accent-soft)] flex items-center gap-2 cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>New Work AI Session</span>
            </button>
            <button
              type="button"
              onClick={() => handleCreateAction('matters')}
              className="w-full text-left px-3 py-2 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] flex items-center gap-2 cursor-pointer"
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>New Legal Matter</span>
            </button>
            <button
              type="button"
              onClick={() => handleCreateAction('new-lead')}
              className="w-full text-left px-3 py-2 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] flex items-center gap-2 cursor-pointer"
            >
              <Sprout className="w-3.5 h-3.5" />
              <span>New Grow Intake Lead</span>
            </button>
            <button
              type="button"
              onClick={() => handleCreateAction('new-docket')}
              className="w-full text-left px-3 py-2 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] flex items-center gap-2 cursor-pointer"
            >
              <Gavel className="w-3.5 h-3.5" />
              <span>New Docket Filing</span>
            </button>
            <button
              type="button"
              onClick={() => handleCreateAction('tasks')}
              className="w-full text-left px-3 py-2 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] flex items-center gap-2 cursor-pointer"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>New Filing Task</span>
            </button>
            <button
              type="button"
              onClick={() => handleCreateAction('calendar')}
              className="w-full text-left px-3 py-2 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] flex items-center gap-2 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>New Court Deadline</span>
            </button>
            <div className="border-t border-[var(--border)] my-1" />
            <button
              type="button"
              onClick={() => handleCreateAction('new-rights-audit')}
              className="w-full text-left px-3 py-2 text-xs text-[var(--accent)] font-semibold hover:bg-[var(--accent-soft)] flex items-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Audit Contract / Rights</span>
            </button>
            <button
              type="button"
              onClick={() => handleCreateAction('new-rights-first')}
              className="w-full text-left px-3 py-2 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] flex items-center gap-2 cursor-pointer"
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>50-State Rights Notice</span>
            </button>
            <button
              type="button"
              onClick={() => handleCreateAction('new-pleading')}
              className="w-full text-left px-3 py-2 text-xs text-[var(--ink)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] flex items-center gap-2 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Draft Court Pleading</span>
            </button>
          </div>
        )}
      </div>

      {/* Embedded Active Jurisdiction Switcher */}
      {!collapsed ? (
        <div className="px-3 py-2 border-b border-[var(--border)] shrink-0 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-mono-code text-[var(--ink-muted)]">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[var(--accent)]" />
              <span>Active Jurisdiction</span>
            </span>
            <button
              type="button"
              onClick={() => handleNavClick('practice-jurisdictions')}
              className="text-[var(--accent)] hover:underline cursor-pointer"
            >
              All ({JURISDICTIONS.length})
            </button>
          </div>
          <select
            aria-label="Active Court Jurisdiction"
            value={activeJurisdiction.id}
            onChange={(e) => {
              const found = JURISDICTIONS.find((j) => j.id === e.target.value);
              if (found) onChangeJurisdiction(found);
            }}
            className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] px-2.5 py-1.5 text-xs font-mono-code text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] cursor-pointer"
          >
            {JURISDICTIONS.map((j) => (
              <option key={j.id} value={j.id} className="bg-[#161618] text-[var(--ink)]">
                {j.shortName}
              </option>
            ))}
          </select>
          <div className="text-[10px] font-mono-code text-[var(--ink-muted)] truncate">
            {activeJurisdiction.localRulesCode} · {activeJurisdiction.courtLevel}
          </div>
        </div>
      ) : (
        <div className="px-2 py-2 border-b border-[var(--border)] flex justify-center shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('practice-jurisdictions')}
            className={`w-10 h-9 rounded-[4px] flex items-center justify-center transition-colors cursor-pointer ${
              activeNav === 'practice-jurisdictions'
                ? 'bg-[var(--accent)] text-[#0D0D0E]'
                : 'text-[var(--accent)] hover:bg-white/5'
            }`}
            title={`Active Jurisdiction: ${activeJurisdiction.shortName}`}
          >
            <MapPin className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Unified Scrollable Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-2" aria-label="Unified Workspace Navigation">
        {/* Image Stack Top: Matters, Contacts, Documents */}
        <div className="space-y-0.5">
          {primaryStack.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center justify-between gap-2 rounded-[4px] transition-colors cursor-pointer whitespace-nowrap ${
                  collapsed ? 'justify-center px-0 py-2.5' : 'px-2.5 py-2'
                } ${
                  isActive
                    ? 'bg-[var(--accent)] text-[#0D0D0E] font-semibold'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.05]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {item.icon}
                  {!collapsed && <span className="text-xs truncate">{item.label}</span>}
                </span>
                {!collapsed && typeof item.count === 'number' && (
                  <span
                    className={`text-[11px] font-mono-code tabular-nums shrink-0 ${
                      isActive ? 'text-[#0D0D0E]/80 font-bold' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="border-t border-[var(--border)] my-1.5" />

        {/* Image Stack Middle: Work (Editor, Docket, Library), Grow, Manage */}
        <div className="space-y-0.5">
          {/* Expandable Work Group */}
          <div
            className={`w-full flex items-center justify-between rounded-[4px] transition-colors ${
              activeNav === 'work-home'
                ? 'bg-[var(--accent)] text-[#0D0D0E] font-semibold'
                : isWorkActive
                ? 'bg-white/[0.07] text-[var(--ink)] font-semibold'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.05]'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                handleNavClick('work-home');
                if (!workExpanded) setWorkExpanded(true);
              }}
              title={collapsed ? 'Work AI Legal Hub' : undefined}
              className={`flex-1 flex items-center gap-2.5 min-w-0 cursor-pointer whitespace-nowrap ${
                collapsed ? 'justify-center px-0 py-2.5' : 'px-2.5 py-2'
              }`}
            >
              <Scale className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="text-xs truncate">Work</span>}
            </button>
            {!collapsed && (
              <button
                type="button"
                onClick={() => setWorkExpanded((prev) => !prev)}
                className={`p-2 cursor-pointer transition-colors ${
                  activeNav === 'work-home'
                    ? 'text-[#0D0D0E]/80 hover:text-[#0D0D0E]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
                aria-label={workExpanded ? 'Collapse Work menu' : 'Expand Work menu'}
              >
                {workExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>

          {!collapsed && workExpanded && (
            <div className="pl-5 space-y-0.5 pt-0.5">
              {workSubItems.map((sub) => {
                const isActive = activeNav === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleNavClick(sub.id)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[4px] transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[var(--accent)] text-[#0D0D0E] font-semibold'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.05]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {sub.icon}
                      <span className="text-xs truncate">{sub.label}</span>
                    </span>
                    {typeof sub.count === 'number' && (
                      <span
                        className={`text-[11px] font-mono-code tabular-nums shrink-0 ${
                          isActive ? 'text-[#0D0D0E]/80 font-bold' : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {sub.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {collapsed &&
            workSubItems.map((sub) => {
              const isActive = activeNav === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => handleNavClick(sub.id)}
                  title={`Work · ${sub.label}`}
                  className={`w-full flex items-center justify-center py-2 rounded-[4px] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[var(--accent)] text-[#0D0D0E]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.05]'
                  }`}
                >
                  {sub.icon}
                </button>
              );
            })}

          {/* Grow */}
          <button
            type="button"
            onClick={() => handleNavClick('grow')}
            title={collapsed ? 'Grow — Client Intake Pipeline' : undefined}
            className={`w-full flex items-center justify-between gap-2 rounded-[4px] transition-colors cursor-pointer whitespace-nowrap ${
              collapsed ? 'justify-center px-0 py-2.5' : 'px-2.5 py-2'
            } ${
              activeNav === 'grow'
                ? 'bg-[var(--accent)] text-[#0D0D0E] font-semibold'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.05]'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Sprout className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="text-xs truncate">Grow</span>}
            </span>
            {!collapsed && growLeadsCount > 0 && (
              <span
                className={`text-[11px] font-mono-code tabular-nums shrink-0 ${
                  activeNav === 'grow' ? 'text-[#0D0D0E]/80 font-bold' : 'text-[var(--ink-muted)]'
                }`}
              >
                {growLeadsCount}
              </span>
            )}
          </button>

          {/* Expandable Manage Group */}
          <div
            className={`w-full flex items-center justify-between rounded-[4px] transition-colors ${
              isManageActive
                ? 'bg-white/[0.07] text-[var(--ink)] font-semibold'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.05]'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                handleNavClick('practice-tasks');
                if (!manageExpanded) setManageExpanded(true);
              }}
              title={collapsed ? 'Manage — Tasks, Calendar, Fees & Jurisdictions' : undefined}
              className={`flex-1 flex items-center gap-2.5 min-w-0 cursor-pointer whitespace-nowrap ${
                collapsed ? 'justify-center px-0 py-2.5' : 'px-2.5 py-2'
              }`}
            >
              <TrendingUp className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="text-xs truncate">Manage</span>}
            </button>
            {!collapsed && (
              <button
                type="button"
                onClick={() => setManageExpanded((prev) => !prev)}
                className="p-2 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer transition-colors"
                aria-label={manageExpanded ? 'Collapse Manage menu' : 'Expand Manage menu'}
              >
                {manageExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>

          {!collapsed && manageExpanded && (
            <div className="pl-5 space-y-0.5 pt-0.5">
              {manageSubItems.map((sub) => {
                const isActive = activeNav === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleNavClick(sub.id)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[4px] transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[var(--accent)] text-[#0D0D0E] font-semibold'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.05]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {sub.icon}
                      <span className="text-xs truncate">{sub.label}</span>
                    </span>
                    {typeof sub.count === 'number' && (
                      <span
                        className={`text-[11px] font-mono-code tabular-nums shrink-0 ${
                          isActive ? 'text-[#0D0D0E]/80 font-bold' : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {sub.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-[var(--border)] my-1.5" />

        {/* Original Washington Court Suite Tabs — Unified inside Sidebar */}
        <div className="space-y-0.5">
          {!collapsed && (
            <div className="px-2.5 pb-1 text-[10px] font-mono-code font-semibold tracking-wider text-[var(--ink-muted)]">
              Washington Court Suite
            </div>
          )}
          {courtSuiteItems.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center justify-between gap-2 rounded-[4px] transition-colors cursor-pointer whitespace-nowrap ${
                  collapsed ? 'justify-center px-0 py-2' : 'px-2.5 py-1.5'
                } ${
                  isActive
                    ? 'bg-[var(--accent)] text-[#0D0D0E] font-semibold'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.05]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {item.icon}
                  {!collapsed && <span className="text-xs truncate">{item.label}</span>}
                </span>
                {!collapsed && item.accentText && (
                  <span
                    className={`text-[10px] font-mono-code tabular-nums shrink-0 ${
                      isActive ? 'text-[#0D0D0E] font-bold' : 'text-[var(--accent)]'
                    }`}
                  >
                    {item.accentText}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom Pinned Footer: Invite Users + Plan Card */}
      <div className="border-t border-[var(--border)] p-2.5 space-y-2.5 shrink-0 bg-[#111113]">
        <button
          type="button"
          onClick={() => {
            onOpenInviteUsers();
            onCloseMobile();
          }}
          title={collapsed ? 'Invite users' : undefined}
          className={`w-full flex items-center gap-2.5 rounded-[4px] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.05] transition-colors cursor-pointer whitespace-nowrap ${
            collapsed ? 'justify-center py-2 px-0' : 'px-2.5 py-1.5'
          }`}
        >
          <UserPlus className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="text-xs">Invite users</span>}
        </button>

        {!collapsed && (
          <div className="rounded-[4px] border border-[var(--accent)]/40 bg-[#161618] p-3 space-y-2">
            <div>
              <div className="text-xs font-bold text-[var(--ink)]">
                {hasPurchased || isAdmin ? 'Active Court Pass' : 'Free plan'}
              </div>
              <p className="text-[11px] text-[var(--ink-muted)] leading-snug mt-0.5">
                {hasPurchased || isAdmin
                  ? 'Full WA Court Suite & Work AI tools unlocked.'
                  : 'Upgrade to unlock watermark-free Court Packets.'}
              </p>
            </div>
            <div className="flex items-center gap-3 pt-0.5">
              <button
                type="button"
                onClick={() => handleNavClick('checkout')}
                className="px-3 py-1 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-[11px] font-mono-code font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                {hasPurchased || isAdmin ? 'Manage' : 'Upgrade'}
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('reviews')}
                className="text-[11px] text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
              >
                Speak to us
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:block shrink-0 h-full transition-[width] duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[252px]'
        }`}
      >
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={onCloseMobile} aria-hidden="true" />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
