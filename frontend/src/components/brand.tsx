import Link from 'next/link';

export function BrandMark({
  href = '/',
  light = false,
  compact = false,
}: {
  href?: string;
  light?: boolean;
  compact?: boolean;
}) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5" aria-label="SareeFlow home">
      <span className={`shrink-0 ${light ? 'text-brand-100' : 'text-brand-700'}`} aria-hidden>
        <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7">
          <path
            d="M5 4c3.2 2.4 3.2 4.6 0 7s-3.2 4.6 0 7M10.5 4c3.2 2.4 3.2 4.6 0 7s-3.2 4.6 0 7M16 4c3.2 2.4 3.2 4.6 0 7s-3.2 4.6 0 7"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path d="M20.5 5v14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={`font-display text-[22px] font-semibold tracking-tight ${light ? 'text-white' : 'text-ink'}`}
          >
            Saree<span className={light ? 'text-brand-200' : 'text-brand-500'}>Flow</span>
          </span>
          <span
            className={`mt-1 text-[9px] font-bold uppercase tracking-[0.22em] ${
              light ? 'text-brand-200/80' : 'text-brand-400'
            }`}
          >
            Saree boutique
          </span>
        </span>
      )}
    </Link>
  );
}
