// Student Services Hub — clean segmented tabs that lazy-load the 6 exact 1-to-1 modules (F31–F36)
import { el, clear, pageHeader } from '../dom.js';

const TABS = [
  { id: 'career',     label: 'Career',       loader: () => import('./career.js') },
  { id: 'mentorship', label: 'Mentorship',   loader: () => import('./mentorship.js') },
  { id: 'research',   label: 'Research',     loader: () => import('./research.js') },
  { id: 'lost-found', label: 'Lost & Found', loader: () => import('./lost-found.js') },
  { id: 'housing',    label: 'Housing',      loader: () => import('./housing.js') },
];

export async function mount(container, ctx) {
  container.append(pageHeader('Student Services', 'Career, mentorship, research, lost & found, and housing.'));
  const tabBar = el('div', { class: 'hub-tabs', role: 'tablist' });
  const body = el('div');
  container.append(tabBar, body);

  let active = TABS[0].id;

  async function select(tabId) {
    active = tabId;
    tabBar.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.id === active));
    clear(body);
    const tab = TABS.find((t) => t.id === active);
    const mod = await tab.loader();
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
