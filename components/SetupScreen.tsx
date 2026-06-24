'use client';

/**
 * SetupScreen — the landing/configuration step. Pick a role + difficulty and
 * start the interview. Styled as the product's hero so it reads like a real
 * landing page rather than a bare form.
 */

import { useState } from 'react';
import { ROLES, DIFFICULTIES, type Difficulty, type Role } from '@/lib/rubric';

const DIFFICULTY_LABELS: Record<Difficulty, { title: string; blurb: string }> = {
  junior: { title: 'Junior', blurb: '0–2 yrs · fundamentals' },
  mid: { title: 'Mid', blurb: '2–5 yrs · trade-offs' },
  senior: { title: 'Senior', blurb: '5+ yrs · system design' },
};

const ROLE_EMOJI: Record<Role, string> = {
  'Frontend Engineer': '🎨',
  'Backend Engineer': '⚙️',
  'Full-Stack Engineer': '🧩',
  'Data Scientist': '📊',
  'DevOps Engineer': '🚀',
  'Product Manager': '🧭',
};

interface SetupScreenProps {
  onStart: (config: { role: Role; difficulty: Difficulty }) => void;
}

export function SetupScreen({ onStart }: SetupScreenProps) {
  const [role, setRole] = useState<Role>('Frontend Engineer');
  const [difficulty, setDifficulty] = useState<Difficulty>('mid');

  return (
    <div className="mx-auto w-full max-w-3xl animate-fade-up">
      <header className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs font-medium text-accent">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          Powered by Google Gemini
        </span>
        <h1 className="mt-6 text-balance text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Practice interviews that{' '}
          <span className="bg-gradient-to-r from-accent to-violet-glow bg-clip-text text-transparent">
            talk back
          </span>
          .
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-pretty text-base leading-relaxed text-slate-400">
          Pick a role and level. Answer out loud or by typing. Get rubric-based
          feedback on every answer and a final read on where you stand.
        </p>
      </header>

      <div className="surface-raised mt-10 p-6 sm:p-8">
        {/* Role */}
        <fieldset>
          <legend className="text-sm font-semibold text-slate-300">Choose a role</legend>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {ROLES.map((r) => {
              const selected = r === role;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  aria-pressed={selected}
                  className={`group flex items-center gap-2.5 rounded-xl border px-3 py-3 text-left text-sm transition-all ${
                    selected
                      ? 'border-accent/50 bg-accent/10 text-white shadow-glow'
                      : 'border-white/[0.07] bg-white/[0.02] text-slate-300 hover:border-white/15 hover:bg-white/[0.04]'
                  }`}
                >
                  <span aria-hidden className="text-lg">
                    {ROLE_EMOJI[r]}
                  </span>
                  <span className="font-medium leading-tight">{r}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Difficulty */}
        <fieldset className="mt-7">
          <legend className="text-sm font-semibold text-slate-300">Difficulty</legend>
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {DIFFICULTIES.map((d) => {
              const selected = d === difficulty;
              const meta = DIFFICULTY_LABELS[d];
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  aria-pressed={selected}
                  className={`rounded-xl border px-3 py-3 text-center transition-all ${
                    selected
                      ? 'border-accent/50 bg-accent/10 shadow-glow'
                      : 'border-white/[0.07] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]'
                  }`}
                >
                  <div
                    className={`text-sm font-semibold ${selected ? 'text-white' : 'text-slate-200'}`}
                  >
                    {meta.title}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">{meta.blurb}</div>
                </button>
              );
            })}
          </div>
        </fieldset>

        <button
          type="button"
          onClick={() => onStart({ role, difficulty })}
          className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-sm font-semibold text-ink-950 transition-colors hover:bg-accent-soft focus-visible:ring-accent"
        >
          Start interview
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
      </div>

      <p className="mt-4 text-center text-xs text-slate-600">
        Voice answers use your browser&apos;s speech recognition. Typing always works too.
      </p>
    </div>
  );
}
