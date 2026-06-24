'use client';

/**
 * QuestionCard — displays the current question with a "read aloud" toggle that
 * uses SpeechSynthesis. The question is auto-read once when it first appears
 * (if read-aloud is enabled), and can be replayed.
 */

import { useEffect, useRef } from 'react';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';

interface QuestionCardProps {
  question: string;
  index: number;
  total: number;
  readAloud: boolean;
  onToggleReadAloud: () => void;
}

export function QuestionCard({
  question,
  index,
  total,
  readAloud,
  onToggleReadAloud,
}: QuestionCardProps) {
  const synth = useSpeechSynthesis();
  const spokenForRef = useRef<string>('');

  // Auto-read each new question once, when read-aloud is on.
  useEffect(() => {
    if (readAloud && synth.supported && question && spokenForRef.current !== question) {
      spokenForRef.current = question;
      synth.speak(question);
    }
    if (!readAloud) synth.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question, readAloud, synth.supported]);

  return (
    <div className="surface-raised animate-fade-up p-6">
      <div className="flex items-center justify-between gap-4">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Question {index} of {total}
        </span>
        {synth.supported && (
          <button
            type="button"
            onClick={() => {
              if (synth.speaking) {
                synth.cancel();
              } else if (readAloud) {
                synth.speak(question);
              } else {
                onToggleReadAloud();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/[0.06]"
            aria-pressed={readAloud}
            title={readAloud ? 'Read aloud is on' : 'Read aloud is off'}
          >
            <SpeakerIcon muted={!readAloud} />
            {synth.speaking ? 'Stop' : readAloud ? 'Replay' : 'Read aloud'}
          </button>
        )}
      </div>

      <p className="mt-4 text-pretty text-xl font-medium leading-snug text-white sm:text-2xl">
        {question}
      </p>

      {synth.supported && (
        <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-500">
          <input
            type="checkbox"
            checked={readAloud}
            onChange={onToggleReadAloud}
            className="h-3.5 w-3.5 accent-accent"
          />
          Auto-read questions aloud
        </label>
      )}
    </div>
  );
}

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M11 5 6 9H3v6h3l5 4V5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {muted ? (
        <path d="M17 9l4 6M21 9l-4 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path
          d="M15.5 8.5a5 5 0 0 1 0 7M18 6a9 9 0 0 1 0 12"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
