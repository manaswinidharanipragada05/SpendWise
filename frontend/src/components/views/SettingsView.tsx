import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DashboardWidgets } from '../../types';

const WIDGET_LABELS: { key: keyof DashboardWidgets; title: string; desc: string }[] = [
  { key: 'summaryCards', title: 'Summary Metric Cards', desc: 'Total balance, income, expenses, and savings progress KPIs' },
  { key: 'smartAlerts', title: 'Smart Budget Alerts', desc: 'Threshold banners when category spend reaches 75%, 90%, or 100%' },
  { key: 'cashFlowChart', title: 'Monthly Cash Flow Chart', desc: 'Interactive 6-month income vs expenses SVG trend chart' },
  { key: 'spendingBreakdown', title: 'Spending Breakdown Donut', desc: 'Category allocation ring and percentage breakdown' },
  { key: 'recentTransactions', title: 'Recent Transactions Feed', desc: 'Quick ledger stream with Expense / Income filters' },
  { key: 'savingsSpotlight', title: 'Savings Goals Spotlight', desc: 'Priority milestone tracker and secondary goal cards' },
];

export const SettingsView: React.FC = () => {
  const {
    user,
    updateUser,
    logout,
    deleteAccount,
    openConfirm,
    addToast,
    transactions,
    goals,
    recurringRules,
  } = useApp();

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [monthlyBudget, setMonthlyBudget] = useState(String(user.monthlyBudget));
  const [openingBalance, setOpeningBalance] = useState(String(user.openingBalance ?? 0));
  const [driftWarnings, setDriftWarnings] = useState(user.notifications.driftWarnings);
  const [milestoneAlerts, setMilestoneAlerts] = useState(user.notifications.milestoneAlerts);
  const [billReminders, setBillReminders] = useState(user.notifications.billReminders);
  const [widgets, setWidgets] = useState<DashboardWidgets>(user.dashboardWidgets);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
    setMonthlyBudget(String(user.monthlyBudget));
    setOpeningBalance(String(user.openingBalance ?? 0));
    setDriftWarnings(user.notifications.driftWarnings);
    setMilestoneAlerts(user.notifications.milestoneAlerts);
    setBillReminders(user.notifications.billReminders);
    setWidgets(user.dashboardWidgets);
  }, [
    user.id,
    user.name,
    user.email,
    user.monthlyBudget,
    user.openingBalance,
    user.notifications.driftWarnings,
    user.notifications.milestoneAlerts,
    user.notifications.billReminders,
    user.dashboardWidgets,
  ]);

  const initials = (user.name || user.email || 'U')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const budgetVal = parseFloat(monthlyBudget.replace(/,/g, ''));
    const openingVal = parseFloat(openingBalance.replace(/,/g, '') || '0');

    if (!cleanName) {
      addToast('Display name cannot be empty.', 'error');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      addToast('Please enter a valid email address.', 'error');
      return;
    }
    if (isNaN(budgetVal) || budgetVal <= 0) {
      addToast('Monthly budget limit must be greater than zero.', 'error');
      return;
    }
    if (isNaN(openingVal)) {
      addToast('Opening balance must be a valid number.', 'error');
      return;
    }

    setSaving(true);
    try {
      await updateUser({
        name: cleanName,
        email: cleanEmail,
        monthlyBudget: budgetVal,
        openingBalance: openingVal,
        notifications: {
          driftWarnings,
          milestoneAlerts,
          billReminders,
        },
        dashboardWidgets: widgets,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleThemeToggle = async (nextTheme: 'light' | 'dark') => {
    if (user.theme === nextTheme) return;
    await updateUser({ theme: nextTheme });
  };

  const handleWidgetToggle = (key: keyof DashboardWidgets) => {
    setWidgets((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleExportJSON = () => {
    const backupData = {
      user,
      transactions,
      goals,
      recurringRules,
      exportDate: new Date().toISOString(),
      version: '1.0',
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.href = url;
    downloadAnchor.download = `SpendWise_Backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    document.body.removeChild(downloadAnchor);
    URL.revokeObjectURL(url);
    addToast('Complete JSON backup downloaded', 'success');
  };

  const handleConfirmDeleteAccount = () => {
    openConfirm({
      title: 'Permanently delete your account?',
      message:
        'This removes your SpendWise profile, transactions, savings goals, recurring rules, and budgets permanently. This action cannot be undone.',
      confirmLabel: 'Delete My Account',
      isDestructive: true,
      onConfirm: async () => {
        await deleteAccount();
      },
    });
  };

  return (
    <div className="flex flex-col w-full pb-16 animate-in fade-in duration-150 max-w-4xl">
      {/* Header */}
      <section className="pt-6 pb-8">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-label-sm text-label-sm text-primary uppercase tracking-wider bg-surface-container-high px-2.5 py-0.5 rounded-full font-semibold">
              System & Preferences
            </span>
            <span className="text-outline-variant">•</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              Account Configuration
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight font-bold">
            Settings
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Manage your profile, currency, opening balance, appearance, dashboard widgets, and account security.
          </p>
        </div>
      </section>

      <form onSubmit={handleSaveProfile} className="space-y-8">
        {/* Profile Card */}
        <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(49,46,129,0.06)] border border-surface-container-high/60 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-5">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-16 h-16 rounded-2xl object-cover ring-4 ring-primary-fixed"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-secondary text-white font-headline-sm font-bold flex items-center justify-center ring-4 ring-primary-fixed">
                  {initials}
                </div>
              )}
              <div>
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  {user.name}
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">{user.email}</p>
                <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-label-sm text-label-sm font-semibold">
                  <span className="material-symbols-outlined text-[14px]">verified</span>
                  <span>{user.tier} Member</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface font-label-sm text-label-sm font-semibold transition-colors flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
              <span>Sign Out</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-body-md text-body-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 border border-transparent focus:border-primary/30"
              />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-body-md text-body-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 border border-transparent focus:border-primary/30"
              />
            </div>
          </div>
        </div>

        {/* Currency, Opening Balance & Budget Bounds */}
        <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(49,46,129,0.06)] border border-surface-container-high/60 space-y-6">
          <div>
            <h2 className="font-title-md text-title-md text-on-surface font-bold">
              Currency, Opening Balance & Budget Ceiling
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Configure your currency format, starting balance baseline, and monthly spending limit
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
                Operating Currency
              </label>
              <select
                value={user.currencyCode}
                onChange={(e) => {
                  const symbolMap: Record<string, string> = {
                    INR: '₹',
                    USD: '$',
                    EUR: '€',
                    GBP: '£',
                  };
                  updateUser({
                    currencyCode: e.target.value,
                    currencySymbol: symbolMap[e.target.value] || '₹',
                  });
                }}
                className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-body-md text-body-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
              >
                <option value="INR">₹ Indian Rupee (INR)</option>
                <option value="USD">$ US Dollar (USD)</option>
                <option value="EUR">€ Euro (EUR)</option>
                <option value="GBP">£ British Pound (GBP)</option>
              </select>
            </div>

            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
                Opening Balance ({user.currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
                required
                className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-mono-metric-md text-mono-metric-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
                Monthly Budget Limit ({user.currencySymbol})
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(e.target.value)}
                required
                className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-mono-metric-md text-mono-metric-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </div>

        {/* Appearance & Theme */}
        <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(49,46,129,0.06)] border border-surface-container-high/60 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-title-md text-title-md text-on-surface font-bold">
                Theme & Appearance
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Switch between bright fintech clarity and high-contrast dark mode
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-surface-container p-1 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => handleThemeToggle('light')}
                className={`px-4 py-2 rounded-lg font-label-sm text-label-sm font-semibold flex items-center gap-1.5 transition-all ${
                  user.theme === 'light'
                    ? 'bg-surface-container-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">light_mode</span>
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => handleThemeToggle('dark')}
                className={`px-4 py-2 rounded-lg font-label-sm text-label-sm font-semibold flex items-center gap-1.5 transition-all ${
                  user.theme === 'dark'
                    ? 'bg-surface-container-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">dark_mode</span>
                <span>Dark</span>
              </button>
            </div>
          </div>
        </div>

        {/* Dashboard Personalization */}
        <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(49,46,129,0.06)] border border-surface-container-high/60 space-y-4">
          <div>
            <h2 className="font-title-md text-title-md text-on-surface font-bold">
              Dashboard Personalization
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Choose which widgets appear on your overview workspace
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {WIDGET_LABELS.map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between p-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors cursor-pointer gap-3"
              >
                <div className="min-w-0">
                  <span className="font-label-md text-label-md text-on-surface font-medium block">
                    {item.title}
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant block">
                    {item.desc}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={widgets[item.key]}
                  onChange={() => handleWidgetToggle(item.key)}
                  className="w-5 h-5 text-primary rounded accent-primary cursor-pointer shrink-0"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Notifications Preference */}
        <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(49,46,129,0.06)] border border-surface-container-high/60 space-y-4">
          <div>
            <h2 className="font-title-md text-title-md text-on-surface font-bold">
              Telemetry Notifications
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Proactive alerts for cashflow drift, category budget caps, and upcoming bills
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors cursor-pointer">
              <div>
                <span className="font-label-md text-label-md text-on-surface font-medium block">
                  Smart Budget Threshold Warnings
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  Notify when category spend crosses 75%, 90%, or 100% of its monthly cap
                </span>
              </div>
              <input
                type="checkbox"
                checked={driftWarnings}
                onChange={(e) => setDriftWarnings(e.target.checked)}
                className="w-5 h-5 text-primary rounded accent-primary cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors cursor-pointer">
              <div>
                <span className="font-label-md text-label-md text-on-surface font-medium block">
                  Milestone Allocations
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  Highlight when savings goals reach 100% completion
                </span>
              </div>
              <input
                type="checkbox"
                checked={milestoneAlerts}
                onChange={(e) => setMilestoneAlerts(e.target.checked)}
                className="w-5 h-5 text-primary rounded accent-primary cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors cursor-pointer">
              <div>
                <span className="font-label-md text-label-md text-on-surface font-medium block">
                  Recurring Bill Reminders
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  Surface upcoming active recurring commitments in your notification center
                </span>
              </div>
              <input
                type="checkbox"
                checked={billReminders}
                onChange={(e) => setBillReminders(e.target.checked)}
                className="w-5 h-5 text-primary rounded accent-primary cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Data Portability & Danger Zone */}
        <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(49,46,129,0.06)] border border-surface-container-high/60 space-y-4">
          <div>
            <h2 className="font-title-md text-title-md text-on-surface font-bold">
              Data Management & Account Security
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Download a full JSON archive of your records or permanently delete your account
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleExportJSON}
              className="px-4 py-2.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-primary font-label-md text-label-md font-semibold transition-colors flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>Export JSON Backup</span>
            </button>
            <button
              type="button"
              onClick={handleConfirmDeleteAccount}
              className="px-4 py-2.5 rounded-xl bg-error-container text-error font-label-md text-label-md font-semibold hover:bg-rose-100 transition-colors flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">delete_forever</span>
              <span>Delete Account</span>
            </button>
          </div>
        </div>

        {/* Save Changes Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-7 py-3 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold shadow-[0_8px_20px_rgba(53,37,205,0.25)] transition-all active:scale-95 disabled:opacity-60"
          >
            {saving ? 'Saving Preferences...' : 'Save All Preferences'}
          </button>
        </div>
      </form>
    </div>
  );
};

