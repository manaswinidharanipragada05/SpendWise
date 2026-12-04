import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/formatters';

export const RebalanceBudgetModal: React.FC = () => {
  const {
    isRebalanceBudgetOpen,
    closeRebalanceBudgetModal,
    categoryBudgets,
    updateCategoryBudget,
    user,
    addToast,
  } = useApp();

  const [caps, setCaps] = useState<Record<string, number>>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const init: Record<string, number> = {};
    categoryBudgets.forEach((b) => {
      init[b.category] = b.monthlyCap;
    });
    setCaps(init);
  }, [categoryBudgets, isRebalanceBudgetOpen]);

  if (!isRebalanceBudgetOpen) return null;

  const handleSliderChange = (category: string, value: number) => {
    setCaps((prev) => ({ ...prev, [category]: Math.max(0, value) }));
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const results = await Promise.all(
        Object.entries(caps).map(([cat, val]) => updateCategoryBudget(cat, val))
      );
      if (results.every(Boolean)) {
        addToast('Category budget limits rebalanced successfully', 'success');
        closeRebalanceBudgetModal();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const totalAllocated = Object.values(caps).reduce((a, b) => a + b, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg bg-surface-container-lowest rounded-2xl p-6 sm:p-7 shadow-[0_20px_48px_rgba(49,46,129,0.18)] max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between pb-4 border-b border-surface-container-high">
          <div>
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
              Rebalance Category Budgets
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Fine-tune monthly operational thresholds and smart alert caps
            </p>
          </div>
          <button
            type="button"
            onClick={closeRebalanceBudgetModal}
            className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-outline hover:text-on-surface transition-colors"
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="my-4 p-3.5 rounded-xl bg-surface-container-low flex items-center justify-between">
          <span className="font-label-sm text-label-sm text-on-surface-variant font-medium">
            Total Monthly Cap Allocated:
          </span>
          <span className="font-mono-metric-md text-mono-metric-md text-primary font-bold">
            {formatCurrency(totalAllocated, user.currencySymbol, user.currencyCode)}
          </span>
        </div>

        <div className="space-y-4 py-2">
          {categoryBudgets.map((b) => {
            const currentCap = caps[b.category] ?? b.monthlyCap;
            return (
              <div
                key={b.category}
                className="p-3 rounded-xl bg-surface-container-lowest border border-surface-container-high space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[20px]" style={{ color: b.color }}>
                      {b.icon}
                    </span>
                    <span className="font-label-md text-label-md text-on-surface font-medium">
                      {b.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 font-mono-metric-md text-[15px] font-bold text-on-surface">
                    <span>{user.currencySymbol}</span>
                    <input
                      type="number"
                      min="0"
                      value={currentCap}
                      onChange={(e) => handleSliderChange(b.category, parseInt(e.target.value, 10) || 0)}
                      className="w-24 text-right px-2 py-0.5 bg-surface-container-low rounded-lg focus:bg-surface-container-lowest focus:outline-none focus:ring-1 focus:ring-primary/40 font-mono text-[14px]"
                    />
                  </div>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100000"
                  step="500"
                  value={Math.min(100000, currentCap)}
                  onChange={(e) => handleSliderChange(b.category, parseInt(e.target.value, 10))}
                  className="w-full accent-primary h-1.5 bg-surface-container-high rounded-lg cursor-pointer"
                />
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-surface-container-high">
          <button
            type="button"
            onClick={closeRebalanceBudgetModal}
            disabled={isSaving}
            className="h-10 px-4 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-label-md text-label-md transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="h-10 px-5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold transition-all shadow-md active:scale-95 disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Apply Budget Rules'}
          </button>
        </div>
      </div>
    </div>
  );
};
