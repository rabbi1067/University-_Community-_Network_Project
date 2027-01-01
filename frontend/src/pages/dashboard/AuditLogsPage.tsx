import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Clock,
  Download,
  Globe,
  LogIn,
  Monitor,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api } from '../../lib/api';
import { formatDhakaTime12h, sortLatest } from '../../lib/media';
import { EmptyState, KpiCard, Modal, PaginationBar, SkeletonTable, StatusPill } from '../../components/ui/UiPrimitives';
import type { AuditLogItem } from '../../lib/types';

interface RetentionInfo {
  days: number;
  totalLogs: number;
  loginsToday?: number;
  changesToday?: number;
  oldestLogAt?: string | null;
  purgedNow?: number;
  allowedDays: number[];
}

const RETENTION_OPTIONS: Array<{ days: number; label: string }> = [
  { days: 30, label: '1 Month' },
  { days: 90, label: '3 Months' },
  { days: 180, label: '6 Months' },
  { days: 365, label: '1 Year' },
];

const ROLE_TAGS = [
  { value: 'ALL', label: 'All Roles' },
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
  { value: 'CENTRAL_ADMIN', label: 'Central Admin' },
  { value: 'ASSOCIATION_ADMIN', label: 'Assoc Admin' },
  { value: 'TREASURER', label: 'Treasurer' },
  { value: 'COMMITTEE_MEMBER', label: 'Committee' },
  { value: 'STUDENT', label: 'Student' },
  { value: 'ALUMNI', label: 'Alumni' },
];

const ACTION_GROUPS = [
  { value: 'ALL', label: 'All Actions' },
  { value: 'AUTH', label: 'Logins & Auth' },
  { value: 'EDITS', label: 'Edits & Roles' },
  { value: 'APPROVALS', label: 'Approvals' },
  { value: 'DANGER', label: 'Deletes & Blocks' },
];

const DATE_WINDOWS = [
  { value: '0', label: 'All Time' },
  { value: '1', label: 'Today' },
  { value: '7', label: 'Last 7 Days' },
  { value: '30', label: 'Last 30 Days' },
];

function routeForLog(log: AuditLogItem): string {
  if (log.targetRoute && log.targetRoute.startsWith('/dashboard')) return log.targetRoute;
  const t = `${log.resourceType || ''} ${log.action || ''}`.toUpperCase();
  if (t.includes('AUDIT') || t.includes('RETENTION')) return '/dashboard/audit-logs';
  if (t.includes('AUTH') || t.includes('LOGIN') || t.includes('LOGOUT')) return '/dashboard/users';
  if (t.includes('USER')) return '/dashboard/users';
  if (t.includes('MEMBER')) return '/dashboard/members';
  if (t.includes('FINANCE') || t.includes('DONATION') || t.includes('EXPENSE')) return '/dashboard/finance';
  if (t.includes('VERIF')) return '/dashboard/verifications';
  if (t.includes('COMMITTEE')) return '/dashboard/committee';
  if (t.includes('NOTICE')) return '/dashboard/notices';
  if (t.includes('BLOG')) return '/dashboard/blog';
  if (t.includes('EVENT') || t.includes('CAMPAIGN')) return '/dashboard/activities';
  if (t.includes('BLOOD') || t.includes('HELP') || t.includes('VOLUNTEER')) return '/dashboard/support';
  if (t.includes('CAREER') || t.includes('HOUSING') || t.includes('LOST') || t.includes('RESEARCH')) return '/dashboard/services';
  if (t.includes('ALUMNI')) return '/dashboard/alumni';
  return '/dashboard';
}

function parseJsonObj(raw?: string): Record<string, any> | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    return v && typeof v === 'object' ? v : null;
  } catch {
    return null;
  }
}

function buildDiffRows(beforeRaw?: string, afterRaw?: string): Array<{ field: string; before: string; after: string; changed: boolean }> {
  const b = parseJsonObj(beforeRaw) || {};
  const a = parseJsonObj(afterRaw) || {};
  const keys = Array.from(new Set([...Object.keys(b), ...Object.keys(a)]));
  return keys.map((k) => {
    const bv = b[k] !== undefined && b[k] !== null ? String(b[k]) : '—';
    const av = a[k] !== undefined && a[k] !== null ? String(a[k]) : '—';
    return { field: k, before: bv, after: av, changed: bv !== av };
  });
}

function summarizeDiff(beforeRaw?: string, afterRaw?: string): { text: string; isNew: boolean } | null {
  const rows = buildDiffRows(beforeRaw, afterRaw).filter((r) => r.changed);
  if (!rows.length) return null;
  const first = rows[0];
  const hasBefore = Boolean(beforeRaw && parseJsonObj(beforeRaw));
  if (!hasBefore) {
    return { text: `${first.field}: ${first.after}${rows.length > 1 ? ` +${rows.length - 1}` : ''}`, isNew: true };
  }
  return { text: `${first.field}: ${first.before} → ${first.after}${rows.length > 1 ? ` +${rows.length - 1}` : ''}`, isNew: false };
}

function shortAgent(ua?: string): string {
  if (!ua) return '—';
  const browser = /Edg/i.test(ua) ? 'Edge' : /Chrome/i.test(ua) ? 'Chrome' : /Firefox/i.test(ua) ? 'Firefox' : /Safari/i.test(ua) ? 'Safari' : 'Browser';
  const os = /Windows/i.test(ua) ? 'Windows' : /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'Device';
  return `${browser} · ${os}`;
}

function statusKind(action: string): 'REJECTED' | 'ACTIVE' | 'INFO' {
  if (/DELETE|BLOCK|REJECT|SUSPEND|DEACTIVATE|REVOKE/.test(action)) return 'REJECTED';
  if (/APPROVE|CREATE|VERIFY|LOGIN|REGISTER|ACTIVATE/.test(action)) return 'ACTIVE';
  return 'INFO';
}

export function AuditLogsPage() {
  const { associationId, hasRole } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const isSuper = hasRole('SUPER_ADMIN');

  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [query, setQuery] = useState('');
  const [roleTag, setRoleTag] = useState('ALL');
  const [category, setCategory] = useState('ALL');
  const [actionGroup, setActionGroup] = useState('ALL');
  const [daysWindow, setDaysWindow] = useState('0');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [retention, setRetention] = useState<RetentionInfo | null>(null);
  const [savingRetention, setSavingRetention] = useState(false);
  const [detailLog, setDetailLog] = useState<AuditLogItem | null>(null);

  const queryPath = useMemo(() => {
    const params = new URLSearchParams();
    if (associationId && associationId !== 'ALL') params.set('associationId', associationId);
    if (category !== 'ALL') params.set('category', category);
    if (actionGroup !== 'ALL') params.set('actionGroup', actionGroup);
    if (Number(daysWindow) > 0) params.set('days', daysWindow);
    params.set('limit', '300');
    return `/admin/audit-logs?${params.toString()}`;
  }, [associationId, category, actionGroup, daysWindow]);

  const loadLogs = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await api.get<AuditLogItem[] | { items?: AuditLogItem[] }>(queryPath, {
        headers: { 'Cache-Control': 'no-cache' },
      });
      const arr = Array.isArray(res) ? res : (res?.items || []);
      setLogs(sortLatest(arr, ['occurredAt', 'createdAt']));
    } catch (err: any) {
      showToast(err?.message || 'Could not load audit logs.', true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [queryPath, showToast]);

  const loadRetention = useCallback(async () => {
    if (!isSuper) return;
    try {
      const info = await api.get<RetentionInfo>('/admin/audit-logs/retention', {
        headers: { 'Cache-Control': 'no-cache' },
      });
      setRetention(info);
    } catch (err: any) {
      showToast(err?.message || 'Could not read retention policy.', true);
    }
  }, [isSuper, showToast]);

  useEffect(() => { loadLogs(); }, [loadLogs]);
  useEffect(() => { loadRetention(); }, [loadRetention]);

  // Optimistic instant update persisted directly to PostgreSQL site_settings
  const handleRetentionChange = async (days: number) => {
    if (savingRetention || retention?.days === days) return;
    const prev = retention;
    setRetention((cur) => ({
      days,
      totalLogs: cur?.totalLogs ?? logs.length,
      loginsToday: cur?.loginsToday,
      changesToday: cur?.changesToday,
      oldestLogAt: cur?.oldestLogAt ?? null,
      purgedNow: 0,
      allowedDays: [30, 90, 180, 365],
    }));
    setSavingRetention(true);
    try {
      const updated = await api.put<RetentionInfo>('/admin/audit-logs/retention', { days });
      setRetention(updated);
      showToast(`Retention updated to ${days} days${updated.purgedNow ? ` (${updated.purgedNow} expired purged)` : ''}.`);
      loadLogs();
    } catch (err: any) {
      setRetention(prev);
      showToast(err?.message || 'Failed to update retention policy.', true);
    } finally {
      setSavingRetention(false);
    }
  };

  const categories = useMemo(() => {
    const base = new Set<string>(['ALL', 'AUTH', 'USER', 'MEMBERSHIP', 'FINANCE', 'ASSOCIATION', 'EVENT', 'CAMPAIGN', 'NOTICE', 'BLOG', 'COMMITTEE', 'AUDIT']);
    logs.forEach((l) => { if (l.resourceType) base.add(l.resourceType.toUpperCase()); });
    return Array.from(base);
  }, [logs]);

  // Instant live search + role tag filter
  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((l) => {
      if (roleTag !== 'ALL' && String(l.actorRole || '').toUpperCase() !== roleTag) return false;
      if (!q) return true;
      return `${l.action} ${l.resourceType} ${l.actorName || ''} ${l.actorEmail || ''} ${l.actorRole || ''} ${l.ipAddress || ''} ${l.reason || ''} ${l.targetLabel || ''} ${l.targetName || ''} ${l.beforeData || ''} ${l.afterData || ''} ${l.associationName || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [logs, query, roleTag]);

  useEffect(() => { setPage(0); }, [query, roleTag, category, actionGroup, daysWindow, pageSize]);

  const visible = filteredLogs.slice(page * pageSize, page * pageSize + pageSize);

  const exportCsv = () => {
    const header = ['Dhaka Time (12h)', 'Action', 'Resource', 'Actor', 'Email', 'Role', 'IP Address', 'Device', 'Target', 'Reason', 'Before', 'After'];
    const rows = filteredLogs.map((l) => [
      formatDhakaTime12h(l.occurredAt).full,
      l.action || '',
      l.resourceType || '',
      l.actorName || '',
      l.actorEmail || '',
      l.actorRole || '',
      l.ipAddress || '',
      shortAgent(l.userAgent),
      l.targetLabel || l.targetName || '',
      (l.reason || '').replaceAll('\n', ' '),
      l.beforeData || '',
      l.afterData || '',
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
    showToast(`Exported ${filteredLogs.length} log(s) to CSV.`);
  };

  const todayDhaka = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
  const loginsTodayCount = retention?.loginsToday ?? logs.filter((l) => {
    const dt = new Date(l.occurredAt).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
    return dt === todayDhaka && (l.resourceType === 'AUTH' || l.action.includes('LOGIN'));
  }).length;

  const changesTodayCount = retention?.changesToday ?? logs.filter((l) => {
    const dt = new Date(l.occurredAt).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
    return dt === todayDhaka && l.resourceType !== 'AUTH' && !l.action.includes('LOGIN');
  }).length;

  const detailDiff = detailLog ? buildDiffRows(detailLog.beforeData, detailLog.afterData) : [];

  return (
    <div className="space-y-4">
      {/* Header — clean, zero AI filler */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ink)]">Audit &amp; Activity Logs</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => { loadLogs(true); loadRetention(); }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--primary)] transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!filteredLogs.length}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-white accent-gradient disabled:opacity-40 hover:brightness-110 transition shadow-sm"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard value={retention?.totalLogs ?? logs.length} label="Total Logs" icon={<Activity className="w-5 h-5" />} tone="indigo" />
        <KpiCard value={loginsTodayCount} label="Logins Today" icon={<LogIn className="w-5 h-5" />} tone="emerald" />
        <KpiCard value={changesTodayCount} label="Changes Today" icon={<ShieldCheck className="w-5 h-5" />} tone="amber" />
        <KpiCard value={`${retention?.days ?? 90}d`} label="Retention" icon={<Clock className="w-5 h-5" />} tone="rose" />
      </section>

      {/* Super Admin Auto-Retention (minimal, instant optimistic UX backed by DB) */}
      {isSuper && (
        <section className="glass-card rounded-2xl px-4 py-3 border-l-4 border-l-[var(--primary)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] grid place-items-center shrink-0">
              <Clock className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-extrabold text-[var(--ink)]">Auto-Retention</h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-700 text-white dark:bg-emerald-500/20 dark:text-emerald-300">
                  <ShieldCheck className="w-3 h-3" /> Super Admin
                </span>
              </div>
              <p className="text-xs font-semibold text-[var(--muted)] truncate">
                {retention?.oldestLogAt ? formatDhakaTime12h(retention.oldestLogAt).full : 'No logs yet'}
              </p>
            </div>
          </div>
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1 bg-[var(--surface-alt)] border border-[var(--line)] shrink-0">
            {RETENTION_OPTIONS.map((opt) => {
              const active = (retention?.days ?? 90) === opt.days;
              return (
                <button
                  key={opt.days}
                  type="button"
                  disabled={savingRetention && !active}
                  onClick={() => handleRetentionChange(opt.days)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap transition ${
                    active ? 'accent-gradient text-white shadow-sm' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Live Search + Filters + Role Tags */}
      <div className="glass-card rounded-2xl p-3 space-y-2.5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.6fr_0.85fr_0.85fr_0.75fr] gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Live search actor, email, IP, action, before/after..."
              className="w-full rounded-xl pl-9 pr-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-emerald-500/35"
            />
          </div>
          <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by resource" className="rounded-xl px-3 py-2 text-xs font-bold bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
            {categories.map((c) => <option key={c} value={c}>{c === 'ALL' ? 'All Resources' : c}</option>)}
          </select>
          <select value={actionGroup} onChange={(e) => setActionGroup(e.target.value)} aria-label="Filter by action group" className="rounded-xl px-3 py-2 text-xs font-bold bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
            {ACTION_GROUPS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
          <select value={daysWindow} onChange={(e) => setDaysWindow(e.target.value)} aria-label="Filter by date window" className="rounded-xl px-3 py-2 text-xs font-bold bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
            {DATE_WINDOWS.map((w) => <option key={w.value} value={w.value}>{w.label}</option>)}
          </select>
        </div>

        {/* Clickable role tags */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
          {ROLE_TAGS.map((tag) => {
            const active = roleTag === tag.value;
            return (
              <button
                key={tag.value}
                type="button"
                onClick={() => setRoleTag(tag.value)}
                className={`px-3 py-1 rounded-full text-[11px] font-extrabold whitespace-nowrap border transition ${
                  active
                    ? 'accent-gradient text-white border-transparent shadow-sm'
                    : 'bg-[var(--surface-alt)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--ink)]'
                }`}
              >
                {tag.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <SkeletonTable rows={6} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Activity className="w-5 h-5" />}
          title="No matching activity logs"
          subtitle="Adjust search or role filters to view records."
        />
      ) : (
        <>
          {/* Desktop Table (no Open/Jump button; row click opens full detail & jump) */}
          <div className="hidden md:block glass-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)] bg-[var(--surface-alt)]/60">
                    <th className="py-3 px-4 whitespace-nowrap">Dhaka Time (12h)</th>
                    <th className="py-3 px-3">Action</th>
                    <th className="py-3 px-3">Actor &amp; Role</th>
                    <th className="py-3 px-3 whitespace-nowrap">IP / Device</th>
                    <th className="py-3 px-3">Target</th>
                    <th className="py-3 px-4">Before → After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {visible.map((l) => {
                    const dt = formatDhakaTime12h(l.occurredAt);
                    const diffSum = summarizeDiff(l.beforeData, l.afterData);
                    return (
                      <tr
                        key={l.id}
                        onClick={() => setDetailLog(l)}
                        className="hover:bg-[var(--primary-soft)]/35 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 whitespace-nowrap">
                          <p className="text-xs font-extrabold text-[var(--ink)]">{dt.date}</p>
                          <p className="text-[11px] font-semibold text-[var(--primary)]">{dt.time}</p>
                        </td>
                        <td className="py-3 px-3">
                          <StatusPill status={statusKind(l.action)} label={l.action.replaceAll('_', ' ')} />
                        </td>
                        <td className="py-3 px-3 text-xs">
                          <p className="font-extrabold text-[var(--ink)]">{l.actorName || l.actorEmail || 'System'}</p>
                          <p className="text-[11px] text-[var(--muted)] truncate max-w-[190px]">
                            {[l.actorRole, l.actorEmail].filter(Boolean).join(' · ') || l.associationName || '—'}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-xs whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-[var(--surface-alt)] text-[var(--ink)]">
                            <Globe className="w-3 h-3 text-[var(--muted)]" />
                            {l.ipAddress || '—'}
                          </span>
                          <p className="text-[10.5px] text-[var(--muted)] mt-0.5">{shortAgent(l.userAgent)}</p>
                        </td>
                        <td className="py-3 px-3 text-xs max-w-[200px]">
                          <p className="font-bold text-[var(--ink)] truncate">{l.targetLabel || l.targetName || l.resourceType}</p>
                          {l.reason && <p className="text-[11px] text-[var(--muted)] line-clamp-1">{l.reason}</p>}
                        </td>
                        <td className="py-3 px-4 text-xs max-w-[230px]">
                          {diffSum ? (
                            <span
                              className={`inline-block font-mono text-[11px] font-bold px-2 py-1 rounded-lg truncate max-w-full ${
                                diffSum.isNew
                                  ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                                  : 'bg-[var(--warn-soft)] text-[var(--warn)]'
                              }`}
                            >
                              {diffSum.text}
                            </span>
                          ) : (
                            <span className="text-[var(--muted)]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card Layout */}
          <div className="md:hidden space-y-2.5">
            {visible.map((l) => {
              const dt = formatDhakaTime12h(l.occurredAt);
              const diffSum = summarizeDiff(l.beforeData, l.afterData);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setDetailLog(l)}
                  className="w-full text-left glass-card rounded-2xl p-3.5 space-y-2 hover:border-[var(--primary)] transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusPill status={statusKind(l.action)} label={l.action.replaceAll('_', ' ')} />
                    <span className="text-[11px] font-bold text-[var(--primary)] whitespace-nowrap">{dt.time}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-[var(--ink)] truncate">{l.actorName || l.actorEmail || 'System'}</span>
                    <span className="text-[10.5px] font-semibold text-[var(--muted)] shrink-0">{dt.date}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--muted)]">
                    <span className="font-bold">{l.actorRole || 'USER'}</span>
                    <span className="font-mono px-1.5 py-0.5 rounded bg-[var(--surface-alt)] text-[var(--ink)]">{l.ipAddress || '—'}</span>
                    <span>{shortAgent(l.userAgent)}</span>
                  </div>
                  {diffSum && (
                    <div className={`font-mono text-[10.5px] font-bold px-2 py-1 rounded-lg truncate ${diffSum.isNew ? 'bg-[var(--primary-soft)] text-[var(--primary)]' : 'bg-[var(--warn-soft)] text-[var(--warn)]'}`}>
                      {diffSum.text}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Hidden automatically when total <= pageSize */}
      <PaginationBar total={filteredLogs.length} page={page} pageSize={pageSize} onPage={setPage} onSize={setPageSize} />

      {/* Forensic Detail & Before/After Diff Modal */}
      <Modal open={Boolean(detailLog)} onClose={() => setDetailLog(null)} title="Activity Detail" maxWidth="max-w-2xl">
        {detailLog && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl p-3 bg-[var(--surface-alt)] space-y-1">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--muted)]">Actor</p>
                <p className="font-extrabold text-[var(--ink)]">{detailLog.actorName || 'System'}</p>
                <p className="text-[var(--muted)]">{detailLog.actorEmail || '—'}</p>
                <p className="font-bold text-[var(--primary)]">{detailLog.actorRole || 'USER'}</p>
              </div>
              <div className="rounded-xl p-3 bg-[var(--surface-alt)] space-y-1">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--muted)]">Time &amp; Device</p>
                <p className="font-extrabold text-[var(--ink)]">{formatDhakaTime12h(detailLog.occurredAt).full}</p>
                <p className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink)]">
                  <Globe className="w-3 h-3" /> {detailLog.ipAddress || '—'}
                </p>
                <p className="inline-flex items-center gap-1 text-[var(--muted)]">
                  <Monitor className="w-3 h-3" /> {shortAgent(detailLog.userAgent)}
                </p>
              </div>
            </div>

            <div className="rounded-xl p-3.5 border border-[var(--line)] space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={statusKind(detailLog.action)} label={detailLog.action.replaceAll('_', ' ')} />
                <span className="font-bold text-[var(--muted)]">{detailLog.resourceType}</span>
                {detailLog.associationName && <span className="text-[var(--primary)] font-bold">· {detailLog.associationName}</span>}
              </div>
              <p className="text-sm font-extrabold text-[var(--ink)]">{detailLog.targetLabel || detailLog.targetName || 'System Event'}</p>
              {detailLog.reason && <p className="text-[var(--muted)]">{detailLog.reason}</p>}
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--muted)]">Before → After</h3>
              {detailDiff.length === 0 ? (
                <div className="rounded-xl p-4 bg-[var(--surface-alt)] text-xs text-[var(--muted)] text-center">
                  No field changes recorded.
                </div>
              ) : (
                <div className="rounded-xl border border-[var(--line)] overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[var(--surface-alt)] text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                        <th className="py-2 px-3">Field</th>
                        <th className="py-2 px-3">Before</th>
                        <th className="py-2 px-3">After</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--line)]">
                      {detailDiff.map((row) => (
                        <tr key={row.field} className={row.changed ? 'bg-amber-500/[0.06]' : ''}>
                          <td className="py-2 px-3 font-extrabold text-[var(--ink)]">{row.field}</td>
                          <td className="py-2 px-3 font-mono text-[var(--danger)] break-all">{row.before}</td>
                          <td className="py-2 px-3 font-mono text-[var(--primary)] font-bold break-all">{row.after}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[var(--line)]">
              <button
                type="button"
                onClick={() => setDetailLog(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface-alt)]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const dest = routeForLog(detailLog);
                  setDetailLog(null);
                  navigate(dest);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
              >
                Open Edited Section <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
