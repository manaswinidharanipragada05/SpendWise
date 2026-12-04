/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/common/Sidebar';
import { Header } from './components/common/Header';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastContainer } from './components/common/Toast';
import { ConfirmDialog } from './components/common/ConfirmDialog';
import { AddTransactionModal } from './components/modals/AddTransactionModal';
import { AddGoalModal, ContributeModal } from './components/modals/AddGoalModal';
import { AddRecurringModal } from './components/modals/AddRecurringModal';
import { RebalanceBudgetModal } from './components/modals/RebalanceBudgetModal';
import { AuthModal } from './components/modals/AuthModal';

import { LandingView } from './components/views/LandingView';
import { DashboardView } from './components/views/DashboardView';
import { TransactionsView } from './components/views/TransactionsView';
import { AnalyticsView } from './components/views/AnalyticsView';
import { SavingsGoalsView } from './components/views/SavingsGoalsView';
import { RecurringView } from './components/views/RecurringView';
import { SettingsView } from './components/views/SettingsView';

const AppContent: React.FC = () => {
  const { currentView, authLoading, isAuthenticated, dataError, refreshData, openAuthModal } = useApp();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center text-white shadow-lg shadow-primary/30 animate-pulse">
          <span className="material-symbols-outlined text-[26px]">account_balance_wallet</span>
        </div>
        <div className="text-center space-y-1">
          <div className="font-title-md text-title-md text-on-surface font-bold">SpendWise</div>
          <div className="font-body-sm text-body-sm text-on-surface-variant">
            Restoring encrypted session...
          </div>
        </div>
      </div>
    );
  }

  // If on public landing page or unauthenticated
  if (currentView === 'landing' || !isAuthenticated) {
    return (
      <>
        <LandingView />
        <AddTransactionModal />
        <AddGoalModal />
        <ContributeModal />
        <AddRecurringModal />
        <RebalanceBudgetModal />
        <AuthModal />
        <ConfirmDialog />
        <ToastContainer />
      </>
    );
  }

  // Dashboard & Authenticated application shell
  return (
    <div className="min-h-screen bg-surface font-body-md text-on-surface antialiased">
      {/* Sidebar navigation */}
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main content wrapper with desktop sidebar offset */}
      <div className="lg:pl-[248px] flex flex-col min-h-screen">
        {/* Fixed Header */}
        <Header onOpenMobileSidebar={() => setMobileSidebarOpen(true)} />

        {/* Dynamic Page Views */}
        <main className="relative pt-20 w-full min-h-[calc(100vh-5rem)] px-4 sm:px-8 bg-surface">
          {dataError && (
            <div className="mt-4 mb-2 p-4 rounded-2xl bg-error-container/50 border border-error/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-error font-body-sm text-body-sm">
                <span className="material-symbols-outlined text-[20px]">cloud_off</span>
                <span>{dataError}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={refreshData}
                  className="px-3 py-1.5 rounded-xl bg-surface-container-lowest text-primary font-label-sm text-label-sm font-semibold shadow-sm hover:bg-surface-container"
                >
                  Retry Sync
                </button>
                <button
                  onClick={() => openAuthModal('login')}
                  className="px-3 py-1.5 rounded-xl bg-surface-container text-on-surface font-label-sm text-label-sm font-medium"
                >
                  Account
                </button>
              </div>
            </div>
          )}

          <ErrorBoundary
            resetKey={currentView}
            fallbackTitle="This section encountered an unexpected error"
          >
            {currentView === 'dashboard' && <DashboardView />}
            {currentView === 'transactions' && <TransactionsView />}
            {currentView === 'analytics' && <AnalyticsView />}
            {currentView === 'savings-goals' && <SavingsGoalsView />}
            {currentView === 'recurring' && <RecurringView />}
            {currentView === 'settings' && <SettingsView />}
          </ErrorBoundary>
        </main>
      </div>

      {/* Global Interactive Modals */}
      <AddTransactionModal />
      <AddGoalModal />
      <ContributeModal />
      <AddRecurringModal />
      <RebalanceBudgetModal />
      <AuthModal />
      <ConfirmDialog />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary fallbackTitle="SpendWise encountered an unexpected error">
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
