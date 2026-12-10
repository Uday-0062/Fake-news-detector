import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  FileText,
  ScanSearch,
  ClipboardCheck,
  ShieldCheck,
  Mail,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sun,
  Moon,
} from 'lucide-react';

interface InfoSectionsProps {
  isDark: boolean;
  onToggleTheme: () => void;
}

const STEPS = [
  {
    number: '01',
    title: 'Paste your news or headline',
    description:
      'Enter an entire article, breaking social media claim, or upload a plain-text file directly into the verification workbench.',
    Icon: FileText,
  },
  {
    number: '02',
    title: 'AI analyzes claims and checks available evidence',
    description:
      'TruthScan isolates factual assertions, detects manipulative urgency or sensational phrasing, and cross-checks live web search results.',
    Icon: ScanSearch,
  },
  {
    number: '03',
    title: 'Get your news verification report',
    description:
      'Review an evidence-backed verdict (Likely Real, Likely Fake, or Unverified), confidence score, highlighted phrases, and source links.',
    Icon: ClipboardCheck,
  },
];

export function InfoSections({ isDark, onToggleTheme }: InfoSectionsProps) {
  const [imgError, setImgError] = useState(false);

  // Contact form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [ticketConfirmation, setTicketConfirmation] = useState<string | null>(null);

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setTicketConfirmation(null);

    if (name.trim().length < 2) {
      setFormError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setFormError('Please write a message of at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data?.message || 'Unable to submit message.');
        return;
      }
      setTicketConfirmation(
        `Message received (Reference ${data.ticketId}). Thank you for reaching out to the TruthScan team.`
      );
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setFormError('Network error while submitting your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* How It Works */}
      <section
        id="how-it-works"
        className="py-16 lg:py-20 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-100/60 dark:bg-[#080F20]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
              How It Works
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2">
              Three transparent stages designed to separate verifiable journalism from viral fabrication.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((step) => {
              const StepIcon = step.Icon;
              return (
                <div
                  key={step.number}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1224] p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <span className="font-mono text-sm font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                        {step.number}.
                      </span>
                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-blue-600/10 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400">
                        <StepIcon className="w-5 h-5" aria-hidden="true" />
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-950 dark:text-white mb-2">
                      {step.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* About Us */}
      <section
        id="about"
        className="py-16 lg:py-20 border-t border-slate-200/80 dark:border-slate-800/80"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex">
              <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 aspect-[16/9] lg:aspect-auto lg:h-full min-h-[260px]">
                {!imgError ? (
                  <img
                    src="/src/assets/images/about_verification_engine_1794720168127.jpg"
                    alt="Interconnected optical verification lenses representing multi-source fact checking"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#0A132C] to-[#171A3E] text-slate-200">
                    <ShieldCheck className="w-12 h-12 text-blue-400 mb-3" aria-hidden="true" />
                    <p className="text-sm font-medium">Grounded Fact-Checking Architecture</p>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
                About TruthScan
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                TruthScan was created to give everyday readers, journalists, and researchers a calm,
                methodical workspace for evaluating breaking claims before sharing them.
              </p>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 pt-2">
                <div className="py-3.5 first:pt-0">
                  <h3 className="text-sm font-semibold text-slate-950 dark:text-white mb-1">
                    Evidence Before Certainty
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    When reliable public sources do not exist to confirm or refute a claim, TruthScan
                    explicitly marks the story as Unverified rather than guessing.
                  </p>
                </div>

                <div className="py-3.5">
                  <h3 className="text-sm font-semibold text-slate-950 dark:text-white mb-1">
                    Predictions vs. Verified Facts
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Every report separates AI linguistic analysis (such as urgency bait or unattributed
                    claims) from verifiable citations retrieved through web search grounding.
                  </p>
                </div>

                <div className="py-3.5 last:pb-0">
                  <h3 className="text-sm font-semibold text-slate-950 dark:text-white mb-1">
                    Private Browser History
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Your verification history stays in your browser&apos;s local storage, and API keys
                    remain protected exclusively inside server-side environment variables.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Us */}
      <section
        id="contact"
        className="py-16 lg:py-20 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-100/60 dark:bg-[#080F20]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-blue-600/10 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400">
                <Mail className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
                Contact Us
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                Have feedback on a verification report, partnership inquiry for a newsroom, or media
                literacy question? Send our team a note directly.
              </p>
              <div className="pt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400 space-y-1.5">
                <p>
                  <span className="font-semibold text-slate-900 dark:text-slate-200">Editorial Desk:</span>{' '}
                  verify@truthscan.org
                </p>
                <p>
                  <span className="font-semibold text-slate-900 dark:text-slate-200">Response Window:</span>{' '}
                  Within 1–2 business days
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleContactSubmit}
                noValidate
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1224] p-6 sm:p-7 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060B18] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@newsroom.org"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060B18] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Subject (Optional)
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Newsroom collaboration or report feedback"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060B18] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us how we can help…"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060B18] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 resize-y"
                  />
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-500/35 bg-rose-50 dark:bg-rose-950/30 p-3 flex items-center gap-2 text-xs sm:text-sm text-rose-800 dark:text-rose-200"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                )}

                {ticketConfirmation && (
                  <div
                    role="status"
                    className="rounded-xl border border-emerald-500/35 bg-emerald-50 dark:bg-emerald-950/30 p-3 flex items-center gap-2 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>{ticketConfirmation}</span>
                  </div>
                )}

                <div className="pt-1 flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Sending…</span>
                      </>
                    ) : (
                      <span>Send Message</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-slate-900 dark:text-white">TruthScan</span>
            <span aria-hidden="true">·</span>
            <span>AI-assisted news verification</span>
            <span aria-hidden="true">·</span>
            <span>Always confirm critical claims with primary sources.</span>
          </div>

          <div className="flex items-center gap-5 shrink-0">
            <a href="#home" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Home
            </a>
            <a href="#detect" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Detect News
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              How It Works
            </a>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
