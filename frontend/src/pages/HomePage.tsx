import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Award, Bell, BookOpen, Briefcase, Calendar, Compass,
  Droplet, Heart, Home, MapPin, Search, ShieldCheck, Star, Users,
} from 'lucide-react';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { Footer } from '../components/layout/Footer';
import { CoverMedia, EmptyState, Modal, StatusPill } from '../components/ui/UiPrimitives';
import { ImageCarousel } from '../components/ui/ImageCarousel';
import { fetchPublic, readPublicCache } from '../lib/api';
import { assocCoverUrl, formatDateTime, sortLatest } from '../lib/media';
import { useScrollReveal } from '../hooks/useScrollReveal';
import type {
  Association, BlogPostItem, BloodCallItem, CampaignItem,
  CareerItem, EventItem, NoticeItem,
} from '../lib/types';

const SERVICES = [
  { icon: MapPin, label: 'Associations', to: '/explore', tone: 'text-emerald-400 bg-emerald-500/12' },
  { icon: Droplet, label: 'Blood', to: '/#blood', anchor: true, tone: 'text-rose-400 bg-rose-500/12' },
  { icon: Heart, label: 'Help Center', to: '/#blood', anchor: true, tone: 'text-orange-400 bg-orange-500/12' },
  { icon: Calendar, label: 'Events', to: '/#activities', anchor: true, tone: 'text-sky-400 bg-sky-500/12' },
  { icon: Users, label: 'Volunteers', to: '/#blood', anchor: true, tone: 'text-teal-400 bg-teal-500/12' },
  { icon: Briefcase, label: 'Career', to: '/login', tone: 'text-amber-400 bg-amber-500/12' },
  { icon: Award, label: 'Mentorship', to: '/login', tone: 'text-violet-400 bg-violet-500/12' },
  { icon: BookOpen, label: 'Research', to: '/login', tone: 'text-cyan-400 bg-cyan-500/12' },
  { icon: Search, label: 'Lost & Found', to: '/login', tone: 'text-yellow-400 bg-yellow-500/12' },
  { icon: Home, label: 'Housing', to: '/login', tone: 'text-emerald-400 bg-emerald-500/12' },
  { icon: Compass, label: 'Alumni', to: '/login', tone: 'text-indigo-400 bg-indigo-500/12' },
  { icon: Bell, label: 'Notices', to: '/#notices', anchor: true, tone: 'text-amber-400 bg-amber-500/12' },
];

function RevealSection({ id, children, className = '' }: { id?: string; children: React.ReactNode; className?: string }) {
  const { ref, className: rCls } = useScrollReveal<HTMLElement>();
  return <section ref={ref} id={id} className={`my-12 ${rCls} ${className}`}>{children}</section>;
}

function EventCountdown({ startsAt }: { startsAt: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const diff = new Date(startsAt).getTime() - now;
  if (Number.isNaN(diff) || diff <= 0) {
    return <span className="text-xs font-extrabold text-amber-400">Live / Completed</span>;
  }
  const s = Math.floor(diff / 1000);
  const parts = [
    ['D', Math.floor(s / 86400)],
    ['H', Math.floor((s % 86400) / 3600)],
    ['M', Math.floor((s % 3600) / 60)],
    ['S', s % 60],
  ] as const;
  return (
    <div className="grid grid-cols-4 gap-1.5 mt-2">
      {parts.map(([lbl, val]) => (
        <div key={lbl} className="rounded-lg bg-[var(--surface-alt)] border border-[var(--line)] py-1.5 text-center">
          <div className="text-sm font-extrabold text-[var(--ink)] leading-none">{String(val).padStart(2, '0')}</div>
          <div className="text-[10px] font-bold text-[var(--muted)] mt-0.5">{lbl}</div>
        </div>
      ))}
    </div>
  );
}

function SeeMoreBtn({ total, limit, expanded, onToggle }: { total: number; limit: number; expanded: boolean; onToggle: () => void }) {
  if (total <= limit) return null;
  return (
    <div className="flex justify-center mt-5">
      <button
        type="button"
        onClick={onToggle}
        className="px-4 py-2 rounded-xl text-xs font-extrabold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition"
      >
        {expanded ? 'Show less ↑' : `See more (${total - limit} more) ↓`}
      </button>
    </div>
  );
}

export function HomePage() {
  const [associations, setAssociations] = useState<Association[]>(() => readPublicCache('/public/associations') || []);
  const [events, setEvents] = useState<EventItem[]>(() => readPublicCache('/public/events') || []);
  const [campaigns, setCampaigns] = useState<CampaignItem[]>(() => readPublicCache('/public/campaigns') || []);
  const [notices, setNotices] = useState<NoticeItem[]>(() => readPublicCache('/public/notices') || []);
  const [blood, setBlood] = useState<BloodCallItem[]>(() => readPublicCache('/public/urgent-blood-calls') || []);
  const [careers, setCareers] = useState<CareerItem[]>(() => readPublicCache('/public/careers') || []);
  const [blog, setBlog] = useState<BlogPostItem[]>(() => readPublicCache('/public/blog') || []);

  const [assocFilter, setAssocFilter] = useState<'ALL' | 'ACTIVE'>('ALL');
  const [bloodGroup, setBloodGroup] = useState('ALL');
  const [bloodQuery, setBloodQuery] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ type: string; title: string; subtitle?: string }>>([]);
  const [searchOpen, setSearchOpen] = useState(false);

  const [expEvents, setExpEvents] = useState(false);
  const [expCamps, setExpCamps] = useState(false);
  const [expBlood, setExpBlood] = useState(false);
  const [expNotices, setExpNotices] = useState(false);
  const [expCareers, setExpCareers] = useState(false);
  const [expBlog, setExpBlog] = useState(false);
  const [modalBlog, setModalBlog] = useState<BlogPostItem | null>(null);
  const [servicesExpanded, setServicesExpanded] = useState(false);

  // Parallel live DB hydration (zero demo fallback on homepage!)
  useEffect(() => {
    Promise.allSettled([
      fetchPublic<Association[]>('/public/associations'),
      fetchPublic<EventItem[]>('/public/events'),
      fetchPublic<CampaignItem[]>('/public/campaigns'),
      fetchPublic<NoticeItem[]>('/public/notices'),
      fetchPublic<BloodCallItem[]>('/public/urgent-blood-calls'),
      fetchPublic<CareerItem[]>('/public/careers'),
      fetchPublic<BlogPostItem[]>('/public/blog'),
    ]).then(([a, e, c, n, b, cr, bl]) => {
      if (a.status === 'fulfilled') setAssociations(Array.isArray(a.value) ? a.value : []);
      if (e.status === 'fulfilled') setEvents(sortLatest(e.value, ['createdAt', 'startsAt']));
      if (c.status === 'fulfilled') setCampaigns(sortLatest(c.value, ['createdAt']));
      if (n.status === 'fulfilled') setNotices(sortLatest(n.value, ['publishAt', 'publishedAt', 'createdAt']));
      if (b.status === 'fulfilled') setBlood(sortLatest(b.value, ['createdAt', 'neededBy']));
      if (cr.status === 'fulfilled') setCareers(sortLatest((cr.value || []).filter((x) => x.isPublic !== false), ['createdAt', 'deadline']));
      if (bl.status === 'fulfilled') setBlog(sortLatest(bl.value, ['createdAt', 'eventDate']));
    });
  }, []);

  // Debounced live search
  useEffect(() => {
    const q = searchQ.trim();
    if (q.length < 2) { setSearchResults([]); setSearchOpen(false); return; }
    const t = window.setTimeout(async () => {
      const res = await fetchPublic<{ results?: Array<{ type: string; title: string; subtitle?: string }> }>(`/public/search?q=${encodeURIComponent(q)}&limit=8`);
      setSearchResults(res?.results || []);
      setSearchOpen(true);
    }, 200);
    return () => window.clearTimeout(t);
  }, [searchQ]);

  const visibleAssocs = useMemo(
    () => (assocFilter === 'ACTIVE' ? associations.filter((a) => a.status === 'ACTIVE') : associations),
    [associations, assocFilter]
  );

  const filteredBlood = useMemo(() => {
    const q = bloodQuery.trim().toLowerCase();
    return blood.filter((b) => {
      const okG = bloodGroup === 'ALL' || b.bloodGroup === bloodGroup;
      const okQ = !q || `${b.bloodGroup} ${b.hospital} ${b.coarseLocation || ''} ${b.associationName || ''}`.toLowerCase().includes(q);
      return okG && okQ;
    });
  }, [blood, bloodGroup, bloodQuery]);

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />

      <main className="flex-1 max-w-[1240px] w-full mx-auto px-4">
        {/* Hero */}
        <section className="mt-5 relative rounded-3xl overflow-hidden hero-gradient text-white shadow-2xl border border-white/10">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-300/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-teal-300/15 blur-3xl pointer-events-none" />
          <div className="relative grid lg:grid-cols-[1.2fr_0.8fr] gap-8 p-7 sm:p-11 items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-extrabold tracking-[0.14em] uppercase text-emerald-200">
                Southeast University · One Community
              </span>
              <h1 className="text-4xl sm:text-5xl font-semibold leading-[1.08] mt-4 text-white">
                Good things grow when we <span className="text-emerald-300">connect.</span>
              </h1>
              <p className="text-emerald-50/80 mt-4 max-w-xl text-sm sm:text-base leading-relaxed">
                Discover all eight division associations, verified blood calls, events, welfare campaigns, career mentorship, research, housing, and alumni networks in one fast platform.
              </p>
              <div className="flex flex-wrap gap-3 mt-7">
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-extrabold text-sm bg-white text-emerald-950 hover:bg-emerald-50 transition shadow-lg"
                >
                  Explore Associations <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/login?mode=register"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-extrabold text-sm bg-white/12 border border-white/25 text-white hover:bg-white/20 transition backdrop-blur-md"
                >
                  Create Student Account
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['8', 'Division Associations'],
                [String(associations.filter((a) => a.status === 'ACTIVE').length || 2), 'Active at Launch'],
                ['12', 'Student Services'],
                ['1', 'Unified Platform'],
              ].map(([v, l]) => (
                <div key={l} className="rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md p-5 hover:bg-white/15 transition">
                  <div className="font-display text-3xl sm:text-4xl font-bold text-white">{v}</div>
                  <div className="text-xs font-semibold text-emerald-100/80 mt-1">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Live Search */}
        <div className="relative max-w-3xl mx-auto mt-5 z-30">
          <div className="glass-card rounded-2xl flex items-center gap-3 px-4 py-3">
            <Search className="w-4 h-4 text-[var(--muted)] shrink-0" />
            <input
              type="search"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Live search associations, events, notices, blood calls, careers..."
              className="flex-1 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none"
            />
          </div>
          {searchOpen && (
            <div className="absolute left-0 right-0 mt-2 glass-card bg-[var(--surface-solid)] rounded-2xl overflow-hidden shadow-2xl">
              {!searchResults.length ? (
                <div className="p-4 text-sm text-[var(--muted)] text-center">No matching results found.</div>
              ) : (
                searchResults.map((r, i) => (
                  <Link
                    key={i}
                    to="/login"
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--line)] last:border-0 hover:bg-[var(--surface-alt)] transition"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[var(--ink)] truncate">{r.title}</div>
                      {r.subtitle && <div className="text-xs text-[var(--muted)] truncate">{r.subtitle}</div>}
                    </div>
                    <StatusPill status={r.type} />
                  </Link>
                ))
              )}
            </div>
          )}
        </div>

        {/* Services */}
        <RevealSection id="services">
          <div className="flex items-end justify-between gap-3 mb-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">Student Services &amp; Support</h2>
              <p className="text-sm text-[var(--muted)]">Community welfare, blood coordination, and student opportunities.</p>
            </div>
            <button
              type="button"
              onClick={() => setServicesExpanded((v) => !v)}
              className="sm:hidden text-xs font-extrabold text-[var(--primary)]"
            >
              {servicesExpanded ? 'Show less' : 'See all 12'}
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {SERVICES.map(({ icon: Icon, label, to, anchor, tone }, idx) => {
              const hiddenOnMobile = !servicesExpanded && idx >= 6 ? 'hidden sm:flex' : 'flex';
              const inner = (
                <>
                  <span className={`w-10 h-10 rounded-xl grid place-items-center ${tone}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-extrabold text-[var(--ink)] text-center">{label}</span>
                </>
              );
              const cls = `glass-card glass-card-hover rounded-2xl p-4 ${hiddenOnMobile} flex-col items-center justify-center gap-2`;
              return anchor ? (
                <a key={label} href={to} className={cls}>{inner}</a>
              ) : (
                <Link key={label} to={to} className={cls}>{inner}</Link>
              );
            })}
          </div>
        </RevealSection>

        {/* Associations */}
        <RevealSection id="associations">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">Explore Associations</h2>
              <p className="text-sm text-[var(--muted)]">All eight division communities at Southeast University.</p>
            </div>
            <div className="flex items-center gap-2">
              {(['ALL', 'ACTIVE'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setAssocFilter(f)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition ${
                    assocFilter === f
                      ? 'bg-[var(--primary-soft)] text-[var(--primary)] border-transparent'
                      : 'border-[var(--line)] text-[var(--muted)] bg-[var(--surface)]'
                  }`}
                >
                  {f === 'ALL' ? 'All' : 'Active'}
                </button>
              ))}
              <Link to="/explore" className="text-xs font-extrabold text-[var(--primary)] ml-2 hover:underline">Open hub →</Link>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {!visibleAssocs.length ? (
              <EmptyState title="No associations found" subtitle="Official division associations will load from the database." />
            ) : (
              visibleAssocs.map((a) => (
                <Link
                  key={a.id}
                  to={`/explore/${a.slug}`}
                  className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="h-32 overflow-hidden relative">
                    <CoverMedia src={assocCoverUrl(a)} alt={a.name} fallbackTitle={a.name} />
                    <div className="absolute top-2.5 left-2.5 flex gap-1.5">
                      <StatusPill status={a.status} />
                    </div>
                  </div>
                  <div className="p-4 flex-1 flex flex-col gap-1.5">
                    <h3 className="text-base font-extrabold text-[var(--ink)]">{a.name}</h3>
                    <p className="text-xs text-[var(--muted)] line-clamp-2 flex-1">{a.description}</p>
                    <span className="text-xs font-extrabold text-[var(--primary)] mt-2 inline-flex items-center gap-1">
                      {a.status === 'ACTIVE' ? 'Explore & Join' : 'View Details'} <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </RevealSection>

        {/* Events */}
        <RevealSection id="activities">
          <div className="mb-4">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">Upcoming Activities</h2>
            <p className="text-sm text-[var(--muted)]">Latest events across central and division communities.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {!events.length ? (
              <EmptyState title="No upcoming activities yet" subtitle="New central and division events will appear here once published." />
            ) : (
              (expEvents ? events : events.slice(0, 3)).map((ev) => {
                const cap = Number(ev.capacity || 100);
                const reg = Number(ev.registeredCount || 0);
                const pct = cap > 0 ? Math.min(100, Math.round((reg / cap) * 100)) : 0;
                return (
                  <article key={ev.id} className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col">
                    <div className="h-36 overflow-hidden">
                      <CoverMedia src={ev.coverImageUrl} alt={ev.title} fallbackTitle={ev.title} variant="teal" />
                    </div>
                    <div className="p-4 flex-1 flex flex-col gap-1.5">
                      <h3 className="text-base font-extrabold text-[var(--ink)]">{ev.title}</h3>
                      <p className="text-xs text-[var(--muted)]">{ev.venue}</p>
                      <EventCountdown startsAt={ev.startsAt} />
                      <div className="flex justify-between text-[11px] font-bold text-[var(--muted)] mt-2">
                        <span>{reg} / {cap} seats</span>
                        <span>{Math.max(0, cap - reg)} left</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                        <div className="h-full accent-gradient" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
          <SeeMoreBtn total={events.length} limit={3} expanded={expEvents} onToggle={() => setExpEvents((v) => !v)} />
        </RevealSection>

        {/* Campaigns */}
        <RevealSection id="campaigns">
          <div className="mb-4">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">Active Campaigns</h2>
            <p className="text-sm text-[var(--muted)]">Transparent goals and welfare progress.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {!campaigns.length ? (
              <EmptyState title="No active campaigns yet" subtitle="Welfare and relief campaigns will appear here once launched." />
            ) : (
              (expCamps ? campaigns : campaigns.slice(0, 3)).map((c) => {
                const pct = Number(c.progress || 0);
                return (
                  <article key={c.id} className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col">
                    <div className="h-32 overflow-hidden">
                      <CoverMedia src={c.coverImageUrl} alt={c.title} fallbackTitle={c.title} variant="amber" />
                    </div>
                    <div className="p-4 flex-1 flex flex-col gap-2">
                      <div className="flex justify-between items-center">
                        <StatusPill status={c.scope || 'CENTRAL'} />
                        <span className="text-xs font-extrabold text-[var(--primary)]">{pct}%</span>
                      </div>
                      <h3 className="text-base font-extrabold text-[var(--ink)]">{c.title}</h3>
                      {c.serviceArea && <p className="text-xs text-[var(--muted)]">Area: {c.serviceArea}</p>}
                      <div className="h-2 rounded-full bg-[var(--surface-alt)] overflow-hidden mt-auto">
                        <div className="h-full accent-gradient" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
          <SeeMoreBtn total={campaigns.length} limit={3} expanded={expCamps} onToggle={() => setExpCamps((v) => !v)} />
        </RevealSection>

        {/* Blood + Support */}
        <RevealSection id="blood">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">Urgent Blood Calls (All 8 Divisions)</h2>
              <p className="text-sm text-[var(--muted)]">Verified requests shared across all eight divisions.</p>
            </div>
            <Link to="/login" className="px-4 py-2 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition">
              Request / Donate Blood →
            </Link>
          </div>
          <div className="glass-card rounded-2xl p-3 flex flex-wrap items-center gap-3 mb-4">
            <input
              type="search"
              value={bloodQuery}
              onChange={(e) => setBloodQuery(e.target.value)}
              placeholder="Search blood group, hospital, or division..."
              className="flex-1 min-w-[200px] rounded-xl px-3.5 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] focus:outline-none"
            />
            <div className="flex gap-1.5 flex-wrap">
              {['ALL', 'O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setBloodGroup(g)}
                  className={`px-2.5 py-1 rounded-full text-xs font-extrabold border transition ${
                    bloodGroup === g
                      ? 'bg-[var(--primary-soft)] text-[var(--primary)] border-transparent'
                      : 'border-[var(--line)] text-[var(--muted)]'
                  }`}
                >
                  {g === 'ALL' ? 'All' : g}
                </button>
              ))}
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {!filteredBlood.length ? (
              <EmptyState title="No active blood calls right now" subtitle="Verified urgent blood requests will appear here immediately." />
            ) : (
              (expBlood ? filteredBlood : filteredBlood.slice(0, 3)).map((b) => (
                <article key={b.id} className="glass-card glass-card-hover rounded-2xl p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-grid place-items-center rounded-xl px-3 py-1.5 text-sm font-extrabold bg-rose-500/15 text-rose-400">
                      {b.bloodGroup}
                    </span>
                    <StatusPill status={b.status} />
                  </div>
                  <h3 className="text-base font-extrabold text-[var(--ink)]">{b.hospital}</h3>
                  <p className="text-xs text-[var(--muted)]">{b.coarseLocation || 'Coordinator verified'}</p>
                  <div className="pt-2 mt-auto flex items-center justify-between border-t border-[var(--line)]">
                    <span className="text-[11px] font-bold text-[var(--muted)]">{b.associationName || 'All Divisions'}</span>
                    <Link to="/login" className="text-xs font-extrabold text-[var(--primary)]">I can donate →</Link>
                  </div>
                </article>
              ))
            )}
          </div>
          <SeeMoreBtn total={filteredBlood.length} limit={3} expanded={expBlood} onToggle={() => setExpBlood((v) => !v)} />

          <div className="grid md:grid-cols-2 gap-4 mt-6">
            <div className="glass-card rounded-2xl p-5 flex items-start gap-4 border-l-4 border-l-emerald-500">
              <span className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-400 grid place-items-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-[var(--ink)]">Confidential Student Support</h3>
                <p className="text-xs text-[var(--muted)] mt-1">Need private medical, financial, or emergency housing help? Sent strictly to verified coordinators.</p>
                <Link to="/login" className="inline-block mt-3 text-xs font-extrabold text-[var(--primary)] hover:underline">Request Private Help →</Link>
              </div>
            </div>
            <div className="glass-card rounded-2xl p-5 flex items-start gap-4 border-l-4 border-l-sky-500">
              <span className="w-11 h-11 rounded-xl bg-sky-500/15 text-sky-400 grid place-items-center shrink-0">
                <Star className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-[var(--ink)]">Join the Volunteer Team</h3>
                <p className="text-xs text-[var(--muted)] mt-1">Support relief drives, blood camps, and campus events across all eight division communities.</p>
                <Link to="/login?mode=register" className="inline-block mt-3 text-xs font-extrabold text-sky-400 hover:underline">Become a Volunteer →</Link>
              </div>
            </div>
          </div>
        </RevealSection>

        {/* Notices */}
        <RevealSection id="notices">
          <div className="mb-4">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">Official Notices</h2>
            <p className="text-sm text-[var(--muted)]">University-wide announcements and briefings.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {!notices.length ? (
              <EmptyState title="No official notices yet" subtitle="University-wide announcements will appear here once published." />
            ) : (
              (expNotices ? notices : notices.slice(0, 3)).map((n) => (
                <article key={n.id} className="glass-card glass-card-hover rounded-2xl p-5 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <StatusPill status={n.urgent ? 'URGENT' : 'OFFICIAL'} />
                    <Bell className="w-4 h-4 text-[var(--muted)]" />
                  </div>
                  <h3 className="text-base font-extrabold text-[var(--ink)]">{n.title}</h3>
                  <p className="text-xs text-[var(--muted)] flex-1 line-clamp-3">{n.body}</p>
                  <div className="pt-2 border-t border-[var(--line)] text-[11px] font-bold text-[var(--muted)]">
                    Published: {formatDateTime(n.publishAt || n.publishedAt || n.createdAt) || 'Recently'}
                  </div>
                </article>
              ))
            )}
          </div>
          <SeeMoreBtn total={notices.length} limit={3} expanded={expNotices} onToggle={() => setExpNotices((v) => !v)} />
        </RevealSection>

        {/* Careers */}
        <RevealSection id="careers">
          <div className="flex items-end justify-between gap-3 mb-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">Featured Careers &amp; Internships</h2>
              <p className="text-sm text-[var(--muted)]">Verified summaries — sign in to save or apply.</p>
            </div>
            <Link to="/login" className="text-xs font-extrabold text-[var(--primary)] hover:underline">Open Career Portal →</Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {!careers.length ? (
              <EmptyState title="No career or internship listings yet" subtitle="Verified job and internship opportunities will appear here once posted." />
            ) : (
              (expCareers ? careers : careers.slice(0, 3)).map((c) => (
                <Link key={c.id} to="/login" className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col">
                  <div className="h-32 overflow-hidden">
                    <CoverMedia src={c.coverImageUrl} alt={c.title} fallbackTitle={`${c.employer} · ${c.title}`} variant="indigo" />
                  </div>
                  <div className="p-4 flex-1 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <StatusPill status={c.listingType} />
                      <span className="text-[11px] font-bold text-[var(--muted)]">{c.location || 'Dhaka'}</span>
                    </div>
                    <h3 className="text-base font-extrabold text-[var(--ink)]">{c.title}</h3>
                    <p className="text-xs text-[var(--muted)]">{c.employer}{c.stipend ? ` · ${c.stipend}` : ''}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
          <SeeMoreBtn total={careers.length} limit={3} expanded={expCareers} onToggle={() => setExpCareers((v) => !v)} />
        </RevealSection>

        {/* Blog */}
        <RevealSection id="memories">
          <div className="flex items-end justify-between gap-3 mb-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--ink)]">Campus Memories &amp; Blog</h2>
              <p className="text-sm text-[var(--muted)]">Highlights from picnics, cultural evenings, and welfare drives.</p>
            </div>
            <Link to="/login" className="text-xs font-extrabold text-[var(--primary)] hover:underline">Share a story →</Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {!blog.length ? (
              <EmptyState title="No campus memories or blog stories yet" subtitle="Photos and stories from campus events will appear here." />
            ) : (
              (expBlog ? blog : blog.slice(0, 3)).map((p) => {
                const imgs = Array.isArray(p.images) && p.images.length ? p.images : p.coverImageUrl ? [p.coverImageUrl] : [];
                return (
                  <article
                    key={p.id}
                    onClick={() => setModalBlog(p)}
                    className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col cursor-pointer"
                  >
                    <ImageCarousel images={imgs} alt={p.title} heightClass="h-44" onImageClick={() => setModalBlog(p)} />
                    <div className="p-4 flex-1 flex flex-col gap-1.5">
                      <div className="flex gap-1.5 flex-wrap">
                        <StatusPill status="INFO" label={p.category} />
                        <span className="text-[11px] font-bold text-[var(--muted)]">{p.associationName || 'Central'}</span>
                      </div>
                      <h3 className="text-base font-extrabold text-[var(--ink)]">{p.title}</h3>
                      <p className="text-xs text-[var(--muted)] line-clamp-2 flex-1">{p.caption}</p>
                    </div>
                  </article>
                );
              })
            )}
          </div>
          <SeeMoreBtn total={blog.length} limit={3} expanded={expBlog} onToggle={() => setExpBlog((v) => !v)} />
        </RevealSection>
      </main>

      <Modal open={Boolean(modalBlog)} onClose={() => setModalBlog(null)} title={modalBlog?.title} maxWidth="max-w-2xl">
        {modalBlog && (
          <div className="space-y-4">
            <ImageCarousel
              images={Array.isArray(modalBlog.images) && modalBlog.images.length ? modalBlog.images : modalBlog.coverImageUrl ? [modalBlog.coverImageUrl] : []}
              alt={modalBlog.title}
              heightClass="h-64"
            />
            <div className="flex flex-wrap gap-2 items-center text-xs font-bold text-[var(--muted)]">
              <StatusPill status="INFO" label={modalBlog.category} />
              <span>{modalBlog.eventDate}</span>
              <span>{modalBlog.location || modalBlog.associationName}</span>
            </div>
            <p className="text-sm text-[var(--ink)] leading-relaxed">{modalBlog.caption}</p>
            <div className="flex justify-end">
              <Link to="/login" className="px-4 py-2 rounded-xl text-xs font-extrabold text-white accent-gradient">
                Sign in to like &amp; comment →
              </Link>
            </div>
          </div>
        )}
      </Modal>

      <Footer />
    </div>
  );
}
