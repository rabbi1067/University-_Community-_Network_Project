import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, HandHeart, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, readCached } from '../../lib/api';
import { formatDateTime, sortLatest, uploadImageFile } from '../../lib/media';
import { ConfirmDeleteModal, CoverMedia, EmptyState, IconBtn, Modal, SkeletonCards, StatusPill } from '../../components/ui/UiPrimitives';
import type { CampaignItem, EventItem } from '../../lib/types';

export function ActivitiesPage() {
  const { associationId, hasPermission, hasRole } = useAuth();
  const { showToast } = useToast();
  const isGlobal = hasRole('SUPER_ADMIN') || hasRole('CENTRAL_ADMIN');
  const canManage = isGlobal || hasPermission('EVENT_MANAGE') || hasPermission('CAMPAIGN_MANAGE') || hasRole('ASSOCIATION_ADMIN');

  const [tab, setTab] = useState<'events' | 'campaigns'>('events');
  const scope = associationId && associationId !== 'ALL' ? `?associationId=${encodeURIComponent(associationId)}` : '';
  const [events, setEvents] = useState<EventItem[]>(() => sortLatest(readCached<EventItem[]>(`/public/events${scope}`) || []));
  const [campaigns, setCampaigns] = useState<CampaignItem[]>(() => sortLatest(readCached<CampaignItem[]>(`/public/campaigns${scope}`) || []));
  const [loading, setLoading] = useState(() => !readCached(`/public/events${scope}`));

  const [evModal, setEvModal] = useState(false);
  const [evTitle, setEvTitle] = useState('');
  const [evVenue, setEvVenue] = useState('');
  const [evStarts, setEvStarts] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evCover, setEvCover] = useState('');

  const [campModal, setCampModal] = useState(false);
  const [campTitle, setCampTitle] = useState('');
  const [campGoal, setCampGoal] = useState('50000');
  const [campArea, setCampArea] = useState('Dhaka');
  const [campDesc, setCampDesc] = useState('');
  const [campCover, setCampCover] = useState('');

  const [donateTarget, setDonateTarget] = useState<CampaignItem | null>(null);
  const [donateAmount, setDonateAmount] = useState('500');
  const [donateNote, setDonateNote] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'event' | 'campaign'; id: string; title: string } | null>(null);

  const loadData = useCallback(async () => {
    const [e, c] = await Promise.allSettled([
      api.get<EventItem[]>(`/public/events${scope}`),
      api.get<CampaignItem[]>(`/public/campaigns${scope}`),
    ]);
    if (e.status === 'fulfilled') setEvents(sortLatest(Array.isArray(e.value) ? e.value : []));
    if (c.status === 'fulfilled') setCampaigns(sortLatest(Array.isArray(c.value) ? c.value : []));
    setLoading(false);
  }, [scope]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/events', {
        title: evTitle.trim(),
        venue: evVenue.trim(),
        startsAt: evStarts ? new Date(evStarts).toISOString() : new Date(Date.now() + 86400000 * 7).toISOString(),
        description: evDesc.trim(),
        coverImageUrl: evCover || undefined,
        associationId: associationId !== 'ALL' ? associationId : undefined,
      });
      showToast('Event published.');
      setEvModal(false); setEvTitle(''); setEvVenue(''); setEvStarts(''); setEvDesc(''); setEvCover('');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Could not create event.', true);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/campaigns', {
        title: campTitle.trim(),
        goalAmount: Number(campGoal) || 0,
        serviceArea: campArea.trim(),
        description: campDesc.trim(),
        coverImageUrl: campCover || undefined,
        associationId: associationId !== 'ALL' ? associationId : undefined,
      });
      showToast('Campaign created.');
      setCampModal(false); setCampTitle(''); setCampDesc(''); setCampCover('');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Could not create campaign.', true);
    }
  };

  const handleRegister = async (ev: EventItem) => {
    try {
      await api.post(`/events/${ev.id}/registrations`, {});
      showToast(`Registered for ${ev.title}.`);
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Registration failed.', true);
    }
  };

  const handleDonate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!donateTarget) return;
    try {
      await api.post(`/campaigns/${donateTarget.id}/participants`, {
        amount: Number(donateAmount) || 0,
        note: donateNote.trim(),
        role: 'DONOR',
      });
      showToast('Contribution submitted for verification.');
      setDonateTarget(null); setDonateNote('');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Could not submit contribution.', true);
    }
  };

  const pickCover = async (file: File | undefined, setter: (v: string) => void, folder: string) => {
    if (!file) return;
    try {
      setter(await uploadImageFile(file, folder));
      showToast('Cover ready.');
    } catch (err: any) {
      showToast(err?.message || 'Upload failed.', true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Events & Campaigns</h1>
          <p className="text-sm text-[var(--muted)]">Latest campus activities, welfare drives, registrations, and transparent donations.</p>
        </div>
        {canManage && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => (tab === 'events' ? setEvModal(true) : setCampModal(true))}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
            >
              <Plus className="w-4 h-4" /> New {tab === 'events' ? 'Event' : 'Campaign'}
            </button>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('events')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition ${
            tab === 'events' ? 'accent-gradient text-white' : 'glass-card text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          <CalendarDays className="w-4 h-4" /> Events ({events.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('campaigns')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition ${
            tab === 'campaigns' ? 'accent-gradient text-white' : 'glass-card text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          <HandHeart className="w-4 h-4" /> Campaigns ({campaigns.length})
        </button>
      </div>

      {loading ? (
        <SkeletonCards count={6} height="h-72" />
      ) : tab === 'events' ? (
        events.length === 0 ? (
          <EmptyState title="No events available" subtitle="Upcoming association events will appear here." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {events.map((ev) => (
              <article key={ev.id} className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col">
                <div className="h-44 relative">
                  <CoverMedia src={ev.coverImageUrl} alt={ev.title} fallbackTitle={ev.title} variant="teal" />
                  <div className="absolute top-3 left-3"><StatusPill status={ev.status} overlay /></div>
                </div>
                <div className="p-4 flex-1 flex flex-col gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)]">{ev.associationName || 'UCN'}</p>
                  <h3 className="text-base font-extrabold text-[var(--ink)] line-clamp-2">{ev.title}</h3>
                  <p className="text-xs text-[var(--muted)]">{ev.venue} · {formatDateTime(ev.startsAt)}</p>
                  {ev.description && <p className="text-xs text-[var(--muted)] line-clamp-2">{ev.description}</p>}
                  <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleRegister(ev)}
                      className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
                    >
                      Register
                    </button>
                    {canManage && (
                      <IconBtn
                        title="Delete event"
                        variant="danger"
                        onClick={() => setDeleteTarget({ kind: 'event', id: ev.id, title: ev.title })}
                      >
                        <Trash2 className="w-4 h-4" />
                      </IconBtn>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      ) : (
        campaigns.length === 0 ? (
          <EmptyState title="No active campaigns" subtitle="Welfare and relief campaigns will appear here." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {campaigns.map((c) => {
              const goal = c.goalAmount || 1;
              const pct = Math.min(100, c.progress ?? Math.round(((c.raisedAmount || 0) / goal) * 100));
              return (
                <article key={c.id} className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col">
                  <div className="h-44 relative">
                    <CoverMedia src={c.coverImageUrl} alt={c.title} fallbackTitle={c.title} variant="amber" />
                    <div className="absolute top-3 left-3"><StatusPill status={c.status} overlay /></div>
                  </div>
                  <div className="p-4 flex-1 flex flex-col gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--warn)]">{c.serviceArea || c.associationName || 'Welfare'}</p>
                    <h3 className="text-base font-extrabold text-[var(--ink)]">{c.title}</h3>
                    {c.description && <p className="text-xs text-[var(--muted)] line-clamp-2">{c.description}</p>}
                    <div className="mt-1">
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="text-[var(--primary)]">৳{(c.raisedAmount || 0).toLocaleString()}</span>
                        <span className="text-[var(--muted)]">Goal ৳{(c.goalAmount || 0).toLocaleString()} ({pct}%)</span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                        <div className="h-full accent-gradient rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setDonateTarget(c)}
                        className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
                      >
                        Donate / Join
                      </button>
                      {canManage && (
                        <IconBtn
                          title="Delete campaign"
                          variant="danger"
                          onClick={() => setDeleteTarget({ kind: 'campaign', id: c.id, title: c.title })}
                        >
                          <Trash2 className="w-4 h-4" />
                        </IconBtn>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}

      {/* Event Modal */}
      <Modal open={evModal} onClose={() => setEvModal(false)} title="Create Event">
        <form onSubmit={handleCreateEvent} className="space-y-3">
          <input required value={evTitle} onChange={(e) => setEvTitle(e.target.value)} placeholder="Event title" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <input required value={evVenue} onChange={(e) => setEvVenue(e.target.value)} placeholder="Venue (e.g., SEU Multipurpose Hall)" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <input type="datetime-local" value={evStarts} onChange={(e) => setEvStarts(e.target.value)} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <textarea rows={3} value={evDesc} onChange={(e) => setEvDesc(e.target.value)} placeholder="Event description..." className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <label className="cursor-pointer inline-flex items-center gap-2 text-xs font-bold text-[var(--primary)]">
            <ImagePlus className="w-4 h-4" /> {evCover ? 'Cover selected' : 'Upload cover image'}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => pickCover(e.target.files?.[0], setEvCover, 'events')} />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEvModal(false)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Publish Event</button>
          </div>
        </form>
      </Modal>

      {/* Campaign Modal */}
      <Modal open={campModal} onClose={() => setCampModal(false)} title="Create Campaign">
        <form onSubmit={handleCreateCampaign} className="space-y-3">
          <input required value={campTitle} onChange={(e) => setCampTitle(e.target.value)} placeholder="Campaign title" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="grid grid-cols-2 gap-3">
            <input required type="number" min="100" value={campGoal} onChange={(e) => setCampGoal(e.target.value)} placeholder="Goal (BDT)" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
            <input required value={campArea} onChange={(e) => setCampArea(e.target.value)} placeholder="Service area" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          </div>
          <textarea rows={3} value={campDesc} onChange={(e) => setCampDesc(e.target.value)} placeholder="Campaign goals and distribution plan..." className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <label className="cursor-pointer inline-flex items-center gap-2 text-xs font-bold text-[var(--primary)]">
            <ImagePlus className="w-4 h-4" /> {campCover ? 'Cover selected' : 'Upload cover image'}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => pickCover(e.target.files?.[0], setCampCover, 'campaigns')} />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCampModal(false)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Launch Campaign</button>
          </div>
        </form>
      </Modal>

      {/* Donate Modal */}
      <Modal open={Boolean(donateTarget)} onClose={() => setDonateTarget(null)} title={`Contribute to ${donateTarget?.title || 'Campaign'}`}>
        <form onSubmit={handleDonate} className="space-y-3">
          <p className="text-xs text-[var(--muted)]">Your donation pledge is logged for treasurer/admin verification.</p>
          <input required type="number" min="1" value={donateAmount} onChange={(e) => setDonateAmount(e.target.value)} placeholder="Amount (BDT)" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <textarea rows={2} value={donateNote} onChange={(e) => setDonateNote(e.target.value)} placeholder="Reference / bKash TrxID / note" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDonateTarget(null)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Submit Contribution</button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.kind === 'event' ? 'Event' : 'Campaign'}`}
        description={`Permanently delete "${deleteTarget?.title}"?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await api.del(deleteTarget.kind === 'event' ? `/events/${deleteTarget.id}` : `/campaigns/${deleteTarget.id}`);
          showToast('Deleted successfully.');
          loadData();
        }}
      />
    </div>
  );
}
