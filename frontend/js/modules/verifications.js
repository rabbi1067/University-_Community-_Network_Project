// Student Verifications — Polished full-width Admin approval gate with search & avatars
import { el, clear, pageHeader, statusPill, dataTable, emptyState } from '../dom.js';

function initials(name) {
  return String(name || 'U').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

export async function mount(container, { api, toast, signal }) {
  let all = [];
  let filterText = '';
  let statusFilter = 'UNDER_REVIEW';

  const host = el('div');
  const search = el('input', { type: 'search', placeholder: 'Search by name, email, or student ID...' });
  const select = el('select', { class: 'scope-select' },
    ['UNDER_REVIEW', 'VERIFIED', 'REJECTED'].map((s) => el('option', { value: s, text: s.replaceAll('_', ' ') }))
  );

  container.append(
    pageHeader('Student Verifications', 'Approve or reject new student accounts.'),
    el('div', { class: 'toolbar' }, search, select),
    host
  );

  function paint() {
    clear(host);
    const q = filterText.trim().toLowerCase();
    const list = all.filter((u) => !q || u.displayName?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q) || u.studentNumber?.toLowerCase().includes(q));
    const rows = list.map((u) => el('tr', {},
      el('td', {}, el('div', { class: 'user-cell' },
        el('div', { class: 'avatar soft', text: initials(u.displayName) }),
        el('div', {}, el('strong', { text: u.displayName }), el('small', { text: u.studentNumber }))
      )),
      el('td', { text: u.email }),
      el('td', { text: u.phone || '—' }),
      el('td', {}, statusPill(u.verificationStatus)),
      el('td', {}, u.verificationStatus === 'UNDER_REVIEW'
        ? el('div', { class: 'row-actions' },
            el('button', { class: 'btn btn-sm', type: 'button', text: 'Accept', onClick: async () => {
              try { await api.post(`/admin/verifications/${u.userId}/approve`, { reason: 'Verified by admin' }); toast('Student accepted'); load(); }
              catch (e) { toast(e.message, true); }
            }}),
            el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Reject', onClick: () => {
              const dlg = document.getElementById('modal-host');
              const body = document.getElementById('modal-content');
              clear(body);
              const form = el('form', { class: 'form-grid' },
                el('h3', { text: `Reject ${u.displayName}` }),
                el('div', { class: 'field' }, el('label', { text: 'Rejection Reason' }), el('textarea', { name: 'reason', rows: 2, required: true, placeholder: 'e.g. Blurry or missing student ID proof' })),
                el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
                  el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
                  el('button', { class: 'btn btn-danger', type: 'submit', text: 'Reject' })
                )
              );
              form.addEventListener('submit', async (ev) => {
                ev.preventDefault();
                try {
                  await api.post(`/admin/verifications/${u.userId}/reject`, Object.fromEntries(new FormData(form)));
                  toast('Student rejected');
                  dlg.close();
                  load();
                } catch (e) { toast(e.message, true); }
              });
              body.append(form);
              dlg.showModal();
            }})
          )
        : el('span', { class: 'small muted', text: u.verificationReason || 'Reviewed' })
      )
    ));
    host.append(dataTable(['Student', 'University Email', 'Phone', 'Status', 'Action'], rows));
  }

  async function load() {
    clear(host);
    try {
      const page = await api.get(`/admin/verifications?status=${statusFilter}&page=0&size=50`, { signal });
      all = page?.items || [];
      paint();
    } catch (err) {
      host.append(emptyState('Could not load queue', err.message));
    }
  }

  search.addEventListener('input', () => { filterText = search.value; paint(); });
  select.addEventListener('change', () => { statusFilter = select.value; load(); });
  await load();
}
