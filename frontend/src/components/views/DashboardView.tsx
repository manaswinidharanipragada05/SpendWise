import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { DashboardWidgets, Transaction } from '../../types';
import {
  formatCurrency,
  formatCompactCurrency,
  formatDisplayDate,
  getMonthLabel,
  getMonthRangeLabel,
} from '../../utils/formatters';

export const DashboardView: React.FC = () => {
  const {
    user,
    updateUser,
    dataLoading,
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
    smartAlerts,
    transactions,
    goals,
    recurringRules,
    openAddTxnModal,
    openAddGoalModal,
    openContributeModal,
    openRebalanceBudgetModal,
    setCurrentView,
    openConfirm,
    deleteTransaction,
  } = useApp();

  const [recentFilter, setRecentFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [dashboardPeriod, setDashboardPeriod] = useState<'thisMonth' | 'prevMonth' | 'last6Months'>('thisMonth');
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number>(Math.max(0, monthlyCashflowSeries.length - 1));
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);

  const widgets = user.dashboardWidgets;

  const toggleWidget = async (key: keyof DashboardWidgets) => {
    await updateUser({
      dashboardWidgets: {
        ...widgets,
        [key]: !widgets[key],
      },
    });
  };

  // Greeting based on local hour
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  // Selected period metrics
  const periodMetrics = useMemo(() => {
    if (dashboardPeriod === 'thisMonth') {
      return {
        label: `This Month: ${getMonthRangeLabel()}`,
        subtitle: `Here's your financial overview for ${getMonthLabel(currentMonthKey, 'long')}.`,
        income: monthlyIncome,
        expenses: monthlyExpenses,
        net: netCashFlow,
        rate: savingsRate,
      };
    }
    if (dashboardPeriod === 'prevMonth') {
      const net = prevMonthIncome - prevMonthExpenses;
      const rate = prevMonthIncome > 0 ? Math.max(0, Math.round((net / prevMonthIncome) * 100)) : 0;
      return {
        label: `Last Month: ${getMonthLabel(prevMonthKey, 'long')}`,
        subtitle: `Financial summary for ${getMonthLabel(prevMonthKey, 'long')}.`,
        income: prevMonthIncome,
        expenses: prevMonthExpenses,
        net,
        rate,
      };
    }
    const sumInc = monthlyCashflowSeries.reduce((s, m) => s + m.income, 0);
    const sumExp = monthlyCashflowSeries.reduce((s, m) => s + m.expenses, 0);
    const net = sumInc - sumExp;
    const rate = sumInc > 0 ? Math.max(0, Math.round((net / sumInc) * 100)) : 0;
    return {
      label: 'Last 6 Months',
      subtitle: '6-month cumulative cash flow overview.',
      income: sumInc,
      expenses: sumExp,
      net,
      rate,
    };
  }, [
    dashboardPeriod,
    currentMonthKey,
    prevMonthKey,
    monthlyIncome,
    monthlyExpenses,
    prevMonthIncome,
    prevMonthExpenses,
    netCashFlow,
    savingsRate,
    monthlyCashflowSeries,
  ]);

  // MoM expense delta
  const expenseDeltaPct = useMemo(() => {
    if (prevMonthExpenses <= 0) return null;
    return Math.round(((monthlyExpenses - prevMonthExpenses) / prevMonthExpenses) * 100);
  }, [monthlyExpenses, prevMonthExpenses]);

  const incomeDeltaPct = useMemo(() => {
    if (prevMonthIncome <= 0) return null;
    return Math.round(((monthlyIncome - prevMonthIncome) / prevMonthIncome) * 100);
  }, [monthlyIncome, prevMonthIncome]);

  // Filter recent transactions
  const filteredRecent = useMemo(
    () =>
      transactions
        .filter((t) => (recentFilter === 'all' ? true : t.type === recentFilter))
        .slice(0, 5),
    [transactions, recentFilter]
  );

  // Real Goals for Spotlight
  const priorityGoal = useMemo(() => goals.find((g) => g.isPriority) || goals[0] || null, [goals]);
  const secondaryGoal = useMemo(
    () => goals.find((g) => priorityGoal && g.id !== priorityGoal.id) || null,
    [goals, priorityGoal]
  );

  const priorityGoalPercent = priorityGoal
    ? Math.min(100, Math.round((priorityGoal.currentAmount / Math.max(1, priorityGoal.targetAmount)) * 100))
    : 0;
  const priorityDaysLeft = useMemo(() => {
    if (!priorityGoal?.targetDate) return null;
    const diff = new Date(priorityGoal.targetDate).getTime() - Date.now();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }, [priorityGoal]);

  const secondaryGoalPercent = secondaryGoal
    ? Math.min(100, Math.round((secondaryGoal.currentAmount / Math.max(1, secondaryGoal.targetAmount)) * 100))
    : 0;

  const budgetLeft = Math.max(0, user.monthlyBudget - periodMetrics.expenses);
  const budgetOver = Math.max(0, periodMetrics.expenses - user.monthlyBudget);

  // Dynamic Cash Flow SVG geometry
  const chartGeometry = useMemo(() => {
    const data = monthlyCashflowSeries;
    const maxRaw = Math.max(...data.flatMap((d) => [d.income, d.expenses]), 1000);
    const niceMax = Math.ceil(maxRaw / 1000) * 1000;
    const leftX = 65;
    const rightX = 560;
    const topY = 30;
    const bottomY = 210;
    const stepX = data.length > 1 ? (rightX - leftX) / (data.length - 1) : 0;

    const toY = (val: number) => bottomY - (Math.max(0, val) / niceMax) * (bottomY - topY);

    const points = data.map((d, idx) => ({
      ...d,
      x: leftX + idx * stepX,
      incY: toY(d.income),
      expY: toY(d.expenses),
    }));

    const buildSmoothPath = (pts: { x: number; y: number }[]) => {
      if (pts.length === 0) return '';
      if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
      let path = `M ${pts[0].x} ${pts[0].y}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const cpX = (p0.x + p1.x) / 2;
        path += ` C ${cpX} ${p0.y}, ${cpX} ${p1.y}, ${p1.x} ${p1.y}`;
      }
      return path;
    };

    const incLine = buildSmoothPath(points.map((p) => ({ x: p.x, y: p.incY })));
    const incArea =
      points.length > 0
        ? `${incLine} L ${points[points.length - 1].x} ${bottomY} L ${points[0].x} ${bottomY} Z`
        : '';

    const expLine = buildSmoothPath(points.map((p) => ({ x: p.x, y: p.expY })));
    const expArea =
      points.length > 0
        ? `${expLine} L ${points[points.length - 1].x} ${bottomY} L ${points[0].x} ${bottomY} Z`
        : '';

    const yTicks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => ({
      y: bottomY - ratio * (bottomY - topY),
      label: formatCompactCurrency(niceMax * ratio, user.currencySymbol, user.currencyCode),
    }));

    return { points, incLine, incArea, expLine, expArea, yTicks, bottomY };
  }, [monthlyCashflowSeries, user.currencySymbol, user.currencyCode]);

  const activePoint =
    chartGeometry.points[hoveredMonthIdx] || chartGeometry.points[chartGeometry.points.length - 1];

  // Dynamic Donut SVG segments
  const donutSegments = useMemo(() => {
    const radius = 44;
    const circumference = 2 * Math.PI * radius;
    const total = categoryBreakdown.reduce((s, c) => s + c.amount, 0);
    if (total <= 0) return [];
    let accumulated = 0;
    return categoryBreakdown.slice(0, 5).map((item) => {
      const length = (item.amount / total) * circumference;
      const seg = {
        ...item,
        dashArray: `${Math.max(0, length - 3)} ${circumference}`,
        dashOffset: -accumulated,
      };
      accumulated += length;
      return seg;
    });
  }, [categoryBreakdown]);

  // Next active recurring bill for quick banner
  const nextRecurringBill = useMemo(() => {
    const active = recurringRules
      .filter((r) => r.status === 'active')
      .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));
    return active[0] || null;
  }, [recurringRules]);

  const handleDeleteRecent = (txn: Transaction, e: React.MouseEvent) => {
    e.stopPropagation();
    openConfirm({
      title: 'Delete Transaction?',
      message: `Remove "${txn.title}" (${formatCurrency(txn.amount, user.currencySymbol, user.currencyCode)}) from your ledger?`,
      confirmLabel: 'Delete',
      isDestructive: true,
      onConfirm: () => deleteTransaction(txn.id),
    });
  };

  if (dataLoading) {
    return (
      <div className="flex flex-col w-full pb-16 space-y-8 animate-pulse">
        <div className="h-14 w-72 bg-surface-container rounded-2xl mt-2" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 bg-surface-container-lowest rounded-2xl p-6 shadow-sm" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-80 bg-surface-container-lowest rounded-2xl" />
          <div className="lg:col-span-5 h-80 bg-surface-container-lowest rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full pb-16 space-y-8 animate-in fade-in duration-150">
      {/* Top Greeting & Action Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-2">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container-high text-primary font-label-sm text-label-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
              Supabase Cloud Sync
            </span>
            <span className="font-body-sm text-body-sm text-outline">
              {transactions.length} ledger {transactions.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
            {greeting}, {user.name.split(' ')[0]}
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">{periodMetrics.subtitle}</p>
        </div>

        {/* Controls / Action Toolbar */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Interactive Period Selector */}
          <div className="relative">
            <select
              value={dashboardPeriod}
              onChange={(e) => setDashboardPeriod(e.target.value as any)}
              aria-label="Select dashboard reporting period"
              className="appearance-none bg-surface-container-lowest text-on-surface font-label-md text-label-md pl-10 pr-9 py-2.5 rounded-xl shadow-[0_8px_30px_rgba(49,46,129,0.06)] hover:bg-surface-container-low transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="thisMonth">This Month: {getMonthRangeLabel()}</option>
              <option value="prevMonth">Last Month: {getMonthLabel(prevMonthKey, 'long')}</option>
              <option value="last6Months">Last 6 Months</option>
            </select>
            <span className="material-symbols-outlined text-[18px] text-primary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
              date_range
            </span>
            <span className="material-symbols-outlined text-[18px] text-outline absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
              expand_more
            </span>
          </div>

          {/* Dashboard Personalization Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsCustomizeOpen(!isCustomizeOpen)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-colors"
              title="Customize dashboard widgets"
            >
              <span className="material-symbols-outlined text-[18px] text-primary">tune</span>
              <span className="hidden sm:inline">Widgets</span>
            </button>

            {isCustomizeOpen && (
              <div className="absolute right-0 top-12 w-64 bg-surface-container-lowest rounded-2xl p-4 shadow-[0_16px_40px_rgba(49,46,129,0.16)] border border-surface-container-high z-50 space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
                  <span className="font-label-md text-label-md font-bold text-on-surface">
                    Dashboard Widgets
                  </span>
                  <button
                    onClick={() => setIsCustomizeOpen(false)}
                    className="text-outline hover:text-on-surface"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                </div>
                {(
                  [
                    ['summaryCards', 'Summary KPI Cards'],
                    ['smartAlerts', 'Smart Budget Alerts'],
                    ['cashFlowChart', 'Monthly Cash Flow Chart'],
                    ['spendingBreakdown', 'Spending Breakdown Donut'],
                    ['recentTransactions', 'Recent Transactions'],
                    ['savingsSpotlight', 'Savings Goals Spotlight'],
                  ] as [keyof DashboardWidgets, string][]
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-surface-container-low cursor-pointer"
                  >
                    <span className="font-body-sm text-body-sm text-on-surface">{label}</span>
                    <input
                      type="checkbox"
                      checked={widgets[key]}
                      onChange={() => toggleWidget(key)}
                      className="w-4 h-4 accent-primary cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => openAddTxnModal()}
            className="group relative flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-on-primary font-label-md text-label-md shadow-[0_10px_25px_rgba(53,37,205,0.28)] hover:shadow-[0_14px_30px_rgba(113,42,226,0.38)] active:scale-[0.98] transition-all overflow-hidden"
          >
            <span className="material-symbols-outlined text-[20px] transition-transform group-hover:rotate-90">
              add
            </span>
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {/* Smart Budget Alerts Strip (75%, 90%, 100%, Exceeded) */}
      {widgets.smartAlerts && smartAlerts.length > 0 && (
        <div className="bg-surface-container-lowest rounded-2xl p-4 shadow-[0_8px_30px_rgba(49,46,129,0.06)] border border-surface-container-high/70">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-amber-500">notifications_active</span>
              <h2 className="font-title-md text-title-md text-on-surface font-bold">
                Smart Budget Alerts ({smartAlerts.length})
              </h2>
            </div>
            <button
              onClick={openRebalanceBudgetModal}
              className="text-primary font-label-sm text-label-sm font-semibold hover:underline self-start sm:self-auto"
            >
              Adjust Category Caps →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {smartAlerts.slice(0, 3).map((alert) => {
              const isDanger = alert.level === 'exceeded' || alert.level === '100';
              return (
                <div
                  key={alert.id}
                  className={`p-3 rounded-xl border flex items-start justify-between gap-2 ${
                    isDanger
                      ? 'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300'
                      : 'bg-amber-500/10 border-amber-500/25 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-label-md text-label-md font-semibold truncate">{alert.category}</div>
                    <div className="text-xs opacity-90">
                      {formatCurrency(alert.spent, user.currencySymbol, user.currencyCode, {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}{' '}
                      /{' '}
                      {formatCurrency(alert.cap, user.currencySymbol, user.currencyCode, {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                      isDanger ? 'bg-rose-600 text-white' : 'bg-amber-500 text-white'
                    }`}
                  >
                    {alert.percentage}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4 Refined Financial Summary Cards */}
      {widgets.summaryCards && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1: Total Balance */}
          <div className="relative bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] hover:shadow-[0_12px_36px_rgba(49,46,129,0.1)] transition-all flex flex-col justify-between overflow-hidden">
            <div className="flex items-start justify-between mb-4">
              <div>
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-medium">
                  Total Balance
                </span>
                <div className="font-mono-metric-lg text-mono-metric-lg text-on-surface mt-1.5 tabular-nums">
                  {formatCurrency(totalBalance, user.currencySymbol, user.currencyCode)}
                </div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-surface-container-high flex items-center justify-center text-primary shrink-0">
                <span className="material-symbols-outlined text-[22px]">account_balance_wallet</span>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <span
                className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-label-sm text-label-sm font-semibold ${
                  netCashFlow >= 0 ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">
                  {netCashFlow >= 0 ? 'trending_up' : 'trending_down'}
                </span>
                {netCashFlow >= 0 ? '+' : ''}
                {formatCompactCurrency(netCashFlow, user.currencySymbol, user.currencyCode)}
              </span>
              <span className="font-body-sm text-body-sm text-outline">net this month</span>
            </div>
          </div>

          {/* Card 2: Monthly Income */}
          <div className="relative bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] hover:shadow-[0_12px_36px_rgba(49,46,129,0.1)] transition-all flex flex-col justify-between overflow-hidden">
            <div className="flex items-start justify-between mb-4">
              <div>
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-medium">
                  {dashboardPeriod === 'last6Months' ? '6-Mo Income' : 'Monthly Income'}
                </span>
                <div className="font-mono-metric-lg text-mono-metric-lg text-on-surface mt-1.5 tabular-nums">
                  {formatCurrency(periodMetrics.income, user.currencySymbol, user.currencyCode)}
                </div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 shrink-0">
                <span className="material-symbols-outlined text-[22px]">arrow_downward_alt</span>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="font-body-sm text-body-sm text-on-surface-variant">Inflow total</span>
              <span className="font-label-sm text-label-sm text-emerald-600 font-medium">
                {incomeDeltaPct !== null
                  ? `${incomeDeltaPct >= 0 ? '+' : ''}${incomeDeltaPct}% vs last mo`
                  : `${transactions.filter((t) => t.type === 'income').length} entries`}
              </span>
            </div>
          </div>

          {/* Card 3: Monthly Expenses */}
          <div className="relative bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] hover:shadow-[0_12px_36px_rgba(49,46,129,0.1)] transition-all flex flex-col justify-between overflow-hidden">
            <div className="flex items-start justify-between mb-4">
              <div>
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-medium">
                  {dashboardPeriod === 'last6Months' ? '6-Mo Expenses' : 'Monthly Expenses'}
                </span>
                <div className="font-mono-metric-lg text-mono-metric-lg text-on-surface mt-1.5 tabular-nums">
                  {formatCurrency(periodMetrics.expenses, user.currencySymbol, user.currencyCode)}
                </div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-500 shrink-0">
                <span className="material-symbols-outlined text-[22px]">arrow_upward_alt</span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2">
              <span className="font-body-sm text-body-sm text-outline truncate">
                Cap:{' '}
                <span className="text-on-surface font-medium">
                  {formatCompactCurrency(user.monthlyBudget, user.currencySymbol, user.currencyCode)}
                </span>
                {expenseDeltaPct !== null && (
                  <span className="ml-1 text-xs">
                    ({expenseDeltaPct >= 0 ? '+' : ''}
                    {expenseDeltaPct}%)
                  </span>
                )}
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full font-label-sm text-label-sm shrink-0 ${
                  budgetOver > 0
                    ? 'bg-rose-500/15 text-rose-600 font-semibold'
                    : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                {budgetOver > 0
                  ? `${formatCompactCurrency(budgetOver, user.currencySymbol, user.currencyCode)} over`
                  : `${formatCompactCurrency(budgetLeft, user.currencySymbol, user.currencyCode)} left`}
              </span>
            </div>
          </div>

          {/* Card 4: Savings Rate */}
          <div className="relative bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] hover:shadow-[0_12px_36px_rgba(49,46,129,0.1)] transition-all flex flex-col justify-between overflow-hidden">
            <div className="flex items-start justify-between mb-2">
              <div>
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-medium">
                  Savings Rate
                </span>
                <div className="flex items-baseline gap-2 mt-1.5">
                  <span className="font-mono-metric-lg text-mono-metric-lg text-on-surface tabular-nums">
                    {periodMetrics.rate}%
                  </span>
                  <span className="font-body-sm text-body-sm text-outline">of income</span>
                </div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-secondary-fixed flex items-center justify-center text-secondary shrink-0">
                <span className="material-symbols-outlined text-[22px]">savings</span>
              </div>
            </div>
            <div className="space-y-1.5 pt-1">
              <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-primary to-secondary h-full rounded-full transition-all duration-700"
                  style={{ width: `${Math.min(100, periodMetrics.rate)}%` }}
                />
              </div>
              <div className="flex items-center justify-between font-body-sm text-body-sm">
                <span className="text-on-surface-variant">
                  {periodMetrics.net >= 0 ? 'Saved:' : 'Deficit:'}{' '}
                  {formatCompactCurrency(Math.abs(periodMetrics.net), user.currencySymbol, user.currencyCode)}
                </span>
                <span className="text-primary font-medium">
                  {goals.length} {goals.length === 1 ? 'goal' : 'goals'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Analytics Section: 2-Column Grid */}
      {(widgets.cashFlowChart || widgets.spendingBreakdown) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Dynamic Cash Flow Graph */}
          {widgets.cashFlowChart && (
            <div
              className={`${
                widgets.spendingBreakdown ? 'lg:col-span-7' : 'lg:col-span-12'
              } bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex flex-col justify-between`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <div>
                  <h2 className="font-title-md text-title-md text-on-surface font-bold">Monthly Cash Flow</h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Real inflows versus spending across the last 6 months
                  </p>
                </div>
                <div className="flex items-center gap-4 bg-surface-container-low px-3 py-1.5 rounded-xl">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                    <span className="font-label-sm text-label-sm text-on-surface font-medium">Income</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                    <span className="font-label-sm text-label-sm text-on-surface font-medium">Expenses</span>
                  </div>
                </div>
              </div>

              {transactions.length === 0 ? (
                <div className="h-[260px] flex flex-col items-center justify-center text-center bg-surface-container-low/50 rounded-2xl p-6">
                  <span className="material-symbols-outlined text-[40px] text-outline mb-2">show_chart</span>
                  <p className="font-title-md text-title-md text-on-surface font-semibold">No Cash Flow Data Yet</p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant max-w-xs mt-1 mb-4">
                    Add your first income or expense transaction to plot your 6-month trendline.
                  </p>
                  <button
                    onClick={() => openAddTxnModal()}
                    className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-sm text-label-sm font-semibold"
                  >
                    + Add Transaction
                  </button>
                </div>
              ) : (
                <div className="relative w-full h-[270px]">
                  <svg className="w-full h-full overflow-visible" fill="none" viewBox="0 0 600 240">
                    <defs>
                      <linearGradient id="incomeFillDash" x1="0" y1="0" x2="0" y2="240" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#3525cd" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#3525cd" stopOpacity="0.0" />
                      </linearGradient>
                      <linearGradient id="expenseFillDash" x1="0" y1="0" x2="0" y2="240" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#712ae2" stopOpacity="0.15" />
                        <stop offset="100%" stopColor="#712ae2" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {chartGeometry.yTicks.map((t, i) => (
                      <g key={i}>
                        <line
                          x1="50"
                          y1={t.y}
                          x2="585"
                          y2={t.y}
                          stroke="var(--color-surface-container-high)"
                          strokeWidth="1"
                          strokeDasharray={i === chartGeometry.yTicks.length - 1 ? undefined : '3 3'}
                        />
                        <text x="44" y={t.y + 4} fill="var(--color-outline)" fontSize="10" textAnchor="end">
                          {t.label}
                        </text>
                      </g>
                    ))}

                    <path d={chartGeometry.incArea} fill="url(#incomeFillDash)" />
                    <path d={chartGeometry.incLine} fill="none" stroke="#3525cd" strokeWidth="3" strokeLinecap="round" />

                    <path d={chartGeometry.expArea} fill="url(#expenseFillDash)" />
                    <path
                      d={chartGeometry.expLine}
                      fill="none"
                      stroke="#712ae2"
                      strokeWidth="2.5"
                      strokeDasharray="4 2"
                      strokeLinecap="round"
                    />

                    {activePoint && (
                      <line
                        x1={activePoint.x}
                        y1="25"
                        x2={activePoint.x}
                        y2={chartGeometry.bottomY}
                        stroke="#4F46E5"
                        strokeWidth="1.5"
                        strokeDasharray="2 2"
                      />
                    )}

                    {chartGeometry.points.map((pt, idx) => {
                      const isActive = hoveredMonthIdx === idx;
                      return (
                        <g
                          key={pt.monthKey}
                          onMouseEnter={() => setHoveredMonthIdx(idx)}
                          onClick={() => setHoveredMonthIdx(idx)}
                          className="cursor-pointer"
                        >
                          <rect x={pt.x - 32} y="20" width="64" height="205" fill="transparent" />
                          <circle
                            cx={pt.x}
                            cy={pt.incY}
                            r={isActive ? 5.5 : 3.5}
                            fill="#3525cd"
                            stroke="#fff"
                            strokeWidth={isActive ? 2 : 0}
                          />
                          <circle
                            cx={pt.x}
                            cy={pt.expY}
                            r={isActive ? 5.5 : 3.5}
                            fill="#712ae2"
                            stroke="#fff"
                            strokeWidth={isActive ? 2 : 0}
                          />
                          <text
                            x={pt.x}
                            y="232"
                            fill={isActive ? '#3525cd' : 'var(--color-outline)'}
                            fontSize="11"
                            fontWeight={isActive ? '700' : '500'}
                            textAnchor="middle"
                          >
                            {pt.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  {/* Dynamic Interactive Tooltip */}
                  {activePoint && (
                    <div className="absolute right-2 top-1 bg-surface-container-lowest/95 backdrop-blur-md px-3.5 py-2.5 rounded-xl shadow-[0_8px_24px_rgba(49,46,129,0.14)] border border-surface-container-high pointer-events-none">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-outline mb-1">
                        {getMonthLabel(activePoint.monthKey, 'long')}
                      </div>
                      <div className="text-xs flex items-center justify-between gap-4">
                        <span className="text-on-surface-variant">Income:</span>
                        <span className="font-mono font-bold text-primary">
                          {formatCurrency(activePoint.income, user.currencySymbol, user.currencyCode)}
                        </span>
                      </div>
                      <div className="text-xs flex items-center justify-between gap-4">
                        <span className="text-on-surface-variant">Expenses:</span>
                        <span className="font-mono font-bold text-secondary">
                          {formatCurrency(activePoint.expenses, user.currencySymbol, user.currencyCode)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-4 pt-3 flex items-center justify-between font-body-sm text-body-sm text-on-surface-variant bg-surface-container-low px-4 py-2 rounded-xl">
                <span>Net Cash Flow ({periodMetrics.label.split(':')[0]}):</span>
                <span
                  className={`font-mono-metric-md text-mono-metric-md font-semibold ${
                    periodMetrics.net >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {periodMetrics.net >= 0 ? '+' : ''}
                  {formatCurrency(periodMetrics.net, user.currencySymbol, user.currencyCode)}
                </span>
              </div>
            </div>
          )}

          {/* Right Column: Dynamic Spending Breakdown Donut */}
          {widgets.spendingBreakdown && (
            <div
              className={`${
                widgets.cashFlowChart ? 'lg:col-span-5' : 'lg:col-span-12'
              } bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h2 className="font-title-md text-title-md text-on-surface font-bold">Spending Breakdown</h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {getMonthLabel(currentMonthKey, 'long')} category distribution
                  </p>
                </div>
                <button
                  onClick={() => setCurrentView('analytics')}
                  className="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container-high transition-colors"
                  title="Open Category Analytics"
                >
                  <span className="material-symbols-outlined text-[20px]">more_horiz</span>
                </button>
              </div>

              {categoryBreakdown.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                  <span className="material-symbols-outlined text-[38px] text-outline mb-2">donut_large</span>
                  <p className="font-label-md text-label-md text-on-surface font-semibold">
                    No Expenses This Month
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                    Record an expense to see live category percentages.
                  </p>
                </div>
              ) : (
                <>
                  <div className="relative flex items-center justify-center my-3">
                    <svg className="w-48 h-48 -rotate-90" viewBox="0 0 120 120">
                      <circle
                        cx="60"
                        cy="60"
                        r="44"
                        fill="none"
                        stroke="var(--color-surface-container-high)"
                        strokeWidth="12"
                      />
                      {donutSegments.map((seg) => (
                        <circle
                          key={seg.category}
                          cx="60"
                          cy="60"
                          r="44"
                          fill="none"
                          stroke={seg.color}
                          strokeWidth="12"
                          strokeDasharray={seg.dashArray}
                          strokeDashoffset={seg.dashOffset}
                          strokeLinecap="round"
                          className="transition-all duration-300 hover:opacity-85"
                        />
                      ))}
                    </svg>

                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-8">
                      <span className="font-body-sm text-body-sm text-outline">Total Spent</span>
                      <span className="font-title-md text-title-md text-on-surface font-bold tracking-tight">
                        {formatCompactCurrency(monthlyExpenses, user.currencySymbol, user.currencyCode)}
                      </span>
                      <span className="font-label-sm text-label-sm text-primary font-medium">
                        {user.monthlyBudget > 0 ? Math.round((monthlyExpenses / user.monthlyBudget) * 100) : 0}% cap
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 mt-1">
                    {categoryBreakdown.slice(0, 5).map((item) => (
                      <div
                        key={item.category}
                        className="flex items-center justify-between text-body-sm font-body-sm py-1 px-2 rounded-lg hover:bg-surface-container-low transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-3 h-3 rounded-md shrink-0" style={{ backgroundColor: item.color }} />
                          <span className="text-on-surface font-medium truncate">{item.category}</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-outline font-label-sm">{item.percentage}%</span>
                          <span className="font-mono-metric-md text-body-md text-on-surface font-semibold tabular-nums">
                            {formatCurrency(item.amount, user.currencySymbol, user.currencyCode)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Lower Section: Recent Transactions & Savings Goals Spotlight */}
      {(widgets.recentTransactions || widgets.savingsSpotlight) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Recent Transactions */}
          {widgets.recentTransactions && (
            <div
              className={`${
                widgets.savingsSpotlight ? 'lg:col-span-8' : 'lg:col-span-12'
              } bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] space-y-5`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-title-md text-title-md text-on-surface font-bold">Recent Transactions</h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Latest activity across your accounts
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center bg-surface-container p-1 rounded-xl">
                    {(['all', 'expense', 'income'] as const).map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setRecentFilter(tab)}
                        className={`px-3 py-1 rounded-lg font-label-sm text-label-sm capitalize transition-all ${
                          recentFilter === tab
                            ? 'bg-surface-container-lowest text-primary shadow-sm font-semibold'
                            : 'text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setCurrentView('transactions')}
                    className="inline-flex items-center gap-1 font-label-sm text-label-sm text-primary hover:text-secondary font-medium transition-colors"
                  >
                    <span>View All</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </button>
                </div>
              </div>

              {filteredRecent.length > 0 ? (
                <div className="divide-y divide-surface-container-low space-y-1">
                  {filteredRecent.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between p-3.5 rounded-xl hover:bg-surface-container-low transition-colors group cursor-pointer"
                      onClick={() => openAddTxnModal(t)}
                      title="Click to edit entry"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${
                            t.type === 'income'
                              ? 'bg-emerald-500/10 text-emerald-600'
                              : 'bg-surface-container text-primary'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[20px]">{t.icon || 'receipt'}</span>
                        </div>
                        <div className="min-w-0">
                          <div className="font-title-md text-title-md text-on-surface font-semibold truncate">
                            {t.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-body-sm text-body-sm text-outline">
                            <span>{t.category}</span>
                            <span>•</span>
                            <span>{formatDisplayDate(t.date)}</span>
                            <span>•</span>
                            <span>{t.account}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 pl-3">
                        <div className="text-right">
                          <div
                            className={`font-mono-metric-md text-mono-metric-md tabular-nums ${
                              t.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {t.type === 'income' ? '+' : '-'}
                            {formatCurrency(t.amount, user.currencySymbol, user.currencyCode)}
                          </div>
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full font-label-sm text-label-sm ${
                              t.type === 'income'
                                ? 'bg-emerald-500/10 text-emerald-600'
                                : 'bg-rose-500/10 text-rose-600'
                            }`}
                          >
                            {t.type === 'income' ? 'Income' : 'Expense'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteRecent(t, e)}
                          className="p-1.5 rounded-lg text-outline opacity-0 group-hover:opacity-100 hover:text-rose-600 hover:bg-rose-500/10 transition-all"
                          title="Delete entry"
                          aria-label={`Delete ${t.title}`}
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center space-y-3 bg-surface-container-low/40 rounded-2xl">
                  <span className="material-symbols-outlined text-[38px] text-outline">receipt_long</span>
                  <div className="font-title-md text-title-md text-on-surface font-semibold">
                    No {recentFilter === 'all' ? '' : recentFilter} transactions yet
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant max-w-sm mx-auto">
                    Start logging income and expenses to populate your live financial ledger.
                  </p>
                  <button
                    onClick={() => openAddTxnModal()}
                    className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-sm text-label-sm font-semibold"
                  >
                    + Add Transaction
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Right Column: Savings Goals Showcase */}
          {widgets.savingsSpotlight && (
            <div className={`${widgets.recentTransactions ? 'lg:col-span-4' : 'lg:col-span-12'} space-y-6`}>
              {priorityGoal ? (
                <div className="relative bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] overflow-hidden">
                  <div className="flex items-center justify-between mb-4">
                    <span className="px-2.5 py-1 rounded-full bg-primary/10 text-primary font-label-sm text-label-sm font-semibold">
                      {priorityGoal.isPriority ? 'Priority Goal' : 'Active Goal'}
                    </span>
                    <span className="font-body-sm text-body-sm text-outline">
                      Target: {formatDisplayDate(priorityGoal.targetDate)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-surface-container-high text-primary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[24px]">{priorityGoal.icon || 'savings'}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="font-headline-sm text-headline-sm text-on-surface font-bold truncate">
                        {priorityGoal.title}
                      </div>
                      <div className="font-body-sm text-body-sm text-on-surface-variant">
                        {priorityGoalPercent >= 100
                          ? 'Target Completed!'
                          : priorityDaysLeft !== null && priorityDaysLeft < 0
                          ? `${Math.abs(priorityDaysLeft)} days overdue`
                          : `${priorityDaysLeft ?? 0} days remaining`}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between">
                      <span className="font-mono-metric-md text-mono-metric-md text-on-surface tabular-nums font-bold">
                        {formatCurrency(priorityGoal.currentAmount, user.currencySymbol, user.currencyCode)}
                      </span>
                      <span className="font-body-sm text-body-sm text-outline">
                        of {formatCurrency(priorityGoal.targetAmount, user.currencySymbol, user.currencyCode)}
                      </span>
                    </div>

                    <div className="w-full bg-surface-container-high h-2.5 rounded-full overflow-hidden p-0.5">
                      <div
                        className="h-full bg-gradient-to-r from-primary via-secondary to-primary rounded-full transition-all duration-700"
                        style={{ width: `${priorityGoalPercent}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between font-label-sm text-label-sm pt-1">
                      <span className="text-primary font-semibold">{priorityGoalPercent}% achieved</span>
                      <span className="text-on-surface-variant font-medium">
                        {formatCurrency(
                          Math.max(0, priorityGoal.targetAmount - priorityGoal.currentAmount),
                          user.currencySymbol,
                          user.currencyCode,
                          { minimumFractionDigits: 0, maximumFractionDigits: 0 }
                        )}{' '}
                        to go
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => openContributeModal(priorityGoal)}
                    className="w-full mt-4 py-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-primary font-label-md text-label-md font-semibold transition-colors flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">add_circle</span>
                    <span>Add Contribution</span>
                  </button>
                </div>
              ) : (
                <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-surface-container-high text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[24px]">savings</span>
                  </div>
                  <div className="font-title-md text-title-md text-on-surface font-bold">No Savings Goals Yet</div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Create a target milestone to monitor contributions and stay ahead of your goals.
                  </p>
                  <button
                    onClick={() => openAddGoalModal()}
                    className="w-full py-2.5 rounded-xl bg-primary text-on-primary font-label-md text-label-md font-semibold"
                  >
                    + Create First Goal
                  </button>
                </div>
              )}

              {secondaryGoal && (
                <div className="bg-surface-container-lowest rounded-2xl p-5 shadow-[0_8px_30px_rgba(49,46,129,0.06)] space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[18px]">{secondaryGoal.icon || 'shield'}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="font-label-md text-label-md text-on-surface font-semibold truncate">
                          {secondaryGoal.title}
                        </div>
                        <div className="font-body-sm text-body-sm text-outline">
                          Target: {formatDisplayDate(secondaryGoal.targetDate)}
                        </div>
                      </div>
                    </div>
                    <span className="font-label-sm text-label-sm text-emerald-600 font-semibold">
                      {secondaryGoalPercent}%
                    </span>
                  </div>
                  <div className="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${secondaryGoalPercent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between font-body-sm text-body-sm text-on-surface-variant pt-1">
                    <span className="tabular-nums font-mono-metric-md text-body-md text-on-surface font-semibold">
                      {formatCurrency(secondaryGoal.currentAmount, user.currencySymbol, user.currencyCode, {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </span>
                    <span className="text-outline">
                      / {formatCurrency(secondaryGoal.targetAmount, user.currencySymbol, user.currencyCode, {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-surface-container-high/50 flex items-center justify-between">
                    <button
                      onClick={() => setCurrentView('savings-goals')}
                      className="font-label-sm text-label-sm text-primary hover:underline font-medium flex items-center gap-1"
                    >
                      <span>View All Goals ({goals.length})</span>
                      <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Capital Action Banner */}
              <div className="bg-gradient-to-br from-primary to-secondary text-on-primary rounded-2xl p-5 shadow-[0_12px_36px_rgba(49,46,129,0.18)] flex items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="font-label-md text-label-md font-semibold">Recurring Rules</div>
                  <div className="font-body-sm text-body-sm text-on-primary-container truncate">
                    {nextRecurringBill
                      ? `Next: ${nextRecurringBill.title} (${formatDisplayDate(nextRecurringBill.nextDueDate)})`
                      : 'Automate bills & subscriptions'}
                  </div>
                </div>
                <button
                  onClick={() => setCurrentView('recurring')}
                  className="bg-surface-container-lowest text-primary px-3 py-1.5 rounded-xl font-label-sm text-label-sm font-semibold hover:bg-surface-container-high transition-colors shrink-0"
                >
                  Manage
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
