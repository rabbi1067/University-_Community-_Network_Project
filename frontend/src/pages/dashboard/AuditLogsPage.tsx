import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, ExternalLink, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api } from '../../lib/api';
import { formatDateTime, sortLatest } from '../../lib/media';
import { EmptyState, PaginationBar, StatusPill } from '../../components/ui/UiPrimitives';
import type { AuditLogItem } from '../../lib/types';

function routeForLog(log: AuditLogItem): string {
  const t = `${log.resourceType || ''} ${log.action || ''}`.toUpperCase();
  if (t.includes('USER')) return '/dashboard/users';
  if (t.includes('MEMBER')) return '/dashboard/members';
  if (t.includes('FINANCE') || t.includes('DONATION')) return '/dashboard/finance';
  if (t.includes('VERIF')) return '/dashboard/verifications';
  if (t.includes('COMMITTEE')) return '/dashboard/committee';
  if (t.includes('NOTICE')) return '/dashboard/notices';
  if (t.includes('BLOG')) return '/dashboard/blog';
  if (t.includes('EVENT') || t.includes('CAMPAIGN')) return '/dashboard/activities';
  return '/dashboard';
}

export function AuditLogsPage() {
  const { associationId } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [category, setCategory] = useState('ALL');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const q = associationId && associationId !== 'ALL' ? `?associationId=${encodeURIComponent(associationId)}&page=0&size=100` : '?page=0&size=100';
      const res = await api.get<AuditLogItem[] | { items?: AuditLogItem[] }>(`/admin/audit-logs${q}`);
      const arr = Array.isArray(res) ? res : (res?.items || []);
      setLogs(sortLatest(arr, ['occurredAt', 'createdAt']));
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [associationId]);

  useEffect(() => { loadLogs(); }, [loadLogs]);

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
        `${l.action} ${l.resourceType} ${l.actorName || ''} ${l.targetName || ''} ${l.reason || ''} ${l.associationName || ''}`
          .toLowerCase()
          .includes(q);
      return cOk && qOk;
    });
  }, [logs, category, query]);

  useEffect(() => { setPage(0); }, [category, query, pageSize]);

  const visible = filtered.slice(page * pageSize, page * pageSize + pageSize);

  const exportCsv = () => {
    const header = ['Time', 'Action', 'Resource', 'Actor', 'Target', 'Association', 'Reason'];
    const rows = filtered.map((l) => [
      l.occurredAt || '',
      l.action || '',
      l.resourceType || '',
      l.actorName || '',
      l.targetName || '',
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
          <h1 className="font-display text-3xl font-bold">Audit Logs</h1>
          <p className="text-sm text-[var(--muted)]">Append-only security trail for all sensitive admin, membership, finance, and delete actions.</p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={!filtered.length}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white accent-gradient disabled:opacity-40 hover:brightness-110 transition"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="glass-card rounded-2xl p-3 flex flex-col gap-3">
        <div className="relative md:w-80">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search action, actor, reason..."
            className="w-full rounded-xl pl-9 pr-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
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
        <div className="text-sm text-[var(--muted)]">Loading audit trail...</div>
      ) : visible.length === 0 ? (
        <EmptyState title="No audit logs found" />
      ) : (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)] bg-[var(--surface-alt)]/60">
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-3">Action</th>
                  <th className="py-3 px-3">Actor</th>
                  <th className="py-3 px-3">Target / Reason</th>
                  <th className="py-3 px-4 text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {visible.map((l) => (
                  <tr key={l.id} className="hover:bg-[var(--surface-alt)]/40">
                    <td className="py-3 px-4 text-xs text-[var(--muted)] whitespace-nowrap">{formatDateTime(l.occurredAt)}</td>
                    <td className="py-3 px-3">
                      <StatusPill
                        status={/DELETE|BLOCK|REJECT|SUSPEND/.test(l.action) ? 'REJECTED' : /APPROVE|CREATE|VERIFY/.test(l.action) ? 'ACTIVE' : 'INFO'}
                        label={l.action.replaceAll('_', ' ')}
                      />
                    </td>
                    <td className="py-3 px-3 text-xs">
                      <p className="font-bold text-[var(--ink)]">{l.actorName || 'System'}</p>
                      <p className="text-[var(--muted)]">{l.actorRole || l.associationName || '—'}</p>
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
