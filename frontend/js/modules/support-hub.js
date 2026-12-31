// Welfare & Blood Hub — focused 3 tabs (Official Groups moved into My Association!)
import { el, clear, pageHeader } from '../dom.js';

const TABS = [
  { id: 'blood',      label: 'Blood Calls', loader: () => import('./blood.js') },
  { id: 'help',       label: 'Help Center', loader: () => import('./help.js') },
  { id: 'volunteers', label: 'Volunteers',  loader: () => import('./volunteers.js') },
];

export async function mount(container, ctx) {
  container.append(pageHeader('Welfare & Blood', 'Blood calls, help center, and volunteer drives.'));
  const tabBar = el('div', { class: 'hub-tabs', role: 'tablist' });
  const body = el('div');
  container.append(tabBar, body);

  let active = TABS[0].id;

  async function select(tabId) {
    active = tabId;
    tabBar.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.id === active));
    clear(body);
    const mod = await TABS.find((t) => t.id === active).loader();
    await mod.mount(body, ctx);
  }

  for (const t of TABS) {
    tabBar.append(el('button', {
      class: t.id === active ? 'tab-btn active' : 'tab-btn',
      type: 'button',
      dataset: { id: t.id },
      text: t.label,
      onClick: () => select(t.id),
    }));
  }

  await select(active);
}
