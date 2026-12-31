// Senior-Junior Mentorship (F32)
// • Single crisp hero thumbnail per mentor track (NO cramped double mini-thumbnails!)
// • Clean stacked playlist syllabus rows (01, 02...) with click-to-view Syllabus modal
// • Live search by course, topic, syllabus, mentor, or department
// • Strictly locked-until-approved YouTube playlists (zero playable links before approval)
import { el, clear, pageHeader, statusPill, emptyState } from '../dom.js';
import { mentorshipCover } from '../icons.js';

function ytThumb(videoId) {
  return videoId ? `https://img.youtube.com/vi/${encodeURIComponent(videoId)}/mqdefault.jpg` : null;
}

function extractYtId(url) {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

const ACCESS_TAGS = [
  { key: 'ALL', label: 'All' },
  { key: 'LOCKED', label: 'Locked' },
  { key: 'UNLOCKED', label: 'Unlocked' },
];

export async function mount(container, { api, me, hasPermission, toast, signal }) {
  const canApprove = hasPermission('MEMBERS_DECIDE') || hasPermission('VERIFICATION_DECIDE') || hasPermission('VOLUNTEER_MANAGE');
  let activeTab = 'MENTORS';
  let mentors = [];
  let requests = [];
  let query = '';
  let accessFilter = 'ALL';

  container.append(pageHeader('Mentorship', 'Courses & mentors.'));

  const tabs = el('div', { class: 'hub-tabs' },
    el('button', { class: 'tab-btn active', type: 'button', dataset: { t: 'MENTORS' }, text: 'Mentors & Courses', onClick: () => switchTab('MENTORS') }),
    el('button', { class: 'tab-btn', type: 'button', dataset: { t: 'REQUESTS' }, text: 'Requests', onClick: () => switchTab('REQUESTS') })
  );

  const filterCard = el('div', { class: 'card', style: 'padding:12px 14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:12px 0 16px;' },
    el('input', {
      type: 'search',
      placeholder: 'Search course, topic, syllabus, mentor, or department...',
      style: 'flex:1;min-width:220px;padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--bg);',
      onInput: (e) => { query = e.target.value; paint(); },
    }),
    el('div', { class: 'row-actions', style: 'gap:6px;' },
      ACCESS_TAGS.map((t) => el('button', {
        class: t.key === accessFilter ? 'tab-btn active' : 'tab-btn',
        type: 'button', dataset: { k: t.key }, text: t.label,
        style: 'padding:6px 12px;font-size:12px;',
        onClick: () => {
          accessFilter = t.key;
          filterCard.querySelectorAll('[data-k]').forEach((b) => b.classList.toggle('active', b.dataset.k === accessFilter));
          paint();
        },
      }))
    )
  );

  const host = el('div');
  container.append(tabs, filterCard, host);

  function switchTab(t) {
    activeTab = t;
    tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.t === activeTab));
    filterCard.style.display = activeTab === 'MENTORS' ? 'flex' : 'none';
    paint();
  }

  function openSyllabusModal(m, pl, unlocked, isPending) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const covered = Array.isArray(pl.covered) && pl.covered.length
      ? pl.covered
      : ['Core concepts & setup', 'Guided hands-on examples', 'Project / exam preparation'];

    body.append(el('div', { class: 'stack' },
      el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;' },
        el('span', { class: unlocked ? 'pill' : 'pill warn', text: unlocked ? 'Unlocked ✓' : isPending ? 'Pending Approval' : 'Locked' }),
        el('span', { class: 'pill pastel-lavender', text: pl.duration || 'Playlist' })
      ),
      el('h3', { text: pl.title, style: 'font-size:20px;' }),
      el('p', { class: 'small muted', text: `${m.mentorName || 'Mentor'} · ${m.department || 'SEU'} · ${m.availability || 'Flexible'}` }),
      el('div', { style: 'padding:12px 14px;border-radius:12px;background:var(--bg);border:1px solid var(--line);display:grid;gap:8px;' },
        el('strong', { class: 'small', text: 'Topics Covered' }),
        el('ul', { style: 'margin:0;padding-left:18px;display:grid;gap:5px;font-size:13.5px;' },
          covered.map((item) => el('li', { text: item }))
        )
      ),
      !unlocked
        ? el('p', { class: 'small muted', text: 'Video link stays locked until your mentor approves the request.' })
        : null,
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Close', onClick: () => dlg.close() }),
        unlocked && pl.url
          ? el('a', { class: 'btn btn-sm', href: pl.url, target: '_blank', rel: 'noopener noreferrer', text: '▶ Open Playlist' })
          : (!isPending
              ? el('button', { class: 'btn btn-sm', type: 'button', text: 'Request Access', onClick: () => openRequestModal(m) })
              : null)
      )
    ));
    dlg.showModal();
  }

  function openRequestModal(m) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Request Access — ${m.topics}` }),
      el('p', { class: 'small muted', text: `${m.mentorName || 'Mentor'} · ${m.availability || 'Flexible'}` }),
      el('div', { class: 'field' }, el('label', { text: 'Topic' }), el('input', { name: 'topic', value: m.topics, required: true })),
      el('div', { class: 'field' }, el('label', { text: 'Goal' }), el('textarea', { name: 'message', rows: 3, required: true, placeholder: 'What do you want to learn?' })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Send Request' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post('/mentorship/requests', {
          mentorId: m.userId,
          mentorName: m.mentorName || 'Mentor',
          ...Object.fromEntries(new FormData(form)),
        });
        toast('Request sent! Links unlock after approval.');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openAcceptPlaylistModal(req) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Approve — ${req.studentName || 'Student'}` }),
      el('p', { class: 'small muted', text: 'Attach the YouTube playlist link to unlock for this student.' }),
      el('div', { class: 'field' },
        el('label', { text: 'YouTube URL' }),
        el('input', { name: 'playlistUrl', type: 'url', value: 'https://www.youtube.com/watch?v=9SGDpanrc8U', required: true })
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Approve & Unlock' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post(`/mentorship/requests/${req.id}/accept`, Object.fromEntries(new FormData(form)));
        toast('Approved! Playlist unlocked.');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function paint() {
    clear(host);
    if (activeTab === 'MENTORS') {
      const q = query.trim().toLowerCase();
      const filtered = mentors.filter((m) => {
        const myReq = requests.find((r) => r.mentorId === m.userId && (!me?.userId || r.userId === me.userId));
        const isUnlocked = Boolean(myReq && myReq.status === 'ACCEPTED') || canApprove;
        if (accessFilter === 'LOCKED' && isUnlocked) return false;
        if (accessFilter === 'UNLOCKED' && !isUnlocked) return false;
        if (!q) return true;
        const plHay = (m.playlists || []).map((p) => `${p.title} ${(p.covered || []).join(' ')}`).join(' ');
        return `${m.topics} ${m.mentorName} ${m.department} ${m.bio || ''} ${m.availability || ''} ${plHay}`.toLowerCase().includes(q);
      });

      if (!filtered.length) {
        host.append(emptyState('No matching courses', 'Try clearing your search or filter.'));
        return;
      }

      host.append(el('div', { class: 'smart-grid-wide' }, filtered.map((m, mIdx) => {
        const myReq = requests.find((r) => r.mentorId === m.userId && (!me?.userId || r.userId === me.userId));
        const isUnlocked = Boolean(myReq && myReq.status === 'ACCEPTED') || canApprove;
        const isPending = Boolean(myReq && myReq.status === 'PENDING');
        const playlists = m.playlists || [];

        return el('article', { class: 'assoc-card', style: 'min-width:0;' },
          el('div', { class: 'cover-overlay-wrap' },
            mentorshipCover(m.topics, mIdx),
            el('div', { class: 'cover-badge-tl' },
              el('span', { class: 'cover-pill', text: m.availability || 'Flexible' })
            ),
            el('div', { class: 'cover-badge-tr' },
              el('span', {
                class: isUnlocked ? 'cover-pill emerald' : (isPending ? 'cover-pill warn' : 'cover-pill dark'),
                text: isUnlocked ? (canApprove ? 'Admin' : 'Unlocked') : (isPending ? 'Pending' : 'Locked'),
              })
            ),
            el('div', { class: 'cover-badge-br' },
              el('span', { class: 'cover-pill dark', text: `${playlists.length} Playlist${playlists.length === 1 ? '' : 's'}` })
            )
          ),
          el('div', { style: 'padding:15px 16px 16px;display:flex;flex-direction:column;gap:10px;flex:1;' },
            el('div', { style: 'display:grid;gap:3px;' },
              el('h3', { text: m.topics, style: 'font-size:17px;line-height:1.25;' }),
              el('p', { class: 'small', text: `${m.mentorName || 'Mentor'} · ${m.department || 'SEU'}`, style: 'font-weight:700;color:var(--primary);' }),
              m.bio ? el('p', { class: 'small muted line-clamp-2', text: m.bio }) : null
            ),
            // Clean single-column stacked playlist rows (NO cramped side-by-side mini thumbnails!)
            playlists.length ? el('div', { class: 'course-row-list' }, playlists.map((pl, idx) =>
              el('div', { class: 'course-row' },
                el('div', { style: 'display:flex;align-items:center;gap:10px;min-width:0;' },
                  el('span', { class: 'course-row-idx', text: String(idx + 1).padStart(2, '0') }),
                  el('div', { style: 'min-width:0;' },
                    el('strong', { class: 'small', style: 'display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;', text: pl.title }),
                    el('small', { class: 'muted', text: `${pl.duration || 'Playlist'}${isUnlocked ? '' : ' · Locked'}` })
                  )
                ),
                el('div', { style: 'display:flex;gap:6px;flex:none;' },
                  el('button', {
                    class: 'btn btn-outline btn-sm', type: 'button',
                    style: 'min-height:30px;padding:4px 10px;font-size:11.5px;',
                    text: 'Syllabus',
                    onClick: () => openSyllabusModal(m, pl, isUnlocked, isPending),
                  }),
                  isUnlocked && pl.url ? el('a', {
                    class: 'btn btn-sm', href: pl.url, target: '_blank', rel: 'noopener noreferrer',
                    style: 'min-height:30px;padding:4px 10px;font-size:11.5px;',
                    text: '▶ Watch',
                  }) : null
                )
              )
            )) : null,
            el('div', { class: 'card-action-bar' },
              isPending
                ? el('span', { class: 'pill warn', style: 'margin:0 auto;', text: 'Access Requested · Waiting Approval' })
                : isUnlocked && !canApprove
                  ? el('span', { class: 'pill', style: 'margin:0 auto;', text: 'Unlocked ✓ — Enjoy learning' })
                  : el('button', { class: 'btn btn-sm btn-grow', type: 'button', text: 'Request Access', onClick: () => openRequestModal(m) })
            )
          )
        );
      })));
    } else {
      if (!requests.length) {
        host.append(emptyState('No requests yet', 'Request a mentor to unlock course playlists.'));
        return;
      }
      host.append(el('div', { class: 'smart-grid' }, requests.map((r, idx) => {
        const vid = extractYtId(r.playlistUrl);
        const thumb = r.status === 'ACCEPTED' ? ytThumb(vid) : null;
        return el('article', { class: 'card', style: 'display:flex;flex-direction:column;gap:10px;' },
          el('div', { style: 'display:flex;justify-content:space-between;align-items:center;' },
            statusPill(r.status),
            el('span', { class: 'small muted', text: r.mentorName || 'Mentor' })
          ),
          el('h3', { text: r.topic }),
          el('p', { class: 'small muted', text: `${r.studentName || 'Student'}: ${r.message}` }),
          r.status === 'PENDING'
            ? (canApprove
                ? el('button', { class: 'btn btn-sm', type: 'button', text: 'Approve & Unlock', onClick: () => openAcceptPlaylistModal(r) })
                : el('span', { class: 'pill warn', text: 'Waiting Approval' }))
            : (r.playlistUrl ? el('a', {
                href: r.playlistUrl, target: '_blank', rel: 'noopener noreferrer',
                class: 'cover-overlay-wrap', style: 'border-radius:12px;height:142px;',
              },
                thumb ? el('img', { src: thumb, alt: r.topic }) : mentorshipCover(r.topic, idx),
                el('div', { class: 'cover-badge-br' }, el('span', { class: 'cover-pill emerald', text: '▶ Watch Playlist' }))
              ) : null)
        );
      })));
    }
  }

  async function load() {
    try {
      [mentors, requests] = await Promise.all([
        api.get('/mentors', { signal }).then((x) => x || []),
        api.get('/mentorship/requests', { signal }).then((x) => x || []).catch(() => []),
      ]);
      const rTab = tabs.querySelector('[data-t="REQUESTS"]');
      if (rTab) rTab.textContent = `Requests (${requests.length})`;
      paint();
    } catch (err) {
      host.append(emptyState('Could not load mentors', err.message));
    }
  }

  await load();
}
