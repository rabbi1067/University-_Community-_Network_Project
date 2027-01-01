import { Link } from 'react-router-dom';

export function BrandLogo({
  to = '/',
  full = true,
  compact = false,
  subtitle = 'Southeast University',
}: {
  to?: string;
  full?: boolean;
  compact?: boolean;
  subtitle?: string;
}) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 shrink-0 min-w-0 max-w-full group">
      <img
        src="/assets/ucn-logo.svg"
        alt="UCN logo"
        className="w-9 h-9 rounded-xl shadow-md shadow-emerald-950/30 transition-transform duration-200 group-hover:scale-105 shrink-0"
      />
      <div className="leading-tight min-w-0">
        <div
          className={`font-extrabold tracking-tight text-[var(--ink)] truncate ${
            compact ? 'text-xs' : 'text-sm sm:text-[15px] whitespace-nowrap'
          }`}
        >
          {compact ? 'UCN · SEU' : full ? 'University Community Network' : 'UCN'}
        </div>
        <div className="text-[11px] font-semibold text-[var(--muted)] truncate hidden sm:block">
          {subtitle}
        </div>
      </div>
    </Link>
  );
}
