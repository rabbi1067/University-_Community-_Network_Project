import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Download,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, readCached } from '../../lib/api';
import { formatDhakaTime12h, sortAssociations, sortLatest } from '../../lib/media';
import type { Association } from '../../lib/types';
import {
  EmptyState,
  IconBtn,
  KpiCard,
  Modal,
  PaginationBar,
  SkeletonTable,
  StatusPill,
} from '../../components/ui/UiPrimitives';

const OFFICIAL_PAYMENT_NUMBER = '01779326236';

interface LedgerEntry {
  id: string;
  kind?: string;
  entryType?: string;
  associationId?: string | null;
  associationName?: string;
  targetType?: string;
  targetId?: string | null;
  targetTitle?: string;
  donorName?: string;
  paymentMethod?: string;
  txnId?: string;
  reference?: string;
  note?: string;
  title?: string;
  description?: string;
  amount: number;
  status: string;
  submittedBy?: string | null;
  submittedByName?: string;
  rejectReason?: string | null;
  createdAt?: string;
}

const KIND_TAGS = [
  { value: 'ALL', label: 'All Types' },
  { value: 'DONATION', label: 'Donation' },
  { value: 'SPONSORSHIP', label: 'Sponsorship' },
  { value: 'EXPENSE', label: 'Expense' },
];

const STATUS_TAGS = [
  { value: 'ALL', label: 'All Status' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
];

const PAYMENT_METHODS = ['bKash', 'Nagad', 'Rocket', 'Bank Transfer', 'Cash', 'Other'];
const TARGET_TYPES = [
  { value: 'GENERAL', label: 'General Fund' },
  { value: 'EVENT', label: 'Event' },
  { value: 'CAMPAIGN', label: 'Campaign' },
];

function kindOf(e: LedgerEntry): string {
  return String(e.kind || e.entryType || 'DONATION').toUpperCase();
}

function isPendingStatus(status?: string): boolean {
  const s = String(status || '').toUpperCase();
  return s === 'PENDING' || s === 'SUBMITTED';
}

function labelOf(e: LedgerEntry): string {
  return e.note || e.targetTitle || e.title || e.description || e.donorName || 'Ledger Item';
}

function shortDivisionName(name: string): string {
  return name
    .replace(/\s+Division\s+Association$/i, '')
    .replace(/\s+Association$/i, '')
    .replace(/\s+Division$/i, '')
    .trim();
}

function csvCell(v: unknown): string {
  return `"${String(v ?? '').replaceAll('"', '""')}"`;
}

export function FinancePage() {
  const { me, associationId, setAssociationId, hasPermission, hasRole } = useAuth();
  const { showToast } = useToast();

  const isGlobalAdmin = hasRole('SUPER_ADMIN') || hasRole('CENTRAL_ADMIN');
  const canApprove =
    isGlobalAdmin || hasPermission('FINANCE_APPROVE') || hasRole('TREASURER');

  const path =
    associationId && associationId !== 'ALL'
      ? `/finance/ledger?associationId=${encodeURIComponent(associationId)}`
      : '/finance/ledger';

  const [entries, setEntries] = useState<LedgerEntry[]>(() => {
    const cached = readCached<LedgerEntry[]>(path);
    return Array.isArray(cached) ? sortLatest(cached) : [];
  });
  const [associations, setAssociations] = useState<Association[]>(() => {
    const cached = readCached<Association[]>('/public/associations');
    return Array.isArray(cached) ? sortAssociations(cached) : [];
  });
  const [loading, setLoading] = useState(entries.length === 0);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [divisionFilter, setDivisionFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Submit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [entryType, setEntryType] = useState<'donations' | 'expenses' | 'sponsorships'>('donations');
  const [formAssocId, setFormAssocId] = useState<string>('');
  const [targetType, setTargetType] = useState<'GENERAL' | 'EVENT' | 'CAMPAIGN'>('GENERAL');
  const [targetTitle, setTargetTitle] = useState('');
  const [donorName, setDonorName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('bKash');
  const [amount, setAmount] = useState('1000');
  const [title, setTitle] = useState('');
  const [reference, setReference] = useState('');

  // Detail / Reject / Reverse modals
  const [detailEntry, setDetailEntry] = useState<LedgerEntry | null>(null);
  const [rejectTarget, setRejectTarget] = useState<LedgerEntry | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [reverseTarget, setReverseTarget] = useState<LedgerEntry | null>(null);
  const [reverseAmount, setReverseAmount] = useState('');
  const [reverseReason, setReverseReason] = useState('');

  const loadLedger = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      try {
        const res = await api.get<LedgerEntry[]>(path);
        setEntries(sortLatest(Array.isArray(res) ? res : []));
      } catch (err: any) {
        if (!silent) showToast(err?.message || 'Failed to load finance ledger.', true);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [path, showToast]
  );

  useEffect(() => {
    const cached = readCached<LedgerEntry[]>(path);
    if (Array.isArray(cached)) {
      setEntries(sortLatest(cached));
      setLoading(false);
    }
    loadLedger(true);
  }, [path, loadLedger]);

  // Correct endpoint used across the entire app: /public/associations
  useEffect(() => {
    api
      .get<Association[]>('/public/associations')
      .then((res) => {
        if (Array.isArray(res)) setAssociations(sortAssociations(res));
      })
      .catch(() => { /* keep cached */ });
  }, []);

  useEffect(() => {
    setDivisionFilter(associationId && associationId !== 'ALL' ? associationId : 'ALL');
  }, [associationId]);

  useEffect(() => {
    setPage(1);
  }, [search, kindFilter, statusFilter, divisionFilter, pageSize]);

  const activeDivisionEntries = useMemo(() => {
    if (divisionFilter === 'ALL') return entries;
    if (divisionFilter === 'CENTRAL') return entries.filter((e) => !e.associationId);
    return entries.filter((e) => e.associationId === divisionFilter);
  }, [entries, divisionFilter]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeDivisionEntries.filter((e) => {
      const k = kindOf(e);
      if (kindFilter !== 'ALL' && k !== kindFilter) return false;
      const st = String(e.status || '').toUpperCase();
      if (statusFilter === 'PENDING' && !isPendingStatus(st)) return false;
      if (statusFilter === 'APPROVED' && st !== 'APPROVED') return false;
      if (statusFilter === 'REJECTED' && st !== 'REJECTED') return false;
      if (!q) return true;
      const haystack = [
        labelOf(e),
        e.targetTitle,
        e.donorName,
        e.paymentMethod,
        e.txnId,
        e.reference,
        e.associationName,
        e.submittedByName,
        e.rejectReason,
        k,
        st,
        String(e.amount ?? ''),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [activeDivisionEntries, search, kindFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / pageSize));
  const pagedEntries = useMemo(() => {
    const safePage = Math.min(page, totalPages);
    return filteredEntries.slice((safePage - 1) * pageSize, safePage * pageSize);
  }, [filteredEntries, page, pageSize, totalPages]);

  const kpis = useMemo(() => {
    let inflow = 0;
    let expense = 0;
    let pending = 0;
    for (const e of activeDivisionEntries) {
      const st = String(e.status || '').toUpperCase();
      const amt = Number(e.amount) || 0;
      if (st === 'APPROVED') {
        if (kindOf(e) === 'EXPENSE') expense += amt;
        else inflow += amt;
      } else if (isPendingStatus(st)) {
        pending += 1;
      }
    }
    return { inflow, expense, net: inflow - expense, pending };
  }, [activeDivisionEntries]);

  const divisionChipStats = useMemo(() => {
    const stats = new Map<string, { net: number; pending: number; count: number }>();
    for (const e of entries) {
      const key = e.associationId || 'CENTRAL';
      const cur = stats.get(key) || { net: 0, pending: 0, count: 0 };
      cur.count += 1;
      const st = String(e.status || '').toUpperCase();
      const amt = Number(e.amount) || 0;
      if (st === 'APPROVED') {
        cur.net += kindOf(e) === 'EXPENSE' ? -amt : amt;
      } else if (isPendingStatus(st)) {
        cur.pending += 1;
      }
      stats.set(key, cur);
    }
    return stats;
  }, [entries]);

  const selectedDivisionLabel = useMemo(() => {
    if (divisionFilter === 'ALL') return 'All 8 divisions & central fund';
    if (divisionFilter === 'CENTRAL') return 'Central Fund only';
    const found = associations.find((a) => a.id === divisionFilter);
    return found ? found.name : 'Selected Division';
  }, [divisionFilter, associations]);

  const copyOfficialNumber = async () => {
    try {
      await navigator.clipboard.writeText(OFFICIAL_PAYMENT_NUMBER);
      showToast(`Copied ${OFFICIAL_PAYMENT_NUMBER}`);
    } catch {
      showToast(`Payment number: ${OFFICIAL_PAYMENT_NUMBER}`);
    }
  };

  const openSubmitModal = () => {
    setFormAssocId(
      divisionFilter !== 'ALL' && divisionFilter !== 'CENTRAL'
        ? divisionFilter
        : associationId && associationId !== 'ALL'
        ? associationId
        : ''
    );
    setModalOpen(true);
  };

  const submitEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      showToast('Enter a valid amount greater than 0.', true);
      return;
    }
    setSubmitting(true);
    const ref = reference.trim() || `UCN-${Date.now()}`;
    const resolvedAssocId = formAssocId || (associationId !== 'ALL' ? associationId : undefined);
    try {
      await api.post(`/finance/${entryType}`, {
        amount: numericAmount,
        category: entryType === 'expenses' ? targetType : undefined,
        targetType,
        targetTitle: targetTitle.trim() || undefined,
        donorName: entryType !== 'expenses' ? donorName.trim() || undefined : undefined,
        paymentMethod,
        txnId: reference.trim() || undefined,
        description: title.trim(),
        note: title.trim(),
        receiptReference: ref,
        associationId: resolvedAssocId || undefined,
      });
      showToast('Entry submitted for approval.');
      setModalOpen(false);
      setTitle('');
      setReference('');
      setDonorName('');
      setTargetTitle('');
      loadLedger(true);
    } catch (err: any) {
      showToast(err?.message || 'Submission failed.', true);
    } finally {
      setSubmitting(false);
    }
  };

  const approve = async (entry: LedgerEntry) => {
    try {
      await api.post(`/finance/${entry.id}/approve`, {});
      showToast('Entry approved and posted.');
      setDetailEntry(null);
      loadLedger(true);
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
      setRejectTarget(null);
      setDetailEntry(null);
      setRejectReason('');
      loadLedger(true);
    } catch (err: any) {
      showToast(err?.message || 'Rejection failed.', true);
    }
  };

  const submitReversal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reverseTarget) return;
    const amt = Number(reverseAmount);
    if (!amt || amt <= 0) {
      showToast('Enter a valid reversal amount.', true);
      return;
    }
    const isExp = kindOf(reverseTarget) === 'EXPENSE';
    try {
      await api.post('/finance/reversals', {
        donationId: isExp ? null : reverseTarget.id,
        expenseId: isExp ? reverseTarget.id : null,
        amount: amt,
        reason: reverseReason.trim(),
      });
      showToast('Reversal recorded.');
      setReverseTarget(null);
      setDetailEntry(null);
      setReverseAmount('');
      setReverseReason('');
      loadLedger(true);
    } catch (err: any) {
      showToast(err?.message || 'Reversal failed.', true);
    }
  };

  const exportCsv = () => {
    if (filteredEntries.length === 0) {
      showToast('No entries to export.', true);
      return;
    }
    const header = [
      'Dhaka Time',
      'Division / Association',
      'Type',
      'Target',
      'Description',
      'Donor / Sponsor',
      'Payment Method',
      'TrxID / Reference',
      'Amount (BDT)',
      'Status',
      'Submitted By',
      'Reject Reason',
    ];
    const rows = filteredEntries.map((e) => [
      formatDhakaTime12h(e.createdAt).full,
      e.associationName || 'Central Fund',
      kindOf(e),
      e.targetTitle || e.targetType || 'GENERAL',
      labelOf(e),
      e.donorName || '',
      e.paymentMethod || '',
      e.txnId || e.reference || '',
      Number(e.amount || 0),
      e.status,
      e.submittedByName || '',
      e.rejectReason || '',
    ]);
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ucn-finance-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    setSearch('');
    setKindFilter('ALL');
    setStatusFilter('ALL');
    setDivisionFilter('ALL');
    if (isGlobalAdmin && associationId !== 'ALL') setAssociationId('ALL');
  };

  const hasActiveFilter =
    Boolean(search.trim()) || kindFilter !== 'ALL' || statusFilter !== 'ALL' || divisionFilter !== 'ALL';

  const isSelfCreated = (e: LedgerEntry) => Boolean(me?.userId && e.submittedBy && e.submittedBy === me.userId);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ink)]">Finance Ledger</h1>
          <p className="text-xs sm:text-sm text-[var(--muted)]">{selectedDivisionLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyOfficialNumber}
            title="Copy bKash / Nagad / Rocket number"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border border-emerald-600/25 dark:border-emerald-400/25 bg-[var(--primary-soft)] text-[var(--primary)] hover:brightness-95 transition"
          >
            <Phone className="w-3.5 h-3.5" />
            <span className="font-mono tracking-wide">{OFFICIAL_PAYMENT_NUMBER}</span>
            <Copy className="w-3 h-3 opacity-80" />
          </button>

          <button
            type="button"
            onClick={() => loadLedger(false)}
            disabled={refreshing}
            title="Refresh"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-alt)] transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-alt)] transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          <button
            type="button"
            onClick={openSubmitModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
          >
            <Plus className="w-4 h-4" /> Submit Entry
          </button>
        </div>
      </div>

      {/* KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          value={`৳${kpis.inflow.toLocaleString()}`}
          label="Approved Inflow"
          sub="donations & sponsors"
          icon={<ArrowDownLeft className="w-5 h-5" />}
          tone="emerald"
        />
        <KpiCard
          value={`৳${kpis.expense.toLocaleString()}`}
          label="Approved Expenses"
          sub="verified outflows"
          icon={<ArrowUpRight className="w-5 h-5" />}
          tone="rose"
        />
        <KpiCard
          value={`৳${kpis.net.toLocaleString()}`}
          label="Net Balance"
          sub="available fund"
          icon={<Wallet className="w-5 h-5" />}
          tone="sky"
        />
        <KpiCard
          value={kpis.pending}
          label="Pending Review"
          sub="awaiting approval"
          icon={<Clock className="w-5 h-5" />}
          tone="amber"
        />
      </section>

      {/* Search + Division Tabs + Filter Tags */}
      <section className="glass-card rounded-2xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search purpose, donor, TrxID, division, method..."
              className="w-full rounded-xl pl-9 pr-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className="px-3 py-2 rounded-xl text-xs font-extrabold border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)] transition"
            >
              Clear
            </button>
          )}
        </div>

        {/* All 8 Divisions + Central chips */}
        {isGlobalAdmin && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDivisionFilter('ALL')}
              className={`px-3 py-1 rounded-full text-xs font-extrabold border transition ${
                divisionFilter === 'ALL'
                  ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                  : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--ink)]'
              }`}
            >
              All ({entries.length})
            </button>
            <button
              type="button"
              onClick={() => setDivisionFilter('CENTRAL')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border transition ${
                divisionFilter === 'CENTRAL'
                  ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                  : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--ink)]'
              }`}
            >
              Central
              {(divisionChipStats.get('CENTRAL')?.pending || 0) > 0 && (
                <span className="px-1.5 rounded-full text-[10px] bg-amber-400 text-slate-950">
                  {divisionChipStats.get('CENTRAL')?.pending}
                </span>
              )}
            </button>
            {associations.map((a) => {
              const active = divisionFilter === a.id;
              const stat = divisionChipStats.get(a.id);
              const netTitle = stat ? `Net: ৳${stat.net.toLocaleString()}` : 'No entries yet';
              return (
                <button
                  key={a.id}
                  type="button"
                  title={`${a.name} · ${netTitle}`}
                  onClick={() => setDivisionFilter(active ? 'ALL' : a.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border transition ${
                    active
                      ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                      : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--ink)]'
                  }`}
                >
                  {shortDivisionName(a.name)}
                  {(stat?.pending || 0) > 0 && (
                    <span className="px-1.5 rounded-full text-[10px] bg-amber-400 text-slate-950">
                      {stat?.pending}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Type & Status tags */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[var(--line)]/70">
          {KIND_TAGS.map((t) => {
            const active = kindFilter === t.value;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => setKindFilter(t.value)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition border ${
                  active
                    ? 'bg-emerald-600/15 text-[var(--primary)] border-emerald-600/35 dark:bg-emerald-500/20 dark:border-emerald-400/35'
                    : 'bg-transparent text-[var(--muted)] border-transparent hover:bg-[var(--surface-alt)] hover:text-[var(--ink)]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
          <span className="h-3.5 w-px bg-[var(--line)] mx-1 hidden sm:inline-block" aria-hidden="true" />
          {STATUS_TAGS.map((t) => {
            const active = statusFilter === t.value;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => setStatusFilter(t.value)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition border ${
                  active
                    ? 'bg-slate-800 text-white border-slate-800 dark:bg-slate-200 dark:text-slate-950 dark:border-slate-200'
                    : 'bg-transparent text-[var(--muted)] border-transparent hover:bg-[var(--surface-alt)] hover:text-[var(--ink)]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* History Table */}
      {loading ? (
        <SkeletonTable rows={6} />
      ) : filteredEntries.length === 0 ? (
        <EmptyState
          title={entries.length === 0 ? 'No ledger entries yet' : 'No matching entries'}
          subtitle={
            entries.length === 0
              ? 'Submitted donations, sponsorships, and expenses will appear here.'
              : 'Try clearing search or switching division/status filters.'
          }
          action={
            hasActiveFilter ? (
              <button
                type="button"
                onClick={clearFilters}
                className="px-4 py-2 rounded-xl text-xs font-extrabold border border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface-alt)]"
              >
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={openSubmitModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-white accent-gradient"
              >
                <Plus className="w-3.5 h-3.5" /> Submit First Entry
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {/* Desktop Table */}
          <div className="hidden md:block glass-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)] bg-[var(--surface-alt)]/60">
                    <th className="py-3 px-4">Date & Time</th>
                    <th className="py-3 px-3">Entry & Division</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Method / TrxID</th>
                    <th className="py-3 px-3">Amount</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {pagedEntries.map((e) => {
                    const kind = kindOf(e);
                    const isExp = kind === 'EXPENSE';
                    const pending = isPendingStatus(e.status);
                    const self = isSelfCreated(e);
                    const dt = formatDhakaTime12h(e.createdAt);
                    return (
                      <tr
                        key={e.id}
                        onClick={() => setDetailEntry(e)}
                        className="cursor-pointer hover:bg-[var(--surface-alt)]/45 transition-colors"
                      >
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          <p className="font-bold text-[var(--ink)]">{dt.date}</p>
                          <p className="text-[11px] text-[var(--muted)]">{dt.time}</p>
                        </td>
                        <td className="py-3 px-3 max-w-[280px]">
                          <p className="font-extrabold text-[var(--ink)] truncate">{labelOf(e)}</p>
                          <p className="text-[11px] text-[var(--muted)] truncate">
                            {[e.associationName || 'Central Fund', e.targetTitle || e.targetType, e.donorName]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-[11px] font-extrabold uppercase text-[var(--muted)] whitespace-nowrap">
                          {kind}
                        </td>
                        <td className="py-3 px-3 text-xs whitespace-nowrap">
                          <p className="font-bold text-[var(--ink)]">{e.paymentMethod || '—'}</p>
                          <p className="font-mono text-[11px] text-[var(--muted)]">{e.txnId || e.reference || '—'}</p>
                        </td>
                        <td className={`py-3 px-3 font-extrabold whitespace-nowrap ${isExp ? 'text-[var(--danger)]' : 'text-[var(--primary)]'}`}>
                          {isExp ? '-' : '+'}৳{Number(e.amount || 0).toLocaleString()}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <StatusPill status={e.status} />
                        </td>
                        <td className="py-3 px-4" onClick={(ev) => ev.stopPropagation()}>
                          <div className="flex justify-end items-center gap-1.5">
                            {canApprove && pending ? (
                              self ? (
                                <span
                                  title="Creator cannot approve own entry"
                                  className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--surface-alt)] text-[var(--muted)] whitespace-nowrap"
                                >
                                  Self-created
                                </span>
                              ) : (
                                <>
                                  <IconBtn title="Approve" variant="primary" onClick={() => approve(e)}>
                                    <Check className="w-3.5 h-3.5" />
                                  </IconBtn>
                                  <IconBtn title="Reject" variant="danger" onClick={() => setRejectTarget(e)}>
                                    <X className="w-3.5 h-3.5" />
                                  </IconBtn>
                                </>
                              )
                            ) : canApprove && String(e.status).toUpperCase() === 'APPROVED' ? (
                              <IconBtn
                                title="Reverse Entry"
                                variant="default"
                                onClick={() => {
                                  setReverseTarget(e);
                                  setReverseAmount(String(e.amount || ''));
                                }}
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </IconBtn>
                            ) : (
                              <span className="text-xs text-[var(--muted)]">—</span>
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
            {pagedEntries.map((e) => {
              const kind = kindOf(e);
              const isExp = kind === 'EXPENSE';
              return (
                <div
                  key={e.id}
                  onClick={() => setDetailEntry(e)}
                  className="glass-card rounded-2xl p-3.5 space-y-2 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-extrabold text-sm text-[var(--ink)] truncate">{labelOf(e)}</p>
                      <p className="text-[11px] text-[var(--muted)] truncate">
                        {e.associationName || 'Central Fund'} · {kind}
                      </p>
                    </div>
                    <p className={`font-extrabold text-sm shrink-0 ${isExp ? 'text-[var(--danger)]' : 'text-[var(--primary)]'}`}>
                      {isExp ? '-' : '+'}৳{Number(e.amount || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--muted)]">
                    <span className="font-mono truncate">{e.paymentMethod || '—'} · {e.txnId || e.reference || '—'}</span>
                    <StatusPill status={e.status} />
                  </div>
                  <p className="text-[11px] text-[var(--muted)]">{formatDhakaTime12h(e.createdAt).full}</p>
                </div>
              );
            })}
          </div>

          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={filteredEntries.length}
            onPage={setPage}
            onSize={setPageSize}
          />
        </div>
      )}

      {/* Submit Entry Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Submit Finance Entry">
        <form onSubmit={submitEntry} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Entry Type</label>
              <select
                value={entryType}
                onChange={(e) => setEntryType(e.target.value as any)}
                className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
              >
                <option value="donations">Donation (Inflow)</option>
                <option value="sponsorships">Sponsorship (Inflow)</option>
                <option value="expenses">Expense (Outflow)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Division / Fund</label>
              <select
                value={formAssocId}
                onChange={(e) => setFormAssocId(e.target.value)}
                className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
              >
                <option value="">Central Fund</option>
                {associations.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Target</label>
              <select
                value={targetType}
                onChange={(e) => setTargetType(e.target.value as any)}
                className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
              >
                {TARGET_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          {['bKash', 'Nagad', 'Rocket'].includes(paymentMethod) && (
            <p className="text-[11px] text-[var(--primary)] bg-[var(--primary-soft)] rounded-xl px-3 py-1.5 font-bold">
              {paymentMethod} Number: <span className="font-mono">{OFFICIAL_PAYMENT_NUMBER}</span>
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Amount (BDT)</label>
              <input
                required
                type="number"
                min="1"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1000"
                className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">TrxID / Voucher Ref</label>
              <input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
              />
            </div>
          </div>

          {entryType !== 'expenses' && (
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Donor / Sponsor Name</label>
              <input
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="Name or organization"
                className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
              />
            </div>
          )}

          {targetType !== 'GENERAL' && (
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">
                {targetType === 'EVENT' ? 'Event Name' : 'Campaign Name'}
              </label>
              <input
                value={targetTitle}
                onChange={(e) => setTargetTitle(e.target.value)}
                placeholder="Optional linked title"
                className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-extrabold uppercase text-[var(--muted)] mb-1">Purpose / Note</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Short description"
              className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)] text-[var(--ink)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Entry Detail Modal */}
      <Modal
        open={Boolean(detailEntry)}
        onClose={() => setDetailEntry(null)}
        title="Ledger Entry Details"
      >
        {detailEntry && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-extrabold text-base text-[var(--ink)]">{labelOf(detailEntry)}</p>
                <p className="text-xs text-[var(--muted)]">{detailEntry.associationName || 'Central Fund'}</p>
              </div>
              <StatusPill status={detailEntry.status} />
            </div>

            <div className="grid grid-cols-2 gap-2.5 rounded-xl p-3 bg-[var(--surface-alt)]/60 border border-[var(--line)] text-xs">
              <div>
                <p className="text-[var(--muted)] font-bold uppercase text-[10px]">Amount</p>
                <p className={`font-extrabold text-base ${kindOf(detailEntry) === 'EXPENSE' ? 'text-[var(--danger)]' : 'text-[var(--primary)]'}`}>
                  {kindOf(detailEntry) === 'EXPENSE' ? '-' : '+'}৳{Number(detailEntry.amount || 0).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[var(--muted)] font-bold uppercase text-[10px]">Type / Target</p>
                <p className="font-extrabold text-[var(--ink)]">{kindOf(detailEntry)} · {detailEntry.targetType || 'GENERAL'}</p>
              </div>
              <div>
                <p className="text-[var(--muted)] font-bold uppercase text-[10px]">Payment Method</p>
                <p className="font-bold text-[var(--ink)]">{detailEntry.paymentMethod || '—'}</p>
              </div>
              <div>
                <p className="text-[var(--muted)] font-bold uppercase text-[10px]">TrxID / Reference</p>
                <p className="font-mono font-bold text-[var(--ink)]">{detailEntry.txnId || detailEntry.reference || '—'}</p>
              </div>
              <div>
                <p className="text-[var(--muted)] font-bold uppercase text-[10px]">Submitted By</p>
                <p className="font-bold text-[var(--ink)]">{detailEntry.submittedByName || 'Member'}</p>
              </div>
              <div>
                <p className="text-[var(--muted)] font-bold uppercase text-[10px]">Dhaka Time (12h)</p>
                <p className="font-bold text-[var(--ink)]">{formatDhakaTime12h(detailEntry.createdAt).full}</p>
              </div>
              {detailEntry.donorName && (
                <div className="col-span-2">
                  <p className="text-[var(--muted)] font-bold uppercase text-[10px]">Donor / Sponsor</p>
                  <p className="font-bold text-[var(--ink)]">{detailEntry.donorName}</p>
                </div>
              )}
              {detailEntry.targetTitle && (
                <div className="col-span-2">
                  <p className="text-[var(--muted)] font-bold uppercase text-[10px]">Linked Target</p>
                  <p className="font-bold text-[var(--ink)]">{detailEntry.targetTitle}</p>
                </div>
              )}
              {detailEntry.rejectReason && (
                <div className="col-span-2">
                  <p className="text-[var(--danger)] font-bold uppercase text-[10px]">Rejection Reason</p>
                  <p className="font-bold text-[var(--ink)]">{detailEntry.rejectReason}</p>
                </div>
              )}
            </div>

            {canApprove && (
              <div className="flex flex-wrap justify-end gap-2 pt-1">
                {isPendingStatus(detailEntry.status) && !isSelfCreated(detailEntry) && (
                  <>
                    <button
                      type="button"
                      onClick={() => setRejectTarget(detailEntry)}
                      className="px-3.5 py-2 rounded-xl text-xs font-extrabold border border-rose-500/40 text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => approve(detailEntry)}
                      className="px-4 py-2 rounded-xl text-xs font-extrabold text-white accent-gradient"
                    >
                      Approve & Post
                    </button>
                  </>
                )}
                {String(detailEntry.status).toUpperCase() === 'APPROVED' && (
                  <button
                    type="button"
                    onClick={() => {
                      setReverseTarget(detailEntry);
                      setReverseAmount(String(detailEntry.amount || ''));
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface-alt)]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reverse Entry
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} title="Reject Ledger Entry">
        <form onSubmit={reject} className="space-y-3">
          <textarea
            required
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Reason for rejection..."
            className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRejectTarget(null)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white bg-gradient-to-r from-red-600 to-rose-700">
              Reject
            </button>
          </div>
        </form>
      </Modal>

      {/* Reversal Modal */}
      <Modal open={Boolean(reverseTarget)} onClose={() => setReverseTarget(null)} title="Reverse Approved Entry">
        <form onSubmit={submitReversal} className="space-y-3">
          <input
            required
            type="number"
            min="1"
            step="any"
            value={reverseAmount}
            onChange={(e) => setReverseAmount(e.target.value)}
            placeholder="Reversal Amount (BDT)"
            className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
          />
          <textarea
            required
            rows={3}
            value={reverseReason}
            onChange={(e) => setReverseReason(e.target.value)}
            placeholder="Reason for reversal..."
            className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReverseTarget(null)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white bg-gradient-to-r from-amber-600 to-orange-600">
              Confirm Reversal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
