// Official Groups & Pages
// • Real crisp brand SVG icons (WhatsApp, Facebook Group/Page, Telegram, Discord) + clear GROUP vs PAGE badges!
// • STRICT association scoping: Students see ONLY their accepted division's groups + Central official pages (NO other divisions!).
// • Admins can add groups/pages AND assign a Group Admin (name & phone).
import { el, clear, pageHeader, statusPill, emptyState } from '../dom.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
function brandIcon(kind) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '22');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(SVG_NS, 'path');
  if (kind === 'WHATSAPP') {
    p.setAttribute('d', 'M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.5 14.1c-.2.6-1.3 1.2-1.8 1.2-.5 0-1 .2-3.4-.8-2.9-1.2-4.7-4.1-4.8-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6-.2.3-.4.5-.6.8-.2.2-.3.4-.1.7.2.4.9 1.4 1.9 2.3 1.3 1.1 2.4 1.5 2.7 1.6.3.2.5.1.7-.1.2-.2.8-1 1-1.3.2-.3.5-.3.8-.2l2.1 1c.3.2.5.3.6.4.1.2.1.7-.1 1.3z');
  } else if (kind === 'TELEGRAM') {
    p.setAttribute('d', 'M21.8 4.2c-.3-.3-.8-.3-1.2-.2L2.9 10.8c-.6.2-.9.8-.8 1.4.1.6.5 1 1.1 1.2l4.4 1.4 1.7 5.2c.2.5.6.8 1.1.8.3 0 .6-.1.9-.3l2.6-2.2 4.3 3.1c.3.2.6.3.9.3.6 0 1.2-.4 1.3-1.1l2.8-15.2c.1-.5 0-1-.4-1.2zM9.2 14.1l8.6-5.4-6.9 6.6-.3 3.1-1.4-4.3z');
  } else if (kind === 'FACEBOOK_GROUP' || kind === 'FACEBOOK_PAGE') {
    p.setAttribute('d', 'M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.4h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 22 12z');
  } else {
    p.setAttribute('d', 'M19.3 5.3A17.7 17.7 0 0 0 14.9 4l-.6 1.2a16 16 0 0 0-4.6 0L9.1 4a17.7 17.7 0 0 0-4.4 1.3C2 9.4 1.2 13.4 1.6 17.3a17.8 17.8 0 0 0 5.4 2.7l1.2-1.9c-.6-.2-1.2-.5-1.8-.9l.4-.3a12.7 12.7 0 0 0 10.4 0l.4.3c-.6.4-1.2.7-1.8.9l1.2 1.9a17.8 17.8 0 0 0 5.4-2.7c.5-4.5-.8-8.4-3.1-12zM8.8 14.9c-1 0-1.9-.9-1.9-2s.8-2 1.9-2 1.9.9 1.9 2-.8 2-1.9 2zm6.4 0c-1 0-1.9-.9-1.9-2s.8-2 1.9-2 1.9.9 1.9 2-.8 2-1.9 2z');
  }
  svg.append(p);
  return svg;
}

const PLATFORM_META = {
  WHATSAPP:       { label: 'WhatsApp',       kindTag: 'GROUP', color: '#1da851', grad: 'linear-gradient(125deg,#15803d,#22c55e)' },
  TELEGRAM:       { label: 'Telegram',       kindTag: 'CHANNEL', color: '#1689c7', grad: 'linear-gradient(125deg,#0284c7,#38bdf8)' },
  FACEBOOK_GROUP: { label: 'Facebook Group', kindTag: 'GROUP', color: '#1877f2', grad: 'linear-gradient(125deg,#1d4ed8,#3b82f6)' },
  FACEBOOK_PAGE:  { label: 'Facebook Page',  kindTag: 'OFFICIAL PAGE', color: '#0e4fa3', grad: 'linear-gradient(125deg,#0f2f6b,#1d4ed8)' },
  DISCORD:        { label: 'Discord',        kindTag: 'SERVER', color: '#5865f2', grad: 'linear-gradient(125deg,#4338ca,#6366f1)' },
};

const TAGS = [
  { key: 'ALL', label: 'All' },
  { key: 'WHATSAPP', label: 'WhatsApp' },
  { key: 'TELEGRAM', label: 'Telegram' },
  { key: 'FACEBOOK_GROUP', label: 'FB Groups' },
  { key: 'FACEBOOK_PAGE', label: 'FB Pages' },
  { key: 'DISCORD', label: 'Discord' },
];

export async function mount(container, { api, me, associationId, hasPermission, toast, signal }) {
  const isGlobalAdmin = hasPermission('VERIFICATION_DECIDE') || hasPermission('USER_MANAGE');
  const canManage = isGlobalAdmin || hasPermission('NOTICE_MANAGE') || hasPermission('MEMBERS_DECIDE');
  const myAssocId = associationId || me?.associations?.[0]?.id || null;
  const myAssocName = me?.associations?.[0]?.name || 'My Association';

  let activeTab = 'DIRECTORY';
  let links = [];
  let joinReqs = [];
  let associations = [];
  let platformFilter = 'ALL';
  let divFilter = 'ALL';
  let query = '';

  const addBtn = canManage
    ? el('button', { class: 'btn btn-sm', type: 'button', text: '+ Add Group / Page', onClick: openAddModal })
    : null;

  container.append(pageHeader(
    'Official Groups & Pages',
    isGlobalAdmin
      ? 'Manage official WhatsApp, Telegram, Facebook groups/pages and assign group admins across all divisions.'
      : `Verified official communities for ${myAssocName} plus Central Southeast University pages.`,
    addBtn
  ));

  const tabs = el('div', { class: 'hub-tabs' },
    el('button', { class: 'tab-btn active', type: 'button', dataset: { t: 'DIRECTORY' }, text: 'Groups & Pages', onClick: () => switchTab('DIRECTORY') }),
    canManage ? el('button', { class: 'tab-btn', type: 'button', dataset: { t: 'REQS' }, text: 'Join Requests', onClick: () => switchTab('REQS') }) : null
  );

  // ONLY Global Admins see "All Divisions" dropdown — Students are strictly scoped to their own association + Central!
  const divSelect = isGlobalAdmin
    ? el('select', { class: 'scope-select', onChange: (e) => { divFilter = e.target.value; paint(); } },
        el('option', { value: 'ALL', text: 'All Divisions' })
      )
    : null;

  const filterPanel = el('div', { class: 'card', style: 'padding:12px 14px;display:grid;gap:10px;margin-bottom:14px;' },
    el('div', { style: 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;' },
      el('input', { type: 'search', placeholder: 'Search groups or official pages...', style: 'flex:1;min-width:240px;padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--bg);', onInput: (e) => { query = e.target.value; paint(); } }),
      divSelect
    ),
    el('div', { id: 'group-tags', style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:6px;width:100%;' },
      TAGS.map((t) => el('button', {
        class: t.key === platformFilter ? 'tab-btn active' : 'tab-btn',
        type: 'button', dataset: { k: t.key }, text: t.label,
        style: 'justify-content:center;text-align:center;',
        onClick: () => {
          platformFilter = t.key;
          filterPanel.querySelectorAll('#group-tags button').forEach((b) => b.classList.toggle('active', b.dataset.k === platformFilter));
          paint();
        },
      }))
    )
  );
  const host = el('div');
  container.append(tabs, filterPanel, host);

  function switchTab(t) {
    activeTab = t;
    tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.t === activeTab));
    filterPanel.classList.toggle('hidden', activeTab !== 'DIRECTORY');
    paint();
  }

  function openAddModal() {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: 'Add Official Group / Page' }),
      el('div', { class: 'field' }, el('label', { text: 'Title' }), el('input', { name: 'title', placeholder: 'e.g. Dhaka Association Official Page', required: true })),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' },
          el('label', { text: 'Platform / Type' }),
          el('select', { name: 'platform' },
            Object.entries(PLATFORM_META).map(([k, m]) => el('option', { value: k, text: m.label }))
          )
        ),
        el('div', { class: 'field' },
          el('label', { text: 'Association' }),
          el('select', { name: 'associationId' },
            el('option', { value: '', text: 'Central (All Divisions)' }),
            associations.map((a) => el('option', { value: a.id, text: a.name }))
          )
        )
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Group Admin Name' }), el('input', { name: 'adminName', placeholder: 'e.g. Kamrul Hasan' })),
        el('div', { class: 'field' }, el('label', { text: 'Admin Phone' }), el('input', { name: 'adminPhone', placeholder: '01XXXXXXXXX' }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Official HTTPS Link' }), el('input', { name: 'groupUrl', type: 'url', placeholder: 'https://...', required: true })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Publish Link' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post('/group-links', Object.fromEntries(new FormData(form)));
        toast('Official group/page added!');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function paint() {
    clear(host);
    if (activeTab === 'REQS') {
      if (!joinReqs.length) { host.append(emptyState('No join requests', 'Student requests to join official groups appear here.')); return; }
      host.append(el('div', { class: 'stack' }, joinReqs.map((r) =>
        el('div', { class: 'donor-contact-card' },
          el('div', {},
            statusPill(r.status),
            el('strong', { text: `${r.userName} → ${r.groupTitle}`, style: 'margin-top:4px;' })
          ),
          r.status === 'PENDING'
            ? el('button', { class: 'btn btn-sm', type: 'button', text: 'Approve Join', onClick: async () => {
                await api.post(`/group-join-requests/${r.id}/approve`);
                toast(`Approved ${r.userName}!`);
                load();
              }})
            : null
        )
      )));
      return;
    }

    const q = query.trim().toLowerCase();
    const list = links.filter((g) => {
      // STRICT SCOPING: Non-global users see ONLY their accepted association + Central (null)!
      if (!isGlobalAdmin && g.associationId && g.associationId !== myAssocId) return false;
      const okP = platformFilter === 'ALL' || g.platform === platformFilter;
      const okD = !isGlobalAdmin || divFilter === 'ALL' || g.associationId === divFilter;
      const okQ = !q || `${g.title} ${g.associationName} ${g.platform} ${g.adminName || ''}`.toLowerCase().includes(q);
      return okP && okD && okQ;
    });

    if (!list.length) {
      host.append(emptyState('No matching groups or pages', 'Try another platform tag or search term.'));
      return;
    }

    host.append(el('div', { class: 'smart-grid' }, list.map((g) => {
      const meta = PLATFORM_META[g.platform] || PLATFORM_META.WHATSAPP;
      let actionEl;
      if (g.kind === 'PAGE' || g.joinStatus === 'PUBLIC' || g.joinStatus === 'APPROVED') {
        actionEl = el('a', {
          class: 'btn btn-sm',
          style: `background:${meta.color};color:#fff;border-color:transparent;`,
          href: g.groupUrl, target: '_blank', rel: 'noopener noreferrer',
          text: g.kind === 'PAGE' ? 'Follow / Open Page ↗' : 'Open Group ↗',
        });
      } else if (g.joinStatus === 'PENDING') {
        actionEl = el('span', { class: 'pill warn', text: 'Request Sent ✓' });
      } else {
        actionEl = el('button', {
          class: 'btn btn-sm',
          style: `background:${meta.color};color:#fff;border-color:transparent;`,
          type: 'button', text: 'Request to Join',
          onClick: async () => {
            await api.post(`/group-links/${g.id}/request-join`);
            toast(`Join request sent for ${g.title}`);
            load();
          },
        });
      }

      return el('article', { class: 'assoc-card', style: 'display:flex;flex-direction:column;min-width:0;' },
        el('div', { style: `padding:14px 16px;background:${meta.grad};color:#fff;display:flex;justify-content:space-between;align-items:center;gap:10px;` },
          el('div', { style: 'display:flex;align-items:center;gap:10px;' },
            el('span', { style: 'width:38px;height:38px;border-radius:11px;background:rgba(255,255,255,0.22);display:grid;place-items:center;flex:none;' }, brandIcon(g.platform)),
            el('div', {},
              el('div', { style: 'font-size:13px;font-weight:800;', text: meta.label }),
              el('div', { style: 'font-size:10.5px;opacity:0.9;font-weight:700;letter-spacing:0.06em;', text: meta.kindTag })
            )
          ),
          el('span', { style: 'background:rgba(255,255,255,0.22);padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800;', text: g.members || '' })
        ),
        el('div', { style: 'padding:15px 16px;display:flex;flex-direction:column;gap:8px;flex:1;' },
          el('h3', { text: g.title, style: 'font-size:16px;' }),
          el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;' },
            el('span', { class: 'pill info', text: g.associationName || 'Central (All Divisions)' }),
            el('span', { class: g.kind === 'PAGE' ? 'pill' : 'pill pastel-lavender', text: g.kind === 'PAGE' ? 'Official Page' : 'Verified Group' })
          ),
          g.adminName ? el('div', { class: 'small muted', text: `Group Admin: ${g.adminName}${g.adminPhone ? ` · ${g.adminPhone}` : ''}` }) : null,
          el('div', { class: 'card-foot', style: 'margin-top:auto;justify-content:space-between;' },
            actionEl,
            canManage ? el('button', {
              class: 'btn btn-outline btn-sm', type: 'button', text: 'Delete',
              onClick: async () => {
                await api.del(`/group-links/${g.id}`);
                toast(`${g.title} removed`);
                load();
              },
            }) : null
          )
        )
      );
    })));
  }

  async function load() {
    try {
      [links, joinReqs, associations] = await Promise.all([
        api.get('/group-links', { signal }).then((x) => x || []),
        api.get('/group-join-requests', { signal }).then((x) => x || []).catch(() => []),
        api.get('/public/associations', { signal }).then((x) => x || []).catch(() => []),
      ]);
      if (divSelect) {
        clear(divSelect);
        divSelect.append(el('option', { value: 'ALL', text: 'All Divisions' }));
        associations.forEach((a) => divSelect.append(el('option', { value: a.id, selected: divFilter === a.id, text: a.name })));
      }
      const rBtn = tabs.querySelector('[data-t="REQS"]');
      if (rBtn) rBtn.textContent = `Join Requests (${joinReqs.filter((x) => x.status === 'PENDING').length})`;
      paint();
    } catch (err) {
      host.append(emptyState('Could not load group links', err.message));
    }
  }

  await load();
}
