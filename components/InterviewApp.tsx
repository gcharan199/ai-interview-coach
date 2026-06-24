'use client';

/**
 * InterviewApp — the top-level client state machine that ties the whole
 * experience together:
 *
 *   setup → (loading question) → answering → (scoring) → feedback → … → summary
 *
 * It owns the session transcript, calls the API routes via lib/client-api, and
 * swaps between the Setup / Interview / Summary screens.
 */

import { useCallback, useState } from 'react';
import type { Difficulty, Role } from '@/lib/rubric';
import type { ScoredAnswer } from '@/lib/interview';
import type { SessionTurn } from '@/lib/session';
import { fetchQuestion, fetchScore } from '@/lib/client-api';
import { SetupScreen } from './SetupScreen';
import { SummaryScreen } from './SummaryScreen';
import { QuestionCard } from './QuestionCard';
import { AnswerPanel } from './AnswerPanel';
import { FeedbackCard } from './FeedbackCard';

const TOTAL_QUESTIONS = 5;

type Phase = 'setup' | 'interview' | 'summary';
type TurnState = 'loading-question' | 'answering' | 'scoring' | 'feedback';

interface Config {
  role: Role;
  difficulty: Difficulty;
}

export function InterviewApp() {
  const [phase, setPhase] = useState<Phase>('setup');
  const [config, setConfig] = useState<Config | null>(null);

  const [turnState, setTurnState] = useState<TurnState>('loading-question');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<ScoredAnswer | null>(null);
  const [turns, setTurns] = useState<SessionTurn[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [readAloud, setReadAloud] = useState(true);

  const loadQuestion = useCallback(
    async (cfg: Config, history: SessionTurn[]) => {
      setTurnState('loading-question');
      setError(null);
      setAnswer('');
      setResult(null);
      try {
        const { question: q } = await fetchQuestion({
          role: cfg.role,
          difficulty: cfg.difficulty,
          history: history.map((t) => ({ question: t.question, answer: t.answer })),
        });
        setQuestion(q);
        setTurnState('answering');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load a question.');
        setTurnState('answering'); // let them retry
      }
    },
    [],
  );

  const handleStart = useCallback(
    (cfg: Config) => {
      setConfig(cfg);
      setTurns([]);
      setPhase('interview');
      void loadQuestion(cfg, []);
    },
    [loadQuestion],
  );

  const handleSubmit = useCallback(async () => {
    if (!config) return;
    setTurnState('scoring');
    setError(null);
    try {
      const scored = await fetchScore({
        role: config.role,
        difficulty: config.difficulty,
        question,
        answer,
      });
      setResult(scored);
      setTurns((prev) => [...prev, { question, answer, result: scored }]);
      setTurnState('feedback');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to score your answer.');
      setTurnState('answering'); // allow retry without losing the answer
    }
  }, [config, question, answer]);

  const questionNumber = turns.length + (turnState === 'feedback' ? 0 : 1);
  const isLastQuestion = turns.length >= TOTAL_QUESTIONS;

  const handleNext = useCallback(() => {
    if (!config) return;
    if (isLastQuestion) {
      setPhase('summary');
      return;
    }
    void loadQuestion(config, turns);
  }, [config, isLastQuestion, loadQuestion, turns]);

  const handleRestart = useCallback(() => {
    setPhase('setup');
    setConfig(null);
    setTurns([]);
    setQuestion('');
    setAnswer('');
    setResult(null);
    setError(null);
  }, []);

  // ── Render ────────────────────────────────────────────────────────────────

  if (phase === 'setup') {
    return <SetupScreen onStart={handleStart} />;
  }

  if (phase === 'summary' && config) {
    return (
      <SummaryScreen
        role={config.role}
        difficulty={config.difficulty}
        turns={turns}
        onRestart={handleRestart}
      />
    );
  }

  // Interview phase
  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      <SessionHeader
        role={config?.role}
        difficulty={config?.difficulty}
        answered={turns.length}
        total={TOTAL_QUESTIONS}
        runningAverage={
          turns.length
            ? turns.reduce((s, t) => s + t.result.overall, 0) / turns.length
            : null
        }
      />

      {turnState === 'loading-question' ? (
        <LoadingCard label="Generating your next question…" />
      ) : (
        <QuestionCard
          question={question}
          index={Math.min(questionNumber, TOTAL_QUESTIONS)}
          total={TOTAL_QUESTIONS}
          readAloud={readAloud}
          onToggleReadAloud={() => setReadAloud((v) => !v)}
        />
      )}

      {error && (
        <div className="surface flex items-center justify-between gap-4 border-rose-400/20 bg-rose-500/[0.06] p-4 text-sm text-rose-200">
          <span>{error}</span>
          {turnState === 'answering' && !question && config && (
            <button
              type="button"
              onClick={() => void loadQuestion(config, turns)}
              className="shrink-0 rounded-lg border border-rose-400/30 px-3 py-1.5 text-xs font-medium hover:bg-rose-500/10"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {turnState === 'feedback' && result ? (
        <>
          <FeedbackCard result={result} />
          <button
            type="button"
            onClick={handleNext}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-sm font-semibold text-ink-950 transition-colors hover:bg-accent-soft"
          >
            {isLastQuestion ? 'See your summary' : 'Next question'}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M5 12h14M13 6l6 6-6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </>
      ) : (
        question &&
        turnState !== 'loading-question' && (
          <AnswerPanel
            value={answer}
            onChange={setAnswer}
            onSubmit={handleSubmit}
            disabled={turnState === 'scoring'}
          />
        )
      )}

      {turnState === 'scoring' && <LoadingCard label="Scoring your answer against the rubric…" />}
    </div>
  );
}

function SessionHeader({
  role,
  difficulty,
  answered,
  total,
  runningAverage,
}: {
  role?: Role;
  difficulty?: Difficulty;
  answered: number;
  total: number;
  runningAverage: number | null;
}) {
  const pct = Math.round((answered / total) * 100);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span className="font-medium text-slate-400">
          {role} · <span className="capitalize">{difficulty}</span>
        </span>
        <span>
          {runningAverage != null && (
            <span className="mr-3 font-mono text-accent">
              avg {runningAverage.toFixed(1)}
            </span>
          )}
          {answered}/{total} answered
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-accent to-violet-glow transition-[width] duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function LoadingCard({ label }: { label: string }) {
  return (
    <div className="surface flex items-center gap-3 p-5 text-sm text-slate-400">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/15 border-t-accent" />
      {label}
    </div>
  );
}
