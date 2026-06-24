'use client';

/**
 * useSpeechRecognition
 *
 * A small React hook around the browser `SpeechRecognition` API with graceful
 * capability detection. If the API is unavailable (e.g. Firefox), `supported`
 * is false and the consuming UI falls back to plain text entry.
 *
 * The hook accumulates *finalised* transcript chunks and exposes the current
 * *interim* chunk separately, so the UI can show live partial text while a
 * user is still speaking.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  SpeechRecognitionInstance,
  SpeechRecognitionEvent,
  SpeechRecognitionErrorEvent,
} from '@/lib/speech-types';

export interface UseSpeechRecognitionResult {
  /** Whether the browser supports SpeechRecognition at all. */
  supported: boolean;
  /** Whether we are actively listening right now. */
  listening: boolean;
  /** Finalised transcript accumulated this session. */
  transcript: string;
  /** The current in-progress (not yet finalised) chunk. */
  interim: string;
  /** Last error code from the API, if any. */
  error: string | null;
  start: () => void;
  stop: () => void;
  /** Reset the accumulated transcript (e.g. when moving to a new question). */
  reset: () => void;
}

function getRecognitionCtor() {
  if (typeof window === 'undefined') return undefined;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition;
}

export function useSpeechRecognition(lang = 'en-US'): UseSpeechRecognitionResult {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  // Track intent so the auto-restart logic doesn't fight an explicit stop().
  const wantListeningRef = useRef(false);

  useEffect(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setSupported(false);
      return;
    }
    setSupported(true);

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (!result) continue;
        const text = result[0]?.transcript ?? '';
        if (result.isFinal) finalChunk += text;
        else interimChunk += text;
      }
      if (finalChunk) {
        setTranscript((prev) => (prev ? `${prev} ${finalChunk.trim()}` : finalChunk.trim()));
      }
      setInterim(interimChunk);
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      // "no-speech"/"aborted" are benign and self-recover; surface the rest.
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setError(event.error);
      }
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        wantListeningRef.current = false;
        setListening(false);
      }
    };

    recognition.onend = () => {
      // The API stops itself periodically; restart if the user still wants it.
      if (wantListeningRef.current) {
        try {
          recognition.start();
        } catch {
          // Already started / transient — ignore.
        }
      } else {
        setListening(false);
        setInterim('');
      }
    };

    recognitionRef.current = recognition;

    return () => {
      wantListeningRef.current = false;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      try {
        recognition.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    };
  }, [lang]);

  const start = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    setError(null);
    wantListeningRef.current = true;
    try {
      recognition.start();
      setListening(true);
    } catch {
      // start() throws if already running — treat as already listening.
      setListening(true);
    }
  }, []);

  const stop = useCallback(() => {
    const recognition = recognitionRef.current;
    wantListeningRef.current = false;
    setListening(false);
    setInterim('');
    if (recognition) {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    }
  }, []);

  const reset = useCallback(() => {
    setTranscript('');
    setInterim('');
    setError(null);
  }, []);

  return { supported, listening, transcript, interim, error, start, stop, reset };
}
