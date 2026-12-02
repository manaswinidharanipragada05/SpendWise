import type { DashboardWidgets, TransactionStatus, TransactionType } from './index';

type Table<Row, Insert, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

type ProfileNotifications = {
  driftWarnings: boolean;
  milestoneAlerts: boolean;
  billReminders: boolean;
};

type Profile = {
  id: string;
  display_name: string;
  email: string;
  avatar_url: string | null;
  tier: string;
  currency_code: string;
  currency_symbol: string;
  opening_balance: number;
  monthly_budget: number;
  theme: 'light' | 'dark';
  notifications: ProfileNotifications;
  dashboard_widgets: DashboardWidgets;
  created_at: string;
  updated_at: string;
};

export interface Database {
  public: {
    Tables: {
      profiles: Table<
        Profile,
        Omit<Profile, 'created_at' | 'updated_at'> &
          Partial<Pick<Profile, 'avatar_url' | 'tier' | 'currency_code' | 'currency_symbol' | 'opening_balance' | 'monthly_budget' | 'theme' | 'notifications' | 'dashboard_widgets' | 'created_at' | 'updated_at'>>,
        Partial<Omit<Profile, 'id' | 'created_at' | 'updated_at'>>
      >;
      transactions: Table<
        {
          id: string;
          user_id: string;
          title: string;
          subtitle: string | null;
          amount: number;
          type: TransactionType;
          category: string;
          date: string;
          time: string | null;
          account: string;
          account_details: string | null;
          status: TransactionStatus;
          notes: string | null;
          tax_note: string | null;
          icon: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          user_id: string;
          title: string;
          subtitle?: string | null;
          amount: number;
          type: TransactionType;
          category: string;
          date: string;
          time?: string | null;
          account: string;
          account_details?: string | null;
          status?: TransactionStatus;
          notes?: string | null;
          tax_note?: string | null;
          icon?: string | null;
          created_at?: string;
          updated_at?: string;
        }
      >;
      savings_goals: Table<
        {
          id: string;
          user_id: string;
          title: string;
          subtitle: string | null;
          target_amount: number;
          current_amount: number;
          target_date: string;
          category: string | null;
          icon: string | null;
          image_url: string | null;
          is_priority: boolean;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          user_id: string;
          title: string;
          subtitle?: string | null;
          target_amount: number;
          current_amount?: number;
          target_date: string;
          category?: string | null;
          icon?: string | null;
          image_url?: string | null;
          is_priority?: boolean;
          created_at?: string;
          updated_at?: string;
        }
      >;
      savings_goal_contributions: Table<
        {
          id: string;
          goal_id: string;
          user_id: string;
          amount: number;
          date: string;
          note: string | null;
          source_account: string | null;
          created_at: string;
        },
        {
          id?: string;
          goal_id: string;
          user_id: string;
          amount: number;
          date?: string;
          note?: string | null;
          source_account?: string | null;
          created_at?: string;
        }
      >;
      recurring_transactions: Table<
        {
          id: string;
          user_id: string;
          title: string;
          amount: number;
          type: TransactionType;
          category: string;
          frequency: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
          next_due_date: string;
          account: string;
          status: 'active' | 'paused';
          icon: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          user_id: string;
          title: string;
          amount: number;
          type: TransactionType;
          category: string;
          frequency: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
          next_due_date: string;
          account: string;
          status?: 'active' | 'paused';
          icon?: string | null;
          created_at?: string;
          updated_at?: string;
        }
      >;
      category_budgets: Table<
        {
          id: string;
          user_id: string;
          category: string;
          monthly_cap: number;
          color: string;
          icon: string;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          user_id: string;
          category: string;
          monthly_cap: number;
          color?: string;
          icon?: string;
          created_at?: string;
          updated_at?: string;
        }
      >;
    };
    Views: Record<never, never>;
    Functions: {
      contribute_to_savings_goal: {
        Args: {
          p_goal_id: string;
          p_amount: number;
          p_date: string | null;
          p_note: string | null;
          p_source_account: string | null;
        };
        Returns: { contribution_id: string; goal_current_amount: number }[];
      };
      delete_user_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
}
