// Lost & Found (F34) — Smart category thumbnails, compact contact strip, Active vs Resolved History,
// Admin & Owner Edit / Delete / Accept Claim -> Auto-moves to disabled History view!
import { el, clear, pageHeader, statusPill, emptyState } from '../dom.js';
import { pickImageFile, coverMedia } from '../media.js';
import { lostItemCover } from '../icons.js';

const KIND_TAGS = ['ALL', 'LOST', 'FOUND'];
const CAT_TAGS = ['All Categories', 'Books', 'ID Card', 'Electronics', 'Stationery', 'Keys', 'Accessories', 'Other'];

export async function mount(container, { api, me, associationId, hasPermission, toast, signal }) {
  const isAdmin = hasPermission('ASSOCIATION_MANAGE') || hasPermission('MEMBERS_DECIDE') || hasPermission('MODERATION_MANAGE') || hasPermission('NOTICE_MANAGE');
  let items = [];
  let associations = [];
  let activeTab = 'ACTIVE';
  let kindFilter = 'ALL';
  let catFilter = 'All Categories';
  let query = '';

  const postBtn = el('button', { class: 'btn btn-sm', type: 'button', text: '+ Report Item', onClick: () => openItemModal(null) });
  container.append(
    pageHeader('Lost & Found', 'Lost & found across all 8 divisions.', postBtn)
  );

  const tabs = el('div', { class: 'hub-tabs', style: 'margin-bottom:12px;' },
    el('button', { class: 'tab-btn active', type: 'button', dataset: { t: 'ACTIVE' }, text: 'Active Board', onClick: () => switchTab('ACTIVE') }),
    el('button', { class: 'tab-btn', type: 'button', dataset: { t: 'HISTORY' }, text: 'History · Resolved', onClick: () => switchTab('HISTORY') })
  );

  const filterCard = el('div', { class: 'card', style: 'padding:12px 14px;display:grid;gap:10px;margin-bottom:14px;' },
    el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;' },
      el('input', {
        type: 'search',
        placeholder: 'Search item, location, name, or division...',
        style: 'flex:1;min-width:210px;padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--bg);',
        onInput: (e) => { query = e.target.value; paint(); },
      }),
      el('div', { class: 'row-actions', id: 'lf-kind-tags', style: 'gap:6px;' },
        KIND_TAGS.map((k) => el('button', {
          class: k === kindFilter ? 'tab-btn active' : 'tab-btn',
          type: 'button', dataset: { k }, text: k === 'ALL' ? 'All' : k.charAt(0) + k.slice(1).toLowerCase(),
          onClick: () => {
            kindFilter = k;
            filterCard.querySelectorAll('[data-k]').forEach((b) => b.classList.toggle('active', b.dataset.k === kindFilter));
            paint();
          },
        }))
      )
    ),
    el('div', { class: 'row-actions', id: 'lf-cat-tags', style: 'gap:6px;flex-wrap:wrap;' },
      CAT_TAGS.map((c) => el('button', {
        class: c === catFilter ? 'tab-btn active' : 'tab-btn',
        type: 'button', dataset: { c }, text: c,
        style: 'padding:5px 11px;font-size:12px;',
        onClick: () => {
          catFilter = c;
          filterCard.querySelectorAll('[data-c]').forEach((b) => b.classList.toggle('active', b.dataset.c === catFilter));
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
    paint();
  }

  function openItemModal(existing) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    let coverUrl = existing?.coverImageUrl || null;
    const imgStatus = el('span', { class: 'small muted', text: coverUrl ? 'Custom photo attached ✓' : 'Leave empty for smart auto thumbnail' });

    const form = el('form', { class: 'form-grid' },
      el('h3', { text: existing ? `Edit Report — ${existing.title}` : 'Report Lost or Found Item' }),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' },
          el('label', { text: 'Type' }),
          el('select', { name: 'kind' },
            ['LOST', 'FOUND'].map((k) => el('option', { value: k, selected: (existing?.kind || 'LOST') === k, text: k === 'LOST' ? 'Lost Item' : 'Found Item' }))
          )
        ),
        el('div', { class: 'field' },
          el('label', { text: 'Category (sets auto thumbnail)' }),
          el('select', { name: 'category' },
            CAT_TAGS.slice(1).map((c) => el('option', { value: c, selected: (existing?.category || 'Books') === c, text: c }))
          )
        )
      ),
      el('div', { class: 'field' }, el('label', { text: 'Item Title' }), el('input', { name: 'title', value: existing?.title || '', placeholder: 'e.g. SEU ID Card, Blue Java Book, Silver Pen', required: true })),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Location' }), el('input', { name: 'approximateLocation', value: existing?.approximateLocation || '', placeholder: 'e.g. Library 3rd Floor', required: true })),
        el('div', { class: 'field' },
          el('label', { text: 'Association' }),
          el('select', { name: 'associationId' },
            associations.map((a) => el('option', { value: a.id, selected: a.id === (existing?.associationId || associationId || me?.associations?.[0]?.id), text: a.name }))
          )
        )
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Your Name' }), el('input', { name: 'posterName', value: existing?.postedBy || me?.displayName || '', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Phone / WhatsApp' }), el('input', { name: 'posterPhone', value: existing?.posterPhone || me?.phone || '', placeholder: '01XXXXXXXXX', required: true }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Email (auto-filled)' }), el('input', { name: 'posterEmail', type: 'email', value: existing?.posterEmail || me?.email || '', required: true })),
      el('div', { class: 'field' }, el('label', { text: 'Details (optional)' }), el('textarea', { name: 'description', rows: 2, text: existing?.description || '', placeholder: 'Color, marks, or safe details...' })),
      el('div', { class: 'row-actions', style: 'align-items:center;' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Upload Real Photo', onClick: () => pickImageFile((u) => { coverUrl = u; imgStatus.textContent = 'Photo attached ✓'; }, (m) => toast(m, true)) }),
        imgStatus
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: existing ? 'Save Changes' : 'Publish Publicly' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      try {
        if (existing) {
          await api.patch(`/lost-found/${existing.id}`, { ...d, posterWhatsapp: d.posterPhone, coverImageUrl: coverUrl });
          toast('Report updated');
        } else {
          await api.post('/lost-found', { ...d, posterWhatsapp: d.posterPhone, coverImageUrl: coverUrl });
          toast('Posted publicly across all 8 divisions!');
        }
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openClaimModal(item) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: item.kind === 'LOST' ? `I Found This — ${item.title}` : `Claim Item — ${item.title}` }),
      el('p', { class: 'small muted', text: 'Your proof & contact are sent privately to the poster & admin. Once accepted, this item moves to Resolved History.' }),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Your Phone' }), el('input', { name: 'phone', value: me?.phone || '', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Your Email' }), el('input', { name: 'email', type: 'email', value: me?.email || '', required: true }))
      ),
      el('div', { class: 'field' },
        el('label', { text: 'Proof / Found Note' }),
        el('textarea', { name: 'evidenceNote', rows: 3, required: true, placeholder: 'Describe unique marks, serial #, or where/when you found it...' })
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Submit Privately' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post(`/lost-found/${item.id}/claims`, Object.fromEntries(new FormData(form)));
        toast('Claim submitted privately!');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  async function openClaimsReviewModal(item) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const claims = (await api.get(`/lost-found/${item.id}/claims`, { signal }).catch(() => [])) || [];
    body.append(
      el('h3', { text: `Claims — ${item.title}` }),
      el('p', { class: 'small muted', text: 'Accepting a match immediately marks this item RESOLVED and moves it to History.' }),
      claims.length
        ? el('div', { class: 'stack', style: 'margin-top:12px;' }, claims.map((c) => el('div', { class: 'donor-contact-card' },
            el('div', { style: 'min-width:0;' },
              el('div', { style: 'display:flex;gap:6px;align-items:center;margin-bottom:4px;' }, statusPill(c.status), el('strong', { text: c.claimantName })),
              el('p', { class: 'small', text: c.evidenceNote }),
              el('small', { class: 'muted', text: `${c.claimantPhone || ''} ${c.claimantEmail ? `· ${c.claimantEmail}` : ''}` })
            ),
            c.status === 'PENDING'
              ? el('button', { class: 'btn btn-sm', type: 'button', text: 'Accept & Resolve', onClick: async () => {
                  try {
                    await api.post(`/lost-found/claims/${c.id}/accept`);
                    toast('Matched! Item moved to Resolved History.');
                    dlg.close();
                    load();
                  } catch (err) { toast(err.message, true); }
                }})
              : null
          )))
        : emptyState('No claims yet', 'Once someone submits proof or says they found it, review it here.'),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;margin-top:14px;' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Close', onClick: () => dlg.close() })
      )
    );
    dlg.showModal();
  }

  function openDeleteModal(item) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    body.append(el('div', { class: 'stack' },
      el('h3', { text: `Delete "${item.title}"?` }),
      el('p', { class: 'small muted', text: 'This permanently removes the report and its claims and records the action in Audit Logs.' }),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn btn-danger', type: 'button', text: 'Confirm Delete', onClick: async () => {
          try {
            await api.del(`/lost-found/${item.id}`);
            toast('Report removed');
            dlg.close();
            load();
          } catch (err) { toast(err.message, true); }
        }})
      )
    ));
    dlg.showModal();
  }

  function paint() {
    const activeItems = items.filter((x) => x.status !== 'RESOLVED');
    const historyItems = items.filter((x) => x.status === 'RESOLVED');
    tabs.querySelector('[data-t="ACTIVE"]').textContent = `Active Board (${activeItems.length})`;
    tabs.querySelector('[data-t="HISTORY"]').textContent = `History · Resolved (${historyItems.length})`;

    const source = activeTab === 'ACTIVE' ? activeItems : historyItems;
    const q = query.trim().toLowerCase();
    const list = source.filter((l) => {
      const okK = kindFilter === 'ALL' || l.kind === kindFilter;
      const okC = catFilter === 'All Categories' || String(l.category || '').toLowerCase() === catFilter.toLowerCase();
      const okQ = !q || `${l.title} ${l.category} ${l.approximateLocation} ${l.associationName || ''} ${l.postedBy || ''} ${l.posterPhone || ''} ${l.posterEmail || ''} ${l.kind}`.toLowerCase().includes(q);
      return okK && okC && okQ;
    });

    clear(host);
    if (!list.length) {
      host.append(emptyState(activeTab === 'ACTIVE' ? 'No active items match' : 'No resolved items yet', activeTab === 'ACTIVE' ? 'Try another filter tag or post a new report.' : 'Completed handovers will appear here as read-only history.'));
      return;
    }

    host.append(el('div', { class: 'smart-grid' }, list.map((l) => {
      const isResolved = l.status === 'RESOLVED';
      const isOwner = Boolean(me?.userId && l.postedById === me.userId);
      const canManage = isAdmin || isOwner;
      const waDigits = String(l.posterWhatsapp || l.posterPhone || '').replace(/\D/g, '');

      const cardStyle = isResolved
        ? 'display:flex;flex-direction:column;opacity:0.78;filter:grayscale(0.28);'
        : 'display:flex;flex-direction:column;';

      return el('article', { class: 'assoc-card', style: cardStyle },
        el('div', { class: 'cover-overlay-wrap', style: 'height:158px;' },
          coverMedia(l.coverImageUrl, lostItemCover(l.category, l.kind, l.title)),
          el('div', { class: 'cover-badge-tl' },
            el('span', { class: 'cover-pill', text: l.category || 'Item' }),
            el('span', { class: l.kind === 'LOST' ? 'cover-pill danger' : 'cover-pill emerald', text: l.kind })
          )
        ),
        el('div', { style: 'padding:14px 16px;display:flex;flex-direction:column;gap:7px;flex:1;' },
          el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;' },
            isResolved ? el('span', { class: 'pill', text: 'RESOLVED ✓' }) : statusPill(l.status),
            el('span', { class: 'pill info', text: `From: ${l.associationName || 'Central'}` })
          ),
          el('h3', { text: l.title, style: 'font-size:16px;' }),
          el('p', { class: 'small muted', text: `${l.category} · ${l.approximateLocation}` }),
          // Compact contact chip (inside logged-in workspace!)
          el('div', { style: 'padding:8px 10px;border-radius:10px;background:var(--bg);border:1px solid var(--line);display:grid;gap:3px;font-size:11.5px;' },
            el('strong', { text: l.postedBy || 'SEU Student' }),
            el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;color:var(--muted);' },
              l.posterPhone ? el('a', { class: 'link', style: 'font-size:11.5px;', href: `tel:${l.posterPhone.replace(/[^\d+]/g, '')}`, text: l.posterPhone }) : null,
              waDigits ? el('a', { class: 'link', style: 'font-size:11.5px;', href: `https://wa.me/${waDigits}`, target: '_blank', rel: 'noopener noreferrer', text: 'WhatsApp' }) : null,
              l.posterEmail ? el('a', { class: 'link', style: 'font-size:11.5px;word-break:break-all;', href: `mailto:${l.posterEmail}`, text: l.posterEmail }) : null
            )
          ),
          isResolved
            ? el('div', { class: 'banner', style: 'margin:4px 0 0;padding:8px 10px;font-size:11.5px;' },
                el('strong', { text: 'Completed: ' }),
                el('span', { text: `${l.resolvedNote || 'Returned to owner'}${l.resolvedAt ? ` · ${new Date(l.resolvedAt).toLocaleDateString()}` : ''}` })
              )
            : null,
          el('div', { class: 'card-foot', style: 'margin-top:auto;padding-top:8px;gap:6px;flex-wrap:wrap;' },
            isResolved
              ? el('span', { class: 'pill', text: 'Closed · Read-Only' })
              : el('button', { class: 'btn btn-sm', type: 'button', text: l.kind === 'LOST' ? 'I Found This' : 'Claim Item', onClick: () => openClaimModal(l) }),
            canManage && !isResolved
              ? el('div', { class: 'row-actions', style: 'gap:4px;' },
                  el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: `Claims (${l.claimCount || 0})`, onClick: () => openClaimsReviewModal(l) }),
                  el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Edit', onClick: () => openItemModal(l) }),
                  el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Resolve', onClick: async () => {
                    await api.post(`/lost-found/${l.id}/resolve`, { note: `Marked resolved by ${me?.displayName || 'Admin'}` });
                    toast('Item moved to Resolved History');
                    load();
                  }}),
                  el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Delete', onClick: () => openDeleteModal(l) })
                )
              : (isAdmin ? el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Delete', onClick: () => openDeleteModal(l) }) : null)
          )
        )
      );
    })));
  }

  async function load() {
    try {
      [items, associations] = await Promise.all([
        api.get('/public/lost-found', { signal }).then((x) => x || []),
        api.get('/public/associations', { signal }).then((x) => x || []).catch(() => []),
      ]);
      paint();
    } catch (err) {
      host.append(emptyState('Could not load items', err.message));
    }
  }
  await load();
}
