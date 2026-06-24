/**
 * POST /api/interview/question
 *
 * Body: { role, difficulty, history: [{ question, answer }] }
 * Returns: { question: string }
 *
 * Runs server-side only; the Gemini key never reaches the browser.
 */

import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { QuestionRequestSchema } from '@/lib/api-schemas';
import { generateQuestion } from '@/lib/interview';

// Gemini SDK needs the Node.js runtime (not the Edge runtime).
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
    const input = QuestionRequestSchema.parse(body);
    const question = await generateQuestion(input);
    return NextResponse.json({ question });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: 'Invalid request.', issues: err.issues },
        { status: 400 },
      );
    }
    console.error('[question] generation failed:', err);
    const message =
      err instanceof Error ? err.message : 'Failed to generate a question.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
