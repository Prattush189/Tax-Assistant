import { Brand } from './Brand';
import { ThemeButton } from './Header';
import type { ActiveView } from '../../lib/appNavigation';
import { House, UsersRound, X, Plus, LogOut, Trash2, MessageCircle, Calculator, LayoutDashboard, Shield, CreditCard, FileText, FileSpreadsheet, Gavel, Landmark, User, Settings, AlertTriangle, Lock, Scale, ScrollText } from 'lucide-react';
import { cn } from '../../lib/utils';
import { ChatItem, NoticeItem, ItrDraft, BoardResolutionDraft, GenericProfile, BankStatementSummary, PartnershipDeedDraft, LedgerScrutinyJob } from '../../services/api';
import { TEMPLATE_TITLES } from '../board-resolutions/lib/uiModel';
import { TEMPLATE_TITLES as DEED_TEMPLATE_TITLES } from '../partnership-deeds/lib/uiModel';
import { Fragment, useState } from 'react';
import { usePreferences } from '../../hooks/usePreferences';
import { useAuth } from '../../contexts/AuthContext';
import { CalculatorTab, CALCULATOR_TABS } from '../calculator/CalculatorView';
import { ChatHistoryList } from '../chat/ChatHistoryList';

// Views that all live inside the unified "Legal" hub. The Legal nav button is
// highlighted whenever the current view is any of these.
const LEGAL_VIEWS: ReadonlySet<ActiveView> = new Set([
  'notices',
  'board_resolutions',
  'partnership_deeds',
]);

// Views that all live inside the "Books" hub. The Books nav button
// stays highlighted on any tab (bank statements, ledger scrutiny,
// CMA, or TB → BS).
const BOOKS_VIEWS: ReadonlySet<ActiveView> = new Set([
  'bank_statements',
  'ledger_scrutiny',
  'cma',
  'tb_bs',
]);

interface SidebarProps {
  isOpen: boolean;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onClose: () => void;
  chatList: ChatItem[];
  currentChatId: string | null;
  onNewChat: () => void;
  onSwitchChat: (chatId: string) => void;
  onDeleteChat: (chatId: string) => void;
  onRenameChat?: (chatId: string, title: string) => Promise<void>;
  onTogglePinChat?: (chatId: string) => Promise<void>;
  noticeList: NoticeItem[];
  currentNoticeId: string | null;
  onNewNotice: () => void;
  onSwitchNotice: (noticeId: string) => void;
  onDeleteNotice: (noticeId: string) => void;
  itrDraftList: ItrDraft[];
  currentItrDraftId: string | null;
  onNewItrDraft: () => void;
  onSwitchItrDraft: (draftId: string) => void;
  onDeleteItrDraft: (draftId: string) => void;
  boardResolutionList: BoardResolutionDraft[];
  currentBoardResolutionId: string | null;
  onNewBoardResolution: () => void;
  onSwitchBoardResolution: (draftId: string) => void;
  onDeleteBoardResolution: (draftId: string) => void;
  profileList: GenericProfile[];
  currentProfileId: string | null;
  onNewProfile: () => void;
  onSwitchProfile: (profileId: string) => void;
  onDeleteProfile: (profileId: string) => void;
  bankStatementList: BankStatementSummary[];
  currentBankStatementId: string | null;
  onNewBankStatement: () => void;
  onSwitchBankStatement: (statementId: string) => void;
  onDeleteBankStatement: (statementId: string) => void;
  ledgerScrutinyList: LedgerScrutinyJob[];
  currentLedgerScrutinyId: string | null;
  onNewLedgerScrutiny: () => void;
  onSwitchLedgerScrutiny: (jobId: string) => void;
  onDeleteLedgerScrutiny: (jobId: string) => void;
  partnershipDeedList: PartnershipDeedDraft[];
  currentPartnershipDeedId: string | null;
  onNewPartnershipDeed: () => void;
  onSwitchPartnershipDeed: (draftId: string) => void;
  onDeletePartnershipDeed: (draftId: string) => void;
  user: { id: string; email: string; name: string; role: string; plan?: string; itr_enabled?: boolean } | null;
  onLogout: () => void;
  activeView: ActiveView;
  onViewChange: (view: ActiveView) => void;
  calculatorTab: CalculatorTab;
  onCalculatorTabChange: (tab: CalculatorTab) => void;
}

const PLAN_RANK: Record<string, number> = { free: 0, pro: 1, enterprise: 2 };

type NavItem = { id: ActiveView; label: string; icon: typeof MessageCircle };

function timeAgo(dateStr: string): string {
  const istNow = Date.now() + (5.5 * 60 * 60 * 1000) + (new Date().getTimezoneOffset() * 60 * 1000);
  const then = new Date(dateStr).getTime();
  const diff = istNow - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const d = new Date(dateStr);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

function getInitials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function planLabel(plan?: string): string {
  if (plan === 'pro') return 'Pro';
  if (plan === 'enterprise') return 'Enterprise';
  return 'Free';
}

export function Sidebar({
  isOpen, onClose, isDarkMode, onToggleTheme,
  chatList, currentChatId, onNewChat, onSwitchChat, onDeleteChat, onRenameChat, onTogglePinChat,
  noticeList, currentNoticeId, onNewNotice, onSwitchNotice, onDeleteNotice,
  itrDraftList, currentItrDraftId, onNewItrDraft, onSwitchItrDraft, onDeleteItrDraft,
  boardResolutionList, currentBoardResolutionId, onNewBoardResolution, onSwitchBoardResolution, onDeleteBoardResolution,
  profileList, currentProfileId, onNewProfile, onSwitchProfile, onDeleteProfile,
  bankStatementList, currentBankStatementId, onNewBankStatement, onSwitchBankStatement, onDeleteBankStatement,
  ledgerScrutinyList, currentLedgerScrutinyId, onNewLedgerScrutiny, onSwitchLedgerScrutiny, onDeleteLedgerScrutiny,
  partnershipDeedList, currentPartnershipDeedId, onNewPartnershipDeed, onSwitchPartnershipDeed, onDeletePartnershipDeed,
  user, onLogout, activeView, onViewChange,
  calculatorTab, onCalculatorTabChange,
}: SidebarProps) {
  const { user: authUser } = useAuth();
  const userRank = PLAN_RANK[authUser?.plan ?? user?.plan ?? 'free'] ?? 0;
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDeleteChat, setPendingDeleteChat] = useState<{ id: string; title: string } | null>(null);
  const [pendingDeleteNotice, setPendingDeleteNotice] = useState<{ id: string; title: string } | null>(null);
  const [pendingDeleteItr, setPendingDeleteItr] = useState<{ id: string; title: string } | null>(null);
  const [pendingDeleteBoardResolution, setPendingDeleteBoardResolution] = useState<{ id: string; title: string } | null>(null);
  const [pendingDeleteProfile, setPendingDeleteProfile] = useState<{ id: string; title: string } | null>(null);
  const [pendingDeleteBankStatement, setPendingDeleteBankStatement] = useState<{ id: string; title: string } | null>(null);
  const [pendingDeleteLedgerScrutiny, setPendingDeleteLedgerScrutiny] = useState<{ id: string; title: string } | null>(null);
  const [pendingDeletePartnershipDeed, setPendingDeletePartnershipDeed] = useState<{ id: string; title: string } | null>(null);
  const [pendingDeleteAll, setPendingDeleteAll] = useState<{ label: string; count: number } | null>(null);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const { prefs } = usePreferences();

  const handleDelete = async (e: React.MouseEvent, chatId: string) => {
    e.stopPropagation();
    if (prefs.confirmBeforeDeletingChats) {
      const chat = chatList.find(c => c.id === chatId);
      setPendingDeleteChat({ id: chatId, title: chat?.title || 'this chat' });
      return;
    }
    await performDelete(chatId);
  };

  const performDelete = async (chatId: string) => {
    setDeletingId(chatId);
    try {
      await onDeleteChat(chatId);
    } finally {
      setDeletingId(null);
      setPendingDeleteChat(null);
    }
  };

  const handleDeleteNotice = (e: React.MouseEvent, noticeId: string) => {
    e.stopPropagation();
    if (prefs.confirmBeforeDeletingChats) {
      const notice = noticeList.find(n => n.id === noticeId);
      setPendingDeleteNotice({ id: noticeId, title: notice?.title || 'this draft' });
      return;
    }
    performDeleteNotice(noticeId);
  };

  const performDeleteNotice = async (noticeId: string) => {
    setDeletingId(noticeId);
    try {
      await onDeleteNotice(noticeId);
    } finally {
      setDeletingId(null);
      setPendingDeleteNotice(null);
    }
  };

  const handleNavClick = (view: ActiveView) => {
    onViewChange(view);
    onClose();
  };

  const handleDeleteItr = (e: React.MouseEvent, draftId: string) => {
    e.stopPropagation();
    if (prefs.confirmBeforeDeletingChats) {
      const draft = itrDraftList.find((d) => d.id === draftId);
      setPendingDeleteItr({ id: draftId, title: draft?.name || 'this draft' });
      return;
    }
    performDeleteItr(draftId);
  };

  const performDeleteItr = async (draftId: string) => {
    setDeletingId(draftId);
    try {
      await onDeleteItrDraft(draftId);
    } finally {
      setDeletingId(null);
      setPendingDeleteItr(null);
    }
  };

  const handleDeleteBoardResolution = (e: React.MouseEvent, draftId: string) => {
    e.stopPropagation();
    if (prefs.confirmBeforeDeletingChats) {
      const draft = boardResolutionList.find((d) => d.id === draftId);
      setPendingDeleteBoardResolution({ id: draftId, title: draft?.name || 'this draft' });
      return;
    }
    performDeleteBoardResolution(draftId);
  };

  const performDeleteBoardResolution = async (draftId: string) => {
    setDeletingId(draftId);
    try {
      await onDeleteBoardResolution(draftId);
    } finally {
      setDeletingId(null);
      setPendingDeleteBoardResolution(null);
    }
  };

  const handleDeleteProfile = (e: React.MouseEvent, profileId: string) => {
    e.stopPropagation();
    if (prefs.confirmBeforeDeletingChats) {
      const profile = profileList.find((p) => p.id === profileId);
      setPendingDeleteProfile({ id: profileId, title: profile?.name || 'this profile' });
      return;
    }
    performDeleteProfile(profileId);
  };

  const performDeleteProfile = async (profileId: string) => {
    setDeletingId(profileId);
    try {
      await onDeleteProfile(profileId);
    } finally {
      setDeletingId(null);
      setPendingDeleteProfile(null);
    }
  };

  const handleDeletePartnershipDeed = (e: React.MouseEvent, draftId: string) => {
    e.stopPropagation();
    if (prefs.confirmBeforeDeletingChats) {
      const draft = partnershipDeedList.find((d) => d.id === draftId);
      setPendingDeletePartnershipDeed({ id: draftId, title: draft?.name || 'this draft' });
      return;
    }
    performDeletePartnershipDeed(draftId);
  };

  const performDeletePartnershipDeed = async (draftId: string) => {
    setDeletingId(draftId);
    try {
      await onDeletePartnershipDeed(draftId);
    } finally {
      setDeletingId(null);
      setPendingDeletePartnershipDeed(null);
    }
  };

  const handleDeleteBankStatement = (e: React.MouseEvent, statementId: string) => {
    e.stopPropagation();
    if (prefs.confirmBeforeDeletingChats) {
      const stmt = bankStatementList.find((s) => s.id === statementId);
      setPendingDeleteBankStatement({ id: statementId, title: stmt?.name || 'this statement' });
      return;
    }
    performDeleteBankStatement(statementId);
  };

  const performDeleteBankStatement = async (statementId: string) => {
    setDeletingId(statementId);
    try {
      await onDeleteBankStatement(statementId);
    } finally {
      setDeletingId(null);
      setPendingDeleteBankStatement(null);
    }
  };

  const handleDeleteLedgerScrutiny = (e: React.MouseEvent, jobId: string) => {
    e.stopPropagation();
    // Refuse to delete a ledger that's still extracting / scrutinizing —
    // the server-side handler keeps running on disconnect and a delete
    // mid-run leaves orphaned cost. Match the ScrutinyReport guard.
    const job = ledgerScrutinyList.find((j) => j.id === jobId);
    if (job && (job.status === 'extracting' || job.status === 'scrutinizing' || job.status === 'pending')) {
      return;
    }
    if (prefs.confirmBeforeDeletingChats) {
      setPendingDeleteLedgerScrutiny({ id: jobId, title: job?.partyName ?? job?.name ?? 'this scrutiny' });
      return;
    }
    performDeleteLedgerScrutiny(jobId);
  };

  const performDeleteLedgerScrutiny = async (jobId: string) => {
    setDeletingId(jobId);
    try {
      await onDeleteLedgerScrutiny(jobId);
    } finally {
      setDeletingId(null);
      setPendingDeleteLedgerScrutiny(null);
    }
  };

  // Maps the active list view to its plural label, current items, and per-item
  // delete handler. Anything not listed (calc, dashboard, admin, plan,
  // settings) returns null — the Delete All button hides for those views.
  const deleteAllTarget = (() => {
    switch (activeView) {
      case 'chat':
        return { label: 'chats', items: chatList.map(c => c.id), del: onDeleteChat };
      case 'notices':
        return { label: 'notice drafts', items: noticeList.map(n => n.id), del: onDeleteNotice };
      case 'itr':
        return { label: 'ITR drafts', items: itrDraftList.map(d => d.id), del: onDeleteItrDraft };
      case 'board_resolutions':
        return { label: 'resolution drafts', items: boardResolutionList.map(d => d.id), del: onDeleteBoardResolution };
      case 'partnership_deeds':
        return { label: 'partnership deed drafts', items: partnershipDeedList.map(d => d.id), del: onDeletePartnershipDeed };
      case 'profile':
        return { label: 'profiles', items: profileList.map(p => p.id), del: onDeleteProfile };
      case 'bank_statements':
        return { label: 'statements', items: bankStatementList.map(s => s.id), del: onDeleteBankStatement };
      case 'ledger_scrutiny':
        // Skip in-progress jobs from "Delete all" — same reason as the
        // per-row guard. Filter rather than refuse so a user with both
        // running and finished jobs can still bulk-clean the finished ones.
        return {
          label: 'ledger scrutinies',
          items: ledgerScrutinyList.filter(j => j.status !== 'extracting' && j.status !== 'scrutinizing' && j.status !== 'pending').map(j => j.id),
          del: onDeleteLedgerScrutiny,
        };
      default:
        return null;
    }
  })();

  const performDeleteAll = async () => {
    if (!deleteAllTarget) return;
    setIsDeletingAll(true);
    try {
      // Parallel deletes via the existing per-item handlers — N round-trips
      // but they fire concurrently. allSettled so a single failure doesn't
      // strand the rest. Per-item handlers update local list state, so the
      // sidebar empties as the requests resolve.
      await Promise.allSettled(deleteAllTarget.items.map(id => deleteAllTarget.del(id)));
    } finally {
      setIsDeletingAll(false);
      setPendingDeleteAll(null);
    }
  };

  const navItems: NavItem[] = [
    { id: 'home', label: 'Home', icon: House },
    { id: 'chat', label: 'Ask Smartbiz', icon: MessageCircle },
    { id: 'profile', label: 'Profiles', icon: UsersRound },
    { id: 'calculator', label: 'Calculators', icon: Calculator },
    { id: 'bank_statements', label: 'Books', icon: Landmark },
    { id: 'notices', label: 'Legal', icon: Scale },
  ];
  if (user?.role === 'admin' || user?.itr_enabled) navItems.push({ id: 'itr', label: 'ITR', icon: FileSpreadsheet });
  navItems.push({ id: 'dashboard', label: 'Tax summary', icon: LayoutDashboard });
  if (user?.role === 'admin') navItems.push({ id: 'admin', label: 'Admin', icon: Shield });

  const newActions: Partial<Record<ActiveView, [string, () => void]>> = {
    chat: ['New chat', onNewChat],
    notices: ['New notice', onNewNotice],
    itr: ['New ITR draft', onNewItrDraft],
    board_resolutions: ['New resolution', onNewBoardResolution],
    partnership_deeds: ['New deed', onNewPartnershipDeed],
    profile: ['New profile', onNewProfile],
    bank_statements: ['Upload statement', onNewBankStatement],
    ledger_scrutiny: ['Upload ledger', onNewLedgerScrutiny],
  };
  const newAction = newActions[activeView];
  const section = LEGAL_VIEWS.has(activeView) ? 'notices'
    : BOOKS_VIEWS.has(activeView) ? 'bank_statements' : activeView;

  return (
    <aside id="workspace-sidebar" aria-label="Workspace"
      className={cn(
        'fixed inset-y-0 left-0 z-50 w-64 max-w-full shrink-0 bg-rail transition-transform duration-200 lg:relative lg:visible lg:translate-x-0',
        isOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'
      )}>
      <div className="workspace-rail dark flex h-full min-h-0 flex-col">
        <div className="flex items-center justify-between px-5 py-4">
          <button onClick={() => handleNavClick('home')} aria-label="Smartbiz AI home" className="flex">
            <Brand className="text-xl" />
          </button>
          <button aria-label="Close menu" onClick={onClose} className="rounded-lg p-2 hover:bg-white/10 lg:hidden">
            <X className="size-5" />
          </button>
          <div className="hidden lg:block"><ThemeButton isDarkMode={isDarkMode} onToggleTheme={onToggleTheme} /></div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          <nav aria-label="Main navigation" className="space-y-0.5">
            {navItems.map(({ id, icon: Icon, label }) => (
              <Fragment key={id}>
                {id === 'calculator' && <h2 className="px-3 pt-4 pb-1 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">Tools</h2>}
                <button
                  onClick={() => handleNavClick(id)}
                  aria-current={section === id ? 'page' : undefined}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
                    section === id
                      ? 'bg-rail-accent/15 text-rail-accent shadow-[inset_3px_0_var(--rail-accent)]'
                      : 'text-gray-100 hover:bg-white/10'
                  )}>
                  <Icon className="size-[17px]" />
                  {label}
                </button>
              </Fragment>
            ))}
          </nav>

          {newAction && (
            <button onClick={() => { newAction[1](); onClose(); }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-rail-accent px-3 py-2.5 text-sm font-semibold text-navy hover:brightness-105">
              <Plus className="size-4" />{newAction[0]}
            </button>
          )}
          {(newAction || activeView === 'calculator') && (
            <div className="mt-3">
              {activeView === 'chat' ? (
                <ChatHistoryList
                  chatList={chatList}
                  currentChatId={currentChatId}
                  deletingId={deletingId}
                  onSwitch={(id) => { onSwitchChat(id); onClose(); }}
                  onDelete={handleDelete}
                  onRename={onRenameChat}
                  onTogglePin={onTogglePinChat}
                />
              ) : activeView === 'notices' ? (
                <>
                  <h2 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider px-2 py-2">Saved Drafts</h2>
                  {noticeList.length === 0 ? (
                    <p className="text-sm text-gray-400 dark:text-gray-500 px-3 py-4 text-center">No drafts yet. Generate one!</p>
                  ) : (
                    <div className="space-y-0.5">
                      {noticeList.map((notice) => {
                        const isActive = currentNoticeId === notice.id;
                        const isGenerating = notice.status === 'generating';
                        const isError = notice.status === 'error';
                        return (
                          <div key={notice.id} className="relative group">
                            <button
                              onClick={() => { onSwitchNotice(notice.id); onClose(); }}
                              className={cn(
                                "w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all pr-8",
                                isActive
                                  ? "bg-emerald-50 dark:bg-emerald-900/15 text-emerald-700 dark:text-emerald-300"
                                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                              )}
                            >
                              <FileText className={cn(
                                "w-4 h-4 shrink-0",
                                isActive ? "text-rail-accent" : "text-gray-300 dark:text-gray-600"
                              )} />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{notice.title || 'Untitled'}</p>
                                <div className="flex items-center gap-1.5">
                                  {isGenerating ? (
                                    <span className="text-[10px] font-medium uppercase text-emerald-600/80 dark:text-emerald-400/80 truncate flex items-center gap-1">
                                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                      generating
                                    </span>
                                  ) : isError ? (
                                    <span className="text-[10px] font-medium uppercase text-rose-600/80 dark:text-rose-400/80 truncate">error</span>
                                  ) : (
                                    <span className="text-[10px] font-medium uppercase text-emerald-600/70 dark:text-emerald-400/70">
                                      {notice.notice_type}
                                    </span>
                                  )}
                                  <span className="text-[11px] text-gray-400 dark:text-gray-500">·</span>
                                  <p className="text-[11px] text-gray-400 dark:text-gray-500">{timeAgo(notice.updated_at)}</p>
                                </div>
                              </div>
                            </button>
                            <button
                              onClick={(e) => handleDeleteNotice(e, notice.id)}
                              disabled={deletingId === notice.id || isGenerating}
                              title={isGenerating ? "Can't delete while the notice is generating" : 'Delete notice draft'}
                              aria-label="Delete notice draft"
                              className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-500" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : activeView === 'profile' ? (
                <>
                  <h2 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider px-2 py-2">Profiles</h2>
                  {profileList.length === 0 ? (
                    <p className="text-sm text-gray-400 dark:text-gray-500 px-3 py-4 text-center">No profiles yet. Create one!</p>
                  ) : (
                    <div className="space-y-0.5">
                      {profileList.map((profile) => {
                        const isActive = currentProfileId === profile.id;
                        return (
                          <div key={profile.id} className="relative group">
                            <button
                              onClick={() => { onSwitchProfile(profile.id); onClose(); }}
                              className={cn(
                                "w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all pr-8",
                                isActive
                                  ? "bg-emerald-50 dark:bg-emerald-900/15 text-emerald-700 dark:text-emerald-300"
                                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                              )}
                            >
                              <User className={cn(
                                "w-4 h-4 shrink-0",
                                isActive ? "text-emerald-500" : "text-gray-300 dark:text-gray-600"
                              )} />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{profile.name}</p>
                                <p className="text-[11px] text-gray-400 dark:text-gray-500">{timeAgo(profile.updated_at)}</p>
                              </div>
                            </button>
                            <button
                              onClick={(e) => handleDeleteProfile(e, profile.id)}
                              disabled={deletingId === profile.id}
                              title="Delete profile"
                              aria-label="Delete profile"
                              className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-500" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : activeView === 'itr' ? (
                <>
                  <h2 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider px-2 py-2">ITR Drafts</h2>
                  {itrDraftList.length === 0 ? (
                    <p className="text-sm text-gray-400 dark:text-gray-500 px-3 py-4 text-center">No drafts yet. Start one!</p>
                  ) : (
                    <div className="space-y-0.5">
                      {itrDraftList.map((draft) => {
                        const isActive = currentItrDraftId === draft.id;
                        return (
                          <div key={draft.id} className="relative group">
                            <button
                              onClick={() => { onSwitchItrDraft(draft.id); onClose(); }}
                              className={cn(
                                "w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all pr-8",
                                isActive
                                  ? "bg-emerald-50 dark:bg-emerald-900/15 text-emerald-700 dark:text-emerald-300"
                                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                              )}
                            >
                              <FileSpreadsheet className={cn(
                                "w-4 h-4 shrink-0",
                                isActive ? "text-emerald-500" : "text-gray-300 dark:text-gray-600"
                              )} />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{draft.name}</p>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-medium uppercase text-emerald-600/70 dark:text-emerald-400/70">
                                    {draft.form_type} · AY {draft.assessment_year}
                                  </span>
                                  <span className="text-[11px] text-gray-400 dark:text-gray-500">·</span>
                                  <p className="text-[11px] text-gray-400 dark:text-gray-500">{timeAgo(draft.updated_at)}</p>
                                </div>
                              </div>
                            </button>
                            <button
                              onClick={(e) => handleDeleteItr(e, draft.id)}
                              disabled={deletingId === draft.id}
                              title="Delete ITR draft"
                              aria-label="Delete ITR draft"
                              className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-500" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : activeView === 'board_resolutions' ? (
                <>
                  <h2 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider px-2 py-2">Board Resolutions</h2>
                  {boardResolutionList.length === 0 ? (
                    <p className="text-sm text-gray-400 dark:text-gray-500 px-3 py-4 text-center">No drafts yet. Start one!</p>
                  ) : (
                    <div className="space-y-0.5">
                      {boardResolutionList.map((draft) => {
                        const isActive = currentBoardResolutionId === draft.id;
                        return (
                          <div key={draft.id} className="relative group">
                            <button
                              onClick={() => { onSwitchBoardResolution(draft.id); onClose(); }}
                              className={cn(
                                "w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all pr-8",
                                isActive
                                  ? "bg-emerald-50 dark:bg-emerald-900/15 text-emerald-700 dark:text-emerald-300"
                                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                              )}
                            >
                              <Gavel className={cn(
                                "w-4 h-4 shrink-0",
                                isActive ? "text-emerald-500" : "text-gray-300 dark:text-gray-600"
                              )} />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{draft.name}</p>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-medium uppercase text-emerald-600/70 dark:text-emerald-400/70 truncate">
                                    {TEMPLATE_TITLES[draft.template_id]}
                                  </span>
                                  <span className="text-[11px] text-gray-400 dark:text-gray-500">·</span>
                                  <p className="text-[11px] text-gray-400 dark:text-gray-500">{timeAgo(draft.updated_at)}</p>
                                </div>
                              </div>
                            </button>
                            <button
                              onClick={(e) => handleDeleteBoardResolution(e, draft.id)}
                              disabled={deletingId === draft.id}
                              title="Delete resolution"
                              aria-label="Delete resolution"
                              className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-500" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : activeView === 'partnership_deeds' ? (
                <>
                  <h2 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider px-2 py-2">Partnership Deeds</h2>
                  {partnershipDeedList.length === 0 ? (
                    <p className="text-sm text-gray-400 dark:text-gray-500 px-3 py-4 text-center">No drafts yet. Start one!</p>
                  ) : (
                    <div className="space-y-0.5">
                      {partnershipDeedList.map((draft) => {
                        const isActive = currentPartnershipDeedId === draft.id;
                        const isGenerating = draft.status === 'generating';
                        const isError = draft.status === 'error';
                        return (
                          <div key={draft.id} className="relative group">
                            <button
                              onClick={() => { onSwitchPartnershipDeed(draft.id); onClose(); }}
                              className={cn(
                                "w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all pr-8",
                                isActive
                                  ? "bg-emerald-50 dark:bg-emerald-900/15 text-emerald-700 dark:text-emerald-300"
                                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                              )}
                            >
                              <ScrollText className={cn(
                                "w-4 h-4 shrink-0",
                                isActive ? "text-emerald-500" : "text-gray-300 dark:text-gray-600"
                              )} />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{draft.name}</p>
                                <div className="flex items-center gap-1.5">
                                  {isGenerating ? (
                                    <span className="text-[10px] font-medium uppercase text-emerald-600/80 dark:text-emerald-400/80 truncate flex items-center gap-1">
                                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                      generating
                                    </span>
                                  ) : isError ? (
                                    <span className="text-[10px] font-medium uppercase text-rose-600/80 dark:text-rose-400/80 truncate">error</span>
                                  ) : (
                                    <span className="text-[10px] font-medium uppercase text-emerald-600/70 dark:text-emerald-400/70 truncate">
                                      {DEED_TEMPLATE_TITLES[draft.template_id]}
                                    </span>
                                  )}
                                  <span className="text-[11px] text-gray-400 dark:text-gray-500">·</span>
                                  <p className="text-[11px] text-gray-400 dark:text-gray-500">{timeAgo(draft.updated_at)}</p>
                                </div>
                              </div>
                            </button>
                            <button
                              onClick={(e) => handleDeletePartnershipDeed(e, draft.id)}
                              disabled={deletingId === draft.id || isGenerating}
                              title={isGenerating ? "Can't delete while the deed is generating" : 'Delete deed'}
                              aria-label="Delete deed"
                              className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-500" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : activeView === 'bank_statements' ? (
                <>
                  <h2 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider px-2 py-2">Statements</h2>
                  {bankStatementList.length === 0 ? (
                    <p className="text-sm text-gray-400 dark:text-gray-500 px-3 py-4 text-center">No statements yet. Upload one!</p>
                  ) : (
                    <div className="space-y-0.5">
                      {bankStatementList.map((stmt) => {
                        const isActive = currentBankStatementId === stmt.id;
                        const isAnalyzing = stmt.status === 'analyzing';
                        const isError = stmt.status === 'error';
                        return (
                          <div key={stmt.id} className="relative group">
                            <button
                              onClick={() => { onSwitchBankStatement(stmt.id); onClose(); }}
                              className={cn(
                                "w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all pr-8",
                                isActive
                                  ? "bg-emerald-50 dark:bg-emerald-900/15 text-emerald-700 dark:text-emerald-300"
                                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                              )}
                            >
                              <Landmark className={cn(
                                "w-4 h-4 shrink-0",
                                isActive ? "text-emerald-500" : "text-gray-300 dark:text-gray-600"
                              )} />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{stmt.name}</p>
                                <div className="flex items-center gap-1.5">
                                  {isAnalyzing ? (
                                    <span className="text-[10px] font-medium uppercase text-emerald-600/80 dark:text-emerald-400/80 truncate flex items-center gap-1">
                                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                      analyzing
                                    </span>
                                  ) : isError ? (
                                    <span className="text-[10px] font-medium uppercase text-rose-600/80 dark:text-rose-400/80 truncate">error</span>
                                  ) : (
                                    <span className="text-[10px] font-medium uppercase text-emerald-600/70 dark:text-emerald-400/70 truncate">
                                      {stmt.txCount} txns
                                    </span>
                                  )}
                                  <span className="text-[11px] text-gray-400 dark:text-gray-500">·</span>
                                  <p className="text-[11px] text-gray-400 dark:text-gray-500">{timeAgo(stmt.updatedAt)}</p>
                                </div>
                              </div>
                            </button>
                            <button
                              onClick={(e) => handleDeleteBankStatement(e, stmt.id)}
                              disabled={deletingId === stmt.id || isAnalyzing}
                              title={isAnalyzing ? "Can't delete a statement while it's being analyzed" : 'Delete statement'}
                              aria-label="Delete statement"
                              className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-500" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : activeView === 'ledger_scrutiny' ? (
                <>
                  <h2 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider px-2 py-2">Scrutinies</h2>
                  {ledgerScrutinyList.length === 0 ? (
                    <p className="text-sm text-gray-400 dark:text-gray-500 px-3 py-4 text-center">No scrutinies yet. Upload one!</p>
                  ) : (
                    <div className="space-y-0.5">
                      {ledgerScrutinyList.map((job) => {
                        const isActive = currentLedgerScrutinyId === job.id;
                        const isRunning = job.status === 'extracting' || job.status === 'scrutinizing' || job.status === 'pending';
                        const isError = job.status === 'error';
                        return (
                          <div key={job.id} className="relative group">
                            <button
                              onClick={() => { onSwitchLedgerScrutiny(job.id); onClose(); }}
                              className={cn(
                                "w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all pr-8",
                                isActive
                                  ? "bg-emerald-50 dark:bg-emerald-900/15 text-emerald-700 dark:text-emerald-300"
                                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                              )}
                            >
                              <ScrollText className={cn(
                                "w-4 h-4 shrink-0",
                                isActive ? "text-emerald-500" : "text-gray-300 dark:text-gray-600"
                              )} />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{job.partyName ?? job.name}</p>
                                <div className="flex items-center gap-1.5">
                                  {isRunning ? (
                                    <span className="text-[10px] font-medium uppercase text-emerald-600/80 dark:text-emerald-400/80 truncate flex items-center gap-1">
                                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                      {job.status === 'scrutinizing' ? 'auditing' : job.status === 'extracting' ? 'extracting' : 'queued'}
                                    </span>
                                  ) : isError ? (
                                    <span className="text-[10px] font-medium uppercase text-rose-600/80 dark:text-rose-400/80 truncate">error</span>
                                  ) : (
                                    <span className="text-[10px] font-medium uppercase text-emerald-600/70 dark:text-emerald-400/70 truncate">
                                      {job.totalFlagsHigh}H · {job.totalFlagsWarn}W · {job.totalFlagsInfo}I
                                    </span>
                                  )}
                                  <span className="text-[11px] text-gray-400 dark:text-gray-500">·</span>
                                  <p className="text-[11px] text-gray-400 dark:text-gray-500">{timeAgo(job.updatedAt)}</p>
                                </div>
                              </div>
                            </button>
                            <button
                              onClick={(e) => handleDeleteLedgerScrutiny(e, job.id)}
                              disabled={deletingId === job.id || isRunning}
                              title={isRunning ? "Can't delete a running audit" : 'Delete audit'}
                              aria-label="Delete audit"
                              className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-500" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : activeView === 'calculator' ? (
                <>
                  <h2 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider px-2 py-2">Calculators</h2>
                  <div className="space-y-0.5">
                    {CALCULATOR_TABS.map((tab) => {
                      const isActive = calculatorTab === tab.id;
                      const isLocked = tab.pro && userRank < 1;
                      const Icon = tab.icon;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => { onCalculatorTabChange(tab.id); onClose(); }}
                          className={cn(
                            "w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all",
                            isActive
                              ? "bg-emerald-50 dark:bg-emerald-900/15 text-emerald-700 dark:text-emerald-300"
                              : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                          )}
                        >
                          <Icon className={cn(
                            "w-4 h-4 shrink-0",
                            isActive ? "text-emerald-500" : "text-gray-300 dark:text-gray-600"
                          )} />
                          <span className="flex-1 text-sm font-medium truncate">{tab.label}</span>
                          {tab.ai && (
                            <span
                              className={cn(
                                'text-[9px] font-bold tracking-wider px-1 py-0.5 rounded border leading-none shrink-0',
                                isActive
                                  ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border-emerald-300/60 dark:border-emerald-700/60'
                                  : 'bg-white/5 text-gray-300 border-white/10',
                              )}
                              title="Uses AI"
                            >AI</span>
                          )}
                          {isLocked && <Lock className="w-3 h-3 text-gray-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : null}
            </div>
          )}
          {deleteAllTarget && deleteAllTarget.items.length > 0 && (
            <button
              onClick={() => setPendingDeleteAll({ label: deleteAllTarget.label, count: deleteAllTarget.items.length })}
              className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-red-400 hover:bg-white/10">
              <Trash2 className="size-4" /> Delete all {deleteAllTarget.label}
            </button>
          )}
        </div>
        {user && (
          <div className="border-t border-white/15 p-3">
            <button onClick={() => handleNavClick('plan')}
              aria-current={activeView === 'plan' ? 'page' : undefined}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-200 hover:bg-white/10 aria-[current=page]:text-rail-accent">
              <CreditCard className="size-4" /> Plan
              <span className="ml-auto text-xs text-rail-accent">{planLabel(user.plan)}</span>
            </button>
            <div className="mt-1 flex items-center">
              <button onClick={() => handleNavClick('settings')} title="Account settings"
                aria-current={activeView === 'settings' ? 'page' : undefined}
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-2 text-left hover:bg-white/10 aria-[current=page]:bg-white/10">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-rail-accent/15 text-xs font-bold text-rail-accent">{getInitials(user.name)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{user.name}</span>
                  <span className="block text-xs text-gray-400">Settings</span>
                </span>
                <Settings className="size-4 text-gray-400" />
              </button>
              <button onClick={onLogout} aria-label="Logout" title="Logout" className="rounded-lg p-2.5 text-gray-400 hover:bg-white/10 hover:text-red-400">
                <LogOut className="size-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete notice confirmation dialog */}
      {pendingDeleteNotice && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setPendingDeleteNotice(null)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Delete draft?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 break-words">
                  "{pendingDeleteNotice.title}" will be permanently deleted.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setPendingDeleteNotice(null)}
                className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => performDeleteNotice(pendingDeleteNotice.id)}
                disabled={deletingId === pendingDeleteNotice.id}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
              >
                {deletingId === pendingDeleteNotice.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete profile confirmation dialog */}
      {pendingDeleteProfile && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setPendingDeleteProfile(null)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Delete profile?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 break-words">
                  "{pendingDeleteProfile.title}" and all its per-AY data will be permanently deleted.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setPendingDeleteProfile(null)}
                className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => performDeleteProfile(pendingDeleteProfile.id)}
                disabled={deletingId === pendingDeleteProfile.id}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
              >
                {deletingId === pendingDeleteProfile.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete ITR draft confirmation dialog */}
      {pendingDeleteItr && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setPendingDeleteItr(null)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Delete ITR draft?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 break-words">
                  "{pendingDeleteItr.title}" will be permanently deleted.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setPendingDeleteItr(null)}
                className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => performDeleteItr(pendingDeleteItr.id)}
                disabled={deletingId === pendingDeleteItr.id}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
              >
                {deletingId === pendingDeleteItr.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete board resolution confirmation dialog */}
      {pendingDeleteBoardResolution && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setPendingDeleteBoardResolution(null)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Delete resolution draft?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 break-words">
                  "{pendingDeleteBoardResolution.title}" will be permanently deleted.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setPendingDeleteBoardResolution(null)}
                className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => performDeleteBoardResolution(pendingDeleteBoardResolution.id)}
                disabled={deletingId === pendingDeleteBoardResolution.id}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
              >
                {deletingId === pendingDeleteBoardResolution.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete partnership deed confirmation dialog */}
      {pendingDeletePartnershipDeed && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setPendingDeletePartnershipDeed(null)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Delete deed draft?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 break-words">
                  "{pendingDeletePartnershipDeed.title}" will be permanently deleted.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setPendingDeletePartnershipDeed(null)}
                className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => performDeletePartnershipDeed(pendingDeletePartnershipDeed.id)}
                disabled={deletingId === pendingDeletePartnershipDeed.id}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
              >
                {deletingId === pendingDeletePartnershipDeed.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete bank statement confirmation dialog */}
      {pendingDeleteBankStatement && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setPendingDeleteBankStatement(null)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Delete statement?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 break-words">
                  "{pendingDeleteBankStatement.title}" and all its transactions will be permanently deleted.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setPendingDeleteBankStatement(null)}
                className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => performDeleteBankStatement(pendingDeleteBankStatement.id)}
                disabled={deletingId === pendingDeleteBankStatement.id}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
              >
                {deletingId === pendingDeleteBankStatement.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete ledger scrutiny confirmation dialog */}
      {pendingDeleteLedgerScrutiny && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setPendingDeleteLedgerScrutiny(null)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Delete scrutiny?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 break-words">
                  "{pendingDeleteLedgerScrutiny.title}" and all its observations will be permanently deleted.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setPendingDeleteLedgerScrutiny(null)}
                className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => performDeleteLedgerScrutiny(pendingDeleteLedgerScrutiny.id)}
                disabled={deletingId === pendingDeleteLedgerScrutiny.id}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
              >
                {deletingId === pendingDeleteLedgerScrutiny.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete-all confirmation dialog */}
      {pendingDeleteAll && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => !isDeletingAll && setPendingDeleteAll(null)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">
                  Delete all {pendingDeleteAll.label}?
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 break-words">
                  All {pendingDeleteAll.count} {pendingDeleteAll.label} will be permanently deleted. This cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setPendingDeleteAll(null)}
                disabled={isDeletingAll}
                className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() => void performDeleteAll()}
                disabled={isDeletingAll}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
              >
                {isDeletingAll ? 'Deleting…' : `Delete all ${pendingDeleteAll.count}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete chat confirmation dialog */}
      {pendingDeleteChat && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setPendingDeleteChat(null)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Delete chat?</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 break-words">
                  "{pendingDeleteChat.title}" and all its messages will be permanently deleted.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setPendingDeleteChat(null)}
                className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => performDelete(pendingDeleteChat.id)}
                disabled={deletingId === pendingDeleteChat.id}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
              >
                {deletingId === pendingDeleteChat.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
