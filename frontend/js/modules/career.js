// Career Portal (F31) — Unique role-matched covers ({ Java } Spring Boot, Frontend UI, Data/AI),
// smart-grid (zero empty side gaps!), live search, filter tags, Save toggle,
// and full Admin / Super Admin CRUD (+ Post, Edit, Delete confirm modal, Upload Cover, Public toggle)!
import { el, clear, pageHeader, statusPill, emptyState } from '../dom.js';
import { careerCover } from '../icons.js';
import { pickImageFile, coverMedia } from '../media.js';

const TYPE_TAGS = [
  { key: 'ALL', label: 'All' },
  { key: 'INTERNSHIP', label: 'Internship' },
  { key: 'JOB', label: 'Job' },
  { key: 'FELLOWSHIP', label: 'Fellowship' },
  { key: 'JAVA', label: 'Java · Backend' },
  { key: 'FRONTEND', label: 'Frontend' },
  { key: 'REMOTE', label: 'Remote' },
  { key: 'SAVED', label: 'Saved' },
];

export async function mount(container, { api, hasPermission, toast, signal }) {
  const canManage = hasPermission('OPPORTUNITY_MODERATE') || hasPermission('ASSOCIATION_MANAGE') || hasPermission('MEMBERS_DECIDE');
  let items = [];
  let savedIds = new Set();
  let activeTag = 'ALL';
  let query = '';

  const addBtn = canManage
    ? el('button', { class: 'btn btn-sm', type: 'button', text: '+ Post Opportunity', onClick: () => openFormModal(null) })
    : null;

  container.append(
    pageHeader('Career Portal', 'Jobs, internships & fellowships.', addBtn)
  );

  const filterCard = el('div', { class: 'card', style: 'padding:12px 14px;display:grid;gap:10px;margin-bottom:14px;' },
    el('input', {
      type: 'search',
      placeholder: 'Search role, company, or skill...',
      style: 'width:100%;padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--bg);',
      onInput: (e) => { query = e.target.value; paint(); },
    }),
    el('div', { class: 'row-actions', id: 'career-tags', style: 'gap:6px;flex-wrap:wrap;' },
      TYPE_TAGS.map((t) => el('button', {
        class: t.key === activeTag ? 'tab-btn active' : 'tab-btn',
        type: 'button', dataset: { k: t.key }, text: t.label,
        style: 'padding:5px 12px;font-size:12px;',
        onClick: () => {
          activeTag = t.key;
          filterCard.querySelectorAll('[data-k]').forEach((b) => b.classList.toggle('active', b.dataset.k === activeTag));
          paint();
        },
      }))
    )
  );

  const host = el('div');
  container.append(filterCard, host);

  function openPreview(c) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    body.append(
      el('div', { class: 'stack' },
        el('div', { style: 'height:148px;border-radius:14px;overflow:hidden;' }, coverMedia(c.coverImageUrl, careerCover(c.listingType, c.title, c.employer))),
        el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;' },
          statusPill(c.listingType),
          el('span', { class: 'pill pastel-gold', text: c.location || 'Dhaka' }),
          el('span', { class: c.isPublic !== false ? 'pill info' : 'pill warn', text: c.isPublic !== false ? 'Public Summary' : 'Members Only' })
        ),
        el('h3', { text: c.title, style: 'font-size:21px;' }),
        el('p', { class: 'small muted', text: `${c.employer}${c.stipend ? ` · ${c.stipend}` : ''}${c.deadline ? ` · Deadline: ${c.deadline}` : ''}` }),
        el('p', { class: 'small', style: 'line-height:1.55;', text: c.description || 'Verified external HTTPS opportunity portal.' }),
        c.skills ? el('div', { class: 'row-actions', style: 'gap:6px;flex-wrap:wrap;' },
          c.skills.split(',').map((s) => el('span', { class: 'pill', text: s.trim() }))
        ) : null,
        el('div', { class: 'row-actions', style: 'justify-content:flex-end;margin-top:8px;' },
          el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Close', onClick: () => dlg.close() }),
          el('a', { class: 'btn btn-sm', href: c.applicationUrl, target: '_blank', rel: 'noopener noreferrer', text: 'Proceed to Apply ↗' })
        )
      )
    );
    dlg.showModal();
  }

  function openFormModal(existing) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    let coverUrl = existing?.coverImageUrl || null;
    const coverStatus = el('span', { class: 'small muted', text: coverUrl ? 'Custom thumbnail attached ✓' : 'Leave empty for unique role art' });

    const form = el('form', { class: 'form-grid' },
      el('h3', { text: existing ? `Edit Opportunity — ${existing.title}` : 'Post Career Opportunity' }),
      el('div', { class: 'field' }, el('label', { text: 'Role Title' }), el('input', { name: 'title', value: existing?.title || '', placeholder: 'e.g. Junior Java Backend Intern', required: true })),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Company / Lab' }), el('input', { name: 'employer', value: existing?.employer || '', required: true })),
        el('div', { class: 'field' },
          el('label', { text: 'Type' }),
          el('select', { name: 'listingType' }, ['INTERNSHIP', 'JOB', 'FELLOWSHIP'].map((t) => el('option', { value: t, selected: (existing?.listingType || 'INTERNSHIP') === t, text: t })))
        )
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Location' }), el('input', { name: 'location', value: existing?.location || 'Banani, Dhaka', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Stipend / Salary (Optional)' }), el('input', { name: 'stipend', value: existing?.stipend || '', placeholder: 'Optional · e.g. BDT 12,000 / mo' }))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Deadline' }), el('input', { name: 'deadline', type: 'date', value: existing?.deadline || '' })),
        el('div', { class: 'field' },
          el('label', { text: 'Visibility' }),
          el('select', { name: 'isPublic' },
            el('option', { value: 'true', selected: existing?.isPublic !== false, text: 'Public Summary + Verified Apply' }),
            el('option', { value: 'false', selected: existing?.isPublic === false, text: 'Verified SEU Members Only' })
          )
        )
      ),
      el('div', { class: 'field' }, el('label', { text: 'Skills (comma separated)' }), el('input', { name: 'skills', value: existing?.skills || '', placeholder: 'Java 21+, Spring Boot, SQL, REST API' })),
      el('div', { class: 'field' }, el('label', { text: 'HTTPS Application Link' }), el('input', { name: 'applicationUrl', type: 'url', value: existing?.applicationUrl || '', placeholder: 'https://...', required: true })),
      el('div', { class: 'field' }, el('label', { text: 'Description' }), el('textarea', { name: 'description', rows: 2, text: existing?.description || '' })),
      el('div', { class: 'row-actions', style: 'align-items:center;' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Upload Thumbnail', onClick: () => pickImageFile((u) => { coverUrl = u; coverStatus.textContent = 'Thumbnail ready ✓'; }, (m) => toast(m, true)) }),
        coverStatus
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: existing ? 'Save Changes' : 'Publish Opportunity' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      const payload = { ...d, isPublic: d.isPublic === 'true', coverImageUrl: coverUrl };
      try {
        if (existing) {
          await api.patch(`/careers/${existing.id}`, payload);
          toast('Opportunity updated');
        } else {
          await api.post('/careers', payload);
          toast('Opportunity published!');
        }
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openDeleteModal(c) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    body.append(el('div', { class: 'stack' },
      el('h3', { text: `Delete "${c.title}"?` }),
      el('p', { class: 'small muted', text: `Removes this listing from ${c.employer} and logs the action in Audit Logs.` }),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn btn-danger', type: 'button', text: 'Confirm Delete', onClick: async () => {
          try {
            await api.del(`/careers/${c.id}`);
            toast('Opportunity deleted');
            dlg.close();
            load();
          } catch (err) { toast(err.message, true); }
        }})
      )
    ));
    dlg.showModal();
  }

  function paint() {
    clear(host);
    const q = query.trim().toLowerCase();
    const list = items.filter((c) => {
      const hay = `${c.title} ${c.employer} ${c.location || ''} ${c.skills || ''} ${c.listingType}`.toLowerCase();
      let okTag = true;
      if (activeTag === 'SAVED') okTag = savedIds.has(c.id);
      else if (activeTag === 'JAVA') okTag = /\b(java|spring|springboot|backend)\b/.test(hay);
      else if (activeTag === 'FRONTEND') okTag = /\b(frontend|ui|ux|html|css|js|javascript|react)\b/.test(hay);
      else if (activeTag === 'REMOTE') okTag = /\b(remote|hybrid)\b/.test(hay);
      else if (activeTag !== 'ALL') okTag = c.listingType === activeTag;
      const okQ = !q || (q === 'java' ? /\bjava\b/.test(hay) : hay.includes(q));
      return okTag && okQ;
    });

    if (!list.length) {
      host.append(emptyState('No matching opportunities', 'Try clearing search or picking another tag.'));
      return;
    }

    host.append(el('div', { class: 'smart-grid' }, list.map((c) => {
      const isSaved = savedIds.has(c.id);
      const saveBtn = el('button', {
        class: isSaved ? 'btn btn-sm' : 'btn btn-outline btn-sm',
        type: 'button',
        text: isSaved ? 'Saved ✓' : 'Save',
      });
      saveBtn.addEventListener('click', async () => {
        try {
          await api.post(`/careers/${c.id}/save`);
          savedIds.add(c.id);
          saveBtn.textContent = 'Saved ✓';
          saveBtn.className = 'btn btn-sm';
          toast('Job listing saved!');
        } catch (e) { toast(e.message, true); }
      });

      const skillTags = String(c.skills || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 3);
      const badgeText = /\bjava\b/i.test(`${c.title} ${c.skills || ''}`) ? 'Java · Spring'
        : /\b(front|frontend|ui|html|css|react)\b/i.test(`${c.title} ${c.skills || ''}`) ? 'Frontend · UI'
        : c.listingType;

      return el('article', { class: 'assoc-card', style: 'min-width:0;' },
        el('div', { class: 'cover-overlay-wrap', style: 'cursor:pointer;', onClick: () => openPreview(c) },
          coverMedia(c.coverImageUrl, careerCover(c.listingType, c.title, c.employer)),
          el('div', { class: 'cover-badge-tl' },
            el('span', { class: 'cover-pill', text: badgeText })
          ),
          el('div', { class: 'cover-badge-tr' },
            el('span', { class: 'cover-pill dark', text: c.location || 'Dhaka' })
          )
        ),
        el('div', { style: 'padding:15px 16px 16px;display:flex;flex-direction:column;gap:8px;flex:1;' },
          el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;' },
            statusPill(c.listingType),
            c.deadline ? el('small', { class: 'muted', style: 'font-weight:700;', text: `Due: ${c.deadline}` }) : null
          ),
          el('h3', { text: c.title, style: 'font-size:16.5px;line-height:1.3;' }),
          el('p', { class: 'small muted', text: `${c.employer}${c.stipend ? ` · ${c.stipend}` : ''}` }),
          skillTags.length ? el('div', { class: 'row-actions', style: 'gap:5px;flex-wrap:wrap;' },
            skillTags.map((sk) => el('span', { class: 'pill info', style: 'font-size:10.5px;padding:3px 8px;', text: sk }))
          ) : null,
          el('div', { class: 'card-action-bar' },
            el('button', { class: 'btn btn-sm btn-grow', type: 'button', text: 'Apply Now ↗', onClick: () => openPreview(c) }),
            saveBtn,
            canManage ? el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Edit', onClick: () => openFormModal(c) }) : null,
            canManage ? el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Delete', onClick: () => openDeleteModal(c) }) : null
          )
        )
      );
    })));
  }

  async function load() {
    try {
      const [listRes, savedRes] = await Promise.all([
        api.get('/public/careers', { signal }).then((x) => x || []),
        api.get('/me/saved-careers', { signal }).then((x) => x || []).catch(() => []),
      ]);
      items = listRes;
      savedIds = new Set(savedRes);
      paint();
    } catch (err) {
      host.append(emptyState('Could not load career listings', err.message));
    }
  }
  await load();
}
