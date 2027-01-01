import { useCallback, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { api, readCached } from '../../lib/api';
import { formatDateTime, sortLatest } from '../../lib/media';
import { EmptyState, IconBtn, Modal, SkeletonTable, StatusPill } from '../../components/ui/UiPrimitives';

interface VerificationRow {
  id: string;
  userId?: string;
  displayName?: string;
  email?: string;
  studentNumber?: string;
  departmentName?: string;
  batchLabel?: string;
  associationName?: string;
  status: string;
  createdAt?: string;
}

export function VerificationsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<VerificationRow[]>(() => {
    const cached = readCached<VerificationRow[] | { items?: VerificationRow[] }>('/admin/verifications');
    const arr = Array.isArray(cached) ? cached : (cached?.items || []);
    return sortLatest(arr);
  });
  const [loading, setLoading] = useState(() => !readCached('/admin/verifications'));
  const [rejectTarget, setRejectTarget] = useState<VerificationRow | null>(null);
  const [reason, setReason] = useState('');

  const loadData = useCallback(async () => {
    try {
      const res = await api.get<VerificationRow[]>('/admin/verifications');
      const arr = Array.isArray(res) ? res : ((res as any)?.items || []);
      setItems(sortLatest(arr));
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const approve = async (row: VerificationRow) => {
    const uid = row.userId || row.id;
    try {
      await api.post(`/admin/verifications/${uid}/approve`, {});
      showToast(`${row.displayName || 'Student'} verified.`);
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Approval failed.', true);
    }
  };

  const reject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    const uid = rejectTarget.userId || rejectTarget.id;
    try {
      await api.post(`/admin/verifications/${uid}/reject`, { reason: reason.trim() });
      showToast('Verification rejected.');
      setRejectTarget(null); setReason('');
      loadData();
    } catch (err: any) {
      showToast(err?.message || 'Rejection failed.', true);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-bold">Student Verifications</h1>
        <p className="text-sm text-[var(--muted)]">Review incoming student identity requests before granting verified campus access.</p>
      </div>

      {loading ? (
        <SkeletonTable rows={5} />
      ) : items.length === 0 ? (
        <EmptyState title="Queue is clear" subtitle="All student verification requests have been processed." />
      ) : (
        <div className="space-y-3">
          {items.map((row) => (
            <article key={row.id} className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-extrabold text-[var(--ink)]">{row.displayName || 'Student'}</h3>
                  <StatusPill status={row.status} />
                </div>
                <p className="text-xs text-[var(--muted)]">
                  {row.email} · {row.studentNumber || 'No ID'} · {row.departmentName || 'SEU'} {row.batchLabel ? `(${row.batchLabel})` : ''}
                </p>
                <p className="text-[11px] font-semibold text-[var(--muted)]">
                  {row.associationName || 'Unassigned'} · {formatDateTime(row.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <IconBtn title="Approve" variant="primary" onClick={() => approve(row)}><Check className="w-4 h-4" /></IconBtn>
                <IconBtn title="Reject" variant="danger" onClick={() => setRejectTarget(row)}><X className="w-4 h-4" /></IconBtn>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} title="Reject Verification">
        <form onSubmit={reject} className="space-y-3">
          <textarea required rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explain what is missing or mismatched..." className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRejectTarget(null)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white bg-gradient-to-r from-red-600 to-rose-700">Reject Request</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
