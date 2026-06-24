/**
 * lib/rubric.ts
 *
 * The single source of truth for how an interview answer is scored.
 *
 * This module owns three things that must stay in lock-step:
 *   1. The human-readable rubric text (injected into the scoring prompt).
 *   2. The Zod schema that VALIDATES + COERCES whatever the model returns.
 *   3. The Gemini `responseSchema` (OpenAPI-flavoured) that ASKS the model
 *      to emit exactly that shape.
 *
 * Keeping all three here means there is exactly one place to evolve the
 * scoring contract, and the unit tests can assert they agree.
 */

import { z } from 'zod';
import { Type, type Schema } from '@google/genai';

// ─────────────────────────────────────────────────────────────────────────────
// Difficulty + roles
// ─────────────────────────────────────────────────────────────────────────────

export const DIFFICULTIES = ['junior', 'mid', 'senior'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const ROLES = [
  'Frontend Engineer',
  'Backend Engineer',
  'Full-Stack Engineer',
  'Data Scientist',
  'DevOps Engineer',
  'Product Manager',
] as const;
export type Role = (typeof ROLES)[number];

// ─────────────────────────────────────────────────────────────────────────────
// Scoring dimensions
// ─────────────────────────────────────────────────────────────────────────────

/**
 * The four dimensions every answer is scored on (each 0–10).
 * The `description` is surfaced both in the UI and in the prompt so the model
 * and the human reader share the same mental model.
 */
export const SCORE_DIMENSIONS = [
  {
    key: 'correctness',
    label: 'Correctness',
    description: 'Is the answer technically accurate and free of misconceptions?',
  },
  {
    key: 'depth',
    label: 'Depth',
    description: 'Does it go beyond surface level — trade-offs, edge cases, reasoning?',
  },
  {
    key: 'clarity',
    label: 'Clarity',
    description: 'Is the explanation well-structured and easy to follow?',
  },
  {
    key: 'communication',
    label: 'Communication',
    description: 'Is it concise, confident, and appropriate for an interview setting?',
  },
] as const;

export type ScoreDimensionKey = (typeof SCORE_DIMENSIONS)[number]['key'];

// Overall performance bands, ordered weakest → strongest. The ordering is
// load-bearing for the eval harness (it ranks bands), so expose it explicitly.
export const BANDS = ['Needs Work', 'Developing', 'Solid', 'Strong', 'Exceptional'] as const;
export type Band = (typeof BANDS)[number];

/** Numeric rank of a band (0 = weakest). Used by the eval harness. */
export function bandRank(band: Band): number {
  return BANDS.indexOf(band);
}

// ─────────────────────────────────────────────────────────────────────────────
// Zod schema — validates + coerces the model's JSON
// ─────────────────────────────────────────────────────────────────────────────

/** A single 0–10 score, coerced to an integer and clamped into range. */
const scoreValue = z
  .number()
  .transform((n) => Math.round(n))
  .pipe(z.number().int().min(0).max(10));

export const ScoreResultSchema = z.object({
  scores: z.object({
    correctness: scoreValue,
    depth: scoreValue,
    clarity: scoreValue,
    communication: scoreValue,
  }),
  /** Concise written feedback (a few sentences). */
  feedback: z.string().min(1),
  /** A pointer to what an ideal answer would have covered. */
  idealAnswer: z.string().min(1),
  /** A natural follow-up question to dig deeper. */
  followUp: z.string().min(1),
  /** Overall band — the model's own holistic read. */
  band: z.enum(BANDS),
});

/** The validated, trustworthy score result used throughout the app. */
export type ScoreResult = z.infer<typeof ScoreResultSchema>;

/**
 * The shape the model is asked to return. We deliberately keep this looser than
 * `ScoreResult` (e.g. band may be omitted) because the model is not perfectly
 * reliable — the Zod layer + {@link normalizeScore} repair the rest.
 */
const RawScoreSchema = z.object({
  scores: z
    .object({
      correctness: z.number(),
      depth: z.number(),
      clarity: z.number(),
      communication: z.number(),
    })
    .partial()
    .optional(),
  feedback: z.string().optional(),
  idealAnswer: z.string().optional(),
  followUp: z.string().optional(),
  band: z.string().optional(),
});

// ─────────────────────────────────────────────────────────────────────────────
// Aggregation
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Overall numeric score for an answer: the mean of the four dimensions,
 * expressed on a 0–10 scale, rounded to one decimal.
 */
export function overallScore(scores: ScoreResult['scores']): number {
  const values = SCORE_DIMENSIONS.map((d) => scores[d.key]);
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  return Math.round(mean * 10) / 10;
}

/**
 * Derive a band purely from the numeric mean. Used as a fallback when the model
 * omits a band or returns an unknown one, so band and number never disagree
 * wildly.
 */
export function bandFromScore(overall: number): Band {
  if (overall >= 8.5) return 'Exceptional';
  if (overall >= 7) return 'Strong';
  if (overall >= 5) return 'Solid';
  if (overall >= 3) return 'Developing';
  return 'Needs Work';
}

/**
 * Take whatever the model returned (already JSON-parsed) and turn it into a
 * fully-valid {@link ScoreResult}, repairing missing/malformed fields rather
 * than throwing. This is the function the route handlers and eval both rely on.
 *
 * Throws only if the input is not an object at all.
 */
export function normalizeScore(raw: unknown): ScoreResult {
  const parsed = RawScoreSchema.parse(raw);

  const clamp = (n: number | undefined): number => {
    if (typeof n !== 'number' || Number.isNaN(n)) return 0;
    return Math.min(10, Math.max(0, Math.round(n)));
  };

  const scores = {
    correctness: clamp(parsed.scores?.correctness),
    depth: clamp(parsed.scores?.depth),
    clarity: clamp(parsed.scores?.clarity),
    communication: clamp(parsed.scores?.communication),
  };

  const overall = overallScore(scores);

  // Trust the model's band only if it's one we recognise; otherwise derive it.
  const band: Band = (BANDS as readonly string[]).includes(parsed.band ?? '')
    ? (parsed.band as Band)
    : bandFromScore(overall);

  return ScoreResultSchema.parse({
    scores,
    feedback: parsed.feedback?.trim() || 'No written feedback was returned for this answer.',
    idealAnswer:
      parsed.idealAnswer?.trim() || 'No ideal-answer summary was returned for this answer.',
    followUp: parsed.followUp?.trim() || 'Can you walk me through your reasoning in more detail?',
    band,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Gemini response schema (asks the model for the right shape)
// ─────────────────────────────────────────────────────────────────────────────

const dimensionSchema = (description: string): Schema => ({
  type: Type.INTEGER,
  description: `${description} Score from 0 (poor) to 10 (excellent).`,
  minimum: 0,
  maximum: 10,
});

/**
 * The OpenAPI-flavoured schema passed to Gemini as `config.responseSchema`,
 * paired with `responseMimeType: 'application/json'`. `propertyOrdering` nudges
 * the model to reason about scores before writing prose.
 */
export const GEMINI_SCORE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    scores: {
      type: Type.OBJECT,
      properties: {
        correctness: dimensionSchema(SCORE_DIMENSIONS[0].description),
        depth: dimensionSchema(SCORE_DIMENSIONS[1].description),
        clarity: dimensionSchema(SCORE_DIMENSIONS[2].description),
        communication: dimensionSchema(SCORE_DIMENSIONS[3].description),
      },
      required: ['correctness', 'depth', 'clarity', 'communication'],
      propertyOrdering: ['correctness', 'depth', 'clarity', 'communication'],
    },
    feedback: {
      type: Type.STRING,
      description: 'Two to four sentences of concrete, actionable feedback on the answer.',
    },
    idealAnswer: {
      type: Type.STRING,
      description: 'A concise summary of what a strong answer would have covered.',
    },
    followUp: {
      type: Type.STRING,
      description: 'One natural follow-up question an interviewer would ask next.',
    },
    band: {
      type: Type.STRING,
      description: 'Overall performance band for this single answer.',
      enum: [...BANDS],
    },
  },
  required: ['scores', 'feedback', 'idealAnswer', 'followUp', 'band'],
  propertyOrdering: ['scores', 'feedback', 'idealAnswer', 'followUp', 'band'],
};
