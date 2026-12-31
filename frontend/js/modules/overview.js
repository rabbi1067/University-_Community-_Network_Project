// Role-Aware Dashboard Overview — Distinct coloring, association scope badges, and role-tailored layouts for ALL 6 roles!
import { el, clear, statusPill, dataTable } from '../dom.js';
import { icon } from '../icons.js';
import { isDemoActive } from '../demo-data.js';

function initials(name) {
  return String(name || 'U').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

function userAssociationName(me, fallback = 'No Association Yet') {
  return me?.associations?.[0]?.name || fallback;
}

export async function mount(container, { api, me, associationId, associationName, hasPermission, navigate, toast, signal }) {
  const roles = me?.roles || [];
  const isSuperAdmin = roles.includes('SUPER_ADMIN');
  const isCentralAdmin = !isSuperAdmin && (roles.includes('CENTRAL_ADMIN') || hasPermission('VERIFICATION_DECIDE') || hasPermission('USER_MANAGE'));
  const isGlobalAdmin = isSuperAdmin || isCentralAdmin;
  const isAssocAdmin = !isGlobalAdmin && hasPermission('MEMBERS_DECIDE');
  const isCommittee = !isGlobalAdmin && !isAssocAdmin && hasPermission('VOLUNTEER_MANAGE');
  const isAlumni = Boolean(roles.includes('ALUMNI') && !isGlobalAdmin && !isAssocAdmin);

  const topBanner = isDemoActive()
    ? el('div', { class: 'banner warn', style: 'margin-bottom:14px;', text: 'Demo Preview — Interactive simulation. Connect Spring Boot backend for live PostgreSQL persistence.' })
    : null;

  // When Super/Central Admin switches the top dropdown to a single division, show THAT division's scoped dashboard!
  if (isGlobalAdmin && associationId) {
    await renderAssocAdmin(container, { api, me, associationId, associationName, navigate, toast, signal, topBanner, isGlobalPreview: true });
  } else if (isSuperAdmin) {
    await renderGlobalAdmin(container, { api, me, navigate, toast, signal, topBanner, isSuper: true });
  } else if (isCentralAdmin) {
    await renderGlobalAdmin(container, { api, me, navigate, toast, signal, topBanner, isSuper: false });
  } else if (isAssocAdmin) {
    await renderAssocAdmin(container, { api, me, associationId, associationName, navigate, toast, signal, topBanner, isGlobalPreview: false });
  } else if (isCommittee) {
    await renderCommittee(container, { api, me, associationId, navigate, toast, signal, topBanner });
  } else if (isAlumni) {
    await renderAlumni(container, { api, me, navigate, signal, topBanner });
  } else {
    await renderStudent(container, { api, me, navigate, signal, topBanner });
  }
}

function heroBanner({ roleClass, eyebrow, chipText, title, subtitle }) {
  return el('div', { class: `welcome-box ${roleClass}` },
    el('div', { class: 'welcome-top-row' },
      el('div', {},
        el('small', { style: 'letter-spacing:0.12em;font-weight:800;opacity:0.88;', text: eyebrow }),
        el('h2', { text: title, style: 'margin-top:6px;color:#fff;' }),
        el('p', { text: subtitle })
      ),
      chipText ? el('span', { class: 'welcome-chip', text: chipText }) : null
    )
  );
}

async function renderGlobalAdmin(container, { api, me, navigate, toast, signal, topBanner, isSuper }) {
  let associations = [], verifs = [], audits = [], pendingAlumni = [], ledger = [], blogPosts = [];
  try {
    [associations, verifs, audits, pendingAlumni, ledger, blogPosts] = await Promise.all([
      api.get('/public/associations', { signal }).then((x) => x || []).catch(() => []),
      api.get('/admin/verifications?status=UNDER_REVIEW&page=0&size=6', { signal }).then((x) => x?.items || []).catch(() => []),
      api.get('/admin/audit-logs', { signal }).then((x) => x || []).catch(() => []),
      api.get('/admin/alumni/pending', { signal }).then((x) => x || []).catch(() => []),
      api.get('/finance/ledger', { signal }).then((x) => x || []).catch(() => []),
      api.get('/public/blog', { signal }).then((x) => x || []).catch(() => []),
    ]);
  } catch { /* ignore */ }

  const activeCount = associations.filter((a) => a.status === 'ACTIVE').length;
  const pendingFin = ledger.filter((f) => f.status === 'SUBMITTED').length;
  const verifHost = el('div', { class: 'stack', style: 'gap:9px;' });
  const verifBadge = el('span', { class: 'count-badge-amber', text: `${verifs.length} Pending` });
  const verifKpi = kpi('shield', 'peach', 'Pending Verifications', String(verifs.length), () => navigate('verifications'));

  function paintVerifs() {
    clear(verifHost);
    verifBadge.textContent = `${verifs.length} Pending`;
    verifBadge.className = verifs.length ? 'count-badge-amber' : 'count-badge-emerald';
    const kv = verifKpi.querySelector('strong');
    if (kv) kv.textContent = String(verifs.length);

    if (!verifs.length) {
      verifHost.append(el('div', { class: 'banner ok', style: 'margin:0;' },
        el('strong', { class: 'small', text: 'Queue clear. ' }),
        el('span', { class: 'small', text: 'No pending student verifications.' })
      ));
      return;
    }
    verifs.forEach((u) => {
      verifHost.append(el('div', { class: 'verif-row-card' },
        el('div', { class: 'user-cell', style: 'min-width:0;flex:1;' },
          el('div', { class: 'avatar peach', text: initials(u.displayName) }),
          el('div', { style: 'min-width:0;' },
            el('strong', { text: u.displayName || 'Applicant' }),
            el('small', { text: `${u.studentNumber || 'No ID'} · ${u.email || ''}`, style: 'word-break:break-all;' }),
            u.associationName ? el('div', { style: 'margin-top:4px;' }, el('span', { class: 'pill info', text: u.associationName })) : null
          )
        ),
        el('div', { class: 'row-actions' },
          el('button', { class: 'btn btn-sm', type: 'button', text: 'Accept ✓', onClick: async () => {
            try {
              await api.post(`/admin/verifications/${u.userId}/approve`, { reason: 'Approved' });
              verifs = verifs.filter((x) => x.userId !== u.userId);
              toast(`${u.displayName} verified`); paintVerifs();
            } catch (e) { toast(e.message, true); }
          }}),
          el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Reject', onClick: async () => {
            try {
              await api.post(`/admin/verifications/${u.userId}/reject`, { reason: 'Needs ID proof' });
              verifs = verifs.filter((x) => x.userId !== u.userId);
              toast(`${u.displayName} rejected`); paintVerifs();
            } catch (e) { toast(e.message, true); }
          }})
        )
      ));
    });
  }
  paintVerifs();

  const assocRows = associations.map((a) => el('tr', {},
    el('td', {}, el('strong', { text: a.name })),
    el('td', {}, statusPill(a.status)),
    el('td', {}, el('button', { class: 'link', type: 'button', text: 'Manage →', onClick: () => navigate('associations') }))
  ));

  container.append(...[
    topBanner,
    heroBanner({
      roleClass: isSuper ? 'role-super' : 'role-central',
      eyebrow: isSuper ? 'SUPER ADMIN · PLATFORM GOVERNANCE' : 'CENTRAL ADMIN · UNIVERSITY OPERATIONS',
      chipText: isSuper ? 'Full Control · All 8 Divisions' : 'All 8 Divisions · Central Scope',
      title: `Welcome, ${me?.displayName || 'Admin'}`,
      subtitle: isSuper
        ? 'Manage Central Admins, division admins, all users, blog moderation, finance approvals, and platform audit logs.'
        : 'Coordinate university-wide verifications, events, blog moderation, alumni promotions, notices, and finance reviews.',
    }),
    el('div', { class: 'kpi-grid' },
      verifKpi,
      kpi('compass', 'sage', 'Active Divisions', `${activeCount} / ${associations.length || 8}`, () => navigate('associations')),
      kpi('award', 'lavender', 'Alumni Requests', String(pendingAlumni.length), () => navigate('alumni')),
      isSuper
        ? kpi('book', 'gold', 'Finance Queue', String(pendingFin), () => navigate('finance'))
        : kpi('book', 'sky', 'Blog Stories', String(blogPosts.length), () => navigate('blog'))
    ),
    el('div', { class: 'overview-grid' },
      el('div', { class: 'stack' },
        el('div', { class: 'card accent-top-amber' },
          el('div', { class: 'section-head', style: 'margin-bottom:12px;' },
            el('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' },
              el('h3', { text: 'Pending Student Approvals' }),
              verifBadge
            ),
            el('button', { class: 'link', type: 'button', text: 'Full queue →', onClick: () => navigate('verifications') })
          ),
          verifHost
        ),
        el('div', { class: 'card accent-top-blue' },
          el('div', { class: 'section-head', style: 'margin-bottom:12px;' },
            el('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' },
              el('h3', { text: 'Recent Audit Activity' }),
              el('span', { class: 'count-badge-sky', text: 'LIVE' })
            ),
            el('button', { class: 'link', type: 'button', text: 'View all →', onClick: () => navigate('audit') })
          ),
          dataTable(['Action', 'Resource', 'Reason', 'Time'],
            audits.slice(0, 5).map((l) => el('tr', {},
              el('td', {}, el('span', { class: 'pill info', text: l.action })),
              el('td', { text: l.resourceType }),
              el('td', { class: 'small muted', text: l.reason || '—' }),
              el('td', { class: 'small muted', text: new Date(l.occurredAt).toLocaleString() })
            ))
          )
        )
      ),
      el('div', { class: 'stack' },
        el('div', { class: 'card accent-top-emerald' },
          el('div', { class: 'section-head', style: 'margin-bottom:12px;' },
            el('h3', { text: 'Eight Divisions Status' }),
            el('button', { class: 'link', type: 'button', text: 'Manage →', onClick: () => navigate('associations') })
          ),
          dataTable(['Association', 'Status', ''], assocRows)
        ),
        el('div', { class: 'card accent-top-violet' },
          el('h3', { text: isSuper ? 'Super Admin Actions' : 'Central Operations', style: 'margin-bottom:10px;' }),
          el('div', { class: 'stack', style: 'gap:8px;' },
            isSuper ? quickRow('shield', 'Manage Central & Division Admins', 'users', navigate) : quickRow('users', 'Manage Students & Roles', 'users', navigate),
            quickRow('book', 'Moderate All Blog & Memories', 'blog', navigate),
            quickRow('award', 'Review Alumni Promotions', 'alumni', navigate),
            quickRow('bell', 'Central Notices & Broadcasts', 'notices', navigate),
            quickRow('book', 'Finance Approval Queue', 'finance', navigate)
          )
        )
      )
    ),
  ].filter(Boolean));
}

async function renderAssocAdmin(container, { api, me, associationId, associationName, navigate, toast, signal, topBanner, isGlobalPreview }) {
  const scopedAssocName = associationName || userAssociationName(me, 'Association Workspace');
  let members = [], events = [], blood = [], committee = [];
  try {
    [members, events, blood, committee] = await Promise.all([
      api.get(`/associations/${associationId}/members?page=0&size=30`, { signal }).then((x) => x?.items || []).catch(() => []),
      api.get('/public/events', { signal }).then((x) => x || []).catch(() => []),
      api.get('/blood-requests/active', { signal }).then((x) => x || []).catch(() => []),
      api.get(`/associations/${associationId}/committee/members`, { signal }).then((x) => x || []).catch(() => []),
    ]);
  } catch { /* ignore */ }

  let pending = members.filter((m) => m.status === 'PENDING');
  const active = members.filter((m) => m.status === 'APPROVED');
  const divisionEvents = events.filter((ev) => !ev.associationId || ev.associationId === associationId);
  const pendingHost = el('div', { class: 'stack', style: 'gap:9px;' });
  const pendingBadge = el('span', { class: pending.length ? 'count-badge-amber' : 'count-badge-emerald', text: `${pending.length} Pending` });
  const pendingKpi = kpi('check', 'peach', 'Pending Requests', String(pending.length), () => navigate('members'));

  function paintPending() {
    clear(pendingHost);
    pendingBadge.textContent = `${pending.length} Pending`;
    pendingBadge.className = pending.length ? 'count-badge-amber' : 'count-badge-emerald';
    const kv = pendingKpi.querySelector('strong');
    if (kv) kv.textContent = String(pending.length);

    if (!pending.length) {
      pendingHost.append(el('div', { class: 'banner ok', style: 'margin:0;' },
        el('span', { class: 'small', text: `All ${scopedAssocName} membership applications are reviewed.` })
      ));
      return;
    }
    pending.forEach((m) => {
      pendingHost.append(el('div', { class: 'verif-row-card' },
        el('div', { class: 'user-cell', style: 'min-width:0;flex:1;' },
          el('div', { class: 'avatar peach', text: initials(m.displayName) }),
          el('div', { style: 'min-width:0;' },
            el('strong', { text: m.displayName || m.userId }),
            el('small', { text: `${m.district || scopedAssocName}${m.email ? ` · ${m.email}` : ''}`, style: 'word-break:break-all;' })
          )
        ),
        el('div', { class: 'row-actions' },
          el('button', { class: 'btn btn-sm', type: 'button', text: 'Approve ✓', onClick: async () => {
            try {
              await api.post(`/memberships/${m.id}/approve`, { reason: 'Approved' });
              pending = pending.filter((x) => x.id !== m.id);
              toast(`${m.displayName || 'Member'} approved`); paintPending();
            } catch (e) { toast(e.message, true); }
          }}),
          el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Details', onClick: () => navigate('members') })
        )
      ));
    });
  }
  paintPending();

  container.append(...[
    topBanner,
    heroBanner({
      roleClass: 'role-assoc',
      eyebrow: isGlobalPreview ? 'DIVISION SCOPED VIEW' : 'ASSOCIATION ADMIN WORKSPACE',
      chipText: scopedAssocName,
      title: scopedAssocName,
      subtitle: `Signed in as ${me?.displayName} · Manage ONLY ${scopedAssocName} members, intake window, committee roster, events & finance.`,
    }),
    el('div', { class: 'kpi-grid' },
      kpi('users', 'sage', 'Active Members', String(active.length), () => navigate('members')),
      pendingKpi,
      kpi('award', 'lavender', 'Committee Roster', String(committee.length), () => navigate('committee')),
      kpi('drop', 'rose', 'Active Blood Calls', String(blood.length), () => navigate('support'))
    ),
    el('div', { class: 'overview-grid' },
      el('div', { class: 'stack' },
        el('div', { class: 'card accent-top-amber' },
          el('div', { class: 'section-head', style: 'margin-bottom:10px;' },
            el('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' },
              el('h3', { text: `${scopedAssocName} Applications` }),
              pendingBadge
            ),
            el('button', { class: 'link', type: 'button', text: 'Full queue →', onClick: () => navigate('members') })
          ),
          pendingHost
        ),
        el('div', { class: 'card accent-top-emerald' },
          el('div', { class: 'section-head', style: 'margin-bottom:10px;' },
            el('h3', { text: 'Division Events' }),
            el('button', { class: 'link', type: 'button', text: 'Manage →', onClick: () => navigate('activities') })
          ),
          el('div', { class: 'stack' }, (divisionEvents.length ? divisionEvents : events).slice(0, 3).map((ev) => {
            const dt = new Date(ev.startsAt);
            return el('button', {
              class: 'event-card', type: 'button',
              onClick: () => navigate('activities'),
            },
              el('div', { class: 'date-box' }, el('b', { text: ev.day || String(dt.getDate()).padStart(2, '0') }), ev.month || dt.toLocaleString('en', { month: 'short' }).toUpperCase()),
              el('div', { style: 'min-width:0;flex:1;' },
                el('strong', { text: ev.title, style: 'display:block;' }),
                el('p', { class: 'small muted', text: `${ev.venue} · ${ev.registeredCount || 0}/${ev.capacity} registered` })
              ),
              el('span', { class: 'link small', text: 'Open →', style: 'flex:none;' })
            );
          }))
        )
      ),
      el('div', { class: 'stack' },
        el('div', { class: 'card accent-top-violet' },
          el('h3', { text: `${scopedAssocName} Actions`, style: 'margin-bottom:10px;' }),
          el('div', { class: 'stack', style: 'gap:8px;' },
            quickRow('compass', 'Toggle Intake Open / Closed', 'associations', navigate),
            quickRow('users', 'Members & Scoped Roles', 'members', navigate),
            quickRow('award', 'Update Committee Roster', 'committee', navigate),
            quickRow('book', 'Division Finance Ledger', 'finance', navigate)
          )
        ),
        el('div', { class: 'card accent-top-blue' },
          el('h3', { text: 'Executive Leaders', style: 'margin-bottom:10px;' }),
          el('div', { class: 'stack', style: 'gap:8px;' }, committee.slice(0, 4).map((c) =>
            el('div', { class: 'user-cell' },
              el('div', { class: 'avatar soft', text: initials(c.fullName) }),
              el('div', {}, el('strong', { text: c.fullName }), el('small', { text: c.position }))
            )
          ))
        )
      )
    ),
  ].filter(Boolean));
}

async function renderCommittee(container, { api, me, associationId, navigate, toast, signal, topBanner }) {
  const assocObj = me?.associations?.[0];
  const assocName = assocObj?.name || 'Southeast University';
  const myAssocId = associationId || assocObj?.id || null;

  let tasks = [], events = [], campaigns = [], blood = [], notices = [], ledger = [];
  try {
    [tasks, events, campaigns, blood, notices, ledger] = await Promise.all([
      api.get('/volunteer-tasks', { signal }).then((x) => x || []).catch(() => []),
      api.get('/public/events', { signal }).then((x) => x || []).catch(() => []),
      api.get('/public/campaigns', { signal }).then((x) => x || []).catch(() => []),
      api.get('/blood-requests/active', { signal }).then((x) => x || []).catch(() => []),
      api.get('/public/notices', { signal }).then((x) => x || []).catch(() => []),
      api.get(`/finance/ledger${myAssocId ? `?associationId=${myAssocId}` : ''}`, { signal }).then((x) => x || []).catch(() => []),
    ]);
  } catch { /* ignore */ }

  const taskHost = el('div', { class: 'stack', style: 'gap:9px;' });
  const donutHost = el('div', { class: 'donut-wrap' });
  const taskKpi = kpi('users', 'sky', 'Active Tasks', String(tasks.filter((t) => t.status !== 'DONE').length));

  function paintTasks() {
    clear(taskHost);
    const activeCount = tasks.filter((t) => t.status !== 'DONE').length;
    const doneCount = tasks.filter((t) => t.status === 'DONE').length;
    const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
    const kVal = taskKpi.querySelector('strong');
    if (kVal) kVal.textContent = String(activeCount);

    clear(donutHost);
    donutHost.append(
      donutChart(pct, '#0d9488'),
      el('div', { class: 'donut-legend' },
        el('div', {}, el('span', { class: 'donut-dot', style: 'background:#0d9488;' }), el('strong', { text: `${doneCount} ` }), 'Tasks Completed'),
        el('div', {}, el('span', { class: 'donut-dot', style: 'background:#2e7bb4;' }), el('strong', { text: `${activeCount} ` }), 'In Progress / Open'),
        el('div', {}, el('span', { class: 'donut-dot', style: 'background:#d94862;' }), el('strong', { text: `${blood.length} ` }), 'Urgent Blood Calls')
      )
    );

    if (!tasks.length) {
      taskHost.append(el('p', { class: 'small muted', text: 'All committee tasks are done.' }));
      return;
    }

    tasks.forEach((t) => {
      const actionBtn = t.status === 'ASSIGNED' || t.status === 'OPEN'
        ? el('button', {
            class: 'btn btn-sm', type: 'button', text: 'Accept',
            onClick: async () => {
              try {
                await api.post(`/volunteer-tasks/${t.id}/accept`, {});
                t.status = 'ACCEPTED';
                toast?.(`Accepted: ${t.title}`);
                paintTasks();
              } catch (e) { toast?.(e.message, true); }
            },
          })
        : t.status === 'ACCEPTED'
          ? el('button', {
              class: 'btn btn-outline btn-sm', type: 'button', text: 'Mark Done ✓',
              onClick: async () => {
                try {
                  await api.post(`/volunteer-tasks/${t.id}/complete`, {});
                  t.status = 'DONE';
                  toast?.(`Completed: ${t.title}`);
                  paintTasks();
                } catch (e) { toast?.(e.message, true); }
              },
            })
          : statusPill(t.status);

      taskHost.append(el('div', { class: 'donor-contact-card', style: 'align-items:center;' },
        el('div', { style: 'min-width:0;flex:1;' },
          el('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:3px;' },
            statusPill(t.status),
            el('span', { class: 'pill info', text: `${t.hours || 2} hrs` })
          ),
          el('strong', { text: t.title })
        ),
        actionBtn
      ));
    });
  }
  paintTasks();

  const approvedIn = ledger.filter((f) => (f.kind === 'DONATION' || f.kind === 'SPONSORSHIP') && f.status === 'APPROVED').reduce((s, f) => s + Number(f.amount || 0), 0);
  const pendingFin = ledger.filter((f) => f.status === 'SUBMITTED').length;

  container.append(...[
    topBanner,
    heroBanner({
      roleClass: 'role-committee',
      eyebrow: 'COMMITTEE MEMBER WORKSPACE',
      chipText: assocName,
      title: `Welcome, ${me?.displayName}`,
      subtitle: `Coordinate events, volunteer shifts, blood calls, notices & finance submissions for ${assocName}.`,
    }),
    el('div', { class: 'kpi-grid' },
      kpi('compass', 'sage', 'My Association', assocName.split(' ')[0], () => navigate('associations')),
      taskKpi,
      kpi('calendar', 'peach', 'Upcoming Events', String(events.length), () => navigate('activities')),
      kpi('drop', 'rose', 'Active Blood Calls', String(blood.length), () => navigate('support'))
    ),
    el('div', { class: 'overview-grid' },
      el('div', { class: 'stack' },
        el('div', { class: 'card accent-top-blue' },
          el('div', { class: 'section-head', style: 'margin-bottom:12px;' },
            el('h3', { text: 'Assigned Volunteer & Committee Tasks' }),
            el('button', { class: 'link', type: 'button', text: 'Volunteer Hub →', onClick: () => navigate('support') })
          ),
          taskHost
        ),
        el('div', { class: 'card accent-top-emerald' },
          el('div', { class: 'section-head', style: 'margin-bottom:12px;' },
            el('h3', { text: 'Upcoming Events & Occupancy' }),
            el('button', { class: 'link', type: 'button', text: 'Manage →', onClick: () => navigate('activities') })
          ),
          el('div', { class: 'stack', style: 'gap:10px;' }, events.slice(0, 3).map((ev, i) => {
            const dt = new Date(ev.startsAt);
            const pct = ev.capacity ? Math.min(100, Math.round(((ev.registeredCount || 0) / ev.capacity) * 100)) : 0;
            const color = i === 0 ? '#176b56' : i === 1 ? '#2e7bb4' : '#7b61c9';
            return el('button', {
              class: 'event-card', type: 'button', style: 'flex-direction:column;align-items:stretch;gap:8px;',
              onClick: () => navigate('activities'),
            },
              el('div', { style: 'display:flex;align-items:center;gap:12px;' },
                el('div', { class: 'date-box' }, el('b', { text: ev.day || String(dt.getDate()).padStart(2, '0') }), ev.month || dt.toLocaleString('en', { month: 'short' }).toUpperCase()),
                el('div', { style: 'min-width:0;flex:1;' },
                  el('strong', { text: ev.title, style: 'display:block;' }),
                  el('p', { class: 'small muted', text: `${ev.venue} · ${ev.registeredCount || 0}/${ev.capacity} seats` })
                ),
                el('span', { class: 'pill info', text: `${pct}%` })
              ),
              el('div', { class: 'chart-bar-track' }, el('div', { class: 'chart-bar-fill', style: `width:${pct}%;background:${color};` }))
            );
          }))
        ),
        el('div', { class: 'card accent-top-amber' },
          el('h3', { text: 'Active Campaigns', style: 'margin-bottom:12px;' }),
          el('div', { class: 'stack', style: 'gap:10px;' }, campaigns.slice(0, 3).map((c) => el('div', {},
            el('div', { style: 'display:flex;justify-content:space-between;' },
              el('strong', { class: 'small', text: c.title }),
              el('span', { class: 'small muted', text: `${c.progress || 50}%` })
            ),
            el('div', { class: 'progress' }, el('span', { style: `width:${c.progress || 50}%` })),
            el('small', { class: 'muted', text: c.raised || c.category })
          )))
        )
      ),
      el('div', { class: 'stack' },
        el('div', { class: 'card accent-top-emerald' },
          el('h3', { text: 'Task Completion & Pulse', style: 'margin-bottom:12px;' }),
          donutHost
        ),
        el('div', { class: 'card pastel-sage', style: 'border-color:transparent;display:grid;gap:6px;' },
          el('small', { style: 'font-weight:800;text-transform:uppercase;letter-spacing:0.06em;opacity:0.8;', text: `${assocName} Finance` }),
          el('div', { style: 'font-family:var(--font-display);font-size:26px;font-weight:700;', text: `৳${approvedIn.toLocaleString()}` }),
          el('small', { style: 'opacity:0.85;', text: `Approved income · ${pendingFin} pending review` }),
          el('button', { class: 'btn btn-sm', type: 'button', style: 'margin-top:6px;width:100%;justify-content:center;', text: 'Submit Donation / Expense →', onClick: () => navigate('finance') })
        ),
        el('div', { class: 'card accent-top-violet' },
          el('h3', { text: 'Quick Actions', style: 'margin-bottom:10px;' }),
          el('div', { class: 'stack', style: 'gap:8px;' },
            quickRow('calendar', 'Events & Campaigns', 'activities', navigate),
            quickRow('drop', 'Blood & Help Center', 'support', navigate),
            quickRow('book', 'Finance Submissions', 'finance', navigate),
            quickRow('heart', 'Community Feed', 'community', navigate),
            quickRow('compass', `${assocName} Hub`, 'associations', navigate),
            quickRow('user', 'My Profile', 'profile', navigate)
          )
        ),
        el('div', { class: 'card accent-top-rose' },
          el('h3', { text: 'Recent Notices', style: 'margin-bottom:10px;' }),
          el('div', { class: 'stack', style: 'gap:8px;' }, notices.slice(0, 3).map((n) =>
            el('div', { class: n.urgent ? 'banner danger' : 'banner', style: 'margin:0;' }, el('strong', { class: 'small', text: n.title }))
          ))
        )
      )
    ),
  ].filter(Boolean));
}

async function renderAlumni(container, { api, me, navigate, signal, topBanner }) {
  const assocObj = me?.associations?.[0];
  const assocName = assocObj?.name || 'Southeast University';
  let events = [], careers = [], alumniList = [];
  try {
    [events, careers, alumniList] = await Promise.all([
      api.get('/public/events', { signal }).then((x) => x || []).catch(() => []),
      api.get('/public/careers', { signal }).then((x) => x || []).catch(() => []),
      api.get('/public/alumni', { signal }).then((x) => x || []).catch(() => []),
    ]);
  } catch { /* ignore */ }

  const myPeers = alumniList.filter((a) => !assocObj?.id || a.associationId === assocObj.id);

  container.append(...[
    topBanner,
    heroBanner({
      roleClass: 'role-alumni',
      eyebrow: 'VERIFIED ALUMNI WORKSPACE',
      chipText: `${assocName} · Verified Alumni`,
      title: `Welcome back, ${me?.displayName}`,
      subtitle: `Mentor juniors from ${assocName}, share career referrals, reconnect with fellow graduates, and support blood calls.`,
    }),
    el('div', { class: 'kpi-grid' },
      kpi('award', 'lavender', 'Alumni Status', 'Verified', () => navigate('alumni')),
      kpi('users', 'sage', 'Division Peers', String(myPeers.length), () => navigate('alumni')),
      kpi('briefcase', 'gold', 'Career Leads', String(careers.length), () => navigate('services')),
      kpi('calendar', 'sky', 'Campus Events', String(events.length), () => navigate('activities'))
    ),
    el('div', { class: 'overview-grid' },
      el('div', { class: 'stack' },
        el('div', { class: 'card accent-top-violet' },
          el('div', { class: 'section-head', style: 'margin-bottom:10px;' },
            el('h3', { text: `${assocName} Alumni Peers` }),
            el('button', { class: 'link', type: 'button', text: 'Full directory →', onClick: () => navigate('alumni') })
          ),
          el('div', { class: 'stack', style: 'gap:8px;' }, myPeers.slice(0, 4).map((a) =>
            el('div', { class: 'verif-row-card' },
              el('div', { class: 'user-cell' },
                el('div', { class: 'avatar soft', text: initials(a.displayName) }),
                el('div', {},
                  el('strong', { text: a.displayName }),
                  el('small', { text: `${[a.occupation, a.employer].filter(Boolean).join(' @ ') || 'Graduate'} · ${a.batchLabel || ''}` })
                )
              ),
              el('span', { class: 'pill info', text: a.associationName || assocName })
            )
          ))
        ),
        el('div', { class: 'card accent-top-amber' },
          el('div', { class: 'section-head', style: 'margin-bottom:10px;' },
            el('h3', { text: 'Career & Referral Opportunities' }),
            el('button', { class: 'link', type: 'button', text: 'Open hub →', onClick: () => navigate('services') })
          ),
          el('div', { class: 'stack', style: 'gap:8px;' }, careers.slice(0, 4).map((c) => el('div', { class: 'donor-contact-card' },
            el('div', {}, el('strong', { text: c.title }), el('small', { text: `${c.employer} · ${c.location}` })),
            statusPill(c.listingType)
          )))
        )
      ),
      el('div', { class: 'stack' },
        el('div', { class: 'card pastel-lavender', style: 'border-color:transparent;display:grid;gap:6px;' },
          el('small', { style: 'font-weight:800;text-transform:uppercase;letter-spacing:0.06em;opacity:0.85;', text: 'Alumni Spotlight' }),
          el('strong', { text: assocName, style: 'font-family:var(--font-display);font-size:20px;' }),
          el('small', { style: 'opacity:0.85;', text: 'Keep your employer, LinkedIn & mentorship availability updated so students can reach you.' }),
          el('button', { class: 'btn btn-sm', type: 'button', style: 'margin-top:6px;justify-content:center;', text: 'Open Alumni Network →', onClick: () => navigate('alumni') })
        ),
        el('div', { class: 'card accent-top-emerald' },
          el('h3', { text: 'Alumni Quick Actions', style: 'margin-bottom:10px;' }),
          el('div', { class: 'stack', style: 'gap:8px;' },
            quickRow('award', 'Alumni Directory & Edit Card', 'alumni', navigate),
            quickRow('briefcase', 'Post Job / Mentorship', 'services', navigate),
            quickRow('book', 'Share Alumni Story / Blog', 'blog', navigate),
            quickRow('drop', 'Respond to Blood Calls', 'support', navigate),
            quickRow('user', 'Account Settings', 'profile', navigate)
          )
        )
      )
    ),
  ].filter(Boolean));
}

async function renderStudent(container, { api, me, navigate, signal, topBanner }) {
  const verified = me?.verificationStatus === 'VERIFIED';
  const assocName = userAssociationName(me, 'Not Joined Yet');
  let events = [], campaigns = [], notices = [], bloodCalls = [], bloodStats = { respondedCount: 0 };
  try {
    [events, campaigns, notices, bloodCalls, bloodStats] = await Promise.all([
      api.get('/public/events', { signal }).then((x) => x || []).catch(() => []),
      api.get('/public/campaigns', { signal }).then((x) => x || []).catch(() => []),
      api.get('/public/notices', { signal }).then((x) => x || []).catch(() => []),
      api.get('/blood-requests/active', { signal }).then((x) => x || []).catch(() => []),
      api.get('/me/blood-stats', { signal }).then((x) => x || { respondedCount: 0 }).catch(() => ({ respondedCount: 0 })),
    ]);
  } catch { /* ignore */ }

  const avgCampaign = campaigns.length
    ? Math.round(campaigns.reduce((s, c) => s + Number(c.progress || 0), 0) / campaigns.length)
    : 58;

  container.append(...[
    topBanner,
    heroBanner({
      roleClass: 'role-student',
      eyebrow: 'STUDENT WORKSPACE',
      chipText: assocName,
      title: `Welcome back, ${me?.displayName || 'Student'}`,
      subtitle: `Connected with ${assocName} · Track events, welfare drives, blood calls, mentorship playlists & research partners.`,
    }),
    !verified
      ? el('div', { class: 'banner warn' }, 'Account status: ', statusPill(me?.verificationStatus || 'UNDER_REVIEW'), ' — Admin approval required before member access.')
      : null,
    el('div', { class: 'kpi-grid' },
      kpi('compass', 'sage', 'My Association', assocName.split(' ')[0], () => navigate('associations')),
      kpi('calendar', 'sky', 'Upcoming Events', String(events.length || 3), () => navigate('activities')),
      kpi('drop', 'rose', 'Active Blood Calls', String(bloodCalls.length || 3), () => navigate('support')),
      kpi('check', 'lavender', 'Blood Responses', String(bloodStats.respondedCount || 0), () => navigate('profile'))
    ),
    el('div', { class: 'overview-grid' },
      el('div', { class: 'stack' },
        el('div', { class: 'card accent-top-emerald' },
          el('div', { class: 'section-head', style: 'margin-bottom:12px;' },
            el('h3', { text: 'Upcoming Events' }),
            el('button', { class: 'link', type: 'button', text: 'See all →', onClick: () => navigate('activities') })
          ),
          el('div', { class: 'stack' }, events.slice(0, 3).map((ev) => {
            const dt = new Date(ev.startsAt);
            const pct = ev.capacity ? Math.min(100, Math.round(((ev.registeredCount || 0) / ev.capacity) * 100)) : 0;
            return el('button', {
              class: 'event-card',
              type: 'button',
              'aria-label': `Open ${ev.title}`,
              onClick: () => navigate('activities'),
            },
              el('div', { class: 'date-box' }, el('b', { text: ev.day || String(dt.getDate()).padStart(2, '0') }), ev.month || dt.toLocaleString('en', { month: 'short' }).toUpperCase()),
              el('div', { style: 'min-width:0;flex:1;' },
                el('strong', { text: ev.title, style: 'display:block;' }),
                el('p', { class: 'small muted', text: `${ev.venue} · ${ev.registeredCount || 0}/${ev.capacity} seats (${pct}%)` })
              ),
              el('span', { class: 'btn btn-outline btn-sm', text: 'Register →', style: 'flex:none;pointer-events:none;' })
            );
          }))
        ),
        el('div', { class: 'card accent-top-blue' },
          el('div', { class: 'section-head', style: 'margin-bottom:12px;' },
            el('h3', { text: 'Event Seat Occupancy' }),
            el('span', { class: 'count-badge-sky', text: 'LIVE' })
          ),
          el('div', { class: 'chart-row' }, events.slice(0, 3).map((ev, i) => {
            const pct = ev.capacity ? Math.min(100, Math.round(((ev.registeredCount || 0) / ev.capacity) * 100)) : 0;
            const color = i === 0 ? '#176b56' : i === 1 ? '#2e7bb4' : '#7b61c9';
            return el('div', { class: 'chart-bar-item' },
              el('div', { class: 'chart-bar-head' },
                el('span', { text: ev.title }),
                el('span', { class: 'muted', text: `${ev.registeredCount || 0} / ${ev.capacity} (${pct}%)` })
              ),
              el('div', { class: 'chart-bar-track' },
                el('div', { class: 'chart-bar-fill', style: `width:${pct}%;background:${color};` })
              )
            );
          }))
        ),
        el('div', { class: 'card accent-top-amber' },
          el('h3', { text: 'Active Campaigns', style: 'margin-bottom:12px;' }),
          el('div', { class: 'stack' }, campaigns.slice(0, 3).map((c) => el('div', {},
            el('div', { style: 'display:flex;justify-content:space-between;' },
              el('strong', { class: 'small', text: c.title }),
              el('span', { class: 'small muted', text: `${c.progress || 50}%` })
            ),
            el('div', { class: 'progress' }, el('span', { style: `width:${c.progress || 50}%` })),
            el('small', { class: 'muted', text: c.raised || c.category })
          )))
        )
      ),
      el('div', { class: 'stack' },
        el('div', { class: 'card accent-top-emerald' },
          el('h3', { text: 'Community Impact', style: 'margin-bottom:12px;' }),
          el('div', { class: 'donut-wrap' },
            donutChart(avgCampaign, '#176b56'),
            el('div', { class: 'donut-legend' },
              el('div', {}, el('span', { class: 'donut-dot', style: 'background:#176b56;' }), el('strong', { text: `${avgCampaign}% ` }), 'Campaign Goal Avg.'),
              el('div', {}, el('span', { class: 'donut-dot', style: 'background:#2e7bb4;' }), el('strong', { text: `${events.length} ` }), 'Open Events'),
              el('div', {}, el('span', { class: 'donut-dot', style: 'background:#d94862;' }), el('strong', { text: `${bloodCalls.length} ` }), 'Verified Blood Calls')
            )
          )
        ),
        el('div', { class: 'card accent-top-violet' },
          el('h3', { text: 'Quick Actions', style: 'margin-bottom:10px;' }),
          el('div', { class: 'stack', style: 'gap:8px;' },
            quickRow('heart', 'Community Feed', 'community', navigate),
            quickRow('compass', 'My Association & Stories', 'associations', navigate),
            quickRow('drop', 'Welfare & Blood', 'support', navigate),
            quickRow('briefcase', 'Student Services', 'services', navigate),
            quickRow('award', 'Alumni Network', 'alumni', navigate),
            quickRow('user', 'Edit My Profile', 'profile', navigate)
          )
        ),
        el('div', { class: 'card accent-top-rose' },
          el('h3', { text: 'Latest Notices', style: 'margin-bottom:10px;' }),
          el('div', { class: 'stack', style: 'gap:8px;' }, notices.slice(0, 3).map((n) =>
            el('div', { class: n.urgent ? 'banner danger' : 'banner', style: 'margin:0;' }, el('strong', { class: 'small', text: n.title }))
          ))
        )
      )
    ),
  ].filter(Boolean));
}

function donutChart(percent, color) {
  const ns = 'http://www.w3.org/2000/svg';
  const size = 96, stroke = 10, r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);

  const bg = document.createElementNS(ns, 'circle');
  bg.setAttribute('cx', String(size / 2)); bg.setAttribute('cy', String(size / 2)); bg.setAttribute('r', String(r));
  bg.setAttribute('fill', 'none'); bg.setAttribute('stroke', 'var(--surface-alt)'); bg.setAttribute('stroke-width', String(stroke));

  const fg = document.createElementNS(ns, 'circle');
  fg.setAttribute('cx', String(size / 2)); fg.setAttribute('cy', String(size / 2)); fg.setAttribute('r', String(r));
  fg.setAttribute('fill', 'none'); fg.setAttribute('stroke', color); fg.setAttribute('stroke-width', String(stroke));
  fg.setAttribute('stroke-linecap', 'round');
  fg.setAttribute('stroke-dasharray', String(circ));
  fg.setAttribute('stroke-dashoffset', String(circ * (1 - Math.max(0, Math.min(100, percent)) / 100)));
  fg.setAttribute('transform', `rotate(-90 ${size / 2} ${size / 2})`);

  const label = document.createElementNS(ns, 'text');
  label.setAttribute('x', '50%'); label.setAttribute('y', '54%');
  label.setAttribute('text-anchor', 'middle');
  label.setAttribute('fill', 'currentColor');
  label.setAttribute('font-size', '18');
  label.setAttribute('font-weight', '800');
  label.textContent = `${percent}%`;

  svg.append(bg, fg, label);
  return svg;
}

function kpi(ic, tint, label, value, onClick = null) {
  const tone = tint || 'sage';
  const cls = `kpi-card-v2 tint-${tone}${onClick ? ' is-clickable' : ''}`;
  const attrs = onClick ? { class: cls, type: 'button', onClick } : { class: cls };
  return el(onClick ? 'button' : 'article', attrs,
    el('span', { class: tint ? `bubble ${tint}` : 'bubble' }, icon(ic)),
    el('div', {}, el('small', { text: label }), el('strong', { text: value }))
  );
}
function quickRow(ic, label, route, navigate) {
  return el('button', {
    class: 'btn btn-outline btn-sm', type: 'button',
    style: 'justify-content:flex-start;width:100%;min-height:40px;',
    onClick: () => navigate(route),
  }, icon(ic), el('span', { text: label }));
}
