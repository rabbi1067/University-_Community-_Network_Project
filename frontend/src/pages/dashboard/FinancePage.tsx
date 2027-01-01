import { useCallback, useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Check, Clock, Plus, Wallet, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, readCached } from '../../lib/api';
import { formatDateTime, sortLatest } from '../../lib/media';
import { EmptyState, IconBtn, KpiCard, Modal, SkeletonTable, StatusPill } from '../../components/ui/UiPrimitives';

interface LedgerEntry {
  id: string;
  kind?: string;
  entryType?: string;
  amount: number;
  title?: string;
  targetTitle?: string;
  note?: string;
  description?: string;
  donorName?: string;
  txnId?: string;
  reference?: string;
  status: string;
  associationName?: string;
  createdAt?: string;
}

export function FinancePage() {
  const { associationId, hasPermission, hasRole } = useAuth();
  const { showToast } = useToast();
  const canApprove =
    hasRole('SUPER_ADMIN') ||
    hasRole('CENTRAL_ADMIN') ||
    hasPermission('FINANCE_APPROVE') ||
    hasRole('TREASURER');

  const path = associationId && associationId !== 'ALL'
    ? `/finance/ledger?associationId=${encodeURIComponent(associationId)}`
    : '/finance/ledger';

  const [entries, setEntries] = useState<LedgerEntry[]>(() => {
    const cached = readCached<LedgerEntry[]>(path);
    return Array.isArray(cached) ? sortLatest(cached) : [];
  });
  const [loading, setLoading] = useState(entries.length === 0);
  const [modalOpen, setModalOpen] = useState(false);
  const [entryType, setEntryType] = useState<'donations' | 'expenses' | 'sponsorships'>('donations');
  const [amount, setAmount] = useState('1000');
  const [title, setTitle] = useState('');
  const [reference, setReference] = useState('');
  const [rejectTarget, setRejectTarget] = useState<LedgerEntry | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadLedger = useCallback(async () => {
    try {
      const res = await api.get<LedgerEntry[]>(path);
      setEntries(sortLatest(Array.isArray(res) ? res : []));
    } catch {
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    const cached = readCached<LedgerEntry[]>(path);
    if (Array.isArray(cached)) {
      setEntries(sortLatest(cached));
      setLoading(false);
    }
    loadLedger();
  }, [path, loadLedger]);

  const kindOf = (e: LedgerEntry) => String(e.kind || e.entryType || 'DONATION').toUpperCase();
  const labelOf = (e: LedgerEntry) => e.note || e.targetTitle || e.title || e.description || e.donorName || 'Ledger Item';

  const approvedIn = entries
    .filter((e) => e.status === 'APPROVED' && kindOf(e) !== 'EXPENSE')
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const approvedOut = entries
    .filter((e) => e.status === 'APPROVED' && kindOf(e) === 'EXPENSE')
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const pendingCount = entries.filter((e) => ['PENDING', 'SUBMITTED'].includes(String(e.status || '').toUpperCase())).length;

  const submitEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post(`/finance/${entryType}`, {
        amount: Number(amount) || 0,
        category: entryType === 'expenses' ? 'GENERAL' : undefined,
        description: title.trim(),
        note: title.trim(),
        targetTitle: title.trim(),
        receiptReference: reference.trim() || `UCN-${Date.now()}`,
        associationId: associationId !== 'ALL' ? associationId : undefined,
      });
      showToast('Ledger entry submitted for approval.');
      setModalOpen(false); setTitle(''); setReference('');
      loadLedger();
    } catch (err: any) {
      showToast(err?.message || 'Submission failed.', true);
    }
  };

  const approve = async (entry: LedgerEntry) => {
    try {
      await api.post(`/finance/${entry.id}/approve`, {});
      showToast('Entry approved and posted.');
      loadLedger();
    } catch (err: any) {
      showToast(err?.message || 'Approval failed.', true);
    }
  };

  const reject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    try {
      await api.post(`/finance/${rejectTarget.id}/reject`, { reason: rejectReason.trim() });
      showToast('Entry rejected.');
      setRejectTarget(null); setRejectReason('');
      loadLedger();
    } catch (err: any) {
      showToast(err?.message || 'Rejection failed.', true);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Finance Ledger</h1>
          <p className="text-sm text-[var(--muted)]">Maker-checker transparent accounting for donations, sponsorships, and expenses.</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
        >
          <Plus className="w-4 h-4" /> Submit Entry
        </button>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard value={`৳${approvedIn.toLocaleString()}`} label="Approved Inflow" sub="donations & sponsors" icon={<ArrowDownLeft className="w-5 h-5" />} tone="emerald" />
        <KpiCard value={`৳${approvedOut.toLocaleString()}`} label="Approved Expenses" sub="verified outflows" icon={<ArrowUpRight className="w-5 h-5" />} tone="rose" />
        <KpiCard value={`৳${(approvedIn - approvedOut).toLocaleString()}`} label="Net Balance" sub="available fund" icon={<Wallet className="w-5 h-5" />} tone="sky" />
        <KpiCard value={pendingCount} label="Pending Review" sub="maker-checker queue" icon={<Clock className="w-5 h-5" />} tone="amber" />
      </section>

      {loading ? (
        <SkeletonTable rows={6} />
      ) : entries.length === 0 ? (
        <EmptyState title="No ledger entries yet" subtitle="Submitted donations, sponsorships, and expenses will appear here." />
      ) : (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)] bg-[var(--surface-alt)]/60">
                  <th className="py-3 px-4">Entry</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Amount</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {entries.map((e) => {
                  const kind = kindOf(e);
                  const isExp = kind === 'EXPENSE';
                  return (
                    <tr key={e.id} className="hover:bg-[var(--surface-alt)]/40 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-extrabold text-[var(--ink)]">{labelOf(e)}</p>
                        <p className="text-xs text-[var(--muted)]">
                          {[e.reference || e.txnId, e.associationName, formatDateTime(e.createdAt)].filter(Boolean).join(' · ')}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-xs font-extrabold uppercase text-[var(--muted)]">{kind}</td>
                      <td className={`py-3 px-3 font-extrabold ${isExp ? 'text-[var(--danger)]' : 'text-[var(--primary)]'}`}>
                        {isExp ? '-' : '+'}৳{Number(e.amount || 0).toLocaleString()}
                      </td>
                      <td className="py-3 px-3"><StatusPill status={e.status} /></td>
                      <td className="py-3 px-4">
                        <div className="flex justify-end gap-1.5">
                          {canApprove && ['PENDING', 'SUBMITTED'].includes(String(e.status || '').toUpperCase()) ? (
                            <>
                              <IconBtn title="Approve" variant="primary" onClick={() => approve(e)}><Check className="w-3.5 h-3.5" /></IconBtn>
                              <IconBtn title="Reject" variant="danger" onClick={() => setRejectTarget(e)}><X className="w-3.5 h-3.5" /></IconBtn>
                            </>
                          ) : <span className="text-xs text-[var(--muted)]">—</span>}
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Submit Finance Entry">
        <form onSubmit={submitEntry} className="space-y-3">
          <select value={entryType} onChange={(e) => setEntryType(e.target.value as any)} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
            <option value="donations">Donation (Inflow)</option>
            <option value="sponsorships">Sponsorship (Inflow)</option>
            <option value="expenses">Expense (Outflow)</option>
          </select>
          <input required type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount (BDT)" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Purpose / description" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="TrxID / Voucher reference (optional)" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Submit</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} title="Reject Ledger Entry">
        <form onSubmit={reject} className="space-y-3">
          <textarea required rows={3} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Reason for rejection..." className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRejectTarget(null)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white bg-gradient-to-r from-red-600 to-rose-700">Reject</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
