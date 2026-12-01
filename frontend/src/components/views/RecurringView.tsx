import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { RecurringRule } from '../../types';
import { formatCurrency, formatDisplayDate } from '../../utils/formatters';

export const RecurringView: React.FC = () => {
  const {
    user,
    recurringRules,
    dataLoading,
    openAddRecurringModal,
    toggleRecurringRule,
    deleteRecurringRule,
    openConfirm,
    postRecurringTransaction,
  } = useApp();

  const [filter, setFilter] = useState<'all' | 'active' | 'paused' | 'expense' | 'income'>('all');
  const [postingId, setPostingId] = useState<string | null>(null);

  const fmt = (val: number, digits: number = 2) =>
    formatCurrency(val, user.currencySymbol, user.currencyCode, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });

  const filteredRules = useMemo(() => {
    return recurringRules.filter((r) => {
      if (filter === 'all') return true;
      if (filter === 'active') return r.status === 'active';
      if (filter === 'paused') return r.status === 'paused';
      if (filter === 'expense') return r.type === 'expense';
      if (filter === 'income') return r.type === 'income';
      return true;
    });
  }, [recurringRules, filter]);

  const toMonthlyEquivalent = (rule: RecurringRule): number => {
    switch (rule.frequency) {
      case 'weekly':
        return rule.amount * 4.33;
      case 'monthly':
        return rule.amount;
      case 'quarterly':
        return rule.amount / 3;
      case 'yearly':
        return rule.amount / 12;
    }
  };

  const totalMonthlyOutflow = useMemo(() => {
    return recurringRules
      .filter((r) => r.status === 'active' && r.type === 'expense')
      .reduce((acc, r) => acc + toMonthlyEquivalent(r), 0);
  }, [recurringRules]);

  const activeCount = useMemo(
    () => recurringRules.filter((r) => r.status === 'active').length,
    [recurringRules]
  );

  const nextScheduledRule = useMemo(() => {
    const activeSorted = recurringRules
      .filter((r) => r.status === 'active')
      .slice()
      .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));
    return activeSorted[0] || null;
  }, [recurringRules]);

  const handleDeleteRule = (rule: RecurringRule, e: React.MouseEvent) => {
    e.stopPropagation();
    openConfirm({
      title: `Delete Rule "${rule.title}"?`,
      message: `Are you sure you want to permanently remove the recurring schedule for ${rule.title}?`,
      confirmLabel: 'Delete Rule',
      isDestructive: true,
      onConfirm: () => deleteRecurringRule(rule.id),
    });
  };

  const handleRecordNow = async (rule: RecurringRule, e: React.MouseEvent) => {
    e.stopPropagation();
    if (postingId) return;
    setPostingId(rule.id);
    try {
      await postRecurringTransaction(rule);
    } finally {
      setPostingId(null);
    }
  };

  return (
    <div className="flex flex-col w-full pb-16 animate-in fade-in duration-150">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pt-6 pb-8">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-label-sm text-label-sm text-primary uppercase tracking-wider bg-surface-container-high px-2.5 py-0.5 rounded-full font-semibold">
              Subscriptions & Overhead
            </span>
            <span className="text-outline-variant">•</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              Scheduled Rules Engine
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight font-bold">
            Recurring Transactions
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
            Manage scheduled bills, subscriptions, and recurring income. Rules stay scheduled until you click Post Now to record them into your ledger and advance the next due date.
          </p>
        </div>

        <button
          onClick={() => openAddRecurringModal()}
          className="flex items-center gap-2 h-11 px-5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md transition-all shadow-[0_8px_20px_rgba(53,37,205,0.25)] active:scale-[0.98]"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          <span>Add Recurring Rule</span>
        </button>
      </section>

      {/* KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
        <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex items-center justify-between border border-surface-container-high/40">
          <div className="space-y-1">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-medium">
              Est. Monthly Outflow
            </span>
            <div className="font-mono-metric-lg text-mono-metric-lg text-rose-600 font-bold tracking-tight tabular-nums">
              {fmt(totalMonthlyOutflow)}
            </div>
            <div className="font-body-sm text-body-sm text-outline">
              Normalized across active expenses
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-600">
            <span className="material-symbols-outlined text-[24px]">trending_down</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex items-center justify-between border border-surface-container-high/40">
          <div className="space-y-1">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-medium">
              Active Schedules
            </span>
            <div className="font-mono-metric-lg text-mono-metric-lg text-on-surface font-bold tracking-tight tabular-nums">
              {activeCount} of {recurringRules.length}
            </div>
            <div className="font-body-sm text-body-sm text-emerald-600 font-medium">
              {recurringRules.length - activeCount} paused
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-[24px]">autorenew</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex items-center justify-between border border-surface-container-high/40">
          <div className="space-y-1 min-w-0 pr-2">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-medium">
              Next Scheduled Due
            </span>
            <div className="font-mono-metric-lg text-mono-metric-lg text-primary font-bold tracking-tight truncate">
              {nextScheduledRule ? formatDisplayDate(nextScheduledRule.nextDueDate) : 'None scheduled'}
            </div>
            <div className="font-body-sm text-body-sm text-outline truncate">
              {nextScheduledRule
                ? `${nextScheduledRule.title} (${fmt(nextScheduledRule.amount, 0)})`
                : 'Add an active recurring rule'}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-primary-fixed flex items-center justify-center text-primary shrink-0">
            <span className="material-symbols-outlined text-[24px]">calendar_clock</span>
          </div>
        </div>
      </section>

      {/* Filter Tabs */}
      {recurringRules.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-6 bg-surface-container p-1 rounded-xl w-fit">
          {(['all', 'active', 'paused', 'expense', 'income'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-1.5 rounded-lg font-label-sm text-label-sm capitalize transition-all ${
                filter === tab
                  ? 'bg-surface-container-lowest text-primary font-semibold shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      )}

      {/* Rules List / Loading / Empty */}
      <div className="space-y-3">
        {dataLoading ? (
          [1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="bg-surface-container-lowest rounded-2xl p-5 border border-surface-container-high/60 animate-pulse flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-surface-container-high" />
                <div className="space-y-2">
                  <div className="h-4 bg-surface-container-high rounded w-40" />
                  <div className="h-3 bg-surface-container rounded w-64" />
                </div>
              </div>
              <div className="h-8 bg-surface-container rounded-xl w-28" />
            </div>
          ))
        ) : filteredRules.length > 0 ? (
          filteredRules.map((rule) => {
            const isPosting = postingId === rule.id;
            return (
              <div
                key={rule.id}
                className="bg-surface-container-lowest rounded-2xl p-5 shadow-[0_8px_30px_rgba(49,46,129,0.06)] hover:shadow-[0_12px_36px_rgba(49,46,129,0.09)] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-surface-container-high/60"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                      rule.type === 'income'
                        ? 'bg-emerald-500/10 text-emerald-600'
                        : 'bg-surface-container text-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[22px]">
                      {rule.icon || 'autorenew'}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-title-md text-title-md text-on-surface font-bold truncate">
                        {rule.title}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider ${
                          rule.status === 'active'
                            ? 'bg-emerald-500/10 text-emerald-600'
                            : 'bg-surface-container text-outline'
                        }`}
                      >
                        {rule.status}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-primary/10 text-primary">
                        Scheduled Rule (Not yet in ledger)
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 font-body-sm text-body-sm text-on-surface-variant">
                      <span>{rule.category}</span>
                      <span>•</span>
                      <span className="capitalize">{rule.frequency}</span>
                      <span>•</span>
                      <span>Next Due: {formatDisplayDate(rule.nextDueDate)}</span>
                      <span>•</span>
                      <span>{rule.account}</span>
                    </div>
                  </div>
                </div>

                {/* Right side: Amount and actions */}
                <div className="flex items-center gap-4 justify-between sm:justify-end shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-surface-container-high">
                  <div className="text-left sm:text-right">
                    <div
                      className={`font-mono-metric-md text-mono-metric-md font-bold tabular-nums ${
                        rule.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {rule.type === 'income' ? '+' : '-'}
                      {fmt(rule.amount)}
                    </div>
                    <span className="text-[11px] text-outline capitalize">
                      {rule.frequency} schedule
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={(e) => handleRecordNow(rule, e)}
                      disabled={isPosting || postingId !== null}
                      className="px-3 py-1.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-primary font-label-sm text-label-sm font-semibold transition-colors disabled:opacity-50"
                      title="Record into ledger now & advance next due date"
                    >
                      {isPosting ? 'Posting...' : 'Post Now'}
                    </button>
                    <button
                      onClick={() => toggleRecurringRule(rule.id)}
                      className={`p-1.5 rounded-xl transition-colors ${
                        rule.status === 'active'
                          ? 'text-outline hover:text-amber-600 hover:bg-amber-50'
                          : 'text-emerald-600 hover:bg-emerald-50'
                      }`}
                      title={rule.status === 'active' ? 'Pause Rule' : 'Resume Rule'}
                      aria-label={rule.status === 'active' ? `Pause ${rule.title}` : `Resume ${rule.title}`}
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {rule.status === 'active' ? 'pause_circle' : 'play_circle'}
                      </span>
                    </button>
                    <button
                      onClick={() => openAddRecurringModal(rule)}
                      className="p-1.5 rounded-xl text-outline hover:text-primary hover:bg-surface-container transition-colors"
                      title="Edit Rule"
                      aria-label={`Edit ${rule.title}`}
                    >
                      <span className="material-symbols-outlined text-[20px]">edit</span>
                    </button>
                    <button
                      onClick={(e) => handleDeleteRule(rule, e)}
                      className="p-1.5 rounded-xl text-outline hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Delete Rule"
                      aria-label={`Delete ${rule.title}`}
                    >
                      <span className="material-symbols-outlined text-[20px]">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-surface-container-lowest rounded-2xl p-12 text-center text-on-surface-variant border border-surface-container-high/60 shadow-[0_8px_30px_rgba(49,46,129,0.05)]">
            <div className="w-14 h-14 rounded-2xl bg-primary-fixed text-primary flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-[28px]">event_repeat</span>
            </div>
            <h3 className="font-title-md text-title-md text-on-surface font-bold mb-1">
              {recurringRules.length === 0
                ? 'No recurring schedules yet'
                : `No ${filter} recurring rules`}
            </h3>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-md mx-auto mb-5">
              {recurringRules.length === 0
                ? 'Add rent, subscriptions, or recurring salary rules to track fixed commitments and post entries in one click.'
                : 'Try selecting another filter tab or add a new recurring rule.'}
            </p>
            {recurringRules.length === 0 ? (
              <button
                onClick={() => openAddRecurringModal()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold shadow-md transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
                <span>Add First Recurring Rule</span>
              </button>
            ) : (
              <button
                onClick={() => setFilter('all')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-primary font-label-sm text-label-sm font-semibold transition-all"
              >
                Show All Rules
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

