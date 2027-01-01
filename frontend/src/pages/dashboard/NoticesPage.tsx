import { useCallback, useEffect, useState } from 'react';
import { Bell, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, readCached } from '../../lib/api';
import { formatDateTime, sortLatest } from '../../lib/media';
import { ConfirmDeleteModal, EmptyState, IconBtn, Modal, SkeletonCards, StatusPill } from '../../components/ui/UiPrimitives';
import type { NoticeItem } from '../../lib/types';

export function NoticesPage() {
  const { associationId, hasPermission, hasRole } = useAuth();
  const { showToast } = useToast();
  const canManage = hasRole('SUPER_ADMIN') || hasRole('CENTRAL_ADMIN') || hasRole('ASSOCIATION_ADMIN') || hasPermission('NOTICE_MANAGE');

  const [tab, setTab] = useState<'scoped' | 'public'>('scoped');
  const scope = associationId && associationId !== 'ALL' ? `?associationId=${encodeURIComponent(associationId)}` : '';
  const [scopedNotices, setScopedNotices] = useState<NoticeItem[]>(() => sortLatest(readCached<NoticeItem[]>(`/notices${scope}`) || []));
  const [publicNotices, setPublicNotices] = useState<NoticeItem[]>(() => sortLatest(readCached<NoticeItem[]>('/public/notices') || []));
  const [loading, setLoading] = useState(() => !readCached(`/notices${scope}`));

  const [modal, setModal] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState('ASSOCIATION');
  const [urgent, setUrgent] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<NoticeItem | null>(null);

  const loadAll = useCallback(async () => {
    const [sn, pn] = await Promise.allSettled([
      api.get<NoticeItem[]>(`/notices${scope}`),
      api.get<NoticeItem[]>('/public/notices'),
    ]);
    if (sn.status === 'fulfilled') setScopedNotices(sortLatest(Array.isArray(sn.value) ? sn.value : []));
    if (pn.status === 'fulfilled') setPublicNotices(sortLatest(Array.isArray(pn.value) ? pn.value : []));
    setLoading(false);
  }, [scope]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/notices', {
        title: title.trim(),
        body: body.trim(),
        audience,
        urgent,
        associationId: audience === 'PUBLIC' || associationId === 'ALL' ? undefined : associationId,
      });
      showToast('Notice published.');
      setModal(false); setTitle(''); setBody(''); setUrgent(false);
      loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Could not publish notice.', true);
    }
  };

  const list = tab === 'scoped' ? scopedNotices : publicNotices;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Official Notices</h1>
          <p className="text-sm text-[var(--muted)]">Internal association notices stay strictly private from the public portal.</p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
          >
            <Plus className="w-4 h-4" /> Publish Notice
          </button>
        )}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('scoped')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
            tab === 'scoped' ? 'accent-gradient text-white' : 'glass-card text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          Association Notices ({scopedNotices.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('public')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
            tab === 'public' ? 'accent-gradient text-white' : 'glass-card text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          Public Notices ({publicNotices.length})
        </button>
      </div>

      {loading ? (
        <SkeletonCards count={3} height="h-40" />
      ) : list.length === 0 ? (
        <EmptyState title="No notices published" subtitle="Announcements will appear here sorted from newest to oldest." />
      ) : (
        <div className="space-y-3">
          {list.map((n) => (
            <article key={n.id} className="glass-card rounded-2xl p-5 flex items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Bell className="w-4 h-4 text-[var(--primary)] shrink-0" />
                  <h3 className="text-base font-extrabold text-[var(--ink)]">{n.title}</h3>
                  {n.urgent && <StatusPill status="URGENT" />}
                  <StatusPill status={n.audience === 'PUBLIC' ? 'ACTIVE' : 'INFO'} label={n.audience || 'INTERNAL'} />
                </div>
                <p className="text-sm text-[var(--muted)] whitespace-pre-line">{n.body}</p>
                <p className="text-xs font-semibold text-[var(--muted)]">
                  {n.associationName || 'University Central'} · {formatDateTime(n.publishedAt || n.createdAt)}
                </p>
              </div>
              {canManage && (
                <IconBtn title="Delete notice" variant="danger" onClick={() => setDeleteTarget(n)}>
                  <Trash2 className="w-4 h-4" />
                </IconBtn>
              )}
            </article>
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="Publish Notice">
        <form onSubmit={handleCreate} className="space-y-3">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Notice headline" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <select value={audience} onChange={(e) => setAudience(e.target.value)} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
            <option value="ASSOCIATION">Internal (Association Members Only)</option>
            <option value="PUBLIC">Public (Visible on Homepage)</option>
          </select>
          <textarea required rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Notice details..." className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <label className="flex items-center gap-2 text-xs font-bold text-[var(--ink)]">
            <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} className="accent-rose-500" />
            Mark as Urgent
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModal(false)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Publish</button>
          </div>
        </form>
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Notice"
        description={`Delete "${deleteTarget?.title}" permanently?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await api.del(`/notices/${deleteTarget.id}`);
          showToast('Notice deleted.');
          loadAll();
        }}
      />
    </div>
  );
}
