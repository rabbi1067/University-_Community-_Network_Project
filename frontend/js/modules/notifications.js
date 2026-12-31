// Notifications Center ↔ backend: edu.ucn.notification
// Unread / All tabs + pastel category icon bubbles + individual & bulk Mark Read + live sidebar badge sync!
import { el, clear, pageHeader, emptyState } from '../dom.js';
import { icon } from '../icons.js';

const CAT_META = {
  BLOOD:        { ic: 'drop',     tint: 'rose' },
  EVENT:        { ic: 'calendar', tint: 'sky' },
  VERIFICATION: { ic: 'check',    tint: '' },
  SYSTEM:       { ic: 'bell',     tint: 'lavender' },
};

export async function mount(container, { api, toast, signal }) {
  let items = [];
  let filter = 'ALL';

  const readAllBtn = el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Mark all read', onClick: async () => {
    try {
      await api.post('/notifications/read-all');
      toast('All notifications marked read');
      window.dispatchEvent(new Event('ucn-notifications-updated'));
      load();
    } catch (e) { toast(e.message, true); }
  }});

  container.append(pageHeader('Notifications', 'Stay updated on blood matches, events, approvals, and system alerts.', readAllBtn));

  const tabs = el('div', { class: 'hub-tabs' },
    ['ALL', 'UNREAD'].map((f) => el('button', {
      class: f === filter ? 'tab-btn active' : 'tab-btn',
      type: 'button', dataset: { f },
      text: f === 'ALL' ? 'All' : 'Unread',
      onClick: () => {
        filter = f;
        tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.f === filter));
        paint();
      },
    }))
  );
  const host = el('div');
  container.append(tabs, host);

  function paint() {
    clear(host);
    const unread = items.filter((n) => !n.readAt).length;
    const uBtn = tabs.querySelector('[data-f="UNREAD"]');
    if (uBtn) uBtn.textContent = `Unread (${unread})`;

    const list = filter === 'UNREAD' ? items.filter((n) => !n.readAt) : items;
    if (!list.length) {
      host.append(emptyState(filter === 'UNREAD' ? 'All caught up!' : 'No notifications yet', 'New activity alerts appear here.'));
      return;
    }

    host.append(el('div', { class: 'stack' }, list.map((n) => {
      const meta = CAT_META[n.category] || CAT_META.SYSTEM;
      return el('article', {
        class: 'card',
        style: `display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;${n.readAt ? 'opacity:0.78;' : 'border-left:4px solid var(--primary);'}`,
      },
        el('div', { style: 'display:flex;gap:12px;align-items:flex-start;min-width:0;flex:1;' },
          el('span', { class: meta.tint ? `bubble ${meta.tint}` : 'bubble' }, icon(meta.ic)),
          el('div', { style: 'min-width:0;' },
            el('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;' },
              el('h3', { text: n.title }),
              !n.readAt ? el('span', { class: 'pill danger', style: 'font-size:10px;padding:2px 7px;', text: 'NEW' }) : null
            ),
            el('p', { class: 'small muted', text: n.safeBody, style: 'margin-top:3px;' }),
            n.createdAt ? el('small', { class: 'muted', text: new Date(n.createdAt).toLocaleString(), style: 'display:block;margin-top:4px;font-size:11.5px;' }) : null
          )
        ),
        !n.readAt ? el('button', {
          class: 'btn btn-outline btn-sm', type: 'button', text: 'Mark read',
          onClick: async () => {
            try {
              await api.post(`/notifications/${n.id}/read`);
              n.readAt = new Date().toISOString();
              window.dispatchEvent(new Event('ucn-notifications-updated'));
              paint();
            } catch (e) { toast(e.message, true); }
          },
        }) : null
      );
    })));
  }

  async function load() {
    try {
      items = (await api.get('/notifications', { signal })) || [];
      paint();
    } catch (err) {
      host.append(emptyState('Could not load notifications', err.message));
    }
  }
  await load();
}
