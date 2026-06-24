/**
 * lib/session.ts
 *
 * Pure helpers for aggregating a finished interview into a final summary.
 * Kept separate from React so the maths is unit-tested in isolation.
 */

import {
  SCORE_DIMENSIONS,
  bandFromScore,
  type Band,
  type ScoreDimensionKey,
} from './rubric';
import type { ScoredAnswer } from './interview';

/** One completed turn: the question, the answer, and its score. */
export interface SessionTurn {
  question: string;
  answer: string;
  result: ScoredAnswer;
}

export interface SessionSummary {
  /** Mean overall across all answered questions (0–10, one decimal). */
  averageOverall: number;
  /** Overall band derived from the average. */
  band: Band;
  /** Per-dimension averages, used to pick strengths/weaknesses. */
  dimensionAverages: Record<ScoreDimensionKey, number>;
  /** Up to two strongest dimensions (label form). */
  strengths: string[];
  /** Up to two weakest dimensions (label form). */
  weaknesses: string[];
  answered: number;
}

/** Round to one decimal place. */
function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Build the end-of-session summary from the turns taken. */
export function summarizeSession(turns: SessionTurn[]): SessionSummary {
  const answered = turns.length;

  if (answered === 0) {
    const zeroes = Object.fromEntries(
      SCORE_DIMENSIONS.map((d) => [d.key, 0]),
    ) as Record<ScoreDimensionKey, number>;
    return {
      averageOverall: 0,
      band: bandFromScore(0),
      dimensionAverages: zeroes,
      strengths: [],
      weaknesses: [],
      answered: 0,
    };
  }

  const averageOverall = round1(
    turns.reduce((sum, t) => sum + t.result.overall, 0) / answered,
  );

  const dimensionAverages = Object.fromEntries(
    SCORE_DIMENSIONS.map((d) => {
      const mean =
        turns.reduce((sum, t) => sum + t.result.scores[d.key], 0) / answered;
      return [d.key, round1(mean)];
    }),
  ) as Record<ScoreDimensionKey, number>;

  // Rank dimensions to surface strengths (highest) and weaknesses (lowest).
  const ranked = [...SCORE_DIMENSIONS].sort(
    (a, b) => dimensionAverages[b.key] - dimensionAverages[a.key],
  );

  const strengths = ranked.slice(0, 2).map((d) => d.label);
  const weaknesses = ranked.slice(-2).reverse().map((d) => d.label);

  return {
    averageOverall,
    band: bandFromScore(averageOverall),
    dimensionAverages,
    strengths,
    weaknesses,
    answered,
  };
}
