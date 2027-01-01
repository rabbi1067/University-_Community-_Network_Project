import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Droplet,
  Edit3,
  MapPin,
  PauseCircle,
  PlayCircle,
  RefreshCw,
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
import { BLOOD_GROUPS } from '../../lib/config';
import { DIVISION_DISTRICTS } from '../../lib/demo-data.js';
import { initials, sortLatest } from '../../lib/media';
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

const ROLE_BADGE_STYLES: Record<string, string> = {
  SUPER_ADMIN: 'bg-purple-600 text-white dark:bg-purple-500/25 dark:text-purple-200 border-purple-700/20 dark:border-purple-400/35',
  CENTRAL_ADMIN: 'bg-indigo-600 text-white dark:bg-indigo-500/25 dark:text-indigo-200 border-indigo-700/20 dark:border-indigo-400/35',
  ASSOCIATION_ADMIN: 'bg-emerald-700 text-white dark:bg-emerald-500/25 dark:text-emerald-200 border-emerald-800/20 dark:border-emerald-400/35',
  TREASURER: 'bg-sky-600 text-white dark:bg-sky-500/25 dark:text-sky-200 border-sky-700/20 dark:border-sky-400/35',
  COMMITTEE_MEMBER: 'bg-teal-600 text-white dark:bg-teal-500/25 dark:text-teal-200 border-teal-700/20 dark:border-teal-400/35',
  ALUMNI: 'bg-amber-500 text-slate-950 dark:bg-amber-500/25 dark:text-amber-200 border-amber-600/20 dark:border-amber-400/35',
  MEMBER: 'bg-cyan-600 text-white dark:bg-cyan-500/25 dark:text-cyan-200 border-cyan-700/20 dark:border-cyan-400/35',
  STUDENT: 'bg-slate-200 text-slate-800 dark:bg-slate-700/60 dark:text-slate-200 border-slate-300 dark:border-slate-600',
};

function findDivisionForDistrict(district?: string): string {
  if (!district) return 'dhaka';
  const target = district.trim().toLowerCase();
  for (const [div, list] of Object.entries(DIVISION_DISTRICTS)) {
    if (list.some((d) => d.toLowerCase() === target)) return div;
  }
  return 'dhaka';
}

function formatBatch(batch?: string): string | null {
  if (!batch || !batch.trim()) return null;
  const clean = batch.trim();
  return /^batch/i.test(clean) ? clean : `Batch ${clean}`;
}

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
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(() => !readCached('/admin/users?page=0&size=100'));
  const [refreshing, setRefreshing] = useState(false);

  // Full Edit modal state
  const [editTarget, setEditTarget] = useState<AdminUserItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editStudentId, setEditStudentId] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editBatch, setEditBatch] = useState('');
  const [editDivision, setEditDivision] = useState('dhaka');
  const [editDistrict, setEditDistrict] = useState(DIVISION_DISTRICTS.dhaka[0]);
  const [editUpazila, setEditUpazila] = useState('');
  const [editBlood, setEditBlood] = useState('');
  const [editAddress, setEditAddress] = useState('');

  const [roleTarget, setRoleTarget] = useState<AdminUserItem | null>(null);
  const [nextRole, setNextRole] = useState('STUDENT');

  const [statusTarget, setStatusTarget] = useState<{ user: AdminUserItem; action: 'suspend' | 'block' | 'activate' } | null>(null);
  const [statusReason, setStatusReason] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<AdminUserItem | null>(null);

  const loadUsers = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await api.get<{ items?: AdminUserItem[] } | AdminUserItem[]>('/admin/users?page=0&size=100');
      const arr = Array.isArray(res) ? res : (res?.items || []);
      setUsers(sortLatest(arr, ['createdAt']));
    } catch (err: any) {
      if (!silent) showToast(err?.message || 'Failed to load users.', true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useEffect(() => { loadUsers(true); }, [loadUsers]);

  const roleCounts = useMemo(() => {
    const map = new Map<string, number>();
    users.forEach((u) => {
      const r = u.roleCode || 'STUDENT';
      map.set(r, (map.get(r) || 0) + 1);
    });
    return map;
  }, [users]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      const r = u.roleCode || 'STUDENT';
      if (roleFilter !== 'ALL' && r !== roleFilter) return false;
      if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;
      if (!q) return true;
      return `${u.displayName || ''} ${u.email} ${r} ${u.associationName || ''} ${u.phone || ''} ${u.departmentName || ''} ${u.batchLabel || ''} ${u.homeDistrict || ''} ${u.homeUpazila || ''} ${u.studentNumber || ''} ${u.bloodGroup || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [users, roleFilter, statusFilter, query]);

  useEffect(() => { setPage(0); }, [roleFilter, statusFilter, query, pageSize]);

  const visible = filtered.slice(page * pageSize, page * pageSize + pageSize);

  const isProtected = (u: AdminUserItem) =>
    !isSuper && ['SUPER_ADMIN', 'CENTRAL_ADMIN'].includes(String(u.roleCode || ''));

  const openEdit = (u: AdminUserItem) => {
    const div = findDivisionForDistrict(u.homeDistrict);
    setEditTarget(u);
    setEditName(u.displayName || '');
    setEditEmail(u.email || '');
    setEditPhone(u.phone || '');
    setEditStudentId(u.studentNumber || '');
    setEditDept(u.departmentName || '');
    setEditBatch(u.batchLabel || '');
    setEditDivision(div);
    setEditDistrict(u.homeDistrict || DIVISION_DISTRICTS[div]?.[0] || '');
    setEditUpazila(u.homeUpazila || '');
    setEditBlood(u.bloodGroup || '');
    setEditAddress(u.presentAddress || '');
  };

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      await api.patch(`/admin/users/${editTarget.userId}`, {
        displayName: editName.trim(),
        email: editEmail.trim().toLowerCase(),
        phone: editPhone.trim() || undefined,
        studentNumber: editStudentId.trim() || undefined,
        departmentName: editDept.trim() || undefined,
        batchLabel: editBatch.trim() || undefined,
        homeDistrict: editDistrict.trim() || undefined,
        homeUpazila: editUpazila.trim() || undefined,
        bloodGroup: editBlood.trim() || undefined,
        presentAddress: editAddress.trim() || undefined,
      });
      showToast('User account updated.');
      setEditTarget(null);
      loadUsers(true);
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
      loadUsers(true);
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
      loadUsers(true);
    } catch (err: any) {
      showToast(err?.message || 'Action failed.', true);
    }
  };

  const hasFilters = Boolean(query.trim()) || roleFilter !== 'ALL' || statusFilter !== 'ALL';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ink)]">User Management</h1>
          <p className="text-xs sm:text-sm text-[var(--muted)]">Roles, verified contact info, home division & account access.</p>
        </div>
        <button
          type="button"
          onClick={() => loadUsers(false)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-alt)] transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard value={users.length} label="Total Accounts" sub="registered users" icon={<Users className="w-5 h-5" />} tone="emerald" />
        <KpiCard value={users.filter((u) => u.status === 'ACTIVE').length} label="Active" sub="currently enabled" icon={<CheckCircle2 className="w-5 h-5" />} tone="teal" />
        <KpiCard value={users.filter((u) => u.verificationStatus === 'VERIFIED').length} label="Verified" sub="identity approved" icon={<ShieldCheck className="w-5 h-5" />} tone="sky" />
        <KpiCard value={users.filter((u) => ['SUSPENDED', 'BLOCKED', 'DEACTIVATED'].includes(u.status)).length} label="Restricted" sub="suspended or blocked" icon={<ShieldAlert className="w-5 h-5" />} tone="rose" />
      </section>

      {/* Clean single-row Search + Status Select, then Role Chips */}
      <div className="glass-card rounded-2xl p-3.5 space-y-2.5">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email, phone, student ID, dept, district, role..."
              className="w-full rounded-xl pl-9 pr-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded-xl px-3 py-2 text-xs font-extrabold bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] shrink-0"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="BLOCKED">Blocked</option>
            <option value="DEACTIVATED">Deactivated</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={() => { setQuery(''); setRoleFilter('ALL'); setStatusFilter('ALL'); }}
              className="px-3 py-2 rounded-xl text-xs font-extrabold border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)] transition shrink-0"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRoleFilter('ALL')}
            className={`px-3 py-1 rounded-full text-xs font-extrabold border transition ${
              roleFilter === 'ALL'
                ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--ink)]'
            }`}
          >
            All ({users.length})
          </button>
          {ROLE_OPTIONS.slice().reverse().map((r) => {
            const count = roleCounts.get(r) || 0;
            const active = roleFilter === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(active ? 'ALL' : r)}
                className={`px-3 py-1 rounded-full text-xs font-extrabold border transition ${
                  active
                    ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                    : count > 0
                    ? 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-emerald-500/40'
                    : 'bg-transparent text-[var(--muted)]/80 border-[var(--line)]/70 hover:text-[var(--ink)] hover:bg-[var(--surface-alt)]'
                }`}
              >
                {r.replaceAll('_', ' ')}{count > 0 ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <SkeletonTable rows={8} />
      ) : visible.length === 0 ? (
        <EmptyState title="No users found" subtitle="Try clearing your search or role/status filters." />
      ) : (
        <div className="space-y-3">
          {/* Balanced Desktop Table — NO dead empty gap */}
          <div className="hidden md:block glass-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full table-fixed text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)] bg-[var(--surface-alt)]/60">
                    <th className="py-3 px-4 w-[28%]">User</th>
                    <th className="py-3 px-3 w-[16%]">Academic</th>
                    <th className="py-3 px-3 w-[17%]">Role & Scope</th>
                    <th className="py-3 px-3 w-[15%]">Location</th>
                    <th className="py-3 px-3 w-[13%]">Status</th>
                    <th className="py-3 px-4 w-[11%] text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {visible.map((u) => {
                    const locked = isProtected(u);
                    const role = u.roleCode || 'STUDENT';
                    const roleStyle = ROLE_BADGE_STYLES[role] || ROLE_BADGE_STYLES.STUDENT;
                    const divName = u.homeDistrict
                      ? findDivisionForDistrict(u.homeDistrict)
                      : null;
                    const batchLabel = formatBatch(u.batchLabel);
                    return (
                      <tr key={u.userId} className="hover:bg-[var(--surface-alt)]/40 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] border border-emerald-600/20 grid place-items-center text-xs font-extrabold shrink-0">
                              {initials(u.displayName || u.email)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-extrabold text-[var(--ink)] truncate">{u.displayName || 'Unnamed'}</p>
                              <p className="text-xs text-[var(--muted)] truncate">{u.email}</p>
                              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[var(--muted)]">
                                {u.phone && <span className="font-mono">{u.phone}</span>}
                                {u.bloodGroup && (
                                  <span className="inline-flex items-center gap-0.5 text-rose-600 dark:text-rose-400 font-extrabold">
                                    <Droplet className="w-2.5 h-2.5" /> {u.bloodGroup}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs">
                          <p className="font-bold text-[var(--ink)] truncate">{u.departmentName || '—'}</p>
                          <p className="text-[11px] text-[var(--muted)] truncate">
                            {[batchLabel, u.studentNumber ? `ID: ${u.studentNumber}` : null].filter(Boolean).join(' · ') || 'No batch set'}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-xs">
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide whitespace-nowrap ${roleStyle}`}>
                            {role.replaceAll('_', ' ')}
                          </span>
                          <p className="text-[11px] text-[var(--muted)] mt-1 truncate">
                            {u.associationName || 'University-wide'}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-xs">
                          {u.homeDistrict ? (
                            <div className="flex items-start gap-1.5 min-w-0">
                              <MapPin className="w-3.5 h-3.5 text-[var(--primary)] shrink-0 mt-0.5" />
                              <div className="min-w-0">
                                <p className="font-bold text-[var(--ink)] truncate">{u.homeDistrict}</p>
                                <p className="text-[11px] text-[var(--muted)] truncate">
                                  {[u.homeUpazila, divName ? `${divName.charAt(0).toUpperCase() + divName.slice(1)} Div.` : null].filter(Boolean).join(', ')}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openEdit(u)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-500/12 text-[var(--warn)] border border-amber-500/25 hover:brightness-95 transition"
                            >
                              <MapPin className="w-3 h-3" /> Not set
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-col items-start gap-1">
                            <StatusPill status={u.status} />
                            <StatusPill status={u.verificationStatus || 'UNVERIFIED'} />
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1 flex-nowrap">
                            {!locked ? (
                              <>
                                <IconBtn title="Edit user (email, phone, division, district, upazila)" onClick={() => openEdit(u)}>
                                  <Edit3 className="w-3.5 h-3.5" />
                                </IconBtn>
                                <IconBtn
                                  title="Change role"
                                  variant="primary"
                                  onClick={() => { setRoleTarget(u); setNextRole(role); }}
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

          {/* Mobile Cards */}
          <div className="md:hidden space-y-2.5">
            {visible.map((u) => {
              const locked = isProtected(u);
              const role = u.roleCode || 'STUDENT';
              const roleStyle = ROLE_BADGE_STYLES[role] || ROLE_BADGE_STYLES.STUDENT;
              const batchLabel = formatBatch(u.batchLabel);
              return (
                <div key={u.userId} className="glass-card rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] grid place-items-center text-xs font-extrabold shrink-0">
                        {initials(u.displayName || u.email)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-extrabold text-sm text-[var(--ink)] truncate">{u.displayName || 'Unnamed'}</p>
                        <p className="text-[11px] text-[var(--muted)] truncate">{u.email}</p>
                      </div>
                    </div>
                    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase shrink-0 ${roleStyle}`}>
                      {role.replaceAll('_', ' ')}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--muted)]">
                    {u.departmentName && <span className="font-bold text-[var(--ink)]">{u.departmentName}{batchLabel ? ` · ${batchLabel}` : ''}</span>}
                    {u.phone && <span className="font-mono">{u.phone}</span>}
                    {u.homeDistrict ? (
                      <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3 text-[var(--primary)]" /> {u.homeDistrict}{u.homeUpazila ? `, ${u.homeUpazila}` : ''}</span>
                    ) : (
                      <span className="text-[var(--warn)] font-bold">Location not set</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--line)]/60">
                    <div className="flex items-center gap-1.5">
                      <StatusPill status={u.status} />
                      <StatusPill status={u.verificationStatus || 'UNVERIFIED'} />
                    </div>
                    {!locked && (
                      <div className="flex items-center gap-1">
                        <IconBtn title="Edit user" onClick={() => openEdit(u)}><Edit3 className="w-3.5 h-3.5" /></IconBtn>
                        <IconBtn title="Change role" variant="primary" onClick={() => { setRoleTarget(u); setNextRole(role); }}><ShieldPlus className="w-3.5 h-3.5" /></IconBtn>
                        <IconBtn title="Delete user" variant="danger" onClick={() => setDeleteTarget(u)}><Trash2 className="w-3.5 h-3.5" /></IconBtn>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <PaginationBar total={filtered.length} page={page} pageSize={pageSize} onPage={setPage} onSize={setPageSize} />
        </div>
      )}

      {/* Full Edit User Modal */}
      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit User Account">
        <form onSubmit={submitEdit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Full Name *</label>
              <input required value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Full name" className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Email (Admin Editable) *</label>
              <input required type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} placeholder="Email address" className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Phone (BD)</label>
              <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="017XXXXXXXX" className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Student ID</label>
              <input value={editStudentId} onChange={(e) => setEditStudentId(e.target.value)} placeholder="e.g. 2022000000001" className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Department</label>
              <input value={editDept} onChange={(e) => setEditDept(e.target.value)} placeholder="CSE, BBA, EEE..." className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Batch</label>
              <input value={editBatch} onChange={(e) => setEditBatch(e.target.value)} placeholder="e.g. 65" className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Blood Group</label>
              <select value={editBlood} onChange={(e) => setEditBlood(e.target.value)} className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
                <option value="">Not set</option>
                {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Home Division</label>
              <select
                value={editDivision}
                onChange={(e) => {
                  const d = e.target.value;
                  setEditDivision(d);
                  setEditDistrict(DIVISION_DISTRICTS[d]?.[0] || '');
                }}
                className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
              >
                {Object.keys(DIVISION_DISTRICTS).map((d) => (
                  <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Home District</label>
              <select value={editDistrict} onChange={(e) => setEditDistrict(e.target.value)} className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
                {(DIVISION_DISTRICTS[editDivision] || []).map((dist) => (
                  <option key={dist} value={dist}>{dist}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Home Upazila</label>
              <input value={editUpazila} onChange={(e) => setEditUpazila(e.target.value)} placeholder="e.g. Savar" className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Present Address</label>
            <textarea rows={2} value={editAddress} onChange={(e) => setEditAddress(e.target.value)} placeholder="House, road, area..." className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          </div>

          <div className="flex justify-end gap-2 pt-1">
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
          loadUsers(true);
        }}
      />
    </div>
  );
}
