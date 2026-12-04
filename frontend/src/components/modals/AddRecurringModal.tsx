import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { RecurrenceFrequency, TransactionType } from '../../types';
import { ACCOUNT_OPTIONS, CATEGORY_ICON_MAP, CATEGORY_OPTIONS } from '../../data/initialData';

export const AddRecurringModal: React.FC = () => {
  const {
    isAddRecurringOpen,
    closeAddRecurringModal,
    activeEditingRecurring,
    addRecurringRule,
    updateRecurringRule,
    user,
  } = useApp();

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState('Utilities & Others');
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('monthly');
  const [nextDueDate, setNextDueDate] = useState('');
  const [account, setAccount] = useState(ACCOUNT_OPTIONS[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (activeEditingRecurring) {
      setTitle(activeEditingRecurring.title);
      setAmount(activeEditingRecurring.amount.toString());
      setType(activeEditingRecurring.type);
      setCategory(activeEditingRecurring.category);
      setFrequency(activeEditingRecurring.frequency);
      setNextDueDate(activeEditingRecurring.nextDueDate);
      setAccount(activeEditingRecurring.account);
    } else {
      const nextMonth = new Date();
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      setTitle('');
      setAmount('');
      setType('expense');
      setCategory('Utilities & Others');
      setFrequency('monthly');
      setNextDueDate(nextMonth.toISOString().split('T')[0]);
      setAccount(ACCOUNT_OPTIONS[0]);
    }
    setError(null);
  }, [activeEditingRecurring, isAddRecurringOpen]);

  if (!isAddRecurringOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const val = Number(amount.replace(/,/g, ''));
    if (!title.trim()) {
      setError('Subscription or bill name is required.');
      return;
    }
    if (!amount || isNaN(val) || val <= 0) {
      setError('Please specify a positive recurring amount.');
      return;
    }
    if (!nextDueDate) {
      setError('Next due date is required.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      let ok = false;
      const icon = CATEGORY_ICON_MAP[category] || (type === 'income' ? 'payments' : 'autorenew');
      if (activeEditingRecurring) {
        ok = await updateRecurringRule(activeEditingRecurring.id, {
          title: title.trim(),
          amount: val,
          type,
          category,
          frequency,
          nextDueDate,
          account,
          icon,
        });
      } else {
        ok = await addRecurringRule({
          title: title.trim(),
          amount: val,
          type,
          category,
          frequency,
          nextDueDate,
          account,
          status: 'active',
          icon,
        });
      }

      if (ok) {
        closeAddRecurringModal();
      } else {
        setError('Unable to save recurring rule.');
      }
    } catch {
      setError('An error occurred while saving the rule.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-md bg-surface-container-lowest rounded-2xl p-6 sm:p-7 shadow-[0_20px_48px_rgba(49,46,129,0.18)] max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between pb-4 border-b border-surface-container-high">
          <div>
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
              {activeEditingRecurring ? 'Edit Recurring Rule' : 'New Recurring Rule'}
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Manage subscriptions, recurring payroll, or standing bills
            </p>
          </div>
          <button
            type="button"
            onClick={closeAddRecurringModal}
            className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-outline hover:text-on-surface transition-colors"
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {error && (
          <div className="my-3 p-3 rounded-xl bg-error-container text-on-error-container font-body-sm text-body-sm flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 pt-4" noValidate>
          <div>
            <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
              Service / Rule Name *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Netflix, Monthly House Rent, Salary"
              required
              className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-body-md text-body-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 border border-transparent focus:border-primary/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
                Recurring Amount *
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3 font-semibold text-primary">{user.currencySymbol}</span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  required
                  className="w-full h-11 pl-7 pr-3 bg-surface-container-low rounded-xl font-mono-metric-md text-mono-metric-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
                Frequency
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as RecurrenceFrequency)}
                className="w-full h-11 px-3 bg-surface-container-low rounded-xl font-body-sm text-body-sm text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
                Flow Direction
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as TransactionType)}
                className="w-full h-11 px-3 bg-surface-container-low rounded-xl font-body-sm text-body-sm text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
              >
                <option value="expense">Expense (- Outflow)</option>
                <option value="income">Income (+ Inflow)</option>
              </select>
            </div>
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-11 px-3 bg-surface-container-low rounded-xl font-body-sm text-body-sm text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
                Next Due Date *
              </label>
              <input
                type="date"
                value={nextDueDate}
                onChange={(e) => setNextDueDate(e.target.value)}
                required
                className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-body-sm text-body-sm text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
                Payment Account
              </label>
              <select
                value={account}
                onChange={(e) => setAccount(e.target.value)}
                className="w-full h-11 px-3 bg-surface-container-low rounded-xl font-body-sm text-body-sm text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
              >
                {ACCOUNT_OPTIONS.map((acc) => (
                  <option key={acc} value={acc}>
                    {acc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={closeAddRecurringModal}
              disabled={isSubmitting}
              className="h-10 px-4 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-label-md text-label-md transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold transition-all shadow-md active:scale-95 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : activeEditingRecurring ? 'Save Rule' : 'Create Recurring Rule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
