// Cross-Association Blood Coordination ↔ backend: edu.ucn.blood
// • Colorful, high-contrast urgent blood call cards with crisp colored headers per blood group.
// • Since this workspace requires login, requester Name, Phone, WhatsApp & Email show directly on cards
//   (public index.html homepage NEVER exposes any phone numbers or emails!).
// • Keep Consent Modal on "I can donate" + "View Donors (N)" contact drawer for Requesters & Coordinators.
import { el, clear, pageHeader, statusPill, emptyState } from '../dom.js';
import { icon, brandContactIcon } from '../icons.js';

const BLOOD_GROUPS = ['ALL', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const GROUP_THEME = {
  'O+':  { grad: 'linear-gradient(125deg,#b91c1c,#ef4444)', soft: '#fee2e2', ink: '#991b1b' },
  'O-':  { grad: 'linear-gradient(125deg,#9f1239,#e11d48)', soft: '#ffe4e6', ink: '#881337' },
  'A+':  { grad: 'linear-gradient(125deg,#be185d,#ec4899)', soft: '#fce7f3', ink: '#9d174d' },
  'A-':  { grad: 'linear-gradient(125deg,#9a3412,#ea580c)', soft: '#ffedd5', ink: '#9a3412' },
  'B+':  { grad: 'linear-gradient(125deg,#1d4ed8,#3b82f6)', soft: '#dbeafe', ink: '#1e40af' },
  'B-':  { grad: 'linear-gradient(125deg,#6d28d9,#8b5cf6)', soft: '#ede9fe', ink: '#5b21b6' },
  'AB+': { grad: 'linear-gradient(125deg,#0f766e,#14b8a6)', soft: '#ccfbf1', ink: '#115e59' },
  'AB-': { grad: 'linear-gradient(125deg,#4338ca,#6366f1)', soft: '#e0e7ff', ink: '#3730a3' },
};

export async function mount(container, { api, associationId, me, hasPermission, toast, signal }) {
  let scopeFilter = 'ALL';
  let groupFilter = 'ALL';
  let query = '';
  let calls = [];
  const canManageBlood = hasPermission('BLOOD_MANAGE');

  const host = el('div');

  const requestBtn = el('button', { class: 'btn btn-sm', type: 'button', text: '+ Request Blood', onClick: openRequestDialog });
  container.append(
    pageHeader(
      'Blood Coordination (All 8 Divisions)',
      'Urgent calls across all 8 divisions. Search or tap a group.',
      requestBtn
    )
  );

  const searchInput = el('input', {
    type: 'search',
    placeholder: 'Search blood group (e.g. O+), hospital, location, or division...',
    style: 'flex:1;min-width:240px;padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--bg);',
    onInput: (e) => { query = e.target.value; paint(); },
  });

  const groupChips = el('div', { id: 'blood-group-chips', style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(72px,1fr));gap:6px;width:100%;' },
    BLOOD_GROUPS.map((g) => el('button', {
      class: g === groupFilter ? 'tab-btn active' : 'tab-btn',
      type: 'button',
      style: 'justify-content:center;text-align:center;padding:6px 10px;font-size:12.5px;',
      dataset: { group: g },
      text: g === 'ALL' ? 'All' : g,
      onClick: () => {
        groupFilter = g;
        groupChips.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.group === groupFilter));
        paint();
      },
    }))
  );

  const kpiHost = el('div', { class: 'grid-3', style: 'margin-bottom:14px;' });

  const filterBar = el('div', { class: 'card', style: 'padding:12px 14px;display:grid;gap:10px;margin-bottom:14px;' },
    el('div', { style: 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;' },
      searchInput,
      el('div', { class: 'row-actions', id: 'blood-scope-tabs', style: 'flex:none;gap:6px;' },
        el('button', { class: 'tab-btn active', type: 'button', dataset: { scope: 'ALL' }, text: 'All Divisions' }),
        el('button', { class: 'tab-btn', type: 'button', dataset: { scope: 'MINE' }, text: 'My Association' }),
        el('button', { class: 'tab-btn', type: 'button', dataset: { scope: 'URGENT' }, text: 'Needed Today' })
      )
    ),
    groupChips
  );

  container.append(kpiHost, filterBar, host);

  filterBar.querySelectorAll('[data-scope]').forEach((btn) => {
    btn.addEventListener('click', () => {
      scopeFilter = btn.dataset.scope;
      filterBar.querySelectorAll('[data-scope]').forEach((b) => b.classList.toggle('active', b === btn));
      paint();
    });
  });

  function openRequestDialog() {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: 'Submit Blood Request' }),
      el('p', { class: 'small muted', text: 'Visible across all 8 divisions. Your contact phone & email appear to verified logged-in students.' }),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' },
          el('label', { text: 'Blood Group' }),
          el('select', { name: 'bloodGroup', required: true },
            BLOOD_GROUPS.slice(1).map((g) => el('option', { value: g, text: g }))
          )
        ),
        el('div', { class: 'field' },
          el('label', { text: 'Needed When' }),
          el('input', { name: 'coarseLocation', placeholder: 'e.g. Dhaka · Today evening', required: true })
        )
      ),
      el('div', { class: 'field' },
        el('label', { text: 'Hospital Name' }),
        el('input', { name: 'hospital', placeholder: 'e.g. Dhaka Medical College Hospital', required: true })
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' },
          el('label', { text: 'Contact Phone' }),
          el('input', { name: 'phone', type: 'tel', value: me?.phone || '', placeholder: '01XXXXXXXXX', required: true })
        ),
        el('div', { class: 'field' },
          el('label', { text: 'WhatsApp Number (optional)' }),
          el('input', { name: 'whatsapp', type: 'tel', value: me?.phone || '', placeholder: '8801XXXXXXXXX' })
        )
      ),
      el('div', { class: 'field' },
        el('label', { text: 'Contact Email' }),
        el('input', { name: 'email', type: 'email', value: me?.email || '', required: true })
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Submit Request' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      try {
        await api.post('/blood-requests', {
          associationId: associationId || me?.associations?.[0]?.id || null,
          bloodGroup: d.bloodGroup,
          hospital: d.hospital,
          coarseLocation: d.coarseLocation,
          phone: d.phone,
          whatsapp: d.whatsapp,
          email: d.email,
          neededAt: new Date(Date.now() + 86400000).toISOString(),
        });
        toast('Blood request submitted for university-wide coordination!');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openDonorConsentDialog(call) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Confirm Donation Response (${call.bloodGroup})` }),
      el('p', { class: 'small muted', text: `Your contact details will be sent to the requester & blood coordinator for ${call.hospital}.` }),
      el('div', { class: 'field' },
        el('label', { text: 'Your Email' }),
        el('input', { name: 'email', type: 'email', value: me?.email || '', required: true })
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' },
          el('label', { text: 'Phone Number' }),
          el('input', { name: 'phone', type: 'tel', value: me?.phone || '', placeholder: '01XXXXXXXXX', required: true })
        ),
        el('div', { class: 'field' },
          el('label', { text: 'WhatsApp Number (optional)' }),
          el('input', { name: 'whatsapp', type: 'tel', value: me?.phone || '', placeholder: '8801XXXXXXXXX' })
        )
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Confirm & Share Contact' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      try {
        await api.post(`/blood-requests/${call.id}/respond`, {
          status: 'ACCEPTED',
          email: d.email,
          phone: d.phone,
          whatsapp: d.whatsapp,
        });
        toast('Thank you! Your email, phone & WhatsApp were shared with the requester.');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  async function openMatchedDonorsDialog(call) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    body.append(el('h3', { text: `Matched Donors — ${call.bloodGroup} (${call.hospital})` }), el('p', { class: 'small muted', text: 'Loading donor contacts...' }));
    dlg.showModal();

    try {
      const donors = (await api.get(`/blood-requests/${call.id}/responses`, { signal })) || [];
      clear(body);
      body.append(
        el('h3', { text: `Matched Donors — ${call.bloodGroup}` }),
        el('p', { class: 'small muted', text: `${call.hospital} · Ready to coordinate.` })
      );
      if (!donors.length) {
        body.append(emptyState('No donors yet', 'Once a donor responds, their name, email & phone will appear here.'));
      } else {
        body.append(el('div', { class: 'stack', style: 'margin-top:12px;' }, donors.map((d) => {
          const waDigits = String(d.whatsapp || d.phone || '').replace(/\D/g, '');
          return el('div', { class: 'donor-contact-card' },
            el('div', {},
              el('strong', { text: d.fullName }),
              el('small', { text: d.email }),
              el('small', { text: `Phone: ${d.phone || 'Not provided'}` })
            ),
            el('div', { class: 'contact-btn-row' },
              d.phone ? el('a', { class: 'contact-btn call', href: `tel:${d.phone.replace(/[^\d+]/g, '')}` }, brandContactIcon('call'), el('span', { text: 'Call' })) : null,
              waDigits ? el('a', { class: 'contact-btn whatsapp', href: `https://wa.me/${waDigits}`, target: '_blank', rel: 'noopener noreferrer' }, brandContactIcon('whatsapp'), el('span', { text: 'WhatsApp' })) : null,
              d.email ? el('a', { class: 'contact-btn email', href: `mailto:${d.email}` }, brandContactIcon('email'), el('span', { text: 'Email' })) : null
            )
          );
        })));
      }
      body.append(el('div', { class: 'row-actions', style: 'justify-content:flex-end;margin-top:14px;' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Close', onClick: () => dlg.close() })
      ));
    } catch (err) {
      clear(body);
      body.append(el('p', { class: 'small', text: err.message }), el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Close', onClick: () => dlg.close() }));
    }
  }

  function paint() {
    clear(host);
    const myAssocId = associationId || me?.associations?.[0]?.id;
    clear(kpiHost);
    const myCount = myAssocId ? calls.filter((c) => c.associationId === myAssocId).length : 0;
    const totalDonors = calls.reduce((sum, c) => sum + Number(c.responseCount || 0), 0);
    kpiHost.append(
      el('div', { class: 'card pastel-rose', style: 'border-color:transparent;padding:13px 15px;' },
        el('small', { style: 'font-weight:700;opacity:0.85;', text: 'Active Blood Calls (All 8)' }),
        el('div', { style: 'font-family:var(--font-display);font-size:22px;font-weight:700;margin-top:2px;', text: String(calls.length) })
      ),
      el('div', { class: 'card pastel-sky', style: 'border-color:transparent;padding:13px 15px;' },
        el('small', { style: 'font-weight:700;opacity:0.85;', text: 'My Division Calls' }),
        el('div', { style: 'font-family:var(--font-display);font-size:22px;font-weight:700;margin-top:2px;', text: String(myCount) })
      ),
      el('div', { class: 'card pastel-sage', style: 'border-color:transparent;padding:13px 15px;' },
        el('small', { style: 'font-weight:700;opacity:0.85;', text: 'Matched Donor Responses' }),
        el('div', { style: 'font-family:var(--font-display);font-size:22px;font-weight:700;margin-top:2px;', text: String(totalDonors) })
      )
    );
    const q = query.trim().toLowerCase();
    const filtered = calls.filter((c) => {
      const okScope = scopeFilter === 'ALL'
        || (scopeFilter === 'MINE' && myAssocId && c.associationId === myAssocId)
        || (scopeFilter === 'URGENT' && /today|urgent|emergency/i.test(`${c.coarseLocation || ''} ${c.status || ''}`));
      const okGroup = groupFilter === 'ALL' || c.bloodGroup === groupFilter;
      const okQ = !q || `${c.bloodGroup} ${c.hospital} ${c.coarseLocation || ''} ${c.associationName || ''} ${c.requesterName || ''}`.toLowerCase().includes(q);
      return okScope && okGroup && okQ;
    });

    if (!filtered.length) {
      host.append(emptyState('No matching blood calls', 'Try switching to "All Divisions" or another blood group.'));
      return;
    }

    host.append(el('div', { class: 'smart-grid' }, filtered.map((c) => {
      const theme = GROUP_THEME[c.bloodGroup] || GROUP_THEME['O+'];
      const isMine = myAssocId && c.associationId === myAssocId;
      const isOwner = Boolean(c.isRequester || (me?.userId && c.requesterId === me.userId));
      const canViewContacts = isOwner || canManageBlood;
      const reqWa = String(c.requesterWhatsapp || c.requesterPhone || '').replace(/\D/g, '');

      return el('article', { class: 'assoc-card', style: 'display:flex;flex-direction:column;min-width:0;' },
        // Vibrant colored thumbnail banner per blood group!
        el('div', {
          style: `background:${theme.grad};color:#fff;padding:16px 18px;display:flex;justify-content:space-between;align-items:center;gap:10px;`,
        },
          el('div', { style: 'display:flex;align-items:center;gap:10px;' },
            el('div', {
              style: 'width:48px;height:48px;border-radius:14px;background:rgba(255,255,255,0.22);backdrop-filter:blur(4px);display:grid;place-items:center;font-weight:800;font-size:18px;border:1px solid rgba(255,255,255,0.3);',
              text: c.bloodGroup,
            }),
            el('div', {},
              el('div', { style: 'font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;opacity:0.9;', text: isOwner ? 'My Request' : 'Urgent Call' }),
              el('div', { style: 'font-size:13px;font-weight:700;', text: c.status })
            )
          ),
          el('span', {
            style: 'background:rgba(255,255,255,0.22);padding:4px 10px;border-radius:999px;font-size:11px;font-weight:800;',
            text: `${c.responseCount || 0} Donor${c.responseCount === 1 ? '' : 's'}`,
          })
        ),
        // Body with Hospital + Origin Association + DIRECT Requester Contact!
        el('div', { style: 'padding:16px;display:flex;flex-direction:column;gap:8px;flex:1;' },
          el('h3', { text: c.hospital, style: 'font-size:16.5px;line-height:1.3;' }),
          el('p', { class: 'small muted', text: c.coarseLocation || 'Coordinator verified' }),
          el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;' },
            el('span', { class: isMine ? 'pill' : 'pill info', text: `From: ${c.associationName || 'Central Community'}` }),
            isOwner ? el('span', { class: 'pill', text: 'MY REQUEST' }) : null
          ),
          // Direct Contact Box (Phone, WhatsApp & Email visible right inside logged-in workspace!)
          (c.requesterPhone || c.requesterEmail)
            ? el('div', {
                style: `margin-top:4px;padding:10px 12px;border-radius:11px;background:${theme.soft};color:${theme.ink};display:grid;gap:3px;font-size:12.5px;`,
              },
                el('strong', { text: `Requested by: ${c.requesterName || 'SEU Member'}` }),
                c.requesterPhone ? el('span', { text: `Phone: ${c.requesterPhone}` }) : null,
                c.requesterEmail ? el('span', { text: `Email: ${c.requesterEmail}`, style: 'word-break:break-all;' }) : null,
                el('div', { class: 'contact-btn-row' },
                  c.requesterPhone ? el('a', { class: 'contact-btn call', href: `tel:${c.requesterPhone.replace(/[^\d+]/g, '')}` }, brandContactIcon('call'), el('span', { text: 'Call' })) : null,
                  reqWa ? el('a', { class: 'contact-btn whatsapp', href: `https://wa.me/${reqWa}`, target: '_blank', rel: 'noopener noreferrer' }, brandContactIcon('whatsapp'), el('span', { text: 'WhatsApp' })) : null,
                  c.requesterEmail ? el('a', { class: 'contact-btn email', href: `mailto:${c.requesterEmail}` }, brandContactIcon('email'), el('span', { text: 'Email' })) : null
                )
              )
            : null,
          el('div', { class: 'card-foot', style: 'margin-top:auto;padding-top:10px;flex-wrap:wrap;gap:8px;' },
            canViewContacts
              ? el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: `View Donors (${c.responseCount || 0})`, onClick: () => openMatchedDonorsDialog(c) })
              : el('span', { class: 'small muted', text: 'Verified request' }),
            !isOwner
              ? (c.respondedByMe
                  ? el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Responded ✓', onClick: async () => {
                      try {
                        await api.post(`/blood-requests/${c.id}/respond`, { status: 'WITHDRAWN' });
                        toast('Response withdrawn');
                        load();
                      } catch (e) { toast(e.message, true); }
                    }})
                  : el('button', { class: 'btn btn-sm', type: 'button', onClick: () => openDonorConsentDialog(c) }, icon('drop'), el('span', { text: 'I can donate' })))
              : null
          )
        )
      );
    })));
  }

  async function load() {
    clear(host);
    try {
      calls = (await api.get('/blood-requests/active', { signal })) || [];
      paint();
    } catch (err) {
      host.append(emptyState('Could not load blood calls', err.message));
    }
  }

  await load();
}
