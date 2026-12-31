// Help Center — Community Help Feed (Facebook-style peer support!) + Private Coordinator Cases
import { el, clear, pageHeader, statusPill, emptyState } from '../dom.js';
import { brandContactIcon } from '../icons.js';

const CATEGORIES = ['ALL', 'MEDICAL', 'FINANCIAL', 'HOUSING', 'TRANSPORT', 'FOOD', 'OTHER'];

function initials(name) {
  return String(name || 'S').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

export async function mount(container, { api, me, hasPermission, toast, signal }) {
  const canVerify = Boolean(hasPermission && (hasPermission('WELFARE_MANAGE') || hasPermission('VERIFICATION_DECIDE')));
  let activeTab = 'COMMUNITY';
  let catFilter = 'ALL';
  let community = [];
  let mine = [];

  const newBtn = el('button', { class: 'btn btn-sm', type: 'button', text: '+ Ask for Help', onClick: openCreateModal });
  container.append(pageHeader('Help Center', 'Community help calls and private coordinator cases.', newBtn));

  const tabs = el('div', { class: 'hub-tabs' },
    el('button', { class: 'tab-btn active', type: 'button', dataset: { t: 'COMMUNITY' }, text: 'Community Help Calls', onClick: () => switchTab('COMMUNITY') }),
    el('button', { class: 'tab-btn', type: 'button', dataset: { t: 'MINE' }, text: 'My Requests', onClick: () => switchTab('MINE') })
  );
  const catRow = el('div', { class: 'row-actions', style: 'margin-bottom:14px;' },
    CATEGORIES.map((c) => el('button', {
      class: c === catFilter ? 'tab-btn active' : 'tab-btn',
      type: 'button', dataset: { c },
      text: c === 'ALL' ? 'All' : c.charAt(0) + c.slice(1).toLowerCase(),
      onClick: () => {
        catFilter = c;
        catRow.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.c === catFilter));
        paint();
      },
    }))
  );
  const host = el('div');
  container.append(tabs, catRow, host);

  function switchTab(t) {
    activeTab = t;
    tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.t === activeTab));
    paint();
  }

  function openCreateModal() {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: 'Ask for Help' }),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' },
          el('label', { text: 'Category' }),
          el('select', { name: 'category' }, CATEGORIES.slice(1).map((c) => el('option', { value: c, text: c })))
        ),
        el('div', { class: 'field' },
          el('label', { text: 'Urgency' }),
          el('select', { name: 'urgency' }, ['NORMAL', 'HIGH', 'CRITICAL', 'LOW'].map((u) => el('option', { value: u, text: u })))
        )
      ),
      el('div', { class: 'field' },
        el('label', { text: 'Visibility' }),
        el('select', { name: 'visibility' },
          el('option', { value: 'COMMUNITY', text: 'Community Post — verified students can offer help' }),
          el('option', { value: 'PRIVATE', text: 'Private Case — coordinators & you only' })
        )
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Phone Number' }), el('input', { name: 'phone', value: me?.phone || '', placeholder: '01XXXXXXXXX' })),
        el('div', { class: 'field' }, el('label', { text: 'Email' }), el('input', { name: 'email', type: 'email', value: me?.email || '' }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Facebook Profile / Post Link (optional)' }), el('input', { name: 'facebookUrl', type: 'url', placeholder: 'https://facebook.com/...' })),
      el('div', { class: 'field' },
        el('label', { text: 'Description' }),
        el('textarea', { name: 'description', rows: 3, required: true, placeholder: 'Explain what kind of help you need...' })
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Submit Help Request' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post('/help-requests', Object.fromEntries(new FormData(form)));
        toast('Help request published!');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openOfferModal(req) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Offer Help — ${req.requesterName}` }),
      el('p', { class: 'small muted', text: `${req.category} · ${req.reference}` }),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Your Phone' }), el('input', { name: 'phone', value: me?.phone || '', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Your Email' }), el('input', { name: 'email', type: 'email', value: me?.email || '', required: true }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'How can you help?' }), el('textarea', { name: 'note', rows: 2, required: true, placeholder: 'e.g. I can drop by after 5 PM / share a mess seat contact.' })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Confirm & Offer Help' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post(`/help-requests/${req.id}/offer`, Object.fromEntries(new FormData(form)));
        toast('Thank you! Your contact was shared with the requester.');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function helpCard(r) {
    const urgent = r.urgency === 'HIGH' || r.urgency === 'CRITICAL';
    const waDigits = String(r.phone || '').replace(/\D/g, '');
    const catColors = {
      MEDICAL:   'linear-gradient(125deg,#b91c1c,#ef4444)',
      FINANCIAL: 'linear-gradient(125deg,#b45309,#f59e0b)',
      HOUSING:   'linear-gradient(125deg,#0f766e,#14b8a6)',
      TRANSPORT: 'linear-gradient(125deg,#1d4ed8,#3b82f6)',
      FOOD:      'linear-gradient(125deg,#15803d,#22c55e)',
      OTHER:     'linear-gradient(125deg,#6d28d9,#8b5cf6)',
    };
    const strip = catColors[r.category] || catColors.OTHER;
    return el('article', { class: 'assoc-card', style: 'overflow:hidden;display:flex;flex-direction:column;min-width:0;' },
      el('div', { style: `padding:10px 16px;background:${strip};color:#fff;display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:800;` },
        el('span', { text: `${r.category} · ${r.urgency}` }),
        el('span', { text: r.visibility === 'PRIVATE' ? 'Private Case' : 'Community Help' })
      ),
      el('div', { style: 'padding:15px 16px;display:flex;flex-direction:column;gap:8px;flex:1;' },
        el('div', { class: 'post-head', style: 'margin-bottom:2px;' },
          el('div', { class: 'post-author' },
            el('div', { class: urgent ? 'avatar peach' : 'avatar soft', text: initials(r.requesterName) }),
            el('div', { class: 'post-meta' },
              el('strong', { text: r.requesterName || 'SEU Student' }),
              el('small', { text: `${r.reference} · ${r.status}` })
            )
          ),
          statusPill(r.status)
        ),
        el('p', { class: 'post-body', style: 'margin:0;', text: r.description }),
        el('div', { class: 'small muted', style: 'display:grid;gap:2px;padding:8px 10px;border-radius:10px;background:var(--bg);border:1px solid var(--line);font-size:12px;' },
          r.phone ? el('span', { text: `Phone: ${r.phone}` }) : null,
          r.email ? el('span', { style: 'word-break:break-all;', text: `Email: ${r.email}` }) : null
        ),
        el('div', { class: 'contact-btn-row', style: 'margin-top:2px;' },
          r.phone ? el('a', { class: 'contact-btn call', href: `tel:${r.phone.replace(/[^\d+]/g, '')}` }, brandContactIcon('call'), el('span', { text: 'Call' })) : null,
          waDigits ? el('a', { class: 'contact-btn whatsapp', href: `https://wa.me/${waDigits}`, target: '_blank', rel: 'noopener noreferrer' }, brandContactIcon('whatsapp'), el('span', { text: 'WhatsApp' })) : null,
          r.email ? el('a', { class: 'contact-btn email', href: `mailto:${r.email}` }, brandContactIcon('email'), el('span', { text: 'Email' })) : null
        ),
        el('div', { class: 'post-actions', style: 'margin-top:auto;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;' },
          el('span', { class: 'small muted', text: `${(r.helpers || []).length} helper${(r.helpers || []).length === 1 ? '' : 's'} offered` }),
          el('div', { class: 'row-actions', style: 'gap:6px;' },
            canVerify && r.status === 'SUBMITTED'
              ? el('button', { class: 'btn btn-sm', type: 'button', text: 'Verify', onClick: async () => {
                  await api.post(`/help-requests/${r.id}/verify`);
                  toast('Help request verified!'); load();
                }})
              : null,
            canVerify && r.status === 'SUBMITTED'
              ? el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Reject', onClick: async () => {
                  await api.post(`/help-requests/${r.id}/reject`);
                  toast('Help request rejected'); load();
                }})
              : null,
            r.visibility === 'COMMUNITY' && r.status !== 'REJECTED'
              ? el('button', { class: 'btn btn-sm', type: 'button', text: 'I Can Help', onClick: () => openOfferModal(r) })
              : null
          )
        )
      )
    );
  }

  function paint() {
    clear(host);
    const source = activeTab === 'MINE' ? mine : community;
    const list = source.filter((r) => catFilter === 'ALL' || r.category === catFilter);
    if (!list.length) {
      host.append(emptyState('No help requests here', 'Try another category or click "+ Ask for Help".'));
      return;
    }
    host.append(el('div', { class: 'smart-grid' }, list.map(helpCard)));
  }

  async function load() {
    try {
      [community, mine] = await Promise.all([
        api.get('/help-requests/community', { signal }).then((x) => x || []).catch(() => []),
        api.get('/me/help-requests', { signal }).then((x) => x || []).catch(() => []),
      ]);
      tabs.querySelector('[data-t="COMMUNITY"]').textContent = `Community Help Calls (${community.length})`;
      tabs.querySelector('[data-t="MINE"]').textContent = `My Requests (${mine.length})`;
      paint();
    } catch (err) {
      host.append(emptyState('Could not load help center', err.message));
    }
  }

  await load();
}
