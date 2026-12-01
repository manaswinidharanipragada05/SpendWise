import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/formatters';

interface HeaderProps {
  onOpenMobileSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileSidebar }) => {
  const {
    user,
    updateUser,
    filters,
    setFilters,
    setCurrentView,
    transactions,
    goals,
    recurringRules,
    smartAlerts,
    logout,
    openAuthModal,
    isAuthenticated,
  } = useApp();

  const [isCurrencyOpen, setIsCurrencyOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchInput, setSearchInput] = useState(filters.search);

  const currencyRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Sync external filter resets
  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);

  // Debounce search updates
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== filters.search) {
        setFilters((prev) => ({ ...prev, search: searchInput }));
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [searchInput, filters.search, setFilters]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
        setIsCurrencyOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currencies = [
    { code: 'INR', symbol: '₹', label: 'Indian Rupee' },
    { code: 'USD', symbol: '$', label: 'US Dollar' },
    { code: 'EUR', symbol: '€', label: 'Euro' },
    { code: 'GBP', symbol: '£', label: 'British Pound' },
  ];

  const todayFormatted = useMemo(() => {
    return `Today, ${new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'short' })}`;
  }, []);

  // Build real dynamic notifications from alerts, upcoming recurring rules, and milestones
  const notifications = useMemo(() => {
    const items: {
      id: string;
      title: string;
      desc: string;
      time: string;
      icon: string;
      color: string;
      targetView: 'analytics' | 'recurring' | 'savings-goals';
    }[] = [];

    if (user.notifications.driftWarnings) {
      smartAlerts.slice(0, 3).forEach((alert) => {
        items.push({
          id: alert.id,
          title:
            alert.level === 'exceeded'
              ? `Budget Exceeded: ${alert.category}`
              : `Budget Alert (${alert.percentage}%): ${alert.category}`,
          desc: `${formatCurrency(alert.spent, user.currencySymbol, user.currencyCode)} of ${formatCurrency(
            alert.cap,
            user.currencySymbol,
            user.currencyCode
          )} cap used.`,
          time: 'This month',
          icon: alert.level === 'exceeded' || alert.level === '100' ? 'warning' : 'notifications_active',
          color: alert.level === 'exceeded' ? 'text-rose-500' : 'text-amber-500',
          targetView: 'analytics',
        });
      });
    }

    if (user.notifications.billReminders) {
      const now = Date.now();
      const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
      recurringRules
        .filter((r) => r.status === 'active')
        .forEach((r) => {
          const dueTime = new Date(r.nextDueDate).getTime();
          if (!isNaN(dueTime) && dueTime - now <= sevenDaysMs) {
            items.push({
              id: `rec-${r.id}`,
              title: `Upcoming Bill: ${r.title}`,
              desc: `${formatCurrency(r.amount, user.currencySymbol, user.currencyCode)} due on ${r.nextDueDate}.`,
              time: r.nextDueDate,
              icon: 'calendar_clock',
              color: 'text-primary',
              targetView: 'recurring',
            });
          }
        });
    }

    if (user.notifications.milestoneAlerts) {
      goals.forEach((g) => {
        const pct = g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0;
        if (pct >= 100) {
          items.push({
            id: `goal-${g.id}`,
            title: `Goal Achieved: ${g.title}`,
            desc: `Target of ${formatCurrency(g.targetAmount, user.currencySymbol, user.currencyCode)} reached!`,
            time: 'Milestone',
            icon: 'verified',
            color: 'text-emerald-600',
            targetView: 'savings-goals',
          });
        }
      });
    }

    return items.slice(0, 6);
  }, [smartAlerts, recurringRules, goals, user]);

  // Search quick matching
  const matchingTransactions = searchInput.trim()
    ? transactions
        .filter(
          (t) =>
            t.title.toLowerCase().includes(searchInput.toLowerCase()) ||
            t.category.toLowerCase().includes(searchInput.toLowerCase()) ||
            t.account.toLowerCase().includes(searchInput.toLowerCase())
        )
        .slice(0, 4)
    : [];

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'SW';

  return (
    <header className="fixed top-0 left-0 lg:left-[248px] right-0 h-16 bg-surface/85 backdrop-blur-xl shadow-[0_1px_8px_rgba(49,46,129,0.05)] z-40 flex items-center justify-between px-4 lg:px-8 border-b border-surface-container-high/40">
      {/* Left: Mobile hamburger & Search bar */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 text-on-surface-variant hover:text-on-surface rounded-xl hover:bg-surface-container transition-colors"
          aria-label="Open navigation menu"
        >
          <span className="material-symbols-outlined text-[22px]">menu</span>
        </button>

        <div className="relative flex items-center w-48 sm:w-80">
          <span className="material-symbols-outlined absolute left-3 text-outline text-[20px] pointer-events-none">
            search
          </span>
          <input
            type="text"
            value={searchInput}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search transactions, categories..."
            aria-label="Search transactions"
            className="w-full pl-10 pr-8 py-2 bg-surface-container-lowest rounded-xl font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all border border-surface-container-high/50"
          />
          {searchInput && (
            <button
              onClick={() => {
                setSearchInput('');
                setFilters((prev) => ({ ...prev, search: '' }));
              }}
              aria-label="Clear search"
              className="absolute right-2.5 text-outline hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}

          {searchFocused && searchInput.trim() && (
            <div className="absolute top-12 left-0 right-0 bg-surface-container-lowest rounded-2xl p-3 shadow-[0_12px_36px_rgba(49,46,129,0.14)] border border-surface-container-high z-50">
              <div className="flex items-center justify-between px-2 pb-2 border-b border-surface-container-high font-label-sm text-label-sm text-on-surface-variant">
                <span>Matching Ledger Items</span>
                <button
                  onClick={() => {
                    setSearchFocused(false);
                    setCurrentView('transactions');
                  }}
                  className="text-primary hover:underline font-semibold"
                >
                  View All
                </button>
              </div>
              {matchingTransactions.length > 0 ? (
                <div className="divide-y divide-surface-container-low pt-1">
                  {matchingTransactions.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => {
                        setSearchFocused(false);
                        setCurrentView('transactions');
                      }}
                      className="w-full text-left p-2 hover:bg-surface-container-low rounded-xl flex items-center justify-between transition-colors"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-label-md text-label-md text-on-surface truncate">{t.title}</div>
                        <div className="text-[11px] text-outline">{t.category} • {t.date}</div>
                      </div>
                      <span
                        className={`font-mono-metric-md text-[13px] font-semibold shrink-0 ${
                          t.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {t.type === 'income' ? '+' : '-'}
                        {formatCurrency(t.amount, user.currencySymbol, user.currencyCode)}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="py-4 text-center font-body-sm text-body-sm text-outline">
                  No matching transactions found
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Dynamic Date Pill */}
        <div className="hidden md:flex items-center gap-2 bg-surface-container px-3 py-1.5 rounded-xl font-label-sm text-label-sm text-on-surface">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
            calendar_today
          </span>
          <span>{todayFormatted}</span>
        </div>

        {/* Light / Dark Theme Quick Toggle */}
        <button
          type="button"
          onClick={() => updateUser({ theme: user.theme === 'dark' ? 'light' : 'dark' })}
          className="p-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-primary transition-colors"
          title={user.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle color theme"
        >
          <span className="material-symbols-outlined text-[19px]">
            {user.theme === 'dark' ? 'light_mode' : 'dark_mode'}
          </span>
        </button>

        {/* Currency Switcher */}
        <div className="relative" ref={currencyRef}>
          <button
            onClick={() => setIsCurrencyOpen(!isCurrencyOpen)}
            className="flex items-center gap-1.5 bg-surface-container hover:bg-surface-container-high px-2.5 sm:px-3 py-1.5 rounded-xl font-label-sm text-label-sm text-on-surface transition-colors"
            title="Change Currency"
            aria-label="Select currency"
          >
            <span className="font-semibold text-primary">{user.currencySymbol}</span>
            <span className="hidden sm:inline">{user.currencyCode}</span>
            <span className="material-symbols-outlined text-[16px] text-outline">expand_more</span>
          </button>

          {isCurrencyOpen && (
            <div className="absolute right-0 top-11 w-48 bg-surface-container-lowest rounded-2xl p-2 shadow-[0_12px_36px_rgba(49,46,129,0.12)] border border-surface-container-high z-50">
              <div className="px-2 py-1 text-[11px] uppercase tracking-wider text-outline font-semibold">
                Select Currency
              </div>
              {currencies.map((c) => (
                <button
                  key={c.code}
                  onClick={() => {
                    updateUser({ currencyCode: c.code, currencySymbol: c.symbol });
                    setIsCurrencyOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left font-label-sm text-label-sm transition-colors ${
                    user.currencyCode === c.code
                      ? 'bg-surface-container text-primary font-bold'
                      : 'text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  <span>{c.label}</span>
                  <span className="font-mono">{c.symbol}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            className="relative p-2 rounded-xl text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
            aria-label="View notifications"
          >
            <span className="material-symbols-outlined text-[20px]">notifications</span>
            {notifications.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-secondary rounded-full" />
            )}
          </button>

          {isNotificationsOpen && (
            <div className="absolute right-0 top-11 w-80 bg-surface-container-lowest rounded-2xl p-4 shadow-[0_16px_40px_rgba(49,46,129,0.15)] border border-surface-container-high z-50">
              <div className="flex items-center justify-between pb-3 border-b border-surface-container-high">
                <span className="font-title-md text-title-md text-on-surface font-semibold">
                  Smart Notifications
                </span>
                <span className="px-2 py-0.5 rounded-full bg-surface-container text-primary font-label-sm text-label-sm font-semibold">
                  {notifications.length} Active
                </span>
              </div>
              {notifications.length > 0 ? (
                <div className="divide-y divide-surface-container-low py-1 max-h-80 overflow-y-auto">
                  {notifications.map((n) => (
                    <button
                      type="button"
                      key={n.id}
                      onClick={() => {
                        setCurrentView(n.targetView);
                        setIsNotificationsOpen(false);
                      }}
                      className="w-full text-left py-2.5 flex items-start gap-3 hover:bg-surface-container-low p-2 rounded-xl transition-colors"
                    >
                      <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center shrink-0">
                        <span className={`material-symbols-outlined text-[18px] ${n.color}`}>
                          {n.icon}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-label-md text-label-md text-on-surface font-medium leading-tight">
                          {n.title}
                        </div>
                        <div className="font-body-sm text-body-sm text-on-surface-variant mt-0.5 leading-snug">
                          {n.desc}
                        </div>
                        <div className="text-[10px] text-outline mt-1">{n.time}</div>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center font-body-sm text-body-sm text-on-surface-variant">
                  All budgets and schedules look healthy. No active alerts.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Profile Avatar & Menu */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center gap-2 pl-2 border-l border-surface-container-high hover:opacity-90 transition-opacity"
            aria-label="User account menu"
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="w-8 h-8 rounded-full object-cover ring-2 ring-primary/20"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-secondary text-white font-label-sm text-xs font-bold flex items-center justify-center ring-2 ring-primary/20">
                {initials}
              </div>
            )}
            <span className="hidden sm:inline font-label-md text-label-md text-on-surface font-medium max-w-[120px] truncate">
              {user.name}
            </span>
            <span className="material-symbols-outlined text-[18px] text-outline">keyboard_arrow_down</span>
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 top-11 w-60 bg-surface-container-lowest rounded-2xl p-3 shadow-[0_16px_40px_rgba(49,46,129,0.15)] border border-surface-container-high z-50">
              <div className="px-3 py-2 border-b border-surface-container-high">
                <div className="font-title-md text-title-md text-on-surface font-bold leading-tight truncate">
                  {user.name}
                </div>
                <div className="font-body-sm text-body-sm text-outline truncate">{user.email}</div>
                <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-fixed text-primary font-label-sm text-label-sm font-semibold">
                  <span className="material-symbols-outlined text-[14px]">verified</span>
                  <span>{user.tier} Plan</span>
                </div>
              </div>

              <div className="py-1 space-y-0.5">
                <button
                  onClick={() => {
                    setCurrentView('settings');
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-label-md text-label-md text-on-surface hover:bg-surface-container transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px] text-outline">settings</span>
                  <span>Settings & Preferences</span>
                </button>
                <button
                  onClick={() => {
                    setCurrentView('landing');
                    setIsProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-label-md text-label-md text-on-surface hover:bg-surface-container transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px] text-outline">public</span>
                  <span>SpendWise Public Landing</span>
                </button>
              </div>

              <div className="pt-1 border-t border-surface-container-high">
                {isAuthenticated ? (
                  <button
                    onClick={() => {
                      logout();
                      setIsProfileOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-label-md text-label-md text-rose-600 hover:bg-rose-500/10 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">logout</span>
                    <span>Sign Out</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      openAuthModal('login');
                      setIsProfileOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-label-md text-label-md text-primary hover:bg-surface-container transition-colors font-semibold"
                  >
                    <span className="material-symbols-outlined text-[18px]">login</span>
                    <span>Sign In</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
