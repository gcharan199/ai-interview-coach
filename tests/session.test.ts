import { describe, it, expect } from 'vitest';
import { summarizeSession, type SessionTurn } from '@/lib/session';
import type { ScoredAnswer } from '@/lib/interview';

function turn(scores: ScoredAnswer['scores']): SessionTurn {
  const overall =
    (scores.correctness + scores.depth + scores.clarity + scores.communication) / 4;
  return {
    question: 'q',
    answer: 'a',
    result: {
      scores,
      feedback: 'f',
      idealAnswer: 'i',
      followUp: 'fu',
      band: 'Solid',
      overall: Math.round(overall * 10) / 10,
    },
  };
}

describe('summarizeSession', () => {
  it('returns a zeroed summary for an empty session', () => {
    const summary = summarizeSession([]);
    expect(summary.answered).toBe(0);
    expect(summary.averageOverall).toBe(0);
    expect(summary.strengths).toEqual([]);
    expect(summary.weaknesses).toEqual([]);
  });

  it('averages overall across turns', () => {
    const summary = summarizeSession([
      turn({ correctness: 10, depth: 10, clarity: 10, communication: 10 }),
      turn({ correctness: 0, depth: 0, clarity: 0, communication: 0 }),
    ]);
    expect(summary.averageOverall).toBe(5);
    expect(summary.answered).toBe(2);
  });

  it('identifies strongest and weakest dimensions', () => {
    const summary = summarizeSession([
      turn({ correctness: 9, depth: 8, clarity: 3, communication: 2 }),
    ]);
    // Correctness/Depth highest → strengths; Clarity/Communication lowest.
    expect(summary.strengths).toContain('Correctness');
    expect(summary.weaknesses).toContain('Communication');
    expect(summary.strengths).not.toContain('Communication');
  });

  it('derives a band consistent with the average', () => {
    const summary = summarizeSession([
      turn({ correctness: 9, depth: 9, clarity: 9, communication: 9 }),
    ]);
    expect(summary.band).toBe('Exceptional');
  });
});
