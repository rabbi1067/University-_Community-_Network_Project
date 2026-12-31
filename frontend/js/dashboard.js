// Single Shared Dashboard Shell Controller (dashboard.html)
// • Scope switcher dynamically updates BOTH the sidebar labels/scope pill AND the active page!
// • Live unread notification badge on sidebar & mobile menu!
// • Mobile/Tablet (<= 900px): native Android-style bottom nav + "More" sheet!
import { api } from './api.js';
import { el, clear, showToast, emptyState } from './dom.js';
import { icon } from './icons.js';
import {
  setMe, getMe, clearSession, hasPermission,
  getActiveAssociationId, getActiveScopeRaw, getActiveAssociationName, setActiveAssociationId,
} from './store.js';
import { isDemoActive } from './demo-data.js';
import { initTheme } from './theme.js';

initTheme();

const ROUTES = [
  { id: 'overview',      group: 'Workspace',      label: 'Dashboard',        ic: 'home',      perm: null,                  loader: () => import('./modules/overview.js') },
  { id: 'associations',  group: 'Workspace',      label: 'Associations',     ic: 'compass',   perm: null,                  loader: () => import('./modules/associations.js') },
  { id: 'activities',    group: 'Workspace',      label: 'Activities',       ic: 'calendar',  perm: null,                  loader: () => import('./modules/activities-hub.js') },
  { id: 'blog',          group: 'Workspace',      label: 'Blog & Memories',  ic: 'book',      perm: null,                  loader: () => import('./modules/blog.js') },
  { id: 'community',     group: 'Workspace',      label: 'Community Feed',   ic: 'heart',     perm: null,                  loader: () => import('./modules/community.js') },
  { id: 'support',       group: 'Workspace',      label: 'Welfare & Blood',  ic: 'drop',      perm: null,                  loader: () => import('./modules/support-hub.js') },
  { id: 'services',      group: 'Workspace',      label: 'Student Services', ic: 'briefcase', perm: null,                  loader: () => import('./modules/services-hub.js') },
  { id: 'alumni',        group: 'Workspace',      label: 'Alumni Network',   ic: 'award',     perm: null,                  loader: () => import('./modules/alumni.js') },
  { id: 'notices',       group: 'Personal',       label: 'Notices',          ic: 'bell',      perm: null,                  loader: () => import('./modules/notices.js') },
  { id: 'profile',       group: 'Personal',       label: 'My Profile',       ic: 'user',      perm: null,                  loader: () => import('./modules/profile.js') },

  // Administration (scoped dynamically when an association is selected!)
  { id: 'members',       group: 'Administration', label: 'Members',          ic: 'users',     perm: 'MEMBERS_READ',        scopedLabel: true, loader: () => import('./modules/members.js') },
  { id: 'committee',     group: 'Administration', label: 'Committee',        ic: 'award',     perm: 'COMMITTEE_MANAGE',    scopedLabel: true, loader: () => import('./modules/committee.js') },
  { id: 'verifications', group: 'Administration', label: 'Verifications',    ic: 'check',     perm: 'VERIFICATION_DECIDE', loader: () => import('./modules/verifications.js') },
  { id: 'users',         group: 'Administration', label: 'Users & Roles',    ic: 'shield',    perm: 'USER_MANAGE',         loader: () => import('./modules/users.js') },
  { id: 'finance',       group: 'Administration', label: 'Finance',          ic: 'book',      perm: 'FINANCE_MANAGE',      scopedLabel: true, loader: () => import('./modules/finance.js') },
  { id: 'audit',         group: 'Administration', label: 'Audit Logs',       ic: 'flag',      perm: 'AUDIT_READ',          scopedLabel: true, loader: () => import('./modules/audit.js') },

  // Direct deep links
  { id: 'events',        hidden: true, perm: null, loader: () => import('./modules/events.js') },
  { id: 'campaigns',     hidden: true, perm: null, loader: () => import('./modules/campaigns.js') },
  { id: 'notifications', hidden: true, perm: null, loader: () => import('./modules/notifications.js') },
  { id: 'blood',         hidden: true, perm: null, loader: () => import('./modules/blood.js') },
  { id: 'help',          hidden: true, perm: null, loader: () => import('./modules/help.js') },
  { id: 'volunteers',    hidden: true, perm: null, loader: () => import('./modules/volunteers.js') },
  { id: 'helpdesk',      hidden: true, perm: null, loader: () => import('./modules/helpdesk.js') },
  { id: 'career',        hidden: true, perm: null, loader: () => import('./modules/career.js') },
  { id: 'mentorship',    hidden: true, perm: null, loader: () => import('./modules/mentorship.js') },
  { id: 'research',      hidden: true, perm: null, loader: () => import('./modules/research.js') },
  { id: 'lost-found',    hidden: true, perm: null, loader: () => import('./modules/lost-found.js') },
  { id: 'housing',       hidden: true, perm: null, loader: () => import('./modules/housing.js') },
];

const sidebarNav = document.getElementById('sidebar-nav');
const topUserAvatar = document.getElementById('top-user-avatar');
const topUserName = document.getElementById('top-user-name');
const topUserEmail = document.getElementById('top-user-email');
const profileMenuWrap = document.getElementById('profile-menu-wrap');
const profileMenuBtn = document.getElementById('profile-menu-btn');
const profileDropdown = document.getElementById('profile-dropdown');
const outlet = document.getElementById('main-outlet');
const scopeSwitcher = document.getElementById('scope-switcher');
const roleBadge = document.getElementById('role-badge');

const mIcons = { 'dnav-home': 'home', 'dnav-assoc': 'compass', 'dnav-feed': 'heart', 'dnav-support': 'drop', 'dnav-more': 'briefcase' };
for (const [id, ic] of Object.entries(mIcons)) {
  const item = document.getElementById(id);
  if (item) item.prepend(icon(ic));
}

document.getElementById('dnav-more')?.addEventListener('click', openMobileMoreMenu);

let currentCleanup = null;
let currentAbort = null;
let unreadCount = 0;

function initials(name) {
  return String(name || 'U').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

function visibleRoutes() {
  return ROUTES.filter((r) => !r.hidden && (!r.perm || hasPermission(r.perm)));
}

function shortScopeLabel() {
  const raw = getActiveScopeRaw();
  if (!raw || raw === 'ALL') return null;
  const full = getActiveAssociationName();
  return full.replace(/\s*Association$/i, '');
}

async function refreshUnreadCount() {
  try {
    const list = (await api.get('/notifications')) || [];
    unreadCount = list.filter((n) => !n.readAt).length;
  } catch { unreadCount = 0; }
  const activeId = (location.hash || '#overview').slice(1).split('/')[0];
  renderSidebar(activeId);
}

function openMobileMoreMenu() {
  const dlg = document.getElementById('modal-host');
  const body = document.getElementById('modal-content');
  clear(body);
  const current = (location.hash || '#overview').slice(1).split('/')[0];
  const me = getMe();
  const scopeName = getActiveAssociationName();

  body.append(
    el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;' },
      el('div', { class: 'user-cell' },
        avatarNode(me),
        el('div', {},
          el('strong', { text: me?.displayName || 'Workspace' }),
          el('small', { text: `Scope: ${scopeName}` })
        )
      ),
      el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Close', onClick: () => dlg.close() })
    ),
    el('div', { class: 'mobile-menu-grid' },
      visibleRoutes().map((item) =>
        el('button', {
          class: item.id === current ? 'mobile-menu-item active' : 'mobile-menu-item',
          type: 'button',
          onClick: () => { dlg.close(); location.hash = item.id; },
        },
          icon(item.ic),
          el('span', { text: item.id === 'notifications' && unreadCount > 0 ? `${item.label} (${unreadCount})` : item.label })
        )
      )
    )
  );
  dlg.showModal();
}

function avatarNode(me) {
  if (me?.avatarUrl && (me.avatarUrl.startsWith('data:image/') || me.avatarUrl.startsWith('https://'))) {
    return el('div', { class: 'avatar has-photo' }, el('img', { class: 'avatar-img', src: me.avatarUrl, alt: me.displayName || 'Avatar' }));
  }
  return el('div', { class: 'avatar', text: initials(me?.displayName) });
}

function renderSidebar(activeId) {
  clear(sidebarNav);
  const scopeShort = shortScopeLabel();
  const me = getMe();
  const isStudentOnly = Boolean(me?.roles?.includes('STUDENT') && !hasPermission('MEMBERS_DECIDE') && !hasPermission('VERIFICATION_DECIDE'));
  const groups = new Map();
  for (const r of visibleRoutes()) {
    if (!groups.has(r.group)) groups.set(r.group, []);
    groups.get(r.group).push(r);
  }

  // Active Scope Indicator Pill right at top of sidebar!
  sidebarNav.append(
    el('div', {
      class: scopeShort ? 'banner ok' : 'banner',
      style: 'margin:0 0 12px;padding:8px 11px;border-radius:10px;font-size:12px;display:flex;justify-content:space-between;align-items:center;gap:6px;',
    },
      el('span', { text: scopeShort ? `${scopeShort} Assoc.` : 'All 8 Divisions', style: 'font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;' }),
      el('span', { class: 'pill', style: 'font-size:10px;padding:2px 7px;', text: scopeShort ? 'SCOPED' : 'CENTRAL' })
    )
  );

  for (const [groupName, items] of groups.entries()) {
    const groupHeader = groupName === 'Administration' && scopeShort
      ? `Administration · ${scopeShort}`
      : groupName;

    sidebarNav.append(
      el('div', { class: 'dash-nav-group' },
        el('div', { class: 'dash-nav-label', text: groupHeader }),
        items.map((item) => {
          const displayLabel = (isStudentOnly && item.id === 'associations') ? 'My Association' : item.label;
          const lockedByProfile = Boolean(getMe()?.profileRequired && item.id !== 'profile');
          return el('button', {
            class: item.id === activeId ? 'dash-link active' : 'dash-link',
            type: 'button',
            style: lockedByProfile ? 'opacity:0.52;' : '',
            title: lockedByProfile ? 'Complete Blood Group & Address first' : displayLabel,
            onClick: () => {
              if (lockedByProfile) {
                showToast('Please complete your Phone, Division, Blood Group & Present Address to unlock the workspace.', true);
                location.hash = 'profile';
                return;
              }
              location.hash = item.id;
            },
          },
            icon(item.ic),
            el('span', { text: displayLabel, style: 'flex:1;' }),
            lockedByProfile
              ? el('span', { class: 'pill warn', style: 'font-size:9.5px;padding:1px 6px;', text: 'Locked' })
              : (item.id === 'notifications' && unreadCount > 0
                  ? el('span', { class: 'pill danger', style: 'font-size:10px;padding:2px 7px;', text: String(unreadCount) })
                  : null)
          );
        })
      )
    );
  }

  const bottomIds = ['overview', 'associations', 'community', 'support'];
  document.querySelectorAll('.bottom-nav a').forEach((a) => {
    a.classList.toggle('active', a.getAttribute('href') === `#${activeId}`);
  });
  document.getElementById('dnav-more')?.classList.toggle('active', !bottomIds.includes(activeId));
}

function primaryAssocLabel(me) {
  const roles = me?.roles || [];
  if (roles.includes('SUPER_ADMIN')) return 'All 8 Divisions · Platform';
  if (roles.includes('CENTRAL_ADMIN')) return 'All 8 Divisions · Central';
  return me?.associations?.[0]?.name || 'No Association Yet';
}

function closeProfileMenu() {
  if (!profileDropdown || !profileMenuBtn) return;
  profileDropdown.classList.add('hidden');
  profileMenuBtn.setAttribute('aria-expanded', 'false');
}

async function doLogout() {
  closeProfileMenu();
  try { await api.post('/auth/logout'); } catch { /* ignore */ }
  clearSession();
  location.href = 'login.html';
}

function renderTopbarUser(me) {
  if (!me || !topUserAvatar || !profileDropdown) return;
  clear(topUserAvatar);
  topUserAvatar.append(avatarNode(me));
  if (topUserName) topUserName.textContent = me.displayName || 'Account';
  if (topUserEmail) topUserEmail.textContent = me.email || '';

  clear(profileDropdown);
  const roleLabel = (me.roles || ['STUDENT'])[0].replaceAll('_', ' ');
  const assocLabel = primaryAssocLabel(me);
  const roleCls = roleLabel.includes('SUPER') ? 'pill danger' : roleLabel.includes('CENTRAL') ? 'pill warn' : roleLabel.includes('ALUMNI') ? 'pill info' : 'pill';

  profileDropdown.append(
    el('div', { class: 'profile-dropdown-head' },
      avatarNode(me),
      el('div', { style: 'min-width:0;' },
        el('strong', { text: me.displayName || 'UCN Member' }),
        el('small', { text: me.email || '' })
      )
    ),
    el('div', { class: 'profile-dropdown-badges' },
      el('span', { class: roleCls, text: roleLabel }),
      el('span', { class: 'pill info', text: assocLabel })
    ),
    el('button', {
      class: 'profile-menu-item', type: 'button', role: 'menuitem',
      onClick: () => { closeProfileMenu(); location.hash = 'profile'; },
    }, icon('user'), el('span', { text: 'My Profile' })),
    el('button', {
      class: 'profile-menu-item', type: 'button', role: 'menuitem',
      onClick: () => { closeProfileMenu(); location.hash = 'notices'; },
    }, icon('bell'), el('span', { text: unreadCount > 0 ? `Notices (${unreadCount})` : 'Notices' })),
    el('div', { class: 'profile-menu-divider', role: 'separator' }),
    el('button', {
      class: 'profile-menu-item danger', type: 'button', role: 'menuitem',
      onClick: doLogout,
    }, icon('shield'), el('span', { text: 'Logout' }))
  );
}

profileMenuBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  const isOpen = !profileDropdown.classList.contains('hidden');
  if (isOpen) {
    closeProfileMenu();
  } else {
    renderTopbarUser(getMe());
    profileDropdown.classList.remove('hidden');
    profileMenuBtn.setAttribute('aria-expanded', 'true');
  }
});

document.addEventListener('click', (e) => {
  if (profileMenuWrap && !profileMenuWrap.contains(e.target)) closeProfileMenu();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeProfileMenu();
});

window.addEventListener('ucn-profile-updated', () => renderTopbarUser(getMe()));
window.addEventListener('ucn-notifications-updated', () => { refreshUnreadCount(); renderTopbarUser(getMe()); });

function renderScopeSwitcher() {
  clear(scopeSwitcher);
  const me = getMe();
  const list = me?.associations || [];
  const isGlobal = hasPermission('VERIFICATION_DECIDE') || hasPermission('USER_MANAGE');
  if (!isGlobal && list.length <= 1) {
    scopeSwitcher.classList.add('hidden');
    return;
  }
  scopeSwitcher.classList.remove('hidden');
  if (isGlobal) {
    scopeSwitcher.append(el('option', {
      value: 'ALL',
      selected: getActiveScopeRaw() === 'ALL',
      text: 'All Divisions (Central)',
    }));
  }
  for (const a of list) {
    scopeSwitcher.append(el('option', {
      value: a.id,
      selected: a.id === getActiveScopeRaw(),
      text: a.name,
    }));
  }
}

scopeSwitcher.addEventListener('change', () => {
  setActiveAssociationId(scopeSwitcher.value);
  const label = getActiveAssociationName();
  showToast(`Switched workspace to ${label}`);
  navigate();
});

async function navigate() {
  if (currentCleanup) { try { currentCleanup(); } catch { /* ignore */ } currentCleanup = null; }
  if (currentAbort) currentAbort.abort();
  currentAbort = new AbortController();

  const rawHash = (location.hash || '#overview').slice(1).split('/')[0];
  const meNow = getMe();

  // Mandatory 7-day Profile Enforcement Gate (Blood Group + Present Address)
  if (meNow?.profileRequired && rawHash !== 'profile') {
    showToast('Action required: complete your Phone, Division, Blood Group & Present Address to continue.', true);
    location.hash = 'profile';
    return;
  }

  const route = ROUTES.find((r) => r.id === rawHash);

  clear(outlet);
  if (!route) {
    renderSidebar('');
    outlet.append(emptyState('Page not found', 'This workspace route does not exist.'));
    return;
  }

  if (route.perm && !hasPermission(route.perm)) {
    renderSidebar('');
    outlet.append(emptyState('Access denied', `You do not have permission (${route.perm}).`));
    return;
  }

  renderSidebar(route.id);

  try {
    const mod = await route.loader();
    clear(outlet);
    const cleanup = await mod.mount(outlet, {
      api,
      me: getMe(),
      associationId: getActiveAssociationId(),
      associationName: getActiveAssociationName(),
      hasPermission,
      toast: showToast,
      signal: currentAbort.signal,
      navigate: (id) => { location.hash = id; },
    });
    // Pin gentle grace-period reminder banner at top of other pages AFTER module mount
    const meAfter = getMe();
    if (meAfter && meAfter.profileComplete === false && !meAfter.profileRequired && route.id !== 'profile') {
      const days = Number(meAfter.profileGraceDaysLeft ?? 7);
      outlet.prepend(el('div', { class: 'banner warn', 'data-profile-reminder': '1', style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;' },
        el('span', { class: 'small', text: `Profile reminder: Add your Phone, Division, Blood Group & Present Address within ${days} day${days === 1 ? '' : 's'} to keep full workspace access.` }),
        el('a', { class: 'btn btn-sm', href: '#profile', text: 'Complete Profile →' })
      ));
    }
    if (typeof cleanup === 'function') currentCleanup = cleanup;
    outlet.focus({ preventScroll: true });
  } catch (err) {
    clear(outlet);
    outlet.append(emptyState('Could not load section', err?.message || 'Unexpected error.'));
  }
}

async function boot() {
  try {
    const me = await api.get('/me');
    if (!me) { location.href = 'login.html'; return; }
    setMe(me);
    const roleLabel = (me.roles || []).map((r) => r.replaceAll('_', ' ')).join(', ') || 'Student';
    roleBadge.textContent = isDemoActive() ? `${roleLabel} · Demo` : roleLabel;
    renderTopbarUser(me);
    renderScopeSwitcher();
    window.addEventListener('hashchange', navigate);
    await refreshUnreadCount();
    navigate();
  } catch {
    location.href = 'login.html';
  }
}

boot();
