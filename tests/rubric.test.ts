import { describe, it, expect } from 'vitest';
import {
  normalizeScore,
  overallScore,
  bandFromScore,
  bandRank,
  ScoreResultSchema,
  GEMINI_SCORE_SCHEMA,
  BANDS,
} from '@/lib/rubric';

describe('overallScore', () => {
  it('averages the four dimensions to one decimal', () => {
    expect(
      overallScore({ correctness: 8, depth: 7, clarity: 9, communication: 6 }),
    ).toBe(7.5);
  });

  it('returns 0 for all-zero scores', () => {
    expect(
      overallScore({ correctness: 0, depth: 0, clarity: 0, communication: 0 }),
    ).toBe(0);
  });
});

describe('bandFromScore', () => {
  it('maps numeric ranges to the expected bands', () => {
    expect(bandFromScore(9)).toBe('Exceptional');
    expect(bandFromScore(7.5)).toBe('Strong');
    expect(bandFromScore(5.5)).toBe('Solid');
    expect(bandFromScore(3.2)).toBe('Developing');
    expect(bandFromScore(1)).toBe('Needs Work');
  });
});

describe('bandRank', () => {
  it('orders bands weakest to strongest', () => {
    expect(bandRank('Needs Work')).toBeLessThan(bandRank('Developing'));
    expect(bandRank('Developing')).toBeLessThan(bandRank('Solid'));
    expect(bandRank('Solid')).toBeLessThan(bandRank('Strong'));
    expect(bandRank('Strong')).toBeLessThan(bandRank('Exceptional'));
  });
});

describe('normalizeScore', () => {
  it('passes through a well-formed model response', () => {
    const result = normalizeScore({
      scores: { correctness: 8, depth: 7, clarity: 9, communication: 8 },
      feedback: 'Strong, well-reasoned answer.',
      idealAnswer: 'Covers trade-offs and edge cases.',
      followUp: 'How would this scale to 10x traffic?',
      band: 'Strong',
    });
    expect(result.scores.correctness).toBe(8);
    expect(result.band).toBe('Strong');
    expect(() => ScoreResultSchema.parse(result)).not.toThrow();
  });

  it('clamps out-of-range scores into 0–10', () => {
    const result = normalizeScore({
      scores: { correctness: 99, depth: -5, clarity: 12, communication: 7.6 },
      feedback: 'x',
      idealAnswer: 'y',
      followUp: 'z',
      band: 'Solid',
    });
    expect(result.scores.correctness).toBe(10);
    expect(result.scores.depth).toBe(0);
    expect(result.scores.clarity).toBe(10);
    expect(result.scores.communication).toBe(8); // rounded
  });

  it('fills in defaults when text fields are missing', () => {
    const result = normalizeScore({
      scores: { correctness: 5, depth: 5, clarity: 5, communication: 5 },
    });
    expect(result.feedback.length).toBeGreaterThan(0);
    expect(result.idealAnswer.length).toBeGreaterThan(0);
    expect(result.followUp.length).toBeGreaterThan(0);
  });

  it('derives a band from the score when the model omits it', () => {
    const result = normalizeScore({
      scores: { correctness: 9, depth: 9, clarity: 9, communication: 9 },
      feedback: 'great',
      idealAnswer: 'ideal',
      followUp: 'next?',
    });
    expect(result.band).toBe('Exceptional');
  });

  it('replaces an unrecognised band with a derived one', () => {
    const result = normalizeScore({
      scores: { correctness: 2, depth: 2, clarity: 2, communication: 2 },
      feedback: 'weak',
      idealAnswer: 'ideal',
      followUp: 'next?',
      band: 'Galaxy Brain', // not a real band
    });
    expect(BANDS).toContain(result.band);
    expect(result.band).toBe('Needs Work');
  });

  it('treats missing scores object as all-zero (e.g. blank answer)', () => {
    const result = normalizeScore({
      feedback: 'No answer given.',
      idealAnswer: 'ideal',
      followUp: 'next?',
    });
    expect(result.scores).toEqual({
      correctness: 0,
      depth: 0,
      clarity: 0,
      communication: 0,
    });
    expect(result.band).toBe('Needs Work');
  });

  it('throws when the input is not an object', () => {
    expect(() => normalizeScore('not an object')).toThrow();
    expect(() => normalizeScore(null)).toThrow();
  });
});

describe('GEMINI_SCORE_SCHEMA', () => {
  it('requires the five top-level fields and enumerates the bands', () => {
    expect(GEMINI_SCORE_SCHEMA.required).toEqual([
      'scores',
      'feedback',
      'idealAnswer',
      'followUp',
      'band',
    ]);
    expect(GEMINI_SCORE_SCHEMA.properties?.band?.enum).toEqual([...BANDS]);
  });
});
