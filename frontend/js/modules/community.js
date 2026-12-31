// Community Feed — Full-width 2-column social workspace with working Support, Comments & Report modal
import { el, clear, pageHeader, emptyState } from '../dom.js';
import { icon } from '../icons.js';

function initials(name) {
  return String(name || 'U').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

export async function mount(container, { api, me, associationId, hasPermission, toast, signal }) {
  container.append(pageHeader('Community Feed', 'Share updates, discuss ideas, support peers, and report policy issues.'));

  const isModerator = hasPermission('MODERATION_MANAGE');
  const myAssocId = associationId || me?.associations?.[0]?.id;
  let activeFilter = 'ALL';
  let posts = [];
  let openComments = new Set();

  const layout = el('div', { class: 'feed-layout' });
  const mainCol = el('div', { class: 'feed-main' });
  const sideCol = el('aside', { class: 'feed-side' });

  // Filter bar
  const filterBar = el('div', { class: 'row-actions', id: 'feed-filters' },
    [
      { key: 'ALL', label: 'All Posts' },
      { key: 'MINE', label: 'My Association' },
      { key: 'ANNOUNCEMENT', label: 'Announcements' },
      { key: 'DISCUSSION', label: 'Discussions' },
    ].map((f) => el('button', {
      class: f.key === activeFilter ? 'tab-btn active' : 'tab-btn',
      type: 'button', dataset: { filter: f.key }, text: f.label,
      onClick: () => {
        activeFilter = f.key;
        filterBar.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.filter === activeFilter));
        renderPosts();
      },
    }))
  );

  // Composer
  const textarea = el('textarea', { name: 'body', required: true, placeholder: `What's happening in your association, ${me?.displayName?.split(' ')[0] || 'friend'}?` });
  const categorySelect = el('select', { class: 'scope-select', name: 'visibility', 'aria-label': 'Post category' },
    el('option', { value: 'DISCUSSION', text: 'Discussion' }),
    el('option', { value: 'ANNOUNCEMENT', text: 'Announcement' })
  );

  const composer = el('form', { class: 'composer' },
    el('div', { class: 'composer-top' },
      el('div', { class: 'avatar', text: initials(me?.displayName) }),
      textarea
    ),
    el('div', { class: 'composer-foot' },
      el('div', { class: 'row-actions' }, categorySelect, el('span', { class: 'small muted', text: 'Visible to verified SEU students' })),
      el('button', { class: 'btn btn-sm', type: 'submit', text: 'Share Post' })
    )
  );

  const feedHost = el('div', { class: 'stack' });
  const statsCard = el('section', { class: 'card' });
  const modCard = el('section', { class: 'card' });
  const guideCard = el('section', { class: 'card' },
    el('h3', { text: 'Community Guidelines' }),
    el('ul', { class: 'stack', style: 'margin-top:10px;padding-left:18px;font-size:13px;color:var(--muted);line-height:1.5;' },
      el('li', { text: 'Keep discussions respectful and helpful for fellow students.' }),
      el('li', { text: 'Never post private phone numbers or personal IDs in public threads.' }),
      el('li', { text: 'Use the Report button to alert moderators about spam or abuse.' })
    )
  );

  const avatars = ['', 'soft', 'peach', 'sky'];

  function openReportDialog(post) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: 'Report Post' }),
      el('p', { class: 'small muted', text: `Flagging post by ${post.authorName || 'community member'} for moderator review.` }),
      el('div', { class: 'field' },
        el('label', { text: 'Reason' }),
        el('select', { name: 'category', required: true },
          ['Spam or scam', 'Harassment or hate speech', 'Misinformation', 'Privacy / personal info leak', 'Other'].map((r) => el('option', { value: r, text: r }))
        )
      ),
      el('div', { class: 'field' },
        el('label', { text: 'Details (optional)' }),
        el('textarea', { name: 'details', rows: 3, placeholder: 'Briefly explain why this post violates guidelines...' })
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn btn-danger', type: 'submit', text: 'Submit Report' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      const reason = d.details?.trim() ? `${d.category}: ${d.details.trim()}` : d.category;
      try {
        await api.post('/content-reports', { postId: post.id, reason });
        post.reportedByMe = true;
        toast('Report submitted for moderator review');
        dlg.close();
        renderPosts();
        if (isModerator) loadModerationQueue();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  async function paintCommentsBox(post, box) {
    clear(box);
    let list = [];
    try { list = (await api.get(`/posts/${post.id}/comments`, { signal })) || []; } catch { list = []; }

    if (!list.length) {
      box.append(el('p', { class: 'small muted', text: 'No comments yet. Start the conversation below!' }));
    } else {
      list.forEach((cm) => {
        box.append(el('div', { class: 'comment-item' },
          el('div', { class: 'avatar soft', style: 'width:28px;height:28px;font-size:11px;', text: initials(cm.authorName) }),
          el('div', { style: 'min-width:0;flex:1;' },
            el('div', { style: 'display:flex;justify-content:space-between;gap:8px;align-items:baseline;' },
              el('strong', { text: cm.authorName || 'Student' }),
              el('small', { text: new Date(cm.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) })
            ),
            el('p', { text: cm.body })
          )
        ));
      });
    }

    const input = el('input', { type: 'text', placeholder: 'Write a helpful comment...', required: true });
    const form = el('form', { class: 'comment-form' },
      input,
      el('button', { class: 'btn btn-sm', type: 'submit', text: 'Reply' })
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      try {
        await api.post(`/posts/${post.id}/comments`, { body: text });
        post.commentCount = (post.commentCount || 0) + 1;
        input.value = '';
        toast('Comment added');
        await paintCommentsBox(post, box);
        updateStats();
        const cLabel = box.parentElement?.querySelector('.comment-count-label');
        if (cLabel) cLabel.textContent = `Comment (${post.commentCount})`;
      } catch (err) { toast(err.message, true); }
    });
    box.append(form);
  }

  function updateStats() {
    clear(statsCard);
    const totalSupport = posts.reduce((acc, p) => acc + (p.supportCount || 0), 0);
    const totalComments = posts.reduce((acc, p) => acc + (p.commentCount || 0), 0);
    statsCard.append(
      el('h3', { text: 'Feed Pulse' }),
      el('div', { class: 'grid-3', style: 'margin-top:10px;gap:8px;' },
        miniStat(String(posts.length), 'Posts', 'pastel-sage'),
        miniStat(String(totalSupport), 'Supports', 'pastel-rose'),
        miniStat(String(totalComments), 'Comments', 'pastel-sky')
      )
    );
  }

  async function loadModerationQueue() {
    if (!isModerator) return;
    clear(modCard);
    modCard.append(el('h3', { text: 'Moderation Queue' }));
    try {
      const reports = (await api.get('/moderation/reports', { signal })) || [];
      if (!reports.length) {
        modCard.append(el('p', { class: 'small muted', text: 'All clear — no open content reports.', style: 'margin-top:6px;' }));
        return;
      }
      const list = el('div', { class: 'stack', style: 'margin-top:10px;gap:8px;' });
      reports.forEach((r) => {
        list.append(el('div', { class: 'card', style: 'padding:10px;background:var(--bg);' },
          el('p', { class: 'small', text: r.reason }),
          el('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-top:6px;' },
            el('span', { class: 'pill warn', text: 'OPEN' }),
            el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Resolve', onClick: async () => {
              try {
                await api.post(`/moderation/reports/${r.id}/resolve`, { body: 'Reviewed by moderator' });
                toast('Report resolved');
                loadModerationQueue();
              } catch (e) { toast(e.message, true); }
            }})
          )
        ));
      });
      modCard.append(list);
    } catch {
      modCard.append(el('p', { class: 'small muted', text: 'Queue unavailable.', style: 'margin-top:6px;' }));
    }
  }

  function renderPosts() {
    clear(feedHost);
    const filtered = posts.filter((p) => {
      if (activeFilter === 'MINE') return myAssocId && p.associationId === myAssocId;
      if (activeFilter === 'ANNOUNCEMENT' || activeFilter === 'DISCUSSION') return (p.visibility || 'DISCUSSION') === activeFilter;
      return true;
    });

    if (!filtered.length) {
      feedHost.append(emptyState('No posts in this view', 'Try "All Posts" or share the first update above!'));
      return;
    }

    filtered.forEach((p, idx) => {
      const author = p.authorName || 'Community Member';
      const commentsBox = el('div', { class: openComments.has(p.id) ? 'comments-box' : 'comments-box hidden' });

      const supportBtn = el('button', { class: p.supportedByMe ? 'post-action-btn active' : 'post-action-btn', type: 'button' },
        icon('heart'),
        el('span', { text: `Support (${p.supportCount || 0})` })
      );
      supportBtn.addEventListener('click', async () => {
        try {
          if (p.supportedByMe) {
            await api.del(`/posts/${p.id}/reaction`);
            p.supportedByMe = false;
            p.supportCount = Math.max(0, (p.supportCount || 1) - 1);
          } else {
            await api.put(`/posts/${p.id}/reaction`, { reactionType: 'SUPPORT' });
            p.supportedByMe = true;
            p.supportCount = (p.supportCount || 0) + 1;
          }
          supportBtn.classList.toggle('active', p.supportedByMe);
          supportBtn.querySelector('span').textContent = `Support (${p.supportCount})`;
          updateStats();
        } catch (e) { toast(e.message, true); }
      });

      const commentBtn = el('button', { class: openComments.has(p.id) ? 'post-action-btn active' : 'post-action-btn', type: 'button' },
        icon('book'),
        el('span', { class: 'comment-count-label', text: `Comment (${p.commentCount || 0})` })
      );
      commentBtn.addEventListener('click', async () => {
        if (openComments.has(p.id)) {
          openComments.delete(p.id);
          commentsBox.classList.add('hidden');
          commentBtn.classList.remove('active');
        } else {
          openComments.add(p.id);
          commentsBox.classList.remove('hidden');
          commentBtn.classList.add('active');
          await paintCommentsBox(p, commentsBox);
        }
      });

      const reportBtn = el('button', {
        class: p.reportedByMe ? 'post-action-btn reported' : 'post-action-btn danger',
        type: 'button', style: 'margin-left:auto;',
        onClick: () => {
          if (p.reportedByMe) { toast('You already reported this post.'); return; }
          openReportDialog(p);
        },
      }, icon('flag'), el('span', { text: p.reportedByMe ? 'Reported' : 'Report' }));

      feedHost.append(
        el('article', { class: 'post-card' },
          el('div', { class: 'post-head' },
            el('div', { class: 'post-author' },
              el('div', { class: `avatar ${avatars[idx % avatars.length]}`, text: initials(author) }),
              el('div', { class: 'post-meta' },
                el('strong', { text: author }),
                el('small', { text: `${p.associationName || 'Central'} · ${new Date(p.publishedAt).toLocaleString()}` })
              )
            ),
            el('span', { class: p.visibility === 'ANNOUNCEMENT' ? 'pill info' : 'pill', text: p.visibility || 'DISCUSSION' })
          ),
          el('p', { class: 'post-body', text: p.body }),
          el('div', { class: 'post-actions' }, supportBtn, commentBtn, reportBtn),
          commentsBox
        )
      );

      if (openComments.has(p.id)) paintCommentsBox(p, commentsBox);
    });
  }

  async function load() {
    clear(feedHost);
    try {
      posts = (await api.get('/posts', { signal })) || [];
      updateStats();
      renderPosts();
      if (isModerator) loadModerationQueue();
    } catch (err) {
      feedHost.append(emptyState('Could not load feed', err.message));
    }
  }

  composer.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = textarea.value.trim();
    if (!body) return;
    try {
      await api.post('/posts', { associationId: myAssocId || null, body, visibility: categorySelect.value });
      toast('Post shared!');
      textarea.value = '';
      await load();
    } catch (err) { toast(err.message, true); }
  });

  mainCol.append(filterBar, composer, feedHost);
  sideCol.append(...[statsCard, isModerator ? modCard : null, guideCard].filter(Boolean));
  layout.append(mainCol, sideCol);
  container.append(layout);

  await load();
}

function miniStat(val, label, tint = '') {
  return el('div', { class: `assoc-stat-box ${tint}`.trim(), style: 'padding:10px 6px;border-color:transparent;' },
    el('strong', { text: val, style: 'font-size:18px;' }),
    el('span', { text: label, style: 'font-size:11px;color:inherit;opacity:0.85;' })
  );
}
