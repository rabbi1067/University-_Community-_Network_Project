import { useCallback, useEffect, useState } from 'react';
import { Flag, Heart, MessageSquare, Plus } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { api, readCached } from '../../lib/api';
import { formatDateTime, initials, sortLatest } from '../../lib/media';
import { EmptyState, Modal, SkeletonCards, StatusPill } from '../../components/ui/UiPrimitives';

interface FeedPost {
  id: string;
  authorName?: string;
  associationName?: string;
  title?: string;
  body: string;
  reactionCount?: number;
  commentCount?: number;
  myReaction?: string;
  createdAt?: string;
}

export function CommunityPage() {
  const { showToast } = useToast();
  const [posts, setPosts] = useState<FeedPost[]>(() => sortLatest(readCached<FeedPost[]>('/posts') || []));
  const [loading, setLoading] = useState(() => !readCached('/posts'));
  const [newOpen, setNewOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const [reportTarget, setReportTarget] = useState<FeedPost | null>(null);
  const [reportReason, setReportReason] = useState('');

  const [commentPost, setCommentPost] = useState<FeedPost | null>(null);
  const [comments, setComments] = useState<Array<{ id: string; authorName?: string; body: string }>>([]);
  const [commentText, setCommentText] = useState('');

  const loadFeed = useCallback(async () => {
    try {
      const res = await api.get<FeedPost[]>('/posts');
      setPosts(sortLatest(Array.isArray(res) ? res : []));
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadFeed(); }, [loadFeed]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/posts', { title: title.trim(), body: body.trim() });
      showToast('Post shared to community feed.');
      setNewOpen(false); setTitle(''); setBody('');
      loadFeed();
    } catch (err: any) {
      showToast(err?.message || 'Could not publish post.', true);
    }
  };

  const toggleReact = async (p: FeedPost) => {
    const active = Boolean(p.myReaction);
    try {
      if (active) await api.del(`/posts/${p.id}/reaction`);
      else await api.put(`/posts/${p.id}/reaction`, { type: 'LIKE' });
      setPosts((prev) =>
        prev.map((x) =>
          x.id === p.id
            ? { ...x, myReaction: active ? undefined : 'LIKE', reactionCount: Math.max(0, (x.reactionCount || 0) + (active ? -1 : 1)) }
            : x
        )
      );
    } catch { /* ignore */ }
  };

  const openComments = async (p: FeedPost) => {
    setCommentPost(p);
    setComments([]);
    try {
      const res = await api.get(`/posts/${p.id}/comments`);
      setComments(Array.isArray(res) ? res : []);
    } catch { /* ignore */ }
  };

  const addComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentPost || !commentText.trim()) return;
    try {
      const created = await api.post(`/posts/${commentPost.id}/comments`, { body: commentText.trim() });
      setComments((prev) => [...prev, created || { id: String(Date.now()), authorName: 'You', body: commentText.trim() }]);
      setCommentText('');
      setPosts((prev) => prev.map((x) => (x.id === commentPost.id ? { ...x, commentCount: (x.commentCount || 0) + 1 } : x)));
    } catch (err: any) {
      showToast(err?.message || 'Comment failed.', true);
    }
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    try {
      await api.post('/content-reports', {
        targetType: 'POST',
        targetId: reportTarget.id,
        reason: reportReason.trim(),
      });
      showToast('Report submitted for moderation review.');
      setReportTarget(null); setReportReason('');
    } catch (err: any) {
      showToast(err?.message || 'Could not submit report.', true);
    }
  };

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Community Feed</h1>
          <p className="text-sm text-[var(--muted)]">Discuss campus updates, ask questions, and collaborate across divisions.</p>
        </div>
        <button
          type="button"
          onClick={() => setNewOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
        >
          <Plus className="w-4 h-4" /> New Post
        </button>
      </div>

      {loading ? (
        <SkeletonCards count={3} height="h-40" />
      ) : posts.length === 0 ? (
        <EmptyState title="No community posts yet" subtitle="Start the conversation with your division peers." />
      ) : (
        <div className="space-y-4">
          {posts.map((p) => (
            <article key={p.id} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full accent-gradient text-white font-extrabold text-xs grid place-items-center shrink-0">
                    {initials(p.authorName)}
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[var(--ink)]">{p.authorName || 'Member'}</p>
                    <p className="text-[11px] font-semibold text-[var(--muted)]">{p.associationName || 'SEU Community'} · {formatDateTime(p.createdAt)}</p>
                  </div>
                </div>
                <StatusPill status="ACTIVE" label="POST" />
              </div>
              {p.title && <h3 className="text-base font-extrabold text-[var(--ink)]">{p.title}</h3>}
              <p className="text-sm text-[var(--muted)] whitespace-pre-line leading-relaxed">{p.body}</p>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--line)]">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => toggleReact(p)}
                    className={`inline-flex items-center gap-1.5 text-xs font-extrabold transition ${p.myReaction ? 'text-rose-500' : 'text-[var(--muted)] hover:text-rose-400'}`}
                  >
                    <Heart className={`w-4 h-4 ${p.myReaction ? 'fill-rose-500 text-rose-500' : ''}`} />
                    {p.reactionCount || 0}
                  </button>
                  <button
                    type="button"
                    onClick={() => openComments(p)}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--muted)] hover:text-[var(--primary)] transition"
                  >
                    <MessageSquare className="w-4 h-4" />
                    {p.commentCount || 0} Comments
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setReportTarget(p)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[var(--muted)] hover:text-[var(--danger)] transition"
                >
                  <Flag className="w-3.5 h-3.5" /> Report
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="Create Community Post">
        <form onSubmit={handleCreate} className="space-y-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional)" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <textarea required rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your update or question..." className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNewOpen(false)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Publish</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(commentPost)} onClose={() => setCommentPost(null)} title="Comments">
        <div className="space-y-3">
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {comments.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">No comments yet.</p>
            ) : comments.map((c) => (
              <div key={c.id} className="rounded-xl px-3.5 py-2 bg-[var(--surface-alt)]">
                <p className="text-xs font-extrabold text-[var(--ink)]">{c.authorName || 'Member'}</p>
                <p className="text-xs text-[var(--muted)]">{c.body}</p>
              </div>
            ))}
          </div>
          <form onSubmit={addComment} className="flex gap-2">
            <input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Add a comment..." className="flex-1 rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
            <button type="submit" className="px-4 py-2 rounded-xl text-xs font-extrabold text-white accent-gradient">Send</button>
          </form>
        </div>
      </Modal>

      <Modal open={Boolean(reportTarget)} onClose={() => setReportTarget(null)} title="Report Content">
        <form onSubmit={submitReport} className="space-y-3">
          <textarea required rows={3} value={reportReason} onChange={(e) => setReportReason(e.target.value)} placeholder="Describe why this post violates community guidelines..." className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReportTarget(null)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white bg-gradient-to-r from-red-600 to-rose-700">Submit Report</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
