import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { TransactionType, TransactionStatus } from '../../types';
import { ACCOUNT_OPTIONS, CATEGORY_ICON_MAP, CATEGORY_OPTIONS } from '../../data/initialData';

export const AddTransactionModal: React.FC = () => {
  const {
    isAddTxnOpen,
    closeAddTxnModal,
    activeEditingTxn,
    addTransaction,
    updateTransaction,
    user,
  } = useApp();

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [subtitle, setSubtitle] = useState<string>('');
  const [category, setCategory] = useState<string>('Shopping');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [account, setAccount] = useState<string>(ACCOUNT_OPTIONS[0]);
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (activeEditingTxn) {
      setType(activeEditingTxn.type);
      setAmount(activeEditingTxn.amount.toString());
      setTitle(activeEditingTxn.title);
      setSubtitle(activeEditingTxn.subtitle || '');
      setCategory(activeEditingTxn.category);
      setDate(activeEditingTxn.date);
      setAccount(activeEditingTxn.account);
      setNotes(activeEditingTxn.notes || '');
    } else {
      // Empty fields for new transactions
      setType('expense');
      setAmount('');
      setTitle('');
      setSubtitle('');
      setCategory('Shopping');
      setDate(new Date().toISOString().split('T')[0]);
      setAccount(ACCOUNT_OPTIONS[0]);
      setNotes('');
    }
    setError(null);
  }, [activeEditingTxn, isAddTxnOpen]);

  if (!isAddTxnOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const cleaned = amount.replace(/,/g, '').trim();
    const parsedAmount = Number(cleaned);

    if (!cleaned || isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid positive amount greater than zero.');
      return;
    }
    if (!title.trim()) {
      setError('Merchant or payee title is required.');
      return;
    }
    if (!date) {
      setError('Please select a valid transaction date.');
      return;
    }
    if (!category) {
      setError('Please select a category.');
      return;
    }
    if (!account) {
      setError('Please select a payment account.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const icon = CATEGORY_ICON_MAP[category] || 'receipt';
      let ok = false;

      if (activeEditingTxn) {
        ok = await updateTransaction(activeEditingTxn.id, {
          title: title.trim(),
          subtitle: subtitle.trim() || undefined,
          amount: parsedAmount,
          type,
          category,
          date,
          account,
          notes: notes.trim() || undefined,
          icon,
        });
      } else {
        ok = await addTransaction({
          title: title.trim(),
          subtitle: subtitle.trim() || undefined,
          amount: parsedAmount,
          type,
          category,
          date,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          account,
          accountDetails: account.includes('Card') || account.includes('Visa') ? 'Card Rail' : 'Direct Rail',
          status: 'Completed' as TransactionStatus,
          notes: notes.trim() || undefined,
          icon,
        });
      }

      if (ok) {
        closeAddTxnModal();
      } else {
        setError('Unable to save transaction. Your entered data has been preserved.');
      }
    } catch {
      setError('An unexpected error occurred while saving the transaction.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg bg-surface-container-lowest rounded-2xl p-6 sm:p-7 shadow-[0_20px_48px_rgba(49,46,129,0.18)] max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
        aria-labelledby="txn-modal-title"
      >
        <div className="flex items-center justify-between pb-5 border-b border-surface-container-high/60">
          <div>
            <h2 id="txn-modal-title" className="font-headline-sm text-headline-sm text-on-surface font-bold">
              {activeEditingTxn ? 'Edit Transaction' : 'New Transaction'}
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Record an incoming receipt or discretionary spend
            </p>
          </div>
          <button
            type="button"
            onClick={closeAddTxnModal}
            className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-outline hover:text-on-surface transition-colors"
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Segmented Type Selector */}
        <div className="grid grid-cols-2 p-1 bg-surface-container rounded-xl my-5">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`py-2 rounded-lg font-label-md text-label-md font-semibold flex items-center justify-center gap-2 transition-all ${
              type === 'expense'
                ? 'text-rose-600 bg-surface-container-lowest shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">arrow_outward</span>
            <span>Expense</span>
          </button>
          <button
            type="button"
            onClick={() => setType('income')}
            className={`py-2 rounded-lg font-label-md text-label-md font-semibold flex items-center justify-center gap-2 transition-all ${
              type === 'income'
                ? 'text-emerald-600 bg-surface-container-lowest shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">arrow_downward</span>
            <span>Income</span>
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-error-container text-on-error-container font-body-sm text-body-sm flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="txn-amount" className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5 font-medium">
              Amount *
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 font-mono-metric-lg text-mono-metric-lg text-primary font-bold select-none">
                {user.currencySymbol}
              </span>
              <input
                id="txn-amount"
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
                className="w-full h-14 pl-10 pr-4 bg-surface-container-low rounded-xl font-mono-metric-lg text-mono-metric-lg text-on-surface font-bold focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all border border-transparent focus:border-primary/30"
              />
            </div>
          </div>

          <div>
            <label htmlFor="txn-title" className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5 font-medium">
              Merchant or Payee *
            </label>
            <input
              id="txn-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Apple Store, Whole Foods, TechCorp"
              required
              className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-body-md text-body-md text-on-surface placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all border border-transparent focus:border-primary/30"
            />
          </div>

          <div>
            <label htmlFor="txn-subtitle" className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5 font-medium">
              Item Details / Subtitle (Optional)
            </label>
            <input
              id="txn-subtitle"
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g. Monthly groceries, software license"
              className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all border border-transparent focus:border-primary/30"
            />
          </div>

          <div>
            <label htmlFor="txn-category" className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5 font-medium">
              Category *
            </label>
            <div className="relative">
              <select
                id="txn-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full appearance-none h-11 pl-3.5 pr-10 bg-surface-container-low rounded-xl font-body-md text-body-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer border border-transparent focus:border-primary/30"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-outline pointer-events-none text-[20px]">
                category
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="txn-date" className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5 font-medium">
                Date *
              </label>
              <input
                id="txn-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-body-sm text-body-sm text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 border border-transparent focus:border-primary/30"
              />
            </div>
            <div>
              <label htmlFor="txn-account" className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5 font-medium">
                Payment Account *
              </label>
              <div className="relative">
                <select
                  id="txn-account"
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  className="w-full appearance-none h-11 pl-3.5 pr-8 bg-surface-container-low rounded-xl font-body-sm text-body-sm text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer border border-transparent focus:border-primary/30"
                >
                  {ACCOUNT_OPTIONS.map((acc) => (
                    <option key={acc} value={acc}>
                      {acc}
                    </option>
                  ))}
                </select>
                <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline pointer-events-none text-[18px]">
                  account_balance_wallet
                </span>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="txn-notes" className="block font-label-sm text-label-sm text-on-surface-variant mb-1.5 font-medium">
              Notes & Tags (Optional)
            </label>
            <textarea
              id="txn-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add context, memo, or project tags..."
              rows={2}
              className="w-full p-3 bg-surface-container-low rounded-xl font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none transition-all border border-transparent focus:border-primary/30"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={closeAddTxnModal}
              disabled={isSubmitting}
              className="h-11 px-5 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-label-md text-label-md transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-11 px-6 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold transition-all shadow-[0_8px_20px_rgba(53,37,205,0.25)] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>{activeEditingTxn ? 'Update Transaction' : 'Save Transaction'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
