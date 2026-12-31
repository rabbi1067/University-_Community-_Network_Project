// Committee admin module ↔ backend: edu.ucn.committee (uses shared committee-view.js hierarchy!)
import { el, clear, pageHeader, emptyState } from '../dom.js';
import { renderCommitteeHierarchy } from './committee-view.js';

const POSITIONS = [
  'President',
  'Vice President',
  'General Secretary',
  'Treasurer',
  'Joint Secretary',
  'Organizing Secretary',
  'Cultural Secretary',
  'Press & Media Secretary',
  'Sports Secretary',
  'Executive Member',
];

export async function mount(container, { api, associationId, hasPermission, toast, signal }) {
  const canManage = hasPermission('COMMITTEE_MANAGE');
  const addBtn = canManage && associationId
    ? el('button', { class: 'btn btn-sm', type: 'button', text: '+ Add Member', onClick: () => openMemberDialog(null) })
    : null;

  container.append(pageHeader('Executive Committee', '4-tier leadership hierarchy, district representation & full contacts.', addBtn));
  if (!associationId) {
    container.append(emptyState('Select an association', 'Choose an association from the top switcher to manage its committee.'));
    return;
  }

  const host = el('div');
  container.append(host);

  function openMemberDialog(existing) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: existing ? `Edit — ${existing.fullName}` : 'Add Committee Member' }),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' },
          el('label', { text: 'Position' }),
          el('select', { name: 'position' },
            POSITIONS.map((p) => el('option', { value: p, selected: (existing?.position || 'Executive Member') === p, text: p }))
          )
        ),
        el('div', { class: 'field' }, el('label', { text: 'Full Name' }), el('input', { name: 'fullName', value: existing?.fullName || '', required: true }))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Department & Batch' }), el('input', { name: 'department', value: existing?.department || '', placeholder: 'e.g. CSE · Batch 60' })),
        el('div', { class: 'field' }, el('label', { text: 'District' }), el('input', { name: 'district', value: existing?.district || '', placeholder: 'e.g. Gazipur' }))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Phone Number' }), el('input', { name: 'phone', value: existing?.phone || '', placeholder: '01XXXXXXXXX' })),
        el('div', { class: 'field' }, el('label', { text: 'WhatsApp Number' }), el('input', { name: 'whatsapp', value: existing?.whatsapp || '', placeholder: '8801XXXXXXXXX' }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Email Address' }), el('input', { name: 'email', type: 'email', value: existing?.email || '' })),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Facebook URL' }), el('input', { name: 'facebookUrl', type: 'url', value: existing?.facebookUrl || '', placeholder: 'https://facebook.com/...' })),
        el('div', { class: 'field' }, el('label', { text: 'LinkedIn URL' }), el('input', { name: 'linkedinUrl', type: 'url', value: existing?.linkedinUrl || '', placeholder: 'https://linkedin.com/in/...' }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Short Bio / Message (shown on President banner)' }), el('textarea', { name: 'bio', rows: 2, text: existing?.bio || '' })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: existing ? 'Save Changes' : 'Save Member' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const payload = Object.fromEntries(new FormData(form));
        if (existing) {
          await api.patch(`/associations/${associationId}/committee/members/${existing.id}`, payload);
          toast('Committee member updated');
        } else {
          await api.post(`/associations/${associationId}/committee/members`, payload);
          toast('Committee member added');
        }
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function confirmDelete(m) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    body.append(el('div', { class: 'stack' },
      el('h3', { text: `Remove ${m.fullName}?` }),
      el('p', { class: 'small muted', text: `Ends ${m.position} role and logs this action in Audit Logs.` }),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn btn-danger', type: 'button', text: 'Confirm Remove', onClick: async () => {
          try {
            await api.del(`/associations/${associationId}/committee/members/${m.id}`);
            toast('Member removed');
            dlg.close();
            load();
          } catch (err) { toast(err.message, true); }
        }})
      )
    ));
    dlg.showModal();
  }

  async function load() {
    clear(host);
    try {
      const [terms, members] = await Promise.all([
        api.get(`/associations/${associationId}/committee/terms`, { signal }).catch(() => []),
        api.get(`/associations/${associationId}/committee/members`, { signal }).catch(() => []),
      ]);
      renderCommitteeHierarchy(host, {
        terms,
        members,
        canManage,
        onEdit: (m) => openMemberDialog(m),
        onDelete: (m) => confirmDelete(m),
      });
    } catch (err) {
      host.append(emptyState('Could not load committee', err.message));
    }
  }

  await load();
}
