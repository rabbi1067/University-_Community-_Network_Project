import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  DollarSign,
  Droplet,
  HeartPulse,
  Plus,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { api, readCached } from '../../lib/api';
import { formatDateTime, sortLatest } from '../../lib/media';
import { EmptyState, KpiCard, StatusPill } from '../../components/ui/UiPrimitives';
import type { Association, BloodCallItem, EventItem, NoticeItem } from '../../lib/types';

function friendlyName(full?: string): string {
  const parts = String(full || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'Member';
  const stripped = parts.filter((p) => !/^(md\.?|mohammad|muhammad|dr\.?|mr\.?|ms\.?|mrs\.?)$/i.test(p));
  return (stripped.length ? stripped.slice(0, 2) : parts.slice(0, 2)).join(' ');
}

export function OverviewPage() {
  const { me, associationId, hasPermission, hasRole } = useAuth();
  const scopeParam = associationId && associationId !== 'ALL' ? `?associationId=${encodeURIComponent(associationId)}` : '';
  const [associations, setAssociations] = useState<Association[]>(() => readCached<Association[]>('/public/associations') || []);
  const [events, setEvents] = useState<EventItem[]>(() => sortLatest(readCached<EventItem[]>(`/public/events${scopeParam}`) || []));
  const [bloodCalls, setBloodCalls] = useState<BloodCallItem[]>(() => sortLatest(readCached<BloodCallItem[]>('/blood-requests/active') || []));
  const [notices, setNotices] = useState<NoticeItem[]>(() => sortLatest(readCached<NoticeItem[]>(`/notices${scopeParam}`) || []));
  const [bloodStats, setBloodStats] = useState<{ donations?: number; responses?: number; eligibility?: string } | null>(() => readCached('/me/blood-stats'));
  const [loading, setLoading] = useState(() => !readCached('/public/associations'));

  const isGlobal = hasRole('SUPER_ADMIN') || hasRole('CENTRAL_ADMIN');
  const isAssocAdmin = hasRole('ASSOCIATION_ADMIN');
  const primaryRole = (me?.roles?.[0] || 'STUDENT').replaceAll('_', ' ');

  useEffect(() => {
    Promise.allSettled([
      api.get<Association[]>('/public/associations'),
      api.get<EventItem[]>(`/public/events${scopeParam}`),
      api.get<BloodCallItem[]>('/blood-requests/active'),
      api.get<NoticeItem[]>(`/notices${scopeParam}`),
      api.get('/me/blood-stats'),
    ]).then(([a, e, b, n, bs]) => {
      if (a.status === 'fulfilled') setAssociations(Array.isArray(a.value) ? a.value : []);
      if (e.status === 'fulfilled') setEvents(sortLatest(Array.isArray(e.value) ? e.value : []));
      if (b.status === 'fulfilled') setBloodCalls(sortLatest(Array.isArray(b.value) ? b.value : []));
      if (n.status === 'fulfilled') setNotices(sortLatest(Array.isArray(n.value) ? n.value : []));
      if (bs.status === 'fulfilled') setBloodStats(bs.value || null);
      setLoading(false);
    });
  }, [scopeParam]);

  const activeAssocs = associations.filter((a) => a.status === 'ACTIVE').length;
  const totalAssocs = associations.length || 8;
  const heroAction = isGlobal
    ? { to: '/dashboard/audit-logs', label: 'Activity Logs' }
    : isAssocAdmin
    ? { to: '/dashboard/members', label: 'Manage Members' }
    : { to: '/dashboard/activities', label: 'Browse Events' };

  const quickActions = [
    {
      to: '/dashboard/activities',
      label: 'Events & Campaigns',
      desc: 'Register, launch, or donate',
      icon: CalendarDays,
      card: 'bg-gradient-to-br from-sky-50/95 via-white/95 to-blue-50/80 border-sky-200/80 dark:from-sky-950/55 dark:via-[var(--surface)] dark:to-blue-950/35 dark:border-sky-500/25 hover:border-sky-400',
      badge: 'bg-sky-600 text-white shadow-sky-700/25',
    },
    {
      to: '/dashboard/support',
      label: 'Blood & Support',
      desc: 'Urgent donor calls & help',
      icon: HeartPulse,
      card: 'bg-gradient-to-br from-rose-50/95 via-white/95 to-pink-50/80 border-rose-200/80 dark:from-rose-950/55 dark:via-[var(--surface)] dark:to-pink-950/35 dark:border-rose-500/25 hover:border-rose-400',
      badge: 'bg-rose-600 text-white shadow-rose-700/25',
    },
    {
      to: '/dashboard/blog',
      label: 'Memories & Blog',
      desc: 'Multi-photo campus stories',
      icon: BookOpen,
      card: 'bg-gradient-to-br from-teal-50/95 via-white/95 to-cyan-50/80 border-teal-200/80 dark:from-teal-950/55 dark:via-[var(--surface)] dark:to-cyan-950/35 dark:border-teal-500/25 hover:border-teal-400',
      badge: 'bg-teal-600 text-white shadow-teal-700/25',
    },
    {
      to: '/dashboard/notices',
      label: 'Official Notices',
      desc: 'Scoped updates & alerts',
      icon: Bell,
      card: 'bg-gradient-to-br from-amber-50/95 via-white/95 to-orange-50/80 border-amber-200/80 dark:from-amber-950/55 dark:via-[var(--surface)] dark:to-orange-950/30 dark:border-amber-500/25 hover:border-amber-400',
      badge: 'bg-amber-500 text-slate-950 shadow-amber-700/20',
    },
    ...(isGlobal || hasPermission('MEMBERS_READ') || hasPermission('MEMBERS_DECIDE')
      ? [{
          to: '/dashboard/members',
          label: 'Manage Members',
          desc: 'Approve & delegate roles',
          icon: Users,
          card: 'bg-gradient-to-br from-indigo-50/95 via-white/95 to-violet-50/80 border-indigo-200/80 dark:from-indigo-950/55 dark:via-[var(--surface)] dark:to-violet-950/35 dark:border-indigo-500/25 hover:border-indigo-400',
          badge: 'bg-indigo-600 text-white shadow-indigo-700/25',
        }]
      : []),
    ...(isGlobal || hasPermission('USER_MANAGE')
      ? [{
          to: '/dashboard/users',
          label: 'User Governance',
          desc: 'Roles, status & edits',
          icon: ShieldCheck,
          card: 'bg-gradient-to-br from-emerald-50/95 via-white/95 to-teal-50/80 border-emerald-200/80 dark:from-emerald-950/55 dark:via-[var(--surface)] dark:to-teal-950/35 dark:border-emerald-500/25 hover:border-emerald-400',
          badge: 'bg-emerald-600 text-white shadow-emerald-700/25',
        }]
      : []),
    ...(isGlobal || hasPermission('FINANCE_MANAGE')
      ? [{
          to: '/dashboard/finance',
          label: 'Finance Ledger',
          desc: 'Donations & expenses',
          icon: DollarSign,
          card: 'bg-gradient-to-br from-cyan-50/95 via-white/95 to-sky-50/80 border-cyan-200/80 dark:from-cyan-950/55 dark:via-[var(--surface)] dark:to-sky-950/35 dark:border-cyan-500/25 hover:border-cyan-400',
          badge: 'bg-cyan-600 text-white shadow-cyan-700/25',
        }]
      : []),
    ...(isGlobal || hasPermission('AUDIT_READ')
      ? [{
          to: '/dashboard/audit-logs',
          label: 'Activity Logs',
          desc: 'Logins & rolling retention',
          icon: Activity,
          card: 'bg-gradient-to-br from-fuchsia-50/90 via-white/95 to-rose-50/75 border-fuchsia-200/80 dark:from-fuchsia-950/45 dark:via-[var(--surface)] dark:to-rose-950/30 dark:border-fuchsia-500/25 hover:border-fuchsia-400',
          badge: 'bg-fuchsia-600 text-white shadow-fuchsia-700/25',
        }]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Role-adaptive hero */}
      <section className="hero-gradient rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-xl border border-white/10">
        <div className="absolute -top-20 -right-14 w-72 h-72 rounded-full bg-emerald-300/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 left-10 w-56 h-56 rounded-full bg-teal-300/10 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider bg-white/15 border border-white/25">
                {primaryRole}
              </span>
              <span className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-emerald-300/20 text-emerald-100">
                {me?.primaryAssociationName || (isGlobal ? 'All 8 Divisions' : 'Southeast University')}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
              Welcome back, {friendlyName(me?.displayName)}
            </h1>
            <p className="text-sm text-emerald-50/85 max-w-xl">
              Manage division associations, track campus events, respond to urgent blood calls, and monitor governance from one fast workspace.
            </p>
          </div>
          <Link
            to={heroAction.to}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold bg-white text-emerald-950 hover:bg-emerald-50 transition shadow-lg shrink-0"
          >
            {heroAction.label} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Color-coded KPIs with icons & context */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          value={loading ? '—' : activeAssocs}
          label="Active Associations"
          sub={`of ${totalAssocs} divisions live`}
          icon={<Building2 className="w-5 h-5" />}
          tone="emerald"
        />
        <KpiCard
          value={loading ? '—' : events.length}
          label="Upcoming Events"
          sub={events.length ? 'open for registration' : 'no events scheduled yet'}
          icon={<CalendarDays className="w-5 h-5" />}
          tone="sky"
        />
        <KpiCard
          value={loading ? '—' : bloodCalls.length}
          label="Active Blood Calls"
          sub={bloodCalls.length ? 'donors needed now' : 'all clear right now'}
          icon={<Droplet className="w-5 h-5" />}
          tone="rose"
        />
        <KpiCard
          value={loading ? '—' : (bloodStats?.donations ?? notices.length)}
          label={bloodStats ? 'My Blood Donations' : 'Recent Notices'}
          sub={bloodStats ? `Blood group: ${me?.bloodGroup || 'Unset'}` : 'published announcements'}
          icon={bloodStats ? <HeartPulse className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
          tone="amber"
        />
      </section>

      {/* Distinct color-coded Quick Actions */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">Quick Actions</h2>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">{quickActions.length} tools</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {quickActions.map((q) => {
            const Icon = q.icon;
            return (
              <Link
                key={q.to}
                to={q.to}
                className={`group rounded-2xl border p-4 flex items-center gap-3.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${q.card}`}
              >
                <div className={`w-11 h-11 rounded-xl grid place-items-center shrink-0 shadow-md transition-transform duration-200 group-hover:scale-105 ${q.badge}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-[var(--ink)] truncate">{q.label}</p>
                  <p className="text-[11px] font-semibold text-[var(--muted)] truncate">{q.desc}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[var(--muted)] group-hover:text-[var(--ink)] group-hover:translate-x-0.5 transition shrink-0" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Actionable Upcoming Events & Latest Notices */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[var(--ink)]">Upcoming Events</h2>
            <Link to="/dashboard/activities" className="text-xs font-extrabold text-[var(--primary)] hover:underline">View all →</Link>
          </div>
          {events.length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="w-5 h-5" />}
              title="No upcoming events yet"
              subtitle="Create your first workshop, meetup, or fresher reception to engage students."
              action={
                <Link
                  to="/dashboard/activities"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold text-white bg-sky-600 hover:bg-sky-700 transition shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" /> Create Event
                </Link>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {events.slice(0, 4).map((ev) => (
                <Link
                  key={ev.id}
                  to="/dashboard/activities"
                  className="glass-card glass-card-hover rounded-2xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[var(--ink)] truncate">{ev.title}</p>
                    <p className="text-xs text-[var(--muted)] truncate">{ev.venue} · {formatDateTime(ev.startsAt)}</p>
                  </div>
                  <StatusPill status={ev.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[var(--ink)]">Latest Notices</h2>
            <Link to="/dashboard/notices" className="text-xs font-extrabold text-[var(--primary)] hover:underline">View all →</Link>
          </div>
          {notices.length === 0 ? (
            <EmptyState
              icon={<Bell className="w-5 h-5" />}
              title="No notices published yet"
              subtitle="Share an official campus announcement or internal association update."
              action={
                <Link
                  to="/dashboard/notices"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold text-white bg-amber-600 hover:bg-amber-700 transition shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" /> Publish Notice
                </Link>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {notices.slice(0, 4).map((n) => (
                <div key={n.id} className="glass-card rounded-2xl p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-extrabold text-[var(--ink)]">{n.title}</p>
                    {n.urgent && <StatusPill status="URGENT" />}
                  </div>
                  <p className="text-xs text-[var(--muted)] mt-1 line-clamp-2">{n.body}</p>
                  <p className="text-[11px] font-semibold text-[var(--muted)] mt-1.5">
                    {n.associationName || 'Central'} · {formatDateTime(n.publishedAt || n.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
