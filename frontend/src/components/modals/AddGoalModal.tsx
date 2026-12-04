import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { ACCOUNT_OPTIONS } from '../../data/initialData';

export const AddGoalModal: React.FC = () => {
  const { isAddGoalOpen, closeAddGoalModal, activeEditingGoal, addGoal, updateGoal, user } = useApp();

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [category, setCategory] = useState('Tech & Gear');
  const [isPriority, setIsPriority] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (activeEditingGoal) {
      setTitle(activeEditingGoal.title);
      setSubtitle(activeEditingGoal.subtitle || '');
      setTargetAmount(activeEditingGoal.targetAmount.toString());
      setCurrentAmount(activeEditingGoal.currentAmount.toString());
      setTargetDate(activeEditingGoal.targetDate);
      setCategory(activeEditingGoal.category || 'General');
      setIsPriority(!!activeEditingGoal.isPriority);
    } else {
      const nextQuarter = new Date();
      nextQuarter.setMonth(nextQuarter.getMonth() + 3);
      setTitle('');
      setSubtitle('');
      setTargetAmount('');
      setCurrentAmount('0');
      setTargetDate(nextQuarter.toISOString().split('T')[0]);
      setCategory('Tech & Gear');
      setIsPriority(false);
    }
    setError(null);
  }, [activeEditingGoal, isAddGoalOpen]);

  if (!isAddGoalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const target = Number(targetAmount.replace(/,/g, ''));
    const current = Number(currentAmount.replace(/,/g, '') || 0);

    if (!title.trim()) {
      setError('Goal name is required.');
      return;
    }
    if (isNaN(target) || target <= 0) {
      setError('Please enter a valid target amount greater than zero.');
      return;
    }
    if (isNaN(current) || current < 0) {
      setError('Current saved amount cannot be negative.');
      return;
    }
    if (!targetDate) {
      setError('Please choose a target date.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      let ok = false;
      if (activeEditingGoal) {
        ok = await updateGoal(activeEditingGoal.id, {
          title: title.trim(),
          subtitle: subtitle.trim() || undefined,
          targetAmount: target,
          currentAmount: current,
          targetDate,
          category,
          isPriority,
        });
      } else {
        ok = await addGoal({
          title: title.trim(),
          subtitle: subtitle.trim() || `Target: ${targetDate}`,
          targetAmount: target,
          currentAmount: current,
          targetDate,
          category,
          icon: isPriority ? 'laptop_mac' : 'savings',
          isPriority,
        });
      }
      if (ok) {
        closeAddGoalModal();
      }
    } catch {
      setError('Failed to save savings goal.');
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
              {activeEditingGoal ? 'Edit Savings Goal' : 'New Savings Goal'}
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Set milestones, target dates, and allocation targets
            </p>
          </div>
          <button
            type="button"
            onClick={closeAddGoalModal}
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
              Goal Name *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Emergency Reserve, Vacation Fund"
              required
              className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-body-md text-body-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 border border-transparent focus:border-primary/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
                Target Amount ({user.currencySymbol}) *
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="50000"
                required
                className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-mono-metric-md text-mono-metric-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 border border-transparent focus:border-primary/30"
              />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
                Current Saved ({user.currencySymbol})
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={currentAmount}
                onChange={(e) => setCurrentAmount(e.target.value)}
                className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-mono-metric-md text-mono-metric-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 border border-transparent focus:border-primary/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
                Target Date *
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                required
                className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-body-sm text-body-sm text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 border border-transparent focus:border-primary/30"
              />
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
                <option value="Tech & Gear">Tech & Gear</option>
                <option value="Safety Net">Safety Net</option>
                <option value="Travel">Travel</option>
                <option value="Tax & Compliance">Tax & Compliance</option>
                <option value="Real Estate">Real Estate</option>
                <option value="Education">Education</option>
                <option value="General">General</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low">
            <input
              type="checkbox"
              id="isPriorityCheck"
              checked={isPriority}
              onChange={(e) => setIsPriority(e.target.checked)}
              className="w-4 h-4 text-primary rounded border-outline cursor-pointer focus:ring-primary"
            />
            <label htmlFor="isPriorityCheck" className="text-on-surface font-label-sm text-label-sm cursor-pointer">
              Set as Priority Spotlight Goal on Dashboard & Sidebar
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={closeAddGoalModal}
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
              {isSubmitting ? 'Saving...' : activeEditingGoal ? 'Save Changes' : 'Create Goal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ContributeModal: React.FC = () => {
  const {
    isContributeOpen,
    closeContributeModal,
    activeContributingGoal,
    contributeToGoal,
    goals,
    user,
  } = useApp();

  const [selectedGoalId, setSelectedGoalId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [account, setAccount] = useState<string>(ACCOUNT_OPTIONS[0]);
  const [note, setNote] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (activeContributingGoal) {
      setSelectedGoalId(activeContributingGoal.id);
    } else if (goals.length > 0) {
      setSelectedGoalId(goals[0].id);
    }
    setAmount('');
    setNote('');
    setError(null);
  }, [activeContributingGoal, goals, isContributeOpen]);

  if (!isContributeOpen) return null;

  const currentGoal = goals.find((g) => g.id === selectedGoalId) || goals[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const parsedAmount = Number(amount.replace(/,/g, ''));
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid positive contribution amount.');
      return;
    }
    if (!currentGoal) {
      setError('Please create a savings goal before making a contribution.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const ok = await contributeToGoal(currentGoal.id, parsedAmount, note.trim() || undefined, account);
      if (ok) {
        closeContributeModal();
      } else {
        setError('Failed to save contribution.');
      }
    } catch {
      setError('Failed to record contribution.');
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
              Add Goal Contribution
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Accelerate your milestone with a recorded deposit
            </p>
          </div>
          <button
            type="button"
            onClick={closeContributeModal}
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
            <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5 font-medium">
              Select Goal Target
            </label>
            <div className="relative">
              <select
                value={selectedGoalId}
                onChange={(e) => setSelectedGoalId(e.target.value)}
                className="w-full h-11 pl-3.5 pr-8 bg-surface-container-low rounded-xl font-body-md text-body-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
              >
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title} ({Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))}%)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
              Contribution Amount *
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 font-mono-metric-lg text-mono-metric-lg text-primary font-bold">
                {user.currencySymbol}
              </span>
              <input
                type="number"
                min="1"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
                className="w-full h-13 pl-10 pr-4 bg-surface-container-low rounded-xl font-mono-metric-lg text-mono-metric-lg text-on-surface font-bold focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex items-center gap-2 mt-2">
              {['1000', '2500', '5000', '10000'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(preset)}
                  className="px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-label-sm text-label-sm font-semibold transition-colors"
                >
                  +{user.currencySymbol}{parseInt(preset).toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
              Source Account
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

          <div>
            <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
              Memo / Note (Optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Bonus allocation, monthly transfer"
              className="w-full h-11 px-3 bg-surface-container-low rounded-xl font-body-sm text-body-sm text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={closeContributeModal}
              disabled={isSubmitting}
              className="h-10 px-4 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-label-md text-label-md transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold transition-all shadow-md active:scale-95 disabled:opacity-50 flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>{isSubmitting ? 'Depositing...' : 'Deposit Funds'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
