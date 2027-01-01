import { useCallback, useEffect, useMemo, useState } from 'react';
import { Heart, ImagePlus, MessageSquare, Plus, Search, ThumbsDown, ThumbsUp, Trash2, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, readCached } from '../../lib/api';
import { formatDateTime, sortLatest, uploadImageFile } from '../../lib/media';
import { ImageCarousel } from '../../components/ui/ImageCarousel';
import { ConfirmDeleteModal, EmptyState, IconBtn, Modal, SkeletonCards } from '../../components/ui/UiPrimitives';
import type { BlogPostItem } from '../../lib/types';

interface CommentRow {
  id: string;
  authorName?: string;
  body: string;
  likeCount?: number;
  dislikeCount?: number;
  myReaction?: string;
  createdAt?: string;
}

export function BlogPage() {
  const { hasPermission, hasRole } = useAuth();
  const { showToast } = useToast();
  const isAdmin = hasRole('SUPER_ADMIN') || hasRole('CENTRAL_ADMIN') || hasRole('ASSOCIATION_ADMIN') || hasPermission('MODERATION_MANAGE');

  const [posts, setPosts] = useState<BlogPostItem[]>(() => sortLatest(readCached<BlogPostItem[]>('/public/blog') || []));
  const [query, setQuery] = useState('');
  const [activeTag, setActiveTag] = useState('ALL');
  const [loading, setLoading] = useState(() => !readCached('/public/blog'));

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Campus Memory');
  const [caption, setCaption] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const [detailPost, setDetailPost] = useState<BlogPostItem | null>(null);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [commentBody, setCommentBody] = useState('');
  const [deletePost, setDeletePost] = useState<BlogPostItem | null>(null);

  const loadPosts = useCallback(async () => {
    try {
      const res = await api.get<BlogPostItem[]>('/public/blog');
      setPosts(sortLatest(Array.isArray(res) ? res : []));
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadPosts(); }, [loadPosts]);

  const allTags = useMemo(() => {
    const s = new Set<string>(['ALL']);
    posts.forEach((p) => {
      if (p.category) s.add(p.category);
      (p.tags || []).forEach((t) => s.add(t));
    });
    return Array.from(s);
  }, [posts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      const tagOk = activeTag === 'ALL' || p.category === activeTag || (p.tags || []).includes(activeTag);
      const qOk = !q || `${p.title} ${p.caption || ''} ${p.authorName || ''} ${(p.tags || []).join(' ')}`.toLowerCase().includes(q);
      return tagOk && qOk;
    });
  }, [posts, query, activeTag]);

  const handleUploadImages = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = 15 - images.length;
    if (room <= 0) { showToast('Maximum 15 images allowed per story.', true); return; }
    setUploading(true);
    try {
      const added: string[] = [];
      for (const file of Array.from(files).slice(0, room)) {
        added.push(await uploadImageFile(file, 'blog'));
      }
      setImages((prev) => [...prev, ...added]);
      showToast(`${added.length} image(s) attached.`);
    } catch (err: any) {
      showToast(err?.message || 'Image upload failed.', true);
    } finally {
      setUploading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/blog', {
        title: title.trim(),
        category,
        caption: caption.trim(),
        tags: tagInput.split(',').map((s) => s.trim()).filter(Boolean),
        images,
        coverImageUrl: images[0] || undefined,
      });
      showToast('Story published!');
      setCreateOpen(false); setTitle(''); setCaption(''); setTagInput(''); setImages([]);
      loadPosts();
    } catch (err: any) {
      showToast(err?.message || 'Could not publish story.', true);
    }
  };

  const toggleLike = async (post: BlogPostItem) => {
    const liked = Boolean(post.likedByMe);
    try {
      if (liked) await api.del(`/blog/${post.id}/like`);
      else await api.put(`/blog/${post.id}/like`, {});
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? { ...p, likedByMe: !liked, likeCount: Math.max(0, (p.likeCount || 0) + (liked ? -1 : 1)) }
            : p
        )
      );
      setDetailPost((cur) =>
        cur && cur.id === post.id
          ? { ...cur, likedByMe: !liked, likeCount: Math.max(0, (cur.likeCount || 0) + (liked ? -1 : 1)) }
          : cur
      );
    } catch (err: any) {
      showToast(err?.message || 'Could not update reaction.', true);
    }
  };

  const openDetail = async (post: BlogPostItem) => {
    setDetailPost(post);
    setComments([]);
    try {
      const res = await api.get<CommentRow[]>(`/blog/${post.id}/comments`);
      setComments(Array.isArray(res) ? res : []);
    } catch { /* ignore */ }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailPost || !commentBody.trim()) return;
    try {
      const created = await api.post<CommentRow>(`/blog/${detailPost.id}/comments`, { body: commentBody.trim() });
      setComments((prev) => [...prev, created || { id: String(Date.now()), body: commentBody.trim(), authorName: 'You', likeCount: 0, dislikeCount: 0 }]);
      setCommentBody('');
      setPosts((prev) => prev.map((p) => (p.id === detailPost.id ? { ...p, commentCount: (p.commentCount || 0) + 1 } : p)));
    } catch (err: any) {
      showToast(err?.message || 'Could not post comment.', true);
    }
  };

  const reactComment = async (commentId: string, type: 'LIKE' | 'DISLIKE') => {
    try {
      await api.post(`/blog/comments/${commentId}/react`, { reaction: type });
      setComments((prev) =>
        prev.map((c) => {
          if (c.id !== commentId) return c;
          const same = c.myReaction === type;
          let likes = c.likeCount || 0;
          let dislikes = c.dislikeCount || 0;
          if (c.myReaction === 'LIKE') likes = Math.max(0, likes - 1);
          if (c.myReaction === 'DISLIKE') dislikes = Math.max(0, dislikes - 1);
          if (!same) {
            if (type === 'LIKE') likes += 1;
            else dislikes += 1;
          }
          return { ...c, likeCount: likes, dislikeCount: dislikes, myReaction: same ? undefined : type };
        })
      );
    } catch { /* ignore */ }
  };

  const deleteComment = async (commentId: string) => {
    try {
      await api.del(`/blog/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      showToast('Comment removed.');
    } catch (err: any) {
      showToast(err?.message || 'Failed to remove comment.', true);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Campus Memories & Blog</h1>
          <p className="text-sm text-[var(--muted)]">Share stories with up to 15 auto-sliding photos, searchable tags, and reactions.</p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
        >
          <Plus className="w-4 h-4" /> New Story
        </button>
      </div>

      {/* Search + scrollable tags */}
      <div className="glass-card rounded-2xl p-3 flex flex-col md:flex-row gap-3">
        <div className="relative md:w-72 shrink-0">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stories or tags..."
            className="w-full rounded-xl pl-9 pr-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {allTags.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTag(t)}
              className={`px-3 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                activeTag === t
                  ? 'accent-gradient text-white'
                  : 'bg-[var(--surface-alt)] text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {t === 'ALL' ? 'All Stories' : `#${t}`}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <SkeletonCards count={6} height="h-80" />
      ) : filtered.length === 0 ? (
        <EmptyState title="No matching stories" subtitle="Try another search term or share the first campus memory." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((p) => {
            const pics = p.images?.length ? p.images : p.coverImageUrl ? [p.coverImageUrl] : [];
            return (
              <article key={p.id} className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col">
                <div className="h-52 cursor-pointer" onClick={() => openDetail(p)}>
                  <ImageCarousel images={pics} alt={p.title} />
                </div>
                <div className="p-4 flex-1 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="text-[var(--primary)] uppercase tracking-wider">{p.category}</span>
                    <span className="text-[var(--muted)]">{formatDateTime(p.createdAt)}</span>
                  </div>
                  <h3 onClick={() => openDetail(p)} className="text-base font-extrabold text-[var(--ink)] cursor-pointer hover:text-[var(--primary)] transition">
                    {p.title}
                  </h3>
                  {p.caption && <p className="text-xs text-[var(--muted)] line-clamp-2">{p.caption}</p>}
                  <div className="mt-auto pt-3 flex items-center justify-between border-t border-[var(--line)]">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => toggleLike(p)}
                        className={`inline-flex items-center gap-1.5 text-xs font-extrabold transition ${
                          p.likedByMe ? 'text-rose-500' : 'text-[var(--muted)] hover:text-rose-400'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${p.likedByMe ? 'fill-rose-500 text-rose-500' : ''}`} />
                        {p.likeCount || 0}
                      </button>
                      <button
                        type="button"
                        onClick={() => openDetail(p)}
                        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--muted)] hover:text-[var(--primary)] transition"
                      >
                        <MessageSquare className="w-4 h-4" />
                        {p.commentCount || 0}
                      </button>
                    </div>
                    {isAdmin && (
                      <IconBtn title="Delete story" variant="danger" onClick={() => setDeletePost(p)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </IconBtn>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Story Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Publish Campus Story" maxWidth="max-w-xl">
        <form onSubmit={handleCreate} className="space-y-3">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Story headline" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
              {['Campus Memory', 'Cultural', 'Sports', 'Blood Drive', 'Workshop', 'Alumni'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder="Tags (comma separated)" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          </div>
          <textarea required rows={3} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Share what happened..." className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="space-y-2">
            <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-extrabold border border-[var(--line)] bg-[var(--surface-alt)] hover:border-emerald-500/40">
              <ImagePlus className="w-4 h-4 text-[var(--primary)]" />
              {uploading ? 'Uploading...' : `Add Photos (${images.length}/15)`}
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleUploadImages(e.target.files)} />
            </label>
            {images.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.map((src, idx) => (
                  <div key={idx} className="relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border border-[var(--line)]">
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/70 text-white grid place-items-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" disabled={uploading} className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient disabled:opacity-50">Publish</button>
          </div>
        </form>
      </Modal>

      {/* Story Detail + Facebook-style compact comments */}
      <Modal open={Boolean(detailPost)} onClose={() => setDetailPost(null)} title={detailPost?.title} maxWidth="max-w-2xl">
        {detailPost && (
          <div className="space-y-4">
            <div className="h-64 sm:h-72 rounded-2xl overflow-hidden">
              <ImageCarousel
                images={detailPost.images?.length ? detailPost.images : detailPost.coverImageUrl ? [detailPost.coverImageUrl] : []}
                alt={detailPost.title}
              />
            </div>
            <p className="text-sm text-[var(--muted)] leading-relaxed">{detailPost.caption}</p>
            <div className="flex items-center gap-4 border-y border-[var(--line)] py-2.5">
              <button
                type="button"
                onClick={() => toggleLike(detailPost)}
                className={`inline-flex items-center gap-1.5 text-sm font-extrabold ${
                  detailPost.likedByMe ? 'text-rose-500' : 'text-[var(--muted)] hover:text-rose-400'
                }`}
              >
                <Heart className={`w-4 h-4 ${detailPost.likedByMe ? 'fill-rose-500 text-rose-500' : ''}`} />
                {detailPost.likeCount || 0} Love
              </button>
              <span className="text-xs text-[var(--muted)] font-semibold">{comments.length} Comments</span>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {comments.map((c) => (
                <div key={c.id} className="flex items-start gap-2.5">
                  <div className="flex-1 rounded-2xl px-3.5 py-2 bg-[var(--surface-alt)]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[var(--ink)]">{c.authorName || 'Student'}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => reactComment(c.id, 'LIKE')}
                          className={`inline-flex items-center gap-1 text-[11px] font-bold ${c.myReaction === 'LIKE' ? 'text-[var(--primary)]' : 'text-[var(--muted)]'}`}
                        >
                          <ThumbsUp className="w-3 h-3" /> {c.likeCount || 0}
                        </button>
                        <button
                          type="button"
                          onClick={() => reactComment(c.id, 'DISLIKE')}
                          className={`inline-flex items-center gap-1 text-[11px] font-bold ${c.myReaction === 'DISLIKE' ? 'text-[var(--danger)]' : 'text-[var(--muted)]'}`}
                        >
                          <ThumbsDown className="w-3 h-3" /> {c.dislikeCount || 0}
                        </button>
                        {isAdmin && (
                          <button type="button" onClick={() => deleteComment(c.id)} className="text-[var(--danger)] opacity-75 hover:opacity-100" aria-label="Delete comment">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-[var(--ink)] mt-0.5 leading-snug">{c.body}</p>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={submitComment} className="flex gap-2">
              <input
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 rounded-xl px-3.5 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
              />
              <button type="submit" className="px-4 py-2 rounded-xl text-xs font-extrabold text-white accent-gradient">Post</button>
            </form>
          </div>
        )}
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deletePost)}
        title="Delete Story"
        description={`Permanently delete "${deletePost?.title}"?`}
        onClose={() => setDeletePost(null)}
        onConfirm={async () => {
          if (!deletePost) return;
          await api.del(`/blog/${deletePost.id}`);
          setPosts((prev) => prev.filter((p) => p.id !== deletePost.id));
          showToast('Story deleted.');
        }}
      />
    </div>
  );
}
