import { CategoryBudget, DashboardWidgets, UserProfile } from '../types';

export const DEFAULT_DASHBOARD_WIDGETS: DashboardWidgets = {
  summaryCards: true,
  cashFlowChart: true,
  spendingBreakdown: true,
  recentTransactions: true,
  savingsSpotlight: true,
  smartAlerts: true,
};

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'User',
  email: '',
  avatarUrl: '',
  tier: 'Standard',
  currencySymbol: '₹',
  currencyCode: 'INR',
  openingBalance: 0,
  monthlyBudget: 35000,
  theme: 'light',
  notifications: {
    driftWarnings: true,
    milestoneAlerts: true,
    billReminders: true,
  },
  dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS,
};

export const DEFAULT_CATEGORY_BUDGETS: CategoryBudget[] = [
  { category: 'Housing', monthlyCap: 12000, color: '#3525cd', icon: 'apartment' },
  { category: 'Food & Dining', monthlyCap: 8000, color: '#712ae2', icon: 'restaurant' },
  { category: 'Shopping', monthlyCap: 4000, color: '#dc4567', icon: 'shopping_bag' },
  { category: 'Utilities & Others', monthlyCap: 5000, color: '#8a4cfc', icon: 'bolt' },
  { category: 'Transportation', monthlyCap: 3500, color: '#d97706', icon: 'commute' },
  { category: 'Entertainment', monthlyCap: 3000, color: '#4f46e5', icon: 'movie' },
  { category: 'Health & Fitness', monthlyCap: 15000, color: '#16a34a', icon: 'fitness_center' },
];

export const CATEGORY_OPTIONS = [
  'Shopping',
  'Food & Dining',
  'Housing',
  'Health & Fitness',
  'Entertainment',
  'Utilities & Others',
  'Transportation',
  'Savings',
  'Salary',
  'Consulting & Fee',
  'Investment Return',
];

export const ACCOUNT_OPTIONS = [
  'HDFC Salary Account',
  'ICICI Visa',
  'Master Card',
  'Visa Card',
  'UPI Payment',
  'NEFT Transfer',
  'Demat Direct',
  'Cash Vault',
];

export const CATEGORY_COLOR_MAP: Record<string, string> = {
  Housing: '#3525cd',
  'Food & Dining': '#712ae2',
  Shopping: '#dc4567',
  'Utilities & Others': '#8a4cfc',
  Transportation: '#d97706',
  Entertainment: '#4f46e5',
  'Health & Fitness': '#16a34a',
  Savings: '#0ea5e9',
  Salary: '#16a34a',
  'Consulting & Fee': '#10b981',
  'Investment Return': '#059669',
};

export const CATEGORY_ICON_MAP: Record<string, string> = {
  Shopping: 'shopping_bag',
  'Food & Dining': 'restaurant',
  Housing: 'apartment',
  'Health & Fitness': 'fitness_center',
  Entertainment: 'movie',
  'Utilities & Others': 'bolt',
  Transportation: 'commute',
  Savings: 'savings',
  Salary: 'payments',
  'Consulting & Fee': 'account_balance',
  'Investment Return': 'show_chart',
};
