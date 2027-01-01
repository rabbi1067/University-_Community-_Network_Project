import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Edit3,
  PauseCircle,
  PlayCircle,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldPlus,
  Trash2,
  Users,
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
import type { AdminUserItem } from '../../lib/types';

const ROLE_OPTIONS = [
  'STUDENT',
  'MEMBER',
  'COMMITTEE_MEMBER',
  'ALUMNI',
  'TREASURER',
  'ASSOCIATION_ADMIN',
  'CENTRAL_ADMIN',
  'SUPER_ADMIN',
];

export function UsersPage() {
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const isSuper = hasRole('SUPER_ADMIN');

  const [users, setUsers] = useState<AdminUserItem[]>(() => {
    const cached = readCached<{ items?: AdminUserItem[] } | AdminUserItem[]>('/admin/users?page=0&size=100');
    if (!cached) return [];
    return sortLatest(Array.isArray(cached) ? cached : (cached?.items || []), ['createdAt']);
  });
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(() => !readCached('/admin/users?page=0&size=100'));

  const [editTarget, setEditTarget] = useState<AdminUserItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDept, setEditDept] = useState('');

  const [roleTarget, setRoleTarget] = useState<AdminUserItem | null>(null);
  const [nextRole, setNextRole] = useState('STUDENT');

  const [statusTarget, setStatusTarget] = useState<{ user: AdminUserItem; action: 'suspend' | 'block' | 'activate' } | null>(null);
  const [statusReason, setStatusReason] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<AdminUserItem | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      const res = await api.get<{ items?: AdminUserItem[] } | AdminUserItem[]>('/admin/users?page=0&size=100');
      const arr = Array.isArray(res) ? res : (res?.items || []);
      setUsers(sortLatest(arr, ['createdAt']));
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const roleTabs = useMemo(() => {
    const s = new Set<string>(['ALL']);
    users.forEach((u) => { if (u.roleCode) s.add(u.roleCode); });
    return Array.from(s);
  }, [users]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      const rOk = roleFilter === 'ALL' || u.roleCode === roleFilter;
      const qOk =
        !q ||
        `${u.displayName || ''} ${u.email} ${u.roleCode || ''} ${u.associationName || ''} ${u.phone || ''}`
          .toLowerCase()
          .includes(q);
      return rOk && qOk;
    });
  }, [users, roleFilter, query]);

  useEffect(() => { setPage(0); }, [roleFilter, query, pageSize]);

  const visible = filtered.slice(page * pageSize, page * pageSize + pageSize);

  const isProtected = (u: AdminUserItem) =>
    !isSuper && ['SUPER_ADMIN', 'CENTRAL_ADMIN'].includes(String(u.roleCode || ''));

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      await api.patch(`/admin/users/${editTarget.userId}`, {
        displayName: editName.trim(),
        email: editEmail.trim().toLowerCase(),
        phone: editPhone.trim() || undefined,
        departmentName: editDept.trim() || undefined,
      });
      showToast('User account updated.');
      setEditTarget(null);
      loadUsers();
    } catch (err: any) {
      showToast(err?.message || 'Could not update user.', true);
    }
  };

  const submitRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleTarget) return;
    try {
      await api.post(`/admin/users/${roleTarget.userId}/role`, { roleCode: nextRole });
      showToast(`Assigned role ${nextRole.replaceAll('_', ' ')}.`);
      setRoleTarget(null);
      loadUsers();
    } catch (err: any) {
      showToast(err?.message || 'Could not update role.', true);
    }
  };

  const submitStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusTarget) return;
    try {
      await api.post(`/admin/users/${statusTarget.user.userId}/${statusTarget.action}`, { reason: statusReason.trim() });
      showToast(`User ${statusTarget.action}d.`);
      setStatusTarget(null); setStatusReason('');
      loadUsers();
    } catch (err: any) {
      showToast(err?.message || 'Action failed.', true);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-bold">User Management</h1>
        <p className="text-sm text-[var(--muted)]">Full account governance with server-enforced protected-role guards and audit-logged deletions.</p>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard value={users.length} label="Total Accounts" sub="registered users" icon={<Users className="w-5 h-5" />} tone="emerald" />
        <KpiCard value={users.filter((u) => u.status === 'ACTIVE').length} label="Active" sub="currently enabled" icon={<CheckCircle2 className="w-5 h-5" />} tone="teal" />
        <KpiCard value={users.filter((u) => u.verificationStatus === 'VERIFIED').length} label="Verified" sub="identity approved" icon={<ShieldCheck className="w-5 h-5" />} tone="sky" />
        <KpiCard value={users.filter((u) => ['SUSPENDED', 'BLOCKED', 'DEACTIVATED'].includes(u.status)).length} label="Restricted" sub="suspended or blocked" icon={<ShieldAlert className="w-5 h-5" />} tone="rose" />
      </section>

      <div className="glass-card rounded-2xl p-3 flex flex-col gap-3">
        <div className="relative md:w-80">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, role..."
            className="w-full rounded-xl pl-9 pr-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {roleTabs.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                roleFilter === r ? 'accent-gradient text-white' : 'bg-[var(--surface-alt)] text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {r === 'ALL' ? 'All Roles' : r.replaceAll('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <SkeletonTable rows={8} />
      ) : visible.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)] bg-[var(--surface-alt)]/60">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-3">Role & Association</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Verification</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {visible.map((u) => {
                  const locked = isProtected(u);
                  return (
                    <tr key={u.userId} className="hover:bg-[var(--surface-alt)]/40 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-extrabold text-[var(--ink)]">{u.displayName || 'Unnamed'}</p>
                        <p className="text-xs text-[var(--muted)]">{u.email}</p>
                      </td>
                      <td className="py-3 px-3 text-xs">
                        <p className="font-extrabold text-[var(--primary)]">{(u.roleCode || 'STUDENT').replaceAll('_', ' ')}</p>
                        <p className="text-[var(--muted)]">{u.associationName || 'University-wide'}</p>
                      </td>
                      <td className="py-3 px-3"><StatusPill status={u.status} /></td>
                      <td className="py-3 px-3"><StatusPill status={u.verificationStatus || 'UNVERIFIED'} /></td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5 flex-nowrap">
                          {!locked ? (
                            <>
                              <IconBtn
                                title="Edit user (incl. email)"
                                onClick={() => {
                                  setEditTarget(u);
                                  setEditName(u.displayName || '');
                                  setEditEmail(u.email || '');
                                  setEditPhone(u.phone || '');
                                  setEditDept(u.departmentName || '');
                                }}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </IconBtn>
                              <IconBtn
                                title="Change role"
                                variant="primary"
                                onClick={() => { setRoleTarget(u); setNextRole(u.roleCode || 'STUDENT'); }}
                              >
                                <ShieldPlus className="w-3.5 h-3.5" />
                              </IconBtn>
                              {u.status === 'ACTIVE' ? (
                                <IconBtn title="Suspend" variant="warn" onClick={() => setStatusTarget({ user: u, action: 'suspend' })}>
                                  <PauseCircle className="w-3.5 h-3.5" />
                                </IconBtn>
                              ) : (
                                <IconBtn title="Activate" variant="primary" onClick={() => setStatusTarget({ user: u, action: 'activate' })}>
                                  <PlayCircle className="w-3.5 h-3.5" />
                                </IconBtn>
                              )}
                              {!['BLOCKED', 'DEACTIVATED'].includes(u.status) && (
                                <IconBtn title="Block" variant="danger" onClick={() => setStatusTarget({ user: u, action: 'block' })}>
                                  <Ban className="w-3.5 h-3.5" />
                                </IconBtn>
                              )}
                              <IconBtn title="Delete user" variant="danger" onClick={() => setDeleteTarget(u)}>
                                <Trash2 className="w-3.5 h-3.5" />
                              </IconBtn>
                            </>
                          ) : (
                            <span className="text-[11px] font-bold text-[var(--muted)] px-2">Protected</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {filtered.length > 0 && (
        <PaginationBar total={filtered.length} page={page} pageSize={pageSize} onPage={setPage} onSize={setPageSize} />
      )}

      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit User Account">
        <form onSubmit={submitEdit} className="space-y-3">
          <input required value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Full name" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <input required type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} placeholder="Email address" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="Phone" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <input value={editDept} onChange={(e) => setEditDept(e.target.value)} placeholder="Department" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditTarget(null)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Save Changes</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(roleTarget)} onClose={() => setRoleTarget(null)} title={`Assign Role — ${roleTarget?.displayName || ''}`}>
        <form onSubmit={submitRole} className="space-y-3">
          <select value={nextRole} onChange={(e) => setNextRole(e.target.value)} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
            {(isSuper ? ROLE_OPTIONS : ROLE_OPTIONS.filter((r) => r !== 'SUPER_ADMIN')).map((r) => (
              <option key={r} value={r}>{r.replaceAll('_', ' ')}</option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRoleTarget(null)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Assign Role</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(statusTarget)} onClose={() => setStatusTarget(null)} title={`${statusTarget?.action.toUpperCase()} User Account`}>
        <form onSubmit={submitStatus} className="space-y-3">
          <textarea required={statusTarget?.action !== 'activate'} rows={3} value={statusReason} onChange={(e) => setStatusReason(e.target.value)} placeholder="Audit reason..." className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setStatusTarget(null)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white bg-gradient-to-r from-red-600 to-rose-700">Confirm</button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete User Account"
        description={`Permanently delete "${deleteTarget?.displayName || deleteTarget?.email}"? This action is recorded in the audit log.`}
        requireReason
        onClose={() => setDeleteTarget(null)}
        onConfirm={async (reason) => {
          if (!deleteTarget) return;
          await api.del(`/admin/users/${deleteTarget.userId}?reason=${encodeURIComponent(reason)}`);
          showToast('User deleted and logged.');
          loadUsers();
        }}
      />
    </div>
  );
}
