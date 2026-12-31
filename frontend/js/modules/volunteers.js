// Volunteers — Call Recruitment Forms + Student Apply (deduped!) + Admin Accept/Select + Shift Stats!
import { el, clear, pageHeader, statusPill, emptyState } from '../dom.js';
import { eventCover } from '../icons.js';
import { pickImageFile, coverMedia } from '../media.js';

export async function mount(container, { api, me, associationId, hasPermission, toast, signal }) {
  const canManage = hasPermission('VOLUNTEER_MANAGE') || hasPermission('MEMBERS_DECIDE');
  const isGlobal = hasPermission('ASSOCIATION_MANAGE') || hasPermission('ROLE_MANAGE');
  const isAlumni = Boolean(me?.roles?.includes('ALUMNI') && !hasPermission('VERIFICATION_DECIDE') && !hasPermission('USER_MANAGE'));

  let activeTab = 'CALLS';
  let scopeTag = 'ALL';
  let query = '';
  let calls = [];
  let apps = [];
  let tasks = [];
  let associations = [];

  const postBtn = canManage
    ? el('button', { class: 'btn btn-sm', type: 'button', text: '+ Post Volunteer Call', onClick: openCallModal })
    : null;

  container.append(pageHeader('Volunteers', 'Public and division volunteer calls, shifts, and hours.', postBtn));
  if (isAlumni) {
    container.append(el('div', { class: 'banner warn', text: 'Alumni accounts can view volunteer drives but cannot apply for student volunteer shifts.' }));
  }

  const kpiHost = el('div', { class: 'grid-4', style: 'margin-bottom:14px;' });
  const tabs = el('div', { class: 'hub-tabs' },
    el('button', { class: 'tab-btn active', type: 'button', dataset: { t: 'CALLS' }, text: 'Open Calls', onClick: () => switchTab('CALLS') }),
    el('button', { class: 'tab-btn', type: 'button', dataset: { t: 'SHIFTS' }, text: 'My Assigned Shifts', onClick: () => switchTab('SHIFTS') }),
    canManage ? el('button', { class: 'tab-btn', type: 'button', dataset: { t: 'APPS' }, text: 'Applications', onClick: () => switchTab('APPS') }) : null
  );
  const filterCard = el('div', { class: 'card', style: 'padding:12px 14px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;' },
    el('input', { type: 'search', placeholder: 'Search call, event, shift, or association...', style: 'flex:1;min-width:240px;padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--bg);', onInput: (e) => { query = e.target.value; paint(); } }),
    el('div', { class: 'row-actions', id: 'vol-scope-tags', style: 'flex:none;gap:6px;flex-wrap:wrap;' },
      [
        { key: 'ALL', label: 'All Calls' },
        { key: 'ALL_ASSOCIATIONS', label: 'Public (All Divisions)' },
        { key: 'DIVISION_ONLY', label: 'Division Only' },
      ].map((t) => el('button', {
        class: t.key === scopeTag ? 'tab-btn active' : 'tab-btn',
        type: 'button', dataset: { s: t.key }, text: t.label,
        onClick: () => {
          scopeTag = t.key;
          filterCard.querySelectorAll('[data-s]').forEach((b) => b.classList.toggle('active', b.dataset.s === scopeTag));
          paint();
        },
      }))
    )
  );
  const host = el('div');
  container.append(kpiHost, tabs, filterCard, host);

  function switchTab(t) {
    activeTab = t;
    filterCard.classList.toggle('hidden', activeTab !== 'CALLS');
    tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.t === activeTab));
    paint();
  }

  function openCallModal() {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    let coverUrl = null;
    const coverStatus = el('span', { class: 'small muted', text: 'Optional cover image (max 5 MB)' });
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: 'Post Volunteer Call' }),
      el('div', { class: 'field' }, el('label', { text: 'Call Title' }), el('input', { name: 'title', placeholder: 'e.g. Blood Camp Registration Desk', required: true })),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Event Name' }), el('input', { name: 'eventName', placeholder: 'e.g. Pitha Utsab 2027', required: true })),
        el('div', { class: 'field' },
          el('label', { text: 'Shift' }),
          el('select', { name: 'shift' },
            ['Morning Shift (9 AM – 1 PM)', 'Afternoon Shift (2 PM – 6 PM)', 'Full Day Shift'].map((s) => el('option', { value: s, text: s }))
          )
        )
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' },
          el('label', { text: 'Host Association (Saved on Form)' }),
          el('select', { name: 'associationId' },
            isGlobal ? el('option', { value: '', text: 'Central (University-Wide)' }) : null,
            associations
              .filter((a) => isGlobal || a.id === (associationId || me?.associations?.[0]?.id))
              .map((a) => el('option', { value: a.id, selected: a.id === (associationId || me?.associations?.[0]?.id), text: a.name }))
          )
        ),
        el('div', { class: 'field' },
          el('label', { text: 'Who Can See & Apply?' }),
          el('select', { name: 'visibility' },
            el('option', { value: 'ALL_ASSOCIATIONS', text: 'All 8 Divisions (Public Event)' }),
            el('option', { value: 'DIVISION_ONLY', text: 'Host Division Only (Private)' })
          )
        )
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Hours' }), el('input', { name: 'hours', type: 'number', min: 1, value: '4', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Slots Needed' }), el('input', { name: 'slots', type: 'number', min: 1, value: '10', required: true }))
      ),
      el('div', { class: 'row-actions', style: 'align-items:center;' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Upload Cover / Thumbnail', onClick: () => pickImageFile((u) => { coverUrl = u; coverStatus.textContent = 'Cover ready ✓'; }, (m) => toast(m, true)) }),
        coverStatus
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Publish Call' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post('/volunteer-calls', { ...Object.fromEntries(new FormData(form)), coverImageUrl: coverUrl });
        toast('Volunteer call posted!');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openApplyModal(call) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Apply — ${call.title}` }),
      el('p', { class: 'small muted', text: `${call.shift} · ${call.hours} hours` }),
      el('div', { class: 'field' }, el('label', { text: 'Phone Number' }), el('input', { name: 'phone', value: me?.phone || '', required: true })),
      el('div', { class: 'field' }, el('label', { text: 'Relevant Skills / Experience' }), el('textarea', { name: 'skills', rows: 2, required: true, placeholder: 'e.g. Event hosting, crowd handling...' })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Submit Application' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post(`/volunteer-calls/${call.id}/apply`, Object.fromEntries(new FormData(form)));
        toast('Application submitted! Awaiting admin selection.');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function paint() {
    clear(kpiHost);
    const totalHours = tasks.reduce((a, b) => a + Number(b.hours || 0), 0);
    kpiHost.append(
      miniKpi(String(calls.length), 'Open Calls', 'pastel-sky'),
      miniKpi(String(apps.length), 'Applications', 'pastel-gold'),
      miniKpi(String(tasks.length), 'Assigned Shifts', 'pastel-lavender'),
      miniKpi(`${totalHours}h`, 'Total Hours', 'pastel-sage')
    );

    clear(host);
    if (activeTab === 'CALLS') {
      const q = query.trim().toLowerCase();
      const filteredCalls = calls.filter((c) => {
        const vis = c.visibility || 'ALL_ASSOCIATIONS';
        const okScope = scopeTag === 'ALL' || vis === scopeTag;
        const okQ = !q || `${c.title} ${c.eventName} ${c.shift} ${c.associationName}`.toLowerCase().includes(q);
        return okScope && okQ;
      });
      if (!filteredCalls.length) { host.append(emptyState('No matching volunteer calls', 'Try switching filter tags or clearing your search.')); return; }
      host.append(el('div', { class: 'smart-grid' }, filteredCalls.map((c, idx) => {
        const applied = apps.some((a) => a.callId === c.id && a.userId === me?.userId);
        const isPublicAll = (c.visibility || 'ALL_ASSOCIATIONS') === 'ALL_ASSOCIATIONS';
        return el('article', { class: 'assoc-card', style: 'display:flex;flex-direction:column;min-width:0;' },
          el('div', { class: 'assoc-cover cover-wrap', style: 'height:132px;flex:none;' },
            coverMedia(c.coverImageUrl, eventCover(idx, isPublicAll ? 'PUBLIC' : 'VOLUNTEER'))
          ),
          el('div', { style: 'padding:15px 16px;display:flex;flex-direction:column;gap:8px;flex:1;' },
            el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;' },
              el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;' },
                statusPill(c.status),
                el('span', { class: isPublicAll ? 'pill info' : 'pill warn', text: isPublicAll ? 'Open to All Divisions' : `${(c.associationName || 'Division').replace(/\s*Association$/i, '')} Only` })
              ),
              el('span', { class: 'pill', text: `For: ${c.associationName || 'Central'}` })
            ),
            el('h3', { text: c.title }),
            el('p', { class: 'small muted', text: `${c.eventName || ''} · ${c.shift} · ${c.hours}h · ${c.slots} slots` }),
            el('div', { class: 'card-foot', style: 'margin-top:auto;' },
              isAlumni
                ? el('span', { class: 'pill info', text: 'Alumni View Only' })
                : applied
                  ? el('span', { class: 'pill warn', text: 'Applied · Pending' })
                  : el('button', { class: 'btn btn-sm', type: 'button', text: 'Apply Now', onClick: () => openApplyModal(c) })
            )
          )
        );
      })));
    } else if (activeTab === 'SHIFTS') {
      if (!tasks.length) { host.append(emptyState('No assigned shifts', 'Once selected, your shifts appear here.')); return; }
      host.append(el('div', { class: 'smart-grid' }, tasks.map((t) =>
        el('article', { class: 'card', style: 'display:flex;flex-direction:column;gap:8px;' },
          el('div', { style: 'display:flex;justify-content:space-between;align-items:center;' },
            statusPill(t.status),
            el('span', { class: 'pill info', text: `${t.hours} hours` })
          ),
          el('h3', { text: t.title }),
          el('div', { class: 'card-foot' },
            isAlumni
              ? el('span', { class: 'pill info', text: 'Alumni View Only' })
              : el('div', { class: 'row-actions' },
                  t.status === 'ASSIGNED' ? el('button', { class: 'btn btn-sm', type: 'button', text: 'Accept Shift', onClick: async () => {
                    await api.post(`/volunteer-tasks/${t.id}/accept`); toast('Shift accepted!'); load();
                  }}) : null,
                  t.status === 'ACCEPTED' ? el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Mark Done', onClick: async () => {
                    await api.post(`/volunteer-tasks/${t.id}/complete`); toast('Marked done!'); load();
                  }}) : null
                )
          )
        )
      )));
    } else {
      if (!apps.length) { host.append(emptyState('No applications yet', 'Student shift applications appear here for selection.')); return; }
      host.append(el('div', { class: 'stack' }, apps.map((a) =>
        el('article', { class: 'donor-contact-card' },
          el('div', { style: 'min-width:0;' },
            el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px;align-items:center;' },
              statusPill(a.status),
              a.hostAssociation ? el('span', { class: 'pill', text: `For: ${a.hostAssociation}` }) : null,
              a.applicantDivision ? el('span', { class: 'pill info', text: `From: ${a.applicantDivision}` }) : null,
              el('span', { class: 'small muted', text: a.shift })
            ),
            el('strong', { text: `${a.applicantName} — ${a.callTitle}` }),
            el('small', { text: `Phone: ${a.phone || '—'} · Skills: ${a.skills || '—'}` })
          ),
          a.status === 'PENDING'
            ? el('div', { class: 'row-actions' },
                el('button', { class: 'btn btn-sm', type: 'button', text: 'Select', onClick: async () => {
                  await api.post(`/volunteer-applications/${a.id}/approve`);
                  toast(`${a.applicantName} selected!`); load();
                }}),
                el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Reject', onClick: async () => {
                  await api.post(`/volunteer-applications/${a.id}/reject`);
                  toast('Application rejected'); load();
                }})
              )
            : null
        )
      )));
    }
  }

  async function load() {
    try {
      [calls, apps, tasks, associations] = await Promise.all([
        api.get('/volunteer-calls', { signal }).then((x) => x || []).catch(() => []),
        api.get('/volunteer-applications', { signal }).then((x) => x || []).catch(() => []),
        api.get('/volunteer-tasks', { signal }).then((x) => x || []).catch(() => []),
        api.get('/public/associations', { signal }).then((x) => x || []).catch(() => []),
      ]);
      const aBtn = tabs.querySelector('[data-t="APPS"]');
      if (aBtn) aBtn.textContent = `Applications (${apps.filter((x) => x.status === 'PENDING').length})`;
      paint();
    } catch (err) {
      host.append(emptyState('Could not load volunteers', err.message));
    }
  }

  await load();
}

function miniKpi(val, label, tint) {
  return el('div', { class: `card ${tint}`, style: 'border-color:transparent;padding:13px 15px;' },
    el('small', { style: 'font-weight:700;opacity:0.85;', text: label }),
    el('div', { style: 'font-family:var(--font-display);font-size:22px;font-weight:700;margin-top:2px;', text: val })
  );
}
