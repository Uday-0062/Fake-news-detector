import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Copy,
  Check,
  ExternalLink,
  RotateCcw,
  Info,
  ShieldAlert,
  BookOpenCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { AnalysisResult, ClaimStatus, SuspiciousPhrase, VerdictType } from '../types';

interface AnalysisDashboardProps {
  result: AnalysisResult;
  onReset: () => void;
}

const VERDICT_CONFIG: Record<
  VerdictType,
  {
    label: string;
    subtitle: string;
    containerClass: string;
    textClass: string;
    barClass: string;
    Icon: typeof CheckCircle2;
  }
> = {
  LIKELY_REAL: {
    label: 'LIKELY REAL',
    subtitle: 'Information supported by credible evidence.',
    containerClass:
      'border-emerald-500/35 bg-emerald-50/80 dark:bg-emerald-950/30 dark:border-emerald-500/30',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    barClass: 'from-emerald-500 to-teal-500',
    Icon: CheckCircle2,
  },
  LIKELY_FAKE: {
    label: 'LIKELY FAKE',
    subtitle: 'Information contradicted by credible evidence.',
    containerClass:
      'border-rose-500/35 bg-rose-50/80 dark:bg-rose-950/30 dark:border-rose-500/30',
    textClass: 'text-rose-700 dark:text-rose-400',
    barClass: 'from-rose-500 to-red-600',
    Icon: XCircle,
  },
  UNVERIFIED: {
    label: 'UNVERIFIED',
    subtitle: 'Not enough reliable evidence to determine authenticity.',
    containerClass:
      'border-amber-500/35 bg-amber-50/80 dark:bg-amber-950/25 dark:border-amber-500/30',
    textClass: 'text-amber-700 dark:text-amber-400',
    barClass: 'from-amber-500 to-orange-500',
    Icon: AlertTriangle,
  },
};

const CLAIM_STATUS_CONFIG: Record<
  ClaimStatus,
  { label: string; textClass: string; Icon: typeof CheckCircle2 }
> = {
  SUPPORTED: {
    label: 'Supported',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
  CONTRADICTED: {
    label: 'Contradicted',
    textClass: 'text-rose-700 dark:text-rose-400',
    Icon: XCircle,
  },
  UNVERIFIED: {
    label: 'Unverified',
    textClass: 'text-amber-700 dark:text-amber-400',
    Icon: AlertTriangle,
  },
};

interface TextSegment {
  text: string;
  match?: SuspiciousPhrase;
}

function buildHighlightedSegments(text: string, phrases: SuspiciousPhrase[]): TextSegment[] {
  if (!phrases.length) {
    return [{ text }];
  }

  // Sort longest phrases first so longer matches take precedence
  const sorted = [...phrases]
    .filter((p) => p.phrase.trim().length > 0)
    .sort((a, b) => b.phrase.length - a.phrase.length);

  interface MatchSpan {
    start: number;
    end: number;
    phraseObj: SuspiciousPhrase;
  }

  const spans: MatchSpan[] = [];
  for (const phraseObj of sorted) {
    let searchFrom = 0;
    while (searchFrom < text.length) {
      const idx = text.indexOf(phraseObj.phrase, searchFrom);
      if (idx === -1) break;
      const end = idx + phraseObj.phrase.length;
      const overlaps = spans.some((s) => !(end <= s.start || idx >= s.end));
      if (!overlaps) {
        spans.push({ start: idx, end, phraseObj });
      }
      searchFrom = end;
    }
  }

  if (!spans.length) {
    return [{ text }];
  }

  spans.sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const span of spans) {
    if (span.start > cursor) {
      segments.push({ text: text.slice(cursor, span.start) });
    }
    segments.push({
      text: text.slice(span.start, span.end),
      match: span.phraseObj,
    });
    cursor = span.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor) });
  }

  return segments;
}

export function AnalysisDashboard({ result, onReset }: AnalysisDashboardProps) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const [copied, setCopied] = useState(false);

  const verdictStyle = VERDICT_CONFIG[result.verdict];
  const VerdictIcon = verdictStyle.Icon;

  useEffect(() => {
    const target = result.confidenceScore;
    let frameId = 0;
    const duration = 650;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(target * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [result.id, result.confidenceScore]);

  const highlightedSegments = useMemo(
    () => buildHighlightedSegments(result.inputText, result.suspiciousPhrases),
    [result.inputText, result.suspiciousPhrases]
  );

  const handleCopyReport = async () => {
    const claimsText = result.claims
      .map((c, idx) => `${idx + 1}. [${c.status}] ${c.statement} — ${c.rationale}`)
      .join('\n');
    const sourcesText =
      result.sources.length > 0
        ? result.sources.map((s) => `- ${s.title} (${s.url})`).join('\n')
        : 'No direct corroborating URLs returned.';

    const reportText = [
      `TruthScan Verification Report`,
      `Analyzed: ${new Date(result.analyzedAt).toLocaleString()}`,
      result.isDemoSample ? `Mode: Sample Reference Report` : `Mode: Live AI Grounded Verification`,
      `Verdict: ${verdictStyle.label} (${result.confidenceScore}% AI Confidence)`,
      ``,
      `Summary: ${result.summary}`,
      ``,
      `Detailed Explanation:`,
      result.detailedExplanation,
      ``,
      `AI Prediction vs. Verified Facts:`,
      result.factVsPredictionNote,
      ``,
      `Key Claims Extracted:`,
      claimsText || 'None extracted.',
      ``,
      `Sources & References:`,
      sourcesText,
      ``,
      `Recommendation:`,
      result.recommendation,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback if clipboard API restricted
      const textarea = document.createElement('textarea');
      textarea.value = reportText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="mt-8 space-y-6"
      aria-live="polite"
    >
      {/* Primary Verdict & Confidence Score Panel */}
      <div
        className={`rounded-2xl border p-6 sm:p-7 transition-colors ${verdictStyle.containerClass}`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
              <span>{result.isDemoSample ? 'Sample Reference Report' : 'Live AI Verification Report'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {new Date(result.analyzedAt).toLocaleString()}
              </span>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <VerdictIcon className={`w-7 h-7 shrink-0 ${verdictStyle.textClass}`} aria-hidden="true" />
              <h3 className={`text-2xl sm:text-3xl font-bold tracking-tight ${verdictStyle.textClass}`}>
                {verdictStyle.label}
              </h3>
            </div>

            <p className="text-sm sm:text-base font-medium text-slate-800 dark:text-slate-200">
              {verdictStyle.subtitle}
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {result.summary}
            </p>
          </div>

          {/* Confidence Meter & Actions */}
          <div className="lg:w-72 shrink-0 space-y-4">
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  AI Confidence Score
                </span>
                <span className="text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
                  {animatedScore}%
                </span>
              </div>
              <div
                className="h-2.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden"
                role="progressbar"
                aria-valuenow={result.confidenceScore}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="AI Confidence Score"
              >
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${verdictStyle.barClass} transition-all duration-700 ease-out`}
                  style={{ width: `${animatedScore}%` }}
                />
              </div>
              <p className="text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                {result.verdict === 'UNVERIFIED'
                  ? 'Reflects limited or uncorroborated source evidence; include specific dates, names, or URLs for deeper matching.'
                  : 'Measures evidentiary alignment across retrieved sources and linguistic signals.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyReport}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                    <span>Copied Report</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Report</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>New Check</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Analysis Grid (Single Elevation, Hairline Dividers) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 cols: Detailed Explanation & Highlighted Text */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1224] p-6 space-y-6">
          <div>
            <h4 className="text-base font-semibold text-slate-950 dark:text-white mb-2">
              Detailed Analysis
            </h4>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {result.detailedExplanation}
            </p>
          </div>

          <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h5 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  AI Prediction vs. Verified Facts
                </h5>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {result.factVsPredictionNote}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between gap-4 mb-3">
              <h4 className="text-base font-semibold text-slate-950 dark:text-white">
                Submitted Text &amp; Highlighted Phrases
              </h4>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {result.suspiciousPhrases.length} flagged
              </span>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#060B18] border border-slate-200/80 dark:border-slate-800/80 text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
              {highlightedSegments.map((seg, i) =>
                seg.match ? (
                  <mark
                    key={i}
                    title={seg.match.reason}
                    className={`rounded px-1 py-0.5 font-medium ${
                      seg.match.severity === 'HIGH'
                        ? 'bg-rose-500/20 text-rose-900 dark:bg-rose-500/25 dark:text-rose-200 underline decoration-rose-500/70 decoration-wavy underline-offset-4'
                        : 'bg-amber-500/20 text-amber-900 dark:bg-amber-500/25 dark:text-amber-200 underline decoration-amber-500/70 underline-offset-4'
                    }`}
                  >
                    {seg.text}
                  </mark>
                ) : (
                  <span key={i}>{seg.text}</span>
                )
              )}
            </div>

            {result.suspiciousPhrases.length > 0 ? (
              <ul className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                {result.suspiciousPhrases.map((phraseItem, idx) => (
                  <li key={idx} className="py-3 first:pt-1 last:pb-0 flex items-start gap-2.5">
                    <ShieldAlert
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        phraseItem.severity === 'HIGH'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="text-xs sm:text-sm space-y-0.5">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        &ldquo;{phraseItem.phrase}&rdquo;
                      </p>
                      <p className="text-slate-600 dark:text-slate-400">{phraseItem.reason}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                No manipulative or sensationalist phrasing patterns were flagged in this excerpt.
              </p>
            )}
          </div>
        </div>

        {/* Right 5 cols: Key Claims, Grounded Sources & Recommendation */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1224] p-6 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h4 className="text-base font-semibold text-slate-950 dark:text-white">
                Key Claims Extracted
              </h4>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {result.claims.length} claims
              </span>
            </div>

            {result.claims.length > 0 ? (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {result.claims.map((claim, idx) => {
                  const cfg = CLAIM_STATUS_CONFIG[claim.status];
                  const StatusIcon = cfg.Icon;
                  return (
                    <li key={idx} className="py-3.5 first:pt-1 last:pb-0 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        <StatusIcon className={`w-4 h-4 shrink-0 ${cfg.textClass}`} aria-hidden="true" />
                        <span className={cfg.textClass}>{cfg.label}</span>
                      </div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug">
                        {claim.statement}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {claim.rationale}
                      </p>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No distinct factual assertions were isolated from this text.
              </p>
            )}
          </div>

          <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
            <h4 className="text-base font-semibold text-slate-950 dark:text-white mb-3">
              Sources &amp; Fact-Checking References
            </h4>

            {result.sources.length > 0 ? (
              <ul className="space-y-2.5">
                {result.sources.map((src, idx) => (
                  <li key={idx}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-start justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500/50 dark:hover:border-blue-400/50 bg-slate-50/70 dark:bg-[#060B18]/70 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
                          {src.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                          {src.domain}
                        </p>
                      </div>
                      <ExternalLink
                        className="w-4 h-4 text-slate-400 group-hover:text-blue-500 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                No corroborating external sources were returned for this claim. Treat uncorroborated
                reports cautiously until verified by primary publications.
              </p>
            )}
          </div>

          <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-start gap-2.5">
              <BookOpenCheck
                className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h5 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  Verification Recommendation
                </h5>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {result.recommendation}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
