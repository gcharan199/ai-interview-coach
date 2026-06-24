'use client';

/**
 * SummaryScreen — the end-of-session recap: overall band, average score,
 * per-dimension averages, strengths/weaknesses, and a per-question breakdown.
 */

import { SCORE_DIMENSIONS, type Role, type Difficulty } from '@/lib/rubric';
import { summarizeSession, type SessionTurn } from '@/lib/session';
import { ScoreBar } from './ui/ScoreBar';
import { BandBadge } from './ui/BandBadge';

interface SummaryScreenProps {
  role: Role;
  difficulty: Difficulty;
  turns: SessionTurn[];
  onRestart: () => void;
}

export function SummaryScreen({ role, difficulty, turns, onRestart }: SummaryScreenProps) {
  const summary = summarizeSession(turns);

  return (
    <div className="mx-auto w-full max-w-3xl animate-fade-up space-y-6">
      <div className="surface-raised p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Interview complete · {role} · {difficulty}
            </p>
            <h2 className="mt-1 text-3xl font-bold text-white">Your results</h2>
          </div>
          <div className="text-right">
            <div className="font-mono text-4xl font-bold tabular-nums text-white">
              {summary.averageOverall.toFixed(1)}
              <span className="text-lg text-slate-600">/10</span>
            </div>
            <BandBadge band={summary.band} className="mt-2" />
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-400">
          Averaged across {summary.answered}{' '}
          {summary.answered === 1 ? 'answer' : 'answers'}.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {SCORE_DIMENSIONS.map((d) => (
            <ScoreBar
              key={d.key}
              label={d.label}
              value={summary.dimensionAverages[d.key]}
              description={d.description}
            />
          ))}
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <InsightList title="Strengths" tone="good" items={summary.strengths} />
          <InsightList title="Focus areas" tone="warn" items={summary.weaknesses} />
        </div>

        <button
          type="button"
          onClick={onRestart}
          className="mt-8 w-full rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/[0.06]"
        >
          Start a new interview
        </button>
      </div>

      {/* Per-question recap */}
      <div className="space-y-3">
        <h3 className="px-1 text-sm font-semibold text-slate-400">Question breakdown</h3>
        {turns.map((turn, i) => (
          <details
            key={i}
            className="surface group overflow-hidden p-4 [&_summary::-webkit-details-marker]:hidden"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
              <span className="line-clamp-1 text-sm text-slate-300">
                <span className="mr-2 font-mono text-slate-600">{i + 1}.</span>
                {turn.question}
              </span>
              <span className="shrink-0 font-mono text-sm tabular-nums text-accent">
                {turn.result.overall.toFixed(1)}
              </span>
            </summary>
            <div className="mt-3 space-y-2 border-t border-white/[0.06] pt-3 text-sm text-slate-400">
              <p>
                <span className="text-slate-500">Your answer: </span>
                {turn.answer.trim() || <em className="text-slate-600">(skipped)</em>}
              </p>
              <p>
                <span className="text-slate-500">Feedback: </span>
                {turn.result.feedback}
              </p>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}

function InsightList({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: 'good' | 'warn';
}) {
  const dot = tone === 'good' ? 'bg-accent' : 'bg-amber-400';
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</h4>
      <ul className="mt-2 space-y-1.5">
        {items.length === 0 ? (
          <li className="text-sm text-slate-600">—</li>
        ) : (
          items.map((item) => (
            <li key={item} className="flex items-center gap-2 text-sm text-slate-200">
              <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
              {item}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
