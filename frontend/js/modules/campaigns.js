// Campaigns module ↔ backend: edu.ucn.campaign
// • Full Admin CRUD (+ Add Campaign, Edit, Delete confirm modal, Change Cover)
// • Participant Requests Search + Summary Report KPIs + Accept / Edit / Reject workflow!
import { el, clear, pageHeader, statusPill, dataTable, emptyState } from '../dom.js';
import { campaignCover } from '../icons.js';
import { pickImageFile, coverMedia } from '../media.js';
import { openCampaignDetailModal } from './activity-modals.js';

export async function mount(container, { api, associationId, hasPermission, toast, signal }) {
  const canManage = hasPermission('CAMPAIGN_MANAGE') || hasPermission('ASSOCIATION_MANAGE');
  let activeTab = 'LIST';
  let items = [];
  let requests = [];
  let reqQuery = '';

  const addBtn = canManage
    ? el('button', { class: 'btn btn-sm', type: 'button', text: '+ Add Campaign', onClick: () => openCampaignModal(null) })
    : null;

  container.append(pageHeader('Campaigns', 'Welfare drives, participant requests report, and admin approvals.', addBtn));

  const kpiHost = canManage ? el('div', { class: 'grid-4', style: 'margin-bottom:14px;' }) : null;
  const tabs = el('div', { class: 'hub-tabs' },
    el('button', { class: 'tab-btn active', type: 'button', dataset: { t: 'LIST' }, text: 'Active Campaigns', onClick: () => switchTab('LIST') }),
    canManage ? el('button', { class: 'tab-btn', type: 'button', dataset: { t: 'REQS' }, text: 'Participant Requests', onClick: () => switchTab('REQS') }) : null
  );
  const host = el('div');
  container.append(...[kpiHost, tabs, host].filter(Boolean));

  function switchTab(t) {
    activeTab = t;
    tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.t === activeTab));
    paint();
  }

  function openCampaignModal(existing) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    let coverUrl = existing?.coverImageUrl || null;
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: existing ? `Edit Campaign — ${existing.title}` : 'Create Campaign' }),
      el('div', { class: 'field' }, el('label', { text: 'Campaign Title' }), el('input', { name: 'title', value: existing?.title || '', required: true })),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Category' }), el('input', { name: 'category', value: existing?.category || 'Welfare', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Scope' }), el('select', { name: 'scope' }, ['DIVISION', 'CENTRAL', 'JOINT'].map((s) => el('option', { value: s, selected: (existing?.scope || 'DIVISION') === s, text: s }))))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Progress (%)' }), el('input', { name: 'progress', type: 'number', min: 0, max: 100, value: String(existing?.progress || 0) })),
        el('div', { class: 'field' }, el('label', { text: 'Target Label' }), el('input', { name: 'raised', value: existing?.raised || '0 / 100 target' }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Why / Objectives' }), el('textarea', { name: 'objectives', rows: 2, text: existing?.objectives || '', placeholder: 'Explain why this campaign is running and who benefits...' })),
      el('div', { class: 'field' }, el('label', { text: 'Target Area / Locations' }), el('input', { name: 'serviceArea', value: existing?.serviceArea || '', placeholder: 'e.g. Kurigram, Rangpur & Tejgaon hubs' })),
      el('div', { class: 'field' }, el('label', { text: 'Donation / Drop-off Instructions' }), el('textarea', { name: 'donationInfo', rows: 2, text: existing?.donationInfo || '', placeholder: 'e.g. Room 402 drop-off OR submit verified BDT pledge' })),
      el('div', { class: 'row-actions' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Upload Cover', onClick: () => pickImageFile((u) => { coverUrl = u; toast('Cover ready ✓'); }, (m) => toast(m, true)) })
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: existing ? 'Save Changes' : 'Publish Campaign' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      try {
        if (existing) await api.patch(`/campaigns/${existing.id}`, { ...d, progress: Number(d.progress), coverImageUrl: coverUrl });
        else await api.post('/campaigns', { ...d, progress: Number(d.progress), coverImageUrl: coverUrl });
        toast(existing ? 'Campaign updated!' : 'Campaign created!');
        dlg.close(); load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openEditReqModal(r) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Edit Request — ${r.name}` }),
      el('div', { class: 'field' }, el('label', { text: 'Status' }), el('select', { name: 'status' }, ['PENDING', 'APPROVED', 'REJECTED'].map((s) => el('option', { value: s, selected: r.status === s, text: s })))),
      el('div', { class: 'field' }, el('label', { text: 'Note' }), el('textarea', { name: 'note', rows: 2, text: r.note || '' })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Save' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      await api.patch(`/campaign-participants/${r.id}`, Object.fromEntries(new FormData(form)));
      toast('Request updated'); dlg.close(); load();
    });
    body.append(form);
    dlg.showModal();
  }

  function paint() {
    if (kpiHost) {
      clear(kpiHost);
      const pending = requests.filter((x) => x.status === 'PENDING').length;
      const approved = requests.filter((x) => x.status === 'APPROVED').length;
      kpiHost.append(
        miniKpi(String(items.length), 'Total Campaigns', 'pastel-sky'),
        miniKpi(String(requests.length), 'Total Requests', 'pastel-lavender'),
        miniKpi(String(pending), 'Pending Review', 'pastel-gold'),
        miniKpi(String(approved), 'Accepted', 'pastel-sage')
      );
    }

    clear(host);
    if (activeTab === 'REQS') {
      const search = el('input', {
        type: 'search', value: reqQuery,
        placeholder: 'Search participant name, email, phone, or campaign...',
        style: 'width:100%;max-width:440px;padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--bg);margin-bottom:12px;',
        onInput: (e) => { reqQuery = e.target.value; paintReqTable(tblHost); },
      });
      const tblHost = el('div');
      function paintReqTable(target) {
        clear(target);
        const q = reqQuery.trim().toLowerCase();
        const filtered = requests.filter((r) => !q || `${r.name} ${r.email} ${r.phone} ${r.campaignTitle} ${r.note}`.toLowerCase().includes(q));
        if (!filtered.length) { target.append(emptyState('No matching requests', 'Try a different search term.')); return; }
        target.append(dataTable(['Participant', 'Campaign', 'Contact', 'Status', 'Actions'], filtered.map((r) => el('tr', {},
          el('td', {}, el('strong', { text: r.name }), el('div', { class: 'small muted', text: r.note || '' })),
          el('td', { class: 'small', text: r.campaignTitle }),
          el('td', {}, el('div', { class: 'small', text: r.email }), el('small', { class: 'muted', text: r.phone || '' })),
          el('td', {}, statusPill(r.status)),
          el('td', {}, el('div', { class: 'row-actions' },
            r.status === 'PENDING' ? el('button', { class: 'btn btn-sm', type: 'button', text: 'Accept', onClick: async () => { await api.post(`/campaign-participants/${r.id}/approve`); toast(`${r.name} accepted`); load(); } }) : null,
            el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Edit', onClick: () => openEditReqModal(r) }),
            r.status === 'PENDING' ? el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Reject', onClick: async () => { await api.post(`/campaign-participants/${r.id}/reject`); toast('Request rejected'); load(); } }) : null
          ))
        ))));
      }
      host.append(el('div', { class: 'card', style: 'padding:14px;' }, search, tblHost));
      paintReqTable(tblHost);
      return;
    }

    if (!items.length) { host.append(emptyState('No campaigns yet', 'Click "+ Add Campaign" to publish one.')); return; }
    host.append(el('div', { class: 'smart-grid' }, items.map((c, idx) =>
      el('article', {
        class: 'assoc-card', style: 'min-width:0;display:flex;flex-direction:column;cursor:pointer;',
        onClick: () => openCampaignDetailModal(c, idx, { api, associationId, toast, onChanged: load }),
      },
        el('div', { class: 'assoc-cover cover-wrap', style: 'height:132px;flex:none;' },
          coverMedia(c.coverImageUrl, campaignCover(idx)),
          canManage ? el('button', {
            class: 'cover-edit-btn', type: 'button', text: 'Change Cover',
            onClick: (e) => {
              e.stopPropagation();
              pickImageFile(async (url) => {
                await api.patch(`/campaigns/${c.id}`, { coverImageUrl: url });
                c.coverImageUrl = url; toast(`Cover updated for ${c.title}`); load();
              }, (msg) => toast(msg, true), 'campaigns');
            },
          }) : null
        ),
        el('div', { class: 'assoc-body', style: 'flex:1;display:flex;flex-direction:column;gap:6px;' },
          el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:6px;' },
            statusPill(c.status),
            el('strong', { style: 'font-size:12.5px;color:var(--primary);', text: `${Number(c.progress || 0)}%` })
          ),
          el('h3', { text: c.title, style: 'margin-top:2px;' }),
          el('p', { class: 'small muted', text: `${c.scope} · ${c.category}`, style: 'display:block;' }),
          c.serviceArea ? el('p', { class: 'small muted', text: `Area: ${c.serviceArea}`, style: 'display:block;' }) : null,
          el('div', { class: 'progress', style: 'margin:4px 0;' }, el('span', { style: `width:${c.progress || 0}%` })),
          el('div', { class: 'card-foot', style: 'margin-top:auto;flex-wrap:wrap;gap:6px;' },
            el('span', { class: 'small muted', text: c.raised || '' }),
            el('div', { class: 'row-actions', style: 'gap:6px;' },
              el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Details', onClick: (e) => { e.stopPropagation(); openCampaignDetailModal(c, idx, { api, associationId, toast, onChanged: load }); } }),
              el('button', { class: 'btn btn-sm', type: 'button', text: 'Donate', onClick: (e) => { e.stopPropagation(); openCampaignDetailModal(c, idx, { api, associationId, toast, onChanged: load }); } })
            ),
            canManage ? el('div', { class: 'row-actions', style: 'width:100%;padding-top:8px;border-top:1px solid var(--line);' },
              el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Edit', onClick: (e) => { e.stopPropagation(); openCampaignModal(c); } }),
              el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Delete', onClick: async (e) => {
                e.stopPropagation();
                await api.del(`/campaigns/${c.id}`); toast('Campaign deleted'); load();
              }})
            ) : null
          )
        )
      )
    )));
  }

  async function load() {
    try {
      [items, requests] = await Promise.all([
        api.get('/public/campaigns', { signal }).then((x) => x || []),
        canManage ? api.get('/campaign-participants', { signal }).then((x) => x || []).catch(() => []) : Promise.resolve([]),
      ]);
      const rBtn = tabs.querySelector('[data-t="REQS"]');
      if (rBtn) rBtn.textContent = `Participant Requests (${requests.length})`;
      paint();
    } catch (err) {
      host.append(emptyState('Could not load campaigns', err.message));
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
