import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, RefObject } from 'react';
import {
  SearchCheck,
  Upload,
  Trash2,
  Sun,
  Moon,
  AlertCircle,
  Loader2,
  History,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { SAMPLE_NEWS_ITEMS } from '../data/samples';
import type { AnalysisResult, SampleNewsItem, VerdictType } from '../types';
import { AnalysisDashboard } from './AnalysisDashboard';

const HISTORY_STORAGE_KEY = 'truthscan_history_v1';
const MAX_HISTORY_ITEMS = 12;

interface AnalyzerWorkbenchProps {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  isDark: boolean;
  onToggleTheme: () => void;
}

const LOADING_STEPS = [
  'Parsing headline and isolating verifiable claims…',
  'Cross-checking available web sources and records…',
  'Evaluating linguistic patterns and preparing report…',
];

function formatCompactDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function getVerdictMeta(verdict: VerdictType) {
  switch (verdict) {
    case 'LIKELY_REAL':
      return {
        label: 'LIKELY REAL',
        colorClass: 'text-emerald-700 dark:text-emerald-400',
        Icon: CheckCircle2,
      };
    case 'LIKELY_FAKE':
      return {
        label: 'LIKELY FAKE',
        colorClass: 'text-rose-700 dark:text-rose-400',
        Icon: XCircle,
      };
    default:
      return {
        label: 'UNVERIFIED',
        colorClass: 'text-amber-700 dark:text-amber-400',
        Icon: AlertTriangle,
      };
  }
}

export function AnalyzerWorkbench({
  textareaRef,
  isDark,
  onToggleTheme,
}: AnalyzerWorkbenchProps) {
  const [inputText, setInputText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [history, setHistory] = useState<AnalysisResult[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.aiConfigured === 'boolean') {
          setAiConfigured(data.aiConfigured);
        }
      })
      .catch(() => {
        if (active) setAiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isAnalyzing) {
      setLoadingStepIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setLoadingStepIdx((prev) => (prev + 1) % LOADING_STEPS.length);
    }, 1800);
    return () => clearInterval(timer);
  }, [isAnalyzing]);

  const persistHistory = (nextHistory: AnalysisResult[]) => {
    setHistory(nextHistory);
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(nextHistory));
    } catch {
      // Ignore storage quota errors cleanly
    }
  };

  const addHistoryEntry = (entry: AnalysisResult) => {
    const filtered = history.filter((item) => item.id !== entry.id);
    const updated = [entry, ...filtered].slice(0, MAX_HISTORY_ITEMS);
    persistHistory(updated);
  };

  const handleAnalyze = async () => {
    const trimmed = inputText.trim();
    setErrorMsg(null);
    setStatusNotice(null);

    if (!trimmed) {
      setErrorMsg('Please paste a news article, headline, or social media post before analyzing.');
      textareaRef.current?.focus();
      return;
    }

    if (trimmed.length < 15) {
      setErrorMsg('Please enter at least 15 characters so TruthScan can extract verifiable claims.');
      textareaRef.current?.focus();
      return;
    }

    if (trimmed.length > 15000) {
      setErrorMsg('Submitted text exceeds 15,000 characters. Please shorten the excerpt and try again.');
      return;
    }

    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data?.demoMode) {
          setAiConfigured(false);
        }
        setErrorMsg(data?.message || 'Unable to complete verification. Please try again.');
        return;
      }

      const verifiedResult = data as AnalysisResult;
      setResult(verifiedResult);
      addHistoryEntry(verifiedResult);
    } catch {
      setErrorMsg('Network error while contacting the verification server. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSelectSample = (sample: SampleNewsItem) => {
    setErrorMsg(null);
    setInputText(sample.text);

    if (aiConfigured === false) {
      const demoResult: AnalysisResult = {
        id: `demo_${sample.id}_${Date.now()}`,
        analyzedAt: new Date().toISOString(),
        inputText: sample.text,
        ...sample.demoReport,
        isDemoSample: true,
      };
      setResult(demoResult);
      setStatusNotice(
        `Loaded "${sample.label}" in Demo Mode with its pre-verified Sample Reference Report.`
      );
    } else {
      setResult(null);
      setStatusNotice(`Sample "${sample.label}" loaded. Click Analyze News to run live AI verification.`);
      textareaRef.current?.focus();
    }
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setStatusNotice(null);

    if (file.size > 200 * 1024) {
      setErrorMsg('Uploaded file exceeds 200 KB. Please upload a concise plain-text article (.txt).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result.trim() : '';
      if (!content) {
        setErrorMsg('The selected file appears to be empty.');
        return;
      }
      setInputText(content.slice(0, 15000));
      setResult(null);
      setStatusNotice(`Loaded text from "${file.name}". Click Analyze News to verify.`);
    };
    reader.onerror = () => {
      setErrorMsg('Could not read the selected file. Please ensure it is a valid UTF-8 text file.');
    };
    reader.readAsText(file);
  };

  const handleClear = () => {
    setInputText('');
    setResult(null);
    setErrorMsg(null);
    setStatusNotice(null);
    textareaRef.current?.focus();
  };

  const handleDeleteHistoryItem = (id: string) => {
    persistHistory(history.filter((item) => item.id !== id));
    if (result?.id === id) {
      setResult(null);
    }
  };

  const handleClearHistory = () => {
    persistHistory([]);
  };

  const wordCount = inputText.trim() ? inputText.trim().split(/\s+/).length : 0;

  return (
    <section id="detect" className="py-14 lg:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Heading & Workspace Theme Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
              News Verification Workbench
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-1">
              Paste an article, headline, or social media post, or upload a text file to run AI claim analysis.
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1224] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                <span>Dark Mode</span>
              </>
            )}
          </button>
        </div>

        {/* Clear Demo Mode Banner when no GEMINI_API_KEY is configured */}
        {aiConfigured === false && (
          <div
            role="status"
            className="mb-6 rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-4 flex items-start gap-3"
          >
            <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs sm:text-sm text-amber-900 dark:text-amber-200 space-y-1">
              <p className="font-semibold">Demo Mode Active — Backend AI API Key Not Configured</p>
              <p className="text-amber-800 dark:text-amber-300/90 leading-relaxed">
                No <code className="font-mono text-xs px-1 py-0.5 rounded bg-amber-500/15">GEMINI_API_KEY</code> was
                detected on the server. TruthScan will never fabricate live AI scores; select any{' '}
                <strong>Sample News Demonstration</strong> below to inspect curated reference reports, or
                configure your server environment key for live verification.
              </p>
            </div>
          </div>
        )}

        {/* Main Input Card */}
        <div className="glass-surface rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg shadow-slate-900/5 dark:shadow-black/30 p-5 sm:p-7">
          {/* Sample Demonstrations & File Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 mb-5 border-b border-slate-200/80 dark:border-slate-800/80">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
                Try a sample:
              </span>
              {SAMPLE_NEWS_ITEMS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleSelectSample(sample)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700/90 bg-slate-50 dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 hover:border-blue-500/60 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.csv,text/plain"
                onChange={handleFileUpload}
                className="sr-only"
                aria-label="Upload text file"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Upload .txt File</span>
              </button>

              <button
                type="button"
                onClick={handleClear}
                disabled={!inputText && !result && !errorMsg}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear Text</span>
              </button>
            </div>
          </div>

          {/* Textarea */}
          <label htmlFor="news-input" className="sr-only">
            News article, headline, or social media post
          </label>
          <textarea
            id="news-input"
            ref={textareaRef}
            rows={7}
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Paste a news article, headline, or social media post here to check factual claims, misleading phrasing, and corroborating sources…"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#060B18] p-4 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all resize-y"
          />

          {/* Bottom Action Bar */}
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              <span>{wordCount} words</span>
              <span aria-hidden="true">·</span>
              <span>{inputText.length.toLocaleString()} / 15,000 chars</span>
            </div>

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3 text-sm sm:text-base font-semibold text-white rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:via-indigo-500 hover:to-purple-500 shadow-lg shadow-blue-600/25 dark:shadow-blue-500/20 disabled:opacity-70 disabled:cursor-wait transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Analyzing News…</span>
                </>
              ) : (
                <>
                  <SearchCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Analyze News</span>
                </>
              )}
            </button>
          </div>

          {/* Inline Error or Status Notice */}
          {errorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-500/35 bg-rose-50 dark:bg-rose-950/30 p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-rose-800 dark:text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {statusNotice && !errorMsg && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-blue-500/30 bg-blue-50/70 dark:bg-blue-950/25 p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-blue-900 dark:text-blue-200"
            >
              <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{statusNotice}</span>
            </div>
          )}

          {/* Multi-stage Loading Animation */}
          {isAnalyzing && (
            <div className="mt-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#060B18]/80 p-5">
              <div className="flex items-center gap-3 mb-3">
                <Loader2 className="w-5 h-5 text-blue-600 dark:text-blue-400 animate-spin shrink-0" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {LOADING_STEPS[loadingStepIdx]}
                </p>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600 transition-all duration-500"
                  style={{ width: `${((loadingStepIdx + 1) / LOADING_STEPS.length) * 85}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Analysis Results Dashboard */}
        {result && !isAnalyzing && (
          <AnalysisDashboard
            result={result}
            onReset={() => {
              setResult(null);
              textareaRef.current?.focus();
            }}
          />
        )}

        {/* Recent Analysis History (localStorage) */}
        <div className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1224] p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2.5">
              <History className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                Recent Analysis History
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                ({history.length})
              </span>
            </div>

            {history.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                className="text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Clear History
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              No saved verifications yet. Completed analyses are stored locally in your browser so you
              can revisit reports anytime.
            </p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {history.map((item) => {
                const meta = getVerdictMeta(item.verdict);
                const ItemIcon = meta.Icon;
                const isSelected = result?.id === item.id;
                return (
                  <li
                    key={item.id}
                    className={`py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-4 ${
                      isSelected ? 'opacity-100' : 'opacity-90 hover:opacity-100'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setInputText(item.inputText);
                        setResult(item);
                        setErrorMsg(null);
                      }}
                      className="min-w-0 flex-1 text-left group cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs mb-1">
                        <span className={`inline-flex items-center gap-1 font-semibold ${meta.colorClass}`}>
                          <ItemIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          {meta.label}
                        </span>
                        <span aria-hidden="true" className="text-slate-400">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {item.confidenceScore}% confidence
                        </span>
                        <span aria-hidden="true" className="text-slate-400">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {formatCompactDate(item.analyzedAt)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
                        {item.inputText}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteHistoryItem(item.id)}
                      aria-label="Remove history entry"
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
