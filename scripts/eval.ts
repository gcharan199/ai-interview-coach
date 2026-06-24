/**
 * scripts/eval.ts  —  run with `pnpm eval`
 *
 * The "does the model actually grade well?" harness. Unlike the unit tests
 * (which mock Gemini), this script hits the REAL model. It is gated on
 * GEMINI_API_KEY: if the key is absent it prints a clear message and exits 0,
 * so it never breaks CI.
 *
 * What it measures
 * ────────────────
 * It scores every fixture in scripts/eval-dataset.ts with the real scoring
 * logic, then checks two things:
 *
 *   1. Separation: the MEAN overall score of 'strong' answers must exceed the
 *      mean of 'weak' answers by at least SEPARATION_MARGIN points (0–10 scale).
 *      This is the headline "the rubric discriminates" check.
 *
 *   2. Pairwise ranking accuracy: across every (strong, weak) pair that share
 *      the same question, the fraction where strong scored strictly higher than
 *      weak. This is the "ranking accuracy" metric the README cites.
 *
 * The script prints a readable per-fixture table, the aggregate metrics, and a
 * final PASS/FAIL. It is intentionally NOT run in CI (no key there).
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { scoreAnswer } from '@/lib/interview';
import { EVAL_DATASET, type EvalFixture, type ExpectedQuality } from './eval-dataset';

/**
 * Tiny, dependency-free loader for a `.env.local` / `.env` file so `pnpm eval`
 * picks up GEMINI_API_KEY the same way `next dev` does. Existing process env
 * always wins; we only fill in keys that are not already set.
 */
function loadEnvFile(): void {
  for (const file of ['.env.local', '.env']) {
    try {
      const contents = readFileSync(resolve(process.cwd(), file), 'utf8');
      for (const rawLine of contents.split('\n')) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eq = line.indexOf('=');
        if (eq === -1) continue;
        const key = line.slice(0, eq).trim();
        let value = line.slice(eq + 1).trim();
        // Strip surrounding quotes if present.
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1);
        }
        if (key && process.env[key] === undefined) {
          process.env[key] = value;
        }
      }
    } catch {
      // File absent — fine; rely on the ambient environment.
    }
  }
}

loadEnvFile();

// ── Thresholds (the bar this eval must clear to PASS) ────────────────────────
const SEPARATION_MARGIN = 2.0; // strong mean must beat weak mean by ≥ this
const MIN_RANKING_ACCURACY = 0.8; // ≥ 80% of strong-vs-weak pairs ranked right

interface ScoredFixture {
  fixture: EvalFixture;
  overall: number;
  band: string;
}

const RESET = '\x1b[0m';
const DIM = '\x1b[2m';
const BOLD = '\x1b[1m';
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';

function color(s: string, c: string): string {
  return `${c}${s}${RESET}`;
}

function mean(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function pad(s: string, width: number): string {
  return s.length >= width ? s.slice(0, width) : s + ' '.repeat(width - s.length);
}

async function main() {
  if (!process.env.GEMINI_API_KEY) {
    console.log(
      color('\n⊘ Skipping eval: GEMINI_API_KEY is not set.', YELLOW) +
        '\n  Set it (see .env.example) and re-run `pnpm eval` to measure scoring quality.\n',
    );
    process.exit(0);
  }

  console.log(
    `\n${BOLD}AI Interview Coach — scoring eval${RESET}\n` +
      `${DIM}model: ${process.env.GEMINI_MODEL ?? 'gemini-2.5-flash'} · ${EVAL_DATASET.length} fixtures${RESET}\n`,
  );

  // Score each fixture with the real model (sequentially, to be gentle on the
  // free-tier rate limit).
  const scored: ScoredFixture[] = [];
  for (const fixture of EVAL_DATASET) {
    process.stdout.write(`${DIM}scoring ${fixture.id}…${RESET}\r`);
    try {
      const result = await scoreAnswer({
        role: fixture.role,
        difficulty: fixture.difficulty,
        question: fixture.question,
        answer: fixture.answer,
      });
      scored.push({ fixture, overall: result.overall, band: result.band });
    } catch (err) {
      console.error(
        color(`\n✗ Failed to score ${fixture.id}: `, RED) +
          (err instanceof Error ? err.message : String(err)),
      );
      process.exit(1);
    }
  }

  // ── Per-fixture table ──────────────────────────────────────────────────────
  const qualityColor: Record<ExpectedQuality, string> = {
    strong: GREEN,
    mediocre: YELLOW,
    weak: RED,
  };

  console.log(
    `\n${BOLD}${pad('ID', 24)}${pad('EXPECTED', 11)}${pad('OVERALL', 9)}BAND${RESET}`,
  );
  console.log(DIM + '─'.repeat(60) + RESET);
  for (const s of scored) {
    console.log(
      pad(s.fixture.id, 24) +
        color(pad(s.fixture.expectedQuality, 11), qualityColor[s.fixture.expectedQuality]) +
        pad(s.overall.toFixed(1), 9) +
        s.band,
    );
  }

  // ── Aggregate metrics ──────────────────────────────────────────────────────
  const byQuality = (q: ExpectedQuality) =>
    scored.filter((s) => s.fixture.expectedQuality === q).map((s) => s.overall);

  const strongMean = mean(byQuality('strong'));
  const mediocreMean = mean(byQuality('mediocre'));
  const weakMean = mean(byQuality('weak'));
  const separation = strongMean - weakMean;

  // Pairwise ranking accuracy over strong-vs-weak pairs sharing a question.
  let pairs = 0;
  let correctPairs = 0;
  const strongs = scored.filter((s) => s.fixture.expectedQuality === 'strong');
  const weaks = scored.filter((s) => s.fixture.expectedQuality === 'weak');
  for (const st of strongs) {
    for (const wk of weaks) {
      if (st.fixture.question === wk.fixture.question) {
        pairs += 1;
        if (st.overall > wk.overall) correctPairs += 1;
      }
    }
  }
  // If no question-matched pairs exist, fall back to all strong×weak pairs.
  if (pairs === 0) {
    for (const st of strongs) {
      for (const wk of weaks) {
        pairs += 1;
        if (st.overall > wk.overall) correctPairs += 1;
      }
    }
  }
  const rankingAccuracy = pairs === 0 ? 1 : correctPairs / pairs;

  console.log(`\n${BOLD}Aggregate${RESET}`);
  console.log(DIM + '─'.repeat(60) + RESET);
  console.log(`  strong   mean overall : ${color(strongMean.toFixed(2), GREEN)}`);
  console.log(`  mediocre mean overall : ${color(mediocreMean.toFixed(2), YELLOW)}`);
  console.log(`  weak     mean overall : ${color(weakMean.toFixed(2), RED)}`);
  console.log(
    `  separation (strong−weak): ${BOLD}${separation.toFixed(2)}${RESET} ` +
      `${DIM}(need ≥ ${SEPARATION_MARGIN.toFixed(1)})${RESET}`,
  );
  console.log(
    `  ranking accuracy        : ${BOLD}${(rankingAccuracy * 100).toFixed(0)}%${RESET} ` +
      `${DIM}(${correctPairs}/${pairs} pairs, need ≥ ${(MIN_RANKING_ACCURACY * 100).toFixed(0)}%)${RESET}`,
  );

  // ── Verdict ────────────────────────────────────────────────────────────────
  const passedSeparation = separation >= SEPARATION_MARGIN;
  const passedRanking = rankingAccuracy >= MIN_RANKING_ACCURACY;
  const passed = passedSeparation && passedRanking;

  console.log(
    `\n${passed ? color('✓ PASS', GREEN) : color('✗ FAIL', RED)} — ` +
      `${passed ? 'the model reliably ranks strong answers above weak ones.' : 'scoring did not meet the bar.'}\n`,
  );

  process.exit(passed ? 0 : 1);
}

main().catch((err) => {
  console.error(color('Eval crashed: ', RED) + (err instanceof Error ? err.stack : String(err)));
  process.exit(1);
});
