import { useCallback, useEffect, useState } from 'react';
import { Briefcase, Compass, Home, Plus, Search, Trash2, Users } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, readCached } from '../../lib/api';
import { sortLatest } from '../../lib/media';
import { ConfirmDeleteModal, EmptyState, IconBtn, Modal, SkeletonCards, StatusPill } from '../../components/ui/UiPrimitives';

type Tab = 'career' | 'mentors' | 'research' | 'lost' | 'housing';

export function ServicesPage() {
  const { hasRole, hasPermission } = useAuth();
  const { showToast } = useToast();
  const canModerate = hasRole('SUPER_ADMIN') || hasRole('CENTRAL_ADMIN') || hasPermission('OPPORTUNITY_MODERATE') || hasPermission('MODERATION_MANAGE');

  const [tab, setTab] = useState<Tab>('career');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<Record<Tab, any[]>>(() => ({
    career: sortLatest(readCached('/public/careers') || []),
    mentors: readCached('/mentors') || [],
    research: sortLatest(readCached('/public/research') || []),
    lost: sortLatest(readCached('/public/lost-found') || []),
    housing: sortLatest(readCached('/public/housing') || []),
  }));
  const [loading, setLoading] = useState(() => !readCached('/public/careers'));
  const [createOpen, setCreateOpen] = useState(false);
  const [f1, setF1] = useState('');
  const [f2, setF2] = useState('');
  const [f3, setF3] = useState('');
  const [delTarget, setDelTarget] = useState<{ endpoint: string; title: string } | null>(null);

  const loadAll = useCallback(async () => {
    const [c, m, r, l, h] = await Promise.allSettled([
      api.get('/public/careers'),
      api.get('/mentors'),
      api.get('/public/research'),
      api.get('/public/lost-found'),
      api.get('/public/housing'),
    ]);
    setItems({
      career: c.status === 'fulfilled' ? sortLatest(c.value || []) : [],
      mentors: m.status === 'fulfilled' ? (m.value || []) : [],
      research: r.status === 'fulfilled' ? sortLatest(r.value || []) : [],
      lost: l.status === 'fulfilled' ? sortLatest(l.value || []) : [],
      housing: h.status === 'fulfilled' ? sortLatest(h.value || []) : [],
    });
    setLoading(false);
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const currentList = (items[tab] || []).filter((it) => {
    const q = query.trim().toLowerCase();
    return !q || JSON.stringify(it).toLowerCase().includes(q);
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (tab === 'career') {
        await api.post('/careers', { title: f1, employer: f2, listingType: 'INTERNSHIP', description: f3, isPublic: true });
      } else if (tab === 'research') {
        await api.post('/research', { title: f1, field: f2, summary: f3 });
      } else if (tab === 'lost') {
        await api.post('/lost-found', { title: f1, location: f2, kind: 'LOST', description: f3 });
      } else if (tab === 'housing') {
        await api.post('/housing', { title: f1, area: f2, rent: Number(f3) || 6000, description: f3 });
      }
      showToast('Listing published.');
      setCreateOpen(false); setF1(''); setF2(''); setF3('');
      loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Failed to publish listing.', true);
    }
  };

  const quickAction = async (it: any) => {
    try {
      if (tab === 'career') await api.post(`/careers/${it.id}/save`, {});
      else if (tab === 'mentors') await api.post('/mentorship/requests', { mentorId: it.id, note: 'Seeking mentorship' });
      else if (tab === 'research') await api.post(`/research/${it.id}/requests`, { note: 'Interested to collaborate' });
      else if (tab === 'lost') await api.post(`/lost-found/${it.id}/claims`, { note: 'This may be mine' });
      else if (tab === 'housing') await api.post(`/housing/${it.id}/contact-requests`, { note: 'Interested in this listing' });
      showToast('Request submitted successfully.');
    } catch (err: any) {
      showToast(err?.message || 'Action failed.', true);
    }
  };

  const tabs: Array<{ key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'career', label: 'Career', icon: Briefcase },
    { key: 'mentors', label: 'Mentorship', icon: Users },
    { key: 'research', label: 'Research', icon: Compass },
    { key: 'lost', label: 'Lost & Found', icon: Search },
    { key: 'housing', label: 'Housing', icon: Home },
  ];

  const placeholders: Record<Tab, [string, string, string]> = {
    career: ['Job / Internship title', 'Employer / Company', 'Description'],
    mentors: ['', '', ''],
    research: ['Project title', 'Research domain', 'Summary'],
    lost: ['Item name', 'Campus location', 'Description'],
    housing: ['Room / Flat title', 'Area (e.g., Tejgaon)', 'Rent / Details'],
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Career & Campus Services</h1>
          <p className="text-sm text-[var(--muted)]">Jobs, mentors, research teams, lost & found, and student housing.</p>
        </div>
        {tab !== 'mentors' && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
          >
            <Plus className="w-4 h-4" /> Post Listing
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
                  tab === t.key ? 'accent-gradient text-white' : 'glass-card text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label} ({items[t.key].length})
              </button>
            );
          })}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter listings..."
            className="w-full rounded-xl pl-9 pr-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
          />
        </div>
      </div>

      {loading ? (
        <SkeletonCards count={6} height="h-44" />
      ) : currentList.length === 0 ? (
        <EmptyState title="No listings found" subtitle="Add a new listing or clear your search filter." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentList.map((it) => {
            const title = it.title || it.displayName || it.name || 'Listing';
            const sub = it.employer || it.field || it.location || it.area || it.department || '';
            const endpointMap: Record<Tab, string> = {
              career: `/careers/${it.id}`,
              mentors: '',
              research: `/research/${it.id}`,
              lost: `/lost-found/${it.id}`,
              housing: `/housing/${it.id}`,
            };
            const btnLabel =
              tab === 'career' ? 'Save Job'
                : tab === 'mentors' ? 'Request Mentor'
                : tab === 'research' ? 'Request to Join'
                : tab === 'lost' ? 'Claim Item'
                : 'Contact Owner';
            return (
              <article key={it.id} className="glass-card glass-card-hover rounded-2xl p-4 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)]">{it.listingType || it.kind || sub || tab}</span>
                  <StatusPill status={it.status || 'OPEN'} />
                </div>
                <h3 className="text-base font-extrabold text-[var(--ink)]">{title}</h3>
                {sub && <p className="text-xs font-semibold text-[var(--muted)]">{sub}</p>}
                {(it.description || it.summary || it.bio) && (
                  <p className="text-xs text-[var(--muted)] line-clamp-3">{it.description || it.summary || it.bio}</p>
                )}
                <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => quickAction(it)}
                    className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
                  >
                    {btnLabel}
                  </button>
                  {canModerate && endpointMap[tab] && (
                    <IconBtn
                      title="Delete listing"
                      variant="danger"
                      onClick={() => setDelTarget({ endpoint: endpointMap[tab], title })}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </IconBtn>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={`Post New ${tab.toUpperCase()} Listing`}>
        <form onSubmit={handleCreate} className="space-y-3">
          <input required value={f1} onChange={(e) => setF1(e.target.value)} placeholder={placeholders[tab][0]} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <input required value={f2} onChange={(e) => setF2(e.target.value)} placeholder={placeholders[tab][1]} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <textarea required rows={3} value={f3} onChange={(e) => setF3(e.target.value)} placeholder={placeholders[tab][2]} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Publish</button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(delTarget)}
        title="Delete Listing"
        description={`Delete "${delTarget?.title}" permanently?`}
        onClose={() => setDelTarget(null)}
        onConfirm={async () => {
          if (!delTarget) return;
          await api.del(delTarget.endpoint);
          showToast('Listing removed.');
          loadAll();
        }}
      />
    </div>
  );
}
