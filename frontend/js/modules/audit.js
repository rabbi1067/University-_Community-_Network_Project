// Activity / Audit Logs module ↔ backend: edu.ucn.governance
// • Tracks EVERY action: logins, finance submit/approve/reject, committee, members, events, services, users
// • Every row is CLICKABLE — jumps directly to the edited/related workspace module!
// • Association filter (Global admins), live search, scrollable category pills & CSV export
import { el, clear, pageHeader, emptyState, paginationBar } from '../dom.js';

const CATEGORIES = [
  { key: 'ALL', label: 'All Activity' },
  { key: 'AUTH', label: 'Login / Auth' },
  { key: 'FINANCE', label: 'Finance' },
  { key: 'COMMITTEE', label: 'Committee' },
  { key: 'MEMBERSHIP', label: 'Members' },
  { key: 'EVENT', label: 'Events' },
  { key: 'ASSOCIATION', label: 'Associations' },
  { key: 'USER', label: 'Users' },
  { key: 'SERVICES', label: 'Services' },
];

function matchCategory(log, cat) {
  if (cat === 'ALL') return true;
  if (cat === 'SERVICES') return ['HOUSING', 'LOST_FOUND', 'CAREER', 'RESEARCH', 'BLOOD', 'VOLUNTEER', 'HELP'].includes(log.resourceType);
  return log.resourceType === cat;
}

function downloadCsv(rows) {
  const esc = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
  const header = ['Action', 'Category', 'Association', 'Actor', 'Role', 'Target', 'Details', 'Route', 'Timestamp'];
  const lines = [header.join(','), ...rows.map((r) => [
    r.action, r.resourceType, r.associationName || 'Central', r.actorName || 'System',
    r.actorRole || '', r.targetName || '', r.reason || '', r.targetRoute || '#overview', r.occurredAt || '',
  ].map(esc).join(','))];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ucn-activity-log-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function mount(container, { api, associationId, hasPermission, toast, signal }) {
  const isGlobal = hasPermission('ASSOCIATION_MANAGE') || hasPermission('ROLE_MANAGE');
  let all = [];
  let associations = [];
  let filter = 'ALL';
  let assocFilter = associationId && associationId !== 'ALL' ? associationId : 'ALL';
  let query = '';
  let lastFiltered = [];
  let page = 0;
  let pageSize = 15;

  const exportBtn = el('button', {
    class: 'btn btn-outline btn-sm', type: 'button', text: 'Export CSV',
    onClick: () => { downloadCsv(lastFiltered); toast?.(`Exported ${lastFiltered.length} activity rows`); },
  });
  container.append(pageHeader('Activity & Audit Logs', 'Click any row to open the exact module where that action happened.', exportBtn));

  const kpiHost = el('div', { class: 'smart-grid', style: 'grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin-bottom:16px;' });
  const assocSelect = isGlobal ? el('select', { class: 'scope-select', 'aria-label': 'Filter by association', onChange: (e) => { assocFilter = e.target.value; page = 0; paint(); } },
    el('option', { value: 'ALL', text: 'All Associations' })
  ) : null;

  const toolbar = el('div', { class: 'card', style: 'padding:12px 14px;display:grid;gap:10px;margin-bottom:14px;' },
    el('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;align-items:center;' },
      el('input', {
        type: 'search',
        placeholder: 'Search action, actor, role, student, event, association, or reason...',
        style: 'flex:1;min-width:220px;padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--bg);',
        onInput: (e) => { query = e.target.value; page = 0; paint(); },
      }),
      assocSelect
    ),
    el('div', { class: 'tag-scroll-row' },
      CATEGORIES.map((f) => el('button', {
        class: f.key === filter ? 'tab-btn active' : 'tab-btn',
        type: 'button', dataset: { f: f.key }, text: f.label,
        style: 'padding:5px 12px;font-size:12px;',
        onClick: () => {
          filter = f.key;
          page = 0;
          toolbar.querySelectorAll('[data-f]').forEach((b) => b.classList.toggle('active', b.dataset.f === filter));
          paint();
        },
      }))
    )
  );
  const host = el('div');
  container.append(kpiHost, toolbar, host);

  function paint() {
    clear(kpiHost);
    kpiHost.append(
      kpiCard(String(all.length), 'Total Logged Events', 'pastel-sky'),
      kpiCard(String(all.filter((x) => x.resourceType === 'FINANCE').length), 'Finance & Donations', 'pastel-sage'),
      kpiCard(String(all.filter((x) => x.resourceType === 'AUTH' || x.resourceType === 'USER' || x.resourceType === 'MEMBERSHIP').length), 'Logins & Member Actions', 'pastel-lavender'),
      kpiCard(String(all.filter((x) => /REJECT|BLOCK|SUSPEND|ARCHIV|DELETE/.test(x.action)).length), 'Critical / Removed', 'pastel-rose')
    );

    const q = query.trim().toLowerCase();
    const list = all.filter((l) => {
      const okF = matchCategory(l, filter);
      const okAssoc = assocFilter === 'ALL' || l.associationId === assocFilter;
      const okQ = !q || `${l.action} ${l.resourceType} ${l.actorName || ''} ${l.actorRole || ''} ${l.associationName || ''} ${l.targetName || ''} ${l.reason || ''}`.toLowerCase().includes(q);
      return okF && okAssoc && okQ;
    }).sort((a, b) => Date.parse(b.occurredAt || 0) - Date.parse(a.occurredAt || 0));
    lastFiltered = list;

    clear(host);
    if (!list.length) { host.append(emptyState('No matching logs', 'Try clearing search or selecting All Activity.')); return; }

    const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
    if (page >= totalPages) page = totalPages - 1;
    const paged = list.slice(page * pageSize, (page + 1) * pageSize);

    const wrap = el('div', { class: 'table-wrap card', style: 'padding:0;overflow-x:auto;' });
    const table = el('table', {},
      el('thead', {}, el('tr', {}, ['Action', 'Association', 'Actor', 'Target', 'Details', 'Time', 'Jump'].map((h) => el('th', { text: h })))),
      el('tbody', {}, paged.map((l) => {
        const bad = /REJECT|BLOCK|SUSPEND|ARCHIV|DELETE|REMOVED/.test(l.action);
        const good = /APPROVED|VERIFIED|ACTIVATED|LOGIN/.test(l.action);
        const pillCls = bad ? 'pill danger' : (good ? 'pill' : 'pill info');
        const route = l.targetRoute || '#overview';
        const tr = el('tr', {
          style: 'cursor:pointer;transition:background 0.14s;',
          title: `Open ${route}`,
          onClick: () => {
            location.hash = route.replace(/^#/, '');
            toast?.(`Opened ${route.replace(/^#/, '')}`);
          },
        },
          el('td', {}, el('span', { class: pillCls, text: l.action.replaceAll('_', ' ') })),
          el('td', {}, el('strong', { class: 'small', text: l.associationName || 'Central (All)' })),
          el('td', {},
            el('div', { class: 'small', style: 'font-weight:700;', text: l.actorName || 'System' }),
            l.actorRole ? el('small', { class: 'muted', style: 'font-size:10.5px;', text: l.actorRole.replaceAll('_', ' ') }) : null
          ),
          el('td', { class: 'small', text: l.targetName || l.resourceType }),
          el('td', { class: 'small muted', text: l.reason || '—' }),
          el('td', { class: 'small muted', style: 'white-space:nowrap;', text: new Date(l.occurredAt).toLocaleString() }),
          el('td', {}, el('span', { class: 'link', style: 'white-space:nowrap;font-size:12px;', text: `${route} →` }))
        );
        tr.addEventListener('mouseenter', () => { tr.style.background = 'var(--surface-alt)'; });
        tr.addEventListener('mouseleave', () => { tr.style.background = ''; });
        return tr;
      }))
    );
    wrap.append(table);
    host.append(
      wrap,
      paginationBar({
        total: list.length, page, pageSize, sizes: [15, 30, 50],
        onPage: (next) => { page = next; paint(); },
        onSize: (nextSize) => { pageSize = nextSize; page = 0; paint(); },
      })
    );
  }

  try {
    const qs = !isGlobal && associationId && associationId !== 'ALL' ? `?associationId=${associationId}` : '';
    const [logsRes, assocsRes] = await Promise.all([
      api.get(`/admin/audit-logs${qs}`, { signal }),
      isGlobal ? api.get('/public/associations', { signal }).catch(() => []) : Promise.resolve([]),
    ]);
    all = logsRes || [];
    associations = assocsRes || [];
    if (assocSelect) {
      associations.forEach((a) => assocSelect.append(el('option', { value: a.id, selected: a.id === assocFilter, text: a.name })));
    }
    paint();
  } catch (err) {
    host.append(emptyState('Could not load audit logs', err.message));
  }
}

function kpiCard(val, label, tint) {
  return el('div', { class: `card ${tint}`, style: 'border-color:transparent;padding:15px;' },
    el('small', { style: 'font-weight:700;opacity:0.85;', text: label }),
    el('div', { style: 'font-family:var(--font-display);font-size:24px;font-weight:700;margin-top:3px;', text: val })
  );
}
