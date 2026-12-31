// Alumni Network (F36) — Professional cover-photo profile cards + Student -> Alumni promotion request + Admin Approval Queue!
import { el, clear, pageHeader, statusPill, emptyState } from '../dom.js';
import { divisionCover } from '../icons.js';
import { pickImageFile, coverMedia } from '../media.js';
import { SEU_DEPARTMENTS } from '../config.js';

function initials(name) {
  return String(name || 'A').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

export async function mount(container, { api, me, associationId, hasPermission, toast, signal, navigate }) {
  const isGlobal = Boolean(me?.roles?.includes('SUPER_ADMIN') || me?.roles?.includes('CENTRAL_ADMIN'));
  const isAlumniRole = Boolean(me?.roles?.includes('ALUMNI'));
  const myAssoc = me?.associations?.[0] || null;
  const canApprove = hasPermission('MEMBERS_DECIDE') || hasPermission('OPPORTUNITY_MODERATE');
  let activeTab = 'DIRECTORY';
  let directory = [];
  let pending = [];
  let associations = [];
  let searchQuery = '';
  let deptFilter = 'ALL';
  let divFilter = 'ALL';

  const DEPTS = ['ALL', ...SEU_DEPARTMENTS];

  const myAlumniEntry = () => directory.find((x) => x.userId === me?.userId) || null;
  const primaryBtn = el('button', {
    class: 'btn btn-sm', type: 'button',
    text: isAlumniRole ? 'Edit My Alumni Card' : 'Apply as Alumni',
    onClick: () => openPromotionDialog(myAlumniEntry()),
  });
  const careerBtn = isAlumniRole
    ? el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Post Job / Referral →', onClick: () => navigate?.('services') })
    : null;
  container.append(
    pageHeader(
      'Alumni Network',
      isAlumniRole
        ? `Connected as Verified Alumni (${myAssoc?.name || 'Southeast University'}) · Mentor juniors, share referrals & grow your division network.`
        : 'Search graduates by name, batch, department, employer, or division association.',
      el('div', { class: 'row-actions' }, careerBtn, primaryBtn)
    )
  );

  const statsHost = el('div', { class: 'grid-4', style: 'margin-bottom:14px;' });

  const tabs = el('div', { class: 'hub-tabs' },
    el('button', { class: 'tab-btn active', type: 'button', dataset: { t: 'DIRECTORY' }, text: 'Verified Alumni', onClick: () => switchTab('DIRECTORY') }),
    canApprove
      ? el('button', { class: 'tab-btn', type: 'button', dataset: { t: 'PENDING' }, text: 'Promotion Requests', onClick: () => switchTab('PENDING') })
      : null
  );

  const divSelect = el('select', { class: 'scope-select', 'aria-label': 'Filter by division', onChange: (e) => { divFilter = e.target.value; paint(); } },
    el('option', { value: 'ALL', text: 'All Divisions' })
  );
  const filterBar = el('div', { class: 'card', style: 'padding:12px 14px;display:grid;gap:10px;margin-bottom:14px;' },
    el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;' },
      el('input', { type: 'search', placeholder: 'Search alumni by name, batch, dept, employer, or email...', style: 'flex:1;min-width:220px;max-width:440px;padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--bg);', onInput: (e) => { searchQuery = e.target.value; paint(); } }),
      divSelect
    ),
    el('div', { class: 'row-actions', id: 'alumni-dept-tags', style: 'gap:6px;flex-wrap:wrap;' },
      DEPTS.map((d) => el('button', {
        class: d === deptFilter ? 'tab-btn active' : 'tab-btn',
        type: 'button', dataset: { d },
        text: d === 'ALL' ? 'All Departments' : d,
        onClick: () => {
          deptFilter = d;
          filterBar.querySelectorAll('#alumni-dept-tags button').forEach((b) => b.classList.toggle('active', b.dataset.d === deptFilter));
          paint();
        },
      }))
    )
  );

  const myDivPill = myAssoc && !isGlobal
    ? el('button', {
        class: 'tab-btn', type: 'button', text: `My Division (${myAssoc.name.replace(/\s*Association$/i, '')})`,
        onClick: () => { divFilter = myAssoc.id; divSelect.value = myAssoc.id; paint(); },
      })
    : null;

  const host = el('div');
  container.append(statsHost, tabs, filterBar, host);

  if (myDivPill) {
    filterBar.querySelector('div')?.append(myDivPill);
  }

  function switchTab(t) {
    activeTab = t;
    tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.t === activeTab));
    paint();
  }

  function openPromotionDialog(existing = null) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);

    let chosenPhoto = existing?.photoUrl || me?.avatarUrl || null;
    let chosenCover = existing?.coverUrl || null;
    const photoStatus = el('span', { class: 'small muted', text: chosenPhoto ? 'Using profile photo' : 'No photo selected' });
    const coverStatus = el('span', { class: 'small muted', text: chosenCover ? 'Custom cover ready' : 'Default cover' });

    const form = el('form', { class: 'form-grid' },
      el('h3', { text: isAlumniRole ? 'Edit My Alumni Card' : 'Apply for Alumni Promotion' }),
      el('p', { class: 'small muted', text: isAlumniRole ? 'Your Verified Alumni status stays active when you update your card.' : 'Once an association or central admin approves your request, your profile moves from Student to verified Alumni!' }),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' },
          el('label', { text: 'Division Association' }),
          el('select', { name: 'associationId', required: true },
            associations.map((a) => el('option', { value: a.id, selected: a.id === (existing?.associationId || associationId || me?.associations?.[0]?.id), text: a.name }))
          )
        ),
        el('div', { class: 'field' },
          el('label', { text: 'Graduation Year' }),
          el('input', { name: 'graduationYear', type: 'number', min: 2000, max: 2100, value: String(existing?.graduationYear || 2026), required: true })
        )
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Batch' }), el('input', { name: 'batchLabel', value: existing?.batchLabel || '', placeholder: 'e.g. Batch 58', required: true })),
        el('div', { class: 'field' },
          el('label', { text: 'Department' }),
          el('select', { name: 'departmentName', required: true },
            SEU_DEPARTMENTS.map((d) => el('option', { value: d, selected: d === existing?.departmentName, text: d }))
          )
        )
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Occupation / Role' }), el('input', { name: 'occupation', value: existing?.occupation || '', placeholder: 'e.g. Software Engineer' })),
        el('div', { class: 'field' }, el('label', { text: 'Company / Employer' }), el('input', { name: 'employer', value: existing?.employer || '', placeholder: 'e.g. Pathao' }))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Phone Number' }), el('input', { name: 'phone', value: existing?.phone || me?.phone || '', placeholder: '01XXXXXXXXX' })),
        el('div', { class: 'field' }, el('label', { text: 'Email' }), el('input', { name: 'email', type: 'email', value: existing?.email || me?.email || '' }))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Facebook URL (HTTPS)' }), el('input', { name: 'facebookUrl', type: 'url', value: existing?.facebookUrl || '', placeholder: 'https://facebook.com/...' })),
        el('div', { class: 'field' }, el('label', { text: 'LinkedIn URL (HTTPS)' }), el('input', { name: 'linkedinUrl', type: 'url', value: existing?.linkedinUrl || '', placeholder: 'https://linkedin.com/in/...' }))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'row-actions' },
          el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Upload Photo', onClick: () => pickImageFile((u) => { chosenPhoto = u; photoStatus.textContent = 'Photo ready ✓'; }, (m) => toast(m, true)) }),
          photoStatus
        ),
        el('div', { class: 'row-actions' },
          el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Upload Cover', onClick: () => pickImageFile((u) => { chosenCover = u; coverStatus.textContent = 'Cover ready ✓'; }, (m) => toast(m, true)) }),
          coverStatus
        )
      ),
      el('div', { class: 'field' },
        el('label', { text: 'Short Bio' }),
        el('textarea', { name: 'bio', rows: 2, text: existing?.bio || '', placeholder: 'Briefly share how you can guide juniors...' })
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: isAlumniRole ? 'Save Alumni Card' : 'Submit Alumni Request' })
      )
    );

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      try {
        await api.put('/me/alumni-profile', {
          ...d,
          graduationYear: Number(d.graduationYear),
          photoUrl: chosenPhoto,
          coverUrl: chosenCover,
          directoryOptIn: true,
        });
        toast(isAlumniRole ? 'Alumni card updated!' : 'Alumni promotion request submitted! Awaiting admin approval.');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openAdminEditAlumni(a) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Edit Alumni — ${a.displayName}` }),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Full Name' }), el('input', { name: 'displayName', value: a.displayName || '', required: true })),
        el('div', { class: 'field' }, el('label', { text: 'Email (Admin Editable)' }), el('input', { name: 'email', type: 'email', value: a.email || '', required: true }))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Phone' }), el('input', { name: 'phone', value: a.phone || '' })),
        el('div', { class: 'field' }, el('label', { text: 'Division' }), el('select', { name: 'associationId' }, associations.map((x) => el('option', { value: x.id, selected: x.id === a.associationId, text: x.name }))))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Batch' }), el('input', { name: 'batchLabel', value: a.batchLabel || '' })),
        el('div', { class: 'field' }, el('label', { text: 'Department' }), el('select', { name: 'departmentName' }, SEU_DEPARTMENTS.map((d) => el('option', { value: d, selected: d === a.departmentName, text: d }))))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Occupation' }), el('input', { name: 'occupation', value: a.occupation || '' })),
        el('div', { class: 'field' }, el('label', { text: 'Employer' }), el('input', { name: 'employer', value: a.employer || '' }))
      ),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Save Alumni Profile' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.patch(`/admin/alumni/${a.userId}`, Object.fromEntries(new FormData(form)));
        toast('Alumni profile updated');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openDeleteAlumni(a) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    body.append(
      el('div', { class: 'stack' },
        el('h3', { text: `Delete Alumni — ${a.displayName}?` }),
        el('p', { class: 'small muted', text: 'This permanently removes this alumni profile / promotion request.' }),
        el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
          el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
          el('button', { class: 'btn btn-danger', type: 'button', text: 'Confirm Delete', onClick: async () => {
            try {
              await api.del(`/admin/alumni/${a.userId}`);
              toast(`${a.displayName} removed`);
              dlg.close();
              load();
            } catch (err) { toast(err.message, true); }
          }})
        )
      )
    );
    dlg.showModal();
  }

  function alumniCard(a, idx, isPending = false) {
    const coverEl = coverMedia(a.coverUrl, divisionCover(idx));
    const avatarEl = a.photoUrl
      ? el('div', { class: 'alumni-avatar-ring' }, el('img', { src: a.photoUrl, alt: a.displayName || 'Alumni' }))
      : el('div', { class: 'alumni-avatar-ring' }, initials(a.displayName));

    return el('article', { class: 'alumni-card' },
      el('div', { class: 'alumni-cover' }, coverEl),
      el('div', { class: 'alumni-body' },
        el('div', { style: 'display:flex;justify-content:space-between;align-items:flex-end;gap:8px;' },
          avatarEl,
          statusPill(isPending ? 'PENDING' : 'ALUMNI')
        ),
        el('h3', { text: a.displayName || 'SEU Graduate', style: 'font-size:17px;margin-top:4px;' }),
        el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;' },
          el('span', { class: 'pill info', text: a.associationName || 'Southeast University' }),
          el('span', { class: 'pill', text: [a.batchLabel, a.departmentName, a.graduationYear].filter(Boolean).join(' · ') })
        ),
        el('p', { class: 'small', text: [a.occupation, a.employer].filter(Boolean).join(' @ ') || 'Verified Alumnus', style: 'font-weight:700;margin-top:2px;' }),
        a.bio ? el('p', { class: 'small muted', text: a.bio }) : null,
        el('div', { class: 'small muted', style: 'display:grid;gap:2px;margin-top:4px;' },
          a.phone ? el('span', { text: `Phone: ${a.phone}` }) : null,
          a.email ? el('span', { text: `Email: ${a.email}`, style: 'word-break:break-all;' }) : null
        ),
        el('div', { class: 'alumni-links' },
          a.phone ? el('a', { class: 'btn btn-sm', href: `tel:${String(a.phone).replace(/[^\d+]/g, '')}`, text: 'Call' }) : null,
          a.email ? el('a', { class: 'btn btn-outline btn-sm', href: `mailto:${a.email}`, text: 'Email' }) : null,
          a.facebookUrl ? el('a', { class: 'btn btn-outline btn-sm', href: a.facebookUrl, target: '_blank', rel: 'noopener noreferrer', text: 'Facebook' }) : null,
          a.linkedinUrl ? el('a', { class: 'btn btn-outline btn-sm', href: a.linkedinUrl, target: '_blank', rel: 'noopener noreferrer', text: 'LinkedIn' }) : null
        ),
        isPending && canApprove
          ? el('div', { class: 'row-actions', style: 'margin-top:10px;padding-top:10px;border-top:1px solid var(--line);' },
              el('button', { class: 'btn btn-sm', type: 'button', text: 'Approve & Promote', onClick: async () => {
                try {
                  await api.post(`/admin/alumni/${a.userId}/verify`);
                  toast(`${a.displayName} promoted to Alumni!`);
                  load();
                } catch (err) { toast(err.message, true); }
              }}),
              el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Edit', onClick: () => openAdminEditAlumni(a) }),
              el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Reject', onClick: async () => {
                try {
                  await api.post(`/admin/alumni/${a.userId}/reject`);
                  toast('Request rejected');
                  load();
                } catch (err) { toast(err.message, true); }
              }}),
              el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Delete', onClick: () => openDeleteAlumni(a) })
            )
          : (canApprove
              ? el('div', { class: 'row-actions', style: 'margin-top:10px;padding-top:10px;border-top:1px solid var(--line);' },
                  el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Edit Profile', onClick: () => openAdminEditAlumni(a) }),
                  el('button', { class: 'btn btn-danger btn-sm', type: 'button', text: 'Delete', onClick: () => openDeleteAlumni(a) })
                )
              : null)
      )
    );
  }

  function paint() {
    clear(statsHost);
    const divSet = new Set(directory.map((x) => x.associationId).filter(Boolean));
    const peerCount = myAssoc ? directory.filter((x) => x.associationId === myAssoc.id).length : directory.length;
    statsHost.append(
      el('div', { class: 'card pastel-lavender', style: 'border-color:transparent;padding:12px 14px;' }, el('small', { text: 'Verified Alumni', style: 'font-weight:700;opacity:0.85;' }), el('div', { style: 'font-family:var(--font-display);font-size:21px;font-weight:700;', text: String(directory.length) })),
      el('div', { class: 'card pastel-sage', style: 'border-color:transparent;padding:12px 14px;' }, el('small', { text: myAssoc ? `${myAssoc.name.replace(/\s*Association$/i, '')} Peers` : 'Division Peers', style: 'font-weight:700;opacity:0.85;' }), el('div', { style: 'font-family:var(--font-display);font-size:21px;font-weight:700;', text: String(peerCount) })),
      el('div', { class: 'card pastel-sky', style: 'border-color:transparent;padding:12px 14px;' }, el('small', { text: 'Divisions Represented', style: 'font-weight:700;opacity:0.85;' }), el('div', { style: 'font-family:var(--font-display);font-size:21px;font-weight:700;', text: String(divSet.size || 1) })),
      el('div', { class: 'card pastel-gold', style: 'border-color:transparent;padding:12px 14px;' }, el('small', { text: canApprove ? 'Pending Promotions' : 'Mentors Ready', style: 'font-weight:700;opacity:0.85;' }), el('div', { style: 'font-family:var(--font-display);font-size:21px;font-weight:700;', text: String(canApprove ? pending.length : directory.length) }))
    );

    clear(host);
    const source = activeTab === 'PENDING' ? pending : directory;
    const q = searchQuery.trim().toLowerCase();
    const list = source.filter((a) => {
      const okDept = deptFilter === 'ALL' || String(a.departmentName || '').toUpperCase() === deptFilter.toUpperCase();
      const okDiv = divFilter === 'ALL' || a.associationId === divFilter;
      const okQ = !q || `${a.displayName} ${a.batchLabel} ${a.departmentName} ${a.occupation} ${a.employer} ${a.associationName} ${a.email}`.toLowerCase().includes(q);
      return okDept && okDiv && okQ;
    });
    if (!list.length) {
      host.append(emptyState(activeTab === 'PENDING' ? 'No pending requests' : 'No matching alumni found', 'Try clearing search or selecting "All Departments" / "All Divisions".'));
      return;
    }
    host.append(el('div', { class: 'grid-3' }, list.map((a, idx) => alumniCard(a, idx, activeTab === 'PENDING'))));
  }

  async function load() {
    try {
      [directory, associations] = await Promise.all([
        api.get('/public/alumni', { signal }).then((x) => x || []),
        api.get('/public/associations', { signal }).then((x) => x || []),
      ]);
      clear(divSelect);
      divSelect.append(el('option', { value: 'ALL', text: 'All Divisions' }));
      associations.forEach((a) => divSelect.append(el('option', { value: a.id, selected: divFilter === a.id, text: a.name })));
      if (canApprove) {
        pending = (await api.get('/admin/alumni/pending', { signal }).catch(() => [])) || [];
        const pBtn = tabs.querySelector('[data-t="PENDING"]');
        if (pBtn) pBtn.textContent = `Promotion Requests (${pending.length})`;
      }
      paint();
    } catch (err) {
      host.append(emptyState('Could not load alumni directory', err.message));
    }
  }

  await load();
}
