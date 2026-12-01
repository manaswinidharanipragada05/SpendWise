import React from 'react';
import { useApp } from '../../context/AppContext';
import { AppView } from '../../types';
import { formatCurrency } from '../../utils/formatters';

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen = false, onCloseMobile }) => {
  const { currentView, setCurrentView, goals, user, isAuthenticated, logout } = useApp();

  const priorityGoal = goals.find((g) => g.isPriority) || goals[0] || null;
  const goalProgress = priorityGoal
    ? Math.min(100, Math.round((priorityGoal.currentAmount / Math.max(1, priorityGoal.targetAmount)) * 100))
    : 0;

  const navItems: { view: AppView; label: string; icon: string }[] = [
    { view: 'dashboard', label: 'Dashboard', icon: 'grid_view' },
    { view: 'transactions', label: 'Transactions', icon: 'receipt_long' },
    { view: 'analytics', label: 'Analytics', icon: 'insights' },
    { view: 'savings-goals', label: 'Savings Goals', icon: 'savings' },
    { view: 'recurring', label: 'Recurring', icon: 'autorenew' },
    { view: 'settings', label: 'Settings', icon: 'settings' },
  ];

  const handleNavClick = (view: AppView) => {
    setCurrentView(view);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-inverse-surface/40 backdrop-blur-sm z-40 lg:hidden"
        />
      )}

      <aside
        aria-label="Primary Sidebar Navigation"
        className={`fixed left-0 top-0 h-full w-[248px] bg-surface-container-low z-50 flex flex-col justify-between py-5 px-4 shadow-[0_1px_8px_rgba(49,46,129,0.04)] transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2">
            <button
              onClick={() => handleNavClick('landing')}
              className="flex items-center gap-3 text-left group focus:outline-none"
              title="Return to SpendWise Overview"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center text-white shadow-sm shadow-primary/30 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[20px]">account_balance_wallet</span>
              </div>
              <span className="font-title-md text-title-md tracking-tight text-on-surface font-bold">
                SpendWise
              </span>
            </button>
            {onCloseMobile && (
              <button
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="lg:hidden p-1 text-on-surface-variant hover:text-on-surface rounded-lg"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            )}
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = currentView === item.view;
              return (
                <button
                  key={item.view}
                  onClick={() => handleNavClick(item.view)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-label-md text-label-md transition-all text-left ${
                    isActive
                      ? 'bg-surface-container-high text-primary font-semibold shadow-[0_4px_16px_rgba(49,46,129,0.04)]'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  <span className={`material-symbols-outlined text-[20px] ${isActive ? 'text-primary' : 'text-outline'}`}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          {priorityGoal ? (
            <button
              type="button"
              onClick={() => handleNavClick('savings-goals')}
              className="w-full text-left bg-surface-container-lowest p-4 rounded-xl shadow-[0_8px_30px_rgba(49,46,129,0.06)] space-y-2 hover:shadow-[0_12px_36px_rgba(49,46,129,0.1)] transition-all group"
            >
              <div className="flex items-center justify-between">
                <span className="font-label-sm text-label-sm text-on-surface-variant">Active Target</span>
                <span className="font-label-sm text-label-sm text-primary font-semibold">
                  {goalProgress}%
                </span>
              </div>
              <div className="font-label-md text-label-md text-on-surface truncate group-hover:text-primary transition-colors">
                {priorityGoal.title}
              </div>
              <div className="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-primary h-full rounded-full transition-all duration-500"
                  style={{ width: `${goalProgress}%` }}
                />
              </div>
              <div className="font-body-sm text-body-sm text-on-surface-variant tabular-nums">
                {formatCurrency(priorityGoal.currentAmount, user.currencySymbol, user.currencyCode, {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}{' '}
                <span className="text-outline">
                  /{' '}
                  {formatCurrency(priorityGoal.targetAmount, user.currencySymbol, user.currencyCode, {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  })}
                </span>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNavClick('savings-goals')}
              className="w-full text-left bg-surface-container-lowest p-4 rounded-xl shadow-[0_8px_30px_rgba(49,46,129,0.06)] space-y-1.5 hover:shadow-[0_12px_36px_rgba(49,46,129,0.1)] transition-all group"
            >
              <div className="flex items-center gap-2 text-primary font-label-sm text-label-sm font-semibold">
                <span className="material-symbols-outlined text-[16px]">flag</span>
                <span>Create Savings Goal</span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Set a target milestone to track automated progress here.
              </p>
            </button>
          )}

          <div className="pt-2 px-2 flex items-center justify-between text-on-surface-variant">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-primary">verified</span>
              <span className="font-body-sm text-body-sm">{user.tier} Plan</span>
            </div>
            {isAuthenticated && (
              <button
                onClick={logout}
                className="p-1.5 rounded-lg text-outline hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                title="Sign Out"
                aria-label="Sign Out"
              >
                <span className="material-symbols-outlined text-[18px]">logout</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
