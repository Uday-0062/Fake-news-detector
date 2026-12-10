import { useState } from 'react';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { motion } from 'motion/react';

interface HeroSectionProps {
  onStartVerification: () => void;
}

export function HeroSection({ onStartVerification }: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="home"
      className="relative overflow-hidden pt-12 pb-14 lg:pt-16 lg:pb-20 border-b border-slate-200/70 dark:border-slate-800/70"
    >
      {/* Subtle ambient background glow in dark mode */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[360px] rounded-full bg-gradient-to-r from-blue-600/10 via-indigo-600/10 to-purple-600/10 blur-3xl dark:from-blue-500/15 dark:via-indigo-500/15 dark:to-purple-500/15"
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Column: Core Proposition */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex flex-col justify-center"
          >
            <p className="text-sm font-medium text-blue-600 dark:text-blue-400 tracking-wide mb-4">
              Fact-Checking &amp; Claim Verification Platform
            </p>

            <h1
              className="font-bold tracking-tight text-slate-950 dark:text-white leading-[1.08] mb-5"
              style={{
                fontSize: 'clamp(2.25rem, 4vw, 3.65rem)',
                textWrap: 'balance',
              }}
            >
              Don&apos;t Believe Everything You Read.{' '}
              <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 dark:from-blue-400 dark:via-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
                Verify It!
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mb-8">
              AI-powered news verification to help you separate facts from misinformation. Paste an
              article, headline, or social post to inspect claims against live web evidence.
            </p>

            <div className="flex flex-wrap items-center gap-4 mb-8">
              <button
                type="button"
                onClick={onStartVerification}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm sm:text-base font-semibold text-white rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:via-indigo-500 hover:to-purple-500 shadow-lg shadow-blue-600/25 dark:shadow-blue-500/20 transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
              >
                <span>Start Verification</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center px-5 py-3.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0"
              >
                How It Works
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              <span>Claim Extraction</span>
              <span aria-hidden="true">·</span>
              <span>Live Search Grounding</span>
              <span aria-hidden="true">·</span>
              <span>Linguistic Signal Highlighting</span>
              <span aria-hidden="true">·</span>
              <span>Transparent Source Citations</span>
            </div>
          </motion.div>

          {/* Right Column: Editorial Fact-Checking Illustration */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex"
          >
            <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 shadow-xl shadow-slate-900/10 dark:shadow-black/40 aspect-[4/3] lg:aspect-auto lg:h-full min-h-[260px]">
              {!imgError ? (
                <img
                  src="/src/assets/images/hero_factcheck_illustration_1794720167206.jpg"
                  alt="Optical verification prism refracting digital news signals for claim validation"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#0A132C] via-[#101C3D] to-[#1A1642] text-slate-200">
                  <ShieldAlert className="w-12 h-12 text-blue-400 mb-3" aria-hidden="true" />
                  <p className="text-sm font-medium">TruthScan Verification Engine</p>
                </div>
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060B18]/70 via-transparent to-transparent"
              />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-slate-200">
                <span className="font-medium">Evidence-First Analysis</span>
                <span className="font-mono text-blue-300 tabular-nums">Real · Fake · Unverified</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
