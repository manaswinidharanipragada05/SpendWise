import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export const LandingView: React.FC = () => {
  const { setCurrentView, openAuthModal, addToast, isAuthenticated, user } = useApp();
  const [emailInput, setEmailInput] = useState('');

  const handleProtectedNav = (view: 'dashboard' | 'analytics' | 'savings-goals' | 'recurring') => {
    if (isAuthenticated) {
      setCurrentView(view);
    } else {
      openAuthModal('login');
    }
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    if (isAuthenticated) {
      setCurrentView('dashboard');
    } else {
      openAuthModal('signup');
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="w-full min-h-screen bg-surface font-body-md text-on-surface antialiased overflow-x-hidden">
      {/* Fixed Landing Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-surface/80 backdrop-blur-xl shadow-[0_1px_8px_rgba(49,46,129,0.05)] border-b border-surface-container-high/40">
        <div className="h-16 max-w-7xl mx-auto px-6 lg:px-12 flex items-center justify-between gap-6">
          {/* Logo */}
          <div
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center text-white shadow-sm shadow-primary/30 group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[20px]">account_balance_wallet</span>
            </div>
            <span className="font-title-md text-title-md tracking-tight text-on-surface font-bold">
              SpendWise
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-8">
            <button
              onClick={() => scrollToSection('features')}
              className="font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors"
            >
              Features
            </button>
            <button
              onClick={() => scrollToSection('how-it-works')}
              className="font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors"
            >
              How It Works
            </button>
            <button
              onClick={() => scrollToSection('analytics-preview')}
              className="font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors"
            >
              Analytics
            </button>
            <button
              onClick={() => scrollToSection('analytics-preview')}
              className="font-label-md text-label-md text-on-surface-variant hover:text-primary transition-colors"
            >
              Savings Goals
            </button>
          </nav>

          {/* Header Action Buttons */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <button
                onClick={() => setCurrentView('dashboard')}
                className="inline-flex items-center justify-center gap-2 font-label-md text-label-md text-on-primary bg-gradient-to-r from-primary to-secondary px-5 py-2.5 rounded-xl shadow-[0_8px_20px_rgba(79,70,229,0.25)] hover:opacity-95 transition-all active:scale-95"
              >
                <span>Open Dashboard ({user.name.split(' ')[0]})</span>
              </button>
            ) : (
              <>
                <button
                  onClick={() => openAuthModal('login')}
                  className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface px-3 py-2 transition-colors"
                >
                  Sign In
                </button>
                <button
                  onClick={() => openAuthModal('signup')}
                  className="inline-flex items-center justify-center font-label-md text-label-md text-on-primary bg-gradient-to-r from-primary to-secondary px-5 py-2.5 rounded-xl shadow-[0_8px_20px_rgba(79,70,229,0.25)] hover:opacity-95 transition-all active:scale-95"
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Body */}
      <main className="w-full pt-16 bg-surface min-h-[calc(100vh-16rem)]">
        <div className="flex flex-col w-full overflow-hidden">
          {/* HERO SECTION */}
          <section className="relative w-full overflow-hidden py-16 lg:py-24">
            {/* Atmospheric Ambient Glows */}
            <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[1000px] h-[550px] bg-gradient-to-tr from-primary-fixed-dim/40 via-secondary-fixed/30 to-transparent blur-3xl rounded-full -z-10 opacity-70"></div>
            <div className="pointer-events-none absolute top-1/3 right-[-10%] w-[500px] h-[500px] bg-surface-container-high/60 blur-[120px] rounded-full -z-10"></div>

            <div className="max-w-7xl mx-auto px-6 lg:px-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
                {/* Hero Content (Left 6 Cols) */}
                <div className="lg:col-span-6 flex flex-col items-start space-y-6">
                  {/* Eyebrow Badge */}
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container text-primary shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                    <span className="font-label-sm text-label-sm tracking-wider uppercase font-semibold text-primary">
                      Personal Finance, Reimagined
                    </span>
                  </div>

                  {/* Headline */}
                  <h1 className="font-display-hero text-display-hero text-on-surface tracking-tight max-w-xl">
                    Take Control of Your Money.{' '}
                    <span className="bg-gradient-to-r from-primary via-secondary to-primary-container bg-clip-text text-transparent">
                      Build Better Habits.
                    </span>
                  </h1>

                  {/* Subtitle */}
                  <p className="font-body-lg text-body-lg text-on-surface-variant max-w-lg leading-relaxed">
                    Track every expense, understand your spending patterns, and turn your financial goals into reality with one beautifully simple platform.
                  </p>

                  {/* CTAs */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2 w-full sm:w-auto">
                    <button
                      onClick={() => (isAuthenticated ? setCurrentView('dashboard') : openAuthModal('signup'))}
                      className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl font-label-md text-label-md text-on-primary bg-gradient-to-r from-primary to-secondary shadow-[0_12px_24px_rgba(53,37,205,0.28)] hover:shadow-[0_16px_32px_rgba(53,37,205,0.35)] hover:scale-[1.01] active:scale-[0.99] transition-all"
                    >
                      <span>{isAuthenticated ? 'Go to Dashboard' : 'Get Started Free'}</span>
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </button>
                    <button
                      onClick={() => (isAuthenticated ? setCurrentView('analytics') : openAuthModal('login'))}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-label-md text-label-md text-primary bg-surface-container hover:bg-surface-container-high transition-colors shadow-sm"
                    >
                      <span className="material-symbols-outlined text-[20px] text-primary">login</span>
                      <span>{isAuthenticated ? 'View Analytics' : 'Sign In to Workspace'}</span>
                    </button>
                  </div>

                  {/* Trust Proof */}
                  <div className="pt-6 flex flex-wrap items-center gap-y-2 gap-x-4 text-on-surface-variant font-label-sm text-label-sm">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-primary">verified_user</span>
                      <span>Bank-grade 256-bit encryption</span>
                    </div>
                    <span className="opacity-40">•</span>
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-primary">check_circle</span>
                      <span>Zero hidden charges</span>
                    </div>
                    <span className="opacity-40">•</span>
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-primary">sync</span>
                      <span>Real-time syncing</span>
                    </div>
                  </div>
                </div>

                {/* Dashboard Interactive Preview Mockup (Right 6 Cols) */}
                <div 
                  onClick={() => handleProtectedNav('dashboard')}
                  className="lg:col-span-6 relative cursor-pointer group"
                  title={isAuthenticated ? 'Open your dashboard' : 'Sign in to access your dashboard'}
                >
                  {/* Subtle Glow behind mockup */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-secondary-fixed-dim/50 to-primary-fixed/40 blur-2xl rounded-3xl -z-10 transform rotate-1 scale-95 group-hover:scale-100 transition-transform"></div>

                  {/* Main Dashboard Frame */}
                  <div className="w-full bg-surface-container-lowest rounded-3xl p-6 lg:p-7 shadow-[0_20px_60px_rgba(53,37,205,0.12)] border border-surface-container-high/60 group-hover:border-primary/30 transition-all">
                    {/* Mockup Topbar */}
                    <div className="flex items-center justify-between pb-5 border-b-0">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-surface-container-high flex items-center justify-center text-primary">
                          <span className="material-symbols-outlined text-[22px]">account_balance_wallet</span>
                        </div>
                        <div>
                          <div className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                            Total Net Worth
                          </div>
                          <div className="font-headline-sm text-headline-sm text-on-surface tracking-tight font-bold">
                            ₹84,250.00
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-primary font-label-sm text-label-sm">
                        <span className="material-symbols-outlined text-[14px]">trending_up</span>
                        <span>+14.8% mo</span>
                      </span>
                    </div>

                    {/* Inflow / Outflow Summary Pills */}
                    <div className="grid grid-cols-2 gap-3 my-4">
                      <div className="p-3.5 rounded-2xl bg-surface-container-low flex flex-col justify-between">
                        <span className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-[#16A34A]"></span> Inflow
                        </span>
                        <span className="font-mono-metric-md text-mono-metric-md text-on-surface font-semibold mt-1">
                          ₹1,18,500
                        </span>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-surface-container-low flex flex-col justify-between">
                        <span className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-secondary"></span> Outflow
                        </span>
                        <span className="font-mono-metric-md text-mono-metric-md text-on-surface font-semibold mt-1">
                          ₹34,250
                        </span>
                      </div>
                    </div>

                    {/* Mini Sparkline Visualization */}
                    <div className="p-4 rounded-2xl bg-surface-container mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-label-sm text-label-sm text-on-surface font-medium">
                          Monthly Cashflow Run-Rate
                        </span>
                        <span className="font-label-sm text-label-sm text-on-surface-variant">Last 30 Days</span>
                      </div>
                      <div className="w-full h-20">
                        <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 320 80">
                          <defs>
                            <linearGradient id="landingChartGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                              <stop offset="0%" stopColor="#3525cd" stopOpacity="0.25"></stop>
                              <stop offset="100%" stopColor="#3525cd" stopOpacity="0.0"></stop>
                            </linearGradient>
                          </defs>
                          <path d="M 0,65 Q 40,55 80,48 T 160,35 T 240,25 T 320,10 L 320,80 L 0,80 Z" fill="url(#landingChartGrad)"></path>
                          <path d="M 0,65 Q 40,55 80,48 T 160,35 T 240,25 T 320,10" fill="none" stroke="#3525cd" strokeWidth="2.5" strokeLinecap="round"></path>
                          <circle cx="240" cy="25" r="4" fill="#712ae2" className="animate-ping opacity-75"></circle>
                          <circle cx="240" cy="25" r="4.5" fill="#3525cd" stroke="#ffffff" strokeWidth="2"></circle>
                        </svg>
                      </div>
                    </div>

                    {/* Split: Donut & Recent Activity */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="p-3.5 rounded-2xl bg-surface-container-low flex flex-col justify-between">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-label-sm text-label-sm text-on-surface font-medium">Categories</span>
                          <span className="font-label-sm text-label-sm text-primary font-semibold">May 2025</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                            <svg className="w-14 h-14 transform -rotate-90" viewBox="0 0 36 36">
                              <circle cx="18" cy="18" fill="transparent" r="14" stroke="#e8e5ff" strokeWidth="4"></circle>
                              <circle cx="18" cy="18" fill="transparent" r="14" stroke="#3525cd" strokeDasharray="50 100" strokeWidth="4" strokeLinecap="round"></circle>
                              <circle cx="18" cy="18" fill="transparent" r="14" stroke="#712ae2" strokeDasharray="25 100" strokeDashoffset="-50" strokeWidth="4" strokeLinecap="round"></circle>
                            </svg>
                            <span className="absolute font-label-sm text-[10px] text-on-surface font-semibold">45%</span>
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-on-surface-variant font-label-sm text-label-sm">
                              <span className="w-2 h-2 rounded-full bg-primary"></span>
                              <span>Living & Food</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-on-surface-variant font-label-sm text-label-sm">
                              <span className="w-2 h-2 rounded-full bg-secondary"></span>
                              <span>Tech & Gear</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-surface-container-low flex flex-col justify-between space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-label-sm text-label-sm text-on-surface font-medium">Recent Activity</span>
                          <span className="font-label-sm text-label-sm text-on-surface-variant">Live</span>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-7 h-7 rounded-lg bg-surface-container flex items-center justify-center text-on-surface shrink-0">
                                <span className="material-symbols-outlined text-[16px]">devices</span>
                              </div>
                              <div className="min-w-0 truncate font-label-sm text-label-sm text-on-surface">Apple Store</div>
                            </div>
                            <span className="font-label-sm text-label-sm text-error font-medium shrink-0">-₹4,299</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-7 h-7 rounded-lg bg-surface-container flex items-center justify-center text-on-surface shrink-0">
                                <span className="material-symbols-outlined text-[16px]">shopping_cart</span>
                              </div>
                              <div className="min-w-0 truncate font-label-sm text-label-sm text-on-surface">Whole Foods</div>
                            </div>
                            <span className="font-label-sm text-label-sm text-error font-medium shrink-0">-₹1,850</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Overlapping Floating Pill Card */}
                  <div className="absolute -bottom-6 -left-6 bg-surface-container-lowest p-3.5 rounded-2xl shadow-[0_12px_32px_rgba(49,46,129,0.12)] border border-surface-container-high/60 hidden sm:flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined text-[20px]">savings</span>
                    </div>
                    <div>
                      <div className="font-label-sm text-label-sm text-on-surface-variant">Auto-Save Milestone</div>
                      <div className="font-title-md text-title-md text-on-surface font-bold">₹12,400 allocated</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* PARTNERS / TICKER MARQUEE */}
          <section className="py-10 bg-surface-container-low/60 w-full overflow-hidden border-y border-surface-container-high/50">
            <div className="max-w-7xl mx-auto px-6 lg:px-12 flex flex-col md:flex-row items-center justify-between gap-6">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                Instant sync support across leading institutions
              </span>
              <div className="flex flex-wrap items-center gap-8 md:gap-12 opacity-80">
                <span className="font-headline-sm text-headline-sm tracking-tight text-on-surface font-bold">HDFC Bank</span>
                <span className="font-headline-sm text-headline-sm tracking-tight text-on-surface font-bold">ICICI</span>
                <span className="font-headline-sm text-headline-sm tracking-tight text-on-surface font-bold">SBI</span>
                <span className="font-headline-sm text-headline-sm tracking-tight text-on-surface font-bold">Axis Bank</span>
                <span className="font-headline-sm text-headline-sm tracking-tight text-on-surface font-bold">Zerodha</span>
              </div>
            </div>
          </section>

          {/* FEATURE OVERVIEW SECTION */}
          <section className="py-24 max-w-7xl mx-auto px-6 lg:px-12 w-full" id="features">
            <div className="flex flex-col items-center text-center space-y-4 max-w-3xl mx-auto mb-16">
              <div className="px-3.5 py-1 rounded-full bg-surface-container text-primary font-label-sm text-label-sm uppercase tracking-widest font-semibold">
                Core Capabilities
              </div>
              <h2 className="font-headline-lg text-headline-lg text-on-surface tracking-tight font-bold">
                Intelligent Finance Built Around You
              </h2>
              <p className="font-body-lg text-body-lg text-on-surface-variant">
                Modern capital allocators require speed, context, and forward projection. SpendWise aggregates messy data into crisp, executable clarity.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Card 1 */}
              <div className="flex flex-col justify-between bg-surface-container-lowest p-8 rounded-3xl shadow-[0_10px_30px_rgba(49,46,129,0.05)] hover:shadow-[0_16px_40px_rgba(49,46,129,0.1)] transition-all border border-surface-container-high/50">
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-surface-container-high flex items-center justify-center text-primary mb-6">
                    <span className="material-symbols-outlined text-[28px]">receipt_long</span>
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-3">
                    Real-Time Expense Tracking
                  </h3>
                  <p className="font-body-md text-body-md text-on-surface-variant mb-6 leading-relaxed">
                    Every transaction is auto-categorized within milliseconds. Intelligent multi-currency normalization handles international flows effortlessly.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-surface-container space-y-3">
                  <div className="flex items-center justify-between font-label-sm text-label-sm">
                    <span className="text-on-surface-variant font-medium">Merchant Detection</span>
                    <span className="text-primary font-semibold">99.4% Match</span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-1 rounded-lg bg-surface-container-lowest text-on-surface font-label-sm text-label-sm shadow-sm flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary"></span> Uber Ride
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-surface-container-lowest text-on-surface font-label-sm text-label-sm shadow-sm flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span> AWS Cloud
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-surface-container-lowest text-on-surface font-label-sm text-label-sm shadow-sm flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]"></span> Stripe Payout
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 2 */}
              <div className="flex flex-col justify-between bg-surface-container-lowest p-8 rounded-3xl shadow-[0_10px_30px_rgba(49,46,129,0.05)] hover:shadow-[0_16px_40px_rgba(49,46,129,0.1)] transition-all border border-surface-container-high/50">
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-surface-container-high flex items-center justify-center text-primary mb-6">
                    <span className="material-symbols-outlined text-[28px]">query_stats</span>
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-3">
                    Predictive Cash Flow
                  </h3>
                  <p className="font-body-md text-body-md text-on-surface-variant mb-6 leading-relaxed">
                    Look up to 90 days into your fiscal future. Adaptive algorithmic models estimate recurring bills, burn rates, and surplus balance trajectories.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-surface-container space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label-sm text-label-sm text-on-surface font-medium">Safe-to-Spend Runway</span>
                    <span className="font-mono-metric-md text-mono-metric-md text-primary font-bold">42 Days</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                    <div className="w-3/4 h-full bg-gradient-to-r from-primary to-secondary rounded-full"></div>
                  </div>
                  <div className="flex justify-between font-label-sm text-label-sm text-on-surface-variant">
                    <span>Burn: ₹1,200/day</span>
                    <span>Optimal Zone</span>
                  </div>
                </div>
              </div>

              {/* Card 3 */}
              <div className="flex flex-col justify-between bg-surface-container-lowest p-8 rounded-3xl shadow-[0_10px_30px_rgba(49,46,129,0.05)] hover:shadow-[0_16px_40px_rgba(49,46,129,0.1)] transition-all border border-surface-container-high/50">
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-surface-container-high flex items-center justify-center text-primary mb-6">
                    <span className="material-symbols-outlined text-[28px]">flag</span>
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-3">
                    Smart Automated Savings
                  </h3>
                  <p className="font-body-md text-body-md text-on-surface-variant mb-6 leading-relaxed">
                    Automate goal allocations with fractional round-ups and milestone pacing. Set target dates and watch progress tick upward on autopilot.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-surface-container space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-label-sm text-label-sm text-on-surface font-medium">Emergency Fund</span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">₹1,50,000 / ₹2,00,000</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                    <div className="w-[75%] h-full bg-secondary rounded-full"></div>
                  </div>
                  <span className="font-label-sm text-label-sm text-primary font-medium block">
                    75% achieved • 3 months remaining
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* HOW IT WORKS SECTION */}
          <section className="py-24 bg-surface-container-low w-full border-y border-surface-container-high/50" id="how-it-works">
            <div className="max-w-7xl mx-auto px-6 lg:px-12">
              <div className="flex flex-col items-center text-center space-y-4 max-w-2xl mx-auto mb-16">
                <span className="px-3.5 py-1 rounded-full bg-surface-container text-primary font-label-sm text-label-sm uppercase tracking-widest font-semibold">
                  Seamless Onboarding
                </span>
                <h2 className="font-headline-lg text-headline-lg text-on-surface tracking-tight font-bold">
                  Three Steps to Financial Supremacy
                </h2>
                <p className="font-body-lg text-body-lg text-on-surface-variant">
                  Engineered for effortless setup. You remain in complete control while our system does the analytical heavy lifting.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
                <div className="flex flex-col bg-surface-container-lowest p-8 rounded-3xl shadow-sm border border-surface-container-high/50">
                  <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary font-title-md text-title-md flex items-center justify-center font-bold mb-6">
                    01
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-2">Connect Securely</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant mb-6">
                    Link your savings accounts, cards, and investment portfolios using end-to-end tokenized open banking protocols.
                  </p>
                  <div className="mt-auto pt-4 flex items-center gap-2 font-label-sm text-label-sm text-primary">
                    <span className="material-symbols-outlined text-[18px]">lock</span>
                    <span>Zero credentials stored</span>
                  </div>
                </div>

                <div className="flex flex-col bg-surface-container-lowest p-8 rounded-3xl shadow-sm border border-surface-container-high/50">
                  <div className="w-12 h-12 rounded-2xl bg-secondary text-on-secondary font-title-md text-title-md flex items-center justify-center font-bold mb-6">
                    02
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-2">Instant Intelligence</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant mb-6">
                    Our engine aggregates transactions, classifies recurring overhead, and uncovers unoptimized spending leaks.
                  </p>
                  <div className="mt-auto pt-4 flex items-center gap-2 font-label-sm text-label-sm text-secondary">
                    <span className="material-symbols-outlined text-[18px]">bolt</span>
                    <span>Instant categorical analysis</span>
                  </div>
                </div>

                <div className="flex flex-col bg-surface-container-lowest p-8 rounded-3xl shadow-sm border border-surface-container-high/50">
                  <div className="w-12 h-12 rounded-2xl bg-primary-container text-on-primary font-title-md text-title-md flex items-center justify-center font-bold mb-6">
                    03
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-2">Scale Your Net Worth</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant mb-6">
                    Follow customized weekly actionable savings plans and watch your wealth compound toward your life goals.
                  </p>
                  <div className="mt-auto pt-4 flex items-center gap-2 font-label-sm text-label-sm text-primary-container">
                    <span className="material-symbols-outlined text-[18px]">trending_up</span>
                    <span>Predictable compounding</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SAVINGS & ANALYTICS SHOWCASE */}
          <section className="py-24 max-w-7xl mx-auto px-6 lg:px-12 w-full" id="analytics-preview">
            <div className="bg-surface-container-lowest rounded-3xl p-8 lg:p-14 shadow-[0_20px_50px_rgba(49,46,129,0.07)] border border-surface-container-high/50">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                <div className="lg:col-span-5 space-y-6">
                  <div className="px-3 py-1 rounded-full bg-surface-container text-primary font-label-sm text-label-sm inline-block font-semibold">
                    Visual Wealth Telemetry
                  </div>
                  <h2 className="font-headline-lg text-headline-lg text-on-surface tracking-tight font-bold">
                    Watch Your Aspirations Materialize in Real-Time
                  </h2>
                  <p className="font-body-lg text-body-lg text-on-surface-variant leading-relaxed">
                    Eliminate mental math. SpendWise tracks multiple goal targets simultaneously, giving you a crystal-clear visual forecast of when you'll reach each milestone.
                  </p>
                  <div className="space-y-4 pt-2">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-primary shrink-0 mt-0.5">
                        <span className="material-symbols-outlined text-[18px]">verified</span>
                      </div>
                      <div>
                        <span className="font-title-md text-title-md text-on-surface block font-semibold">
                          Automated Milestone Buffering
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          Surplus balance automatically diverts to high-priority goals.
                        </span>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-primary shrink-0 mt-0.5">
                        <span className="material-symbols-outlined text-[18px]">notifications_active</span>
                      </div>
                      <div>
                        <span className="font-title-md text-title-md text-on-surface block font-semibold">
                          Dynamic Drift Warnings
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          Receive proactive notifications if unexpected expenses threaten your target date.
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Side: Live Comparative Goal Card */}
                <div className="lg:col-span-7 bg-surface-container-low p-6 lg:p-8 rounded-3xl space-y-6">
                  <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-surface-container-high text-primary flex items-center justify-center">
                          <span className="material-symbols-outlined text-[24px]">laptop_mac</span>
                        </div>
                        <div>
                          <h4 className="font-title-md text-title-md text-on-surface font-bold">
                            New Laptop Pro M-Series
                          </h4>
                          <span className="font-body-sm text-body-sm text-on-surface-variant">
                            Target Date: July 15, 2025
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-headline-sm text-headline-sm text-primary font-bold">68%</span>
                        <span className="block font-label-sm text-label-sm text-on-surface-variant">Completed</span>
                      </div>
                    </div>
                    <div className="w-full h-3 rounded-full bg-surface-container overflow-hidden mb-3">
                      <div className="w-[68%] h-full bg-gradient-to-r from-primary to-secondary rounded-full"></div>
                    </div>
                    <div className="flex justify-between font-label-sm text-label-sm text-on-surface">
                      <span>Saved: ₹1,02,000</span>
                      <span className="text-on-surface-variant">Goal: ₹1,50,000</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-title-md text-title-md text-on-surface font-semibold">Kyoto Vacation</span>
                        <span className="font-label-sm text-label-sm text-secondary font-bold">84%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden mb-2">
                        <div className="w-[84%] h-full bg-secondary rounded-full"></div>
                      </div>
                      <div className="flex justify-between font-label-sm text-label-sm text-on-surface-variant">
                        <span>₹2,10,000</span>
                        <span>₹2,50,000</span>
                      </div>
                    </div>
                    <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-title-md text-title-md text-on-surface font-semibold">Annual Tax Reserve</span>
                        <span className="font-label-sm text-label-sm text-primary font-bold">92%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden mb-2">
                        <div className="w-[92%] h-full bg-primary rounded-full"></div>
                      </div>
                      <div className="flex justify-between font-label-sm text-label-sm text-on-surface-variant">
                        <span>₹4,60,000</span>
                        <span>₹5,00,000</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECURITY & PRIVACY SECTION */}
          <section className="py-20 bg-surface-container-low/50 w-full border-t border-surface-container-high/50">
            <div className="max-w-7xl mx-auto px-6 lg:px-12">
              <div className="flex flex-col items-center text-center space-y-4 max-w-2xl mx-auto mb-16">
                <span className="px-3.5 py-1 rounded-full bg-surface-container text-primary font-label-sm text-label-sm uppercase tracking-widest font-semibold">
                  Institutional Security
                </span>
                <h2 className="font-headline-lg text-headline-lg text-on-surface tracking-tight font-bold">
                  Private by Architecture, Secure by Default
                </h2>
                <p className="font-body-lg text-body-lg text-on-surface-variant">
                  Your capital telemetry belongs to you alone. We implement cryptographic isolation at every tier of our data pipeline.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="bg-surface-container-lowest p-8 rounded-3xl shadow-sm flex flex-col items-start space-y-4 border border-surface-container-high/50">
                  <div className="w-12 h-12 rounded-2xl bg-surface-container-high text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[24px]">key</span>
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">End-to-End Encryption</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                    All stored financial logs and personal identities are sealed with AES-256 GCM encryption. Your data is incomprehensible to external parties.
                  </p>
                </div>
                <div className="bg-surface-container-lowest p-8 rounded-3xl shadow-sm flex flex-col items-start space-y-4 border border-surface-container-high/50">
                  <div className="w-12 h-12 rounded-2xl bg-surface-container-high text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[24px]">security</span>
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">Multi-Factor Hardware Auth</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                    Enforce biometrics, FIDO2 WebAuthn keys, or standard TOTP app synchronizations to defend every administrative action.
                  </p>
                </div>
                <div className="bg-surface-container-lowest p-8 rounded-3xl shadow-sm flex flex-col items-start space-y-4 border border-surface-container-high/50">
                  <div className="w-12 h-12 rounded-2xl bg-surface-container-high text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[24px]">visibility_off</span>
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">Zero Data Commercialization</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                    We do not sell transaction feeds to lenders, data brokers, or advertisement networks. We make money through transparent subscriptions.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* FINAL HIGH-IMPACT CTA BANNER */}
          <section className="py-20 max-w-7xl mx-auto px-6 lg:px-12 w-full">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary-container to-secondary p-10 lg:p-16 text-on-primary shadow-[0_24px_60px_rgba(53,37,205,0.3)]">
              <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 bg-secondary-container/40 rounded-full blur-3xl"></div>
              <div className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 bg-primary-fixed-dim/30 rounded-full blur-3xl"></div>
              <div className="relative z-10 max-w-2xl mx-auto text-center space-y-6">
                <h2 className="font-display-hero text-display-hero text-on-primary tracking-tight font-bold">
                  Start Your Financial Journey Today
                </h2>
                <p className="font-body-lg text-body-lg text-on-primary-container max-w-xl mx-auto leading-relaxed">
                  Join thousands of mindful accumulators taking charge of their capital. Get immediate setup with zero credit card required.
                </p>

                {/* Newsletter / Email capture CTA */}
                <form onSubmit={handleEmailSubmit} className="flex flex-col sm:flex-row items-center gap-3 pt-4 max-w-md mx-auto">
                  <div className="relative w-full">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
                      mail
                    </span>
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="Enter your email address"
                      required
                      className="w-full h-12 pl-12 pr-4 rounded-xl bg-surface-container-lowest text-on-surface font-body-md text-body-md outline-none focus:ring-2 focus:ring-surface-container-high transition-all shadow-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-7 h-12 shrink-0 rounded-xl bg-surface-container-lowest text-primary hover:bg-surface-container-high font-label-md text-label-md font-semibold transition-all shadow-md active:scale-95"
                  >
                    Get Started
                  </button>
                </form>

                <p className="font-label-sm text-label-sm text-on-primary-container pt-2">
                  Free 14-day access • No credit card needed • Cancel anytime
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="w-full bg-surface-container-low mt-20 border-t border-surface-container-high/60">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-16">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-10">
            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center text-white">
                  <span className="material-symbols-outlined text-[16px]">account_balance_wallet</span>
                </div>
                <span className="font-title-md text-title-md text-on-surface font-bold">SpendWise</span>
              </div>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-sm">
                High-tier modern financial intelligence, automated tracking, and precision cashflow analytics engineered for modern allocators.
              </p>
              <div className="pt-2 text-on-surface-variant flex gap-4 text-xs">
                <span className="font-label-sm text-label-sm">RBI Regulatory Aware</span>
                <span className="font-label-sm text-label-sm">•</span>
                <span className="font-label-sm text-label-sm">256-Bit TLS Bank Grade</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="font-label-md text-label-md text-on-surface font-semibold">Product</div>
              <ul className="space-y-2.5 font-body-sm text-body-sm text-on-surface-variant">
                <li><button onClick={() => handleProtectedNav('dashboard')} className="hover:text-primary transition-colors">Smart Categorization</button></li>
                <li><button onClick={() => handleProtectedNav('analytics')} className="hover:text-primary transition-colors">Predictive Cashflow</button></li>
                <li><button onClick={() => handleProtectedNav('savings-goals')} className="hover:text-primary transition-colors">Target Milestones</button></li>
                <li><button onClick={() => handleProtectedNav('recurring')} className="hover:text-primary transition-colors">Recurring Rules</button></li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-label-md text-label-md text-on-surface font-semibold">Platform</div>
              <ul className="space-y-2.5 font-body-sm text-body-sm text-on-surface-variant">
                <li><button onClick={() => scrollToSection('how-it-works')} className="hover:text-primary transition-colors">Integrations</button></li>
                <li><button onClick={() => scrollToSection('features')} className="hover:text-primary transition-colors">Security Architecture</button></li>
                <li><button onClick={() => addToast('API documentation is available on the Enterprise tier', 'info')} className="hover:text-primary transition-colors">API Documentation</button></li>
                <li><span className="text-emerald-600 flex items-center gap-1 font-medium"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> 99.99% Systems Normal</span></li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-label-md text-label-md text-on-surface font-semibold">Compliance & Legal</div>
              <ul className="space-y-2.5 font-body-sm text-body-sm text-on-surface-variant">
                <li><span className="hover:text-on-surface transition-colors cursor-pointer">Privacy Policy</span></li>
                <li><span className="hover:text-on-surface transition-colors cursor-pointer">Terms of Service</span></li>
                <li><span className="hover:text-on-surface transition-colors cursor-pointer">Data Retention Policy</span></li>
                <li><span className="hover:text-on-surface transition-colors cursor-pointer">SOC2 Type II Report</span></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 font-body-sm text-body-sm text-on-surface-variant border-t border-surface-container-high/60">
            <p>© 2025 SpendWise Technologies Ltd. All rights reserved.</p>
            <div className="flex items-center gap-6">
              <span className="hover:text-on-surface transition-colors cursor-pointer">LinkedIn</span>
              <span className="hover:text-on-surface transition-colors cursor-pointer">GitHub</span>
              <span className="hover:text-on-surface transition-colors cursor-pointer">X Corp</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
