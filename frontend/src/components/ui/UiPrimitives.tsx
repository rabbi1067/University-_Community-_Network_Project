import { useEffect, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { optimizeImageUrl } from '../../lib/media';

export function StatusPill({
  status,
  label,
  overlay = false,
}: {
  status?: string;
  label?: string;
  overlay?: boolean;
}) {
  const s = String(status || '').toUpperCase();
  const isOk = ['ACTIVE', 'APPROVED', 'VERIFIED', 'PUBLISHED', 'OPEN', 'RESOLVED', 'CONFIRMED', 'COMPLETED'].includes(s);
  const isWarn = ['PENDING', 'UNDER_REVIEW', 'REVIEW', 'ONBOARDING', 'ONGOING', 'SUBMITTED', 'WAITLISTED', 'CLAIM_PENDING', 'URGENT'].includes(s);
  const isBad = ['REJECTED', 'SUSPENDED', 'BLOCKED', 'CANCELLED', 'CLOSED', 'REMOVED', 'ARCHIVED', 'DEACTIVATED', 'EXPIRED'].includes(s);

  const cls = overlay
    ? isOk
      ? 'bg-emerald-700/95 text-white border border-emerald-300/40 shadow-md backdrop-blur-sm'
      : isWarn
      ? 'bg-amber-600/95 text-white border border-amber-200/45 shadow-md backdrop-blur-sm'
      : isBad
      ? 'bg-rose-700/95 text-white border border-rose-300/40 shadow-md backdrop-blur-sm'
      : 'bg-slate-800/90 text-white border border-white/25 shadow-md backdrop-blur-sm'
    : isOk
    ? 'bg-[var(--primary-soft)] text-[var(--primary)] border border-emerald-600/20 dark:border-emerald-400/25'
    : isWarn
    ? 'bg-[var(--warn-soft)] text-[var(--warn)] border border-amber-600/25 dark:border-amber-400/30'
    : isBad
    ? 'bg-[var(--danger-soft)] text-[var(--danger)] border border-rose-600/25 dark:border-rose-400/30'
    : 'bg-[var(--info-soft)] text-[var(--info)] border border-blue-600/20 dark:border-blue-400/25';

  const dot = overlay
    ? 'bg-white'
    : isOk
    ? 'bg-emerald-600 dark:bg-emerald-400'
    : isWarn
    ? 'bg-amber-600 dark:bg-amber-400'
    : isBad
    ? 'bg-rose-600 dark:bg-rose-400'
    : 'bg-blue-600 dark:bg-blue-400';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold tracking-wide uppercase whitespace-nowrap ${cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} aria-hidden="true" />
      {label || s.replaceAll('_', ' ') || 'INFO'}
    </span>
  );
}

export function EmptyState({
  title,
  subtitle = 'New updates will appear here once published from the database.',
  icon,
  action,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl p-6 text-center flex flex-col items-center justify-center gap-2 col-span-full border border-dashed border-emerald-800/20 dark:border-emerald-400/20 bg-gradient-to-br from-emerald-500/[0.06] via-[var(--surface)] to-teal-500/[0.06]">
      <div className="w-10 h-10 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] grid place-items-center mb-0.5 shadow-sm">
        {icon || <span className="w-2.5 h-2.5 rounded-full bg-[var(--primary)]" />}
      </div>
      <p className="text-sm font-extrabold text-[var(--ink)]">{title}</p>
      <p className="text-xs text-[var(--muted)] max-w-md leading-relaxed">{subtitle}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export type KpiTone = 'emerald' | 'sky' | 'rose' | 'amber' | 'indigo' | 'teal';

const KPI_TONE_STYLES: Record<KpiTone, { card: string; bar: string; badge: string }> = {
  emerald: {
    card: 'bg-gradient-to-br from-emerald-50/95 via-white/95 to-teal-50/80 border-emerald-200/80 dark:from-emerald-950/55 dark:via-[var(--surface)] dark:to-teal-950/35 dark:border-emerald-500/25',
    bar: 'from-emerald-600 to-teal-500',
    badge: 'bg-emerald-600 text-white shadow-emerald-700/25',
  },
  sky: {
    card: 'bg-gradient-to-br from-sky-50/95 via-white/95 to-blue-50/80 border-sky-200/80 dark:from-sky-950/55 dark:via-[var(--surface)] dark:to-blue-950/35 dark:border-sky-500/25',
    bar: 'from-sky-600 to-cyan-500',
    badge: 'bg-sky-600 text-white shadow-sky-700/25',
  },
  rose: {
    card: 'bg-gradient-to-br from-rose-50/95 via-white/95 to-orange-50/75 border-rose-200/80 dark:from-rose-950/55 dark:via-[var(--surface)] dark:to-orange-950/30 dark:border-rose-500/25',
    bar: 'from-rose-600 to-orange-500',
    badge: 'bg-rose-600 text-white shadow-rose-700/25',
  },
  amber: {
    card: 'bg-gradient-to-br from-amber-50/95 via-white/95 to-yellow-50/75 border-amber-200/80 dark:from-amber-950/55 dark:via-[var(--surface)] dark:to-yellow-950/30 dark:border-amber-500/25',
    bar: 'from-amber-500 to-orange-500',
    badge: 'bg-amber-500 text-slate-950 shadow-amber-700/20',
  },
  indigo: {
    card: 'bg-gradient-to-br from-indigo-50/95 via-white/95 to-violet-50/75 border-indigo-200/80 dark:from-indigo-950/55 dark:via-[var(--surface)] dark:to-violet-950/35 dark:border-indigo-500/25',
    bar: 'from-indigo-600 to-violet-500',
    badge: 'bg-indigo-600 text-white shadow-indigo-700/25',
  },
  teal: {
    card: 'bg-gradient-to-br from-teal-50/95 via-white/95 to-cyan-50/80 border-teal-200/80 dark:from-teal-950/55 dark:via-[var(--surface)] dark:to-cyan-950/35 dark:border-teal-500/25',
    bar: 'from-teal-600 to-cyan-500',
    badge: 'bg-teal-600 text-white shadow-teal-700/25',
  },
};

export function KpiCard({
  value,
  label,
  sub,
  icon,
  tone,
  accent,
}: {
  value: string | number;
  label: string;
  sub?: string;
  icon?: ReactNode;
  tone?: KpiTone;
  accent?: string;
}) {
  const inferredTone: KpiTone =
    tone ||
    (accent?.includes('rose') || accent?.includes('red')
      ? 'rose'
      : accent?.includes('sky') || accent?.includes('cyan')
      ? 'sky'
      : accent?.includes('amber') || accent?.includes('yellow')
      ? 'amber'
      : accent?.includes('indigo') || accent?.includes('violet')
      ? 'indigo'
      : 'emerald');
  const st = KPI_TONE_STYLES[inferredTone];
  return (
    <div className={`rounded-2xl border overflow-hidden shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${st.card}`}>
      <div className={`h-1 w-full bg-gradient-to-r ${accent || st.bar}`} />
      <div className="p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)] truncate">{label}</p>
          <p className="font-display text-3xl font-bold mt-0.5 text-[var(--ink)] leading-tight">{value}</p>
          {sub && <p className="text-[11px] font-semibold text-[var(--muted)] mt-1 truncate">{sub}</p>}
        </div>
        {icon && (
          <div className={`w-11 h-11 rounded-2xl grid place-items-center shrink-0 shadow-md ${st.badge}`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

export function CoverMedia({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
  variant = 'emerald',
}: {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  variant?: 'emerald' | 'teal' | 'sky' | 'indigo' | 'amber' | 'rose';
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const resolved = optimizeImageUrl(src);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [resolved]);

  if (resolved && !failed) {
    return (
      <div className="relative w-full h-full overflow-hidden">
        {!loaded && <div className="absolute inset-0 skeleton" aria-hidden="true" />}
        <img
          src={resolved}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`${className} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>
    );
  }

  const grads: Record<string, string> = {
    emerald: 'from-emerald-900 via-teal-800 to-emerald-700',
    teal: 'from-teal-900 via-cyan-800 to-emerald-700',
    sky: 'from-slate-900 via-sky-900 to-teal-800',
    indigo: 'from-slate-900 via-indigo-900 to-teal-900',
    amber: 'from-stone-900 via-amber-900 to-emerald-900',
    rose: 'from-slate-900 via-rose-900 to-amber-900',
  };

  return (
    <div className={`relative w-full h-full bg-gradient-to-br ${grads[variant]} flex items-end p-4 overflow-hidden`}>
      <div className="absolute -top-8 -right-8 w-28 h-28 rounded-full bg-emerald-300/15 blur-xl" />
      <div className="absolute -bottom-6 -left-6 w-24 h-24 rounded-full bg-teal-300/15 blur-lg" />
      <span className="relative text-xs font-extrabold uppercase tracking-wider text-emerald-100/85 line-clamp-2">
        {fallbackTitle || alt}
      </span>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`animate-modal glass-card bg-[var(--surface-solid)] w-full ${maxWidth} rounded-2xl p-6 max-h-[90vh] overflow-y-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        {title ? (
          <div className="flex items-start justify-between gap-3 mb-4">
            <h3 className="text-lg font-extrabold text-[var(--ink)]">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
}

export function ConfirmDeleteModal({
  open,
  title,
  description,
  requireReason = false,
  confirmLabel = 'Confirm Delete',
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  requireReason?: boolean;
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const [word, setWord] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const canSubmit = word.trim().toUpperCase() === 'DELETE' && (!requireReason || reason.trim().length > 0);

  useEffect(() => {
    if (!open) { setWord(''); setReason(''); setBusy(false); }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || busy) return;
    setBusy(true);
    try {
      await onConfirm(reason.trim());
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-[var(--muted)]">{description}</p>
        {requireReason && (
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1.5">
              Audit Reason
            </label>
            <textarea
              required
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why this record is being deleted..."
              className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-red-500/40"
            />
          </div>
        )}
        <div>
          <label className="block text-xs font-bold text-[var(--muted)] mb-1.5">
            Type <span className="text-red-500 font-extrabold">DELETE</span> to unlock confirmation
          </label>
          <input
            type="text"
            autoComplete="off"
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder="DELETE"
            className="w-full rounded-xl px-3.5 py-2.5 text-sm font-extrabold tracking-wider bg-[var(--bg)] border border-red-500/50 text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-red-500/40"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface-alt)] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit || busy}
            className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-red-600 to-rose-700 disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 transition"
          >
            {busy ? 'Deleting...' : confirmLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function PaginationBar({
  total,
  page,
  pageSize,
  onPage,
  onSize,
  sizes = [10, 20, 50],
}: {
  total: number;
  page: number;
  pageSize: number;
  onPage: (next: number) => void;
  onSize: (size: number) => void;
  sizes?: number[];
}) {
  if (total <= pageSize) return null;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(0, page), totalPages - 1);
  const from = total === 0 ? 0 : safePage * pageSize + 1;
  const to = Math.min(total, (safePage + 1) * pageSize);

  return (
    <div className="glass-card rounded-xl px-4 py-2.5 mt-3 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-[var(--muted)]">
      <div className="flex items-center gap-3">
        <span>Showing <strong className="text-[var(--ink)]">{from}–{to}</strong> of <strong className="text-[var(--ink)]">{total}</strong></span>
        <select
          value={pageSize}
          onChange={(e) => onSize(Number(e.target.value))}
          aria-label="Rows per page"
          className="rounded-lg px-2 py-1 bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] font-bold"
        >
          {sizes.map((s) => <option key={s} value={s}>{s} / page</option>)}
        </select>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={safePage <= 0}
          onClick={() => onPage(safePage - 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--line)] text-[var(--ink)] disabled:opacity-40 hover:bg-[var(--surface-alt)] transition"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Prev
        </button>
        <span className="font-extrabold text-[var(--ink)] px-1">{safePage + 1} / {totalPages}</span>
        <button
          type="button"
          disabled={safePage >= totalPages - 1}
          onClick={() => onPage(safePage + 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--line)] text-[var(--ink)] disabled:opacity-40 hover:bg-[var(--surface-alt)] transition"
        >
          Next <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function IconBtn({
  title,
  onClick,
  variant = 'default',
  children,
}: {
  title: string;
  onClick: () => void;
  variant?: 'default' | 'primary' | 'warn' | 'danger';
  children: ReactNode;
}) {
  const styles = {
    default: 'border-[var(--line)] text-[var(--ink)] hover:border-[var(--primary)] hover:text-[var(--primary)] hover:bg-[var(--primary-soft)]',
    primary: 'border-transparent bg-[var(--primary-soft)] text-[var(--primary)] hover:bg-emerald-600 hover:text-white',
    warn: 'border-transparent bg-[var(--warn-soft)] text-[var(--warn)] hover:brightness-110',
    danger: 'border-transparent bg-[var(--danger-soft)] text-[var(--danger)] hover:bg-red-600 hover:text-white',
  };
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`w-8 h-8 rounded-lg border inline-grid place-items-center shrink-0 transition-all duration-150 hover:-translate-y-0.5 ${styles[variant]}`}
    >
      {children}
    </button>
  );
}

export function SkeletonCards({ count = 6, height = 'h-56' }: { count?: number; height?: string }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`glass-card rounded-2xl overflow-hidden ${height} flex flex-col`}>
          <div className="h-32 skeleton shrink-0" />
          <div className="p-4 space-y-2.5 flex-1">
            <div className="h-3 w-20 rounded-full skeleton" />
            <div className="h-4 w-3/4 rounded-full skeleton" />
            <div className="h-3 w-1/2 rounded-full skeleton" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 6 }: { rows?: number }) {
  return (
    <div className="glass-card rounded-2xl overflow-hidden p-4 space-y-3" aria-busy="true">
      <div className="h-8 w-full rounded-xl skeleton" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 w-full rounded-xl skeleton" />
      ))}
    </div>
  );
}
