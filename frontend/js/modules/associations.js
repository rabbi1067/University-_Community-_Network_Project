// Associations module — Clean single-source-of-truth for Division Identity, Districts & Committee!
// Events, Campaigns & Notices live strictly in Activities (#activities); Blog lives in Blog & Memories (#blog).
import { el, clear, pageHeader, statusPill, emptyState } from '../dom.js';
import { icon, divisionCover } from '../icons.js';
import { DIVISION_DISTRICTS } from '../demo-data.js';
import { pickImageFile, coverMedia, assocCoverUrl } from '../media.js';

export async function mount(container, { api, me, hasPermission, toast, signal }) {
  const host = el('div');
  container.append(host);

  const isGlobalAdmin = hasPermission('ASSOCIATION_MANAGE') || hasPermission('ROLE_MANAGE');
  const isAdmin = isGlobalAdmin || hasPermission('MEMBERS_DECIDE') || hasPermission('VERIFICATION_DECIDE');
  const myAssocIds = new Set((me?.associations || []).map((x) => x.id));
  const canManageThisAssoc = (assocId) => isGlobalAdmin || (hasPermission('MEMBERS_DECIDE') && myAssocIds.has(assocId));

  let items = [];
  let myMemberships = [];
  let events = [];

  try {
    [items, myMemberships, events] = await Promise.all([
      api.get('/public/associations', { signal }).then((x) => x || []),
      api.get('/me/memberships', { signal }).then((x) => x || []).catch(() => []),
      api.get('/public/events', { signal }).then((x) => x || []).catch(() => []),
    ]);
  } catch (err) {
    host.append(emptyState('Could not load associations', err.message));
    return;
  }

  const approvedMembership = myMemberships.find((m) => m.status === 'APPROVED' || m.status === 'SUSPENDED');
  const pendingIds = new Set(myMemberships.filter((m) => m.status === 'PENDING').map((m) => m.associationId));

  function showDetail(a, idx, lockedToOwn = false) {
    clear(host);
    let tab = 'Overview';
    const tabBody = el('div', { class: 'assoc-detail-body' });
    const districts = DIVISION_DISTRICTS[a.slug] || [];
    const isOpen = a.status === 'ACTIVE' && a.membershipOpen !== false;
    const scopedEvents = events.filter((e) => {
      const v = String(e.venue || '').toLowerCase();
      return v.includes(a.slug) || v.includes('central');
    });

    async function paintTab() {
      clear(tabBody);
      if (tab === 'Overview') {
        const goals = Array.isArray(a.goals) && a.goals.length ? a.goals : [
          'Coordinate blood & welfare drives every semester',
          'Host freshers welcome, cultural events & picnics',
          'Connect districts and senior mentors under one team',
        ];
        const duties = Array.isArray(a.responsibilities) && a.responsibilities.length ? a.responsibilities : [
          { title: 'Student Welfare', detail: 'Blood matching & emergency student support.' },
          { title: 'Academic Support', detail: 'Mentorship, notes & career sessions.' },
          { title: 'Culture & Events', detail: 'Festivals, picnics & sports meetups.' },
          { title: 'Onboarding', detail: 'Housing & campus help for newcomers.' },
        ];
        const dutyColors = ['pastel-sage', 'pastel-sky', 'pastel-lavender', 'pastel-peach'];

        tabBody.append(
          el('div', { style: 'display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;' },
            el('div', {},
              el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:6px;' },
                a.foundedYear ? el('span', { class: 'pill pastel-gold', text: `Est. ${a.foundedYear}` }) : null,
                a.motto ? el('span', { class: 'pill info', text: a.motto }) : null
              ),
              el('h3', { text: `About ${a.name}`, style: 'font-size:20px;' }),
              el('p', { class: 'small muted', text: a.description || 'Regional student community at Southeast University.', style: 'margin-top:4px;' })
            )
          ),
          el('div', { class: 'assoc-stat-row' },
            statBox(String(districts.length), 'Districts Covered', 'sky'),
            statBox(a.status !== 'ACTIVE' ? 'Soon' : isOpen ? 'Open' : 'Closed', 'Membership Intake', 'sage'),
            statBox(String(scopedEvents.length), 'Upcoming Events', 'lavender')
          ),
          el('div', { class: 'grid-2', style: 'margin-top:18px;gap:16px;' },
            el('article', { class: 'card pastel-sage', style: 'border-color:transparent;padding:20px;display:grid;gap:10px;' },
              el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;' },
                el('span', { class: 'pill', style: 'background:rgba(255,255,255,0.78);color:inherit;font-size:10.5px;letter-spacing:0.06em;text-transform:uppercase;', text: 'Our Mission' }),
                el('small', { style: 'font-weight:700;opacity:0.75;', text: 'Why we exist' })
              ),
              el('p', { style: 'font-size:14px;line-height:1.6;font-weight:600;', text: a.mission || 'Support every student with mentorship, emergency welfare, and strong community care from orientation day to graduation.' }),
              Array.isArray(a.missionPoints) && a.missionPoints.length ? el('ul', { style: 'margin:0;padding-left:18px;display:grid;gap:6px;font-size:13px;line-height:1.45;opacity:0.92;' },
                a.missionPoints.map((pt) => el('li', { text: pt }))
              ) : null
            ),
            el('article', { class: 'card pastel-sky', style: 'border-color:transparent;padding:20px;display:grid;gap:10px;' },
              el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;' },
                el('span', { class: 'pill', style: 'background:rgba(255,255,255,0.78);color:inherit;font-size:10.5px;letter-spacing:0.06em;text-transform:uppercase;', text: 'Our Vision' }),
                el('small', { style: 'font-weight:700;opacity:0.75;', text: 'Where we are headed' })
              ),
              el('p', { style: 'font-size:14px;line-height:1.6;font-weight:600;', text: a.vision || 'Build a trusted, career-focused regional network linking current juniors, senior mentors, and working alumni across Bangladesh.' }),
              Array.isArray(a.visionPoints) && a.visionPoints.length ? el('ul', { style: 'margin:0;padding-left:18px;display:grid;gap:6px;font-size:13px;line-height:1.45;opacity:0.92;' },
                a.visionPoints.map((pt) => el('li', { text: pt }))
              ) : null
            )
          ),
          el('div', { style: 'margin-top:20px;' },
            el('div', { style: 'display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:10px;' },
              el('h3', { text: 'What We Do · Core Responsibilities', style: 'font-size:16.5px;' }),
              el('small', { class: 'muted', text: 'How our committee serves members every semester' })
            ),
            el('div', { class: 'smart-grid', style: 'grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;' },
              duties.map((d, i) => el('article', { class: `card ${dutyColors[i % dutyColors.length]}`, style: 'border-color:transparent;padding:18px;display:grid;gap:8px;align-content:start;' },
                el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;' },
                  el('strong', { style: 'font-size:15px;', text: d.title }),
                  d.tag ? el('span', { class: 'pill', style: 'background:rgba(255,255,255,0.75);color:inherit;font-size:10px;', text: d.tag }) : null
                ),
                el('p', { class: 'small', style: 'opacity:0.9;line-height:1.55;', text: d.detail })
              ))
            )
          ),
          el('div', { style: 'margin-top:20px;' },
            el('div', { style: 'display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:10px;' },
              el('h3', { text: 'Our Goals', style: 'font-size:16.5px;' }),
              el('small', { class: 'muted', text: 'Key targets for the current term' })
            ),
            el('div', { class: 'grid-2', style: 'gap:10px;' },
              goals.map((g, i) => {
                const label = typeof g === 'string' ? g : g.text;
                const pillar = typeof g === 'string' ? null : g.pillar;
                return el('div', { class: 'goal-row', style: 'justify-content:space-between;' },
                  el('div', { style: 'display:flex;align-items:center;gap:11px;min-width:0;' },
                    el('span', { class: 'goal-num', text: String(i + 1).padStart(2, '0') }),
                    el('span', { style: 'line-height:1.4;', text: label })
                  ),
                  pillar ? el('span', { class: 'pill info', style: 'flex:none;font-size:10px;', text: pillar }) : null
                );
              })
            )
          ),
          el('div', { class: isOpen || lockedToOwn ? 'banner ok' : 'banner warn', style: 'margin-top:16px;margin-bottom:0;' },
            el('strong', { class: 'small', text: isOpen || lockedToOwn ? 'One-Division Policy: ' : 'Applications Closed: ' }),
            el('span', { class: 'small', text: isOpen || lockedToOwn
              ? 'Each student belongs to one primary division association.'
              : `${a.name} has paused new applications for now.` })
          )
        );
      } else if (tab === 'Blog') {
        const memoriesHost = el('div');
        tabBody.append(memoriesHost);
        import('./blog.js').then((mod) => mod.mount(memoriesHost, {
          api, me, associationId: a.id, scopedToAssociationId: a.id, sectionTitle: a.name, hasPermission, toast, signal,
        })).catch(() => {});
      } else if (tab === 'Districts') {
        const tints = ['pastel-sage', 'pastel-sky', 'pastel-lavender', 'pastel-peach', 'pastel-gold', 'pastel-rose'];
        tabBody.append(
          el('p', { class: 'small muted', text: `${districts.length} districts under ${a.name} (unified until district workspaces launch).`, style: 'margin-bottom:14px;' }),
          el('div', { class: 'smart-grid', style: 'grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;' },
            districts.map((dist, di) => el('article', { class: `card ${tints[di % tints.length]}`, style: 'border-color:transparent;padding:15px;' },
              el('span', { class: 'pill', style: 'background:rgba(255,255,255,0.75);color:inherit;font-size:10px;', text: `District ${String(di + 1).padStart(2, '0')}` }),
              el('h3', { text: dist, style: 'margin-top:8px;font-size:15.5px;' }),
              el('p', { class: 'small', style: 'margin-top:2px;opacity:0.8;', text: `${a.name}` })
            ))
          )
        );
      } else if (tab === 'Groups') {
        const groupsHost = el('div');
        tabBody.append(groupsHost);
        const mod = await import('./helpdesk.js');
        await mod.mount(groupsHost, { api, me, associationId: a.id, hasPermission, toast, signal });
      } else if (tab === 'Committee') {
        let members = [];
        let terms = [];
        try {
          [terms, members] = await Promise.all([
            api.get(`/associations/${a.id}/committee/terms`, { signal }).catch(() => []),
            api.get(`/associations/${a.id}/committee/members`, { signal }).catch(() => []),
          ]);
        } catch { /* ignore */ }
        const cmHost = el('div');
        tabBody.append(cmHost);
        const cmMod = await import('./committee-view.js');
        cmMod.renderCommitteeHierarchy(cmHost, { terms, members, canManage: false });
      }
      host.querySelectorAll('.assoc-tab').forEach((b) => b.classList.toggle('active', b.dataset.t === tab));
    }

    const tabs = el('div', { class: 'assoc-detail-tabs' },
      ['Overview', 'Districts', 'Committee', 'Groups', 'Blog'].map((t) =>
        el('button', {
          class: t === tab ? 'assoc-tab active' : 'assoc-tab',
          type: 'button', dataset: { t },
          text: t === 'Districts' ? `Districts (${districts.length})`
            : t === 'Groups' ? 'Official Groups'
            : t === 'Blog' ? 'Blog & Memories'
            : t,
          onClick: () => { tab = t; paintTab(); },
        })
      )
    );

    const actions = el('div', { class: 'row-actions' });
    if (hasPermission('ASSOCIATION_MANAGE') && a.status !== 'ARCHIVED') {
      actions.append(
        el('button', {
          class: 'btn btn-outline btn-sm', type: 'button', text: 'Edit',
          onClick: () => openEditAssociationModal(a, idx, lockedToOwn),
        }),
        el('button', {
          class: 'btn btn-outline btn-sm', type: 'button',
          text: a.status === 'ACTIVE' ? 'Suspend' : 'Activate',
          onClick: async () => {
            const act = a.status === 'ACTIVE' ? 'suspend' : 'activate';
            await api.post(`/admin/associations/${a.id}/${act}`, { reason: 'Updated by Super Admin' });
            a.status = act === 'activate' ? 'ACTIVE' : 'SUSPENDED';
            toast(`${a.name} ${act}d`);
            showDetail(a, idx, lockedToOwn);
          },
        }),
        el('button', {
          class: 'btn btn-danger btn-sm', type: 'button', text: 'Archive',
          onClick: () => {
            const dlg = document.getElementById('modal-host');
            const body = document.getElementById('modal-content');
            clear(body);
            body.append(el('div', { class: 'stack' },
              el('h3', { text: `Archive ${a.name}?` }),
              el('p', { class: 'small muted', text: 'Archiving closes membership intake and hides active actions while preserving audit history.' }),
              el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
                el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
                el('button', { class: 'btn btn-danger', type: 'button', text: 'Confirm Archive', onClick: async () => {
                  await api.post(`/admin/associations/${a.id}/archive`, { reason: 'Archived by Super Admin' });
                  a.status = 'ARCHIVED';
                  a.membershipOpen = false;
                  toast(`${a.name} archived`);
                  dlg.close();
                  showDetail(a, idx, lockedToOwn);
                }})
              )
            ));
            dlg.showModal();
          },
        })
      );
    }
    const canManageThis = canManageThisAssoc(a.id);
    if (canManageThis && a.status === 'ACTIVE') {
      actions.append(el('button', {
        class: a.membershipOpen !== false ? 'btn btn-outline btn-sm' : 'btn btn-sm',
        type: 'button',
        text: a.membershipOpen !== false ? 'Close Applications' : 'Open Applications',
        onClick: async () => {
          const next = a.membershipOpen === false;
          try {
            await api.post(`/admin/associations/${a.id}/membership-intake`, { open: next, reason: next ? 'Opened by admin' : 'Closed by admin' });
            a.membershipOpen = next;
            toast(next ? `${a.name} applications opened` : `${a.name} applications closed`);
            showDetail(a, idx, lockedToOwn);
          } catch (err) { toast(err.message, true); }
        },
      }));
    }

    if (lockedToOwn || approvedMembership?.associationId === a.id) {
      actions.append(statusPill('APPROVED'));
    } else if (pendingIds.has(a.id)) {
      actions.append(statusPill('PENDING'));
    } else if (!approvedMembership && a.status === 'ACTIVE' && isOpen) {
      actions.append(el('button', { class: 'btn btn-sm', type: 'button', text: 'Apply to join', onClick: async () => {
        try {
          await api.post(`/associations/${a.id}/memberships`, { primary: true });
          pendingIds.add(a.id);
          toast(`Application submitted to ${a.name}`);
          showDetail(a, idx, false);
        } catch (err) { toast(err.message, true); }
      }}));
    } else if (!approvedMembership && a.status === 'ACTIVE' && !isOpen) {
      actions.append(el('span', { class: 'pill warn', text: 'Applications Closed' }));
    } else {
      actions.append(statusPill(a.status));
    }

    const blocks = [
      !lockedToOwn ? el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: '← All associations', style: 'margin-bottom:14px;', onClick: showList }) : null,
      el('article', { class: 'assoc-detail-card' },
        el('div', { class: 'assoc-detail-banner cover-wrap' },
          coverMedia(assocCoverUrl(a), divisionCover(idx)),
          canManageThis ? el('button', {
            class: 'cover-edit-btn', type: 'button', text: 'Change Cover',
            onClick: () => pickImageFile(async (url) => {
              try {
                await api.patch(`/admin/associations/${a.id}/cover`, { coverImageUrl: url });
                a.coverImageUrl = url;
                toast(`${a.name} cover updated!`);
                showDetail(a, idx, lockedToOwn);
              } catch (err) { toast(err.message, true); }
            }, (msg) => toast(msg, true)),
          }) : null
        ),
        el('div', { class: 'assoc-detail-head' },
          el('div', { class: 'assoc-detail-brand' },
            el('div', { class: 'assoc-icon-box' }, icon('users')),
            el('div', {},
              el('h2', { text: a.name, style: 'font-size:22px;' }),
              el('p', { class: 'small muted', text: lockedToOwn ? `Your primary division association · ${districts.length} districts included` : `${districts.length} districts · ${a.status !== 'ACTIVE' ? 'Onboarding' : isOpen ? 'Applications Open' : 'Applications Closed'}` })
            )
          ),
          actions
        ),
        tabs,
        tabBody
      ),
    ].filter(Boolean);
    host.append(...blocks);
    paintTab();
  }

  function openEditAssociationModal(a, idx, lockedToOwn) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Edit ${a.name}` }),
      el('div', { class: 'field' }, el('label', { text: 'Association Name' }), el('input', { name: 'name', value: a.name, required: true })),
      el('div', { class: 'field' }, el('label', { text: 'Description' }), el('textarea', { name: 'description', rows: 3, text: a.description || '' })),
      el('div', { class: 'field' },
        el('label', { text: 'Status' }),
        el('select', { name: 'status' },
          ['ACTIVE', 'ONBOARDING', 'SUSPENDED', 'ARCHIVED'].map((s) => el('option', { value: s, selected: a.status === s, text: s }))
        )
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Save Changes' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      try {
        await api.patch(`/admin/associations/${a.id}`, d);
        Object.assign(a, d);
        toast(`${a.name} updated`);
        dlg.close();
        showDetail(a, idx, lockedToOwn);
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function showList() {
    clear(host);
    const bannerBtn = hasPermission('ASSOCIATION_MANAGE')
      ? el('button', {
          class: 'btn btn-outline btn-sm', type: 'button', text: 'Change Explore Banner',
          onClick: () => pickImageFile(async (url) => {
            try {
              await api.patch('/admin/site-settings', { exploreHeroImageUrl: url });
              toast('Explore page banner updated! Check explore.html to preview.');
            } catch (err) { toast(err.message, true); }
          }, (msg) => toast(msg, true)),
        })
      : null;
    host.append(
      pageHeader(
        isGlobalAdmin ? 'Associations (Global Admin)' : (isAdmin ? 'Associations (Division Scoped)' : 'Join Your Division Association'),
        isGlobalAdmin
          ? 'Global control: edit all 8 divisions, thumbnails, Explore hero banner & intake.'
          : (isAdmin ? 'You can edit cover & intake only for your own division association. Other divisions are read-only.' : 'Apply to your home division when intake is open.'),
        bannerBtn
      )
    );
    const grid = el('div', { class: 'grid-4' });
    items.forEach((a, idx) => {
      const footerActions = el('div', { class: 'row-actions' });
      if (isAdmin && hasPermission('ASSOCIATION_MANAGE') && a.status !== 'ARCHIVED') {
        footerActions.append(el('button', {
          class: 'btn btn-outline btn-sm', type: 'button',
          text: a.status === 'ACTIVE' ? 'Suspend' : 'Activate',
          onClick: async (e) => {
            e.stopPropagation();
            const act = a.status === 'ACTIVE' ? 'suspend' : 'activate';
            await api.post(`/admin/associations/${a.id}/${act}`, { reason: 'Updated by admin' });
            a.status = act === 'activate' ? 'ACTIVE' : 'SUSPENDED';
            toast(`${a.name} updated`); showList();
          }
        }));
      }
      const badge = pendingIds.has(a.id) ? 'PENDING' : a.status;
      const ownCard = !isGlobalAdmin && canManageThisAssoc(a.id);
      grid.append(el('article', { class: 'assoc-card', style: `cursor:pointer;${ownCard ? 'border-color:var(--primary);box-shadow:0 0 0 2px var(--primary-soft);' : ''}`, onClick: () => showDetail(a, idx, false) },
        el('div', { class: 'assoc-cover cover-wrap' },
          coverMedia(assocCoverUrl(a), divisionCover(idx)),
          canManageThisAssoc(a.id) ? el('button', {
            class: 'cover-edit-btn', type: 'button', text: 'Photo',
            style: 'top:8px;right:8px;padding:4px 9px;font-size:11px;',
            onClick: (e) => {
              e.stopPropagation();
              pickImageFile(async (url) => {
                try {
                  await api.patch(`/admin/associations/${a.id}/cover`, { coverImageUrl: url });
                  a.coverImageUrl = url;
                  toast(`${a.name} thumbnail updated!`);
                  showList();
                } catch (err) { toast(err.message, true); }
              }, (msg) => toast(msg, true));
            },
          }) : null
        ),
        el('div', { class: 'assoc-body' },
          el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;' },
            statusPill(badge),
            a.status === 'ACTIVE' && a.membershipOpen === false ? el('span', { class: 'pill warn', text: 'CLOSED' }) : null
          ),
          el('h3', { text: a.name }),
          el('p', { class: 'small muted', text: `${(DIVISION_DISTRICTS[a.slug] || []).length} districts (upcoming)` }),
          el('div', { class: 'card-foot' },
            el('span', { class: 'link', text: 'Open →' }),
            footerActions
          )
        )
      ));
    });
    host.append(grid);
  }

  if (!isAdmin && approvedMembership) {
    const idx = items.findIndex((x) => x.id === approvedMembership.associationId);
    if (idx >= 0) { showDetail(items[idx], idx, true); return; }
  }

  showList();
}

function statBox(val, label, tint = '') {
  return el('div', { class: `assoc-stat-box ${tint}`.trim() }, el('strong', { text: val }), el('span', { text: label }));
}
