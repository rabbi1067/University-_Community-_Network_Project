import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, Check, Search, Trash2, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, readCached } from '../../lib/api';
import { initials } from '../../lib/media';
import { ConfirmDeleteModal, EmptyState, IconBtn, Modal, SkeletonCards, StatusPill } from '../../components/ui/UiPrimitives';

interface AlumniRow {
  id?: string;
  userId?: string;
  displayName: string;
  associationName?: string;
  departmentName?: string;
  graduationYear?: string | number;
  currentRole?: string;
  company?: string;
  verificationStatus?: string;
  linkedinUrl?: string;
}

export function AlumniPage() {
  const { hasRole, hasPermission } = useAuth();
  const { showToast } = useToast();
  const isAdmin = hasRole('SUPER_ADMIN') || hasRole('CENTRAL_ADMIN') || hasPermission('VERIFICATION_DECIDE');

  const [alumni, setAlumni] = useState<AlumniRow[]>(() => readCached<AlumniRow[]>('/public/alumni') || []);
  const [pending, setPending] = useState<AlumniRow[]>(() => (isAdmin ? (readCached<AlumniRow[]>('/admin/alumni/pending') || []) : []));
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(() => !readCached('/public/alumni'));
  const [profileOpen, setProfileOpen] = useState(false);
  const [company, setCompany] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [gradYear, setGradYear] = useState('2024');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AlumniRow | null>(null);

  const loadAll = useCallback(async () => {
    const [a, p] = await Promise.allSettled([
      api.get<AlumniRow[]>('/public/alumni'),
      isAdmin ? api.get<AlumniRow[]>('/admin/alumni/pending') : Promise.resolve([]),
    ]);
    if (a.status === 'fulfilled') setAlumni(Array.isArray(a.value) ? a.value : []);
    if (p.status === 'fulfilled') setPending(Array.isArray(p.value) ? p.value : []);
    setLoading(false);
  }, [isAdmin]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return alumni.filter((a) => !q || `${a.displayName} ${a.company || ''} ${a.currentRole || ''} ${a.associationName || ''} ${a.departmentName || ''}`.toLowerCase().includes(q));
  }, [alumni, query]);

  const saveMyAlumni = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/me/alumni-profile', {
        company: company.trim(),
        currentRole: roleTitle.trim(),
        graduationYear: Number(gradYear) || 2024,
        linkedinUrl: linkedinUrl.trim() || undefined,
      });
      showToast('Alumni profile submitted for verification.');
      setProfileOpen(false);
      loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Could not update alumni profile.', true);
    }
  };

  const reviewAlumni = async (row: AlumniRow, action: 'verify' | 'reject') => {
    const id = row.id || row.userId;
    if (!id) return;
    try {
      await api.post(`/admin/alumni/${id}/${action}`, {});
      showToast(`Alumni ${action === 'verify' ? 'verified' : 'rejected'}.`);
      loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Action failed.', true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Alumni Network</h1>
          <p className="text-sm text-[var(--muted)]">Connect with verified Southeast University graduates across all 8 divisions.</p>
        </div>
        <button
          type="button"
          onClick={() => setProfileOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
        >
          <Award className="w-4 h-4" /> My Alumni Profile
        </button>
      </div>

      {isAdmin && pending.length > 0 && (
        <section className="glass-card rounded-2xl p-4 space-y-3 border border-amber-500/30">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--warn)]">Pending Alumni Verifications ({pending.length})</h2>
          <div className="space-y-2">
            {pending.map((row) => (
              <div key={row.id || row.userId} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[var(--surface-alt)]">
                <div>
                  <p className="text-sm font-extrabold">{row.displayName}</p>
                  <p className="text-xs text-[var(--muted)]">{row.currentRole} @ {row.company} · {row.associationName} · Class of {row.graduationYear}</p>
                </div>
                <div className="flex gap-1.5">
                  <IconBtn title="Verify alumni" variant="primary" onClick={() => reviewAlumni(row, 'verify')}><Check className="w-4 h-4" /></IconBtn>
                  <IconBtn title="Reject alumni" variant="danger" onClick={() => reviewAlumni(row, 'reject')}><X className="w-4 h-4" /></IconBtn>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search alumni by name, company, division..."
          className="w-full rounded-xl pl-9 pr-3 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
        />
      </div>

      {loading ? (
        <SkeletonCards count={6} height="h-44" />
      ) : filtered.length === 0 ? (
        <EmptyState title="No verified alumni found" subtitle="Verified graduates will show up here for networking & mentorship." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((a) => (
            <article key={a.id || a.userId || a.displayName} className="glass-card glass-card-hover rounded-2xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-full accent-gradient text-white font-extrabold grid place-items-center shrink-0">
                    {initials(a.displayName)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-[var(--ink)] truncate">{a.displayName}</h3>
                    <p className="text-xs text-[var(--primary)] font-bold truncate">{a.currentRole || 'Alumni'}</p>
                  </div>
                </div>
                <StatusPill status={a.verificationStatus || 'VERIFIED'} />
              </div>
              <div className="text-xs text-[var(--muted)] space-y-0.5">
                {a.company && <p>Company: <strong className="text-[var(--ink)]">{a.company}</strong></p>}
                <p>{a.associationName || 'SEU'} · {a.departmentName || 'Graduate'} {a.graduationYear ? `· ${a.graduationYear}` : ''}</p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--line)]">
                {a.linkedinUrl ? (
                  <a href={a.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-extrabold text-[var(--info)] hover:underline">
                    LinkedIn Profile →
                  </a>
                ) : <span className="text-[11px] text-[var(--muted)]">Verified Member</span>}
                {isAdmin && (a.id || a.userId) && (
                  <IconBtn title="Delete alumni" variant="danger" onClick={() => setDeleteTarget(a)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </IconBtn>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={profileOpen} onClose={() => setProfileOpen(false)} title="Update Alumni Profile">
        <form onSubmit={saveMyAlumni} className="space-y-3">
          <input required value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="Current role / title" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <input required value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company / Organization" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <input required value={gradYear} onChange={(e) => setGradYear(e.target.value)} placeholder="Graduation year" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <input type="url" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} placeholder="https://linkedin.com/in/..." className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setProfileOpen(false)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Save Profile</button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Alumni Record"
        description={`Remove "${deleteTarget?.displayName}" from the alumni directory?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await api.del(`/admin/alumni/${deleteTarget.id || deleteTarget.userId}`);
          showToast('Alumni record removed.');
          loadAll();
        }}
      />
    </div>
  );
}
