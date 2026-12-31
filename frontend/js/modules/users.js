// Admin User & Multi-Division Role Management
// • Pastel KPI summary + Role Filter Tags (Super Admin, Central Admin, President, Assoc. Admin, Committee, Student, Alumni)
// • Direct Edit, Role Assignment, and Suspend / Activate actions via clean modals!
import { el, clear, pageHeader, statusPill, dataTable, emptyState } from '../dom.js';

function initials(name) {
  return String(name || 'U').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

const ROLE_OPTIONS = [
  { code: 'STUDENT',           label: 'Student' },
  { code: 'ALUMNI',            label: 'Alumni' },
  { code: 'COMMITTEE_MEMBER',  label: 'Committee Member' },
  { code: 'PRESIDENT',         label: 'President' },
  { code: 'BLOOD_COORDINATOR', label: 'Blood Coordinator' },
  { code: 'VOLUNTEER_LEAD',    label: 'Volunteer Lead' },
  { code: 'ASSOCIATION_ADMIN', label: 'Association Admin' },
  { code: 'CENTRAL_ADMIN',     label: 'Central Admin' },
  { code: 'SUPER_ADMIN',       label: 'Super Admin' },
];

const ROLE_TAGS = [
  { key: 'ALL', label: 'All' },
  { key: 'SUPER_ADMIN', label: 'Super Admin' },
  { key: 'CENTRAL_ADMIN', label: 'Central Admin' },
  { key: 'ASSOCIATION_ADMIN', label: 'Assoc. Admin' },
  { key: 'PRESIDENT', label: 'President' },
  { key: 'COMMITTEE_MEMBER', label: 'Committee' },
  { key: 'STUDENT', label: 'Student' },
  { key: 'ALUMNI', label: 'Alumni' },
];

export async function mount(container, { api, me, toast, signal }) {
  const isSuper = Boolean(me?.roles?.includes('SUPER_ADMIN'));
  const assignableRoles = isSuper
    ? ROLE_OPTIONS
    : ROLE_OPTIONS.filter((r) => r.code !== 'SUPER_ADMIN' && r.code !== 'CENTRAL_ADMIN');
  let all = [];
  let associations = [];
  let filterText = '';
  let roleFilter = 'ALL';

  const kpiHost = el('div', { class: 'grid-4', style: 'margin-bottom:14px;' });
  const search = el('input', { type: 'search', placeholder: 'Search name, email, phone, ID, or division...', style: 'flex:1;min-width:220px;max-width:420px;padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--bg);' });
  const tagRow = el('div', { class: 'row-actions', style: 'gap:6px;flex-wrap:wrap;' },
    ROLE_TAGS.map((t) => el('button', {
      class: t.key === roleFilter ? 'tab-btn active' : 'tab-btn',
      type: 'button', dataset: { role: t.key }, text: t.label,
      onClick: () => {
        roleFilter = t.key;
        tagRow.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.role === roleFilter));
        paint();
      },
    }))
  );
  const filterPanel = el('div', { class: 'card', style: 'padding:12px 14px;display:grid;gap:10px;margin-bottom:14px;' },
    search,
    tagRow
  );
  const host = el('div');

  container.append(
    pageHeader('Users & Role Management', 'Edit accounts, assign roles, suspend, or remove users.'),
    kpiHost,
    filterPanel,
    host
  );

  function openEditDialog(u) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Edit ${u.displayName}` }),
      field('Email (Admin editable)', 'email', u.email || '', 'email'),
      el('div', { class: 'form-row-2' },
        field('Phone', 'phone', u.phone || ''),
        field('Student ID', 'studentNumber', u.studentNumber || '')
      ),
      field('Display Name', 'displayName', u.displayName || ''),
      el('div', { class: 'field' },
        el('label', { text: 'Account Status' }),
        el('select', { name: 'status' },
          ['ACTIVE', 'SUSPENDED', 'BLOCKED', 'DEACTIVATED'].map((s) => el('option', { value: s, selected: u.status === s, text: s }))
        )
      ),
      field('Audit Reason', 'reason', 'Admin update'),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Save Changes' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.patch(`/admin/users/${u.userId}`, Object.fromEntries(new FormData(form)));
        toast('User updated'); dlg.close(); load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openRoleDialog(u) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Assign Role — ${u.displayName}` }),
      el('div', { class: 'field' },
        el('label', { text: 'Role' }),
        el('select', { name: 'roleCode' },
          assignableRoles.map((r) => el('option', { value: r.code, selected: u.roleCode === r.code, text: r.label }))
        )
      ),
      el('div', { class: 'field' },
        el('label', { text: 'Division Association Scope' }),
        el('select', { name: 'associationName' },
          el('option', { value: 'Central (All Divisions)', selected: u.associationName === 'Central (All Divisions)', text: 'Central (All Divisions)' }),
          associations.map((a) => el('option', { value: a.name, selected: u.associationName === a.name, text: a.name }))
        )
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Assign Role' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post(`/admin/users/${u.userId}/role`, Object.fromEntries(new FormData(form)));
        toast(`Role updated for ${u.displayName}`);
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openStatusModal(u, mode) {
    const isActivate = mode === 'activate';
    const isBlock = mode === 'block';
    const label = isActivate ? 'Activate' : isBlock ? 'Block User' : 'Suspend User';
    const title = `${isActivate ? 'Reactivate' : isBlock ? 'Block' : 'Suspend'} ${u.displayName}`;
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: title }),
      el('p', { class: 'small muted', text: isBlock ? 'Blocks this account from signing in or interacting across all associations.' : isActivate ? 'Restores full active account access.' : 'Temporarily pauses account access until reactivated.' }),
      el('div', { class: 'field' }, el('label', { text: 'Reason (audit logged)' }), el('textarea', { name: 'reason', rows: 2, required: true, placeholder: isActivate ? 'Issue resolved' : 'Reason for action...' })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: isActivate ? 'btn' : 'btn btn-danger', type: 'submit', text: label })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post(`/admin/users/${u.userId}/${mode}`, Object.fromEntries(new FormData(form)));
        toast(`${u.displayName} ${isActivate ? 'reactivated' : isBlock ? 'blocked' : 'suspended'}`);
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openDeleteModal(u) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Delete User — ${u.displayName}` }),
      el('p', { class: 'small muted', text: `This permanently removes ${u.email} from the workspace and logs the deletion in Audit Logs.` }),
      el('div', { class: 'field' }, el('label', { text: 'Confirmation Reason' }), el('textarea', { name: 'reason', rows: 2, required: true, placeholder: 'Reason for deleting this user...' })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn btn-danger', type: 'submit', text: 'Confirm Delete' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const reason = String(new FormData(form).get('reason') || '').trim();
      try {
        await api.del(`/admin/users/${u.userId}?reason=${encodeURIComponent(reason)}`);
        toast(`${u.displayName} deleted`);
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function paint() {
    clear(kpiHost);
    const admins = all.filter((u) => ['SUPER_ADMIN', 'CENTRAL_ADMIN', 'ASSOCIATION_ADMIN', 'PRESIDENT'].includes(u.roleCode)).length;
    const students = all.filter((u) => u.roleCode === 'STUDENT').length;
    const suspended = all.filter((u) => u.status === 'SUSPENDED' || u.status === 'BLOCKED').length;
    kpiHost.append(
      miniKpi(String(all.length), 'Total Users', 'pastel-sky'),
      miniKpi(String(admins), 'Admins & Presidents', 'pastel-lavender'),
      miniKpi(String(students), 'Students', 'pastel-sage'),
      miniKpi(String(suspended), 'Suspended / Blocked', 'pastel-rose')
    );

    clear(host);
    const q = filterText.trim().toLowerCase();
    const list = all.filter((u) => {
      const okRole = roleFilter === 'ALL' || (u.roleCode || 'STUDENT') === roleFilter;
      const okQ = !q || `${u.displayName} ${u.email} ${u.phone} ${u.studentNumber} ${u.roleCode} ${u.associationName}`.toLowerCase().includes(q);
      return okRole && okQ;
    });

    if (!list.length) {
      host.append(emptyState('No users match this filter', 'Try selecting "All" or clearing search.'));
      return;
    }

    const rows = list.map((u) => {
      const roleCls =
        u.roleCode === 'SUPER_ADMIN' ? 'pill danger' :
        u.roleCode === 'PRESIDENT' || u.roleCode === 'ASSOCIATION_ADMIN' ? 'pill' :
        u.roleCode === 'CENTRAL_ADMIN' ? 'pill warn' : 'pill info';
      return el('tr', {},
        el('td', {}, el('div', { class: 'user-cell' },
          el('div', { class: 'avatar', text: initials(u.displayName) }),
          el('div', {}, el('strong', { text: u.displayName || '—' }), el('small', { text: u.studentNumber || '—' }))
        )),
        el('td', {}, el('div', { class: 'small', text: u.email }), el('small', { class: 'muted', text: u.phone || '' })),
        el('td', {},
          el('span', { class: roleCls, text: (u.roleCode || 'STUDENT').replaceAll('_', ' ') }),
          el('div', { class: 'small muted', text: u.associationName || '', style: 'margin-top:2px;' })
        ),
        el('td', {}, statusPill(u.status)),
        el('td', {},
          (() => {
            const protectedTarget = u.roleCode === 'SUPER_ADMIN' || (u.roleCode === 'CENTRAL_ADMIN' && !isSuper);
            if (protectedTarget) {
              return el('span', { class: 'pill warn', text: u.roleCode === 'SUPER_ADMIN' ? 'Super Protected' : 'Super Admin Only' });
            }
            return el('div', { class: 'row-actions', style: 'justify-content:flex-start;gap:5px;flex-wrap:wrap;min-width:210px;' },
              el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Edit', onClick: () => openEditDialog(u) }),
              el('button', { class: 'btn btn-sm', type: 'button', text: 'Role', onClick: () => openRoleDialog(u) }),
              el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: u.status === 'SUSPENDED' || u.status === 'BLOCKED' ? 'Activate' : 'Suspend', onClick: () => openStatusModal(u, u.status === 'SUSPENDED' || u.status === 'BLOCKED' ? 'activate' : 'suspend') }),
              u.status !== 'BLOCKED'
                ? el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Block', onClick: () => openStatusModal(u, 'block') })
                : null,
              el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Delete', onClick: () => openDeleteModal(u) })
            );
          })()
        )
      );
    });
    host.append(dataTable(['User', 'Contact', 'Role & Division', 'Account', 'Actions'], rows));
  }

  async function load() {
    clear(host);
    try {
      const [page, assocs] = await Promise.all([
        api.get('/admin/users?page=0&size=50', { signal }),
        api.get('/public/associations', { signal }).catch(() => []),
      ]);
      all = page?.items || [];
      associations = assocs || [];
      paint();
    } catch (err) {
      host.append(emptyState('Could not load users', err.message));
    }
  }

  search.addEventListener('input', () => { filterText = search.value; paint(); });
  await load();
}

function field(label, name, value, type = 'text') {
  return el('div', { class: 'field' }, el('label', { text: label }), el('input', { name, type, value }));
}
function miniKpi(val, label, tint) {
  return el('div', { class: `card ${tint}`, style: 'border-color:transparent;padding:13px 15px;' },
    el('small', { style: 'font-weight:700;opacity:0.85;', text: label }),
    el('div', { style: 'font-family:var(--font-display);font-size:22px;font-weight:700;margin-top:2px;', text: val })
  );
}
