import { useCallback, useEffect, useState } from 'react';
import { Edit3, Mail, Phone, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, readCached } from '../../lib/api';
import { initials } from '../../lib/media';
import { ConfirmDeleteModal, EmptyState, IconBtn, Modal, SkeletonCards, StatusPill } from '../../components/ui/UiPrimitives';
import type { Association } from '../../lib/types';

interface CommitteeMember {
  id: string;
  displayName: string;
  positionTitle: string;
  tier?: string;
  email?: string;
  phone?: string;
  department?: string;
  batch?: string;
  sortOrder?: number;
}

const POSITION_PRESETS = [
  'President',
  'Vice President',
  'General Secretary',
  'Joint Secretary',
  'Treasurer',
  'Organizing Secretary',
  'Publicity & Media Secretary',
  'Blood & Welfare Secretary',
  'Executive Member',
];

export function CommitteePage() {
  const { me, associationId, hasRole } = useAuth();
  const { showToast } = useToast();
  const isGlobal = hasRole('SUPER_ADMIN') || hasRole('CENTRAL_ADMIN');

  const initialAssocs = readCached<Association[]>('/public/associations') || [];
  const initialAssocId =
    (associationId && associationId !== 'ALL' ? associationId : '') ||
    me?.primaryAssociationId ||
    initialAssocs[0]?.id ||
    '';
  const [associations, setAssociations] = useState<Association[]>(initialAssocs);
  const [activeAssocId, setActiveAssocId] = useState<string>(initialAssocId);
  const [members, setMembers] = useState<CommitteeMember[]>(() =>
    initialAssocId ? (readCached<CommitteeMember[]>(`/associations/${initialAssocId}/committee/members`) || []) : []
  );
  const [loading, setLoading] = useState(() => !(initialAssocId && readCached(`/associations/${initialAssocId}/committee/members`)));

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CommitteeMember | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [positionTitle, setPositionTitle] = useState('President');
  const [tier, setTier] = useState('EXECUTIVE');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<CommitteeMember | null>(null);

  useEffect(() => {
    api.get<Association[]>('/public/associations')
      .then((res) => {
        const list = Array.isArray(res) ? res : [];
        setAssociations(list);
        const preferred =
          (associationId && associationId !== 'ALL' ? associationId : '') ||
          me?.primaryAssociationId ||
          list[0]?.id ||
          '';
        setActiveAssocId(preferred);
      })
      .catch(() => {});
  }, [associationId, me?.primaryAssociationId]);

  const loadCommittee = useCallback(async () => {
    if (!activeAssocId) { setLoading(false); return; }
    try {
      const res = await api.get<CommitteeMember[]>(`/associations/${activeAssocId}/committee/members`);
      setMembers(Array.isArray(res) ? res : []);
    } catch {
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }, [activeAssocId]);

  useEffect(() => { loadCommittee(); }, [loadCommittee]);

  const openAdd = () => {
    setEditing(null); setDisplayName(''); setPositionTitle('President'); setTier('EXECUTIVE'); setEmail(''); setPhone('');
    setModalOpen(true);
  };

  const openEdit = (m: CommitteeMember) => {
    setEditing(m);
    setDisplayName(m.displayName || '');
    setPositionTitle(m.positionTitle || 'Executive Member');
    setTier(m.tier || 'EXECUTIVE');
    setEmail(m.email || '');
    setPhone(m.phone || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssocId) return;
    try {
      const payload = {
        displayName: displayName.trim(),
        positionTitle: positionTitle.trim(),
        tier,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
      };
      if (editing) {
        await api.patch(`/associations/${activeAssocId}/committee/members/${editing.id}`, payload);
        showToast('Committee member updated.');
      } else {
        await api.post(`/associations/${activeAssocId}/committee/members`, payload);
        showToast('Committee member added.');
      }
      setModalOpen(false);
      loadCommittee();
    } catch (err: any) {
      showToast(err?.message || 'Could not save committee member.', true);
    }
  };

  const executiveLeaders = members.filter((m) =>
    /president|general secretary|treasurer/i.test(m.positionTitle || '') && !/joint/i.test(m.positionTitle || '')
  );
  const otherMembers = members.filter((m) => !executiveLeaders.includes(m));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Executive Committee</h1>
          <p className="text-sm text-[var(--muted)]">Clean leadership hierarchy — President, Vice President, General Secretary, Treasurer & Secretaries.</p>
        </div>
        <div className="flex items-center gap-2">
          {isGlobal && (
            <select
              value={activeAssocId}
              onChange={(e) => setActiveAssocId(e.target.value)}
              className="rounded-xl px-3 py-2 text-xs font-bold bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
            >
              {associations.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          )}
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
          >
            <Plus className="w-4 h-4" /> Add Leader
          </button>
        </div>
      </div>

      {loading ? (
        <SkeletonCards count={6} height="h-44" />
      ) : members.length === 0 ? (
        <EmptyState title="No committee members yet" subtitle="Start by adding the President, Vice President, General Secretary, and Treasurer." />
      ) : (
        <div className="space-y-6">
          {executiveLeaders.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-extrabold uppercase tracking-widest text-[var(--primary)]">Executive Leadership</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {executiveLeaders.map((m) => (
                  <article key={m.id} className="glass-card glass-card-hover rounded-2xl p-5 border-t-2 border-t-emerald-400 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-2xl accent-gradient text-white font-extrabold grid place-items-center shrink-0">
                          {initials(m.displayName)}
                        </div>
                        <div className="min-w-0">
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[var(--primary-soft)] text-[var(--primary)] mb-1">
                            {m.positionTitle}
                          </span>
                          <h3 className="text-base font-extrabold text-[var(--ink)] truncate">{m.displayName}</h3>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[var(--line)]">
                      <div className="flex gap-1.5">
                        {m.phone && (
                          <a href={`tel:${m.phone}`} title="Call" className="w-8 h-8 rounded-lg border border-[var(--line)] grid place-items-center text-[var(--primary)] hover:bg-[var(--primary-soft)]">
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {m.email && (
                          <a href={`mailto:${m.email}`} title="Email" className="w-8 h-8 rounded-lg border border-[var(--line)] grid place-items-center text-[var(--info)] hover:bg-[var(--info-soft)]">
                            <Mail className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                      <div className="flex gap-1.5">
                        <IconBtn title="Edit" onClick={() => openEdit(m)}><Edit3 className="w-3.5 h-3.5" /></IconBtn>
                        <IconBtn title="Delete" variant="danger" onClick={() => setDeleteTarget(m)}><Trash2 className="w-3.5 h-3.5" /></IconBtn>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {otherMembers.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-extrabold uppercase tracking-widest text-[var(--muted)]">Secretaries & Members ({otherMembers.length})</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {otherMembers.map((m) => (
                  <article key={m.id} className="glass-card rounded-2xl p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <StatusPill status="INFO" label={m.tier || 'MEMBER'} />
                      <div className="flex gap-1">
                        <IconBtn title="Edit" onClick={() => openEdit(m)}><Edit3 className="w-3.5 h-3.5" /></IconBtn>
                        <IconBtn title="Delete" variant="danger" onClick={() => setDeleteTarget(m)}><Trash2 className="w-3.5 h-3.5" /></IconBtn>
                      </div>
                    </div>
                    <h3 className="text-sm font-extrabold text-[var(--ink)] truncate">{m.displayName}</h3>
                    <p className="text-xs font-bold text-[var(--primary)] truncate">{m.positionTitle}</p>
                    <div className="flex gap-2 mt-1">
                      {m.phone && <a href={`tel:${m.phone}`} className="text-[11px] font-bold text-[var(--muted)] hover:text-[var(--primary)]">Call</a>}
                      {m.email && <a href={`mailto:${m.email}`} className="text-[11px] font-bold text-[var(--muted)] hover:text-[var(--info)]">Email</a>}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Committee Member' : 'Add Committee Member'}>
        <form onSubmit={handleSave} className="space-y-3">
          <input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Full name" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <input list="position-presets" required value={positionTitle} onChange={(e) => setPositionTitle(e.target.value)} placeholder="Position title" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <datalist id="position-presets">
            {POSITION_PRESETS.map((p) => <option key={p} value={p} />)}
          </datalist>
          <select value={tier} onChange={(e) => setTier(e.target.value)} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
            <option value="EXECUTIVE">Executive</option>
            <option value="SECRETARY">Secretary</option>
            <option value="GENERAL">General Member</option>
          </select>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (optional)" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (optional)" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Save</button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Remove Committee Member"
        description={`Remove "${deleteTarget?.displayName}" (${deleteTarget?.positionTitle})?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget || !activeAssocId) return;
          await api.del(`/associations/${activeAssocId}/committee/members/${deleteTarget.id}`);
          showToast('Committee member removed.');
          loadCommittee();
        }}
      />
    </div>
  );
}
