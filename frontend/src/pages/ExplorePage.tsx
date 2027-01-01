import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Search, Target } from 'lucide-react';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { Footer } from '../components/layout/Footer';
import { CoverMedia, EmptyState, StatusPill } from '../components/ui/UiPrimitives';
import { fetchPublic, readPublicCache } from '../lib/api';
import { assocCoverUrl, sortAssociations } from '../lib/media';
import type { Association, CampaignItem, EventItem } from '../lib/types';

export function ExplorePage() {
  const { slug } = useParams();
  const [assocs, setAssocs] = useState<Association[]>(() => sortAssociations(readPublicCache<Association[]>('/public/associations') || []));
  const [events, setEvents] = useState<EventItem[]>(() => readPublicCache('/public/events') || []);
  const [campaigns, setCampaigns] = useState<CampaignItem[]>(() => readPublicCache('/public/campaigns') || []);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE'>('ALL');

  useEffect(() => {
    Promise.allSettled([
      fetchPublic<Association[]>('/public/associations'),
      fetchPublic<EventItem[]>('/public/events'),
      fetchPublic<CampaignItem[]>('/public/campaigns'),
    ]).then(([a, e, c]) => {
      if (a.status === 'fulfilled') setAssocs(sortAssociations(a.value || []));
      if (e.status === 'fulfilled') setEvents(e.value || []);
      if (c.status === 'fulfilled') setCampaigns(c.value || []);
    });
  }, []);

  const selected = slug ? assocs.find((a) => a.slug === slug) : null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assocs.filter((a) => {
      const okF = filter === 'ALL' || a.status === 'ACTIVE';
      const okQ = !q || `${a.name} ${a.slug} ${a.description || ''}`.toLowerCase().includes(q);
      return okF && okQ;
    });
  }, [assocs, filter, query]);

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <main className="flex-1 max-w-[1240px] w-full mx-auto px-4 py-8">
        {selected ? (
          <div className="space-y-6">
            <Link to="/explore" className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--primary)] hover:underline">
              <ArrowLeft className="w-4 h-4" /> Back to all 8 associations
            </Link>
            <div className="glass-card rounded-3xl overflow-hidden">
              <div className="h-56 sm:h-72 relative">
                <CoverMedia src={assocCoverUrl(selected)} alt={selected.name} fallbackTitle={selected.name} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <StatusPill status={selected.status} overlay />
                    <h1 className="text-3xl sm:text-4xl font-semibold text-white mt-2">{selected.name}</h1>
                    <p className="text-sm text-emerald-100/85 mt-1 max-w-2xl">{selected.description}</p>
                  </div>
                  {selected.status === 'ACTIVE' && (
                    <Link
                      to={`/login?mode=register&assoc=${selected.slug}`}
                      className="px-5 py-2.5 rounded-xl font-extrabold text-sm text-white accent-gradient shadow-xl hover:brightness-110 transition"
                    >
                      Join {selected.name} →
                    </Link>
                  )}
                </div>
              </div>
              <div className="p-6 grid md:grid-cols-2 gap-6">
                <div className="glass-card rounded-2xl p-5">
                  <h2 className="text-xl font-semibold text-[var(--ink)] flex items-center gap-2">
                    <Target className="w-5 h-5 text-[var(--primary)]" /> Our Mission
                  </h2>
                  <p className="text-sm text-[var(--muted)] mt-2 leading-relaxed">
                    {selected.mission || 'Uniting students across districts through welfare, mentorship, and transparent governance.'}
                  </p>
                </div>
                <div className="glass-card rounded-2xl p-5">
                  <h2 className="text-xl font-semibold text-[var(--ink)] flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-[var(--primary)]" /> Our Vision
                  </h2>
                  <p className="text-sm text-[var(--muted)] mt-2 leading-relaxed">
                    {selected.vision || 'Building a trusted, career-focused regional network connecting students, seniors, and alumni.'}
                  </p>
                </div>
              </div>
            </div>

            {selected.goals?.length ? (
              <div className="glass-card rounded-2xl p-6">
                <h2 className="text-xl font-semibold text-[var(--ink)] mb-4">Our Goals</h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {selected.goals.map((g, i) => {
                    const text = typeof g === 'string' ? g : g.text;
                    const pillar = typeof g === 'string' ? null : g.pillar;
                    return (
                      <div key={i} className="rounded-xl bg-[var(--surface-alt)] border border-[var(--line)] p-4">
                        {pillar && <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--primary)]">{pillar}</span>}
                        <p className="text-sm font-semibold text-[var(--ink)] mt-0.5">{text}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h2 className="text-xl font-semibold text-[var(--ink)] mb-3">Upcoming Events</h2>
                <div className="space-y-3">
                  {!events.filter((e) => e.associationId === selected.id).length ? (
                    <EmptyState title="No events scheduled yet" />
                  ) : (
                    events.filter((e) => e.associationId === selected.id).map((ev) => (
                      <div key={ev.id} className="glass-card rounded-2xl p-4">
                        <h3 className="font-extrabold text-[var(--ink)]">{ev.title}</h3>
                        <p className="text-xs text-[var(--muted)] mt-1">{ev.venue}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-[var(--ink)] mb-3">Active Campaigns</h2>
                <div className="space-y-3">
                  {!campaigns.filter((c) => c.associationId === selected.id).length ? (
                    <EmptyState title="No active campaigns yet" />
                  ) : (
                    campaigns.filter((c) => c.associationId === selected.id).map((cp) => (
                      <div key={cp.id} className="glass-card rounded-2xl p-4">
                        <h3 className="font-extrabold text-[var(--ink)]">{cp.title}</h3>
                        <div className="h-1.5 rounded-full bg-[var(--surface-alt)] mt-2 overflow-hidden">
                          <div className="h-full accent-gradient" style={{ width: `${Number(cp.progress || 0)}%` }} />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="hero-gradient rounded-3xl p-8 text-white shadow-xl">
              <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-emerald-200">All 8 Divisions · Southeast University</span>
              <h1 className="text-3xl sm:text-4xl font-semibold mt-2">Explore Division Associations</h1>
              <p className="text-sm text-emerald-100/85 mt-2 max-w-2xl">
                Find your home division community, inspect its mission and vision, and submit one verified membership request.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-3 flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[220px] flex items-center gap-2 px-3">
                <Search className="w-4 h-4 text-[var(--muted)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Dhaka, Rajshahi, Sylhet, Chattogram..."
                  className="flex-1 bg-transparent py-1.5 text-sm text-[var(--ink)] focus:outline-none"
                />
              </div>
              <div className="inline-flex items-center rounded-xl p-1 bg-[var(--surface-alt)] border border-[var(--line)]" role="tablist">
                {([
                  ['ALL', `All Divisions (${assocs.length || 8})`],
                  ['ACTIVE', `Active (${assocs.filter((a) => a.status === 'ACTIVE').length})`],
                ] as const).map(([f, lbl]) => (
                  <button
                    key={f}
                    type="button"
                    role="tab"
                    aria-selected={filter === f}
                    onClick={() => setFilter(f)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition whitespace-nowrap ${
                      filter === f ? 'accent-gradient text-white shadow-sm' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {!filtered.length ? (
                <EmptyState title="No matching associations" />
              ) : (
                filtered.map((a) => (
                  <Link key={a.id} to={`/explore/${a.slug}`} className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col">
                    <div className="h-36 relative overflow-hidden">
                      <CoverMedia src={assocCoverUrl(a)} alt={a.name} fallbackTitle={a.name} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                      <div className="absolute top-2.5 left-2.5"><StatusPill status={a.status} overlay /></div>
                    </div>
                    <div className="p-4 flex-1 flex flex-col gap-1.5">
                      <h3 className="text-base font-extrabold text-[var(--ink)]">{a.name}</h3>
                      <p className="text-xs text-[var(--muted)] line-clamp-2 flex-1">{a.description}</p>
                      <span className="text-xs font-extrabold text-[var(--primary)] mt-2 inline-flex items-center gap-1">
                        Open Association <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
