import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { Database } from '../types/database';
import {
  Transaction,
  SavingsGoal,
  Contribution,
  RecurringRule,
  CategoryBudget,
  UserProfile,
  FilterState,
  AppView,
  SmartAlert,
} from '../types';
import {
  DEFAULT_USER_PROFILE,
  DEFAULT_CATEGORY_BUDGETS,
  DEFAULT_DASHBOARD_WIDGETS,
  CATEGORY_COLOR_MAP,
  CATEGORY_ICON_MAP,
} from '../data/initialData';
import {
  formatCurrency,
  getCurrentYearMonth,
  getPreviousYearMonth,
  getLastNMonthKeys,
  getMonthLabel,
  computeNextDueDate,
  exportTransactionsToCSV,
} from '../utils/formatters';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface ConfirmDialogState {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  isDestructive?: boolean;
  onConfirm: () => unknown;
}

export interface AuthResult {
  success: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
}

interface AppContextType {
  // Supabase Status & Loading
  isSupabaseConfigured: boolean;
  authLoading: boolean;
  dataLoading: boolean;
  dataError: string | null;
  refreshData: () => Promise<void>;

  // Navigation
  currentView: AppView;
  setCurrentView: (view: AppView) => void;

  // Auth
  isAuthenticated: boolean;
  authUser: SupabaseUser | null;
  login: (email: string, pass: string) => Promise<AuthResult>;
  signup: (name: string, email: string, pass: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<AuthResult>;
  deleteAccount: () => Promise<AuthResult>;

  // User
  user: UserProfile;
  updateUser: (updates: Partial<UserProfile>) => Promise<boolean>;

  // Transactions
  transactions: Transaction[];
  filteredTransactions: Transaction[];
  addTransaction: (data: Omit<Transaction, 'id'>) => Promise<boolean>;
  updateTransaction: (id: string, updates: Partial<Transaction>) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<boolean>;
  exportTransactionsCSV: (startDate?: string, endDate?: string) => void;

  // Goals
  goals: SavingsGoal[];
  addGoal: (goal: Omit<SavingsGoal, 'id'>) => Promise<boolean>;
  updateGoal: (id: string, updates: Partial<SavingsGoal>) => Promise<boolean>;
  deleteGoal: (id: string) => Promise<boolean>;
  contributeToGoal: (goalId: string, amount: number, note?: string, account?: string) => Promise<boolean>;

  // Recurring
  recurringRules: RecurringRule[];
  addRecurringRule: (rule: Omit<RecurringRule, 'id'>) => Promise<boolean>;
  updateRecurringRule: (id: string, updates: Partial<RecurringRule>) => Promise<boolean>;
  toggleRecurringRule: (id: string) => Promise<boolean>;
  deleteRecurringRule: (id: string) => Promise<boolean>;
  postRecurringTransaction: (rule: RecurringRule) => Promise<boolean>;

  // Budgets & Alerts
  categoryBudgets: CategoryBudget[];
  updateCategoryBudget: (category: string, monthlyCap: number) => Promise<boolean>;
  smartAlerts: SmartAlert[];

  // Filters
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  resetFilters: () => void;

  // Computed Metrics (Current Month & Overall)
  currentMonthKey: string;
  prevMonthKey: string;
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  prevMonthIncome: number;
  prevMonthExpenses: number;
  savingsRate: number;
  netCashFlow: number;
  categoryBreakdown: { category: string; amount: number; percentage: number; color: string }[];
  monthlyCashflowSeries: { monthKey: string; label: string; income: number; expenses: number }[];

  // Toasts
  toasts: ToastItem[];
  addToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;

  // Modals
  activeEditingTxn: Transaction | null;
  isAddTxnOpen: boolean;
  openAddTxnModal: (txn?: Transaction | null) => void;
  closeAddTxnModal: () => void;

  activeEditingGoal: SavingsGoal | null;
  isAddGoalOpen: boolean;
  openAddGoalModal: (goal?: SavingsGoal | null) => void;
  closeAddGoalModal: () => void;

  activeContributingGoal: SavingsGoal | null;
  isContributeOpen: boolean;
  openContributeModal: (goal?: SavingsGoal | null) => void;
  closeContributeModal: () => void;

  activeEditingRecurring: RecurringRule | null;
  isAddRecurringOpen: boolean;
  openAddRecurringModal: (rule?: RecurringRule | null) => void;
  closeAddRecurringModal: () => void;

  isAuthModalOpen: boolean;
  authModalMode: 'login' | 'signup' | 'forgot';
  openAuthModal: (mode?: 'login' | 'signup' | 'forgot') => void;
  closeAuthModal: () => void;

  isRebalanceBudgetOpen: boolean;
  openRebalanceBudgetModal: () => void;
  closeRebalanceBudgetModal: () => void;

  // Confirmation
  confirmDialog: ConfirmDialogState;
  openConfirm: (opts: Omit<ConfirmDialogState, 'isOpen'>) => void;
  closeConfirm: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const PROTECTED_VIEWS: AppView[] = [
  'dashboard',
  'transactions',
  'analytics',
  'savings-goals',
  'recurring',
  'settings',
];

const THEME_STORAGE_KEY = 'spendwise_theme_v1';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<SupabaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const isAuthenticated = Boolean(isSupabaseConfigured && authUser);

  // Navigation state
  const [currentView, setCurrentViewState] = useState<AppView>(() => {
    const hash = window.location.hash.replace('#', '');
    if (['landing', 'dashboard', 'transactions', 'analytics', 'savings-goals', 'recurring', 'settings'].includes(hash)) {
      return hash as AppView;
    }
    return 'landing';
  });

  const setCurrentView = useCallback(
    (view: AppView) => {
      if (PROTECTED_VIEWS.includes(view) && !isAuthenticated) {
        setCurrentViewState('landing');
        window.location.hash = 'landing';
        setAuthModalMode('login');
        setIsAuthModalOpen(true);
        return;
      }
      setCurrentViewState(view);
      window.location.hash = view;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isAuthenticated]
  );

  useEffect(() => {
    const handlePopState = () => {
      const hash = window.location.hash.replace('#', '');
      if (['landing', 'dashboard', 'transactions', 'analytics', 'savings-goals', 'recurring', 'settings'].includes(hash)) {
        const target = hash as AppView;
        if (PROTECTED_VIEWS.includes(target) && !isAuthenticated) {
          setCurrentViewState('landing');
          return;
        }
        setCurrentViewState(target);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isAuthenticated]);

  // Enforce route protection after auth check settles
  useEffect(() => {
    if (!authLoading && !isAuthenticated && PROTECTED_VIEWS.includes(currentView)) {
      setCurrentViewState('landing');
      window.location.hash = 'landing';
    }
  }, [authLoading, isAuthenticated, currentView]);

  // User Profile & Data State
  const [user, setUser] = useState<UserProfile>(() => {
    const savedTheme = (localStorage.getItem(THEME_STORAGE_KEY) as 'light' | 'dark') || 'light';
    return { ...DEFAULT_USER_PROFILE, theme: savedTheme };
  });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [recurringRules, setRecurringRules] = useState<RecurringRule[]>([]);
  const [categoryBudgets, setCategoryBudgets] = useState<CategoryBudget[]>(DEFAULT_CATEGORY_BUDGETS);

  // Sync dark mode class on <html>
  useEffect(() => {
    const isDark = user.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem(THEME_STORAGE_KEY, user.theme);
  }, [user.theme]);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const addToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Fetch all user data from Supabase PostgreSQL
  const fetchUserData = useCallback(
    async (sbUser: SupabaseUser) => {
      if (!supabase) return;
      setDataLoading(true);
      setDataError(null);

      try {
        const [profileRes, txnsRes, goalsRes, contribRes, recRes, budgetsRes] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', sbUser.id).maybeSingle(),
          supabase
            .from('transactions')
            .select('*')
            .eq('user_id', sbUser.id)
            .order('date', { ascending: false })
            .order('created_at', { ascending: false }),
          supabase
            .from('savings_goals')
            .select('*')
            .eq('user_id', sbUser.id)
            .order('target_date', { ascending: true }),
          supabase
            .from('savings_goal_contributions')
            .select('*')
            .eq('user_id', sbUser.id)
            .order('date', { ascending: false }),
          supabase
            .from('recurring_transactions')
            .select('*')
            .eq('user_id', sbUser.id)
            .order('next_due_date', { ascending: true }),
          supabase.from('category_budgets').select('*').eq('user_id', sbUser.id),
        ]);

        if (profileRes.error) throw profileRes.error;
        if (txnsRes.error) throw txnsRes.error;
        if (goalsRes.error) throw goalsRes.error;
        if (contribRes.error) throw contribRes.error;
        if (recRes.error) throw recRes.error;
        if (budgetsRes.error) throw budgetsRes.error;

        // The database signup trigger owns profile creation. Never create a
        // second profile from the client if the trigger/query is misconfigured.
        const profileRow = profileRes.data;
        if (!profileRow) {
          throw new Error('Your profile was not found. Please contact support or try signing in again.');
        }

        if (sbUser.email && profileRow.email !== sbUser.email) {
          const { data: synchronizedProfile, error: profileEmailError } = await supabase
            .from('profiles')
            .update({ email: sbUser.email })
            .eq('id', sbUser.id)
            .select('id')
            .maybeSingle();
          if (profileEmailError) throw profileEmailError;
          if (!synchronizedProfile) throw new Error('Could not synchronize your profile email.');
        }

        setUser({
          id: profileRow.id,
          name: profileRow.display_name || 'User',
          email: sbUser.email || profileRow.email || '',
          avatarUrl: profileRow.avatar_url || '',
          tier: profileRow.tier || 'Standard',
          currencyCode: profileRow.currency_code || 'INR',
          currencySymbol: profileRow.currency_symbol || '₹',
          openingBalance: Number(profileRow.opening_balance ?? 0),
          monthlyBudget: Number(profileRow.monthly_budget ?? 35000),
          theme: profileRow.theme === 'dark' ? 'dark' : 'light',
          notifications: {
            driftWarnings: profileRow.notifications?.driftWarnings ?? true,
            milestoneAlerts: profileRow.notifications?.milestoneAlerts ?? true,
            billReminders: profileRow.notifications?.billReminders ?? true,
          },
          dashboardWidgets: {
            ...DEFAULT_DASHBOARD_WIDGETS,
            ...(profileRow.dashboard_widgets || {}),
          },
        });

        // Transactions mapping
        const mappedTxns: Transaction[] = (txnsRes.data || []).map((row) => ({
          id: row.id,
          title: row.title,
          subtitle: row.subtitle || undefined,
          amount: Number(row.amount),
          type: row.type,
          category: row.category,
          date: row.date,
          time: row.time || undefined,
          account: row.account,
          accountDetails: row.account_details || undefined,
          status: row.status || 'Completed',
          notes: row.notes || undefined,
          taxNote: row.tax_note || undefined,
          icon: row.icon || CATEGORY_ICON_MAP[row.category] || 'receipt',
        }));
        setTransactions(mappedTxns);

        // Contributions grouped by goal_id
        const contribByGoal: Record<string, Contribution[]> = {};
        (contribRes.data || []).forEach((c) => {
          if (!contribByGoal[c.goal_id]) contribByGoal[c.goal_id] = [];
          contribByGoal[c.goal_id].push({
            id: c.id,
            amount: Number(c.amount),
            date: c.date,
            note: c.note || undefined,
            sourceAccount: c.source_account || undefined,
          });
        });

        // Goals mapping
        const mappedGoals: SavingsGoal[] = (goalsRes.data || []).map((g) => ({
          id: g.id,
          title: g.title,
          subtitle: g.subtitle || undefined,
          targetAmount: Number(g.target_amount),
          currentAmount: Number(g.current_amount),
          targetDate: g.target_date,
          category: g.category || 'General',
          icon: g.icon || 'savings',
          imageUrl: g.image_url || undefined,
          isPriority: Boolean(g.is_priority),
          contributions: contribByGoal[g.id] || [],
        }));
        setGoals(mappedGoals);

        // Recurring rules mapping
        const mappedRecurring: RecurringRule[] = (recRes.data || []).map((r) => ({
          id: r.id,
          title: r.title,
          amount: Number(r.amount),
          type: r.type,
          category: r.category,
          frequency: r.frequency,
          nextDueDate: r.next_due_date,
          account: r.account,
          status: r.status || 'active',
          icon: r.icon || 'autorenew',
        }));
        setRecurringRules(mappedRecurring);

        // Category budgets mapping (seed defaults if user has none)
        if (budgetsRes.data && budgetsRes.data.length > 0) {
          setCategoryBudgets(
            budgetsRes.data.map((b) => ({
              id: b.id,
              category: b.category,
              monthlyCap: Number(b.monthly_cap),
              color: b.color || CATEGORY_COLOR_MAP[b.category] || '#3525cd',
              icon: b.icon || CATEGORY_ICON_MAP[b.category] || 'category',
            }))
          );
        } else {
          const seedRows = DEFAULT_CATEGORY_BUDGETS.map((b) => ({
            user_id: sbUser.id,
            category: b.category,
            monthly_cap: b.monthlyCap,
            color: b.color,
            icon: b.icon,
          }));
          const { data: seeded, error: seedError } = await supabase
            .from('category_budgets')
            .upsert(seedRows, { onConflict: 'user_id,category' })
            .select();
          if (seedError) throw seedError;
          if (seeded) {
            setCategoryBudgets(
              seeded.map((b) => ({
                id: b.id,
                category: b.category,
                monthlyCap: Number(b.monthly_cap),
                color: b.color,
                icon: b.icon,
              }))
            );
          }
        }
      } catch (err: any) {
        const msg = err?.message || 'Failed to load financial records from database.';
        setDataError(msg);
        addToast(msg, 'error');
      } finally {
        setDataLoading(false);
      }
    },
    [addToast]
  );

  // Initialize Supabase Auth session & listener
  const hasFetchedForUser = useRef<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let isMounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!isMounted) return;
      if (error) {
        setAuthLoading(false);
        addToast(error.message, 'error');
        return;
      }
      const sessionUser = data.session?.user ?? null;
      setAuthUser(sessionUser);
      setAuthLoading(false);
      if (sessionUser && hasFetchedForUser.current !== sessionUser.id) {
        hasFetchedForUser.current = sessionUser.id;
        setTransactions([]);
        setGoals([]);
        setRecurringRules([]);
        setCategoryBudgets(DEFAULT_CATEGORY_BUDGETS);
        fetchUserData(sessionUser);
      }
    }).catch((error: unknown) => {
      if (!isMounted) return;
      setAuthLoading(false);
      addToast(error instanceof Error ? error.message : 'Failed to restore your Supabase session.', 'error');
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;
      const sessionUser = session?.user ?? null;
      setAuthUser(sessionUser);
      setAuthLoading(false);

      if (sessionUser) {
        if (hasFetchedForUser.current !== sessionUser.id) {
          hasFetchedForUser.current = sessionUser.id;
          setTransactions([]);
          setGoals([]);
          setRecurringRules([]);
          setCategoryBudgets(DEFAULT_CATEGORY_BUDGETS);
          fetchUserData(sessionUser);
        }
        if (event === 'USER_UPDATED') {
          window.setTimeout(() => {
            if (isMounted) fetchUserData(sessionUser);
          }, 0);
        }
        if (event === 'SIGNED_IN') {
          setCurrentViewState('dashboard');
          window.location.hash = 'dashboard';
        }
      } else {
        hasFetchedForUser.current = null;
        setTransactions([]);
        setGoals([]);
        setRecurringRules([]);
        setCategoryBudgets(DEFAULT_CATEGORY_BUDGETS);
        setUser((prev) => ({ ...DEFAULT_USER_PROFILE, theme: prev.theme }));
      }
    });

    return () => {
      isMounted = false;
      authSub.subscription.unsubscribe();
    };
  }, [addToast, fetchUserData]);

  const refreshData = useCallback(async () => {
    if (authUser) {
      await fetchUserData(authUser);
    }
  }, [authUser, fetchUserData]);

  // Filters State
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    dateRange: 'all',
    startDate: '',
    endDate: '',
    type: 'all',
    category: 'all',
    account: 'all',
    sortBy: 'date-desc',
  });

  const resetFilters = useCallback(() => {
    setFilters({
      search: '',
      dateRange: 'all',
      startDate: '',
      endDate: '',
      type: 'all',
      category: 'all',
      account: 'all',
      sortBy: 'date-desc',
    });
  }, []);

  // Filtered and Sorted transactions
  const filteredTransactions = useMemo(() => {
    const now = new Date();
    const curMonth = getCurrentYearMonth(now);
    const prevMonth = getPreviousYearMonth(now);
    const curYear = String(now.getFullYear());

    const filtered = transactions.filter((txn) => {
      if (filters.search) {
        const query = filters.search.toLowerCase();
        const matchesTitle = txn.title.toLowerCase().includes(query);
        const matchesSub = txn.subtitle?.toLowerCase().includes(query) ?? false;
        const matchesCat = txn.category.toLowerCase().includes(query);
        const matchesNotes = txn.notes?.toLowerCase().includes(query) ?? false;
        const matchesAcc = txn.account.toLowerCase().includes(query);
        if (!matchesTitle && !matchesSub && !matchesCat && !matchesNotes && !matchesAcc) {
          return false;
        }
      }

      if (filters.type !== 'all' && txn.type !== filters.type) return false;

      if (filters.category !== 'all' && txn.category.toLowerCase() !== filters.category.toLowerCase()) {
        return false;
      }

      if (filters.account !== 'all' && txn.account !== filters.account) return false;

      if (filters.dateRange === 'last30') {
        const d = new Date(txn.date).getTime();
        const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
        if (d < thirtyDaysAgo) return false;
      } else if (filters.dateRange === 'thisMonth') {
        if (!txn.date.startsWith(curMonth)) return false;
      } else if (filters.dateRange === 'prevMonth') {
        if (!txn.date.startsWith(prevMonth)) return false;
      } else if (filters.dateRange === 'prevQuarter') {
        const d = new Date(txn.date).getTime();
        const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
        if (d < ninetyDaysAgo) return false;
      } else if (filters.dateRange === 'thisYear') {
        if (!txn.date.startsWith(curYear)) return false;
      } else if (filters.dateRange === 'custom') {
        if (filters.startDate && txn.date < filters.startDate) return false;
        if (filters.endDate && txn.date > filters.endDate) return false;
      }

      return true;
    });

    return filtered.sort((a, b) => {
      switch (filters.sortBy) {
        case 'date-asc':
          return a.date.localeCompare(b.date);
        case 'amount-desc':
          return b.amount - a.amount;
        case 'amount-asc':
          return a.amount - b.amount;
        case 'date-desc':
        default:
          return b.date.localeCompare(a.date);
      }
    });
  }, [transactions, filters]);

  // Dynamic Real-Time Financial Calculations
  const currentMonthKey = getCurrentYearMonth();
  const prevMonthKey = getPreviousYearMonth();

  const {
    totalBalance,
    monthlyIncome,
    monthlyExpenses,
    prevMonthIncome,
    prevMonthExpenses,
    savingsRate,
    netCashFlow,
    categoryBreakdown,
    monthlyCashflowSeries,
  } = useMemo(() => {
    let allIncome = 0;
    let allExpenses = 0;
    let curMonthInc = 0;
    let curMonthExp = 0;
    let prevMonthInc = 0;
    let prevMonthExp = 0;
    const catMap: Record<string, number> = {};
    const monthTotals: Record<string, { income: number; expenses: number }> = {};

    transactions.forEach((txn) => {
      const ym = txn.date.slice(0, 7);
      if (!monthTotals[ym]) {
        monthTotals[ym] = { income: 0, expenses: 0 };
      }

      if (txn.type === 'income') {
        allIncome += txn.amount;
        monthTotals[ym].income += txn.amount;
        if (ym === currentMonthKey) curMonthInc += txn.amount;
        if (ym === prevMonthKey) prevMonthInc += txn.amount;
      } else {
        allExpenses += txn.amount;
        monthTotals[ym].expenses += txn.amount;
        if (ym === currentMonthKey) {
          curMonthExp += txn.amount;
          catMap[txn.category] = (catMap[txn.category] || 0) + txn.amount;
        }
        if (ym === prevMonthKey) prevMonthExp += txn.amount;
      }
    });

    const calculatedBalance = (user.openingBalance || 0) + allIncome - allExpenses;
    const calculatedNet = curMonthInc - curMonthExp;
    const calculatedSavingsRate =
      curMonthInc > 0
        ? Math.max(0, Math.round(((curMonthInc - curMonthExp) / curMonthInc) * 100))
        : 0;

    const breakdown = Object.entries(catMap)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: curMonthExp > 0 ? Math.round((amount / curMonthExp) * 100) : 0,
        color: CATEGORY_COLOR_MAP[category] || '#3525cd',
      }))
      .sort((a, b) => b.amount - a.amount);

    const last6Keys = getLastNMonthKeys(6);
    const series = last6Keys.map((mk) => ({
      monthKey: mk,
      label: getMonthLabel(mk, 'short'),
      income: monthTotals[mk]?.income || 0,
      expenses: monthTotals[mk]?.expenses || 0,
    }));

    return {
      totalBalance: calculatedBalance,
      monthlyIncome: curMonthInc,
      monthlyExpenses: curMonthExp,
      prevMonthIncome: prevMonthInc,
      prevMonthExpenses: prevMonthExp,
      savingsRate: calculatedSavingsRate,
      netCashFlow: calculatedNet,
      categoryBreakdown: breakdown,
      monthlyCashflowSeries: series,
    };
  }, [transactions, user.openingBalance, currentMonthKey, prevMonthKey]);

  // Smart Budget Alerts (75%, 90%, 100%, Exceeded) from actual current-month spending
  const smartAlerts = useMemo<SmartAlert[]>(() => {
    const spentByCategory: Record<string, number> = {};
    transactions.forEach((t) => {
      if (t.type === 'expense' && t.date.startsWith(currentMonthKey)) {
        spentByCategory[t.category] = (spentByCategory[t.category] || 0) + t.amount;
      }
    });

    const alerts: SmartAlert[] = [];
    categoryBudgets.forEach((b) => {
      if (b.monthlyCap <= 0) return;
      const spent = spentByCategory[b.category] || 0;
      const pct = Math.round((spent / b.monthlyCap) * 100);
      if (pct > 100) {
        alerts.push({
          id: `alert-${b.category}`,
          category: b.category,
          spent,
          cap: b.monthlyCap,
          percentage: pct,
          level: 'exceeded',
          message: `${b.category} exceeded its monthly limit (${pct}% used).`,
        });
      } else if (pct === 100) {
        alerts.push({
          id: `alert-${b.category}`,
          category: b.category,
          spent,
          cap: b.monthlyCap,
          percentage: pct,
          level: '100',
          message: `${b.category} reached 100% of its monthly cap.`,
        });
      } else if (pct >= 90) {
        alerts.push({
          id: `alert-${b.category}`,
          category: b.category,
          spent,
          cap: b.monthlyCap,
          percentage: pct,
          level: '90',
          message: `${b.category} is at ${pct}% of its monthly cap.`,
        });
      } else if (pct >= 75) {
        alerts.push({
          id: `alert-${b.category}`,
          category: b.category,
          spent,
          cap: b.monthlyCap,
          percentage: pct,
          level: '75',
          message: `${b.category} reached ${pct}% of its monthly cap.`,
        });
      }
    });

    return alerts.sort((a, b) => b.percentage - a.percentage);
  }, [transactions, categoryBudgets, currentMonthKey]);

  // Modals state
  const [isAddTxnOpen, setIsAddTxnOpen] = useState(false);
  const [activeEditingTxn, setActiveEditingTxn] = useState<Transaction | null>(null);

  const openAddTxnModal = useCallback((txn: Transaction | null = null) => {
    setActiveEditingTxn(txn);
    setIsAddTxnOpen(true);
  }, []);

  const closeAddTxnModal = useCallback(() => {
    setIsAddTxnOpen(false);
    setActiveEditingTxn(null);
  }, []);

  const [isAddGoalOpen, setIsAddGoalOpen] = useState(false);
  const [activeEditingGoal, setActiveEditingGoal] = useState<SavingsGoal | null>(null);

  const openAddGoalModal = useCallback((goal: SavingsGoal | null = null) => {
    setActiveEditingGoal(goal);
    setIsAddGoalOpen(true);
  }, []);

  const closeAddGoalModal = useCallback(() => {
    setIsAddGoalOpen(false);
    setActiveEditingGoal(null);
  }, []);

  const [isContributeOpen, setIsContributeOpen] = useState(false);
  const [activeContributingGoal, setActiveContributingGoal] = useState<SavingsGoal | null>(null);

  const openContributeModal = useCallback(
    (goal: SavingsGoal | null = null) => {
      const target = goal || goals[0] || null;
      setActiveContributingGoal(target);
      setIsContributeOpen(true);
    },
    [goals]
  );

  const closeContributeModal = useCallback(() => {
    setIsContributeOpen(false);
    setActiveContributingGoal(null);
  }, []);

  const [isAddRecurringOpen, setIsAddRecurringOpen] = useState(false);
  const [activeEditingRecurring, setActiveEditingRecurring] = useState<RecurringRule | null>(null);

  const openAddRecurringModal = useCallback((rule: RecurringRule | null = null) => {
    setActiveEditingRecurring(rule);
    setIsAddRecurringOpen(true);
  }, []);

  const closeAddRecurringModal = useCallback(() => {
    setIsAddRecurringOpen(false);
    setActiveEditingRecurring(null);
  }, []);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup' | 'forgot'>('login');

  const openAuthModal = useCallback((mode: 'login' | 'signup' | 'forgot' = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const [isRebalanceBudgetOpen, setIsRebalanceBudgetOpen] = useState(false);
  const openRebalanceBudgetModal = useCallback(() => setIsRebalanceBudgetOpen(true), []);
  const closeRebalanceBudgetModal = useCallback(() => setIsRebalanceBudgetOpen(false), []);

  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const openConfirm = useCallback((opts: Omit<ConfirmDialogState, 'isOpen'>) => {
    setConfirmDialog({ ...opts, isOpen: true });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
  }, []);

  // Helper to check threshold crossing on new expense
  const notifyIfBudgetThresholdCrossed = useCallback(
    (category: string, addedAmount: number, txnDate: string) => {
      if (!user.notifications.driftWarnings || !txnDate.startsWith(currentMonthKey)) return;
      const budget = categoryBudgets.find((b) => b.category === category);
      if (!budget || budget.monthlyCap <= 0) return;
      const prevSpent = transactions
        .filter((t) => t.type === 'expense' && t.category === category && t.date.startsWith(currentMonthKey))
        .reduce((acc, t) => acc + t.amount, 0);
      const newSpent = prevSpent + addedAmount;
      const prevPct = (prevSpent / budget.monthlyCap) * 100;
      const newPct = (newSpent / budget.monthlyCap) * 100;

      if (newPct > 100 && prevPct <= 100) {
        addToast(`Budget Alert: ${category} exceeded 100% of its monthly cap!`, 'error');
      } else if (newPct >= 90 && prevPct < 90) {
        addToast(`Budget Alert: ${category} reached ${Math.round(newPct)}% of its monthly cap.`, 'info');
      } else if (newPct >= 75 && prevPct < 75) {
        addToast(`Budget Notice: ${category} reached ${Math.round(newPct)}% of its monthly cap.`, 'info');
      }
    },
    [user.notifications.driftWarnings, currentMonthKey, categoryBudgets, transactions, addToast]
  );

  // Transaction CRUD (Supabase PostgreSQL)
  const addTransaction = async (data: Omit<Transaction, 'id'>): Promise<boolean> => {
    if (!supabase || !authUser) {
      addToast('Sign in with Supabase to save transactions.', 'error');
      return false;
    }
    if (!Number.isFinite(data.amount) || data.amount <= 0) {
      addToast('Transaction amount must be a positive number.', 'error');
      return false;
    }

    const { data: inserted, error } = await supabase
      .from('transactions')
      .insert({
        user_id: authUser.id,
        title: data.title,
        subtitle: data.subtitle || null,
        amount: data.amount,
        type: data.type,
        category: data.category,
        date: data.date,
        time: data.time || null,
        account: data.account,
        account_details: data.accountDetails || null,
        status: data.status || 'Completed',
        notes: data.notes || null,
        tax_note: data.taxNote || null,
        icon: data.icon || CATEGORY_ICON_MAP[data.category] || 'receipt',
      })
      .select()
      .single();

    if (error || !inserted) {
      addToast(error?.message || 'Failed to save transaction.', 'error');
      return false;
    }

    const newTxn: Transaction = {
      id: inserted.id,
      title: inserted.title,
      subtitle: inserted.subtitle || undefined,
      amount: Number(inserted.amount),
      type: inserted.type,
      category: inserted.category,
      date: inserted.date,
      time: inserted.time || undefined,
      account: inserted.account,
      accountDetails: inserted.account_details || undefined,
      status: inserted.status,
      notes: inserted.notes || undefined,
      taxNote: inserted.tax_note || undefined,
      icon: inserted.icon || 'receipt',
    };

    setTransactions((prev) => [newTxn, ...prev]);
    addToast(
      `${newTxn.type === 'income' ? 'Inflow' : 'Expense'} saved: ${formatCurrency(
        newTxn.amount,
        user.currencySymbol,
        user.currencyCode
      )}`,
      'success'
    );
    if (newTxn.type === 'expense') {
      notifyIfBudgetThresholdCrossed(newTxn.category, newTxn.amount, newTxn.date);
    }
    return true;
  };

  const updateTransaction = async (id: string, updates: Partial<Transaction>): Promise<boolean> => {
    if (!supabase || !authUser) {
      addToast('Sign in required to update transactions.', 'error');
      return false;
    }
    if (updates.amount !== undefined && (!Number.isFinite(updates.amount) || updates.amount <= 0)) {
      addToast('Transaction amount must be a positive number.', 'error');
      return false;
    }

    const payload: Database['public']['Tables']['transactions']['Update'] = {};
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.subtitle !== undefined) payload.subtitle = updates.subtitle || null;
    if (updates.amount !== undefined) payload.amount = updates.amount;
    if (updates.type !== undefined) payload.type = updates.type;
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.date !== undefined) payload.date = updates.date;
    if (updates.time !== undefined) payload.time = updates.time || null;
    if (updates.account !== undefined) payload.account = updates.account;
    if (updates.accountDetails !== undefined) payload.account_details = updates.accountDetails || null;
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.notes !== undefined) payload.notes = updates.notes || null;
    if (updates.taxNote !== undefined) payload.tax_note = updates.taxNote || null;
    if (updates.icon !== undefined) payload.icon = updates.icon;

    const { data: updated, error } = await supabase
      .from('transactions')
      .update(payload)
      .eq('id', id)
      .eq('user_id', authUser.id)
      .select('id')
      .maybeSingle();

    if (error || !updated) {
      addToast(error?.message || 'Transaction not found or could not be updated.', 'error');
      return false;
    }

    setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
    addToast('Transaction updated successfully', 'success');
    return true;
  };

  const deleteTransaction = async (id: string): Promise<boolean> => {
    if (!supabase || !authUser) {
      addToast('Sign in required to delete transactions.', 'error');
      return false;
    }

    const { data: deleted, error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', authUser.id)
      .select('id')
      .maybeSingle();

    if (error || !deleted) {
      addToast(error?.message || 'Transaction not found or could not be deleted.', 'error');
      return false;
    }

    setTransactions((prev) => prev.filter((t) => t.id !== id));
    addToast('Transaction removed from ledger', 'info');
    return true;
  };

  const exportTransactionsCSV = (startDate?: string, endDate?: string) => {
    const source =
      startDate || endDate
        ? filteredTransactions.filter((t) => {
            if (startDate && t.date < startDate) return false;
            if (endDate && t.date > endDate) return false;
            return true;
          })
        : filteredTransactions;

    const ok = exportTransactionsToCSV(source, user.currencyCode, 'Transactions');
    if (!ok) {
      addToast('No transactions match the selected export range.', 'error');
    } else {
      addToast(`Exported ${source.length} transaction(s) to CSV`, 'success');
    }
  };

  // Savings Goals CRUD (Supabase PostgreSQL)
  const addGoal = async (goalData: Omit<SavingsGoal, 'id'>): Promise<boolean> => {
    if (!supabase || !authUser) {
      addToast('Sign in required to create goals.', 'error');
      return false;
    }
    if (
      !Number.isFinite(goalData.targetAmount) ||
      goalData.targetAmount <= 0 ||
      !Number.isFinite(goalData.currentAmount) ||
      goalData.currentAmount < 0
    ) {
      addToast('Goal amounts must be valid; the target must be positive and the saved amount cannot be negative.', 'error');
      return false;
    }

    const { data: inserted, error } = await supabase
      .from('savings_goals')
      .insert({
        user_id: authUser.id,
        title: goalData.title,
        subtitle: goalData.subtitle || null,
        target_amount: goalData.targetAmount,
        current_amount: goalData.currentAmount,
        target_date: goalData.targetDate,
        category: goalData.category || 'General',
        icon: goalData.icon || 'savings',
        image_url: goalData.imageUrl || null,
        is_priority: Boolean(goalData.isPriority),
      })
      .select()
      .single();

    if (error || !inserted) {
      addToast(error?.message || 'Failed to create savings goal.', 'error');
      return false;
    }

    const newGoal: SavingsGoal = {
      id: inserted.id,
      title: inserted.title,
      subtitle: inserted.subtitle || undefined,
      targetAmount: Number(inserted.target_amount),
      currentAmount: Number(inserted.current_amount),
      targetDate: inserted.target_date,
      category: inserted.category || 'General',
      icon: inserted.icon || 'savings',
      imageUrl: inserted.image_url || undefined,
      isPriority: Boolean(inserted.is_priority),
      contributions: [],
    };
    setGoals((prev) => [...prev, newGoal]);
    addToast(`Goal created: ${newGoal.title}`, 'success');
    return true;
  };

  const updateGoal = async (id: string, updates: Partial<SavingsGoal>): Promise<boolean> => {
    if (!supabase || !authUser) {
      addToast('Sign in required to update goals.', 'error');
      return false;
    }
    if (
      (updates.targetAmount !== undefined &&
        (!Number.isFinite(updates.targetAmount) || updates.targetAmount <= 0)) ||
      (updates.currentAmount !== undefined &&
        (!Number.isFinite(updates.currentAmount) || updates.currentAmount < 0))
    ) {
      addToast('Goal amounts are invalid.', 'error');
      return false;
    }

    const payload: Database['public']['Tables']['savings_goals']['Update'] = {};
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.subtitle !== undefined) payload.subtitle = updates.subtitle || null;
    if (updates.targetAmount !== undefined) payload.target_amount = updates.targetAmount;
    if (updates.currentAmount !== undefined) payload.current_amount = updates.currentAmount;
    if (updates.targetDate !== undefined) payload.target_date = updates.targetDate;
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.icon !== undefined) payload.icon = updates.icon;
    if (updates.imageUrl !== undefined) payload.image_url = updates.imageUrl || null;
    if (updates.isPriority !== undefined) payload.is_priority = updates.isPriority;

    const { data: updated, error } = await supabase
      .from('savings_goals')
      .update(payload)
      .eq('id', id)
      .eq('user_id', authUser.id)
      .select('id')
      .maybeSingle();

    if (error || !updated) {
      addToast(error?.message || 'Savings goal not found or could not be updated.', 'error');
      return false;
    }

    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...updates } : g)));
    addToast('Savings goal updated', 'success');
    return true;
  };

  const deleteGoal = async (id: string): Promise<boolean> => {
    if (!supabase || !authUser) {
      addToast('Sign in required to delete goals.', 'error');
      return false;
    }

    const { data: deleted, error } = await supabase
      .from('savings_goals')
      .delete()
      .eq('id', id)
      .eq('user_id', authUser.id)
      .select('id')
      .maybeSingle();

    if (error || !deleted) {
      addToast(error?.message || 'Savings goal not found or could not be deleted.', 'error');
      return false;
    }

    setGoals((prev) => prev.filter((g) => g.id !== id));
    addToast('Savings goal removed', 'info');
    return true;
  };

  const contributeToGoal = async (
    goalId: string,
    amount: number,
    note?: string,
    account: string = 'HDFC Salary Account'
  ): Promise<boolean> => {
    if (!supabase || !authUser) {
      addToast('Sign in required to record contributions.', 'error');
      return false;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      addToast('Contribution amount must be a positive number.', 'error');
      return false;
    }

    const targetGoal = goals.find((g) => g.id === goalId);
    if (!targetGoal) {
      addToast('Selected savings goal not found.', 'error');
      return false;
    }

    const today = new Date().toISOString().split('T')[0];
    const normalizedNote = note?.trim() || 'Goal deposit';

    let newContribId: string | null = null;
    let newCurrent: number | null = null;

    const { data: contributionResult, error: contributionError } = await supabase.rpc(
      'contribute_to_savings_goal',
      {
        p_goal_id: goalId,
        p_amount: amount,
        p_date: today,
        p_note: normalizedNote,
        p_source_account: account,
      }
    );

    const contributionRow = contributionResult?.[0];
    if (!contributionError && contributionRow) {
      newContribId = contributionRow.contribution_id;
      newCurrent = Number(contributionRow.goal_current_amount);
    } else if (
      contributionError?.code === 'PGRST202' ||
      contributionError?.message?.toLowerCase().includes('contribute_to_savings_goal')
    ) {
      // Fallback to direct RLS-scoped Supabase writes when the RPC function is not yet installed.
      const { data: freshGoal, error: fetchGoalError } = await supabase
        .from('savings_goals')
        .select('id, current_amount')
        .eq('id', goalId)
        .eq('user_id', authUser.id)
        .maybeSingle();

      if (fetchGoalError || !freshGoal) {
        addToast(fetchGoalError?.message || 'Selected savings goal not found.', 'error');
        return false;
      }

      const nextAmount = Math.round((Number(freshGoal.current_amount) + amount) * 100) / 100;

      const { data: insertedContrib, error: insertContribError } = await supabase
        .from('savings_goal_contributions')
        .insert({
          goal_id: goalId,
          user_id: authUser.id,
          amount,
          date: today,
          note: normalizedNote,
          source_account: account,
        })
        .select('id')
        .single();

      if (insertContribError || !insertedContrib) {
        addToast(insertContribError?.message || 'Failed to record contribution.', 'error');
        return false;
      }

      const { data: updatedGoal, error: updateGoalError } = await supabase
        .from('savings_goals')
        .update({ current_amount: nextAmount })
        .eq('id', goalId)
        .eq('user_id', authUser.id)
        .select('current_amount')
        .single();

      if (updateGoalError || !updatedGoal) {
        await supabase
          .from('savings_goal_contributions')
          .delete()
          .eq('id', insertedContrib.id)
          .eq('user_id', authUser.id);
        addToast(updateGoalError?.message || 'Failed to update savings goal balance.', 'error');
        return false;
      }

      newContribId = insertedContrib.id;
      newCurrent = Number(updatedGoal.current_amount);
    } else {
      addToast(
        contributionError?.message || 'Failed to record contribution and update the goal balance.',
        'error'
      );
      return false;
    }

    const newContrib: Contribution = {
      id: newContribId!,
      amount,
      date: today,
      note: normalizedNote,
      sourceAccount: account,
    };

    setGoals((prev) =>
      prev.map((g) =>
        g.id === goalId
          ? {
              ...g,
              currentAmount: newCurrent!,
              contributions: [newContrib, ...(g.contributions || [])],
            }
          : g
      )
    );

    addToast(
      `Contributed ${formatCurrency(amount, user.currencySymbol, user.currencyCode)} to ${targetGoal.title}!`,
      'success'
    );
    return true;
  };

  // Recurring Rules CRUD (Supabase PostgreSQL)
  const addRecurringRule = async (data: Omit<RecurringRule, 'id'>): Promise<boolean> => {
    if (!supabase || !authUser) {
      addToast('Sign in required to create recurring rules.', 'error');
      return false;
    }
    if (!Number.isFinite(data.amount) || data.amount <= 0) {
      addToast('Recurring amount must be a positive number.', 'error');
      return false;
    }

    const { data: inserted, error } = await supabase
      .from('recurring_transactions')
      .insert({
        user_id: authUser.id,
        title: data.title,
        amount: data.amount,
        type: data.type,
        category: data.category,
        frequency: data.frequency,
        next_due_date: data.nextDueDate,
        account: data.account,
        status: data.status || 'active',
        icon: data.icon || 'autorenew',
      })
      .select()
      .single();

    if (error || !inserted) {
      addToast(error?.message || 'Failed to create recurring rule.', 'error');
      return false;
    }

    const newRule: RecurringRule = {
      id: inserted.id,
      title: inserted.title,
      amount: Number(inserted.amount),
      type: inserted.type,
      category: inserted.category,
      frequency: inserted.frequency,
      nextDueDate: inserted.next_due_date,
      account: inserted.account,
      status: inserted.status,
      icon: inserted.icon || 'autorenew',
    };

    setRecurringRules((prev) => [...prev, newRule]);
    addToast(`Recurring rule scheduled: ${newRule.title}`, 'success');
    return true;
  };

  const updateRecurringRule = async (id: string, updates: Partial<RecurringRule>): Promise<boolean> => {
    if (!supabase || !authUser) {
      addToast('Sign in required to update recurring rules.', 'error');
      return false;
    }
    if (updates.amount !== undefined && (!Number.isFinite(updates.amount) || updates.amount <= 0)) {
      addToast('Recurring amount must be a positive number.', 'error');
      return false;
    }

    const payload: Database['public']['Tables']['recurring_transactions']['Update'] = {};
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.amount !== undefined) payload.amount = updates.amount;
    if (updates.type !== undefined) payload.type = updates.type;
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.frequency !== undefined) payload.frequency = updates.frequency;
    if (updates.nextDueDate !== undefined) payload.next_due_date = updates.nextDueDate;
    if (updates.account !== undefined) payload.account = updates.account;
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.icon !== undefined) payload.icon = updates.icon;

    const { data: updated, error } = await supabase
      .from('recurring_transactions')
      .update(payload)
      .eq('id', id)
      .eq('user_id', authUser.id)
      .select('id')
      .maybeSingle();

    if (error || !updated) {
      addToast(error?.message || 'Recurring rule not found or could not be updated.', 'error');
      return false;
    }

    setRecurringRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...updates } : r)));
    addToast('Recurring rule updated', 'success');
    return true;
  };

  const toggleRecurringRule = async (id: string): Promise<boolean> => {
    const rule = recurringRules.find((r) => r.id === id);
    if (!rule) return false;
    const nextStatus = rule.status === 'active' ? 'paused' : 'active';
    const ok = await updateRecurringRule(id, { status: nextStatus });
    if (ok) {
      addToast(`Rule "${rule.title}" is now ${nextStatus}`, 'info');
    }
    return ok;
  };

  const deleteRecurringRule = async (id: string): Promise<boolean> => {
    if (!supabase || !authUser) {
      addToast('Sign in required to delete recurring rules.', 'error');
      return false;
    }

    const { data: deleted, error } = await supabase
      .from('recurring_transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', authUser.id)
      .select('id')
      .maybeSingle();

    if (error || !deleted) {
      addToast(error?.message || 'Recurring rule not found or could not be deleted.', 'error');
      return false;
    }

    setRecurringRules((prev) => prev.filter((r) => r.id !== id));
    addToast('Recurring rule deleted', 'info');
    return true;
  };

  // Explicit user-triggered execution of a recurring rule: creates a REAL transaction AND advances nextDueDate
  const postRecurringTransaction = async (rule: RecurringRule): Promise<boolean> => {
    const today = new Date().toISOString().split('T')[0];
    const txSuccess = await addTransaction({
      title: rule.title,
      subtitle: `Recurring Payment • ${rule.frequency}`,
      amount: rule.amount,
      type: rule.type,
      category: rule.category,
      date: today,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      account: rule.account,
      status: 'Completed',
      notes: `Recorded from recurring rule (${rule.title})`,
      icon: rule.icon || 'autorenew',
    });

    if (!txSuccess) return false;

    const nextDate = computeNextDueDate(rule.nextDueDate, rule.frequency);
    await updateRecurringRule(rule.id, { nextDueDate: nextDate });
    return true;
  };

  // Category Budgets (Supabase PostgreSQL)
  const updateCategoryBudget = async (category: string, monthlyCap: number): Promise<boolean> => {
    if (!supabase || !authUser) {
      addToast('Sign in required to update budgets.', 'error');
      return false;
    }
    if (!Number.isFinite(monthlyCap) || monthlyCap < 0) {
      addToast('Budget cap must be a valid non-negative number.', 'error');
      return false;
    }

    const existing = categoryBudgets.find((b) => b.category === category);
    const { data: savedBudget, error } = await supabase.from('category_budgets').upsert(
      {
        user_id: authUser.id,
        category,
        monthly_cap: monthlyCap,
        color: existing?.color || CATEGORY_COLOR_MAP[category] || '#3525cd',
        icon: existing?.icon || CATEGORY_ICON_MAP[category] || 'category',
      },
      { onConflict: 'user_id,category' }
    ).select('id').single();

    if (error || !savedBudget) {
      addToast(error?.message || `Failed to save budget for ${category}.`, 'error');
      return false;
    }

    setCategoryBudgets((prev) =>
      prev.some((b) => b.category === category)
        ? prev.map((b) => (b.category === category ? { ...b, id: savedBudget.id, monthlyCap } : b))
        : [
            ...prev,
            {
              id: savedBudget.id,
              category,
              monthlyCap,
              color: CATEGORY_COLOR_MAP[category] || '#3525cd',
              icon: CATEGORY_ICON_MAP[category] || 'category',
            },
          ]
    );
    return true;
  };

  // User Profile (Supabase PostgreSQL)
  const updateUser = async (updates: Partial<UserProfile>): Promise<boolean> => {
    let nextUser = { ...user, ...updates };
    // Theme toggle can apply locally even before DB save
    if (updates.theme && (!supabase || !authUser)) {
      setUser(nextUser);
      return true;
    }

    if (!supabase || !authUser) {
      addToast('Sign in required to save profile changes.', 'error');
      return false;
    }

    if (
      (updates.monthlyBudget !== undefined &&
        (!Number.isFinite(updates.monthlyBudget) || updates.monthlyBudget < 0)) ||
      (updates.openingBalance !== undefined && !Number.isFinite(updates.openingBalance))
    ) {
      addToast('Profile budget and balance values must be valid numbers.', 'error');
      return false;
    }

    const requestedEmail = updates.email?.trim();
    const emailChangeRequested = Boolean(requestedEmail && requestedEmail !== authUser.email);
    try {
      if (emailChangeRequested && requestedEmail) {
        const { data: updatedAuth, error: emailError } = await supabase.auth.updateUser({
          email: requestedEmail,
        });
        if (emailError) {
          addToast(emailError.message || 'Could not update your sign-in email.', 'error');
          return false;
        }
        nextUser = { ...nextUser, email: updatedAuth.user.email || authUser.email || user.email };
      }

      const payload: Database['public']['Tables']['profiles']['Update'] = {};
      if (updates.name !== undefined) payload.display_name = updates.name;
      if (emailChangeRequested) payload.email = nextUser.email;
      if (updates.avatarUrl !== undefined) payload.avatar_url = updates.avatarUrl;
      if (updates.currencyCode !== undefined) payload.currency_code = updates.currencyCode;
      if (updates.currencySymbol !== undefined) payload.currency_symbol = updates.currencySymbol;
      if (updates.openingBalance !== undefined) payload.opening_balance = updates.openingBalance;
      if (updates.monthlyBudget !== undefined) payload.monthly_budget = updates.monthlyBudget;
      if (updates.theme !== undefined) payload.theme = updates.theme;
      if (updates.notifications !== undefined) payload.notifications = updates.notifications;
      if (updates.dashboardWidgets !== undefined) payload.dashboard_widgets = updates.dashboardWidgets;

      const { data: savedProfile, error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', authUser.id)
        .select('id')
        .maybeSingle();

      if (error || !savedProfile) {
        addToast(error?.message || 'Profile not found or preferences could not be saved.', 'error');
        return false;
      }

      setUser(nextUser);
      addToast(
        emailChangeRequested && nextUser.email !== requestedEmail
          ? 'Preferences saved. Confirm your new email address to finish updating your sign-in email.'
          : 'Preferences saved',
        emailChangeRequested && nextUser.email !== requestedEmail ? 'info' : 'success'
      );
      return true;
    } catch (error: unknown) {
      addToast(
        error instanceof Error ? error.message : 'A network error prevented saving profile changes.',
        'error'
      );
      return false;
    }
  };

  // Real Supabase Authentication Functions
  const login = async (email: string, password: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        success: false,
        error: 'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables.',
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    if (data.user) {
      setAuthUser(data.user);
      addToast('Signed in successfully!', 'success');
      setCurrentViewState('dashboard');
      window.location.hash = 'dashboard';
    }
    return { success: true };
  };

  const signup = async (name: string, email: string, password: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        success: false,
        error: 'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables.',
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: name.trim(),
        },
      },
    });

    if (error) {
      return { success: false, error: error.message };
    }

    // If email confirmation is enabled in Supabase, session may be null until verified
    if (!data.session) {
      addToast('Check your email to confirm your SpendWise account.', 'info');
      return { success: true, needsEmailConfirmation: true };
    }

    if (data.user) {
      setAuthUser(data.user);
      addToast(`Account created! Welcome, ${name.trim()}!`, 'success');
      setCurrentViewState('dashboard');
      window.location.hash = 'dashboard';
    }
    return { success: true };
  };

  const logout = async () => {
    if (supabase) {
      try {
        const { error } = await supabase.auth.signOut();
        if (error) {
          addToast(error.message || 'Could not sign out. Please try again.', 'error');
          return;
        }
      } catch (error: unknown) {
        addToast(
          error instanceof Error ? error.message : 'Could not sign out due to a network error.',
          'error'
        );
        return;
      }
    }
    setAuthUser(null);
    hasFetchedForUser.current = null;
    setTransactions([]);
    setGoals([]);
    setRecurringRules([]);
    setCategoryBudgets(DEFAULT_CATEGORY_BUDGETS);
    setUser((prev) => ({ ...DEFAULT_USER_PROFILE, theme: prev.theme }));
    setCurrentViewState('landing');
    window.location.hash = 'landing';
    addToast('Signed out securely', 'info');
  };

  const resetPassword = async (email: string): Promise<AuthResult> => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        success: false,
        error: 'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/#settings`,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    addToast(`Password recovery email sent to ${email.trim()}`, 'info');
    return { success: true };
  };

  const deleteAccount = async (): Promise<AuthResult> => {
    if (!supabase || !authUser) {
      return { success: false, error: 'Not authenticated.' };
    }

    const { error } = await supabase.rpc('delete_user_account');
    if (error) {
      addToast(error.message || 'Could not delete account. Verify schema RPC is installed.', 'error');
      return { success: false, error: error.message };
    }

    let signOutError: string | null = null;
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) signOutError = error.message;
    } catch (error: unknown) {
      signOutError = error instanceof Error ? error.message : 'Local session cleanup failed.';
    }
    setAuthUser(null);
    hasFetchedForUser.current = null;
    setTransactions([]);
    setGoals([]);
    setRecurringRules([]);
    setCategoryBudgets(DEFAULT_CATEGORY_BUDGETS);
    setUser((prev) => ({ ...DEFAULT_USER_PROFILE, theme: prev.theme }));
    setCurrentViewState('landing');
    window.location.hash = 'landing';
    if (signOutError) {
      addToast(`Account deleted, but local session cleanup failed: ${signOutError}`, 'error');
    } else {
      addToast('Your account and financial data have been permanently deleted.', 'info');
    }
    return { success: true };
  };

  return (
    <AppContext.Provider
      value={{
        isSupabaseConfigured,
        authLoading,
        dataLoading,
        dataError,
        refreshData,
        currentView,
        setCurrentView,
        isAuthenticated,
        authUser,
        login,
        signup,
        logout,
        resetPassword,
        deleteAccount,
        user,
        updateUser,
        transactions,
        filteredTransactions,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        exportTransactionsCSV,
        goals,
        addGoal,
        updateGoal,
        deleteGoal,
        contributeToGoal,
        recurringRules,
        addRecurringRule,
        updateRecurringRule,
        toggleRecurringRule,
        deleteRecurringRule,
        postRecurringTransaction,
        categoryBudgets,
        updateCategoryBudget,
        smartAlerts,
        filters,
        setFilters,
        resetFilters,
        currentMonthKey,
        prevMonthKey,
        totalBalance,
        monthlyIncome,
        monthlyExpenses,
        prevMonthIncome,
        prevMonthExpenses,
        savingsRate,
        netCashFlow,
        categoryBreakdown,
        monthlyCashflowSeries,
        toasts,
        addToast,
        removeToast,
        activeEditingTxn,
        isAddTxnOpen,
        openAddTxnModal,
        closeAddTxnModal,
        activeEditingGoal,
        isAddGoalOpen,
        openAddGoalModal,
        closeAddGoalModal,
        activeContributingGoal,
        isContributeOpen,
        openContributeModal,
        closeContributeModal,
        activeEditingRecurring,
        isAddRecurringOpen,
        openAddRecurringModal,
        closeAddRecurringModal,
        isAuthModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        isRebalanceBudgetOpen,
        openRebalanceBudgetModal,
        closeRebalanceBudgetModal,
        confirmDialog,
        openConfirm,
        closeConfirm,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
