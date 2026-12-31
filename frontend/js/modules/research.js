// Research Partner Finder (F33)
// • Executive domain-matched thumbnails (AI / NLP, IoT, Data, Web) + optional custom cover upload
// • Live search + domain filter tags + zero-clip HTML overlay badges
// • Details modal showing Scope, Models/Stack, Devices/Hardware & open slots
// • Team capacity auto-hide: once acceptedMembers >= neededMembers, topic auto-hides from Open Topics
import { el, clear, pageHeader, statusPill, emptyState } from '../dom.js';
import { researchCover } from '../icons.js';
import { pickImageFile, coverMedia } from '../media.js';

const DOMAIN_TAGS = ['All', 'AI / NLP', 'IoT', 'Data', 'Web', 'SE'];

export async function mount(container, { api, me, hasPermission, toast, signal }) {
  const isAdmin = hasPermission('ASSOCIATION_MANAGE') || hasPermission('MEMBERS_DECIDE') || hasPermission('MODERATION_MANAGE');
  let activeTab = 'OPEN';
  let items = [];
  let requests = [];
  let query = '';
  let domainFilter = 'All';

  const postBtn = el('button', { class: 'btn btn-sm', type: 'button', text: '+ Post Research', onClick: openPostModal });
  container.append(pageHeader('Research', 'Find partners and build research teams.', postBtn));

  const tabs = el('div', { class: 'hub-tabs' },
    el('button', { class: 'tab-btn active', type: 'button', dataset: { t: 'OPEN' }, text: 'Open Topics', onClick: () => switchTab('OPEN') }),
    el('button', { class: 'tab-btn', type: 'button', dataset: { t: 'REQS' }, text: 'Requests', onClick: () => switchTab('REQS') })
  );

  const filterCard = el('div', { class: 'card', style: 'padding:12px 14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:12px 0 16px;' },
    el('input', {
      type: 'search',
      placeholder: 'Search topic, skill, lead, model, or hardware...',
      style: 'flex:1;min-width:220px;padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--bg);',
      onInput: (e) => { query = e.target.value; paint(); },
    }),
    el('div', { class: 'row-actions', style: 'gap:6px;flex-wrap:wrap;' },
      DOMAIN_TAGS.map((d) => el('button', {
        class: d === domainFilter ? 'tab-btn active' : 'tab-btn',
        type: 'button', dataset: { d }, text: d,
        style: 'padding:6px 12px;font-size:12px;',
        onClick: () => {
          domainFilter = d;
          filterCard.querySelectorAll('[data-d]').forEach((b) => b.classList.toggle('active', b.dataset.d === domainFilter));
          paint();
        },
      }))
    )
  );

  const host = el('div');
  container.append(tabs, filterCard, host);

  function switchTab(t) {
    activeTab = t;
    tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.t === activeTab));
    filterCard.style.display = activeTab === 'OPEN' ? 'flex' : 'none';
    paint();
  }

  function openDetailsModal(r) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const needed = Number(r.neededMembers || 4);
    const accepted = Number(r.acceptedMembers || 1);
    const slotsLeft = Math.max(0, needed - accepted);
    const pct = Math.min(100, Math.round((accepted / Math.max(1, needed)) * 100));

    body.append(el('div', { class: 'stack' },
      el('div', { class: 'cover-overlay-wrap', style: 'border-radius:14px;height:156px;' },
        coverMedia(r.coverImageUrl, researchCover(r.domain, r.title)),
        el('div', { class: 'cover-badge-tl' },
          el('span', { class: 'cover-pill', text: r.domain || 'Research' })
        ),
        el('div', { class: 'cover-badge-tr' },
          el('span', { class: 'cover-pill warn', text: `${slotsLeft} slot${slotsLeft === 1 ? '' : 's'} left` })
        )
      ),
      el('h3', { text: r.title, style: 'font-size:21px;' }),
      el('p', { class: 'small muted', text: `Lead: ${r.ownerName || 'SEU Student'} · Skills: ${r.skills || '—'}` }),
      el('div', { style: 'padding:10px 12px;border-radius:12px;background:var(--bg);border:1px solid var(--line);display:grid;gap:6px;' },
        el('div', { style: 'display:flex;justify-content:space-between;font-size:12px;font-weight:700;' },
          el('span', { text: 'Team Capacity' }),
          el('span', { text: `${accepted} / ${needed} joined` })
        ),
        el('div', { style: 'height:7px;border-radius:999px;background:var(--line);overflow:hidden;' },
          el('div', { style: `height:100%;width:${pct}%;background:var(--primary);border-radius:999px;` })
        )
      ),
      el('div', { style: 'display:grid;gap:8px;' },
        el('div', { style: 'padding:11px 13px;border-radius:12px;background:var(--bg);border:1px solid var(--line);' },
          el('strong', { class: 'small', text: 'Scope' }),
          el('p', { class: 'small muted', style: 'margin-top:3px;line-height:1.5;', text: r.scope || 'Not specified yet.' })
        ),
        el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;' },
          el('div', { style: 'padding:11px 13px;border-radius:12px;background:var(--bg);border:1px solid var(--line);' },
            el('strong', { class: 'small', text: 'Models / Stack' }),
            el('p', { class: 'small muted', style: 'margin-top:3px;', text: r.models || '—' })
          ),
          el('div', { style: 'padding:11px 13px;border-radius:12px;background:var(--bg);border:1px solid var(--line);' },
            el('strong', { class: 'small', text: 'Devices / Hardware' }),
            el('p', { class: 'small muted', style: 'margin-top:3px;', text: r.devices || '—' })
          )
        )
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;margin-top:4px;' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Close', onClick: () => dlg.close() }),
        el('button', { class: 'btn btn-sm', type: 'button', text: 'Collaborate', onClick: () => openCollabModal(r) })
      )
    ));
    dlg.showModal();
  }

  function openPostModal() {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    let coverUrl = null;
    const coverStatus = el('span', { class: 'small muted', text: 'Auto domain thumbnail' });

    const form = el('form', { class: 'form-grid' },
      el('h3', { text: 'Post Research Topic' }),
      el('div', { class: 'field' }, el('label', { text: 'Title' }), el('input', { name: 'title', placeholder: 'e.g. Smart Traffic Vision System', required: true })),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Domain' }), el('input', { name: 'domain', placeholder: 'AI / NLP, IoT, Data, Web', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Team Size (total)' }), el('input', { name: 'neededMembers', type: 'number', min: 2, max: 20, value: '4', required: true }))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Skills Needed' }), el('input', { name: 'skills', placeholder: 'Python, PyTorch, LaTeX', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Phone (shared on accept)' }), el('input', { name: 'phone', value: me?.phone || '', placeholder: '01XXXXXXXXX' }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Scope (what are you building?)' }), el('textarea', { name: 'scope', rows: 2, required: true, placeholder: 'Briefly describe the goal or deliverable...' })),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Models / Stack' }), el('input', { name: 'models', placeholder: 'e.g. YOLOv8, PyTorch, FastAPI' })),
        el('div', { class: 'field' }, el('label', { text: 'Devices / Hardware' }), el('input', { name: 'devices', placeholder: 'e.g. Laptop 16GB, ESP32, Colab GPU' }))
      ),
      el('div', { class: 'row-actions', style: 'align-items:center;' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Upload Thumbnail', onClick: () => pickImageFile((u) => { coverUrl = u; coverStatus.textContent = 'Custom thumbnail ready ✓'; }, (m) => toast(m, true)) }),
        coverStatus
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Publish Topic' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post('/research', { ...Object.fromEntries(new FormData(form)), coverImageUrl: coverUrl });
        toast('Research topic published!');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openCollabModal(r) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Collaborate — ${r.title}` }),
      el('p', { class: 'small muted', text: 'Contacts are shared automatically after acceptance.' }),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Name' }), el('input', { name: 'name', value: me?.displayName || '', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Student ID' }), el('input', { name: 'studentId', value: me?.studentNumber || '', required: true }))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Phone' }), el('input', { name: 'phone', value: me?.phone || '', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Email' }), el('input', { name: 'email', type: 'email', value: me?.email || '', required: true }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Your Skills' }), el('input', { name: 'skills', placeholder: 'e.g. Python, Transformers', required: true })),
      el('div', { class: 'field' }, el('label', { text: 'Note' }), el('textarea', { name: 'message', rows: 2, required: true })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Send Request' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post(`/research/${r.id}/requests`, Object.fromEntries(new FormData(form)));
        toast('Collaboration request sent!');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function paint() {
    clear(host);
    if (activeTab === 'OPEN') {
      const q = query.trim().toLowerCase();
      const list = items.filter((r) => {
        const okD = domainFilter === 'All' || String(r.domain || '').toLowerCase().includes(domainFilter.toLowerCase());
        const okQ = !q || `${r.title} ${r.domain} ${r.skills} ${r.ownerName || ''} ${r.scope || ''} ${r.models || ''} ${r.devices || ''}`.toLowerCase().includes(q);
        return okD && okQ;
      });

      if (!list.length) {
        host.append(emptyState('No open research topics', 'Try clearing search/filter or post a new topic.'));
        return;
      }

      host.append(el('div', { class: 'smart-grid' }, list.map((r) => {
        const needed = Number(r.neededMembers || 4);
        const accepted = Number(r.acceptedMembers || 1);
        const left = Math.max(0, needed - accepted);
        const pct = Math.min(100, Math.round((accepted / Math.max(1, needed)) * 100));
        const skills = String(r.skills || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 3);
        const canManage = isAdmin || (me?.userId && r.ownerId === me.userId);

        return el('article', { class: 'assoc-card', style: 'min-width:0;' },
          el('div', { class: 'cover-overlay-wrap', style: 'cursor:pointer;', onClick: () => openDetailsModal(r) },
            coverMedia(r.coverImageUrl, researchCover(r.domain, r.title)),
            el('div', { class: 'cover-badge-tl' },
              el('span', { class: 'cover-pill', text: r.domain || 'Research' })
            ),
            el('div', { class: 'cover-badge-tr' },
              el('span', { class: 'cover-pill emerald', text: r.status || 'OPEN' })
            ),
            el('div', { class: 'cover-badge-br' },
              el('span', { class: 'cover-pill dark', text: `${accepted}/${needed} Joined` })
            )
          ),
          el('div', { style: 'padding:15px 16px 16px;display:flex;flex-direction:column;gap:9px;flex:1;' },
            el('h3', { text: r.title, style: 'font-size:16.5px;line-height:1.3;' }),
            el('p', { class: 'small muted', text: `Lead: ${r.ownerName || 'SEU Student'} · ${left} slot${left === 1 ? '' : 's'} left` }),
            r.scope ? el('p', { class: 'small line-clamp-2', style: 'color:var(--muted);line-height:1.45;', text: r.scope }) : null,
            skills.length ? el('div', { class: 'row-actions', style: 'gap:5px;flex-wrap:wrap;' },
              skills.map((s) => el('span', { class: 'pill info', style: 'font-size:10.5px;padding:3px 8px;', text: s }))
            ) : null,
            el('div', { style: 'display:grid;gap:4px;margin-top:2px;' },
              el('div', { style: 'display:flex;justify-content:space-between;font-size:11px;color:var(--muted);font-weight:700;' },
                el('span', { text: 'Team Slots' }),
                el('span', { text: `${pct}% filled` })
              ),
              el('div', { style: 'height:6px;border-radius:999px;background:var(--line);overflow:hidden;' },
                el('div', { style: `height:100%;width:${pct}%;background:var(--primary);border-radius:999px;` })
              )
            ),
            el('div', { class: 'card-action-bar' },
              el('button', { class: 'btn btn-outline btn-sm btn-grow', type: 'button', text: 'Details', onClick: () => openDetailsModal(r) }),
              el('button', { class: 'btn btn-sm btn-grow', type: 'button', text: 'Collaborate', onClick: () => openCollabModal(r) }),
              canManage ? el('button', {
                class: 'btn btn-danger btn-sm', type: 'button', text: 'Delete',
                onClick: async () => {
                  try {
                    await api.del(`/research/${r.id}`);
                    toast('Research topic removed');
                    load();
                  } catch (err) { toast(err.message, true); }
                },
              }) : null
            )
          )
        );
      })));
    } else {
      if (!requests.length) { host.append(emptyState('No requests yet', 'Collaboration requests appear here.')); return; }
      host.append(el('div', { class: 'stack' }, requests.map((req) =>
        el('article', { class: 'card' },
          el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;' },
            el('div', {},
              statusPill(req.status),
              el('h3', { text: req.researchTitle, style: 'margin-top:6px;' }),
              el('p', { class: 'small muted', text: `${req.requesterName} (${req.studentId}) · ${req.skills}` }),
              el('p', { class: 'small', text: req.message, style: 'margin-top:4px;' })
            ),
            req.status === 'PENDING'
              ? el('div', { class: 'row-actions' },
                  el('button', { class: 'btn btn-sm', type: 'button', text: 'Accept', onClick: async () => {
                    await api.post(`/research/requests/${req.id}/accept`);
                    const stillOpen = await api.get('/public/research', { signal }).then((x) => x || []);
                    const wasClosed = !stillOpen.some((x) => x.id === req.researchId);
                    toast(wasClosed ? 'Accepted! Team is now full & hidden from Open Topics.' : 'Accepted! Contacts unlocked.');
                    load();
                  }}),
                  el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Decline', onClick: async () => {
                    await api.post(`/research/requests/${req.id}/decline`);
                    toast('Request declined');
                    load();
                  }})
                )
              : null
          ),
          req.status === 'ACCEPTED'
            ? el('div', { class: 'banner ok', style: 'margin:12px 0 0;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;' },
                el('div', { class: 'small' },
                  el('strong', { text: 'Contacts: ' }),
                  el('span', { text: `${req.requesterName} (${req.phone}, ${req.email}) ↔ ${req.ownerName} (${req.ownerPhone || '—'}, ${req.ownerEmail || '—'})` })
                ),
                el('div', { class: 'row-actions' },
                  req.phone ? el('a', { class: 'btn btn-sm', href: `tel:${req.phone.replace(/[^\d+]/g, '')}`, text: 'Call' }) : null,
                  req.email ? el('a', { class: 'btn btn-outline btn-sm', href: `mailto:${req.email}`, text: 'Email' }) : null
                )
              )
            : null
        )
      )));
    }
  }

  async function load() {
    try {
      [items, requests] = await Promise.all([
        api.get('/public/research', { signal }).then((x) => x || []),
        api.get('/research/requests', { signal }).then((x) => x || []).catch(() => []),
      ]);
      const rBtn = tabs.querySelector('[data-t="REQS"]');
      if (rBtn) rBtn.textContent = `Requests (${requests.length})`;
      paint();
    } catch (err) {
      host.append(emptyState('Could not load research', err.message));
    }
  }

  await load();
}
