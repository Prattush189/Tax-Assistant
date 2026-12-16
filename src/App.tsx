/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTheme } from './hooks/useTheme';
import { usePluginMode, usePluginParentMessage } from './hooks/usePluginMode';
import { useChatManager } from './hooks/useChatManager';
import { useNoticeDrafter } from './hooks/useNoticeDrafter';
import { useItrManager } from './hooks/useItrManager';
import { useBoardResolutionManager } from './hooks/useBoardResolutionManager';
import { usePartnershipDeedsManager } from './hooks/usePartnershipDeedsManager';
import { useCMAManager } from './hooks/useCMAManager';
import { useTbBsManager } from './hooks/useTbBsManager';
import { useProfileManager } from './hooks/useProfileManager';
import { useBankStatementManager } from './hooks/useBankStatementManager';
import { useLedgerScrutinyManager } from './hooks/useLedgerScrutinyManager';
import { useAuth } from './contexts/AuthContext';
import { AuthGuard } from './components/auth/AuthGuard';
import { AcceptInvitePage } from './components/auth/AcceptInvitePage';
import { PluginAuthBridge } from './components/auth/PluginAuthBridge';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { ChatView } from './components/chat/ChatView';
import { CalculatorView, CalculatorTab } from './components/calculator/CalculatorView';
import { DashboardView } from './components/dashboard/DashboardView';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { PlanPage } from './components/plan/PlanPage';
import { TrialExpiredWall } from './components/plan/TrialExpiredWall';
import { OfferDialog } from './components/shared/OfferDialog';
import { SettingsPage } from './components/settings/SettingsPage';
import { NoticeDrafterPage } from './components/notices/NoticeDrafterPage';
import { ItrView } from './components/itr/ItrView';
import { BoardResolutionView } from './components/board-resolutions/BoardResolutionView';
import { PartnershipDeedView } from './components/partnership-deeds/PartnershipDeedView';
import { CMAView } from './components/cma/CMAView';
import { TbBsView } from './components/tb-bs/TbBsView';
import { LegalView } from './components/legal/LegalView';
import { BankStatementView } from './components/bank-statements/BankStatementView';
import { BooksView } from './components/books/BooksView';
import { LedgerScrutinyView } from './components/ledger-scrutiny/LedgerScrutinyView';
import { ProfileView } from './components/profile/ProfileView';
import { TaxCalculatorProvider } from './contexts/TaxCalculatorContext';
import type { ParentToIframeMessage } from './lib/pluginProtocol';
import { cn } from './lib/utils';
import { Workspace } from './components/layout/Workspace';
import { isWorkspaceView, onNavigateRequest, type ActiveView } from './lib/appNavigation';

/**
 * Dispatches SET_VIEW / SET_CALCULATOR_TAB / LOGOUT into local state.
 * SET_THEME and PLUGIN_SSO are handled elsewhere.
 */
function PluginMessageDispatcher({
  setActiveView,
  setCalculatorTab,
}: {
  setActiveView: (view: ActiveView) => void;
  setCalculatorTab: (tab: CalculatorTab) => void;
}) {
  const { logout } = useAuth();

  const handleParentMessage = useCallback(
    (msg: ParentToIframeMessage) => {
      switch (msg.type) {
        case 'SET_VIEW':
          setActiveView(msg.view);
          break;
        case 'SET_CALCULATOR_TAB':
          setCalculatorTab(msg.tab);
          setActiveView('calculator');
          break;
        case 'LOGOUT':
          logout();
          break;
        default:
          break;
      }
    },
    [setActiveView, setCalculatorTab, logout],
  );

  usePluginParentMessage(handleParentMessage);
  return null;
}

function AppContent() {
  const { isDarkMode, toggleTheme, setIsDarkMode } = useTheme();
  const { isPluginMode } = usePluginMode(setIsDarkMode);
  const [activeView, setActiveView] = useState<ActiveView>(() => {
    const saved = localStorage.getItem('activeView');
    if (isPluginMode && (!saved || saved === 'home')) return 'chat';
    return isWorkspaceView(saved) ? saved : 'home';
  });
  const [calculatorTab, setCalculatorTab] = useState<CalculatorTab>('income');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { user, logout } = useAuth();

  const navigateTo = useCallback((view: ActiveView) => {
    localStorage.setItem('activeView', view);
    setIsSidebarOpen(false);
    setActiveView(view);
  }, []);

  // Deep components (ProLock, wizard upgrade links) ask for a view via
  // requestNavigate() instead of prop-drilling navigateTo.
  useEffect(() => onNavigateRequest((view) => {
    if (isWorkspaceView(view)) navigateTo(view);
  }), [navigateTo]);

  const chatManager = useChatManager();
  const noticeDrafter = useNoticeDrafter();
  // ITR: admin-only OR explicit itr_enabled grant (not available to regular enterprise users yet).
  const canAccessItr = user?.role === 'admin' || user?.itr_enabled === true;
  const itrManager = useItrManager(canAccessItr);
  // Legal hub (Notices / Board Resolutions / Partnership Deeds): open to all
  // authenticated users (plan limits enforced server-side).
  const canAccessLegal = !!user;
  const boardResolutionManager = useBoardResolutionManager(canAccessLegal);
  const partnershipDeedManager = usePartnershipDeedsManager(canAccessLegal);
  // Bank statement analyzer: open to all authenticated users.
  const bankStatementManager = useBankStatementManager(!!user);
  // Ledger scrutiny: open to all authenticated users (plan limits enforced server-side).
  const ledgerScrutinyManager = useLedgerScrutinyManager(!!user);
  // CMA report + TB → Financial Statements: paid-only (pro / enterprise).
  // The hooks short-circuit for unauthorised users so we don't fetch
  // drafts a free user can't see. Server routes also return 403 on
  // any tb-bs / cma endpoint for free users.
  // Off by default for every user including pro / enterprise. Admins
  // always have access; everyone else needs books_paid_enabled,
  // flipped per-user via server/scripts/grant-books.ts. The plan-
  // based gate that used to live here was disabled — the per-user
  // grant is the only path.
  const canAccessPaidBooks = !!user && (user.role === 'admin' || user.books_paid_enabled === true);
  const cmaManager = useCMAManager(canAccessPaidBooks);
  const tbBsManager = useTbBsManager(canAccessPaidBooks);

  // Redirect free users away from paid-only Books tabs they reached
  // via stored localStorage activeView (e.g. they were on a trial
  // that expired, or clicked an old bookmark). Without this they'd
  // see a blank content area because the matching `activeView ===
  // 'cma' && canAccessPaidBooks` render guard would short-circuit.
  useEffect(() => {
    if (!user) return;
    if (canAccessPaidBooks) return;
    if (activeView === 'cma' || activeView === 'tb_bs') {
      navigateTo('bank_statements');
    }
  }, [user, canAccessPaidBooks, activeView, navigateTo]);

  // Trial expiry: free-plan users are locked out after 30 days.
  const isTrialExpired =
    user?.role !== 'admin' &&
    user?.plan === 'free' &&
    !!user?.trial_ends_at &&
    new Date() > new Date(user.trial_ends_at);
  const profileManager = useProfileManager(!!user);

  const openIncomeTax = () => {
    setCalculatorTab('income');
    navigateTo('calculator');
  };

  // Reopening the active item must preserve any pending edits or live stream.
  const resumeWork = (view: ActiveView, id: string) => {
    const sources: Partial<Record<ActiveView, [string | null, (id: string) => void]>> = {
      chat: [chatManager.currentChatId, chatManager.switchChat],
      profile: [profileManager.currentProfileId, profileManager.loadProfile],
      notices: [noticeDrafter.currentNoticeId, noticeDrafter.loadNotice],
      board_resolutions: [boardResolutionManager.currentDraftId, boardResolutionManager.loadDraft],
      partnership_deeds: [partnershipDeedManager.currentDraftId, partnershipDeedManager.loadDraft],
      bank_statements: [bankStatementManager.currentId, bankStatementManager.load],
      ledger_scrutiny: [ledgerScrutinyManager.currentId, ledgerScrutinyManager.load],
      itr: [itrManager.currentDraftId, itrManager.loadDraft],
      cma: [cmaManager.currentId, cmaManager.load],
      tb_bs: [tbBsManager.currentId, tbBsManager.load],
    };
    const source = sources[view];
    if (source && source[0] !== id) source[1](id);
    navigateTo(view);
  };

  return (
    <div className={cn(
      "flex h-dvh bg-canvas font-sans text-ink overflow-hidden transition-colors duration-300",
      isPluginMode && "rounded-2xl border border-gray-200 dark:border-gray-800"
    )}>
      {!isPluginMode && (
        <Sidebar
          isOpen={isSidebarOpen}
          isDarkMode={isDarkMode}
          onToggleTheme={toggleTheme}
          onClose={() => setIsSidebarOpen(false)}
          chatList={chatManager.chatList}
          currentChatId={chatManager.currentChatId}
          onNewChat={chatManager.clearChat}
          onSwitchChat={(chatId) => {
            chatManager.switchChat(chatId);
            setIsSidebarOpen(false);
          }}
          onDeleteChat={chatManager.deleteChatById}
          onRenameChat={chatManager.renameChat}
          onTogglePinChat={chatManager.togglePin}
          noticeList={noticeDrafter.notices}
          currentNoticeId={noticeDrafter.currentNoticeId}
          onNewNotice={noticeDrafter.clearDraft}
          onSwitchNotice={noticeDrafter.loadNotice}
          onDeleteNotice={noticeDrafter.removeNotice}
          itrDraftList={itrManager.drafts}
          currentItrDraftId={itrManager.currentDraftId}
          onNewItrDraft={itrManager.clearDraft}
          onSwitchItrDraft={itrManager.loadDraft}
          onDeleteItrDraft={itrManager.removeDraft}
          boardResolutionList={boardResolutionManager.drafts}
          currentBoardResolutionId={boardResolutionManager.currentDraftId}
          onNewBoardResolution={boardResolutionManager.clearDraft}
          onSwitchBoardResolution={boardResolutionManager.loadDraft}
          onDeleteBoardResolution={boardResolutionManager.removeDraft}
          partnershipDeedList={partnershipDeedManager.drafts}
          currentPartnershipDeedId={partnershipDeedManager.currentDraftId}
          onNewPartnershipDeed={partnershipDeedManager.clearDraft}
          onSwitchPartnershipDeed={partnershipDeedManager.loadDraft}
          onDeletePartnershipDeed={partnershipDeedManager.removeDraft}
          profileList={profileManager.profiles}
          currentProfileId={profileManager.currentProfileId}
          onNewProfile={profileManager.clearCurrent}
          onSwitchProfile={profileManager.loadProfile}
          onDeleteProfile={profileManager.removeProfile}
          bankStatementList={bankStatementManager.statements}
          currentBankStatementId={bankStatementManager.currentId}
          onNewBankStatement={bankStatementManager.clear}
          onSwitchBankStatement={bankStatementManager.load}
          onDeleteBankStatement={bankStatementManager.remove}
          ledgerScrutinyList={ledgerScrutinyManager.jobs}
          currentLedgerScrutinyId={ledgerScrutinyManager.currentId}
          onNewLedgerScrutiny={ledgerScrutinyManager.clear}
          onSwitchLedgerScrutiny={ledgerScrutinyManager.load}
          onDeleteLedgerScrutiny={ledgerScrutinyManager.remove}
          user={user}
          onLogout={logout}
          activeView={activeView}
          onViewChange={navigateTo}
          calculatorTab={calculatorTab}
          onCalculatorTabChange={setCalculatorTab}
        />
      )}
      {isPluginMode && (
        <PluginMessageDispatcher
          setActiveView={navigateTo}
          setCalculatorTab={setCalculatorTab}
        />
      )}
      <TaxCalculatorProvider>
        <main className="flex-1 flex flex-col relative min-w-0 min-h-0 h-dvh">
          <Header
            isPluginMode={isPluginMode}
            isDarkMode={isDarkMode}
            onToggleTheme={toggleTheme}
            onOpenSidebar={() => setIsSidebarOpen(true)}
          />
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex-1 flex flex-col min-h-0"
            >
              {activeView === 'home' && (
                <Workspace
                  name={user?.name ?? ''}
                  items={{
                    chat: chatManager.chatList,
                    profile: profileManager.profiles,
                    notices: noticeDrafter.notices,
                    bank_statements: bankStatementManager.statements,
                    ledger_scrutiny: ledgerScrutinyManager.jobs,
                    board_resolutions: boardResolutionManager.drafts,
                    partnership_deeds: partnershipDeedManager.drafts,
                    itr: canAccessItr ? itrManager.drafts : undefined,
                    cma: canAccessPaidBooks ? cmaManager.drafts : undefined,
                    tb_bs: canAccessPaidBooks ? tbBsManager.drafts : undefined,
                  }}
                  onResume={resumeWork}
                  onNavigate={navigateTo}
                  onCalculate={openIncomeTax}
                  onAnalyse={() => {
                    if (!bankStatementManager.hasInProgressJob) bankStatementManager.clear();
                    navigateTo('bank_statements');
                  }}
                />
              )}
              {activeView === 'chat' && <ChatView isPluginMode={isPluginMode} chatManager={chatManager} onNavigate={(v) => navigateTo(v as ActiveView)} />}
              {activeView === 'calculator' && <CalculatorView activeTab={calculatorTab} />}
              {activeView === 'dashboard' && <DashboardView onCalculate={openIncomeTax} />}
              {activeView === 'admin' && user?.role === 'admin' && <AdminDashboard />}
              {activeView === 'plan' && <PlanPage />}
              {activeView === 'notices' && (
                <LegalView activeView={activeView} onViewChange={navigateTo}>
                  <NoticeDrafterPage drafter={noticeDrafter} />
                </LegalView>
              )}
              {activeView === 'itr' && canAccessItr && <ItrView manager={itrManager} />}
              {activeView === 'board_resolutions' && canAccessLegal && (
                <LegalView activeView={activeView} onViewChange={navigateTo}>
                  <BoardResolutionView manager={boardResolutionManager} />
                </LegalView>
              )}
              {activeView === 'partnership_deeds' && canAccessLegal && (
                <LegalView activeView={activeView} onViewChange={navigateTo}>
                  <PartnershipDeedView manager={partnershipDeedManager} />
                </LegalView>
              )}
              {activeView === 'bank_statements' && (
                <BooksView activeView={activeView} onViewChange={navigateTo}>
                  <BankStatementView manager={bankStatementManager} />
                </BooksView>
              )}
              {activeView === 'ledger_scrutiny' && (
                <BooksView activeView={activeView} onViewChange={navigateTo}>
                  <LedgerScrutinyView manager={ledgerScrutinyManager} />
                </BooksView>
              )}
              {activeView === 'cma' && canAccessPaidBooks && (
                <BooksView activeView={activeView} onViewChange={navigateTo}>
                  <CMAView manager={cmaManager} />
                </BooksView>
              )}
              {activeView === 'tb_bs' && canAccessPaidBooks && (
                <BooksView activeView={activeView} onViewChange={navigateTo}>
                  <TbBsView manager={tbBsManager} />
                </BooksView>
              )}
              {isTrialExpired && <TrialExpiredWall />}
              {activeView === 'profile' && <ProfileView manager={profileManager} />}
              {activeView === 'settings' && <SettingsPage />}
            </motion.div>
          </AnimatePresence>
        </main>
      </TaxCalculatorProvider>
      <OfferDialog enabled={!!user && !isPluginMode && !isTrialExpired} />
      {isSidebarOpen && !isPluginMode && (
        <div
          className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
    </div>
  );
}

/**
 * Reads `?invite=<token>` from the URL once on mount. We don't use a router;
 * instead App.tsx shows the AcceptInvitePage BEFORE the AuthGuard renders,
 * so an unauthenticated invitee can land directly on the accept flow. After
 * accepting, we clear the query string so refresh doesn't re-fire.
 */
const PENDING_INVITE_KEY = 'pendingInvite';

function readPendingInvite(): string | null {
  try { return sessionStorage.getItem(PENDING_INVITE_KEY); } catch { return null; }
}

function useInviteToken(): { token: string | null; clear: () => void; deferUntilSignedIn: () => void } {
  const [token, setToken] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('invite');
  });
  // Bumped when the held (sessionStorage) invite changes, so App re-reads it.
  const [, setVersion] = useState(0);
  const clearUrl = () => {
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', window.location.pathname);
    }
  };
  const clear = useCallback(() => {
    clearUrl();
    try { sessionStorage.removeItem(PENDING_INVITE_KEY); } catch { /* ignore */ }
    setToken(null);
    setVersion(v => v + 1);
  }, []);
  // Invite for an existing account while signed out: hold the token for
  // this tab, show sign-in, and resume once authenticated (see App).
  const deferUntilSignedIn = useCallback(() => {
    if (token) {
      try { sessionStorage.setItem(PENDING_INVITE_KEY, token); } catch { /* ignore */ }
    }
    clearUrl();
    setToken(null);
    setVersion(v => v + 1);
  }, [token]);
  return { token, clear, deferUntilSignedIn };
}

export default function App() {
  const { setIsDarkMode } = useTheme();
  const { isPluginMode } = usePluginMode(setIsDarkMode);
  const invite = useInviteToken();
  const { isAuthenticated } = useAuth();

  // Invite accept flow supersedes both plugin auth AND the normal AuthGuard.
  // Anyone landing with `?invite=<token>` sees the accept page until they
  // consume the token; a held invite resumes right after sign-in.
  const inviteToken = invite.token ?? (isAuthenticated ? readPendingInvite() : null);
  if (inviteToken) {
    return <AcceptInvitePage token={inviteToken} onDone={invite.clear} onNeedSignIn={invite.deferUntilSignedIn} />;
  }

  if (isPluginMode) {
    return (
      <PluginAuthBridge>
        <AppContent />
      </PluginAuthBridge>
    );
  }

  return (
    <AuthGuard>
      <AppContent />
    </AuthGuard>
  );
}
