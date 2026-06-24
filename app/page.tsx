import Link from 'next/link';
import { InterviewApp } from '@/components/InterviewApp';

export default function HomePage() {
  return (
    <main className="relative flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-6">
        <Link href="/" className="flex items-center gap-2.5 font-semibold text-white">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent/15 text-accent ring-1 ring-accent/30">
            {/* simple waveform mark */}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M4 12h2M8 7v10M12 4v16M16 8v8M20 11h0"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="tracking-tight">
            AI Interview <span className="text-accent">Coach</span>
          </span>
        </Link>
        <a
          href="https://github.com/charangoriparthi/ai-interview-coach"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-slate-400 transition-colors hover:text-white"
        >
          GitHub
        </a>
      </header>

      <div className="flex flex-1 items-center justify-center px-5 py-10 sm:py-16">
        <InterviewApp />
      </div>

      <footer className="mx-auto w-full max-w-5xl px-5 py-6 text-center text-xs text-slate-600">
        Built with Next.js + Google Gemini · feedback is AI-generated and for
        practice only.
      </footer>
    </main>
  );
}
