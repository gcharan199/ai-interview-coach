/**
 * ScoreBar — a labelled 0–10 horizontal meter for one rubric dimension.
 * Colour shifts from warm (low) to accent (high) so scores read at a glance.
 */

interface ScoreBarProps {
  label: string;
  value: number; // 0–10
  description?: string;
}

function barColor(value: number): string {
  if (value >= 8) return 'bg-accent';
  if (value >= 6) return 'bg-teal-400';
  if (value >= 4) return 'bg-amber-400';
  return 'bg-rose-400';
}

export function ScoreBar({ label, value, description }: ScoreBarProps) {
  const pct = Math.max(0, Math.min(100, value * 10));
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-slate-200" title={description}>
          {label}
        </span>
        <span className="font-mono text-sm tabular-nums text-slate-400">
          {value}
          <span className="text-slate-600">/10</span>
        </span>
      </div>
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]"
        role="meter"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={10}
        aria-label={`${label}: ${value} out of 10`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-700 ease-out ${barColor(value)}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
