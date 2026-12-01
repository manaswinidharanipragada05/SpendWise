export type TransactionType = 'income' | 'expense';

export type TransactionStatus = 'Completed' | 'Pending' | 'Scheduled';

export interface Transaction {
  id: string;
  title: string;
  subtitle?: string;
  amount: number; // Stored as positive float; type indicates sign
  type: TransactionType;
  category: string;
  date: string; // YYYY-MM-DD
  time?: string; // e.g. "02:40 PM"
  account: string; // e.g. "ICICI Visa", "HDFC Wire", "UPI Payment"
  accountDetails?: string; // e.g. "•••• 4829", "Corporate Txn"
  status: TransactionStatus;
  notes?: string;
  taxNote?: string;
  icon?: string;
}

export interface Contribution {
  id: string;
  amount: number;
  date: string;
  note?: string;
  sourceAccount?: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  subtitle?: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD
  category?: string;
  icon?: string;
  imageUrl?: string;
  isPriority?: boolean;
  contributions?: Contribution[];
}

export type RecurrenceFrequency = 'monthly' | 'yearly' | 'weekly' | 'quarterly';

export interface RecurringRule {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  frequency: RecurrenceFrequency;
  nextDueDate: string; // YYYY-MM-DD
  account: string;
  status: 'active' | 'paused';
  icon?: string;
}

export interface CategoryBudget {
  id?: string;
  category: string;
  monthlyCap: number;
  color: string;
  icon: string;
}

export interface DashboardWidgets {
  summaryCards: boolean;
  cashFlowChart: boolean;
  spendingBreakdown: boolean;
  recentTransactions: boolean;
  savingsSpotlight: boolean;
  smartAlerts: boolean;
}

export interface UserProfile {
  id?: string;
  name: string;
  email: string;
  avatarUrl: string;
  tier: string;
  currencySymbol: string;
  currencyCode: string;
  openingBalance: number;
  monthlyBudget: number;
  theme: 'light' | 'dark';
  notifications: {
    driftWarnings: boolean;
    milestoneAlerts: boolean;
    billReminders: boolean;
  };
  dashboardWidgets: DashboardWidgets;
}

export interface SmartAlert {
  id: string;
  category: string;
  spent: number;
  cap: number;
  percentage: number;
  level: '75' | '90' | '100' | 'exceeded';
  message: string;
}

export type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export interface FilterState {
  search: string;
  dateRange: 'all' | 'last30' | 'thisMonth' | 'prevMonth' | 'prevQuarter' | 'thisYear' | 'custom';
  startDate?: string;
  endDate?: string;
  type: 'all' | 'income' | 'expense';
  category: string;
  account: string;
  sortBy: SortOption;
}

export type AppView =
  | 'landing'
  | 'dashboard'
  | 'transactions'
  | 'analytics'
  | 'savings-goals'
  | 'recurring'
  | 'settings';
