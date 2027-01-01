import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  PauseCircle,
  PlayCircle,
  Search,
  ShieldAlert,
  ShieldPlus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, readCached } from '../../lib/api';
import { sortLatest } from '../../lib/media';
import {
  ConfirmDeleteModal,
  EmptyState,
  IconBtn,
  KpiCard,
  Modal,
  PaginationBar,
  SkeletonTable,
  StatusPill,
} from '../../components/ui/UiPrimitives';
import type { MemberItem } from '../../lib/types';

interface DelegatableRole {
  code: string;
  label?: string;
}

export function MembersPage() {
  const { associationId } = useAuth();
  const { showToast } = useToast();

  const [members, setMembers] = useState<MemberItem[]>(() => {
    if (associationId !== 'ALL') {
      const cached = readCached<any>(`/associations/${encodeURIComponent(associationId)}/members`);
      const arr = Array.isArray(cached) ? cached : (cached?.items || []);
      return sortLatest(arr, ['createdAt', 'joinedAt']);
    }
    const assocs = readCached<Array<{ id: string; name?: string }>>('/public/associations') || [];
    if (!assocs.length) return [];
    const combined = assocs.flatMap((a) => {
      const res = readCached<any>(`/associations/${encodeURIComponent(a.id)}/members`);
      const rows: MemberItem[] = Array.isArray(res) ? res : (res?.items || []);
      return rows.map((r) => ({ ...r, associationName: r.associationName || a.name }));
    });
    return sortLatest(combined, ['createdAt', 'joinedAt']);
  });
  const [roles, setRoles] = useState<DelegatableRole[]>(() => {
    const cached = readCached<any[]>('/memberships/delegatable-roles');
    return Array.isArray(cached) ? cached.map((r: any) => (typeof r === 'string' ? { code: r, label: r.replaceAll('_', ' ') } : r)) : [];
  });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(() => {
    if (associationId !== 'ALL') return !readCached(`/associations/${encodeURIComponent(associationId)}/members`);
    return !readCached('/public/associations');
  });

  const [roleTarget, setRoleTarget] = useState<MemberItem | null>(null);
  const [selectedRole, setSelectedRole] = useState('');
  const [editTarget, setEditTarget] = useState<MemberItem | null>(null);
  const [editDistrict, setEditDistrict] = useState('');
  const [editUpazila, setEditUpazila] = useState('');
  const [reasonTarget, setReasonTarget] = useState<{ member: MemberItem; action: 'suspend' | 'block' | 'reject' } | null>(null);
  const [reasonText, setReasonText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<MemberItem | null>(null);

  const loadData = useCallback(async () => {
    const [aRes, rRes] = await Promise.allSettled([
      associationId !== 'ALL'
        ? api.get<MemberItem[]>(`/associations/${encodeURIComponent(associationId)}/members`)
        : api.get<Array<{ id: string; name?: string }>>('/public/associations').then(async (assocs) => {
            const list = Array.isArray(assocs) ? assocs : [];
            const results = await Promise.allSettled(
              list.map((a) =>
                api.get<any>(`/associations/${encodeURIComponent(a.id)}/members`).then((res) => {
                  const rows: MemberItem[] = Array.isArray(res) ? res : (res?.items || []);
                  return rows.map((r) => ({ ...r, associationName: r.associationName || a.name }));
                })
              )
            );
            return results.flatMap((x) => (x.status === 'fulfilled' ? x.value : []));
          }),
      api.get<DelegatableRole[]>('/memberships/delegatable-roles'),
    ]);
    if (aRes.status === 'fulfilled') {
      const arr = Array.isArray(aRes.value) ? aRes.value : ((aRes.value as any)?.items || []);
      setMembers(sortLatest(arr, ['createdAt', 'joinedAt']));
    } else {
      setMembers([]);
    }
    if (rRes.status === 'fulfilled' && Array.isArray(rRes.value)) {
      setRoles(rRes.value.map((r: any) => (typeof r === 'string' ? { code: r, label: r.replaceAll('_', ' ') } : r)));
    } else {
      setRoles([
        { code: 'MEMBER', label: 'General Member' },
        { code: 'COMMITTEE_MEMBER', label: 'Committee Member' },
        { code: 'TREASURER', label: 'Treasurer' },
        { code: 'VOLUNTEER_LEAD', label: 'Volunteer Lead' },
      ]);
    }
    setLoading(false);
  }, [associationId]);

  useEffect(() => { loadData(); }, [loadData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => {
      const s = String(m.status || '').toUpperCase();
      const stOk = statusFilter === 'ALL' || s === statusFilter || (statusFilter === 'ACTIVE' && s === 'APPROVED');
      const qOk =
        !q ||
        `${m.displayName || ''} ${m.email || ''} ${m.membershipNumber || ''} ${m.associationName || ''} ${m.district || ''} ${m.roleCode || ''}`
          .toLowerCase()
          .includes(q);
      return stOk && qOk;
    });
  }, [members, statusFilter, query]);

  useEffect(() => { setPage(0); }, [statusFilter, query, pageSize]);

  const visible = filtered.slice(page * pageSize, page * pageSize + pageSize);
  const pendingCount = members.filter((m) => m.status === 'PENDING').length;
  const activeCount = members.filter((m) => ['ACTIVE', 'APPROVED'].includes(String(m.status || '').toUpperCase())).length;
  const restrictedCount = members.filter((m) => ['SUSPENDED', 'BLOCKED'].includes(m.status)).length;

  const quickAction = async (m: MemberItem, action: 'approve' | 'reactivate') => {
    try {
      await api.post(`/memberships/${m.id}/${action}`, {});
      showToast(`Member ${action === 'approve' ? 'approved' : 'reactivated'}.`);
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Action failed.', true);
    }
  };

  const submitReasonAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reasonTarget) return;
    try {
      await api.post(`/memberships/${reasonTarget.member.id}/${reasonTarget.action}`, { reason: reasonText.trim() });
      showToast(`Member ${reasonTarget.action}ed.`);
      setReasonTarget(null); setReasonText('');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Action failed.', true);
    }
  };

  const submitRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleTarget || !selectedRole) return;
    try {
      await api.post(`/memberships/${roleTarget.id}/role`, { roleCode: selectedRole });
      showToast(`Role updated to ${selectedRole.replaceAll('_', ' ')}.`);
      setRoleTarget(null);
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Could not update role.', true);
    }
  };

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      await api.patch(`/memberships/${editTarget.id}`, {
        district: editDistrict.trim(),
        upazila: editUpazila.trim(),
      });
      showToast('Member record updated.');
      setEditTarget(null);
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Could not update member.', true);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-bold">Association Members</h1>
        <p className="text-sm text-[var(--muted)]">Approve applicants, delegate leadership roles, edit district tags, and enforce governance.</p>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard value={members.length} label="Total Members" sub="in current scope" icon={<Users className="w-5 h-5" />} tone="indigo" />
        <KpiCard value={activeCount} label="Active" sub="approved members" icon={<CheckCircle2 className="w-5 h-5" />} tone="emerald" />
        <KpiCard value={pendingCount} label="Pending Review" sub="awaiting decision" icon={<Clock className="w-5 h-5" />} tone="amber" />
        <KpiCard value={restrictedCount} label="Suspended / Blocked" sub="action restricted" icon={<ShieldAlert className="w-5 h-5" />} tone="rose" />
      </section>

      <div className="glass-card rounded-2xl p-3 flex flex-col gap-3">
        <div className="relative md:w-80">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, ID, district..."
            className="w-full rounded-xl pl-9 pr-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'PENDING', 'ACTIVE', 'SUSPENDED', 'BLOCKED', 'REJECTED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                statusFilter === st ? 'accent-gradient text-white' : 'bg-[var(--surface-alt)] text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <SkeletonTable rows={8} />
      ) : visible.length === 0 ? (
        <EmptyState title="No members match this filter" />
      ) : (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)] bg-[var(--surface-alt)]/60">
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-3">Division / District</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {visible.map((m) => (
                  <tr key={m.id} className="hover:bg-[var(--surface-alt)]/40 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-extrabold text-[var(--ink)]">{m.displayName || 'Member'}</p>
                      <p className="text-xs text-[var(--muted)]">{m.email || m.membershipNumber || '—'}</p>
                    </td>
                    <td className="py-3 px-3 text-xs text-[var(--muted)]">
                      <p className="font-bold text-[var(--ink)]">{m.associationName || '—'}</p>
                      <p>{m.district || 'Unset'}{m.upazila ? `, ${m.upazila}` : ''}</p>
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-xs font-extrabold text-[var(--primary)]">
                        {(m.delegatedRole || m.roleCode || 'MEMBER').replaceAll('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-3"><StatusPill status={m.status} /></td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5 flex-nowrap">
                        {m.status === 'PENDING' && (
                          <>
                            <IconBtn title="Approve member" variant="primary" onClick={() => quickAction(m, 'approve')}><Check className="w-3.5 h-3.5" /></IconBtn>
                            <IconBtn title="Reject member" variant="danger" onClick={() => setReasonTarget({ member: m, action: 'reject' })}><X className="w-3.5 h-3.5" /></IconBtn>
                          </>
                        )}
                        <IconBtn title="Edit district" onClick={() => { setEditTarget(m); setEditDistrict(m.district || ''); setEditUpazila(m.upazila || ''); }}><Edit3 className="w-3.5 h-3.5" /></IconBtn>
                        <IconBtn title="Assign role" variant="primary" onClick={() => { setRoleTarget(m); setSelectedRole(m.delegatedRole || m.roleCode || roles[0]?.code || 'MEMBER'); }}><ShieldPlus className="w-3.5 h-3.5" /></IconBtn>
                        {m.status === 'ACTIVE' && (
                          <IconBtn title="Suspend member" variant="warn" onClick={() => setReasonTarget({ member: m, action: 'suspend' })}><PauseCircle className="w-3.5 h-3.5" /></IconBtn>
                        )}
                        {['SUSPENDED', 'BLOCKED'].includes(m.status) && (
                          <IconBtn title="Reactivate member" variant="primary" onClick={() => quickAction(m, 'reactivate')}><PlayCircle className="w-3.5 h-3.5" /></IconBtn>
                        )}
                        {m.status !== 'BLOCKED' && (
                          <IconBtn title="Block member" variant="danger" onClick={() => setReasonTarget({ member: m, action: 'block' })}><Ban className="w-3.5 h-3.5" /></IconBtn>
                        )}
                        <IconBtn title="Delete member" variant="danger" onClick={() => setDeleteTarget(m)}><Trash2 className="w-3.5 h-3.5" /></IconBtn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {filtered.length > 0 && (
        <PaginationBar
          total={filtered.length}
          page={page}
          pageSize={pageSize}
          onPage={setPage}
          onSize={setPageSize}
        />
      )}

      <Modal open={Boolean(roleTarget)} onClose={() => setRoleTarget(null)} title={`Assign Role — ${roleTarget?.displayName || ''}`}>
        <form onSubmit={submitRole} className="space-y-3">
          <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
            {roles.map((r) => <option key={r.code} value={r.code}>{r.label || r.code.replaceAll('_', ' ')}</option>)}
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRoleTarget(null)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Save Role</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title={`Edit Member — ${editTarget?.displayName || ''}`}>
        <form onSubmit={submitEdit} className="space-y-3">
          <input value={editDistrict} onChange={(e) => setEditDistrict(e.target.value)} placeholder="District" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <input value={editUpazila} onChange={(e) => setEditUpazila(e.target.value)} placeholder="Upazila / Thana" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditTarget(null)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Update</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(reasonTarget)} onClose={() => setReasonTarget(null)} title={`${reasonTarget?.action.toUpperCase()} Member`}>
        <form onSubmit={submitReasonAction} className="space-y-3">
          <textarea required rows={3} value={reasonText} onChange={(e) => setReasonText(e.target.value)} placeholder="Reason for audit log..." className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReasonTarget(null)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white bg-gradient-to-r from-red-600 to-rose-700">Confirm</button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Membership Record"
        description={`Remove "${deleteTarget?.displayName}" permanently from ${deleteTarget?.associationName || 'this association'}?`}
        requireReason
        onClose={() => setDeleteTarget(null)}
        onConfirm={async (reason) => {
          if (!deleteTarget) return;
          await api.del(`/memberships/${deleteTarget.id}?reason=${encodeURIComponent(reason)}`);
          showToast('Membership deleted.');
          loadData();
        }}
      />
    </div>
  );
}
