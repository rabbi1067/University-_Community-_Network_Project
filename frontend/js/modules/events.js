// Events module ↔ backend: edu.ucn.event
// • Full Admin CRUD: + Add Event, Edit, Delete (with confirm modal), Change Cover, & Attendees Report modal!
// • Student Registration confirmation modal + live seat count + Alumni view-only guard!
import { el, clear, pageHeader, statusPill, dataTable, emptyState } from '../dom.js';
import { eventCover } from '../icons.js';
import { pickImageFile, coverMedia } from '../media.js';
import { openEventDetailModal } from './activity-modals.js';

export async function mount(container, { api, me, hasPermission, toast, signal }) {
  const canManage = hasPermission('EVENT_MANAGE') || hasPermission('ASSOCIATION_MANAGE');
  const isAlumni = Boolean(me?.roles?.includes('ALUMNI') && !me?.roles?.includes('SUPER_ADMIN') && !me?.roles?.includes('CENTRAL_ADMIN'));

  const addBtn = canManage
    ? el('button', { class: 'btn btn-sm', type: 'button', text: '+ Add Event', onClick: () => openEventFormModal(null) })
    : null;

  container.append(pageHeader(
    'Events',
    isAlumni
      ? 'You are viewing campus events as Verified Alumni (view-only for student-only registration).'
      : 'Create, edit, delete events or register with live seat tracking.',
    addBtn
  ));
  if (isAlumni) {
    container.append(el('div', { class: 'banner warn', text: 'Alumni accounts can browse all events and notices, but cannot participate in student-only registrations.' }));
  }

  const host = el('div');
  container.append(host);

  function openEventFormModal(existing) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    let coverUrl = existing?.coverImageUrl || null;
    const coverStatus = el('span', { class: 'small muted', text: coverUrl ? 'Cover attached ✓' : 'Optional (max 5 MB)' });
    const dateVal = existing?.startsAt ? new Date(existing.startsAt).toISOString().slice(0, 10) : new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10);

    const form = el('form', { class: 'form-grid' },
      el('h3', { text: existing ? `Edit Event — ${existing.title}` : 'Create New Event' }),
      el('div', { class: 'field' }, el('label', { text: 'Event Title' }), el('input', { name: 'title', value: existing?.title || '', required: true })),
      el('div', { class: 'field' }, el('label', { text: 'Venue' }), el('input', { name: 'venue', value: existing?.venue || '', placeholder: 'e.g. SEU Main Auditorium', required: true })),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Event Date' }), el('input', { name: 'startsAt', type: 'date', value: dateVal, required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Capacity' }), el('input', { name: 'capacity', type: 'number', min: 1, value: String(existing?.capacity || 100), required: true }))
      ),
      el('div', { class: 'field' },
        el('label', { text: 'Status' }),
        el('select', { name: 'status' }, ['PUBLISHED', 'DRAFT', 'CLOSED'].map((s) => el('option', { value: s, selected: (existing?.status || 'PUBLISHED') === s, text: s })))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Description / Purpose' }), el('textarea', { name: 'description', rows: 2, text: existing?.description || '', placeholder: 'Explain what this event is about and who should join...' })),
      el('div', { class: 'field' }, el('label', { text: 'Honored Guests & Speakers' }), el('input', { name: 'guests', value: existing?.guests || '', placeholder: 'e.g. Vice Chancellor, Alumni Lead, Faculty Advisor' })),
      el('div', { class: 'field' }, el('label', { text: 'Highlights / What to Expect' }), el('input', { name: 'highlights', value: existing?.highlights || '', placeholder: 'e.g. Live Music · Pitha Stalls · CV Review' })),
      el('div', { class: 'row-actions', style: 'align-items:center;' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Upload Cover', onClick: () => pickImageFile((u) => { coverUrl = u; coverStatus.textContent = 'Cover ready ✓'; }, (m) => toast(m, true)) }),
        coverStatus
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: existing ? 'Save Event' : 'Create Event' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      try {
        if (existing) {
          await api.patch(`/events/${existing.id}`, { ...d, capacity: Number(d.capacity), coverImageUrl: coverUrl });
          toast('Event updated!');
        } else {
          await api.post('/events', { ...d, capacity: Number(d.capacity), coverImageUrl: coverUrl });
          toast('Event created!');
        }
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openDeleteEventModal(ev) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    body.append(
      el('div', { class: 'stack' },
        el('h3', { text: `Delete Event — ${ev.title}?` }),
        el('p', { class: 'small muted', text: 'This permanently deletes the event and its registration list.' }),
        el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
          el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
          el('button', { class: 'btn btn-danger', type: 'button', text: 'Confirm Delete', onClick: async () => {
            await api.del(`/events/${ev.id}`);
            toast('Event deleted');
            dlg.close();
            load();
          }})
        )
      )
    );
    dlg.showModal();
  }

  async function openAttendeesModal(ev) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const list = (await api.get(`/events/${ev.id}/registrations`, { signal }).catch(() => [])) || [];
    body.append(
      el('h3', { text: `Registrations — ${ev.title}` }),
      el('p', { class: 'small muted', text: `${ev.registeredCount || 0} / ${ev.capacity} seats filled · ${list.length} detailed record(s)` }),
      list.length
        ? el('div', { style: 'margin-top:10px;' }, dataTable(['Name', 'Contact', 'Status'], list.map((r) => el('tr', {},
            el('td', {}, el('strong', { text: r.fullName || r.userId })),
            el('td', {}, el('div', { class: 'small', text: r.email || '—' }), el('small', { class: 'muted', text: r.phone || '' })),
            el('td', {}, statusPill(r.status))
          ))))
        : emptyState('No registrations yet', 'Attendees who register appear here.'),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;margin-top:12px;' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Close', onClick: () => dlg.close() })
      )
    );
    dlg.showModal();
  }

  function openRegisterModal(ev) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Register — ${ev.title}` }),
      el('p', { class: 'small muted', text: `${ev.venue} · ${new Date(ev.startsAt).toLocaleDateString()}` }),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Full Name' }), el('input', { name: 'fullName', value: me?.displayName || '', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Phone Number' }), el('input', { name: 'phone', value: me?.phone || '', placeholder: '01XXXXXXXXX', required: true }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'University Email' }), el('input', { type: 'email', value: me?.email || '', readonly: true, disabled: true })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Confirm Registration' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const created = await api.post(`/events/${ev.id}/registrations`, Object.fromEntries(new FormData(form)));
        toast(`Registered: ${created.status}`);
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  async function load() {
    clear(host);
    try {
      const [items, myRegs] = await Promise.all([
        api.get('/public/events', { signal }),
        api.get('/me/event-registrations', { signal }).catch(() => []),
      ]);
      if (!items?.length) { host.append(emptyState('No published events', 'Click "+ Add Event" to create one.')); return; }

      const regMap = new Map((myRegs || []).map((r) => [r.eventId, r]));

      host.append(el('div', { class: 'smart-grid' }, items.map((ev, idx) => {
        const reg = regMap.get(ev.id);
        const seatsLabel = typeof ev.registeredCount === 'number'
          ? `${ev.registeredCount} / ${ev.capacity} registered`
          : `Capacity ${ev.capacity}`;

        let actionEl;
        if (isAlumni) {
          actionEl = el('span', { class: 'pill info', text: 'Alumni View Only' });
        } else if (reg) {
          actionEl = el('div', { class: 'row-actions' },
            statusPill(reg.status),
            el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Cancel', onClick: async (e) => {
              e.stopPropagation();
              try { await api.del(`/events/${ev.id}/registrations/me`); toast('Registration cancelled'); load(); }
              catch (err) { toast(err.message, true); }
            }})
          );
        } else {
          actionEl = el('button', { class: 'btn btn-sm', type: 'button', text: 'Register Now', onClick: (e) => { e.stopPropagation(); openRegisterModal(ev); } });
        }

        return el('article', {
          class: 'assoc-card', style: 'min-width:0;display:flex;flex-direction:column;cursor:pointer;',
          onClick: () => openEventDetailModal(ev, idx, { isAlumni, onRegister: reg ? null : openRegisterModal }),
        },
          el('div', { class: 'assoc-cover cover-wrap', style: 'height:142px;flex:none;' },
            coverMedia(ev.coverImageUrl, eventCover(idx)),
            canManage ? el('button', {
              class: 'cover-edit-btn', type: 'button', text: 'Change Cover',
              onClick: (e) => {
                e.stopPropagation();
                pickImageFile(async (url) => {
                  await api.patch(`/admin/events/${ev.id}/cover`, { coverImageUrl: url });
                  ev.coverImageUrl = url; toast(`Cover updated for ${ev.title}`); load();
                }, (msg) => toast(msg, true));
              },
            }) : null
          ),
          el('div', { class: 'assoc-body', style: 'flex:1;display:flex;flex-direction:column;gap:4px;min-width:0;' },
            statusPill(ev.status),
            el('h3', { text: ev.title, style: 'margin-top:6px;word-break:break-word;line-height:1.3;' }),
            el('p', { class: 'small muted', text: ev.venue, style: 'display:block;word-break:break-word;' }),
            el('p', { class: 'small muted', text: `${new Date(ev.startsAt).toLocaleDateString()} · ${seatsLabel}`, style: 'display:block;' }),
            ev.guests ? el('p', { class: 'small muted', text: `Guests: ${String(ev.guests).slice(0, 62)}${String(ev.guests).length > 62 ? '…' : ''}`, style: 'display:block;' }) : null,
            el('div', { class: 'card-foot', style: 'margin-top:auto;padding-top:10px;flex-wrap:wrap;gap:6px;' },
              el('div', { class: 'row-actions', style: 'gap:6px;' },
                actionEl,
                el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Details', onClick: (e) => { e.stopPropagation(); openEventDetailModal(ev, idx, { isAlumni, onRegister: reg ? null : openRegisterModal }); } })
              ),
              canManage ? el('div', { class: 'row-actions', style: 'width:100%;margin-top:4px;padding-top:8px;border-top:1px solid var(--line);' },
                el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Attendees', onClick: (e) => { e.stopPropagation(); openAttendeesModal(ev); } }),
                el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Edit', onClick: (e) => { e.stopPropagation(); openEventFormModal(ev); } }),
                el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Delete', onClick: (e) => { e.stopPropagation(); openDeleteEventModal(ev); } })
              ) : null
            )
          )
        );
      })));
    } catch (err) {
      host.append(emptyState('Could not load events', err.message));
    }
  }

  await load();
}
