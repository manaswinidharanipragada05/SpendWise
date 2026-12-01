import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { SavingsGoal } from '../../types';
import { formatCurrency, formatDisplayDate } from '../../utils/formatters';

type GoalStatusFilter = 'all' | 'active' | 'completed' | 'overdue';

export const SavingsGoalsView: React.FC = () => {
  const {
    user,
    goals,
    dataLoading,
    openAddGoalModal,
    openContributeModal,
    deleteGoal,
    openConfirm,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<GoalStatusFilter>('all');
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Record<string, boolean>>({});

  const todayIso = new Date().toISOString().split('T')[0];

  const getGoalStatus = (goal: SavingsGoal): 'completed' | 'overdue' | 'active' => {
    if (goal.currentAmount >= goal.targetAmount) return 'completed';
    if (goal.targetDate && goal.targetDate < todayIso) return 'overdue';
    return 'active';
  };

  const statusCounts = useMemo(() => {
    const counts = { all: goals.length, active: 0, completed: 0, overdue: 0 };
    goals.forEach((g) => {
      const s = getGoalStatus(g);
      counts[s] += 1;
    });
    return counts;
  }, [goals, todayIso]);

  const filteredGoals = useMemo(() => {
    if (statusFilter === 'all') return goals;
    return goals.filter((g) => getGoalStatus(g) === statusFilter);
  }, [goals, statusFilter, todayIso]);

  const totalSaved = goals.reduce((acc, g) => acc + g.currentAmount, 0);
  const totalTarget = goals.reduce((acc, g) => acc + g.targetAmount, 0);
  const overallProgress = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

  const fmt = (val: number, digits: number = 2) =>
    formatCurrency(val, user.currencySymbol, user.currencyCode, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });

  const handleDeleteGoal = (goal: SavingsGoal, e: React.MouseEvent) => {
    e.stopPropagation();
    openConfirm({
      title: `Delete "${goal.title}"?`,
      message: `Are you sure you want to remove this goal? All saved contribution history (${fmt(
        goal.currentAmount
      )}) will be deleted from your active milestones.`,
      confirmLabel: 'Delete Goal',
      isDestructive: true,
      onConfirm: () => deleteGoal(goal.id),
    });
  };

  const toggleHistory = (goalId: string) => {
    setExpandedHistoryIds((prev) => ({ ...prev, [goalId]: !prev[goalId] }));
  };

  return (
    <div className="flex flex-col w-full pb-16 animate-in fade-in duration-150">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pt-6 pb-8">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-label-sm text-label-sm text-primary uppercase tracking-wider bg-surface-container-high px-2.5 py-0.5 rounded-full font-semibold">
              Wealth Telemetry
            </span>
            <span className="text-outline-variant">•</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              Milestone Allocation Pacing
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight font-bold">
            Savings Goals
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
            Automate goal allocations with milestone pacing. Set target dates, log contributions, and monitor milestone completion.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {goals.length > 0 && (
            <button
              onClick={() => openContributeModal()}
              className="flex items-center gap-2 h-11 px-4 rounded-xl bg-surface-container hover:bg-surface-container-high text-primary font-label-md text-label-md transition-all active:scale-[0.98]"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>Quick Deposit</span>
            </button>
          )}
          <button
            onClick={() => openAddGoalModal()}
            className="flex items-center gap-2 h-11 px-5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md transition-all shadow-[0_8px_20px_rgba(53,37,205,0.25)] active:scale-[0.98]"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            <span>Create Goal</span>
          </button>
        </div>
      </section>

      {/* Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
        <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex items-center justify-between border border-surface-container-high/40">
          <div className="space-y-1">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-medium">
              Total Capital Saved
            </span>
            <div className="font-mono-metric-lg text-mono-metric-lg text-on-surface font-bold tracking-tight tabular-nums">
              {fmt(totalSaved)}
            </div>
            <div className="font-body-sm text-body-sm text-emerald-600 flex items-center gap-1 font-medium">
              <span className="material-symbols-outlined text-[16px]">trending_up</span>
              <span>
                Across {goals.length} {goals.length === 1 ? 'milestone' : 'milestones'}
              </span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-primary-fixed flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-[24px]">savings</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex items-center justify-between border border-surface-container-high/40">
          <div className="space-y-1">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-medium">
              Total Target Milestones
            </span>
            <div className="font-mono-metric-lg text-mono-metric-lg text-on-surface font-bold tracking-tight tabular-nums">
              {fmt(totalTarget)}
            </div>
            <div className="font-body-sm text-body-sm text-outline tabular-nums">
              Remaining: {fmt(Math.max(0, totalTarget - totalSaved), 0)}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-secondary-fixed flex items-center justify-center text-secondary">
            <span className="material-symbols-outlined text-[24px]">flag</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] flex items-center justify-between border border-surface-container-high/40">
          <div className="space-y-1">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-medium">
              Overall Completion Rate
            </span>
            <div className="font-mono-metric-lg text-mono-metric-lg text-primary font-bold tracking-tight tabular-nums">
              {overallProgress}%
            </div>
            <div className="w-32 bg-surface-container-high h-2 rounded-full overflow-hidden mt-1">
              <div
                className="bg-gradient-to-r from-primary to-secondary h-full rounded-full transition-all duration-700"
                style={{ width: `${overallProgress}%` }}
              ></div>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-[24px]">verified</span>
          </div>
        </div>
      </section>

      {/* Status Filter Tabs */}
      {goals.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-6 bg-surface-container p-1 rounded-xl w-fit">
          {(['all', 'active', 'completed', 'overdue'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-4 py-1.5 rounded-lg font-label-sm text-label-sm capitalize transition-all flex items-center gap-1.5 ${
                statusFilter === tab
                  ? 'bg-surface-container-lowest text-primary font-semibold shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span>{tab}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  statusFilter === tab ? 'bg-primary/10 text-primary' : 'bg-surface-container-high text-outline'
                }`}
              >
                {statusCounts[tab]}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Goals Grid / Loading / Empty State */}
      {dataLoading ? (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((skeleton) => (
            <div
              key={skeleton}
              className="bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] border border-surface-container-high/60 animate-pulse space-y-5"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-surface-container-high" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-surface-container-high rounded w-1/2" />
                  <div className="h-3 bg-surface-container rounded w-1/3" />
                </div>
              </div>
              <div className="h-2.5 bg-surface-container rounded-full w-full" />
              <div className="h-10 bg-surface-container rounded-xl w-full" />
            </div>
          ))}
        </section>
      ) : filteredGoals.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-2xl p-12 text-center border border-surface-container-high/60 shadow-[0_8px_30px_rgba(49,46,129,0.05)]">
          <div className="w-14 h-14 rounded-2xl bg-primary-fixed text-primary flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-[28px]">savings</span>
          </div>
          <h3 className="font-title-md text-title-md text-on-surface font-bold mb-1">
            {goals.length === 0 ? 'No savings goals created yet' : `No ${statusFilter} goals`}
          </h3>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-md mx-auto mb-5">
            {goals.length === 0
              ? 'Set your first savings milestone to track target dates, deposits, and allocation progress.'
              : 'Switch tabs or create a new goal to monitor additional milestones.'}
          </p>
          {goals.length === 0 ? (
            <button
              onClick={() => openAddGoalModal()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold shadow-md transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>Create First Goal</span>
            </button>
          ) : (
            <button
              onClick={() => setStatusFilter('all')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-primary font-label-sm text-label-sm font-semibold transition-all"
            >
              Show All Goals
            </button>
          )}
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredGoals.map((goal) => {
            const percent =
              goal.targetAmount > 0
                ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                : 0;
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
            const status = getGoalStatus(goal);
            const isExpanded = Boolean(expandedHistoryIds[goal.id]);
            const contributions = goal.contributions || [];
            const visibleContributions = isExpanded ? contributions : contributions.slice(0, 2);

            return (
              <div
                key={goal.id}
                className={`bg-surface-container-lowest rounded-2xl p-6 shadow-[0_8px_30px_rgba(49,46,129,0.06)] hover:shadow-[0_12px_36px_rgba(49,46,129,0.1)] transition-all flex flex-col justify-between border ${
                  goal.isPriority
                    ? 'border-primary/30 ring-1 ring-primary/10'
                    : 'border-surface-container-high/60'
                }`}
              >
                <div>
                  {/* Top Row: Icon, Title, Status & Priority Badges */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-surface-container-high text-primary flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[24px]">
                          {goal.icon || 'savings'}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="font-title-md text-title-md text-on-surface font-bold truncate">
                            {goal.title}
                          </h3>
                          {goal.isPriority && (
                            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-label-sm text-[11px] font-semibold">
                              Priority
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                              status === 'completed'
                                ? 'bg-emerald-500/10 text-emerald-600'
                                : status === 'overdue'
                                ? 'bg-rose-500/10 text-rose-600'
                                : 'bg-surface-container-high text-on-surface-variant'
                            }`}
                          >
                            {status}
                          </span>
                        </div>
                        <span className="font-body-sm text-body-sm text-on-surface-variant block mt-0.5">
                          Target Date: {formatDisplayDate(goal.targetDate)} • {goal.category}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openAddGoalModal(goal)}
                        className="p-1.5 rounded-lg text-outline hover:text-primary hover:bg-surface-container transition-colors"
                        title="Edit Goal"
                        aria-label={`Edit ${goal.title}`}
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      <button
                        onClick={(e) => handleDeleteGoal(goal, e)}
                        className="p-1.5 rounded-lg text-outline hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete Goal"
                        aria-label={`Delete ${goal.title}`}
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </div>

                  {/* Optional Image Banner if present */}
                  {goal.imageUrl && (
                    <div className="relative w-full h-32 rounded-xl overflow-hidden mb-4 bg-surface-container">
                      <img
                        src={goal.imageUrl}
                        alt={goal.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest/80 via-transparent to-transparent"></div>
                    </div>
                  )}

                  {/* Progress bar & Percent */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-metric-md text-mono-metric-md text-on-surface font-bold tabular-nums">
                        {fmt(goal.currentAmount, 0)}
                      </span>
                      <span
                        className={`font-headline-sm text-headline-sm font-bold tabular-nums ${
                          status === 'completed' ? 'text-emerald-600' : 'text-primary'
                        }`}
                      >
                        {percent}%
                      </span>
                    </div>

                    <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          status === 'completed'
                            ? 'bg-emerald-500'
                            : 'bg-gradient-to-r from-primary to-secondary'
                        }`}
                        style={{ width: `${percent}%` }}
                      ></div>
                    </div>

                    <div className="flex items-center justify-between font-label-sm text-label-sm text-on-surface-variant tabular-nums">
                      <span>Goal: {fmt(goal.targetAmount, 0)}</span>
                      <span>
                        {remaining === 0 ? 'Target reached!' : `${fmt(remaining, 0)} remaining`}
                      </span>
                    </div>
                  </div>

                  {/* Contribution History */}
                  {contributions.length > 0 && (
                    <div className="p-3 rounded-xl bg-surface-container-low mb-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-label-sm text-[11px] uppercase tracking-wider text-outline font-semibold">
                          Contribution History ({contributions.length})
                        </span>
                        {contributions.length > 2 && (
                          <button
                            type="button"
                            onClick={() => toggleHistory(goal.id)}
                            className="text-[11px] font-semibold text-primary hover:underline"
                          >
                            {isExpanded ? 'Show Less' : `View All (${contributions.length})`}
                          </button>
                        )}
                      </div>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {visibleContributions.map((c) => (
                          <div
                            key={c.id}
                            className="flex justify-between items-center text-[12px] font-body-sm gap-2"
                          >
                            <span className="text-on-surface-variant truncate">
                              {formatDisplayDate(c.date)} • {c.note || 'Contribution'}
                              {c.sourceAccount ? ` (${c.sourceAccount})` : ''}
                            </span>
                            <span className="font-mono text-emerald-600 font-semibold shrink-0 tabular-nums">
                              +{fmt(c.amount, 0)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Button */}
                <button
                  onClick={() => openContributeModal(goal)}
                  className="w-full py-2.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-primary font-label-md text-label-md font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">add_circle</span>
                  <span>{status === 'completed' ? 'Add Extra Deposit' : 'Add Contribution'}</span>
                </button>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
};

