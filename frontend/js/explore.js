// Explore Associations Page Controller (explore.html)
// Fixes duplicate banner on #<slug>: hides the global hero banner when an association detail view is open.
// Displays real association-scoped tabs & respects admin-controlled membership intake (open/closed).
import { api } from './api.js';
import { el, clear, statusPill, emptyState } from './dom.js';
import { icon, divisionCover, heroIllustration, eventCover, campaignCover } from './icons.js';
import { handleDemoRequest, isDemoAllowed, DIVISION_DISTRICTS } from './demo-data.js';
import { coverMedia, assocCoverUrl } from './media.js';
import { initTheme } from './theme.js';

initTheme();

const heroArtSlot = document.getElementById('hero-art');
if (heroArtSlot) heroArtSlot.append(heroIllustration());
const navIcons = { 'nav-home': 'home', 'nav-explore': 'compass', 'nav-events': 'calendar', 'nav-help': 'heart', 'nav-profile': 'user' };
for (const [id, ic] of Object.entries(navIcons)) {
  const link = document.getElementById(id);
  if (link) link.prepend(icon(ic));
}

const heroSection = document.getElementById('explore-hero');
const listSection = document.getElementById('explore-list-host').parentElement;
const listHost = document.getElementById('explore-list-host');
const detailHost = document.getElementById('explore-detail-host');
const searchInput = document.getElementById('explore-search');

let associations = [];
let events = [];
let campaigns = [];
let notices = [];
let activeFilter = 'ALL';

async function safeGet(path) {
  try { return (await api.get(path)) || []; }
  catch { return isDemoAllowed() ? (handleDemoRequest('GET', path) || []) : []; }
}

async function loadData() {
  const [assocsRes, evRes, cpRes, ntRes, settingsRes] = await Promise.all([
    safeGet('/public/associations'),
    safeGet('/public/events'),
    safeGet('/public/campaigns'),
    safeGet('/public/notices'),
    safeGet('/public/site-settings'),
  ]);
  associations = assocsRes || [];
  events = evRes || [];
  campaigns = cpRes || [];
  notices = ntRes || [];
  if (heroArtSlot) {
    clear(heroArtSlot);
    const imgUrl = settingsRes?.exploreHeroImageUrl || 'assets/ucn-explore-banner.jpg';
    const img = el('img', { src: imgUrl, alt: 'Southeast University campus community', loading: 'eager' });
    img.addEventListener('error', () => {
      clear(heroArtSlot);
      heroArtSlot.append(heroIllustration());
    });
    heroArtSlot.append(img);
  }
  renderFromHash();
}

function renderList() {
  heroSection?.classList.remove('hidden');
  listSection.classList.remove('hidden');
  detailHost.classList.add('hidden');
  clear(listHost);

  const q = searchInput.value.trim().toLowerCase();
  const filtered = associations.filter((a) => {
    const matchFilter = activeFilter === 'ALL' || a.status === activeFilter;
    const matchQuery = !q || a.name.toLowerCase().includes(q) || (a.description || '').toLowerCase().includes(q);
    return matchFilter && matchQuery;
  });

  if (!filtered.length) {
    listHost.append(emptyState('No matching associations', 'Try a different search or select "All (8)".'));
    return;
  }

  filtered.forEach((a) => {
    const idx = associations.findIndex((x) => x.slug === a.slug);
    const isOpen = a.status === 'ACTIVE' && a.membershipOpen !== false;
    const actions = a.status === 'ACTIVE' && isOpen
      ? el('div', { class: 'assoc-card-actions' },
          el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Explore', onClick: (e) => { e.stopPropagation(); location.hash = a.slug; } }),
          el('a', { class: 'btn btn-sm', href: `login.html?assoc=${a.slug}#register`, text: 'Join Now', onClick: (e) => e.stopPropagation() })
        )
      : el('div', { class: 'assoc-card-actions single' },
          el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: a.status === 'ACTIVE' ? 'Applications Closed' : 'View Details →', onClick: (e) => { e.stopPropagation(); location.hash = a.slug; } })
        );
    listHost.append(
      el('article', { class: 'assoc-card', style: 'cursor:pointer;', onClick: () => { location.hash = a.slug; } },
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

function renderDetail(a, idx) {
  // Hide the generic "Together, we build a stronger community." hero so there is NO duplicate banner!
  heroSection?.classList.add('hidden');
  listSection.classList.add('hidden');
  detailHost.classList.remove('hidden');
  clear(detailHost);

  let tab = 'Overview';
  const tabBody = el('div', { class: 'assoc-detail-body' });
  const districts = DIVISION_DISTRICTS[a.slug] || [];
  const isOpen = a.status === 'ACTIVE' && a.membershipOpen !== false;

  const shortKey = a.slug;
  const scopedEvents = events.filter((e) => {
    const v = String(e.venue || '').toLowerCase();
    return v.includes(shortKey) || v.includes('central');
  });

  function paintTab() {
    clear(tabBody);
    if (tab === 'Overview') {
      const goals = Array.isArray(a.goals) ? a.goals : [];
      const responsibilities = Array.isArray(a.responsibilities) ? a.responsibilities : [];
      const hasMV = Boolean(a.mission || a.vision);
      const cardTones = ['pastel-sage', 'pastel-sky', 'pastel-lavender', 'pastel-peach'];

      tabBody.append(
        el('div', { class: 'stack', style: 'gap:16px;' },
          el('div', {},
            el('h3', { text: `About ${a.name}` }),
            el('p', { class: 'small muted', text: a.description || 'Regional student community at Southeast University.', style: 'margin-top:5px;' })
          ),
          el('div', { class: 'assoc-stat-row', style: 'margin-top:0;' },
            statBox(String(districts.length), 'Districts'),
            statBox(a.status !== 'ACTIVE' ? 'Soon' : isOpen ? 'Open' : 'Closed', 'Membership Intake'),
            statBox(String(scopedEvents.length), 'Upcoming Events')
          ),
          hasMV ? el('div', { class: 'grid-2' },
            a.mission ? el('article', { class: 'card pastel-sage', style: 'border-color:transparent;' },
              el('small', { style: 'font-weight:800;text-transform:uppercase;letter-spacing:0.08em;opacity:0.8;', text: 'Our Mission' }),
              el('p', { class: 'small', text: a.mission, style: 'margin-top:6px;line-height:1.55;font-weight:600;' })
            ) : null,
            a.vision ? el('article', { class: 'card pastel-sky', style: 'border-color:transparent;' },
              el('small', { style: 'font-weight:800;text-transform:uppercase;letter-spacing:0.08em;opacity:0.8;', text: 'Our Vision' }),
              el('p', { class: 'small', text: a.vision, style: 'margin-top:6px;line-height:1.55;font-weight:600;' })
            ) : null
          ) : null,
          responsibilities.length ? el('div', {},
            el('h4', { text: 'What We Do', style: 'margin-bottom:10px;font-size:15px;' }),
            el('div', { class: 'grid-2' }, responsibilities.map((r, i) =>
              el('article', { class: `card ${cardTones[i % cardTones.length]}`, style: 'border-color:transparent;padding:13px 15px;' },
                el('strong', { text: r.title, style: 'display:block;font-size:14px;' }),
                el('small', { text: r.detail, style: 'display:block;margin-top:3px;opacity:0.88;' })
              )
            ))
          ) : null,
          goals.length ? el('div', {},
            el('h4', { text: 'Our Goals', style: 'margin-bottom:10px;font-size:15px;' }),
            el('div', { class: 'grid-2' }, goals.map((g, i) => {
              const goalText = typeof g === 'string' ? g : (g?.text || g?.title || '');
              const pillar = typeof g === 'object' ? (g?.pillar || '') : '';
              return el('div', { class: 'card', style: 'padding:12px 14px;display:flex;align-items:center;gap:10px;' },
                el('span', { class: 'pill', style: 'flex:none;', text: `0${i + 1}` }),
                el('span', { class: 'small', style: 'font-weight:700;flex:1;', text: goalText }),
                pillar ? el('span', { class: 'pill info', style: 'flex:none;font-size:10.5px;', text: pillar }) : null
              );
            }))
          ) : null,
          a.status === 'ACTIVE' && !isOpen
            ? el('div', { class: 'banner warn', style: 'margin:0;' },
                el('strong', { class: 'small', text: 'Applications paused: ' }),
                el('span', { class: 'small', text: `${a.name} intake is currently closed.` })
              )
            : el('div', { class: 'banner ok', style: 'margin:0;' },
                el('strong', { class: 'small', text: 'Members-only notices: ' }),
                el('span', { class: 'small', text: 'Internal division notices are visible only after sign-in.' })
              )
        )
      );
    } else if (tab === 'Districts') {
      tabBody.append(
        el('p', { class: 'small muted', text: `All ${districts.length} districts under ${a.name}. Dedicated district workspaces are upcoming.`, style: 'margin-bottom:14px;' }),
        el('div', { class: 'grid-4' },
          districts.map((dist) => el('article', { class: 'card', style: 'padding:14px;' },
            statusPill('ONBOARDING'),
            el('h3', { text: dist, style: 'margin-top:8px;font-size:15px;' }),
            el('p', { class: 'small muted', text: `${a.name} · Upcoming`, style: 'margin-top:2px;' })
          ))
        )
      );
    } else if (tab === 'Committee') {
      tabBody.append(el('p', { class: 'small muted', text: 'Loading executive committee...' }));
      Promise.all([
        safeGet(`/associations/${a.id}/committee/terms`),
        safeGet(`/associations/${a.id}/committee/members`),
      ]).then(([terms, members]) => {
        clear(tabBody);
        if (terms.length) {
          tabBody.append(el('div', { class: 'banner ok', style: 'margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;' },
            el('div', {}, el('strong', { text: terms[0].title }), el('div', { class: 'small', text: `Duration: ${terms[0].startsOn} to ${terms[0].endsOn}` })),
            statusPill(terms[0].status)
          ));
        }
        if (!members.length) {
          tabBody.append(emptyState('Executive committee onboarding', `President, Vice President & members for ${a.name} will be published after appointment.`));
        } else {
          tabBody.append(el('div', { class: 'grid-2' }, members.map((m) => {
            const p = String(m.position || '').toLowerCase();
            const cls = p.includes('vice') ? 'committee-card is-vp' : p.includes('president') ? 'committee-card is-president' : p.includes('secretary') ? 'committee-card is-gs' : 'committee-card';
            const waDigits = String(m.whatsapp || m.phone || '').replace(/\D/g, '');
            return el('article', { class: cls, style: 'flex-direction:column;align-items:flex-start;gap:10px;' },
              el('div', { style: 'display:flex;align-items:center;gap:12px;width:100%;min-width:0;' },
                el('div', { class: 'avatar', text: String(m.fullName || 'M').trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase() }),
                el('div', { style: 'min-width:0;' },
                  el('span', { class: 'pill', text: m.position }),
                  el('h3', { text: m.fullName, style: 'margin-top:4px;' }),
                  el('p', { class: 'small muted', text: m.department || '' })
                )
              ),
              el('div', { class: 'row-actions' },
                m.phone ? el('a', { class: 'btn btn-sm', href: `tel:${m.phone.replace(/[^\d+]/g, '')}`, text: 'Call' }) : null,
                waDigits ? el('a', { class: 'btn btn-outline btn-sm', href: `https://wa.me/${waDigits}`, target: '_blank', rel: 'noopener noreferrer', text: 'WhatsApp' }) : null,
                m.email ? el('a', { class: 'btn btn-outline btn-sm', href: `mailto:${m.email}`, text: 'Email' }) : null,
                m.facebookUrl ? el('a', { class: 'btn btn-outline btn-sm', href: m.facebookUrl, target: '_blank', rel: 'noopener noreferrer', text: 'Facebook' }) : null,
                m.linkedinUrl ? el('a', { class: 'btn btn-outline btn-sm', href: m.linkedinUrl, target: '_blank', rel: 'noopener noreferrer', text: 'LinkedIn' }) : null
              )
            );
          })));
        }
      });
    } else if (tab === 'Events') {
      if (!scopedEvents.length) {
        tabBody.append(emptyState('No upcoming events', `No open events listed for ${a.name} right now.`));
      } else {
        tabBody.append(el('div', { class: 'grid-3' }, scopedEvents.map((ev, i) => el('article', { class: 'card', style: 'padding:0;overflow:hidden;' },
          el('div', { style: 'height:120px;overflow:hidden;' }, coverMedia(ev.coverImageUrl, eventCover(i))),
          el('div', { style: 'padding:14px;' },
            statusPill(ev.status),
            el('h3', { text: ev.title, style: 'margin-top:8px;' }),
            el('p', { class: 'small muted', text: `${ev.venue} · ${new Date(ev.startsAt).toLocaleDateString()}` }),
            el('div', { class: 'card-foot' },
              el('span', { class: 'small muted', text: `${ev.registeredCount || 0} / ${ev.capacity} seats` }),
              el('a', { class: 'btn btn-sm', href: 'login.html', text: 'Sign in to register' })
            )
          )
        ))));
      }
    } else if (tab === 'Campaigns') {
      if (!campaigns.length) {
        tabBody.append(emptyState('No active campaigns', 'Check back for joint welfare drives.'));
      } else {
        tabBody.append(el('div', { class: 'grid-3' }, campaigns.map((cp, i) => el('article', { class: 'card', style: 'padding:0;overflow:hidden;' },
          el('div', { style: 'height:110px;overflow:hidden;' }, coverMedia(cp.coverImageUrl, campaignCover(i))),
          el('div', { style: 'padding:14px;' },
            el('span', { class: 'pill info', text: cp.scope }),
            el('h3', { text: cp.title, style: 'margin-top:8px;' }),
            el('p', { class: 'small muted', text: `${cp.category} · ${cp.raised || ''}` }),
            el('div', { style: 'height:7px;background:var(--line);border-radius:99px;overflow:hidden;margin-top:10px;' },
              el('div', { style: `height:100%;width:${cp.progress || 50}%;background:var(--primary);border-radius:99px;` })
            )
          )
        ))));
      }
    }
    detailHost.querySelectorAll('.assoc-tab').forEach((b) => b.classList.toggle('active', b.dataset.t === tab));
  }

  let joinAction;
  if (a.status !== 'ACTIVE') {
    joinAction = statusPill(a.status);
  } else if (isOpen) {
    joinAction = el('a', { class: 'btn btn-sm', href: `login.html?assoc=${a.slug}#register`, text: 'Join now' });
  } else {
    joinAction = el('span', { class: 'pill warn', text: 'Applications Closed by Admin' });
  }

  detailHost.append(
    el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: '← All associations', style: 'margin-bottom:14px;', onClick: () => { location.hash = ''; } }),
    el('article', { class: 'assoc-detail-card' },
      el('div', { class: 'assoc-detail-banner' }, coverMedia(assocCoverUrl(a), divisionCover(idx))),
      el('div', { class: 'assoc-detail-head' },
        el('div', { class: 'assoc-detail-brand' },
          el('div', { class: 'assoc-icon-box' }, icon('users')),
          el('div', {},
            el('h2', { text: a.name, style: 'font-size:22px;' }),
            el('p', { class: 'small muted', text: `Southeast University · ${districts.length} districts · ${a.status !== 'ACTIVE' ? 'Onboarding' : isOpen ? 'Applications Open' : 'Applications Closed'}` })
          )
        ),
        joinAction
      ),
      el('div', { class: 'assoc-detail-tabs' },
        ['Overview', 'Districts', 'Committee', 'Events', 'Campaigns'].map((t) =>
          el('button', {
            class: t === tab ? 'assoc-tab active' : 'assoc-tab',
            type: 'button', dataset: { t },
            text: t === 'Districts' ? `Districts (${districts.length})` : t,
            onClick: () => { tab = t; paintTab(); },
          })
        )
      ),
      tabBody
    )
  );
  paintTab();
}

function statBox(val, label) {
  return el('div', { class: 'assoc-stat-box' }, el('strong', { text: val }), el('span', { text: label }));
}

function renderFromHash() {
  const slug = (location.hash || '').slice(1).toLowerCase();
  const idx = associations.findIndex((a) => a.slug === slug);
  if (idx >= 0) renderDetail(associations[idx], idx);
  else renderList();
}

document.querySelectorAll('#explore-filters button').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.filter;
    document.querySelectorAll('#explore-filters button').forEach((b) => b.classList.toggle('active', b === btn));
    renderList();
  });
});

searchInput.addEventListener('input', renderList);
window.addEventListener('hashchange', renderFromHash);
window.addEventListener('storage', (e) => {
  if (e.key === 'ucn-demo-db-v3') loadData();
});

loadData();
