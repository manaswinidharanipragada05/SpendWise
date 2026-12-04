import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { CATEGORY_COLOR_MAP, CATEGORY_ICON_MAP } from '../../data/initialData';
import {
  formatCurrency,
  formatCompactCurrency,
  getLastNMonthKeys,
  getMonthLabel,
  generateMonthlyReportPDF,
} from '../../utils/formatters';

type AnalyticsRange = 'thisMonth' | 'last3Months' | 'last6Months' | 'thisYear' | 'allTime';

export const AnalyticsView: React.FC = () => {
  const {
    user,
    dataLoading,
    transactions,
    categoryBudgets,
    recurringRules,
    currentMonthKey,
    prevMonthKey,
    monthlyIncome,
    monthlyExpenses,
    prevMonthIncome,
    prevMonthExpenses,
    setCurrentView,
    openRebalanceBudgetModal,
    openAddTxnModal,
    addToast,
  } = useApp();

  const [range, setRange] = useState<AnalyticsRange>('last6Months');
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number>(0);

  // Filter transactions by selected Analytics range
  const rangeTransactions = useMemo(() => {
    const curYear = currentMonthKey.slice(0, 4);
    const keys3 = new Set(getLastNMonthKeys(3));
    const keys6 = new Set(getLastNMonthKeys(6));

    return transactions.filter((t) => {
      const ym = t.date.slice(0, 7);
      if (range === 'thisMonth') return ym === currentMonthKey;
      if (range === 'last3Months') return keys3.has(ym);
      if (range === 'last6Months') return keys6.has(ym);
      if (range === 'thisYear') return t.date.startsWith(curYear);
      return true;
    });
  }, [transactions, range, currentMonthKey]);

  const rangeLabel = useMemo(() => {
    switch (range) {
      case 'thisMonth':
        return getMonthLabel(currentMonthKey, 'long');
      case 'last3Months':
        return 'Last 3 Months';
      case 'last6Months':
        return 'Last 6 Months';
      case 'thisYear':
        return `Year ${currentMonthKey.slice(0, 4)}`;
      case 'allTime':
        return 'All Recorded History';
    }
  }, [range, currentMonthKey]);

  // Core KPIs for selected range
  const kpis = useMemo(() => {
    let income = 0;
    let expenses = 0;
    const catTotals: Record<string, number> = {};

    rangeTransactions.forEach((t) => {
      if (t.type === 'income') {
        income += t.amount;
      } else {
        expenses += t.amount;
        catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
      }
    });

    const net = income - expenses;
    const savingsRate = income > 0 ? Math.max(0, Math.round((net / income) * 100)) : 0;
    const burnRate = income > 0 ? Math.round((expenses / income) * 100) : 0;

    const categoryBreakdown = Object.entries(catTotals)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: expenses > 0 ? Math.round((amount / expenses) * 100) : 0,
        color: CATEGORY_COLOR_MAP[category] || '#3525cd',
      }))
      .sort((a, b) => b.amount - a.amount);

    return { income, expenses, net, savingsRate, burnRate, categoryBreakdown };
  }, [rangeTransactions]);

  // Monthly Trend Data Series
  const monthsData = useMemo(() => {
    const monthCount = range === 'last3Months' ? 3 : range === 'thisMonth' ? 3 : 6;
    const keys =
      range === 'thisYear'
        ? Array.from({ length: 12 }, (_, i) => `${currentMonthKey.slice(0, 4)}-${String(i + 1).padStart(2, '0')}`).slice(
            0,
            Number(currentMonthKey.slice(5, 7))
          )
        : range === 'allTime'
        ? Array.from(new Set(transactions.map((t) => t.date.slice(0, 7)))).sort().slice(-10)
        : getLastNMonthKeys(monthCount);

    const activeKeys = keys.length > 0 ? keys : getLastNMonthKeys(6);
    const map: Record<string, { income: number; expenses: number }> = {};

    transactions.forEach((t) => {
      const ym = t.date.slice(0, 7);
      if (!map[ym]) map[ym] = { income: 0, expenses: 0 };
      if (t.type === 'income') map[ym].income += t.amount;
      else map[ym].expenses += t.amount;
    });

    return activeKeys.map((mk) => ({
      monthKey: mk,
      label: getMonthLabel(mk, 'short'),
      income: map[mk]?.income || 0,
      expenses: map[mk]?.expenses || 0,
    }));
  }, [transactions, range, currentMonthKey]);

  const activePointIndex = Math.min(hoveredMonthIdx, Math.max(0, monthsData.length - 1));
  const activeData = monthsData[activePointIndex] || monthsData[monthsData.length - 1];

  // SVG Chart Geometry
  const chartSvg = useMemo(() => {
    const maxVal = Math.max(...monthsData.flatMap((m) => [m.income, m.expenses]), 1000);
    const niceMax = Math.ceil(maxVal / 1000) * 1000;
    const leftX = 70;
    const rightX = 765;
    const topY = 40;
    const bottomY = 320;
    const stepX = monthsData.length > 1 ? (rightX - leftX) / (monthsData.length - 1) : 0;

    const toY = (val: number) => bottomY - (Math.max(0, val) / niceMax) * (bottomY - topY);

    const points = monthsData.map((m, i) => ({
      ...m,
      x: monthsData.length === 1 ? (leftX + rightX) / 2 : leftX + i * stepX,
      incY: toY(m.income),
      expY: toY(m.expenses),
    }));

    const buildPath = (pts: { x: number; y: number }[]) => {
      if (pts.length === 0) return '';
      if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
      let d = `M ${pts[0].x} ${pts[0].y}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const cx = (p0.x + p1.x) / 2;
        d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
      }
      return d;
    };

    const incLine = buildPath(points.map((p) => ({ x: p.x, y: p.incY })));
    const incArea =
      points.length > 0 ? `${incLine} L ${points[points.length - 1].x} ${bottomY} L ${points[0].x} ${bottomY} Z` : '';
    const expLine = buildPath(points.map((p) => ({ x: p.x, y: p.expY })));
    const expArea =
      points.length > 0 ? `${expLine} L ${points[points.length - 1].x} ${bottomY} L ${points[0].x} ${bottomY} Z` : '';

    const yTicks = [1, 0.75, 0.5, 0.25, 0].map((r) => ({
      y: bottomY - r * (bottomY - topY),
      label: formatCompactCurrency(niceMax * r, user.currencySymbol, user.currencyCode),
    }));

    return { points, incLine, incArea, expLine, expArea, yTicks, bottomY };
  }, [monthsData, user.currencySymbol, user.currencyCode]);

  // Category Velocity (Current Month Actual vs Monthly Cap)
  const categoryVelocity = useMemo(() => {
    const spentMap: Record<string, number> = {};
    transactions.forEach((t) => {
      if (t.type === 'expense' && t.date.startsWith(currentMonthKey)) {
        spentMap[t.category] = (spentMap[t.category] || 0) + t.amount;
      }
    });

    return categoryBudgets.map((b) => {
      const spent = spentMap[b.category] || 0;
      const pct = b.monthlyCap > 0 ? Math.round((spent / b.monthlyCap) * 100) : 0;
      return {
        ...b,
        spent,
        pct,
        icon: b.icon || CATEGORY_ICON_MAP[b.category] || 'category',
        color: b.color || CATEGORY_COLOR_MAP[b.category] || '#3525cd',
      };
    });
  }, [transactions, categoryBudgets, currentMonthKey]);

  // Month-over-Month Comparisons
  const momExpenseChange = useMemo(() => {
    if (prevMonthExpenses <= 0) return null;
    return Math.round(((monthlyExpenses - prevMonthExpenses) / prevMonthExpenses) * 100);
  }, [monthlyExpenses, prevMonthExpenses]);

  const momIncomeChange = useMemo(() => {
    if (prevMonthIncome <= 0) return null;
    return Math.round(((monthlyIncome - prevMonthIncome) / prevMonthIncome) * 100);
  }, [monthlyIncome, prevMonthIncome]);

  // Active recurring monthly overhead
  const recurringMonthlyOutflow = useMemo(() => {
    return recurringRules
      .filter((r) => r.status === 'active' && r.type === 'expense')
      .reduce((acc, r) => {
        if (r.frequency === 'weekly') return acc + r.amount * 4.33;
        if (r.frequency === 'quarterly') return acc + r.amount / 3;
        if (r.frequency === 'yearly') return acc + r.amount / 12;
        return acc + r.amount;
      }, 0);
  }, [recurringRules]);

  // Capital Allocation Ratio (Fixed Needs vs Discretionary vs Savings)
  const allocation = useMemo(() => {
    const fixedCategories = new Set(['Housing', 'Utilities & Others', 'Health & Fitness']);
    let fixed = 0;
    let discretionary = 0;
    rangeTransactions.forEach((t) => {
      if (t.type === 'expense') {
        if (fixedCategories.has(t.category)) fixed += t.amount;
        else discretionary += t.amount;
      }
    });
    const saved = Math.max(0, kpis.income - (fixed + discretionary));
    const totalPool = Math.max(1, fixed + discretionary + saved);
    return {
      fixed,
      discretionary,
      saved,
      fixedPct: Math.round((fixed / totalPool) * 100),
      discretionaryPct: Math.round((discretionary / totalPool) * 100),
      savedPct: Math.max(0, 100 - Math.round((fixed / totalPool) * 100) - Math.round((discretionary / totalPool) * 100)),
    };
  }, [rangeTransactions, kpis.income]);

  const topCategory = kpis.categoryBreakdown[0] || null;

  const handleDownloadPDF = () => {
    generateMonthlyReportPDF({
      userName: user.name,
      periodLabel: rangeLabel,
      currencyCode: user.currencyCode,
      totalIncome: kpis.income,
      totalExpenses: kpis.expenses,
      netCashFlow: kpis.net,
      savingsRate: kpis.savingsRate,
      categoryBreakdown: kpis.categoryBreakdown,
      topTransactions: rangeTransactions,
    });
    addToast(`Downloaded PDF Financial Report (${rangeLabel})`, 'success');
  };

  if (dataLoading) {
    return (
      <div className="flex flex-col w-full pb-16 space-y-6 animate-pulse pt-4">
        <div className="h-12 w-72 bg-surface-container rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-surface-container-lowest rounded-2xl" />
          ))}
        </div>
        <div className="h-96 bg-surface-container-lowest rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full pb-16 animate-in fade-in duration-150">
      {/* Top Command & Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 pt-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm uppercase tracking-wider font-semibold">
              Intelligence Deck
            </span>
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-secondary" />
            <span className="font-label-sm text-label-sm text-on-surface-variant">{rangeLabel}</span>
          </div>
          <h1 className="font-headline-lg text-headline-lg tracking-tight text-on-surface font-bold">
            Analytics & Reports
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
            Live cash flow trends, category budget velocity, month-over-month deltas, and downloadable PDF statements.
          </p>
        </div>

        {/* Filter Switches & PDF Download */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <select
              value={range}
              onChange={(e) => setRange(e.target.value as AnalyticsRange)}
              aria-label="Select analytics date range"
              className="appearance-none pl-10 pr-9 py-2.5 bg-surface-container-lowest rounded-xl shadow-[0_8px_30px_rgba(49,46,129,0.06)] text-on-surface font-label-md text-label-md font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="thisMonth">This Month ({getMonthLabel(currentMonthKey, 'short')})</option>
              <option value="last3Months">Last 3 Months</option>
              <option value="last6Months">Last 6 Months</option>
              <option value="thisYear">Year to Date ({currentMonthKey.slice(0, 4)})</option>
              <option value="allTime">All Time</option>
            </select>
            <span className="material-symbols-outlined text-[18px] text-primary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
              calendar_month
            </span>
            <span className="material-symbols-outlined text-[16px] text-outline absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
              expand_more
            </span>
          </div>

          <button
            onClick={handleDownloadPDF}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded-xl font-label-md text-label-md shadow-[0_4px_16px_rgba(53,37,205,0.2)] hover:bg-tertiary transition-all active:scale-95"
          >
            <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
            <span>Download PDF Report</span>
          </button>
        </div>
      </div>

      {/* Top Metric Row (4 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <div className="relative overflow-hidden bg-surface-container-lowest p-6 rounded-2xl shadow-[0_8px_30px_rgba(49,46,129,0.06)]">
          <div className="flex items-start justify-between mb-4">
            <div className="space-y-1">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-medium">
                Total Income
              </span>
              <div className="font-headline-md text-headline-md text-on-surface tracking-tight font-semibold tabular-nums">
                {formatCurrency(kpis.income, user.currencySymbol, user.currencyCode)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[22px]">trending_up</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 font-label-sm text-label-sm text-primary font-semibold bg-surface-container-high px-2 py-0.5 rounded-full">
              {momIncomeChange !== null ? `${momIncomeChange >= 0 ? '+' : ''}${momIncomeChange}% MoM` : rangeLabel}
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden bg-surface-container-lowest p-6 rounded-2xl shadow-[0_8px_30px_rgba(49,46,129,0.06)]">
          <div className="flex items-start justify-between mb-4">
            <div className="space-y-1">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-medium">
                Total Expenses
              </span>
              <div className="font-headline-md text-headline-md text-on-surface tracking-tight font-semibold tabular-nums">
                {formatCurrency(kpis.expenses, user.currencySymbol, user.currencyCode)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[22px]">pie_chart</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 font-label-sm text-label-sm text-secondary font-semibold bg-surface-container-high px-2 py-0.5 rounded-full">
              Burn: {kpis.burnRate}%
            </span>
            {momExpenseChange !== null && (
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                {momExpenseChange >= 0 ? `+${momExpenseChange}%` : `${momExpenseChange}%`} vs last mo
              </span>
            )}
          </div>
        </div>

        <div className="relative overflow-hidden bg-surface-container-lowest p-6 rounded-2xl shadow-[0_8px_30px_rgba(49,46,129,0.06)]">
          <div className="flex items-start justify-between mb-4">
            <div className="space-y-1">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-medium">
                Net Cash Flow
              </span>
              <div
                className={`font-headline-md text-headline-md tracking-tight font-semibold tabular-nums ${
                  kpis.net >= 0 ? 'text-on-surface' : 'text-rose-600'
                }`}
              >
                {kpis.net >= 0 ? '+' : ''}
                {formatCurrency(kpis.net, user.currencySymbol, user.currencyCode)}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[22px]">account_balance_wallet</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              {rangeTransactions.length} transactions in range
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden bg-surface-container-lowest p-6 rounded-2xl shadow-[0_8px_30px_rgba(49,46,129,0.06)]">
          <div className="flex items-start justify-between mb-4">
            <div className="space-y-1">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-medium">
                Savings Rate
              </span>
              <div className="font-headline-md text-headline-md text-on-surface tracking-tight font-semibold tabular-nums">
                {kpis.savingsRate}%
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[22px]">auto_graph</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden flex-1">
              <div
                className="bg-gradient-to-r from-primary to-secondary h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, kpis.savingsRate)}%` }}
              />
            </div>
            <span className="font-label-sm text-label-sm text-on-surface-variant font-medium">Of Inflow</span>
          </div>
        </div>
      </div>

      {/* Main Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-8 items-start">
        {/* Line Chart (8 Cols) */}
        <div className="lg:col-span-8 bg-surface-container-lowest p-7 rounded-2xl shadow-[0_8px_30px_rgba(49,46,129,0.06)] relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold tracking-tight">
                Monthly Spending & Income Trend
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Hover or tap any month to inspect income, expenses, and net surplus.
              </p>
            </div>
            <div className="flex items-center gap-5">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-primary ring-4 ring-primary-fixed" />
                <span className="font-label-sm text-label-sm text-on-surface font-medium">Income</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-secondary ring-4 ring-secondary-fixed" />
                <span className="font-label-sm text-label-sm text-on-surface font-medium">Expenses</span>
              </div>
            </div>
          </div>

          {transactions.length === 0 ? (
            <div className="h-[300px] flex flex-col items-center justify-center text-center bg-surface-container-low/50 rounded-2xl p-6">
              <span className="material-symbols-outlined text-[42px] text-outline mb-2">analytics</span>
              <h3 className="font-title-md text-title-md text-on-surface font-bold">No Historical Data Yet</h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant max-w-sm mt-1 mb-4">
                Add transactions across your accounts to unlock interactive trend analytics and monthly PDF reports.
              </p>
              <button
                onClick={() => openAddTxnModal()}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-sm text-label-sm font-semibold"
              >
                + Record Transaction
              </button>
            </div>
          ) : (
            <div className="relative w-full aspect-[16/8] min-h-[290px]">
              <svg className="w-full h-full overflow-visible" viewBox="0 0 800 355">
                <defs>
                  <linearGradient id="analyticsIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3525cd" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#3525cd" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="analyticsExpenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#712ae2" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#712ae2" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {chartSvg.yTicks.map((t, i) => (
                  <g key={i}>
                    <line
                      x1="55"
                      y1={t.y}
                      x2="775"
                      y2={t.y}
                      stroke="var(--color-surface-container-high)"
                      strokeWidth="1.5"
                      strokeDasharray={i === chartSvg.yTicks.length - 1 ? undefined : '4 4'}
                    />
                    <text x="48" y={t.y + 4} fill="var(--color-outline)" fontSize="11" textAnchor="end">
                      {t.label}
                    </text>
                  </g>
                ))}

                <path d={chartSvg.incArea} fill="url(#analyticsIncomeGrad)" />
                <path d={chartSvg.incLine} fill="none" stroke="#3525cd" strokeWidth="3" strokeLinecap="round" />

                <path d={chartSvg.expArea} fill="url(#analyticsExpenseGrad)" />
                <path d={chartSvg.expLine} fill="none" stroke="#712ae2" strokeWidth="2.75" strokeLinecap="round" />

                {chartSvg.points.map((pt, idx) => {
                  const isActive = activePointIndex === idx;
                  return (
                    <g
                      key={pt.monthKey}
                      onMouseEnter={() => setHoveredMonthIdx(idx)}
                      onClick={() => setHoveredMonthIdx(idx)}
                      className="cursor-pointer"
                    >
                      <rect x={pt.x - 36} y="20" width="72" height="320" fill="transparent" />
                      {isActive && (
                        <line
                          x1={pt.x}
                          y1="30"
                          x2={pt.x}
                          y2={chartSvg.bottomY}
                          stroke="#4f46e5"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.incY}
                        r={isActive ? 6 : 4}
                        fill="#3525cd"
                        stroke="#fff"
                        strokeWidth={isActive ? 2 : 0}
                      />
                      <circle
                        cx={pt.x}
                        cy={pt.expY}
                        r={isActive ? 6 : 4}
                        fill="#712ae2"
                        stroke="#fff"
                        strokeWidth={isActive ? 2 : 0}
                      />
                      <text
                        x={pt.x}
                        y="344"
                        fill={isActive ? '#3525cd' : 'var(--color-outline)'}
                        fontSize={isActive ? '12' : '11'}
                        fontWeight={isActive ? '700' : '500'}
                        textAnchor="middle"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {activeData && (
                <div className="absolute right-3 top-2 bg-surface-container-lowest/95 backdrop-blur-md p-4 rounded-xl shadow-[0_12px_36px_rgba(49,46,129,0.12)] space-y-2 pointer-events-none z-10 w-56 border border-surface-container-high/70">
                  <div className="flex items-center justify-between pb-1.5 border-b border-surface-container-high">
                    <span className="font-label-sm text-label-sm font-semibold text-on-surface">
                      {getMonthLabel(activeData.monthKey, 'long')}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-body-sm">
                      <span className="text-on-surface-variant">Income</span>
                      <span className="font-mono font-semibold text-primary">
                        {formatCurrency(activeData.income, user.currencySymbol, user.currencyCode)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-body-sm">
                      <span className="text-on-surface-variant">Expenses</span>
                      <span className="font-mono font-semibold text-secondary">
                        {formatCurrency(activeData.expenses, user.currencySymbol, user.currencyCode)}
                      </span>
                    </div>
                    <div className="pt-1 flex justify-between items-center font-label-sm text-label-sm border-t border-surface-container-low">
                      <span className="text-outline">Net</span>
                      <span
                        className={`font-bold ${
                          activeData.income - activeData.expenses >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {activeData.income - activeData.expenses >= 0 ? '+' : ''}
                        {formatCurrency(activeData.income - activeData.expenses, user.currencySymbol, user.currencyCode)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Category Velocity (4 Cols) */}
        <div className="lg:col-span-4 bg-surface-container-lowest p-7 rounded-2xl shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold tracking-tight">
                Category Velocity
              </h2>
              <button
                onClick={openRebalanceBudgetModal}
                className="p-1.5 rounded-lg text-outline hover:text-on-surface hover:bg-surface-container transition-colors"
                title="Adjust monthly caps"
              >
                <span className="material-symbols-outlined text-[20px]">tune</span>
              </button>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-6">
              {getMonthLabel(currentMonthKey, 'long')} spend vs category caps.
            </p>

            <div className="space-y-4">
              {categoryVelocity.slice(0, 5).map((item) => {
                const isExceeded = item.pct > 100;
                const isNearCap = item.pct >= 75 && item.pct <= 100;
                return (
                  <div key={item.category} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-surface-container flex items-center justify-center text-primary shrink-0">
                          <span className="material-symbols-outlined text-[16px]">{item.icon}</span>
                        </div>
                        <span className="font-label-md text-label-md text-on-surface font-medium truncate">
                          {item.category}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={`font-mono-metric-md text-[14px] ${
                            isExceeded ? 'text-rose-600 font-bold' : 'text-on-surface'
                          }`}
                        >
                          {formatCompactCurrency(item.spent, user.currencySymbol, user.currencyCode)}
                        </span>
                        <span className="text-outline text-body-sm">
                          {' '}
                          / {formatCompactCurrency(item.monthlyCap, user.currencySymbol, user.currencyCode)}
                        </span>
                      </div>
                    </div>
                    <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isExceeded ? 'bg-rose-500' : isNearCap ? 'bg-amber-500' : 'bg-primary'
                        }`}
                        style={{ width: `${Math.min(100, item.pct)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between font-label-sm text-label-sm">
                      <span className={isExceeded ? 'text-rose-600 font-semibold' : 'text-on-surface-variant'}>
                        {item.pct}% utilized
                      </span>
                      <span
                        className={`font-medium ${
                          isExceeded ? 'text-rose-600' : isNearCap ? 'text-amber-600' : 'text-primary'
                        }`}
                      >
                        {isExceeded ? 'Over Budget' : item.pct >= 90 ? 'Critical' : isNearCap ? 'Watch' : 'Healthy'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-6 mt-4">
            <button
              onClick={openRebalanceBudgetModal}
              className="w-full py-2.5 rounded-xl bg-surface-container text-primary font-label-md text-label-md font-semibold hover:bg-surface-container-high transition-colors flex items-center justify-center gap-1.5"
            >
              <span>Rebalance Category Budgets</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </button>
          </div>
        </div>
      </div>

      {/* Lower Insights & Capital Allocation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-4">
        {/* Data-Driven Financial Insights (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[24px]">psychology</span>
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold tracking-tight">
                Financial Insights & Recommendations
              </h2>
            </div>
            <span className="font-label-sm text-label-sm text-on-surface-variant">Computed from your ledger</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Insight 1: Top Spending Category */}
            <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[20px]">leaderboard</span>
                </div>
                <div className="space-y-1">
                  <h3 className="font-title-md text-title-md text-on-surface font-semibold">Top Spending Driver</h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                    {topCategory ? (
                      <>
                        <span className="text-on-surface font-semibold">{topCategory.category}</span> accounts for{' '}
                        <span className="text-primary font-semibold">{topCategory.percentage}%</span> (
                        {formatCurrency(topCategory.amount, user.currencySymbol, user.currencyCode)}) of spending in{' '}
                        {rangeLabel.toLowerCase()}.
                      </>
                    ) : (
                      'Add expense transactions to reveal your highest spending category.'
                    )}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCurrentView('transactions')}
                className="mt-4 pt-3 inline-flex items-center gap-1 text-primary font-label-sm text-label-sm font-semibold hover:underline"
              >
                <span>Inspect Transactions</span>
                <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
              </button>
            </div>

            {/* Insight 2: Month-over-Month Trend */}
            <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-secondary">
                  <span className="material-symbols-outlined text-[20px]">compare_arrows</span>
                </div>
                <div className="space-y-1">
                  <h3 className="font-title-md text-title-md text-on-surface font-semibold">Month-over-Month</h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                    {momExpenseChange !== null ? (
                      <>
                        This month&apos;s spending is{' '}
                        <span
                          className={`font-semibold ${
                            momExpenseChange > 0 ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                        >
                          {momExpenseChange > 0 ? `${momExpenseChange}% higher` : `${Math.abs(momExpenseChange)}% lower`}
                        </span>{' '}
                        than {getMonthLabel(prevMonthKey, 'short')} (
                        {formatCurrency(prevMonthExpenses, user.currencySymbol, user.currencyCode)}).
                      </>
                    ) : (
                      `Current month outflow stands at ${formatCurrency(
                        monthlyExpenses,
                        user.currencySymbol,
                        user.currencyCode
                      )}.`
                    )}
                  </p>
                </div>
              </div>
              <button
                onClick={openRebalanceBudgetModal}
                className="mt-4 pt-3 inline-flex items-center gap-1 text-secondary font-label-sm text-label-sm font-semibold hover:underline"
              >
                <span>Adjust Monthly Caps</span>
                <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
              </button>
            </div>

            {/* Insight 3: Recurring Overhead */}
            <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[20px]">subscriptions</span>
                </div>
                <div className="space-y-1">
                  <h3 className="font-title-md text-title-md text-on-surface font-semibold">Recurring Commitments</h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                    You have{' '}
                    <span className="text-on-surface font-semibold">
                      {recurringRules.filter((r) => r.status === 'active').length} active
                    </span>{' '}
                    recurring rules (~
                    <span className="text-primary font-semibold">
                      {formatCurrency(Math.round(recurringMonthlyOutflow), user.currencySymbol, user.currencyCode, {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                      /mo
                    </span>
                    ).
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCurrentView('recurring')}
                className="mt-4 pt-3 inline-flex items-center gap-1 text-primary font-label-sm text-label-sm font-semibold hover:underline"
              >
                <span>Review Subscriptions</span>
                <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Capital Allocation Ratio (4 Cols) */}
        <div className="lg:col-span-4 bg-surface-container-lowest p-7 rounded-2xl shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold tracking-tight">
                Capital Allocation Ratio
              </h2>
              <span className="material-symbols-outlined text-outline text-[20px]">donut_large</span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-6">
              Fixed obligations vs discretionary vs retained savings.
            </p>

            <div className="space-y-2 mb-6">
              <div className="w-full h-4 rounded-xl overflow-hidden flex gap-1 p-0.5 bg-surface-container">
                <div
                  className="bg-primary rounded-l-lg h-full transition-all"
                  style={{ width: `${allocation.fixedPct}%` }}
                  title={`Fixed Needs: ${allocation.fixedPct}%`}
                />
                <div
                  className="bg-secondary-container h-full transition-all"
                  style={{ width: `${allocation.discretionaryPct}%` }}
                  title={`Discretionary: ${allocation.discretionaryPct}%`}
                />
                <div
                  className="bg-secondary rounded-r-lg h-full transition-all"
                  style={{ width: `${allocation.savedPct}%` }}
                  title={`Retained Savings: ${allocation.savedPct}%`}
                />
              </div>
              <div className="flex justify-between font-label-sm text-label-sm text-outline">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded bg-primary" />
                  <span className="font-label-md text-label-md text-on-surface font-medium">Fixed & Essentials</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono-metric-md text-on-surface text-[14px]">
                    {formatCompactCurrency(allocation.fixed, user.currencySymbol, user.currencyCode)}
                  </span>
                  <span className="font-label-sm text-label-sm text-primary font-bold">{allocation.fixedPct}%</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded bg-secondary-container" />
                  <span className="font-label-md text-label-md text-on-surface font-medium">Discretionary</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono-metric-md text-on-surface text-[14px]">
                    {formatCompactCurrency(allocation.discretionary, user.currencySymbol, user.currencyCode)}
                  </span>
                  <span className="font-label-sm text-label-sm text-secondary font-bold">
                    {allocation.discretionaryPct}%
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded bg-secondary" />
                  <span className="font-label-md text-label-md text-on-surface font-medium">Retained Savings</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono-metric-md text-on-surface text-[14px]">
                    {formatCompactCurrency(allocation.saved, user.currencySymbol, user.currencyCode)}
                  </span>
                  <span className="font-label-sm text-label-sm text-secondary font-bold">{allocation.savedPct}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
