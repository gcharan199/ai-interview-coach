'use client';

/**
 * AnswerPanel — the answer-entry surface. Combines:
 *   - a textarea (always available — the fallback that always works),
 *   - a mic toggle that streams SpeechRecognition transcript into the textarea,
 *   - live interim transcript display while speaking.
 *
 * Voice is purely additive: anything dictated lands in the same textarea the
 * user can edit, so the two input modes never fight.
 */

import { useEffect, useRef, useState } from 'react';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';

interface AnswerPanelProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
}

export function AnswerPanel({ value, onChange, onSubmit, disabled }: AnswerPanelProps) {
  const speech = useSpeechRecognition();
  // Remember the text that existed before the current dictation session so we
  // can append finalised transcript without clobbering manual edits.
  const baseRef = useRef('');
  const [micActive, setMicActive] = useState(false);

  // Fold finalised transcript into the answer as it arrives.
  useEffect(() => {
    if (!micActive) return;
    const joined = [baseRef.current, speech.transcript].filter(Boolean).join(' ').trim();
    onChange(joined);
    // We intentionally depend only on the transcript; onChange is stable enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speech.transcript, micActive]);

  const toggleMic = () => {
    if (!speech.supported) return;
    if (micActive) {
      speech.stop();
      setMicActive(false);
    } else {
      baseRef.current = value;
      speech.reset();
      speech.start();
      setMicActive(true);
    }
  };

  // Stop dictation if the panel becomes disabled (e.g. while scoring).
  useEffect(() => {
    if (disabled && micActive) {
      speech.stop();
      setMicActive(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled]);

  const canSubmit = !disabled && value.trim().length > 0;

  return (
    <div className="space-y-3">
      <div className="relative">
        <label htmlFor="answer" className="sr-only">
          Your answer
        </label>
        <textarea
          id="answer"
          value={micActive && speech.interim ? `${value} ${speech.interim}`.trim() : value}
          onChange={(e) => {
            if (micActive) {
              // Manual edit during dictation: rebase so we don't double-append.
              baseRef.current = e.target.value;
              speech.reset();
            }
            onChange(e.target.value);
          }}
          disabled={disabled}
          rows={7}
          placeholder="Type your answer here, or tap the mic to speak it…"
          className="w-full resize-y rounded-xl border border-white/[0.08] bg-ink-900/60 p-4 text-[15px] leading-relaxed text-slate-100 placeholder:text-slate-600 focus-visible:border-accent/40 disabled:opacity-60"
        />
        {micActive && (
          <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-200">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-400" />
            </span>
            Listening
          </span>
        )}
      </div>

      {speech.error && (
        <p className="text-xs text-rose-300">
          Microphone error: {speech.error}. You can still type your answer.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {speech.supported ? (
          <button
            type="button"
            onClick={toggleMic}
            disabled={disabled}
            aria-pressed={micActive}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-50 ${
              micActive
                ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                : 'border-white/10 bg-white/[0.03] text-slate-200 hover:bg-white/[0.06]'
            }`}
          >
            <MicIcon active={micActive} />
            {micActive ? 'Stop' : 'Speak'}
          </button>
        ) : (
          <span className="text-xs text-slate-500">
            Voice input isn&apos;t supported in this browser — typing works fine.
          </span>
        )}

        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit}
          className="ml-auto inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-ink-950 transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-40"
        >
          Submit answer
        </button>
      </div>
    </div>
  );
}

function MicIcon({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect
        x="9"
        y="3"
        width="6"
        height="11"
        rx="3"
        stroke="currentColor"
        strokeWidth="2"
        fill={active ? 'currentColor' : 'none'}
      />
      <path
        d="M5 11a7 7 0 0 0 14 0M12 18v3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
