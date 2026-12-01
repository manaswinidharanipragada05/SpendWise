import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    authModalMode,
    isSupabaseConfigured,
    login,
    signup,
    resetPassword,
  } = useApp();

  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(authModalMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    setMode(authModalMode);
    setError(null);
    setInfoMsg(null);
    setShowPassword(false);
  }, [authModalMode, isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const isValidEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'signup' && name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (mode !== 'forgot' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await login(email, password);
        if (!res.success) {
          setError(res.error || 'Invalid email or password.');
        } else {
          closeAuthModal();
        }
      } else if (mode === 'signup') {
        const res = await signup(name.trim(), email, password);
        if (!res.success) {
          setError(res.error || 'Could not create account.');
        } else if (res.needsEmailConfirmation) {
          setInfoMsg('Verification email sent! Please confirm your email address, then sign in.');
          setMode('login');
        } else {
          closeAuthModal();
        }
      } else if (mode === 'forgot') {
        const res = await resetPassword(email);
        if (!res.success) {
          setError(res.error || 'Failed to send password reset email.');
        } else {
          setInfoMsg(`Recovery instructions sent to ${email.trim()}. Check your inbox.`);
        }
      }
    } catch {
      setError('Unexpected network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-inverse-surface/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-md bg-surface-container-lowest rounded-3xl p-7 shadow-[0_24px_60px_rgba(49,46,129,0.2)] animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
      >
        <button
          type="button"
          onClick={closeAuthModal}
          className="absolute top-5 right-5 w-8 h-8 rounded-xl bg-surface-container flex items-center justify-center text-outline hover:text-on-surface transition-colors"
          aria-label="Close authentication dialog"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>

        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center text-white shadow-sm shadow-primary/30">
            <span className="material-symbols-outlined text-[22px]">account_balance_wallet</span>
          </div>
          <div>
            <div className="font-title-md text-title-md text-on-surface font-bold tracking-tight">
              SpendWise
            </div>
            <div className="font-body-sm text-body-sm text-outline">
              Institutional Financial Control
            </div>
          </div>
        </div>

        <div className="mb-5">
          <h2 id="auth-modal-title" className="font-headline-sm text-headline-sm text-on-surface font-bold">
            {mode === 'login'
              ? 'Sign In to Your Vault'
              : mode === 'signup'
              ? 'Create Your SpendWise Account'
              : 'Recover Your Access'}
          </h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            {mode === 'login'
              ? 'Enter your credentials to access your real-time cashflow telemetry'
              : mode === 'signup'
              ? 'Create a secure cloud account backed by Supabase Auth'
              : 'Enter your registered email to receive a password reset link'}
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-4 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 font-body-sm text-body-sm space-y-1">
            <div className="font-semibold flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px]">settings_suggest</span>
              <span>Supabase Environment Not Configured</span>
            </div>
            <p className="text-[12px] leading-relaxed">
              Add <code className="font-mono font-semibold">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono font-semibold">VITE_SUPABASE_ANON_KEY</code> to your environment secrets to enable live sign-in and database sync.
            </p>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-error-container text-on-error-container font-body-sm text-body-sm flex items-start gap-2">
            <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">error</span>
            <span>{error}</span>
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-body-sm text-body-sm flex items-start gap-2">
            <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">check_circle</span>
            <span>{infoMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                autoComplete="name"
                required
                className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-body-md text-body-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 border border-transparent focus:border-primary/30"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block font-label-sm text-label-sm text-on-surface-variant mb-1 font-medium">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
              required
              className="w-full h-11 px-3.5 bg-surface-container-low rounded-xl font-body-md text-body-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 border border-transparent focus:border-primary/30"
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="auth-password" className="font-label-sm text-label-sm text-on-surface-variant font-medium">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError(null);
                      setInfoMsg(null);
                    }}
                    className="font-label-sm text-label-sm text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  className="w-full h-11 pl-3.5 pr-11 bg-surface-container-low rounded-xl font-body-md text-body-md text-on-surface focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 border border-transparent focus:border-primary/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface p-1 rounded-lg transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-12 rounded-xl bg-gradient-to-r from-primary to-secondary text-on-primary font-label-md text-label-md font-semibold shadow-[0_8px_20px_rgba(53,37,205,0.28)] hover:shadow-[0_12px_28px_rgba(113,42,226,0.38)] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-2"
          >
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Authenticating...</span>
              </span>
            ) : mode === 'login' ? (
              'Sign In to Dashboard'
            ) : mode === 'signup' ? (
              'Create Account'
            ) : (
              'Send Recovery Link'
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-surface-container-high/60 text-center font-body-sm text-body-sm text-on-surface-variant">
          {mode === 'login' ? (
            <p>
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setInfoMsg(null);
                }}
                className="text-primary font-semibold hover:underline"
              >
                Sign up free
              </button>
            </p>
          ) : mode === 'signup' ? (
            <p>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfoMsg(null);
                }}
                className="text-primary font-semibold hover:underline"
              >
                Sign in
              </button>
            </p>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setInfoMsg(null);
              }}
              className="text-primary font-semibold hover:underline"
            >
              Return to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
