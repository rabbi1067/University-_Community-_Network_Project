// Members module ↔ backend: edu.ucn.membership
// Full Admin controls: Search, Filter, Approve, Reject, Edit, Suspend, Block, and Reactivate (no browser prompt()!)
import { el, clear, pageHeader, statusPill, dataTable, emptyState, confirmDeleteModal, iconActionBtn, paginationBar } from '../dom.js';
import { icon } from '../icons.js';

function initials(name) {
  return String(name || 'M').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

export async function mount(container, { api, associationId, hasPermission, toast, signal }) {
  const isGlobal = hasPermission('ASSOCIATION_MANAGE') || hasPermission('ROLE_MANAGE');
  const isAllScope = !associationId || associationId === 'ALL';
  const canReadScope = hasPermission('MEMBERS_READ') && (Boolean(associationId) || isGlobal);
  const canDecide = hasPermission('MEMBERS_DECIDE') && (Boolean(associationId) || isGlobal);

  let all = [];
  let statusFilter = 'ALL';
  let query = '';
  let page = 0;
  let pageSize = 10;

  container.append(pageHeader(
    'Members',
    canReadScope
      ? (isAllScope ? 'Super Admin view: manage member requests & active members across all 8 divisions.' : 'Approve, edit, suspend, block, delete, or reactivate members inside your scoped division.')
      : 'Your personal membership applications.'
  ));

  const filterBar = canReadScope ? el('div', { class: 'card', style: 'padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;' },
    el('input', { type: 'search', placeholder: 'Search name, email, phone, role, district, or Member #...', style: 'flex:1;min-width:220px;padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--bg);', onInput: (e) => { query = e.target.value; page = 0; paint(); } }),
    el('div', { class: 'row-actions', style: 'gap:6px;' },
      ['ALL', 'PENDING', 'APPROVED', 'SUSPENDED', 'BLOCKED'].map((s) =>
        el('button', {
          class: s === statusFilter ? 'tab-btn active' : 'tab-btn',
          type: 'button', dataset: { s },
          text: s === 'ALL' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase(),
          onClick: () => {
            statusFilter = s;
            page = 0;
            filterBar.querySelectorAll('[data-s]').forEach((b) => b.classList.toggle('active', b.dataset.s === statusFilter));
            paint();
          },
        })
      )
    )
  ) : null;

  const kpiHost = canReadScope ? el('div', { class: 'grid-4', style: 'margin-bottom:14px;' }) : null;
  const host = el('div');
  container.append(...[kpiHost, filterBar, host].filter(Boolean));

  function openReasonModal(title, desc, actionLabel, variant, onConfirm) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: title }),
      el('p', { class: 'small muted', text: desc }),
      el('div', { class: 'field' },
        el('label', { text: 'Reason (recorded in audit log)' }),
        el('textarea', { name: 'reason', rows: 2, required: true, placeholder: 'Enter clear reason...' })
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: `btn ${variant || ''}`.trim(), type: 'submit', text: actionLabel })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const reason = new FormData(form).get('reason').toString().trim();
      if (!reason) return;
      await onConfirm(reason);
      dlg.close();
    });
    body.append(form);
    dlg.showModal();
  }

  async function openRoleModal(m) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    let roles = [];
    try {
      roles = (await api.get('/memberships/delegatable-roles', { signal })) || [];
    } catch { roles = []; }
    if (!roles.length) {
      roles = [
        { code: 'STUDENT', label: 'Member (Student)', summary: 'Standard verified member access' },
        { code: 'COMMITTEE_MEMBER', label: 'Committee Member', summary: 'Events, volunteers & submit finance' },
        { code: 'TREASURER', label: 'Treasurer', summary: 'Manage & peer-verify division finance' },
        { code: 'EVENT_COORDINATOR', label: 'Event Coordinator', summary: 'Events, campaigns, volunteers & notices' },
        { code: 'REPRESENTATIVE', label: 'Representative', summary: 'District/batch care & welfare coordination' },
        { code: 'MODERATOR', label: 'Division Moderator', summary: 'Moderate community feed, blog & welfare' },
      ];
    }
    const currentRole = m.roleCode || m.delegatedRole || 'STUDENT';
    const select = el('select', { name: 'roleCode' },
      roles.map((r) => el('option', { value: r.code, selected: r.code === currentRole, text: `${r.label}` }))
    );
    const descBox = el('div', { class: 'banner ok', style: 'margin:0;padding:10px 12px;font-size:12.5px;' });
    function syncDesc() {
      const r = roles.find((x) => x.code === select.value);
      descBox.textContent = r ? `${r.label}: ${r.summary}` : '';
    }
    select.addEventListener('change', syncDesc);
    syncDesc();

    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Assign Division Role — ${m.displayName || m.userId}` }),
      el('p', { class: 'small muted', text: `Scoped strictly to ${m.associationName || 'this division'}. Global Admin roles cannot be assigned here.` }),
      el('div', { class: 'field' }, el('label', { text: 'Community Role' }), select),
      descBox,
      el('div', { class: 'field' }, el('label', { text: 'Appointment Note (logged in Audit Logs)' }), el('input', { name: 'reason', placeholder: 'e.g. Appointed Treasurer for 2026–2027 term' })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Save Role' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const d = Object.fromEntries(new FormData(form));
        await api.post(`/memberships/${m.id}/role`, d);
        toast(`${m.displayName} is now ${d.roleCode.replaceAll('_', ' ')}`);
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openEditModal(m) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Edit Member — ${m.displayName || m.userId}` }),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Full Name' }), el('input', { name: 'displayName', value: m.displayName || '', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Member #' }), el('input', { name: 'membershipNumber', value: m.membershipNumber || '' }))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Email' }), el('input', { name: 'email', type: 'email', value: m.email && m.email !== '—' ? m.email : '' })),
        el('div', { class: 'field' }, el('label', { text: 'Phone' }), el('input', { name: 'phone', value: m.phone && m.phone !== '—' ? m.phone : '' }))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'District' }), el('input', { name: 'district', value: m.district || '', placeholder: 'e.g. Naogaon' })),
        el('div', { class: 'field' }, el('label', { text: 'Upazila / Thana' }), el('input', { name: 'upazila', value: m.upazila || '', placeholder: 'e.g. Naogaon Sadar' }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Admin Note / Reason' }), el('input', { name: 'reason', value: m.reason || '' })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Save Changes' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.patch(`/memberships/${m.id}`, Object.fromEntries(new FormData(form)));
        toast('Member details updated');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function paint() {
    clear(host);
    if (kpiHost) {
      clear(kpiHost);
      const pend = all.filter((x) => x.status === 'PENDING').length;
      const appr = all.filter((x) => x.status === 'APPROVED').length;
      const susp = all.filter((x) => x.status === 'SUSPENDED' || x.status === 'BLOCKED').length;
      kpiHost.append(
        miniKpi(String(all.length), 'Total Members', 'pastel-sky'),
        miniKpi(String(pend), 'Pending Review', 'pastel-gold'),
        miniKpi(String(appr), 'Approved Active', 'pastel-sage'),
        miniKpi(String(susp), 'Suspended / Blocked', 'pastel-rose')
      );
    }
    if (!canReadScope) {
      const rows = all.map((m) => el('tr', {},
        el('td', { text: m.membershipNumber || '—' }),
        el('td', { text: m.associationId.slice(0, 8) }),
        el('td', {}, statusPill(m.status)),
        el('td', { text: m.reason || '—' })
      ));
      host.append(dataTable(['Member #', 'Association', 'Status', 'Reason'], rows));
      return;
    }

    const q = query.trim().toLowerCase();
    const list = all.filter((m) => {
      const okStatus = statusFilter === 'ALL' || m.status === statusFilter;
      const okQ = !q || `${m.displayName} ${m.email} ${m.phone} ${m.membershipNumber} ${m.roleCode || ''} ${m.district} ${m.upazila} ${m.associationName}`.toLowerCase().includes(q);
      return okStatus && okQ;
    }).sort((a, b) => Date.parse(b.createdAt || b.updatedAt || 0) - Date.parse(a.createdAt || a.updatedAt || 0));

    if (!list.length) {
      host.append(emptyState('No matching members', 'Try another filter or search keyword.'));
      return;
    }

    const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
    if (page >= totalPages) page = totalPages - 1;
    const paged = list.slice(page * pageSize, (page + 1) * pageSize);

    const rows = paged.map((m) => {
      const actions = el('div', { class: 'row-actions-inline' });
      if (canDecide) {
        if (m.status === 'PENDING') {
          actions.append(
            iconActionBtn(icon('check'), `Approve ${m.displayName}`, 'primary', async () => {
              try { await api.post(`/memberships/${m.id}/approve`, { reason: 'Approved by admin' }); toast(`${m.displayName} approved`); load(); }
              catch (e) { toast(e.message, true); }
            }),
            iconActionBtn(icon('x'), `Reject ${m.displayName}`, 'danger', () =>
              openReasonModal(`Reject ${m.displayName}`, 'The student will see this rejection reason.', 'Reject', 'btn-danger', async (reason) => {
                try { await api.post(`/memberships/${m.id}/reject`, { reason }); toast('Application rejected'); load(); }
                catch (e) { toast(e.message, true); }
              })
            )
          );
        } else if (m.status === 'APPROVED') {
          actions.append(
            iconActionBtn(icon('shield'), `Assign role to ${m.displayName}`, 'primary', () => openRoleModal(m)),
            iconActionBtn(icon('edit'), `Edit ${m.displayName}`, '', () => openEditModal(m)),
            iconActionBtn(icon('pause'), `Suspend ${m.displayName}`, 'warn', () =>
              openReasonModal(`Suspend ${m.displayName}`, 'Temporarily pauses member privileges.', 'Suspend', 'btn-danger', async (reason) => {
                try { await api.post(`/memberships/${m.id}/suspend`, { reason }); toast(`${m.displayName} suspended`); load(); }
                catch (e) { toast(e.message, true); }
              })
            ),
            iconActionBtn(icon('ban'), `Block ${m.displayName}`, 'danger', () =>
              openReasonModal(`Block ${m.displayName}`, 'Blocks this member from association actions until reactivated.', 'Block Member', 'btn-danger', async (reason) => {
                try { await api.post(`/memberships/${m.id}/block`, { reason }); toast(`${m.displayName} blocked`); load(); }
                catch (e) { toast(e.message, true); }
              })
            )
          );
        } else if (m.status === 'SUSPENDED' || m.status === 'BLOCKED') {
          actions.append(
            iconActionBtn(icon('play'), `Reactivate ${m.displayName}`, 'primary', async () => {
              try { await api.post(`/memberships/${m.id}/reactivate`, { reason: 'Reactivated by admin' }); toast(`${m.displayName} reactivated`); load(); }
              catch (e) { toast(e.message, true); }
            }),
            iconActionBtn(icon('edit'), `Edit ${m.displayName}`, '', () => openEditModal(m))
          );
        } else {
          actions.append(iconActionBtn(icon('edit'), `Edit ${m.displayName}`, '', () => openEditModal(m)));
        }
        actions.append(iconActionBtn(icon('trash'), `Delete ${m.displayName}`, 'danger', () =>
          confirmDeleteModal({
            title: `Delete Member — ${m.displayName}`,
            description: 'Permanently removes this membership record and logs the action in Audit Logs.',
            requireReason: true,
            confirmLabel: 'Delete Member',
            onConfirm: async () => {
              await api.del(`/memberships/${m.id}`);
              toast(`${m.displayName} removed`);
              load();
            },
          })
        ));
      }

      const locLabel = [m.district, m.upazila].filter(Boolean).join(' · ') || '—';
      const roleLabel = String(m.roleCode || m.delegatedRole || 'STUDENT').replaceAll('_', ' ');
      const roleTint = roleLabel.includes('TREASURER') ? 'pastel-gold'
        : roleLabel.includes('COORDINATOR') ? 'pastel-sky'
        : roleLabel.includes('MODERATOR') ? 'pastel-lavender'
        : roleLabel.includes('COMMITTEE') || roleLabel.includes('REPRESENTATIVE') ? 'pastel-sage'
        : '';
      return el('tr', {},
        el('td', {}, el('div', { class: 'user-cell' },
          el('div', { class: 'avatar', text: initials(m.displayName) }),
          el('div', {}, el('strong', { text: m.displayName || m.userId.slice(0, 8) }), el('small', { text: m.membershipNumber || 'Pending #' }))
        )),
        el('td', {}, el('div', { class: 'small', text: m.email || '—' }), el('small', { class: 'muted', text: m.phone || '' })),
        el('td', {}, el('div', { class: 'small', style: 'font-weight:700;', text: m.associationName || '—' }), el('small', { class: 'muted', text: locLabel })),
        el('td', {}, el('span', { class: `pill ${roleTint}`.trim(), text: roleLabel })),
        el('td', {}, statusPill(m.status)),
        el('td', { class: 'small muted', text: m.reason || '—' }),
        el('td', {}, actions)
      );
    });

    host.append(
      dataTable(['Member', 'Contact', 'Association & District', 'Role', 'Status', 'Note', 'Actions'], rows),
      paginationBar({
        total: list.length, page, pageSize,
        onPage: (next) => { page = next; paint(); },
        onSize: (nextSize) => { pageSize = nextSize; page = 0; paint(); },
      })
    );
  }

  async function load() {
    clear(host);
    try {
      if (canReadScope) {
        const endpoint = isAllScope
          ? '/admin/members?associationId=ALL'
          : `/associations/${associationId}/members?page=0&size=50`;
        const page = await api.get(endpoint, { signal });
        all = page?.items || [];
      } else {
        all = (await api.get('/me/memberships', { signal })) || [];
      }
      paint();
    } catch (err) {
      host.append(emptyState('Could not load members', err.message));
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
