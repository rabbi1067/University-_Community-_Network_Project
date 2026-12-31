// Notices module — Replaces sidebar Notifications!
// • Two tabs: "My Association" (default!) and "Public Notices" (Central university-wide).
// • Professional category gradient thumbnail banner (or custom 5 MB photo), Date & Time stamp,
//   actionable deep links (#support / #activities / #associations / https://...), search & Mark Read!
// • Admin CRUD: + Post Notice, Edit, Delete (confirm modal), Upload Cover.
import { el, clear, pageHeader, emptyState } from '../dom.js';
import { icon } from '../icons.js';
import { pickImageFile, coverMedia } from '../media.js';

const CAT_META = {
  VOLUNTEER: { label: 'Volunteer', grad: 'linear-gradient(125deg,#0f766e,#14b8a6)', ic: 'users' },
  EVENT:     { label: 'Event',     grad: 'linear-gradient(125deg,#1d4ed8,#3b82f6)', ic: 'calendar' },
  COMMITTEE: { label: 'Committee', grad: 'linear-gradient(125deg,#5b21b6,#8b5cf6)', ic: 'award' },
  POLICY:    { label: 'Policy',    grad: 'linear-gradient(125deg,#334155,#64748b)', ic: 'shield' },
  OFFICIAL:  { label: 'Official',  grad: 'linear-gradient(125deg,#176b56,#289477)', ic: 'bell' },
  URGENT:    { label: 'Urgent',    grad: 'linear-gradient(125deg,#991b1b,#ef4444)', ic: 'flag' },
};

function formatDateTime(iso) {
  if (!iso) return 'Recent';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return `${d.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })} · ${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
}

function safeActionHref(url) {
  const s = String(url || '').trim();
  if (s.startsWith('#') || s.startsWith('https://')) return s;
  return null;
}

export async function mount(container, { api, me, associationId, hasPermission, toast, signal }) {
  const canManage = hasPermission('NOTICE_MANAGE') || hasPermission('ASSOCIATION_MANAGE');
  const isGlobal = hasPermission('ASSOCIATION_MANAGE') || hasPermission('ROLE_MANAGE');
  const myAssocId = associationId && associationId !== 'ALL' ? associationId : (me?.associations?.[0]?.id || null);

  let activeTab = 'MINE';
  let items = [];
  let associations = [];
  let query = '';

  const postBtn = canManage
    ? el('button', { class: 'btn btn-sm', type: 'button', text: '+ Post Notice', onClick: () => openNoticeModal(null) })
    : null;

  container.append(pageHeader('Notices', 'Division and university-wide announcements.', postBtn));

  const tabs = el('div', { class: 'hub-tabs', style: 'margin-bottom:12px;' },
    el('button', { class: 'tab-btn active', type: 'button', dataset: { t: 'MINE' }, text: 'My Association', onClick: () => switchTab('MINE') }),
    el('button', { class: 'tab-btn', type: 'button', dataset: { t: 'PUBLIC' }, text: 'Public Notices', onClick: () => switchTab('PUBLIC') })
  );

  const searchBar = el('div', { class: 'card', style: 'padding:11px 14px;display:flex;align-items:center;gap:10px;margin-bottom:14px;' },
    icon('search'),
    el('input', {
      type: 'search',
      placeholder: 'Search notice title, details, category, or division...',
      style: 'flex:1;min-width:200px;border:0;outline:none;background:transparent;font-size:14px;padding:4px 0;',
      onInput: (e) => { query = e.target.value; paint(); },
    })
  );

  const host = el('div');
  container.append(tabs, searchBar, host);

  function switchTab(t) {
    activeTab = t;
    tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.t === activeTab));
    paint();
  }

  function openNoticeModal(existing) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    let coverUrl = existing?.coverImageUrl || null;
    const coverStatus = el('span', { class: 'small muted', text: coverUrl ? 'Custom image attached ✓' : 'Optional thumbnail (max 5 MB)' });

    const form = el('form', { class: 'form-grid' },
      el('h3', { text: existing ? `Edit Notice — ${existing.title}` : 'Publish Notice' }),
      el('div', { class: 'field' }, el('label', { text: 'Notice Title' }), el('input', { name: 'title', value: existing?.title || '', required: true })),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' },
          el('label', { text: 'Scope' }),
          el('select', { name: 'scope' },
            el('option', { value: 'ASSOCIATION', selected: (existing?.scope || 'ASSOCIATION') === 'ASSOCIATION', text: 'Association Notice' }),
            el('option', { value: 'PUBLIC', selected: existing?.scope === 'PUBLIC', text: 'Public (All 8 Divisions)' })
          )
        ),
        el('div', { class: 'field' },
          el('label', { text: 'Category' }),
          el('select', { name: 'category' },
            Object.entries(CAT_META).map(([k, m]) => el('option', { value: k, selected: (existing?.category || 'OFFICIAL') === k, text: m.label }))
          )
        )
      ),
      associations.length ? el('div', { class: 'field' },
        el('label', { text: 'Division Association (for Association notices)' }),
        el('select', { name: 'associationId' },
          associations.map((a) => el('option', { value: a.id, selected: a.id === (existing?.associationId || myAssocId), text: a.name }))
        )
      ) : null,
      el('div', { class: 'field' }, el('label', { text: 'Details' }), el('textarea', { name: 'body', rows: 3, text: existing?.body || '', required: true })),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Action Button Label (Optional)' }), el('input', { name: 'actionLabel', value: existing?.actionLabel || '', placeholder: 'e.g. Open Volunteer Hub →' })),
        el('div', { class: 'field' }, el('label', { text: 'Action Link (#route or https://)' }), el('input', { name: 'actionUrl', value: existing?.actionUrl || '', placeholder: 'e.g. #support or https://...' }))
      ),
      el('label', { style: 'display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;' },
        el('input', { name: 'urgent', type: 'checkbox', checked: Boolean(existing?.urgent), style: 'width:18px;height:18px;min-height:18px;' }),
        'Mark as URGENT'
      ),
      el('div', { class: 'row-actions', style: 'align-items:center;' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Upload Thumbnail', onClick: () => pickImageFile((u) => { coverUrl = u; coverStatus.textContent = 'Image attached ✓'; }, (m) => toast(m, true)) }),
        coverStatus
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: existing ? 'Save Notice' : 'Publish Notice' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const payload = {
        title: fd.get('title'),
        scope: fd.get('scope'),
        category: fd.get('category'),
        associationId: fd.get('associationId') || null,
        body: fd.get('body'),
        actionLabel: fd.get('actionLabel'),
        actionUrl: fd.get('actionUrl'),
        urgent: fd.get('urgent') === 'on',
        coverImageUrl: coverUrl,
      };
      try {
        if (existing) await api.patch(`/notices/${existing.id}`, payload);
        else await api.post('/notices', payload);
        toast(existing ? 'Notice updated!' : 'Notice published!');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openDeleteModal(n) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    body.append(el('div', { class: 'stack' },
      el('h3', { text: `Delete "${n.title}"?` }),
      el('p', { class: 'small muted', text: 'This removes the notice permanently and records the action in Audit Logs.' }),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn btn-danger', type: 'button', text: 'Confirm Delete', onClick: async () => {
          await api.del(`/notices/${n.id}`);
          toast('Notice deleted');
          dlg.close();
          load();
        }})
      )
    ));
    dlg.showModal();
  }

  function paint() {
    const assocNotices = items.filter((n) => {
      const isAssocScope = n.scope === 'ASSOCIATION' || Boolean(n.associationId);
      if (!isAssocScope) return false;
      if (isGlobal && (!associationId || associationId === 'ALL')) return true;
      return !myAssocId || n.associationId === myAssocId;
    });
    const publicNotices = items.filter((n) => n.scope === 'PUBLIC' || !n.associationId);

    const unreadAssoc = assocNotices.filter((n) => !n.readByMe).length;
    const unreadPub = publicNotices.filter((n) => !n.readByMe).length;
    tabs.querySelector('[data-t="MINE"]').textContent = `My Association${unreadAssoc ? ` (${unreadAssoc})` : ''}`;
    tabs.querySelector('[data-t="PUBLIC"]').textContent = `Public Notices${unreadPub ? ` (${unreadPub})` : ''}`;

    const source = activeTab === 'MINE' ? assocNotices : publicNotices;
    const q = query.trim().toLowerCase();
    const list = source.filter((n) => !q || `${n.title} ${n.body} ${n.category} ${n.associationName}`.toLowerCase().includes(q));

    clear(host);
    if (!list.length) {
      host.append(emptyState(activeTab === 'MINE' ? 'No association notices' : 'No public notices', 'Published announcements appear here with timestamps & quick links.'));
      return;
    }

    host.append(el('div', { class: 'smart-grid' }, list.map((n) => {
      const meta = CAT_META[n.urgent ? 'URGENT' : (n.category || 'OFFICIAL')] || CAT_META.OFFICIAL;
      const href = safeActionHref(n.actionUrl);
      const isExternal = href && href.startsWith('https://');

      const headerBanner = n.coverImageUrl
        ? el('div', { class: 'assoc-cover cover-wrap', style: 'height:124px;' },
            coverMedia(n.coverImageUrl, null),
            el('span', { style: 'position:absolute;top:10px;left:12px;background:rgba(15,23,42,0.75);color:#fff;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800;', text: n.urgent ? 'URGENT' : meta.label.toUpperCase() })
          )
        : el('div', { style: `padding:14px 16px;background:${meta.grad};color:#fff;display:flex;justify-content:space-between;align-items:center;gap:10px;` },
            el('div', { style: 'display:flex;align-items:center;gap:10px;' },
              el('span', { style: 'width:36px;height:36px;border-radius:11px;background:rgba(255,255,255,0.22);display:grid;place-items:center;flex:none;' }, icon(meta.ic)),
              el('div', {},
                el('div', { style: 'font-size:12px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;', text: n.urgent ? 'URGENT NOTICE' : `${meta.label} Notice` }),
                el('div', { style: 'font-size:11.5px;opacity:0.92;font-weight:600;', text: n.associationName || 'Central (All Divisions)' })
              )
            ),
            !n.readByMe ? el('span', { style: 'background:rgba(255,255,255,0.25);padding:3px 9px;border-radius:999px;font-size:10.5px;font-weight:800;', text: 'NEW' }) : null
          );

      return el('article', { class: 'assoc-card', style: 'display:flex;flex-direction:column;min-width:0;' },
        headerBanner,
        el('div', { style: 'padding:15px 16px;display:flex;flex-direction:column;gap:8px;flex:1;' },
          el('div', { class: 'small muted', style: 'display:flex;align-items:center;gap:6px;font-weight:700;font-size:12px;' },
            icon('calendar'),
            el('span', { text: formatDateTime(n.publishedAt) })
          ),
          el('h3', { text: n.title, style: 'font-size:16.5px;line-height:1.3;' }),
          el('p', { class: 'small muted', text: n.body, style: 'line-height:1.55;' }),
          el('div', { class: 'card-foot', style: 'margin-top:auto;padding-top:10px;gap:6px;flex-wrap:wrap;' },
            el('div', { class: 'row-actions', style: 'gap:6px;' },
              href ? el('a', {
                class: 'btn btn-sm', href,
                target: isExternal ? '_blank' : null,
                rel: isExternal ? 'noopener noreferrer' : null,
                text: n.actionLabel || 'Open Link →',
              }) : null,
              !n.readByMe ? el('button', {
                class: 'btn btn-outline btn-sm', type: 'button', text: 'Mark Read',
                onClick: async () => {
                  await api.post(`/notices/${n.id}/read`);
                  n.readByMe = true;
                  toast('Marked as read');
                  paint();
                },
              }) : el('span', { class: 'pill', text: 'Read ✓' })
            ),
            canManage ? el('div', { class: 'row-actions', style: 'gap:4px;' },
              el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Edit', onClick: () => openNoticeModal(n) }),
              el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Delete', onClick: () => openDeleteModal(n) })
            ) : null
          )
        )
      );
    })));
  }

  async function load() {
    try {
      [items, associations] = await Promise.all([
        api.get('/notices', { signal }).then((x) => x || []),
        api.get('/public/associations', { signal }).then((x) => x || []).catch(() => []),
      ]);
      paint();
    } catch (err) {
      host.append(emptyState('Could not load notices', err.message));
    }
  }
  await load();
}
