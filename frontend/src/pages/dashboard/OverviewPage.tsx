import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, BookOpen, CalendarDays, HeartPulse, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { api, readCached } from '../../lib/api';
import { formatDateTime, sortLatest } from '../../lib/media';
import { EmptyState, KpiCard, StatusPill } from '../../components/ui/UiPrimitives';
import type { Association, BloodCallItem, EventItem, NoticeItem } from '../../lib/types';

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
  const quickActions = [
    { to: '/dashboard/activities', label: 'Events & Campaigns', desc: 'Register, create, or donate', icon: CalendarDays },
    { to: '/dashboard/support', label: 'Blood & Support', desc: 'Urgent donor calls & help', icon: HeartPulse },
    { to: '/dashboard/blog', label: 'Memories & Blog', desc: 'Multi-photo campus stories', icon: BookOpen },
    { to: '/dashboard/notices', label: 'Official Notices', desc: 'Scoped updates & alerts', icon: Bell },
    ...(isGlobal || hasPermission('MEMBERS_READ') || hasPermission('MEMBERS_DECIDE')
      ? [{ to: '/dashboard/members', label: 'Manage Members', desc: 'Approve & delegate roles', icon: Users }]
      : []),
    ...(isGlobal || hasPermission('USER_MANAGE')
      ? [{ to: '/dashboard/users', label: 'User Governance', desc: 'Roles, status & edits', icon: ShieldCheck }]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Role-adaptive hero */}
      <section className="hero-gradient rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-xl">
        <div className="absolute -top-16 -right-12 w-64 h-64 rounded-full bg-emerald-300/15 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-white/15 border border-white/20">
                {primaryRole}
              </span>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-300/20 text-emerald-100">
                {me?.primaryAssociationName || (isGlobal ? 'All 8 Divisions' : 'Southeast University')}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
              Welcome back, {me?.displayName?.split(' ')[0] || 'Member'}
            </h1>
            <p className="text-sm text-emerald-50/85">
              Coordinate division associations, track campus events, respond to urgent blood calls, and manage governance from one fast workspace.
            </p>
          </div>
          <Link
            to="/dashboard/profile"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-extrabold bg-white text-emerald-950 hover:bg-emerald-50 transition shrink-0"
          >
            My Profile <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard value={loading ? '—' : activeAssocs} label="Active Associations" accent="from-emerald-500 to-teal-500" />
        <KpiCard value={loading ? '—' : events.length} label="Upcoming Events" accent="from-cyan-500 to-sky-500" />
        <KpiCard value={loading ? '—' : bloodCalls.length} label="Active Blood Calls" accent="from-rose-500 to-orange-500" />
        <KpiCard value={loading ? '—' : (bloodStats?.donations ?? notices.length)} label={bloodStats ? 'My Blood Donations' : 'Recent Notices'} accent="from-amber-500 to-emerald-500" />
      </section>

      {/* Quick actions */}
      <section>
        <h2 className="font-display text-xl font-bold mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickActions.map((q) => {
            const Icon = q.icon;
            return (
              <Link
                key={q.to}
                to={q.to}
                className="glass-card glass-card-hover rounded-2xl p-4 flex items-center gap-3.5 group"
              >
                <div className="w-11 h-11 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] grid place-items-center shrink-0 group-hover:scale-105 transition">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-[var(--ink)]">{q.label}</p>
                  <p className="text-xs text-[var(--muted)] truncate">{q.desc}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[var(--muted)] group-hover:text-[var(--primary)] group-hover:translate-x-0.5 transition shrink-0" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Upcoming events & urgent notices */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">Upcoming Events</h2>
            <Link to="/dashboard/activities" className="text-xs font-extrabold text-[var(--primary)] hover:underline">View all</Link>
          </div>
          {events.length === 0 ? (
            <EmptyState title="No upcoming events" subtitle="Events scheduled by associations will show up here." />
          ) : (
            <div className="space-y-2.5">
              {events.slice(0, 4).map((ev) => (
                <div key={ev.id} className="glass-card rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[var(--ink)] truncate">{ev.title}</p>
                    <p className="text-xs text-[var(--muted)] truncate">{ev.venue} · {formatDateTime(ev.startsAt)}</p>
                  </div>
                  <StatusPill status={ev.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">Latest Notices</h2>
            <Link to="/dashboard/notices" className="text-xs font-extrabold text-[var(--primary)] hover:underline">View all</Link>
          </div>
          {notices.length === 0 ? (
            <EmptyState title="No notices yet" subtitle="Scoped association and university notices will appear here." />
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
