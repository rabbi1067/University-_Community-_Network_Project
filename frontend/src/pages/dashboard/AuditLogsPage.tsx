import { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, Download, ExternalLink, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, readCached } from '../../lib/api';
import { formatDateTime, sortLatest } from '../../lib/media';
import { EmptyState, PaginationBar, SkeletonTable, StatusPill } from '../../components/ui/UiPrimitives';
import type { AuditLogItem } from '../../lib/types';

interface RetentionInfo {
  days: number;
  totalLogs: number;
  oldestLogAt?: string | null;
  purgedNow?: number;
  allowedDays: number[];
}

const RETENTION_OPTIONS: Array<{ days: number; label: string }> = [
  { days: 30, label: '1 Month (30d)' },
  { days: 90, label: '3 Months (90d)' },
  { days: 180, label: '6 Months (180d)' },
  { days: 365, label: '1 Year (365d)' },
];

function routeForLog(log: AuditLogItem): string {
  const t = `${log.resourceType || ''} ${log.action || ''}`.toUpperCase();
  if (t.includes('AUTH') || t.includes('LOGIN')) return '/dashboard/users';
  if (t.includes('USER')) return '/dashboard/users';
  if (t.includes('MEMBER')) return '/dashboard/members';
  if (t.includes('FINANCE') || t.includes('DONATION') || t.includes('EXPENSE')) return '/dashboard/finance';
  if (t.includes('VERIF')) return '/dashboard/verifications';
  if (t.includes('COMMITTEE')) return '/dashboard/committee';
  if (t.includes('NOTICE')) return '/dashboard/notices';
  if (t.includes('BLOG')) return '/dashboard/blog';
  if (t.includes('EVENT') || t.includes('CAMPAIGN')) return '/dashboard/activities';
  return '/dashboard';
}

export function AuditLogsPage() {
  const { associationId, hasRole } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const isSuper = hasRole('SUPER_ADMIN');

  const queryPath = useMemo(() => {
    const params = new URLSearchParams();
    if (associationId && associationId !== 'ALL') params.set('associationId', associationId);
    params.set('limit', '300');
    return `/admin/audit-logs?${params.toString()}`;
  }, [associationId]);

  const [logs, setLogs] = useState<AuditLogItem[]>(() => {
    const cached = readCached<AuditLogItem[] | { items?: AuditLogItem[] }>(queryPath);
    if (!cached) return [];
    const arr = Array.isArray(cached) ? cached : (cached?.items || []);
    return sortLatest(arr, ['occurredAt', 'createdAt']);
  });
  const [category, setCategory] = useState('ALL');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(logs.length === 0);
  const [refreshing, setRefreshing] = useState(false);

  // Super Admin rolling retention state
  const [retention, setRetention] = useState<RetentionInfo | null>(() =>
    readCached<RetentionInfo>('/admin/audit-logs/retention')
  );
  const [savingRetention, setSavingRetention] = useState(false);

  const loadLogs = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await api.get<AuditLogItem[] | { items?: AuditLogItem[] }>(queryPath);
      const arr = Array.isArray(res) ? res : (res?.items || []);
      setLogs(sortLatest(arr, ['occurredAt', 'createdAt']));
    } catch (err: any) {
      if (isManual) showToast(err?.message || 'Could not load audit logs.', true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [queryPath, showToast]);

  const loadRetention = useCallback(async () => {
    if (!isSuper) return;
    try {
      const info = await api.get<RetentionInfo>('/admin/audit-logs/retention');
      setRetention(info);
    } catch { /* ignore */ }
  }, [isSuper]);

  useEffect(() => {
    const cached = readCached<AuditLogItem[] | { items?: AuditLogItem[] }>(queryPath);
    if (cached) {
      const arr = Array.isArray(cached) ? cached : (cached?.items || []);
      setLogs(sortLatest(arr, ['occurredAt', 'createdAt']));
      setLoading(false);
    }
    loadLogs();
    loadRetention();
  }, [queryPath, loadLogs, loadRetention]);

  const handleRetentionChange = async (days: number) => {
    if (savingRetention || retention?.days === days) return;
    setSavingRetention(true);
    try {
      const updated = await api.put<RetentionInfo>('/admin/audit-logs/retention', { days });
      setRetention(updated);
      showToast(
        `Rolling retention set to ${days} days${updated.purgedNow ? ` (${updated.purgedNow} old logs purged)` : ''}.`
      );
      loadLogs();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update retention policy.', true);
    } finally {
      setSavingRetention(false);
    }
  };

  const categories = useMemo(() => {
    const s = new Set<string>(['ALL']);
    logs.forEach((l) => { if (l.resourceType) s.add(l.resourceType.toUpperCase()); });
    return Array.from(s);
  }, [logs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((l) => {
      const cOk = category === 'ALL' || String(l.resourceType || '').toUpperCase() === category;
      const qOk =
        !q ||
        `${l.action} ${l.resourceType} ${l.actorName || ''} ${l.actorEmail || ''} ${l.actorRole || ''} ${l.targetName || ''} ${l.reason || ''} ${l.associationName || ''}`
          .toLowerCase()
          .includes(q);
      return cOk && qOk;
    });
  }, [logs, category, query]);

  useEffect(() => { setPage(0); }, [category, query, pageSize]);

  const visible = filtered.slice(page * pageSize, page * pageSize + pageSize);

  const exportCsv = () => {
    const header = ['Time', 'Action', 'Resource', 'Actor', 'Email', 'Role', 'Association', 'Reason'];
    const rows = filtered.map((l) => [
      l.occurredAt || '',
      l.action || '',
      l.resourceType || '',
      l.actorName || '',
      l.actorEmail || '',
      l.actorRole || '',
      l.associationName || '',
      (l.reason || '').replaceAll('\n', ' '),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ucn-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Audit logs exported as CSV.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Audit &amp; Activity Logs</h1>
          <p className="text-sm text-[var(--muted)]">
            Live database trail of sign-ins, registrations, approvals, finance actions, role changes, and deletions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadLogs(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--primary)] transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!filtered.length}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white accent-gradient disabled:opacity-40 hover:brightness-110 transition"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Super Admin ONLY Rolling Retention Policy */}
      {isSuper && (
        <section className="glass-card rounded-2xl p-4 border-l-4 border-l-[var(--primary)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] grid place-items-center shrink-0">
              <Clock className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-extrabold text-[var(--ink)]">Auto-Retention Policy (Rolling Window)</h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[var(--primary-soft)] text-[var(--primary)]">
                  <ShieldCheck className="w-3 h-3" /> Super Admin Only
                </span>
              </div>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Every day, logs older than the selected window are automatically deleted from the database, rolling forward continuously.
                {retention ? (
                  <>
                    {' '}Stored: <strong className="text-[var(--ink)]">{retention.totalLogs}</strong> logs
                    {retention.oldestLogAt ? ` · Oldest: ${formatDateTime(retention.oldestLogAt)}` : ''}.
                  </>
                ) : null}
              </p>
            </div>
          </div>
          <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl p-1 bg-[var(--surface-alt)] border border-[var(--line)] shrink-0">
            {RETENTION_OPTIONS.map((opt) => {
              const active = (retention?.days ?? 90) === opt.days;
              return (
                <button
                  key={opt.days}
                  type="button"
                  disabled={savingRetention}
                  onClick={() => handleRetentionChange(opt.days)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap transition ${
                    active
                      ? 'accent-gradient text-white shadow-sm'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  } disabled:opacity-50`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Search & Category Filter */}
      <div className="glass-card rounded-2xl p-3 flex flex-col gap-3">
        <div className="relative md:w-96">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search login, user email, action, actor, reason..."
            className="w-full rounded-xl pl-9 pr-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-emerald-500/35"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-3 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                category === c ? 'accent-gradient text-white' : 'bg-[var(--surface-alt)] text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <SkeletonTable rows={8} />
      ) : visible.length === 0 ? (
        <EmptyState title="No matching activity logs" subtitle="New logins, registrations, and governance actions appear here in real time." />
      ) : (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)] bg-[var(--surface-alt)]/60">
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-3">Action</th>
                  <th className="py-3 px-3">Actor</th>
                  <th className="py-3 px-3">Details / Reason</th>
                  <th className="py-3 px-4 text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {visible.map((l) => (
                  <tr key={l.id} className="hover:bg-[var(--surface-alt)]/40 transition-colors">
                    <td className="py-3 px-4 text-xs text-[var(--muted)] whitespace-nowrap">{formatDateTime(l.occurredAt)}</td>
                    <td className="py-3 px-3">
                      <StatusPill
                        status={
                          /DELETE|BLOCK|REJECT|SUSPEND/.test(l.action)
                            ? 'REJECTED'
                            : /APPROVE|CREATE|VERIFY|LOGIN|REGISTER/.test(l.action)
                            ? 'ACTIVE'
                            : 'INFO'
                        }
                        label={l.action.replaceAll('_', ' ')}
                      />
                    </td>
                    <td className="py-3 px-3 text-xs">
                      <p className="font-bold text-[var(--ink)]">{l.actorName || l.actorEmail || 'System'}</p>
                      <p className="text-[var(--muted)] truncate max-w-[200px]">
                        {[l.actorRole, l.actorEmail || l.associationName].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-xs max-w-xs">
                      <p className="font-bold text-[var(--ink)] truncate">{l.targetName || l.resourceType}</p>
                      {l.reason && <p className="text-[var(--muted)] line-clamp-2">{l.reason}</p>}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => navigate(l.targetRoute || routeForLog(l))}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-[var(--primary)] hover:bg-[var(--primary-soft)] transition"
                      >
                        View <ExternalLink className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {filtered.length > 0 && (
        <PaginationBar total={filtered.length} page={page} pageSize={pageSize} onPage={setPage} onSize={setPageSize} />
      )}
    </div>
  );
}
