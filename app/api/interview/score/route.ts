/**
 * POST /api/interview/score
 *
 * Body: { role, difficulty, question, answer }
 * Returns: a validated ScoredAnswer (per-dimension scores, overall, feedback,
 *          idealAnswer, followUp, band).
 *
 * Runs server-side only; the Gemini key never reaches the browser.
 */

import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { ScoreRequestSchema } from '@/lib/api-schemas';
import { scoreAnswer } from '@/lib/interview';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  try {
    const input = ScoreRequestSchema.parse(body);
    const result = await scoreAnswer(input);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: 'Invalid request.', issues: err.issues },
        { status: 400 },
      );
    }
    console.error('[score] scoring failed:', err);
    const message = err instanceof Error ? err.message : 'Failed to score the answer.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
