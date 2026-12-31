// Public Homepage Controller (index.html) — exact soft-pastel card & mobile app rhythm
import { api } from './api.js';
import { el, clear, statusPill } from './dom.js';
import { icon, divisionCover, heroIllustration, eventCover, campaignCover, careerCover } from './icons.js';
import { handleDemoRequest, isDemoAllowed } from './demo-data.js';
import { coverMedia, assocCoverUrl } from './media.js';
import { openCampaignDetailModal, openEventDetailModal } from './modules/activity-modals.js';
import { initTheme, initScrollReveal } from './theme.js';

initTheme();
initScrollReveal();

const heroSlot = document.getElementById('hero-art');
if (heroSlot) heroSlot.append(heroIllustration());
document.getElementById('search-icon')?.append(icon('search'));

const navIcons = { 'nav-home': 'home', 'nav-explore': 'compass', 'nav-events': 'calendar', 'nav-help': 'heart', 'nav-profile': 'user' };
for (const [id, ic] of Object.entries(navIcons)) {
  const link = document.getElementById(id);
  if (link) link.prepend(icon(ic));
}

// All 12 Student Services & Support tiles (top 6 shown by default on mobile with "See all 12")
const PASTEL_SERVICES = [
  ['pin',       'Associations', '',         'explore.html'],
  ['drop',      'Blood',        'rose',     '#blood'],
  ['heart',     'Help Center',  'peach',    '#blood'],
  ['calendar',  'Events',       'sky',      '#activities'],
  ['users',     'Volunteers',   '',         '#blood'],
  ['briefcase', 'Career',       'gold',     'login.html'],
  ['award',     'Mentorship',   'lavender', 'login.html'],
  ['book',      'Research',     'sky',      'login.html'],
  ['search',    'Lost & Found', 'gold',     'login.html'],
  ['home',      'Housing',      '',         'login.html'],
  ['users',     'Alumni',       'lavender', 'login.html'],
  ['bell',      'Notices',      'gold',     '#notices'],
];

function renderServices() {
  const host = document.getElementById('services-grid');
  clear(host);
  for (const [ic, label, tint, href] of PASTEL_SERVICES) {
    host.append(
      el('a', { class: tint ? `pastel-tile ${tint}` : 'pastel-tile', href },
        icon(ic),
        el('span', { text: label })
      )
    );
  }
}

const IS_LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(String(location.hostname || '').toLowerCase()) || location.protocol === 'file:';
const PUBLIC_CACHE_PREFIX = 'ucn-pub-v1:';
const PUBLIC_CACHE_TTL_MS = 60_000;

function readPublicCache(path) {
  try {
    const raw = sessionStorage.getItem(PUBLIC_CACHE_PREFIX + path);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || Date.now() - parsed.ts > PUBLIC_CACHE_TTL_MS) return null;
    return parsed.data;
  } catch { return null; }
}

function writePublicCache(path, data) {
  try { sessionStorage.setItem(PUBLIC_CACHE_PREFIX + path, JSON.stringify({ ts: Date.now(), data })); } catch { /* ignore */ }
}

async function fetchPublic(path) {
  try {
    const data = await api.get(path);
    writePublicCache(path, data);
    return data;
  } catch {
    return IS_LOCAL && isDemoAllowed() ? handleDemoRequest('GET', path) : [];
  }
}

function sortLatest(items, keys = ['createdAt', 'publishedAt', 'startsAt', 'eventDate', 'deadline']) {
  return [...(Array.isArray(items) ? items : [])].sort((a, b) => {
    const getMs = (obj) => {
      for (const k of keys) {
        if (obj?.[k]) {
          const t = Date.parse(obj[k]);
          if (!Number.isNaN(t)) return t;
        }
      }
      return 0;
    };
    return getMs(b) - getMs(a);
  });
}

function formatDateTime(raw) {
  if (!raw) return '';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return String(raw);
  return dt.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function renderEmptyCard(gridEl, title, subtitle = 'New updates will appear here as soon as they are published.') {
  clear(gridEl);
  gridEl.append(
    el('div', { class: 'card empty-state', style: 'grid-column:1 / -1;padding:34px 18px;text-align:center;' },
      el('strong', { style: 'display:block;font-size:15px;color:var(--ink);margin-bottom:4px;', text: title }),
      el('p', { class: 'small muted', style: 'margin:0;', text: subtitle })
    )
  );
}

function mountSeeMore(gridEl, items, drawCard, { limit = 3, emptyTitle = 'No data available yet', emptySubtitle = 'Check back soon for new updates.' } = {}) {
  const btnId = `${gridEl.id}-see-more`;
  let wrap = document.getElementById(btnId);
  if (!wrap) {
    wrap = el('div', { id: btnId, style: 'display:flex;justify-content:center;margin-top:16px;' });
    gridEl.parentElement?.insertBefore(wrap, gridEl.nextSibling);
  }
  clear(wrap);
  if (!items.length) {
    renderEmptyCard(gridEl, emptyTitle, emptySubtitle);
    return;
  }
  let expanded = false;
  function paint() {
    clear(gridEl);
    const slice = expanded ? items : items.slice(0, limit);
    slice.forEach((item, idx) => drawCard(item, idx));
    clear(wrap);
    if (items.length > limit) {
      wrap.append(
        el('button', {
          class: 'btn btn-outline btn-sm',
          type: 'button',
          text: expanded ? 'Show less ↑' : `See more (${items.length - limit} more) ↓`,
          onClick: () => { expanded = !expanded; paint(); },
        })
      );
    }
  }
  paint();
}

let allAssociations = [];

function renderAssociations(activeOnly = false) {
  const host = document.getElementById('associations-grid');
  clear(host);
  const items = activeOnly ? allAssociations.filter((a) => a.status === 'ACTIVE') : allAssociations;
  items.forEach((a, idx) => {
    const isOpen = a.status === 'ACTIVE' && a.membershipOpen !== false;
    const actions = a.status === 'ACTIVE' && isOpen
      ? el('div', { class: 'assoc-card-actions' },
          el('a', { class: 'btn btn-outline btn-sm', href: `explore.html#${a.slug}`, text: 'Explore', onClick: (e) => e.stopPropagation() }),
          el('a', { class: 'btn btn-sm', href: `login.html?assoc=${a.slug}#register`, text: 'Join Now', onClick: (e) => e.stopPropagation() })
        )
      : el('div', { class: 'assoc-card-actions single' },
          el('a', { class: 'btn btn-outline btn-sm', href: `explore.html#${a.slug}`, text: a.status === 'ACTIVE' ? 'Explore (Closed)' : 'View Details →', onClick: (e) => e.stopPropagation() })
        );
    host.append(
      el('article', {
        class: 'assoc-card',
        style: 'cursor:pointer;',
        onClick: () => { location.href = `explore.html#${a.slug}`; },
      },
        el('div', { class: 'assoc-cover' }, coverMedia(assocCoverUrl(a), divisionCover(idx))),
        el('div', { class: 'assoc-body' },
          el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;' },
            statusPill(a.status),
            a.status === 'ACTIVE' && a.membershipOpen === false ? el('span', { class: 'pill warn', text: 'CLOSED' }) : null
          ),
          el('h3', { text: a.name }),
          el('p', { class: 'small muted', text: a.description || 'Regional student community.' }),
          actions
        )
      )
    );
  });
}

function paintAllSections(payload) {
  const { associations, events, campaigns, notices, blood, careers, blog } = payload;

  allAssociations = Array.isArray(associations) ? associations : [];
  if (!allAssociations.length) {
    renderEmptyCard(document.getElementById('associations-grid'), 'No associations found', 'Official division associations will appear here.');
  } else {
    renderAssociations(document.getElementById('filter-active')?.classList.contains('active') || false);
  }

  const eventsHost = document.getElementById('events-grid');
  const countdownNodes = [];
  const allEvents = sortLatest(events || [], ['createdAt', 'startsAt']);
  mountSeeMore(eventsHost, allEvents, (ev, idx) => {
    const dt = new Date(ev.startsAt);
    const targetMs = dt.getTime();
    const day = ev.day || String(dt.getDate()).padStart(2, '0');
    const month = ev.month || dt.toLocaleString('en', { month: 'short' }).toUpperCase();
    const cap = Number(ev.capacity || 100);
    const reg = Number(ev.registeredCount || 0);
    const seatPct = cap > 0 ? Math.min(100, Math.round((reg / cap) * 100)) : 0;

    const dVal = el('strong', { text: '00' });
    const hVal = el('strong', { text: '00' });
    const mVal = el('strong', { text: '00' });
    const sVal = el('strong', { text: '00' });
    const timerGrid = el('div', { class: 'countdown-grid', 'aria-label': 'Remaining time' },
      el('div', { class: 'countdown-box' }, dVal, el('span', { text: 'Days' })),
      el('div', { class: 'countdown-box' }, hVal, el('span', { text: 'Hours' })),
      el('div', { class: 'countdown-box' }, mVal, el('span', { text: 'Mins' })),
      el('div', { class: 'countdown-box' }, sVal, el('span', { text: 'Secs' }))
    );
    const remainPill = el('span', { class: 'pill', text: 'Upcoming' });
    countdownNodes.push({ targetMs, dVal, hVal, mVal, sVal, timerGrid, remainPill });

    eventsHost.append(
      el('article', {
        class: 'event-live-card', style: 'cursor:pointer;',
        onClick: () => openEventDetailModal(ev, idx, { dialogId: 'public-modal', contentId: null, isPublic: true }),
      },
        el('div', { class: 'event-live-cover' },
          coverMedia(ev.coverImageUrl, eventCover(idx)),
          el('div', { class: 'event-date-chip' }, el('b', { text: day }), month)
        ),
        el('div', { class: 'event-live-body' },
          el('div', { class: 'event-live-head' },
            el('h3', { text: ev.title }),
            el('p', { text: ev.venue })
          ),
          timerGrid,
          el('div', { class: 'event-live-meta' },
            el('span', { text: `${reg} / ${cap} seats` }),
            el('span', { text: `${Math.max(0, cap - reg)} left` })
          ),
          el('div', { class: 'event-seat-bar' }, el('span', { style: `width:${seatPct}%` })),
          el('div', { class: 'event-live-foot' },
            remainPill,
            el('span', { class: 'link', text: 'Details · Register →' })
          )
        )
      )
    );
  }, { limit: 3, emptyTitle: 'No upcoming activities yet', emptySubtitle: 'New central and division events will appear here once published.' });

  function tickCountdowns() {
    const now = Date.now();
    for (const c of countdownNodes) {
      const diff = c.targetMs - now;
      if (Number.isNaN(c.targetMs)) continue;
      if (diff <= 0) {
        c.dVal.textContent = '00';
        c.hVal.textContent = '00';
        c.mVal.textContent = '00';
        c.sVal.textContent = '00';
        c.remainPill.className = 'pill warn';
        c.remainPill.textContent = diff > -86400000 ? 'Live Today' : 'Completed';
        continue;
      }
      const totalSec = Math.floor(diff / 1000);
      const days = Math.floor(totalSec / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      c.dVal.textContent = String(days).padStart(2, '0');
      c.hVal.textContent = String(hours).padStart(2, '0');
      c.mVal.textContent = String(mins).padStart(2, '0');
      c.sVal.textContent = String(secs).padStart(2, '0');
      c.remainPill.className = days <= 3 ? 'pill danger' : 'pill';
      c.remainPill.textContent = days === 0 ? 'Starts today' : `${days} day${days === 1 ? '' : 's'} remaining`;
    }
  }
  if (countdownNodes.length) {
    tickCountdowns();
    if (window.__ucnEventTimer) clearInterval(window.__ucnEventTimer);
    window.__ucnEventTimer = setInterval(tickCountdowns, 1000);
  }

  const campHost = document.getElementById('campaigns-grid');
  const allCampaigns = sortLatest(campaigns || [], ['createdAt', 'updatedAt']);
  mountSeeMore(campHost, allCampaigns, (c, idx) => {
    const pct = Number(c.progress || 0);
    campHost.append(
      el('article', {
        class: 'assoc-card', style: 'cursor:pointer;display:flex;flex-direction:column;',
        onClick: () => openCampaignDetailModal(c, idx, { dialogId: 'public-modal', contentId: null, isPublic: true }),
      },
        el('div', { class: 'assoc-cover', style: 'height:126px;' }, coverMedia(c.coverImageUrl, campaignCover(idx))),
        el('div', { class: 'assoc-body' },
          el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:6px;' },
            statusPill(c.scope || 'CENTRAL'),
            el('strong', { style: 'font-size:12.5px;color:var(--primary);', text: `${pct}%` })
          ),
          el('h3', { text: c.title, style: 'margin-top:8px;' }),
          c.serviceArea ? el('p', { class: 'small muted', text: `Area: ${c.serviceArea}` }) : null,
          el('div', { class: 'progress' }, el('span', { style: `width:${pct}%` })),
          el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:6px;' },
            el('span', { class: 'small muted', text: c.raised || `${pct}% target` }),
            el('span', { class: 'link', text: 'Details · Donate →' })
          )
        )
      )
    );
  }, { limit: 3, emptyTitle: 'No active campaigns yet', emptySubtitle: 'Welfare and relief campaigns will be displayed here once launched.' });

  const noticesHost = document.getElementById('notices-list');
  const allNotices = sortLatest(notices || [], ['publishedAt', 'createdAt', 'updatedAt']);
  mountSeeMore(noticesHost, allNotices, (n, idx) => {
    const dtLabel = formatDateTime(n.publishedAt || n.createdAt);
    noticesHost.append(
      el('article', { class: 'card', style: 'display:flex;flex-direction:column;gap:8px;' },
        el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;' },
          el('span', { class: `pill ${n.urgent ? 'danger' : ''}`, text: n.urgent ? 'URGENT' : 'OFFICIAL' }),
          el('span', { class: `bubble ${idx % 3 === 0 ? 'gold' : idx % 3 === 1 ? 'lavender' : 'sky'}`, style: 'width:32px;height:32px;' }, icon('bell'))
        ),
        el('h3', { text: n.title }),
        el('p', { class: 'small muted', style: 'flex:1;', text: n.body }),
        dtLabel ? el('small', { class: 'muted', style: 'font-size:11.5px;font-weight:700;padding-top:4px;border-top:1px solid var(--line);', text: `Published: ${dtLabel}` }) : null
      )
    );
  }, { limit: 3, emptyTitle: 'No official notices yet', emptySubtitle: 'University-wide official announcements will appear here.' });

  const bloodHost = document.getElementById('blood-list');
  const allBlood = Array.isArray(blood) ? blood : [];
  let bloodGroup = 'ALL';
  let bloodQuery = '';

  const bloodSection = document.getElementById('blood');
  if (bloodSection && !document.getElementById('public-blood-filters')) {
    const groups = ['ALL', 'O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
    const bar = el('div', { id: 'public-blood-filters', class: 'card', style: 'padding:11px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;' },
      el('input', {
        type: 'search',
        placeholder: 'Search blood group (e.g. O+), hospital, or division...',
        style: 'flex:1;min-width:210px;max-width:340px;padding:8px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg);',
        onInput: (e) => { bloodQuery = e.target.value; paintBlood(); },
      }),
      el('div', { class: 'row-actions', style: 'gap:6px;flex-wrap:wrap;' },
        groups.map((g) => el('button', {
          class: g === bloodGroup ? 'tab-btn active' : 'tab-btn',
          type: 'button', dataset: { bg: g },
          text: g === 'ALL' ? 'All' : g,
          style: 'padding:5px 11px;font-size:12px;',
          onClick: () => {
            bloodGroup = g;
            bar.querySelectorAll('[data-bg]').forEach((b) => b.classList.toggle('active', b.dataset.bg === bloodGroup));
            paintBlood();
          },
        }))
      )
    );
    bloodHost.parentElement?.insertBefore(bar, bloodHost);
  }

  function paintBlood() {
    const q = bloodQuery.trim().toLowerCase();
    const list = sortLatest(allBlood.filter((b) => {
      const okG = bloodGroup === 'ALL' || b.bloodGroup === bloodGroup;
      const okQ = !q || `${b.bloodGroup} ${b.hospital} ${b.coarseLocation || ''} ${b.associationName || ''}`.toLowerCase().includes(q);
      return okG && okQ;
    }), ['createdAt', 'neededBy']);
    mountSeeMore(bloodHost, list, (b) => {
      bloodHost.append(
        el('article', { class: 'card', style: 'display:flex;flex-direction:column;gap:8px;' },
          el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;' },
            el('span', { class: 'bubble rose', style: 'width:48px;height:40px;font-weight:800;font-size:15px;', text: b.bloodGroup }),
            statusPill(b.status)
          ),
          el('h3', { text: b.hospital }),
          el('p', { class: 'small muted', text: b.coarseLocation || 'Coordinator verified' }),
          el('div', { class: 'card-foot' },
            el('span', { class: 'pill info', text: b.associationName || 'All Divisions' }),
            el('a', { class: 'btn btn-sm', href: 'login.html', text: 'I can donate' })
          )
        )
      );
    }, { limit: 3, emptyTitle: 'No active blood calls right now', emptySubtitle: 'Verified urgent requests across all 8 divisions will appear here.' });
  }
  paintBlood();

  const careersHost = document.getElementById('careers-preview-grid');
  if (careersHost) {
    const allCareers = sortLatest((careers || []).filter((c) => c.isPublic !== false), ['createdAt', 'deadline']);
    mountSeeMore(careersHost, allCareers, (c) => {
      careersHost.append(
        el('a', { class: 'assoc-card', href: 'login.html', style: 'display:flex;flex-direction:column;' },
          el('div', { class: 'assoc-cover', style: 'height:142px;' }, coverMedia(c.coverImageUrl, careerCover(c.listingType, c.title, c.employer))),
          el('div', { class: 'assoc-body', style: 'flex:1;display:flex;flex-direction:column;gap:5px;' },
            el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;' },
              statusPill(c.listingType),
              el('span', { class: 'pill pastel-gold', text: c.location || 'Dhaka' })
            ),
            el('h3', { text: c.title, style: 'margin-top:4px;' }),
            el('p', { class: 'small muted', text: `${c.employer}${c.stipend ? ` · ${c.stipend}` : ''}` }),
            el('span', { class: 'link', style: 'margin-top:auto;padding-top:6px;', text: 'Sign in to apply →' })
          )
        )
      );
    }, { limit: 3, emptyTitle: 'No career or internship listings yet', emptySubtitle: 'Verified job and internship opportunities will appear here once posted.' });
  }

  const blogHost = document.getElementById('blog-preview-grid');
  if (blogHost) {
    clear(blogHost);
    const getImgs = (p) => (Array.isArray(p.images) && p.images.length ? p.images : (p.coverImageUrl ? [p.coverImageUrl] : []));
    const openBlogModal = (p, idx, startIdx = 0) => {
      const dlg = document.getElementById('public-modal');
      if (!dlg) { location.href = 'login.html'; return; }
      const imgs = getImgs(p);
      let cur = Math.max(0, Math.min(startIdx, Math.max(0, imgs.length - 1)));
      const art = p.category === 'CAMPAIGN' ? campaignCover(idx, 'CAMPAIGN') : p.category === 'PICNIC' ? divisionCover(idx) : eventCover(idx, p.category);

      function renderModal() {
        clear(dlg);
        const media = imgs.length
          ? el('div', { class: 'lightbox-stage', style: 'height:240px;border-radius:14px;' },
              el('img', { src: imgs[cur], alt: `${p.title} photo ${cur + 1}` }),
              imgs.length > 1 ? el('button', { class: 'lightbox-nav prev', type: 'button', 'aria-label': 'Previous photo', text: '‹', onClick: () => { cur = (cur - 1 + imgs.length) % imgs.length; renderModal(); } }) : null,
              imgs.length > 1 ? el('button', { class: 'lightbox-nav next', type: 'button', 'aria-label': 'Next photo', text: '›', onClick: () => { cur = (cur + 1) % imgs.length; renderModal(); } }) : null
            )
          : el('div', { style: 'height:175px;border-radius:14px;overflow:hidden;' }, coverMedia(null, art));

        const thumbs = imgs.length > 1
          ? el('div', { style: 'display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;' }, imgs.map((url, i) =>
              el('button', {
                type: 'button',
                style: `width:60px;height:44px;border-radius:8px;overflow:hidden;padding:0;flex:none;border:2px solid ${i === cur ? 'var(--primary)' : 'var(--line)'};`,
                onClick: () => { cur = i; renderModal(); },
              }, el('img', { src: url, alt: `Thumbnail ${i + 1}`, style: 'width:100%;height:100%;object-fit:cover;' }))
            ))
          : null;

        dlg.append(
          el('div', { class: 'stack' },
            media,
            thumbs,
            el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;' },
              el('span', { class: 'pill info', text: p.category }),
              el('span', { class: 'pill', text: p.associationName || 'Central Community' }),
              imgs.length > 1 ? el('span', { class: 'pill', text: `${cur + 1} / ${imgs.length} Photos` }) : null
            ),
            el('h3', { text: p.title, style: 'font-size:21px;' }),
            el('p', { class: 'small muted', text: `${p.eventDate || ''} · ${p.location || p.associationName || 'Southeast University'}` }),
            el('p', { class: 'small', style: 'line-height:1.6;', text: p.caption || '' }),
            el('div', { style: 'display:flex;gap:12px;align-items:center;font-size:12.5px;color:var(--muted);font-weight:700;' },
              el('span', { text: `${p.likeCount || 0} likes` }),
              el('span', { text: `${p.commentCount || 0} comments` })
            ),
            el('div', { class: 'row-actions', style: 'justify-content:flex-end;margin-top:6px;' },
              el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Close', onClick: () => dlg.close() }),
              el('a', { class: 'btn btn-sm', href: 'login.html', text: 'Sign in to like & comment →' })
            )
          )
        );
      }
      renderModal();
      dlg.showModal();
    };
    if (window.__ucnBlogTimers) { window.__ucnBlogTimers.forEach((t) => clearInterval(t)); }
    window.__ucnBlogTimers = [];
    const allBlog = sortLatest(blog || [], ['createdAt', 'eventDate']);
    mountSeeMore(blogHost, allBlog, (p, idx) => {
      const imgs = getImgs(p);
      const art = p.category === 'CAMPAIGN' ? campaignCover(idx, 'CAMPAIGN') : p.category === 'PICNIC' ? divisionCover(idx) : eventCover(idx, p.category);
      let currentIdx = 0;

      let cover;
      if (imgs.length > 0) {
        const slides = imgs.map((url, i) => {
          const img = el('img', {
            src: url,
            alt: `${p.title} photo ${i + 1}`,
            loading: i === 0 ? 'eager' : 'lazy',
            class: i === 0 ? 'is-active' : '',
          });
          img.addEventListener('error', () => { img.replaceWith(coverMedia(null, art)); }, { once: true });
          return img;
        });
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
          if (imgs.length <= 1) return;
          timer = setInterval(() => go(currentIdx + 1), 2800);
          window.__ucnBlogTimers.push(timer);
        }
        function resetTimer() {
          if (timer) clearInterval(timer);
          startTimer();
        }

        cover = el('div', {
          class: 'story-carousel',
          style: 'height:176px;',
          onMouseenter: () => { if (timer) { clearInterval(timer); timer = null; } },
          onMouseleave: () => { if (!timer) startTimer(); },
          onClick: (e) => { e.stopPropagation(); openBlogModal(p, idx, currentIdx); },
        },
          slides,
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
      } else {
        cover = el('div', { class: 'assoc-cover', style: 'height:176px;' }, coverMedia(null, art));
      }

      blogHost.append(
        el('article', {
          class: 'assoc-card',
          style: 'display:flex;flex-direction:column;cursor:pointer;',
          onClick: () => openBlogModal(p, idx, currentIdx),
        },
          cover,
          el('div', { class: 'assoc-body', style: 'flex:1;display:flex;flex-direction:column;gap:5px;' },
            el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;' },
              el('span', { class: 'pill info', text: p.category }),
              el('span', { class: 'pill', text: p.associationName || 'Central' }),
              imgs.length > 1 ? el('span', { class: 'pill', text: `${imgs.length} Photos` }) : null
            ),
            el('h3', { text: p.title, style: 'margin-top:4px;' }),
            el('p', { class: 'small muted', text: `${p.eventDate || ''} · ${p.location || p.associationName}` }),
            el('p', { class: 'small muted', text: String(p.caption || '').slice(0, 95) + (String(p.caption || '').length > 95 ? '…' : '') }),
            el('span', { class: 'link', style: 'margin-top:auto;padding-top:6px;', text: imgs.length > 1 ? `View album (${imgs.length}) →` : 'Read story →' })
          )
        )
      );
    }, { limit: 3, emptyTitle: 'No campus memories or blog stories yet', emptySubtitle: 'Photos and highlights from events, picnics, and drives will appear here.' });
  }
}

async function hydrate() {
  const paths = [
    ['associations', '/public/associations'],
    ['events', '/public/events'],
    ['campaigns', '/public/campaigns'],
    ['notices', '/public/notices'],
    ['blood', '/public/urgent-blood-calls'],
    ['careers', '/public/careers'],
    ['blog', '/public/blog'],
  ];

  // 1) Instant cache paint (<5ms on repeat visits) — zero demo data!
  const cached = {};
  let hasCache = false;
  for (const [k, p] of paths) {
    const hit = readPublicCache(p);
    if (hit !== null) { cached[k] = hit; hasCache = true; }
    else cached[k] = [];
  }
  paintAllSections(cached);

  // 2) Parallel live DB fetch (max(t) instead of sum(t) — up to 7× faster!)
  const results = await Promise.allSettled(paths.map(([, p]) => fetchPublic(p)));
  const fresh = {};
  paths.forEach(([k], i) => {
    fresh[k] = results[i].status === 'fulfilled' && Array.isArray(results[i].value) ? results[i].value : [];
  });
  paintAllSections(fresh);
  if (!hasCache) return;
}

function initLiveSearch() {
  const input = document.getElementById('live-search-input');
  const box = document.getElementById('live-search-results');
  const status = document.getElementById('search-status');
  let timer = null;

  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) { box.classList.add('hidden'); status.textContent = ''; return; }
    status.textContent = 'Searching...';
    timer = setTimeout(async () => {
      const res = await fetchPublic(`/public/search?q=${encodeURIComponent(q)}&limit=8`);
      const items = res?.results || [];
      clear(box);
      if (!items.length) {
        box.append(el('div', { class: 'search-item' }, el('span', { class: 'muted small', text: 'No matching results.' })));
      } else {
        for (const item of items) {
          box.append(el('a', { class: 'search-item', href: 'login.html' },
            el('span', {}, el('strong', { text: item.title }), el('br'), el('small', { class: 'muted', text: item.subtitle || '' })),
            statusPill(item.type)
          ));
        }
      }
      status.textContent = `${items.length} found`;
      box.classList.remove('hidden');
    }, 180);
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrap')) box.classList.add('hidden');
  });
}

document.getElementById('filter-all').addEventListener('click', (e) => {
  e.target.classList.add('active');
  document.getElementById('filter-active').classList.remove('active');
  renderAssociations(false);
});
document.getElementById('filter-active').addEventListener('click', (e) => {
  e.target.classList.add('active');
  document.getElementById('filter-all').classList.remove('active');
  renderAssociations(true);
});

renderServices();
initLiveSearch();
hydrate();

// Mobile "See all 12" toggle for Student Services
const servicesToggle = document.getElementById('services-toggle');
const servicesGrid = document.getElementById('services-grid');
if (servicesToggle && servicesGrid) {
  servicesToggle.addEventListener('click', () => {
    const collapsed = servicesGrid.classList.toggle('is-collapsed');
    servicesToggle.textContent = collapsed ? 'See all 12' : 'Show less';
  });
}

// Scroll-spy — highlights the exact active header link smoothly (including Associations & Blog at bottom!)
function initScrollSpy() {
  const sectionIds = ['services', 'associations', 'activities', 'campaigns', 'blood', 'notices', 'memories'];
  const spyLinks = [...document.querySelectorAll('[data-spy]')];
  if (!spyLinks.length) return;

  let clickLockUntil = 0;

  function setActive(id) {
    for (const link of spyLinks) {
      link.classList.toggle('active', link.dataset.spy === id);
    }
  }

  for (const link of spyLinks) {
    link.addEventListener('click', () => {
      clickLockUntil = Date.now() + 750;
      setActive(link.dataset.spy);
    });
  }

  function updateFromScroll() {
    if (Date.now() < clickLockUntil) return;
    if (window.scrollY < 200) {
      setActive('top');
      return;
    }
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 180;
    if (atBottom) {
      setActive('memories');
      return;
    }
    const triggerY = Math.max(280, Math.round(window.innerHeight * 0.42));
    let current = 'services';
    for (const id of sectionIds) {
      const elSec = document.getElementById(id);
      if (elSec && elSec.getBoundingClientRect().top <= triggerY) {
        current = id;
      }
    }
    setActive(current);
  }

  window.addEventListener('scroll', updateFromScroll, { passive: true });
  updateFromScroll();
}

initScrollSpy();
window.addEventListener('storage', (e) => {
  if (e.key === 'ucn-demo-db-v3') hydrate();
});
