// Blog & Event Memories Gallery ↔ backend: edu.ucn.blog
// • Scrollable category/tag strip + live search (title, caption, location, division, tags)
// • Multi-photo upload (up to 8 images per story!) + Facebook-style collage + Lightbox carousel
// • Unclipped HTML overlay badges across every viewport size
import { el, clear, pageHeader, emptyState } from '../dom.js';
import { icon, eventCover, campaignCover, divisionCover } from '../icons.js';
import { coverMedia } from '../media.js';

const TAGS = [
  { key: 'ALL', label: 'All' },
  { key: 'PICNIC', label: 'Picnic' },
  { key: 'EVENT', label: 'Event' },
  { key: 'CAMPAIGN', label: 'Campaign' },
  { key: 'CULTURAL', label: 'Cultural' },
  { key: 'Freshers', label: 'Freshers' },
  { key: 'Relief', label: 'Relief' },
  { key: 'Tour', label: 'Tour' },
  { key: 'Sports', label: 'Sports' },
  { key: 'Alumni', label: 'Alumni' },
];
const CATEGORIES = ['PICNIC', 'EVENT', 'CAMPAIGN', 'CULTURAL'];
const MAX_PHOTOS = 15;

function initials(name) {
  return String(name || 'U').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

function fallbackArt(cat, idx) {
  if (cat === 'CAMPAIGN') return campaignCover(idx, cat, false);
  if (cat === 'PICNIC') return divisionCover(idx);
  return eventCover(idx, cat, false);
}

function pickMultipleImages(currentCount, onAdded, onError) {
  const remaining = MAX_PHOTOS - currentCount;
  if (remaining <= 0) { onError?.(`Maximum ${MAX_PHOTOS} photos allowed.`); return; }
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/png,image/jpeg,image/webp';
  input.multiple = true;
  input.addEventListener('change', () => {
    const files = Array.from(input.files || []).slice(0, remaining);
    if (!files.length) return;
    const loaded = [];
    let pending = files.length;
    files.forEach((f) => {
      if (f.size > 5 * 1024 * 1024) {
        onError?.(`${f.name} is over 5 MB (skipped).`);
        pending -= 1;
        if (pending === 0 && loaded.length) onAdded(loaded);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        loaded.push(String(reader.result));
        pending -= 1;
        if (pending === 0 && loaded.length) onAdded(loaded);
      };
      reader.onerror = () => {
        pending -= 1;
        if (pending === 0 && loaded.length) onAdded(loaded);
      };
      reader.readAsDataURL(f);
    });
  });
  input.click();
}

export async function mount(container, { api, me, associationId, scopedToAssociationId = null, sectionTitle = null, hasPermission, toast, signal }) {
  const roles = me?.roles || [];
  const isGlobalModerator = roles.includes('SUPER_ADMIN') || roles.includes('CENTRAL_ADMIN');
  const isAssocAdmin = roles.includes('ASSOCIATION_ADMIN');
  const canModeratePost = (p) => {
    if (isGlobalModerator) return true;
    if (me?.userId && p.authorId === me.userId) return true;
    if (isAssocAdmin && (me?.associations || []).some((a) => a.id === p.associationId)) return true;
    return false;
  };
  const canModerate = isGlobalModerator || hasPermission('NOTICE_MANAGE') || hasPermission('ASSOCIATION_MANAGE');
  let posts = [];
  let associations = [];
  let activeTag = 'ALL';
  let query = '';
  const openComments = new Set();
  let carouselTimers = [];
  function clearCarouselTimers() {
    carouselTimers.forEach((t) => clearInterval(t));
    carouselTimers = [];
  }

  const shareBtn = el('button', { class: 'btn btn-sm', type: 'button', text: '+ Share Memory', onClick: openCreateModal });
  container.append(
    scopedToAssociationId
      ? el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;' },
          el('div', {},
            el('h3', { text: `${sectionTitle || 'Association'} — Blog & Memories`, style: 'font-size:18px;' }),
            el('p', { class: 'small muted', text: 'Event photos, picnics & stories with multi-photo albums.' })
          ),
          shareBtn
        )
      : pageHeader('Blog & Memories', 'Photo stories & albums from all 8 divisions.', shareBtn)
  );

  const statsRow = el('div', { class: 'grid-3', style: 'margin-bottom:12px;' });
  const filterPanel = el('div', { class: 'card', style: 'padding:12px 14px;display:grid;gap:10px;margin-bottom:16px;' },
    el('input', {
      type: 'search',
      placeholder: 'Search title, caption, tag, location, or division...',
      style: 'width:100%;padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--bg);',
      onInput: (e) => { query = e.target.value; paint(); },
    }),
    el('div', { class: 'tag-scroll-row', id: 'blog-cat-tags' },
      TAGS.map((t) => el('button', {
        class: t.key === activeTag ? 'tab-btn active' : 'tab-btn',
        type: 'button', dataset: { tag: t.key }, text: t.label,
        style: 'padding:5px 13px;font-size:12px;',
        onClick: () => {
          activeTag = t.key;
          filterPanel.querySelectorAll('#blog-cat-tags button').forEach((b) => b.classList.toggle('active', b.dataset.tag === activeTag));
          paint();
        },
      }))
    )
  );
  const host = el('div');
  container.append(statsRow, filterPanel, host);

  function openLightbox(title, imgs, startIdx = 0) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    let cur = startIdx;

    function render() {
      clear(body);
      const stage = el('div', { class: 'lightbox-stage' },
        el('img', { src: imgs[cur], alt: `${title} photo ${cur + 1}` }),
        imgs.length > 1 ? el('button', { class: 'lightbox-nav prev', type: 'button', text: '‹', onClick: () => { cur = (cur - 1 + imgs.length) % imgs.length; render(); } }) : null,
        imgs.length > 1 ? el('button', { class: 'lightbox-nav next', type: 'button', text: '›', onClick: () => { cur = (cur + 1) % imgs.length; render(); } }) : null
      );
      body.append(el('div', { class: 'stack' },
        el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;' },
          el('h3', { text: title, style: 'font-size:17px;' }),
          el('span', { class: 'pill', text: `${cur + 1} / ${imgs.length}` })
        ),
        stage,
        imgs.length > 1 ? el('div', { class: 'tag-scroll-row' }, imgs.map((url, i) =>
          el('button', {
            type: 'button',
            style: `width:68px;height:50px;border-radius:8px;overflow:hidden;padding:0;border:2px solid ${i === cur ? 'var(--primary)' : 'var(--line)'};`,
            onClick: () => { cur = i; render(); },
          }, el('img', { src: url, alt: `Thumb ${i + 1}`, style: 'width:100%;height:100%;object-fit:cover;' }))
        )) : null,
        el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
          el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Close', onClick: () => dlg.close() })
        )
      ));
    }
    render();
    dlg.showModal();
  }

  function buildPhotoPicker(initialPhotos) {
    const photos = [...initialPhotos];
    const preview = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;' });
    const countLbl = el('span', { class: 'small muted', text: `${photos.length} / ${MAX_PHOTOS} photos` });

    function draw() {
      clear(preview);
      countLbl.textContent = `${photos.length} / ${MAX_PHOTOS} photos`;
      photos.forEach((url, idx) => {
        preview.append(el('div', { style: 'position:relative;width:74px;height:58px;border-radius:9px;overflow:hidden;border:1px solid var(--line);' },
          el('img', { src: url, alt: `Photo ${idx + 1}`, style: 'width:100%;height:100%;object-fit:cover;' }),
          el('button', {
            type: 'button', text: '×',
            style: 'position:absolute;top:2px;right:2px;width:18px;height:18px;border-radius:50%;background:#ef4444;color:#fff;font-size:11px;display:grid;place-items:center;',
            onClick: () => { photos.splice(idx, 1); draw(); },
          })
        ));
      });
    }
    draw();

    const wrap = el('div', { class: 'field' },
      el('label', { text: `Photos (multi-upload, max ${MAX_PHOTOS})` }),
      el('div', { class: 'row-actions', style: 'align-items:center;' },
        el('button', {
          class: 'btn btn-outline btn-sm', type: 'button', text: '+ Add Photos',
          onClick: () => pickMultipleImages(photos.length, (added) => { photos.push(...added); draw(); }, (m) => toast(m, true)),
        }),
        countLbl
      ),
      preview
    );
    return { wrap, getPhotos: () => photos };
  }

  function openCreateModal() {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const picker = buildPhotoPicker([]);

    const form = el('form', { class: 'form-grid' },
      el('h3', { text: 'Share Event Story / Album' }),
      el('div', { class: 'field' }, el('label', { text: 'Story Title' }), el('input', { name: 'title', placeholder: 'e.g. Annual Winter Picnic 2026', required: true })),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' },
          el('label', { text: 'Category' }),
          el('select', { name: 'category' }, CATEGORIES.map((c) => el('option', { value: c, text: c.charAt(0) + c.slice(1).toLowerCase() })))
        ),
        el('div', { class: 'field' },
          el('label', { text: 'Association' }),
          el('select', { name: 'associationId' }, associations.map((a) => el('option', { value: a.id, selected: a.id === (associationId || me?.associations?.[0]?.id), text: a.name })))
        )
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Event Date' }), el('input', { name: 'eventDate', type: 'date', value: new Date().toISOString().slice(0, 10), required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Location' }), el('input', { name: 'location', placeholder: 'e.g. Padma Garden, Rajshahi', required: true }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Tags (comma separated)' }), el('input', { name: 'tags', placeholder: 'e.g. Freshers, Tour, Sports' })),
      el('div', { class: 'field' }, el('label', { text: 'Caption' }), el('textarea', { name: 'caption', rows: 3, placeholder: 'Write a short story...', required: true })),
      picker.wrap,
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Publish Story' })
      )
    );

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      const images = picker.getPhotos();
      const tags = String(d.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
      try {
        await api.post('/blog', { ...d, tags, images, coverImageUrl: images[0] || null });
        toast('Memory album published!');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function syncStats() {
    clear(statsRow);
    const totalLikes = posts.reduce((s, p) => s + (p.likeCount || 0), 0);
    const totalComments = posts.reduce((s, p) => s + (p.commentCount || 0), 0);
    statsRow.append(
      el('div', { class: 'card pastel-sky', style: 'border-color:transparent;padding:12px 14px;' }, el('small', { text: 'Total Stories', style: 'font-weight:700;opacity:0.85;' }), el('div', { style: 'font-family:var(--font-display);font-size:20px;font-weight:700;', text: String(posts.length) })),
      el('div', { class: 'card pastel-rose', style: 'border-color:transparent;padding:12px 14px;' }, el('small', { text: 'Total Loves', style: 'font-weight:700;opacity:0.85;' }), el('div', { style: 'font-family:var(--font-display);font-size:20px;font-weight:700;', text: String(totalLikes) })),
      el('div', { class: 'card pastel-sage', style: 'border-color:transparent;padding:12px 14px;' }, el('small', { text: 'Total Comments', style: 'font-weight:700;opacity:0.85;' }), el('div', { style: 'font-family:var(--font-display);font-size:20px;font-weight:700;', text: String(totalComments) }))
    );
  }

  async function paintComments(post, box) {
    clear(box);
    let list = [];
    try { list = (await api.get(`/blog/${post.id}/comments`, { signal })) || []; } catch { list = []; }
    if (!list.length) {
      box.append(el('p', { class: 'small muted', text: 'No comments yet. Start the conversation!' }));
    } else {
      list.forEach((cm) => {
        const isMine = Boolean(me?.userId && cm.authorId === me.userId);
        const canDel = canModerate || isMine;
        const likeCountEl = el('span', { text: String(cm.likeCount || 0) });
        const dislikeCountEl = el('span', { text: String(cm.dislikeCount || 0) });
        const likeBtn = el('button', {
          class: `comment-react-btn${cm.myReaction === 'LIKE' ? ' active-like' : ''}`,
          type: 'button',
          title: 'Like comment',
          'aria-label': 'Like comment',
        }, icon('thumbsUp'), likeCountEl);
        const dislikeBtn = el('button', {
          class: `comment-react-btn${cm.myReaction === 'DISLIKE' ? ' active-dislike' : ''}`,
          type: 'button',
          title: 'Dislike comment',
          'aria-label': 'Dislike comment',
        }, icon('thumbsDown'), dislikeCountEl);

        async function sendReaction(target) {
          const next = cm.myReaction === target ? 'NONE' : target;
          try {
            const res = await api.post(`/blog/comments/${cm.id}/react`, { reaction: next });
            if (res && typeof res.likeCount === 'number') {
              cm.likeCount = res.likeCount;
              cm.dislikeCount = res.dislikeCount;
              cm.myReaction = res.myReaction;
            } else {
              if (cm.myReaction === 'LIKE') cm.likeCount = Math.max(0, (cm.likeCount || 1) - 1);
              if (cm.myReaction === 'DISLIKE') cm.dislikeCount = Math.max(0, (cm.dislikeCount || 1) - 1);
              cm.myReaction = next === 'NONE' ? null : next;
              if (cm.myReaction === 'LIKE') cm.likeCount = (cm.likeCount || 0) + 1;
              if (cm.myReaction === 'DISLIKE') cm.dislikeCount = (cm.dislikeCount || 0) + 1;
            }
            likeBtn.className = `comment-react-btn${cm.myReaction === 'LIKE' ? ' active-like' : ''}`;
            likeCountEl.textContent = String(cm.likeCount || 0);
            dislikeBtn.className = `comment-react-btn${cm.myReaction === 'DISLIKE' ? ' active-dislike' : ''}`;
            dislikeCountEl.textContent = String(cm.dislikeCount || 0);
          } catch (err) { toast(err.message, true); }
        }
        likeBtn.addEventListener('click', () => sendReaction('LIKE'));
        dislikeBtn.addEventListener('click', () => sendReaction('DISLIKE'));

        const delBtn = canDel ? el('button', {
          class: 'comment-react-btn delete-btn', type: 'button', title: 'Delete comment', 'aria-label': 'Delete comment',
          onClick: async () => {
            try {
              await api.del(`/blog/comments/${cm.id}`);
              post.commentCount = Math.max(0, (post.commentCount || 1) - 1);
              await paintComments(post, box);
              const lbl = box.parentElement?.querySelector('.blog-comment-label');
              if (lbl) lbl.textContent = `Comment (${post.commentCount})`;
              syncStats();
            } catch (err) { toast(err.message, true); }
          },
        }, icon('trash')) : null;

        const when = cm.createdAt ? new Date(cm.createdAt).toLocaleDateString() : '';
        box.append(el('div', { class: 'comment-item' },
          el('div', { class: 'avatar soft', style: 'width:28px;height:28px;font-size:10.5px;flex:none;', text: initials(cm.authorName) }),
          el('div', { style: 'flex:1;min-width:0;' },
            el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:6px;' },
              el('strong', { text: cm.authorName || 'Student' }),
              when ? el('small', { class: 'muted', text: when }) : null
            ),
            el('p', { text: cm.body }),
            el('div', { class: 'comment-react-bar' }, likeBtn, dislikeBtn, delBtn)
          )
        ));
      });
    }
    const input = el('input', { type: 'text', placeholder: 'Write a comment...', required: true });
    const form = el('form', { class: 'comment-form' }, input, el('button', { class: 'btn btn-sm', type: 'submit', text: 'Post' }));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!input.value.trim()) return;
      try {
        await api.post(`/blog/${post.id}/comments`, { body: input.value.trim() });
        post.commentCount = (post.commentCount || 0) + 1;
        input.value = '';
        await paintComments(post, box);
        const lbl = box.parentElement?.querySelector('.blog-comment-label');
        if (lbl) lbl.textContent = `Comment (${post.commentCount})`;
        syncStats();
      } catch (err) { toast(err.message, true); }
    });
    box.append(form);
  }

  function openEditModal(post) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const seedImgs = Array.isArray(post.images) && post.images.length
      ? post.images
      : (post.coverImageUrl ? [post.coverImageUrl] : []);
    const picker = buildPhotoPicker(seedImgs);

    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Edit Story — ${post.title}` }),
      el('div', { class: 'field' }, el('label', { text: 'Story Title' }), el('input', { name: 'title', value: post.title, required: true })),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Category' }), el('select', { name: 'category' }, CATEGORIES.map((c) => el('option', { value: c, selected: post.category === c, text: c.charAt(0) + c.slice(1).toLowerCase() })))),
        el('div', { class: 'field' }, el('label', { text: 'Event Date' }), el('input', { name: 'eventDate', type: 'date', value: post.eventDate || '' }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Location' }), el('input', { name: 'location', value: post.location || '' })),
      el('div', { class: 'field' }, el('label', { text: 'Tags (comma separated)' }), el('input', { name: 'tags', value: (post.tags || []).join(', ') })),
      el('div', { class: 'field' }, el('label', { text: 'Caption' }), el('textarea', { name: 'caption', rows: 3, text: post.caption || '', required: true })),
      picker.wrap,
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Save Changes' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      const images = picker.getPhotos();
      const tags = String(d.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
      try {
        await api.patch(`/blog/${post.id}`, { ...d, tags, images, coverImageUrl: images[0] || null });
        toast('Story updated!');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openDeleteBlogModal(post) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    body.append(el('div', { class: 'stack' },
      el('h3', { text: `Delete Story — ${post.title}?` }),
      el('p', { class: 'small muted', text: 'Permanently removes this story, photos, and comments.' }),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn btn-danger', type: 'button', text: 'Confirm Delete', onClick: async () => {
          try {
            await api.del(`/blog/${post.id}`); toast('Story deleted'); dlg.close(); load();
          } catch (err) { toast(err.message, true); }
        }})
      )
    ));
    dlg.showModal();
  }

  function renderGallery(p, idx) {
    const imgs = Array.isArray(p.images) && p.images.length
      ? p.images
      : (p.coverImageUrl ? [p.coverImageUrl] : []);
    if (!imgs.length) {
      return el('div', { class: 'cover-overlay-wrap', style: 'height:190px;' },
        coverMedia(null, fallbackArt(p.category, idx)),
        el('div', { class: 'cover-badge-tl' }, el('span', { class: 'cover-pill', text: p.category }))
      );
    }
    let currentIdx = 0;
    const slides = imgs.map((url, i) => el('img', {
      src: url,
      alt: `${p.title} photo ${i + 1}`,
      loading: i === 0 ? 'eager' : 'lazy',
      class: i === 0 ? 'is-active' : '',
    }));
    const dots = imgs.length > 1
      ? imgs.map((_, i) => el('button', {
          class: i === 0 ? 'story-dot is-active' : 'story-dot',
          type: 'button',
          'aria-label': `Show photo ${i + 1}`,
          onClick: (e) => { e.stopPropagation(); go(i); resetTimer(); },
        }))
      : [];
    const counter = imgs.length > 1 ? el('span', { class: 'story-counter', text: `1 / ${imgs.length}` }) : null;
    let timer = null;

    function go(nextIdx) {
      currentIdx = (nextIdx + imgs.length) % imgs.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === currentIdx));
      dots.forEach((d, i) => d.classList.toggle('is-active', i === currentIdx));
      if (counter) counter.textContent = `${currentIdx + 1} / ${imgs.length}`;
    }
    function startTimer() {
      if (imgs.length <= 1 || signal?.aborted) return;
      timer = setInterval(() => {
        if (signal?.aborted) { clearInterval(timer); return; }
        go(currentIdx + 1);
      }, 2800);
      carouselTimers.push(timer);
    }
    function resetTimer() {
      if (timer) clearInterval(timer);
      startTimer();
    }
    const wrap = el('div', {
      class: 'story-carousel',
      onMouseenter: () => { if (timer) { clearInterval(timer); timer = null; } },
      onMouseleave: () => { if (!timer) startTimer(); },
      onClick: () => openLightbox(p.title, imgs, currentIdx),
    },
      slides,
      el('span', { class: 'cover-pill', style: 'position:absolute;top:9px;left:9px;z-index:3;', text: p.category }),
      imgs.length > 1 ? el('button', {
        class: 'story-nav prev', type: 'button', 'aria-label': 'Previous photo', text: '‹',
        onClick: (e) => { e.stopPropagation(); go(currentIdx - 1); resetTimer(); },
      }) : null,
      imgs.length > 1 ? el('button', {
        class: 'story-nav next', type: 'button', 'aria-label': 'Next photo', text: '›',
        onClick: (e) => { e.stopPropagation(); go(currentIdx + 1); resetTimer(); },
      }) : null,
      counter,
      dots.length ? el('div', { class: 'story-dots' }, dots.slice(0, 8)) : null
    );
    startTimer();
    return wrap;
  }

  function paint() {
    clearCarouselTimers();
    syncStats();

    clear(host);
    const q = query.trim().toLowerCase();
    const list = posts.filter((p) => {
      const tagHay = `${p.category} ${(p.tags || []).join(' ')}`.toLowerCase();
      const okTag = activeTag === 'ALL'
        || p.category === activeTag
        || tagHay.includes(activeTag.toLowerCase());
      const okQ = !q || `${p.title} ${p.caption} ${p.location} ${p.associationName} ${p.category} ${(p.tags || []).join(' ')}`.toLowerCase().includes(q);
      return okTag && okQ;
    });

    if (!list.length) {
      host.append(emptyState('No stories match', 'Try clearing search/tag or share a memory album!'));
      return;
    }

    host.append(el('div', { class: 'smart-grid align-start' }, list.map((p, idx) => {
      const canDelete = canModeratePost(p);
      const commentBox = el('div', { class: openComments.has(p.id) ? 'comments-box' : 'comments-box hidden' });
      const photoCount = Array.isArray(p.images) && p.images.length ? p.images.length : (p.coverImageUrl ? 1 : 0);

      const likeBtn = el('button', { class: p.likedByMe ? 'post-action-btn is-loved' : 'post-action-btn', type: 'button' },
        icon('heart'), el('span', { text: `${p.likedByMe ? 'Loved' : 'Love'} (${p.likeCount || 0})` })
      );
      likeBtn.addEventListener('click', async () => {
        try {
          if (p.likedByMe) {
            await api.del(`/blog/${p.id}/like`);
            p.likedByMe = false; p.likeCount = Math.max(0, (p.likeCount || 1) - 1);
          } else {
            await api.put(`/blog/${p.id}/like`);
            p.likedByMe = true; p.likeCount = (p.likeCount || 0) + 1;
          }
          likeBtn.classList.toggle('is-loved', p.likedByMe);
          likeBtn.querySelector('span').textContent = `${p.likedByMe ? 'Loved' : 'Love'} (${p.likeCount})`;
          syncStats();
        } catch (err) { toast(err.message, true); }
      });

      const commentBtn = el('button', { class: openComments.has(p.id) ? 'post-action-btn active' : 'post-action-btn', type: 'button' },
        icon('book'), el('span', { class: 'blog-comment-label', text: `Comment (${p.commentCount || 0})` })
      );
      commentBtn.addEventListener('click', async () => {
        if (openComments.has(p.id)) {
          openComments.delete(p.id); commentBox.classList.add('hidden'); commentBtn.classList.remove('active');
        } else {
          openComments.add(p.id); commentBox.classList.remove('hidden'); commentBtn.classList.add('active');
          await paintComments(p, commentBox);
        }
      });

      const catTint = p.category === 'PICNIC' ? 'pastel-gold' : p.category === 'CAMPAIGN' ? 'pastel-rose' : p.category === 'CULTURAL' ? 'pastel-lavender' : 'pastel-sky';

      return el('article', { class: 'assoc-card', style: 'min-width:0;' },
        el('div', { style: 'padding:12px 15px;display:flex;justify-content:space-between;align-items:center;gap:10px;' },
          el('div', { class: 'post-author' },
            el('div', { class: 'avatar', text: initials(p.authorName) }),
            el('div', { class: 'post-meta' },
              el('strong', { text: p.authorName || 'SEU Community' }),
              el('small', { text: `${p.associationName || 'Central'} · ${p.eventDate || ''}` })
            )
          ),
          el('div', { style: 'display:flex;gap:5px;align-items:center;' },
            photoCount > 1 ? el('span', { class: 'pill info', text: `${photoCount} Photos` }) : null,
            el('span', { class: `pill ${catTint}`, text: p.category })
          )
        ),
        renderGallery(p, idx),
        el('div', { style: 'padding:14px 16px 16px;display:flex;flex-direction:column;gap:8px;flex:1;' },
          el('h3', { text: p.title, style: 'font-size:16.5px;line-height:1.3;' }),
          el('p', { class: 'small muted', text: p.caption, style: 'line-height:1.5;' }),
          (p.tags || []).length ? el('div', { class: 'row-actions', style: 'gap:5px;flex-wrap:wrap;' },
            p.tags.map((tg) => el('button', {
              class: 'pill', type: 'button', text: `#${tg}`,
              style: 'font-size:10.5px;padding:3px 8px;cursor:pointer;',
              onClick: () => {
                activeTag = tg;
                filterPanel.querySelectorAll('#blog-cat-tags button').forEach((b) => b.classList.toggle('active', b.dataset.tag.toLowerCase() === tg.toLowerCase()));
                paint();
              },
            }))
          ) : null,
          el('div', { style: 'display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--muted);' },
            p.eventDate ? el('span', { style: 'display:inline-flex;align-items:center;gap:4px;' }, icon('calendar'), el('span', { text: p.eventDate })) : null,
            p.location ? el('span', { style: 'display:inline-flex;align-items:center;gap:4px;' }, icon('pin'), el('span', { text: p.location })) : null
          ),
          el('div', { class: 'post-actions', style: 'margin-top:auto;' },
            likeBtn,
            commentBtn,
            canDelete ? el('div', { class: 'row-actions', style: 'margin-left:auto;' },
              el('button', { class: 'post-action-btn', type: 'button', text: 'Edit', onClick: () => openEditModal(p) }),
              el('button', { class: 'post-action-btn danger', type: 'button', text: 'Delete', onClick: () => openDeleteBlogModal(p) })
            ) : null
          ),
          commentBox
        )
      );
    })));
  }

  async function load() {
    try {
      const qs = scopedToAssociationId ? `?associationId=${encodeURIComponent(scopedToAssociationId)}` : '';
      [posts, associations] = await Promise.all([
        api.get(`/public/blog${qs}`, { signal }).then((x) => x || []),
        api.get('/public/associations', { signal }).then((x) => x || []),
      ]);
      if (scopedToAssociationId) {
        posts = posts.filter((p) => p.associationId === scopedToAssociationId);
      }
      paint();
    } catch (err) {
      host.append(emptyState('Could not load stories', err.message));
    }
  }

  await load();
  return () => clearCarouselTimers();
}
