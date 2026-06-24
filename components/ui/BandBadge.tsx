/**
 * BandBadge — a coloured pill for an overall performance band.
 */

import type { Band } from '@/lib/rubric';

const BAND_STYLES: Record<Band, string> = {
  'Needs Work': 'border-rose-400/30 bg-rose-400/10 text-rose-200',
  Developing: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
  Solid: 'border-sky-400/30 bg-sky-400/10 text-sky-200',
  Strong: 'border-teal-400/30 bg-teal-400/10 text-teal-200',
  Exceptional: 'border-accent/40 bg-accent/15 text-accent',
};

export function BandBadge({ band, className = '' }: { band: Band; className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${BAND_STYLES[band]} ${className}`}
    >
      {band}
    </span>
  );
}
