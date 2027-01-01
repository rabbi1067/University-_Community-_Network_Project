import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, ImagePlus, Plus, Trash2, Users } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, readCached } from '../../lib/api';
import { DIVISION_DISTRICTS } from '../../lib/demo-data.js';
import { assocCoverUrl, sortAssociations, uploadImageFile } from '../../lib/media';
import { ConfirmDeleteModal, CoverMedia, EmptyState, Modal, SkeletonCards, StatusPill } from '../../components/ui/UiPrimitives';
import type { Association } from '../../lib/types';

interface CommitteeRow {
  id: string;
  displayName: string;
  positionTitle: string;
  email?: string;
  phone?: string;
  tier?: string;
}

interface GroupLinkRow {
  id: string;
  associationId?: string;
  title: string;
  platform?: string;
  url: string;
  description?: string;
}

type TabKey = 'overview' | 'districts' | 'committee' | 'groups';

export function AssociationsPage() {
  const { me, hasPermission, hasRole } = useAuth();
  const { showToast } = useToast();
  const isGlobal = hasRole('SUPER_ADMIN') || hasRole('CENTRAL_ADMIN');

  const [associations, setAssociations] = useState<Association[]>(() =>
    sortAssociations(readCached<Association[]>('/public/associations') || [])
  );
  const [selected, setSelected] = useState<Association | null>(() => {
    const cached = sortAssociations(readCached<Association[]>('/public/associations') || []);
    return cached.find((a) => a.id === me?.primaryAssociationId) || cached[0] || null;
  });
  const [tab, setTab] = useState<TabKey>('overview');
  const [committee, setCommittee] = useState<CommitteeRow[]>(() => {
    const cached = sortAssociations(readCached<Association[]>('/public/associations') || []);
    const sel = cached.find((a) => a.id === me?.primaryAssociationId) || cached[0];
    return sel ? (readCached<CommitteeRow[]>(`/associations/${sel.id}/committee/members`) || []) : [];
  });
  const [groups, setGroups] = useState<GroupLinkRow[]>(() => {
    const cached = sortAssociations(readCached<Association[]>('/public/associations') || []);
    const sel = cached.find((a) => a.id === me?.primaryAssociationId) || cached[0];
    const all = readCached<GroupLinkRow[]>('/group-links') || [];
    return sel ? all.filter((g) => !g.associationId || g.associationId === sel.id) : all;
  });
  const [loading, setLoading] = useState(() => !readCached('/public/associations'));
  const [uploadingCover, setUploadingCover] = useState(false);

  // Add group modal
  const [groupModal, setGroupModal] = useState(false);
  const [groupTitle, setGroupTitle] = useState('');
  const [groupPlatform, setGroupPlatform] = useState('Facebook');
  const [groupUrl, setGroupUrl] = useState('');
  const [deleteGroup, setDeleteGroup] = useState<GroupLinkRow | null>(null);

  const canEditAssoc = (assoc: Association | null) => {
    if (!assoc) return false;
    if (isGlobal || hasPermission('ASSOCIATION_MANAGE')) return true;
    return hasRole('ASSOCIATION_ADMIN') && (
      assoc.id === me?.primaryAssociationId ||
      Boolean(me?.scopedAssociations?.some((s) => s.id === assoc.id))
    );
  };

  const loadAll = useCallback(async () => {
    try {
      const list = await api.get<Association[]>('/public/associations');
      const arr = sortAssociations(Array.isArray(list) ? list : []);
      setAssociations(arr);
      setSelected((prev) => {
        if (prev) return arr.find((a) => a.id === prev.id) || arr[0] || null;
        return arr.find((a) => a.id === me?.primaryAssociationId) || arr[0] || null;
      });
    } catch {
      setAssociations([]);
    } finally {
      setLoading(false);
    }
  }, [me?.primaryAssociationId]);

  useEffect(() => { loadAll(); }, [loadAll]);

  useEffect(() => {
    if (!selected) return;
    api.get<CommitteeRow[]>(`/associations/${selected.id}/committee/members`)
      .then((res) => setCommittee(Array.isArray(res) ? res : []))
      .catch(() => setCommittee([]));
    api.get<GroupLinkRow[]>('/group-links')
      .then((res) => {
        const all = Array.isArray(res) ? res : [];
        setGroups(all.filter((g) => !g.associationId || g.associationId === selected.id));
      })
      .catch(() => setGroups([]));
  }, [selected]);

  const handleCoverUpload = async (file?: File) => {
    if (!file || !selected) return;
    setUploadingCover(true);
    try {
      const url = await uploadImageFile(file, 'associations');
      await api.patch(`/admin/associations/${selected.id}/cover`, { coverImageUrl: url });
      showToast('Association cover updated.');
      loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Cover upload failed.', true);
    } finally {
      setUploadingCover(false);
    }
  };

  const toggleIntake = async (assoc: Association) => {
    try {
      await api.post(`/admin/associations/${assoc.id}/membership-intake`, {
        open: !assoc.membershipOpen,
      });
      showToast(`Membership intake ${assoc.membershipOpen ? 'closed' : 'opened'}.`);
      loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update intake status.', true);
    }
  };

  const handleJoin = async (assoc: Association) => {
    try {
      await api.post(`/associations/${assoc.id}/memberships`, { reason: 'Joining via UCN Portal' });
      showToast(`Membership request submitted for ${assoc.name}.`);
    } catch (err: any) {
      showToast(err?.message || 'Could not submit join request.', true);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await api.post('/group-links', {
        associationId: selected.id,
        title: groupTitle.trim(),
        platform: groupPlatform,
        url: groupUrl.trim(),
      });
      showToast('Group link added.');
      setGroupModal(false);
      setGroupTitle('');
      setGroupUrl('');
      const refreshed = await api.get<GroupLinkRow[]>('/group-links');
      setGroups((Array.isArray(refreshed) ? refreshed : []).filter((g) => !g.associationId || g.associationId === selected.id));
    } catch (err: any) {
      showToast(err?.message || 'Failed to add group link.', true);
    }
  };

  const selectedSlug = (selected?.slug || selected?.name || 'dhaka').toLowerCase().split(/\s+/)[0];
  const districts = DIVISION_DISTRICTS[selectedSlug] || [];
  const editable = canEditAssoc(selected);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Division Associations</h1>
          <p className="text-sm text-[var(--muted)]">Explore all 8 regional divisions, committees, districts, and verified community groups.</p>
        </div>
      </div>

      {/* Division selector strip (fixed-height cards prevent layout jumping) */}
      {loading ? (
        <SkeletonCards count={6} height="h-28" />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {associations.map((a) => {
          const active = selected?.id === a.id;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => { setSelected(a); setTab('overview'); }}
              className={`rounded-2xl p-2 text-left transition border ${
                active
                  ? 'border-emerald-400 bg-[var(--primary-soft)] shadow-lg shadow-emerald-950/20'
                  : 'glass-card hover:border-emerald-500/40'
              }`}
            >
              <div className="h-14 rounded-xl overflow-hidden mb-1.5">
                <CoverMedia src={assocCoverUrl(a)} alt={a.name} fallbackTitle={a.name} />
              </div>
              <p className="text-xs font-extrabold text-[var(--ink)] truncate">{a.name.replace(' Association', '')}</p>
              <p className="text-[10px] font-bold text-[var(--muted)] uppercase">{a.status}</p>
            </button>
          );
        })}
        </div>
      )}

      {selected ? (
        <div className="space-y-4">
          {/* Selected association hero */}
          <div className="glass-card rounded-3xl overflow-hidden">
            <div className="relative h-48 sm:h-56">
              <CoverMedia src={assocCoverUrl(selected)} alt={selected.name} fallbackTitle={selected.name} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <StatusPill status={selected.status} overlay />
                    <StatusPill status={selected.membershipOpen ? 'OPEN' : 'CLOSED'} label={selected.membershipOpen ? 'Intake Open' : 'Intake Closed'} overlay />
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">{selected.name}</h2>
                  {selected.motto && <p className="text-xs text-emerald-100/90 mt-0.5">{selected.motto}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {editable && (
                    <>
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-md transition">
                        <ImagePlus className="w-3.5 h-3.5" />
                        {uploadingCover ? 'Uploading...' : 'Change Cover'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => handleCoverUpload(e.target.files?.[0])}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => toggleIntake(selected)}
                        className="px-3 py-2 rounded-xl text-xs font-extrabold bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-md transition"
                      >
                        {selected.membershipOpen ? 'Close Intake' : 'Open Intake'}
                      </button>
                    </>
                  )}
                  {selected.membershipOpen && (
                    <button
                      type="button"
                      onClick={() => handleJoin(selected)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
                    >
                      <Users className="w-3.5 h-3.5" /> Request Membership
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="px-4 sm:px-6 border-t border-[var(--line)] flex gap-2 overflow-x-auto no-scrollbar">
              {([
                ['overview', 'Overview & Mission'],
                ['districts', `Districts (${districts.length})`],
                ['committee', `Committee (${committee.length})`],
                ['groups', `Groups (${groups.length})`],
              ] as Array<[TabKey, string]>).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTab(k)}
                  className={`py-3 px-3 text-xs font-extrabold whitespace-nowrap border-b-2 transition ${
                    tab === k
                      ? 'border-emerald-400 text-[var(--primary)]'
                      : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {tab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="glass-card rounded-2xl p-5 space-y-2">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-[var(--primary)]">Our Mission</h3>
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  {selected.mission || 'Build a trusted regional student network at Southeast University for mentorship, welfare, emergency blood support, and leadership.'}
                </p>
              </div>
              <div className="glass-card rounded-2xl p-5 space-y-2">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-[var(--info)]">Our Vision</h3>
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  {selected.vision || 'Ensure every incoming student from our division thrives academically, socially, and professionally through verified alumni ties.'}
                </p>
              </div>
              <div className="glass-card rounded-2xl p-5 space-y-2">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-[var(--warn)]">Core Responsibilities</h3>
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  {selected.description || 'Coordinate freshers reception, urgent blood donations, scholarship & housing guidance, and transparent welfare campaigns.'}
                </p>
              </div>
            </div>
          )}

          {tab === 'districts' && (
            <div className="glass-card rounded-2xl p-5">
              <h3 className="text-base font-extrabold mb-3">Covered Districts ({districts.length})</h3>
              <div className="flex flex-wrap gap-2">
                {districts.map((d, i) => (
                  <span
                    key={d}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border ${
                      i % 3 === 0
                        ? 'bg-[var(--primary-soft)] text-[var(--primary)] border-emerald-500/25'
                        : i % 3 === 1
                        ? 'bg-[var(--info-soft)] text-[var(--info)] border-blue-500/25'
                        : 'bg-[var(--warn-soft)] text-[var(--warn)] border-amber-500/25'
                    }`}
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>
          )}

          {tab === 'committee' && (
            committee.length === 0 ? (
              <EmptyState title="No committee published yet" subtitle="Association admins can add committee leaders from the Committee module." />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {committee.map((m) => (
                  <div key={m.id} className="glass-card rounded-2xl p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[var(--ink)] truncate">{m.displayName}</span>
                      <StatusPill status="ACTIVE" label={m.tier || 'LEADER'} />
                    </div>
                    <p className="text-xs font-bold text-[var(--primary)]">{m.positionTitle}</p>
                    {m.email && <p className="text-xs text-[var(--muted)] truncate">{m.email}</p>}
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'groups' && (
            <div className="space-y-3">
              {editable && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setGroupModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
                  >
                    <Plus className="w-4 h-4" /> Add Group Link
                  </button>
                </div>
              )}
              {groups.length === 0 ? (
                <EmptyState title="No group links yet" subtitle="Verified WhatsApp, Messenger, or Facebook groups will appear here." />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {groups.map((g) => (
                    <div key={g.id} className="glass-card rounded-2xl p-4 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--primary)]">{g.platform || 'Group'}</span>
                        <p className="text-sm font-extrabold text-[var(--ink)] truncate">{g.title}</p>
                        <a
                          href={g.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-[var(--info)] hover:underline mt-1"
                        >
                          Open link <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      {editable && (
                        <button
                          type="button"
                          onClick={() => setDeleteGroup(g)}
                          className="p-2 rounded-lg text-[var(--danger)] hover:bg-[var(--danger-soft)] transition"
                          aria-label="Delete group link"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <EmptyState title="No associations found" />
      )}

      <Modal open={groupModal} onClose={() => setGroupModal(false)} title="Add Verified Group Link">
        <form onSubmit={handleCreateGroup} className="space-y-3">
          <input
            required
            value={groupTitle}
            onChange={(e) => setGroupTitle(e.target.value)}
            placeholder="Group title (e.g., Batch 64 WhatsApp)"
            className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
          />
          <select
            value={groupPlatform}
            onChange={(e) => setGroupPlatform(e.target.value)}
            className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
          >
            {['Facebook', 'Messenger', 'WhatsApp', 'Telegram', 'Discord'].map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <input
            required
            type="url"
            value={groupUrl}
            onChange={(e) => setGroupUrl(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setGroupModal(false)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Save Group</button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteGroup)}
        title="Delete Group Link"
        description={`Remove "${deleteGroup?.title}" from ${selected?.name}?`}
        onClose={() => setDeleteGroup(null)}
        onConfirm={async () => {
          if (!deleteGroup) return;
          await api.del(`/group-links/${deleteGroup.id}`);
          setGroups((prev) => prev.filter((x) => x.id !== deleteGroup.id));
          showToast('Group link deleted.');
        }}
      />
    </div>
  );
}
