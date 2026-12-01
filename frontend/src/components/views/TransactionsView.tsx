import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { SortOption, Transaction } from '../../types';
import { CATEGORY_OPTIONS, ACCOUNT_OPTIONS } from '../../data/initialData';
import { formatCurrency, formatDisplayDate, getMonthLabel } from '../../utils/formatters';

export const TransactionsView: React.FC = () => {
  const {
    user,
    dataLoading,
    transactions,
    filteredTransactions,
    filters,
    setFilters,
    resetFilters,
    openAddTxnModal,
    exportTransactionsCSV,
    deleteTransaction,
    openConfirm,
    currentMonthKey,
    prevMonthKey,
  } = useApp();

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [csvStartDate, setCsvStartDate] = useState('');
  const [csvEndDate, setCsvEndDate] = useState('');

  // Dynamic KPIs from currently filtered transactions
  const filteredMetrics = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    filteredTransactions.forEach((t) => {
      if (t.type === 'income') {
        inflow += t.amount;
        incomeCount += 1;
      } else {
        outflow += t.amount;
        expenseCount += 1;
      }
    });
    const delta = inflow - outflow;
    const retention = inflow > 0 ? Math.round((delta / inflow) * 100) : 0;
    return { inflow, outflow, delta, retention, incomeCount, expenseCount };
  }, [filteredTransactions]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / pageSize));
  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTransactions.slice(start, start + pageSize);
  }, [filteredTransactions, currentPage, pageSize]);

  React.useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  const handleDeleteClick = (txn: Transaction, e: React.MouseEvent) => {
    e.stopPropagation();
    openConfirm({
      title: 'Delete Transaction Entry?',
      message: `Are you sure you want to remove "${txn.title}" (${formatCurrency(
        txn.amount,
        user.currencySymbol,
        user.currencyCode
      )}) from your ledger? This action cannot be undone.`,
      confirmLabel: 'Delete Entry',
      isDestructive: true,
      onConfirm: () => deleteTransaction(txn.id),
    });
  };

  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'Shopping':
      case 'Health & Fitness':
      case 'Entertainment':
        return 'bg-primary-fixed text-primary';
      case 'Consulting & Fee':
      case 'Investment Return':
      case 'Salary':
        return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
      case 'Housing':
      case 'Utilities & Others':
        return 'bg-secondary-fixed text-secondary';
      case 'Food & Dining':
      case 'Transportation':
        return 'bg-surface-variant text-on-surface';
      default:
        return 'bg-surface-container text-on-surface-variant';
    }
  };

  const hasActiveFilters =
    filters.search !== '' ||
    filters.dateRange !== 'all' ||
    filters.type !== 'all' ||
    filters.category !== 'all' ||
    filters.account !== 'all';

  return (
    <div className="flex flex-col w-full pb-16 animate-in fade-in duration-150">
      {/* Header & Action Tier */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pt-6 pb-8">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-label-sm text-label-sm text-primary uppercase tracking-wider bg-surface-container-high px-2.5 py-0.5 rounded-full font-semibold">
              Ledger & Audit
            </span>
            <span className="text-outline-variant">•</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {transactions.length} total {transactions.length === 1 ? 'record' : 'records'}
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">Transactions</h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
            Monitor, filter, sort, and export your financial transactions across connected accounts.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0">
          {/* Advanced CSV Export Popover */}
          <div className="relative">
            <button
              onClick={() => setIsExportOpen(!isExportOpen)}
              className="flex items-center gap-2 h-11 px-4 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md transition-all active:scale-[0.98]"
            >
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant">file_download</span>
              <span>Export CSV</span>
            </button>

            {isExportOpen && (
              <div className="absolute right-0 top-13 w-72 bg-surface-container-lowest rounded-2xl p-4 shadow-[0_16px_40px_rgba(49,46,129,0.18)] border border-surface-container-high z-50 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
                  <span className="font-label-md text-label-md font-bold text-on-surface">Export CSV Options</span>
                  <button onClick={() => setIsExportOpen(false)} className="text-outline hover:text-on-surface">
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                </div>
                <div className="space-y-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-outline">
                    Optional Date Range
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={csvStartDate}
                      onChange={(e) => setCsvStartDate(e.target.value)}
                      aria-label="CSV start date"
                      className="h-9 px-2 rounded-lg bg-surface-container-low text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                    <input
                      type="date"
                      value={csvEndDate}
                      onChange={(e) => setCsvEndDate(e.target.value)}
                      aria-label="CSV end date"
                      className="h-9 px-2 rounded-lg bg-surface-container-low text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      exportTransactionsCSV(csvStartDate || undefined, csvEndDate || undefined);
                      setIsExportOpen(false);
                    }}
                    className="flex-1 h-9 rounded-xl bg-primary text-on-primary font-label-sm text-label-sm font-semibold hover:bg-primary-container"
                  >
                    Download CSV
                  </button>
                  {(csvStartDate || csvEndDate) && (
                    <button
                      type="button"
                      onClick={() => {
                        setCsvStartDate('');
                        setCsvEndDate('');
                      }}
                      className="px-2.5 h-9 rounded-xl bg-surface-container text-on-surface-variant text-xs font-medium"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => openAddTxnModal()}
            className="flex items-center gap-2 h-11 px-5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md transition-all shadow-[0_8px_20px_rgba(53,37,205,0.25)] active:scale-[0.98]"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            <span>Add Transaction</span>
          </button>
        </div>
      </section>

      {/* Dynamic Financial Flow Stat Bar */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-on-surface-variant font-label-sm text-label-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Total Inflow (Filtered)</span>
            </div>
            <div className="font-mono-metric-lg text-mono-metric-lg text-on-surface font-bold tracking-tight tabular-nums">
              {formatCurrency(filteredMetrics.inflow, user.currencySymbol, user.currencyCode)}
            </div>
            <div className="font-body-sm text-body-sm text-emerald-600 flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">trending_up</span>
              <span>
                {filteredMetrics.incomeCount} income {filteredMetrics.incomeCount === 1 ? 'entry' : 'entries'}
              </span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600">
            <span className="material-symbols-outlined text-[24px]">arrow_downward</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-on-surface-variant font-label-sm text-label-sm">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>Total Outflow (Filtered)</span>
            </div>
            <div className="font-mono-metric-lg text-mono-metric-lg text-on-surface font-bold tracking-tight tabular-nums">
              {formatCurrency(filteredMetrics.outflow, user.currencySymbol, user.currencyCode)}
            </div>
            <div className="font-body-sm text-body-sm text-rose-500 flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">trending_down</span>
              <span>
                {filteredMetrics.expenseCount} expense {filteredMetrics.expenseCount === 1 ? 'entry' : 'entries'}
              </span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-600">
            <span className="material-symbols-outlined text-[24px]">arrow_upward</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-on-surface-variant font-label-sm text-label-sm">
              <span className="w-2 h-2 rounded-full bg-primary" />
              <span>Net Balance Delta</span>
            </div>
            <div
              className={`font-mono-metric-lg text-mono-metric-lg font-bold tracking-tight tabular-nums ${
                filteredMetrics.delta >= 0 ? 'text-primary' : 'text-rose-600'
              }`}
            >
              {filteredMetrics.delta >= 0 ? '+' : ''}
              {formatCurrency(filteredMetrics.delta, user.currencySymbol, user.currencyCode)}
            </div>
            <div className="font-body-sm text-body-sm text-primary flex items-center gap-1 font-medium">
              <span className="material-symbols-outlined text-[16px]">account_balance_wallet</span>
              <span>{filteredMetrics.retention}% Retention rate</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-primary-fixed flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-[24px]">savings</span>
          </div>
        </div>
      </section>

      {/* Filter & Control Bar */}
      <section className="bg-surface-container-lowest rounded-xl p-4 shadow-[0_8px_30px_rgba(49,46,129,0.06)] mb-6 space-y-3">
        <div className="flex flex-col xl:flex-row gap-3 items-stretch xl:items-center justify-between">
          <div className="relative flex-1 min-w-[240px]">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline text-[20px]">
              search
            </span>
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder="Search by merchant, category, account, or note..."
              className="w-full h-11 pl-11 pr-4 bg-surface-container-low rounded-xl font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Date Range */}
            <div className="relative">
              <select
                value={filters.dateRange}
                onChange={(e) => setFilters((prev) => ({ ...prev, dateRange: e.target.value as any }))}
                aria-label="Date range filter"
                className="appearance-none h-11 pl-3.5 pr-8 bg-surface-container-low rounded-xl font-label-sm text-label-sm text-on-surface hover:bg-surface-container cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">All Dates</option>
                <option value="last30">Last 30 Days</option>
                <option value="thisMonth">This Month ({getMonthLabel(currentMonthKey, 'short')})</option>
                <option value="prevMonth">Last Month ({getMonthLabel(prevMonthKey, 'short')})</option>
                <option value="prevQuarter">Last 90 Days</option>
                <option value="thisYear">This Year</option>
                <option value="custom">Custom Range...</option>
              </select>
              <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline pointer-events-none text-[18px]">
                keyboard_arrow_down
              </span>
            </div>

            {/* Type Filter */}
            <div className="relative">
              <select
                value={filters.type}
                onChange={(e) => setFilters((prev) => ({ ...prev, type: e.target.value as any }))}
                aria-label="Transaction type filter"
                className="appearance-none h-11 pl-3.5 pr-8 bg-surface-container-low rounded-xl font-label-sm text-label-sm text-on-surface hover:bg-surface-container cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">All Types</option>
                <option value="income">Income (+)</option>
                <option value="expense">Expense (-)</option>
              </select>
              <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline pointer-events-none text-[18px]">
                keyboard_arrow_down
              </span>
            </div>

            {/* Category */}
            <div className="relative">
              <select
                value={filters.category}
                onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
                aria-label="Category filter"
                className="appearance-none h-11 pl-3.5 pr-8 bg-surface-container-low rounded-xl font-label-sm text-label-sm text-on-surface hover:bg-surface-container cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">All Categories</option>
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline pointer-events-none text-[18px]">
                keyboard_arrow_down
              </span>
            </div>

            {/* Account */}
            <div className="relative">
              <select
                value={filters.account}
                onChange={(e) => setFilters((prev) => ({ ...prev, account: e.target.value }))}
                aria-label="Account filter"
                className="appearance-none h-11 pl-3.5 pr-8 bg-surface-container-low rounded-xl font-label-sm text-label-sm text-on-surface hover:bg-surface-container cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">All Accounts</option>
                {ACCOUNT_OPTIONS.map((acc) => (
                  <option key={acc} value={acc}>
                    {acc}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline pointer-events-none text-[18px]">
                keyboard_arrow_down
              </span>
            </div>

            {/* Sort By */}
            <div className="relative">
              <select
                value={filters.sortBy}
                onChange={(e) => setFilters((prev) => ({ ...prev, sortBy: e.target.value as SortOption }))}
                aria-label="Sort transactions"
                className="appearance-none h-11 pl-3.5 pr-8 bg-surface-container-low rounded-xl font-label-sm text-label-sm text-on-surface hover:bg-surface-container cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="date-desc">Newest First</option>
                <option value="date-asc">Oldest First</option>
                <option value="amount-desc">Highest Amount</option>
                <option value="amount-asc">Lowest Amount</option>
              </select>
              <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline pointer-events-none text-[18px]">
                sort
              </span>
            </div>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="h-11 px-3 text-on-surface-variant hover:text-primary rounded-xl hover:bg-surface-container-low font-label-sm text-label-sm flex items-center gap-1.5 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">filter_alt_off</span>
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Custom Date Range Pickers */}
        {filters.dateRange === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-surface-container-high">
            <span className="font-label-sm text-label-sm text-on-surface-variant">Custom Dates:</span>
            <input
              type="date"
              value={filters.startDate || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
              aria-label="Filter start date"
              className="h-9 px-3 bg-surface-container-low rounded-lg text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <span className="text-outline text-xs">to</span>
            <input
              type="date"
              value={filters.endDate || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
              aria-label="Filter end date"
              className="h-9 px-3 bg-surface-container-low rounded-lg text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        )}
      </section>

      {/* Comprehensive Ledger Table */}
      <section className="bg-surface-container-lowest rounded-xl shadow-[0_8px_30px_rgba(49,46,129,0.06)] overflow-hidden">
        {dataLoading ? (
          <div className="p-8 space-y-4 animate-pulse">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-14 bg-surface-container-low rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low/70 h-11 text-outline font-label-sm text-label-sm uppercase tracking-wider">
                  <th className="pl-6 py-3 font-semibold">Transaction & Merchant</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Date & Time</th>
                  <th className="px-4 py-3 font-semibold">Account / Rail</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Amount</th>
                  <th className="pr-6 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container font-body-sm text-body-sm text-on-surface">
                {paginatedTransactions.length > 0 ? (
                  paginatedTransactions.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => openAddTxnModal(t)}
                      className="hover:bg-surface-container-low/50 transition-colors group cursor-pointer"
                    >
                      <td className="pl-6 py-4">
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${
                              t.type === 'income'
                                ? 'bg-emerald-500/10 text-emerald-600'
                                : 'bg-surface-container text-on-surface'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[20px]">{t.icon || 'receipt'}</span>
                          </div>
                          <div>
                            <div className="font-title-md text-title-md text-on-surface font-semibold leading-tight">
                              {t.title}
                            </div>
                            <div className="text-on-surface-variant font-body-sm text-body-sm">
                              {t.subtitle || t.notes || t.category}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${getCategoryBadgeClass(
                            t.category
                          )}`}
                        >
                          {t.category}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-on-surface-variant whitespace-nowrap">
                        <div className="text-on-surface font-medium">{formatDisplayDate(t.date)}</div>
                        <div className="text-[11px] text-outline">{t.time || 'Recorded'}</div>
                      </td>

                      <td className="px-4 py-4 text-on-surface-variant">
                        <div className="flex items-center gap-1.5 font-medium text-on-surface">
                          <span className="material-symbols-outlined text-[16px] text-outline">
                            {t.account.includes('Card') || t.account.includes('Visa')
                              ? 'credit_card'
                              : 'account_balance'}
                          </span>
                          <span>{t.account}</span>
                        </div>
                        <span className="text-[11px] text-outline">{t.accountDetails || 'Verified'}</span>
                      </td>

                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {t.status}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <div
                          className={`font-mono-metric-md text-mono-metric-md font-semibold tabular-nums ${
                            t.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {t.type === 'income' ? '+' : '-'}
                          {formatCurrency(t.amount, user.currencySymbol, user.currencyCode)}
                        </div>
                      </td>

                      <td className="pr-6 py-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => openAddTxnModal(t)}
                            className="p-1.5 rounded-lg text-outline hover:text-primary hover:bg-surface-container transition-colors"
                            title="Edit transaction"
                            aria-label={`Edit ${t.title}`}
                          >
                            <span className="material-symbols-outlined text-[18px]">edit</span>
                          </button>
                          <button
                            onClick={(e) => handleDeleteClick(t, e)}
                            className="p-1.5 rounded-lg text-outline hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                            title="Delete transaction"
                            aria-label={`Delete ${t.title}`}
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="text-center py-14 px-6">
                      <span className="material-symbols-outlined text-[42px] text-outline mb-2 block">
                        {transactions.length === 0 ? 'receipt_long' : 'search_off'}
                      </span>
                      <div className="font-title-md text-title-md text-on-surface font-semibold mb-1">
                        {transactions.length === 0
                          ? 'Your Ledger Is Empty'
                          : 'No Transactions Match These Filters'}
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">
                        {transactions.length === 0
                          ? 'Record your first income or expense to start tracking your balance.'
                          : 'Try adjusting your search keywords, date range, or category filter.'}
                      </p>
                      {transactions.length === 0 ? (
                        <button
                          onClick={() => openAddTxnModal()}
                          className="px-4 py-2 rounded-xl bg-primary text-on-primary font-label-sm text-label-sm font-semibold"
                        >
                          + Add First Transaction
                        </button>
                      ) : (
                        <button
                          onClick={resetFilters}
                          className="px-4 py-2 rounded-xl bg-surface-container text-primary font-label-sm text-label-sm font-semibold"
                        >
                          Clear All Filters
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="p-4 bg-surface-container-low/40 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-surface-container">
          <div className="font-body-sm text-body-sm text-on-surface-variant">
            Showing{' '}
            <span className="font-semibold text-on-surface">
              {filteredTransactions.length > 0 ? (currentPage - 1) * pageSize + 1 : 0}-
              {Math.min(currentPage * pageSize, filteredTransactions.length)}
            </span>{' '}
            of <span className="font-semibold text-on-surface">{filteredTransactions.length}</span> transactions
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="h-9 px-3 rounded-lg bg-surface-container-lowest text-outline hover:text-on-surface font-label-sm text-label-sm flex items-center gap-1 shadow-sm transition-all hover:bg-surface-container disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[16px]">chevron_left</span>
              <span>Previous</span>
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`w-9 h-9 rounded-lg font-label-sm text-label-sm font-semibold flex items-center justify-center transition-all ${
                  currentPage === page
                    ? 'bg-primary text-on-primary shadow-[0_2px_8px_rgba(53,37,205,0.25)]'
                    : 'bg-surface-container-lowest hover:bg-surface-container text-on-surface'
                }`}
              >
                {page}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="h-9 px-3 rounded-lg bg-surface-container-lowest text-on-surface font-label-sm text-label-sm flex items-center gap-1 shadow-sm transition-all hover:bg-surface-container disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span>Next</span>
              <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
