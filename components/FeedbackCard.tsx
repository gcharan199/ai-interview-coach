'use client';

/**
 * FeedbackCard — renders the scored result for a single answer: the four
 * dimension bars, overall, band, written feedback, ideal-answer pointer, and
 * the suggested follow-up.
 */

import { SCORE_DIMENSIONS, type ScoreDimensionKey } from '@/lib/rubric';
import type { ScoredAnswer } from '@/lib/interview';
import { ScoreBar } from './ui/ScoreBar';
import { BandBadge } from './ui/BandBadge';

export function FeedbackCard({ result }: { result: ScoredAnswer }) {
  return (
    <div className="surface-raised animate-fade-up space-y-6 p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-3xl font-bold tabular-nums text-white">
            {result.overall.toFixed(1)}
          </span>
          <span className="text-sm text-slate-500">/ 10 overall</span>
        </div>
        <BandBadge band={result.band} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {SCORE_DIMENSIONS.map((d) => (
          <ScoreBar
            key={d.key}
            label={d.label}
            value={result.scores[d.key as ScoreDimensionKey]}
            description={d.description}
          />
        ))}
      </div>

      <div className="space-y-4 border-t border-white/[0.06] pt-5">
        <Section title="Feedback">{result.feedback}</Section>
        <Section title="What a strong answer covers">{result.idealAnswer}</Section>
        <Section title="Follow-up they'd ask" accent>
          {result.followUp}
        </Section>
      </div>
    </div>
  );
}

function Section({
  title,
  children,
  accent,
}: {
  title: string;
  children: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <div>
      <h3
        className={`text-xs font-semibold uppercase tracking-wide ${accent ? 'text-accent' : 'text-slate-400'}`}
      >
        {title}
      </h3>
      <p className="mt-1.5 text-[15px] leading-relaxed text-slate-200">{children}</p>
    </div>
  );
}
