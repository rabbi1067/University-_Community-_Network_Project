// Mess & Hostel Finder (F35) — Multi-photo gallery (Room/Bath/Balcony), Utilities, House/Road #,
// Clean summary cards -> Full Detail View with Back button, Admin/Super Admin Edit & Delete!
import { el, clear, pageHeader, statusPill, emptyState } from '../dom.js';
import { pickImageFile, coverMedia } from '../media.js';
import { housingCover } from '../icons.js';

const TYPE_TAGS = ['ALL', 'MESS', 'HOSTEL', 'SUBLET', 'SEAT'];
const UTILITY_OPTIONS = ['WiFi', 'Gas', 'Water', 'Lift', 'Meal', 'Attached Bath', 'Balcony', 'Security'];
const PHOTO_LABELS = ['Room', 'Washroom', 'Balcony', 'Kitchen', 'Building'];

export async function mount(container, { api, me, associationId, hasPermission, toast, signal }) {
  const isAdmin = hasPermission('ASSOCIATION_MANAGE') || hasPermission('MEMBERS_DECIDE') || hasPermission('MODERATION_MANAGE') || hasPermission('OPPORTUNITY_MODERATE');
  let items = [];
  let associations = [];
  let typeFilter = 'ALL';
  let utilFilter = 'ALL';
  let query = '';
  let activeDetailId = null;

  const host = el('div');
  container.append(host);

  function openListingModal(existing) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);

    const photos = existing?.images ? structuredClone(existing.images) : [];
    const selectedUtils = new Set(existing?.utilities || []);
    const photoPreview = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;' });
    const labelSelect = el('select', { class: 'scope-select', style: 'min-height:36px;max-width:140px;' },
      PHOTO_LABELS.map((l) => el('option', { value: l, text: l }))
    );

    function renderPhotos() {
      clear(photoPreview);
      photos.forEach((p, idx) => {
        photoPreview.append(el('div', { style: 'position:relative;width:82px;height:66px;border-radius:10px;overflow:hidden;border:1px solid var(--line);' },
          el('img', { src: p.url, alt: p.label, style: 'width:100%;height:100%;object-fit:cover;' }),
          el('span', { style: 'position:absolute;bottom:2px;left:2px;right:2px;background:rgba(15,23,42,0.72);color:#fff;font-size:9px;text-align:center;border-radius:4px;padding:1px;', text: p.label }),
          el('button', {
            type: 'button', text: '×',
            style: 'position:absolute;top:2px;right:2px;width:18px;height:18px;border-radius:50%;background:#ef4444;color:#fff;font-size:11px;display:grid;place-items:center;',
            onClick: () => { photos.splice(idx, 1); renderPhotos(); },
          })
        ));
      });
    }
    renderPhotos();

    const utilPicker = el('div', { class: 'row-actions', style: 'gap:6px;flex-wrap:wrap;' },
      UTILITY_OPTIONS.map((u) => el('button', {
        class: selectedUtils.has(u) ? 'tab-btn active' : 'tab-btn',
        type: 'button', text: u,
        style: 'padding:4px 10px;font-size:11.5px;',
        onClick: (e) => {
          if (selectedUtils.has(u)) selectedUtils.delete(u);
          else selectedUtils.add(u);
          e.currentTarget.classList.toggle('active', selectedUtils.has(u));
        },
      }))
    );

    const form = el('form', { class: 'form-grid' },
      el('h3', { text: existing ? `Edit Listing — ${existing.title}` : 'Post Housing Listing' }),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' },
          el('label', { text: 'Type' }),
          el('select', { name: 'housingType' }, TYPE_TAGS.slice(1).map((t) => el('option', { value: t, selected: (existing?.housingType || 'MESS') === t, text: t })))
        ),
        el('div', { class: 'field' },
          el('label', { text: 'Gender Preference' }),
          el('select', { name: 'gender' }, ['MALE', 'FEMALE', 'ANY'].map((g) => el('option', { value: g, selected: (existing?.gender || 'ANY') === g, text: g })))
        )
      ),
      el('div', { class: 'field' }, el('label', { text: 'Listing Title' }), el('input', { name: 'title', value: existing?.title || '', placeholder: 'e.g. 2-Seat Mess near Tejgaon Link', required: true })),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Area / Neighborhood' }), el('input', { name: 'areaName', value: existing?.areaName || '', placeholder: 'e.g. Tejgaon, Dhaka', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Road #' }), el('input', { name: 'roadNo', value: existing?.roadNo || '', placeholder: 'e.g. Road 7' }))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'House / Holding #' }), el('input', { name: 'houseNo', value: existing?.houseNo || '', placeholder: 'e.g. House 24/B' })),
        el('div', { class: 'field' }, el('label', { text: 'Floor / Flat' }), el('input', { name: 'floor', value: existing?.floor || '', placeholder: 'e.g. 4th Floor (4A)' }))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Monthly Rent (BDT)' }), el('input', { name: 'rentBdt', type: 'number', min: 500, value: String(existing?.rentBdt || 4000), required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Advance / Deposit (BDT)' }), el('input', { name: 'depositBdt', type: 'number', min: 0, value: String(existing?.depositBdt || existing?.rentBdt || 4000) }))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Seats / Rooms Available' }), el('input', { name: 'seatsAvailable', type: 'number', min: 1, value: String(existing?.seatsAvailable || 1) })),
        el('div', { class: 'field' },
          el('label', { text: 'Association' }),
          el('select', { name: 'associationId' },
            associations.map((a) => el('option', { value: a.id, selected: a.id === (existing?.associationId || associationId || me?.associations?.[0]?.id), text: a.name }))
          )
        )
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Contact Phone / WhatsApp' }), el('input', { name: 'ownerPhone', value: existing?.ownerPhone || me?.phone || '', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Contact Email' }), el('input', { name: 'ownerEmail', type: 'email', value: existing?.ownerEmail || me?.email || '', required: true }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Utilities & Facilities' }), utilPicker),
      el('div', { class: 'field' }, el('label', { text: 'Full Details (shown on Detail page)' }), el('textarea', { name: 'details', rows: 3, text: existing?.details || '', placeholder: 'Describe room size, rules, distance to campus, meal schedule...' })),
      el('div', { class: 'field' },
        el('label', { text: 'Multiple Photos (Room, Washroom, Balcony, Kitchen — max 6)' }),
        el('div', { class: 'row-actions', style: 'align-items:center;' },
          labelSelect,
          el('button', {
            class: 'btn btn-outline btn-sm', type: 'button', text: '+ Add Photo',
            onClick: () => {
              if (photos.length >= 6) { toast('Maximum 6 photos per listing.', true); return; }
              pickImageFile((u) => { photos.push({ label: labelSelect.value, url: u }); renderPhotos(); }, (m) => toast(m, true));
            },
          })
        ),
        photoPreview
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: existing ? 'Save Listing' : 'Publish Publicly' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      const payload = {
        ...d,
        ownerWhatsapp: d.ownerPhone,
        ownerName: existing?.ownerName || me?.displayName || 'SEU Student',
        utilities: [...selectedUtils],
        images: photos,
      };
      try {
        if (existing) {
          await api.patch(`/housing/${existing.id}`, payload);
          toast('Housing listing updated');
        } else {
          await api.post('/housing', payload);
          toast('Housing listing published across all divisions!');
        }
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openDeleteModal(h) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    body.append(el('div', { class: 'stack' },
      el('h3', { text: `Delete "${h.title}"?` }),
      el('p', { class: 'small muted', text: 'Permanently removes this housing listing and logs the deletion in Audit Logs.' }),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn btn-danger', type: 'button', text: 'Confirm Delete', onClick: async () => {
          try {
            await api.del(`/housing/${h.id}`);
            toast('Listing deleted');
            activeDetailId = null;
            dlg.close();
            load();
          } catch (err) { toast(err.message, true); }
        }})
      )
    ));
    dlg.showModal();
  }

  function openContactModal(h) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Request Visit — ${h.title}` }),
      el('p', { class: 'small muted', text: `${h.areaName} · ৳${Number(h.rentBdt || 0).toLocaleString()}/mo` }),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Your Phone' }), el('input', { name: 'phone', value: me?.phone || '', placeholder: '01XXXXXXXXX', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Your Email' }), el('input', { name: 'email', type: 'email', value: me?.email || '', required: true }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Preferred Visit Time / Note' }), el('textarea', { name: 'message', rows: 3, required: true, placeholder: 'When would you like to visit or move in?' })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Send Request' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post(`/housing/${h.id}/contact-requests`, {
          name: me?.displayName || 'SEU Student',
          ...Object.fromEntries(new FormData(form)),
        });
        toast('Visit request sent!');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openMarkBookedModal(h) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    body.append(el('div', { class: 'stack' },
      el('h3', { text: `Mark "${h.title}" as Booked?` }),
      el('p', { class: 'small muted', text: 'This listing will be automatically removed from the active Housing board.' }),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'button', text: 'Confirm Booked', onClick: async () => {
          try {
            await api.post(`/housing/${h.id}/mark-booked`, {});
            toast('Marked booked — removed from active Housing board.');
            activeDetailId = null;
            dlg.close();
            load();
          } catch (err) { toast(err.message, true); }
        }})
      )
    ));
    dlg.showModal();
  }

  function renderDetail(h, idx) {
    clear(host);
    const imgs = h.images || [];
    let selectedPhoto = 0;
    const isOwner = Boolean(me?.userId && h.ownerId === me.userId);
    const canManage = isAdmin || isOwner;
    const waDigits = String(h.ownerWhatsapp || h.ownerPhone || '').replace(/\D/g, '');

    const mainStage = el('div', { style: 'height:clamp(220px,30vw,340px);border-radius:16px;overflow:hidden;background:var(--surface-alt);position:relative;' });
    const thumbStrip = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;' });

    function paintGallery() {
      clear(mainStage);
      if (imgs.length) {
        const cur = imgs[selectedPhoto];
        mainStage.append(
          el('img', { src: cur.url, alt: cur.label, style: 'width:100%;height:100%;object-fit:cover;display:block;' }),
          el('span', { style: 'position:absolute;bottom:12px;left:12px;background:rgba(15,23,42,0.78);color:#fff;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:700;', text: `${cur.label} · ${selectedPhoto + 1}/${imgs.length}` })
        );
      } else {
        mainStage.append(housingCover(h.housingType, idx));
      }
      clear(thumbStrip);
      imgs.forEach((im, i) => {
        thumbStrip.append(el('button', {
          type: 'button',
          style: `width:92px;height:68px;border-radius:10px;overflow:hidden;padding:0;border:2px solid ${i === selectedPhoto ? 'var(--primary)' : 'var(--line)'};position:relative;`,
          onClick: () => { selectedPhoto = i; paintGallery(); },
        },
          el('img', { src: im.url, alt: im.label, style: 'width:100%;height:100%;object-fit:cover;display:block;' }),
          el('span', { style: 'position:absolute;bottom:2px;left:2px;right:2px;background:rgba(15,23,42,0.7);color:#fff;font-size:9px;text-align:center;', text: im.label })
        ));
      });
    }
    paintGallery();

    const visitReqCard = canManage ? el('article', { class: 'card' }, el('h3', { text: 'Visit Requests' }), el('p', { class: 'small muted', text: 'Loading requests...' })) : null;
    if (canManage && visitReqCard) {
      api.get(`/housing/${h.id}/contact-requests`, { signal }).then((reqs) => {
        clear(visitReqCard);
        const list = reqs || [];
        visitReqCard.append(el('h3', { text: `Visit Requests (${list.length})` }));
        if (!list.length) {
          visitReqCard.append(el('p', { class: 'small muted', text: 'No visit requests yet.', style: 'margin-top:6px;' }));
          return;
        }
        visitReqCard.append(el('div', { class: 'stack', style: 'margin-top:10px;gap:8px;' }, list.map((rq) =>
          el('div', { class: 'donor-contact-card' },
            el('div', { style: 'min-width:0;' },
              el('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;' },
                statusPill(rq.status || 'PENDING'),
                el('strong', { text: rq.requesterName || 'Student' })
              ),
              el('p', { class: 'small', text: rq.message || '' }),
              el('small', { class: 'muted', text: [rq.requesterPhone, rq.requesterEmail].filter(Boolean).join(' · ') })
            ),
            rq.status === 'PENDING'
              ? el('button', {
                  class: 'btn btn-sm', type: 'button', text: 'Accept & Mark Booked',
                  onClick: async () => {
                    try {
                      await api.post(`/housing/contact-requests/${rq.id}/accept`, {});
                      toast('Request accepted — listing marked booked & removed from board.');
                      activeDetailId = null;
                      load();
                    } catch (err) { toast(err.message, true); }
                  },
                })
              : null
          )
        )));
      }).catch(() => {});
    }

    host.append(
      el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: '← Back to Listings', onClick: () => { activeDetailId = null; paint(); } }),
        canManage ? el('div', { class: 'row-actions' },
          el('button', { class: 'btn btn-sm', type: 'button', text: 'Mark Booked', onClick: () => openMarkBookedModal(h) }),
          el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Edit', onClick: () => openListingModal(h) }),
          el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Delete', onClick: () => openDeleteModal(h) })
        ) : null
      ),
      el('div', { class: 'overview-grid' },
        el('div', { class: 'stack' },
          el('article', { class: 'card' },
            mainStage,
            imgs.length ? thumbStrip : null,
            el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:14px;align-items:center;' },
              statusPill(h.housingType),
              el('span', { class: 'pill', text: `${h.gender || 'ANY'}` === 'ANY' ? 'Any Gender' : `${h.gender}` }),
              el('span', { class: 'pill info', text: h.associationName || 'Central' })
            ),
            el('h2', { text: h.title, style: 'margin-top:10px;font-size:24px;' }),
            el('p', { class: 'small muted', text: [h.houseNo, h.roadNo, h.floor, h.areaName].filter(Boolean).join(', '), style: 'margin-top:4px;' }),
            el('p', { style: 'margin-top:12px;font-size:14.5px;line-height:1.6;', text: h.details || '' })
          ),
          el('article', { class: 'card' },
            el('h3', { text: 'Utilities' }),
            el('div', { class: 'row-actions', style: 'margin-top:10px;gap:8px;flex-wrap:wrap;' },
              (h.utilities || []).length
                ? h.utilities.map((u) => el('span', { class: 'pill', style: 'font-size:12.5px;padding:6px 12px;', text: `✓ ${u}` }))
                : el('span', { class: 'small muted', text: 'None listed.' })
            )
          ),
          visitReqCard
        ),
        el('aside', { class: 'stack' },
          el('article', { class: 'card pastel-sage', style: 'border-color:transparent;' },
            el('small', { style: 'font-weight:700;opacity:0.85;', text: 'Monthly Rent' }),
            el('div', { style: 'font-family:var(--font-display);font-size:30px;font-weight:700;margin:2px 0;', text: `৳${Number(h.rentBdt || 0).toLocaleString()}` }),
            el('div', { class: 'small', style: 'display:grid;gap:4px;margin-top:8px;' },
              el('span', { text: `Deposit: ৳${Number(h.depositBdt || h.rentBdt || 0).toLocaleString()}` }),
              el('span', { text: `Seats: ${h.seatsAvailable || 1}` }),
              h.houseNo ? el('span', { text: `House #: ${h.houseNo}` }) : null,
              h.roadNo ? el('span', { text: `Road #: ${h.roadNo}` }) : null,
              h.floor ? el('span', { text: `Floor: ${h.floor}` }) : null
            )
          ),
          el('article', { class: 'card' },
            el('h3', { text: 'Contact' }),
            el('div', { style: 'display:grid;gap:4px;margin-top:10px;font-size:13.5px;' },
              el('strong', { text: h.ownerName || h.postedBy || 'Owner' }),
              h.ownerPhone ? el('span', { class: 'muted', text: h.ownerPhone }) : null,
              h.ownerEmail ? el('span', { class: 'muted', style: 'word-break:break-all;', text: h.ownerEmail }) : null
            ),
            el('div', { class: 'contact-btn-row', style: 'margin-top:12px;' },
              h.ownerPhone ? el('a', { class: 'contact-btn call', href: `tel:${h.ownerPhone.replace(/[^\d+]/g, '')}`, text: 'Call' }) : null,
              waDigits ? el('a', { class: 'contact-btn whatsapp', href: `https://wa.me/${waDigits}`, target: '_blank', rel: 'noopener noreferrer', text: 'WhatsApp' }) : null,
              h.ownerEmail ? el('a', { class: 'contact-btn email', href: `mailto:${h.ownerEmail}`, text: 'Email' }) : null
            ),
            el('button', { class: 'btn', type: 'button', style: 'width:100%;margin-top:12px;', text: 'Request Visit', onClick: () => openContactModal(h) })
          )
        )
      )
    );
  }

  function paint() {
    clear(host);
    if (activeDetailId) {
      const idx = items.findIndex((x) => x.id === activeDetailId);
      if (idx >= 0) { renderDetail(items[idx], idx); return; }
      activeDetailId = null;
    }

    const postBtn = el('button', { class: 'btn btn-sm', type: 'button', text: '+ Post Housing', onClick: () => openListingModal(null) });
    host.append(pageHeader('Housing', 'Mess, hostels & sublets.', postBtn));

    const filterCard = el('div', { class: 'card', style: 'padding:12px 14px;display:grid;gap:10px;margin-bottom:14px;' },
      el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;' },
        el('input', {
          type: 'search', value: query,
          placeholder: 'Search area, road #, utility, or association...',
          style: 'flex:1;min-width:210px;padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--bg);',
          onInput: (e) => { query = e.target.value; paintGrid(); },
        }),
        el('div', { class: 'row-actions', id: 'housing-type-tags', style: 'gap:6px;flex-wrap:wrap;' },
          TYPE_TAGS.map((t) => el('button', {
            class: t === typeFilter ? 'tab-btn active' : 'tab-btn',
            type: 'button', dataset: { t }, text: t === 'ALL' ? 'All' : t.charAt(0) + t.slice(1).toLowerCase(),
            onClick: () => {
              typeFilter = t;
              filterCard.querySelectorAll('[data-t]').forEach((b) => b.classList.toggle('active', b.dataset.t === typeFilter));
              paintGrid();
            },
          }))
        )
      ),
      el('div', { class: 'row-actions', id: 'housing-util-tags', style: 'gap:6px;flex-wrap:wrap;' },
        ['ALL', ...UTILITY_OPTIONS].map((u) => el('button', {
          class: u === utilFilter ? 'tab-btn active' : 'tab-btn',
          type: 'button', dataset: { u }, text: u === 'ALL' ? 'Any Utility' : u,
          style: 'padding:4px 10px;font-size:11.5px;',
          onClick: () => {
            utilFilter = u;
            filterCard.querySelectorAll('[data-u]').forEach((b) => b.classList.toggle('active', b.dataset.u === utilFilter));
            paintGrid();
          },
        }))
      )
    );
    const gridHost = el('div');
    host.append(filterCard, gridHost);

    function paintGrid() {
      clear(gridHost);
      const q = query.trim().toLowerCase();
      const list = items.filter((h) => {
        const okT = typeFilter === 'ALL' || h.housingType === typeFilter;
        const okU = utilFilter === 'ALL' || (h.utilities || []).includes(utilFilter);
        const okQ = !q || `${h.title} ${h.areaName} ${h.roadNo || ''} ${h.houseNo || ''} ${h.housingType} ${h.rentBdt} ${h.associationName || ''} ${(h.utilities || []).join(' ')}`.toLowerCase().includes(q);
        return okT && okU && okQ;
      });
      if (!list.length) {
        gridHost.append(emptyState('No matching housing listings', 'Try clearing utility/type tags or post a new mess/hostel listing.'));
        return;
      }
      gridHost.append(el('div', { class: 'smart-grid' }, list.map((h, idx) => {
        const isOwner = Boolean(me?.userId && h.ownerId === me.userId);
        const canManage = isAdmin || isOwner;
        const cover = h.images?.[0]?.url || null;
        const topUtils = (h.utilities || []).slice(0, 4);
        const addrLine = [h.houseNo, h.roadNo, h.areaName].filter(Boolean).join(', ');
        return el('article', { class: 'assoc-card', style: 'min-width:0;cursor:pointer;', onClick: () => { activeDetailId = h.id; paint(); } },
          el('div', { class: 'cover-overlay-wrap' },
            coverMedia(cover, housingCover(h.housingType, idx)),
            el('div', { class: 'cover-badge-tl' },
              el('span', { class: 'cover-pill', text: h.housingType }),
              el('span', { class: 'cover-pill dark', text: h.gender === 'ANY' ? 'Any' : h.gender })
            ),
            el('div', { class: 'cover-badge-tr' },
              el('span', { class: 'cover-pill emerald', text: `${h.seatsAvailable || 1} Seat${(h.seatsAvailable || 1) === 1 ? '' : 's'}` })
            ),
            h.images?.length ? el('div', { class: 'cover-badge-br' },
              el('span', { class: 'cover-pill dark', text: `${h.images.length} photo${h.images.length === 1 ? '' : 's'}` })
            ) : null
          ),
          el('div', { style: 'padding:15px 16px 16px;display:flex;flex-direction:column;gap:8px;flex:1;' },
            el('div', { style: 'display:flex;justify-content:space-between;align-items:baseline;gap:8px;' },
              el('h3', { text: h.title, style: 'font-size:16px;line-height:1.28;flex:1;min-width:0;' }),
              el('strong', { style: 'font-size:16.5px;color:var(--primary);white-space:nowrap;', text: `৳${Number(h.rentBdt || 0).toLocaleString()}/mo` })
            ),
            el('p', { class: 'small muted', text: addrLine }),
            topUtils.length ? el('div', { class: 'row-actions', style: 'gap:5px;flex-wrap:wrap;' },
              topUtils.map((u) => el('span', { class: 'pill', style: 'font-size:10.5px;padding:3px 8px;', text: u }))
            ) : null,
            el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;' },
              el('span', { class: 'pill info', text: h.associationName || 'Central' }),
              canManage && h.requestCount > 0 ? el('span', { class: 'pill warn', text: `${h.requestCount} Visit Req` }) : null
            ),
            el('div', { class: 'card-action-bar' },
              el('button', { class: 'btn btn-sm btn-grow', type: 'button', text: 'View Details & Photos →', onClick: (e) => { e.stopPropagation(); activeDetailId = h.id; paint(); } }),
              canManage ? el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Booked', onClick: (e) => { e.stopPropagation(); openMarkBookedModal(h); } }) : null,
              canManage ? el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Edit', onClick: (e) => { e.stopPropagation(); openListingModal(h); } }) : null,
              canManage ? el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Delete', onClick: (e) => { e.stopPropagation(); openDeleteModal(h); } }) : null
            )
          )
        );
      })));
    }
    paintGrid();
  }

  async function load() {
    try {
      [items, associations] = await Promise.all([
        api.get('/public/housing', { signal }).then((x) => x || []),
        api.get('/public/associations', { signal }).then((x) => x || []).catch(() => []),
      ]);
      paint();
    } catch (err) {
      host.append(emptyState('Could not load housing', err.message));
    }
  }
  await load();
}
