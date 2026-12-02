import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export const ConfirmDialog: React.FC = () => {
  const { confirmDialog, closeConfirm, addToast } = useApp();
  const [isConfirming, setIsConfirming] = useState(false);

  const handleConfirm = async () => {
    setIsConfirming(true);
    try {
      await confirmDialog.onConfirm();
      closeConfirm();
    } catch (error: unknown) {
      addToast(
        error instanceof Error ? error.message : 'The requested action failed due to a network error.',
        'error'
      );
    } finally {
      setIsConfirming(false);
    }
  };

  if (!confirmDialog.isOpen) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-inverse-surface/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div 
        className="relative w-full max-w-md bg-surface-container-lowest rounded-2xl p-6 shadow-[0_20px_48px_rgba(49,46,129,0.18)] border border-surface-container-high/60 animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start gap-4 mb-4">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
            confirmDialog.isDestructive ? 'bg-error-container text-error' : 'bg-surface-container-high text-primary'
          }`}>
            <span className="material-symbols-outlined text-[24px]">
              {confirmDialog.isDestructive ? 'warning' : 'help'}
            </span>
          </div>
          <div>
            <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
              {confirmDialog.title}
            </h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 leading-relaxed">
              {confirmDialog.message}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-surface-container-high/50">
          <button
            type="button"
            onClick={closeConfirm}
            disabled={isConfirming}
            className="h-10 px-4 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-label-md text-label-md transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isConfirming}
            className={`h-10 px-5 rounded-xl font-label-md text-label-md font-semibold transition-all shadow-sm ${
              confirmDialog.isDestructive
                ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20'
                : 'bg-primary hover:bg-primary-container text-on-primary shadow-primary/20'
            }`}
          >
            {confirmDialog.confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
};
