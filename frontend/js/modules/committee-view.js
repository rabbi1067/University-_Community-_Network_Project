// Shared Executive Committee Hierarchy Renderer (Clean Minimal Edition — SOLID DRY)
// • President Hero Banner: full contact bar directly visible
// • Leadership / Secretaries / Members: crisp solid high-contrast role badge, avatar, name,
//   dept/district + minimal single-row `Call` · `WhatsApp` · `Contact →` (full socials in modal!)
import { el, clear, statusPill, emptyState } from '../dom.js';
import { brandContactIcon } from '../icons.js';

function initials(name) {
  return String(name || 'M').trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
}

export function resolveTier(m) {
  if (m.hierarchyTier >= 1 && m.hierarchyTier <= 4) return m.hierarchyTier;
  const p = String(m.position || '').toLowerCase();
  if (p.includes('president') && !p.includes('vice')) return 1;
  if (p.includes('vice president') || p.includes('general secretary') || p.includes('treasurer')) return 2;
  if (p.includes('secretary') || p.includes('coordinator') || p.includes('convener')) return 3;
  return 4;
}

function roleClass(m) {
  const p = String(m.position || '').toLowerCase();
  if (p.includes('vice')) return 'tier-vp';
  if (p.includes('general secretary')) return 'tier-gs';
  if (p.includes('treasurer')) return 'tier-treasurer';
  if (resolveTier(m) === 3) return 'tier-sec';
  return 'tier-member';
}

function fullContactBar(m) {
  const waDigits = String(m.whatsapp || m.phone || '').replace(/\D/g, '');
  const btns = [];
  if (m.phone) btns.push(el('a', { class: 'contact-btn call', href: `tel:${m.phone.replace(/[^\d+]/g, '')}` }, brandContactIcon('call'), el('span', { text: 'Call' })));
  if (waDigits) btns.push(el('a', { class: 'contact-btn whatsapp', href: `https://wa.me/${waDigits}`, target: '_blank', rel: 'noopener noreferrer' }, brandContactIcon('whatsapp'), el('span', { text: 'WhatsApp' })));
  if (m.email) btns.push(el('a', { class: 'contact-btn email', href: `mailto:${m.email}` }, brandContactIcon('email'), el('span', { text: 'Email' })));
  if (m.facebookUrl) btns.push(el('a', { class: 'contact-btn facebook', href: m.facebookUrl, target: '_blank', rel: 'noopener noreferrer' }, brandContactIcon('facebook'), el('span', { text: 'Facebook' })));
  if (m.linkedinUrl) btns.push(el('a', { class: 'contact-btn linkedin', href: m.linkedinUrl, target: '_blank', rel: 'noopener noreferrer' }, brandContactIcon('linkedin'), el('span', { text: 'LinkedIn' })));
  return btns.length ? el('div', { class: 'committee-contact-grid' }, btns) : null;
}

function openContactModal(m) {
  const dlg = document.getElementById('modal-host');
  const body = document.getElementById('modal-content');
  if (!dlg || !body) return;
  clear(body);
  const cls = roleClass(m);
  const meta = [m.department, m.district ? `${m.district} District` : ''].filter(Boolean).join(' · ');

  body.append(el('div', { class: 'stack' },
    el('div', { style: 'display:flex;align-items:center;gap:14px;' },
      el('div', { class: 'avatar lg', style: 'width:62px;height:62px;font-size:20px;', text: initials(m.fullName) }),
      el('div', { style: 'display:grid;gap:4px;min-width:0;' },
        el('span', { class: `role-badge-solid ${cls}`, text: m.position }),
        el('h3', { text: m.fullName, style: 'font-size:20px;' }),
        meta ? el('p', { class: 'small muted', text: meta }) : null
      )
    ),
    m.bio ? el('p', { class: 'small', style: 'line-height:1.55;', text: m.bio }) : null,
    el('div', { style: 'padding:12px 14px;border-radius:12px;background:var(--bg);border:1px solid var(--line);display:grid;gap:6px;font-size:13.5px;' },
      m.phone ? el('div', { style: 'display:flex;justify-content:space-between;gap:10px;' }, el('span', { class: 'muted', text: 'Phone' }), el('strong', { text: m.phone })) : null,
      m.email ? el('div', { style: 'display:flex;justify-content:space-between;gap:10px;' }, el('span', { class: 'muted', text: 'Email' }), el('strong', { style: 'word-break:break-all;', text: m.email })) : null,
      m.district ? el('div', { style: 'display:flex;justify-content:space-between;gap:10px;' }, el('span', { class: 'muted', text: 'District' }), el('strong', { text: m.district })) : null
    ),
    fullContactBar(m),
    el('div', { class: 'row-actions', style: 'justify-content:flex-end;margin-top:4px;' },
      el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Close', onClick: () => dlg.close() })
    )
  ));
  dlg.showModal();
}

function adminBar(m, onEdit, onDelete) {
  if (!onEdit && !onDelete) return null;
  return el('div', { class: 'row-actions', style: 'justify-content:flex-end;gap:6px;' },
    onEdit ? el('button', { class: 'btn btn-outline btn-sm', type: 'button', style: 'min-height:28px;padding:3px 9px;font-size:11px;', text: 'Edit', onClick: () => onEdit(m) }) : null,
    onDelete ? el('button', { class: 'btn btn-danger btn-sm', type: 'button', style: 'min-height:28px;padding:3px 9px;font-size:11px;', text: 'Remove', onClick: () => onDelete(m) }) : null
  );
}

export function renderCommitteeHierarchy(host, { terms = [], members = [], canManage = false, onEdit = null, onDelete = null }) {
  clear(host);

  let tierFilter = 'ALL';
  let query = '';

  if (terms?.length) {
    const t = terms[0];
    host.append(el('div', { class: 'banner ok', style: 'display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 12px;' },
      el('div', {},
        el('strong', { text: t.title }),
        el('div', { class: 'small', text: `Term: ${t.startsOn} → ${t.endsOn} · ${members.length} Active Office Bearers` })
      ),
      statusPill(t.status)
    ));
  }

  if (!members?.length) {
    host.append(emptyState('No committee members yet', 'Executive committee roster will appear here once appointed.'));
    return;
  }

  const filterBar = el('div', { class: 'card', style: 'padding:11px 14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px;' },
    el('input', {
      type: 'search',
      placeholder: 'Search name, position, department, or district...',
      style: 'flex:1;min-width:210px;padding:8px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg);',
      onInput: (e) => { query = e.target.value; paint(); },
    }),
    el('div', { class: 'tag-scroll-row' },
      [
        { k: 'ALL', l: `All (${members.length})` },
        { k: '1', l: 'President' },
        { k: '2', l: 'Leadership' },
        { k: '3', l: 'Secretaries' },
        { k: '4', l: 'Members' },
      ].map((f) => el('button', {
        class: f.k === tierFilter ? 'tab-btn active' : 'tab-btn',
        type: 'button', dataset: { k: f.k }, text: f.l,
        style: 'padding:5px 12px;font-size:12px;',
        onClick: () => {
          tierFilter = f.k;
          filterBar.querySelectorAll('[data-k]').forEach((b) => b.classList.toggle('active', b.dataset.k === tierFilter));
          paint();
        },
      }))
    )
  );
  const bodyHost = el('div');
  host.append(filterBar, bodyHost);

  function memberCard(m) {
    const cls = roleClass(m);
    const meta = [m.department, m.district].filter(Boolean).join(' · ');
    const waDigits = String(m.whatsapp || m.phone || '').replace(/\D/g, '');
    return el('article', { class: `committee-role-card ${cls}` },
      el('div', { style: 'display:flex;align-items:center;gap:13px;min-width:0;' },
        el('div', { class: 'avatar', style: 'width:50px;height:50px;font-size:15.5px;', text: initials(m.fullName) }),
        el('div', { style: 'min-width:0;flex:1;display:grid;gap:3px;' },
          el('span', { class: `role-badge-solid ${cls}`, text: m.position }),
          el('h3', { text: m.fullName, style: 'font-size:16.5px;line-height:1.25;margin-top:2px;' }),
          meta ? el('p', { class: 'small muted', text: meta }) : null
        )
      ),
      el('div', { class: 'committee-mini-actions' },
        m.phone ? el('a', { class: 'contact-btn call', href: `tel:${m.phone.replace(/[^\d+]/g, '')}` }, brandContactIcon('call'), el('span', { text: 'Call' })) : null,
        waDigits ? el('a', { class: 'contact-btn whatsapp', href: `https://wa.me/${waDigits}`, target: '_blank', rel: 'noopener noreferrer' }, brandContactIcon('whatsapp'), el('span', { text: 'WhatsApp' })) : null,
        el('button', {
          class: 'btn btn-outline btn-sm', type: 'button',
          style: 'min-height:34px;padding:5px 11px;font-size:12px;flex:none;white-space:nowrap;',
          text: 'Contact →',
          onClick: () => openContactModal(m),
        })
      ),
      canManage ? adminBar(m, onEdit, onDelete) : null
    );
  }

  function paint() {
    clear(bodyHost);
    const q = query.trim().toLowerCase();
    const list = members.filter((m) => {
      const t = String(resolveTier(m));
      const okT = tierFilter === 'ALL' || t === tierFilter;
      const okQ = !q || `${m.fullName} ${m.position} ${m.department || ''} ${m.district || ''} ${m.email || ''}`.toLowerCase().includes(q);
      return okT && okQ;
    });

    if (!list.length) {
      bodyHost.append(emptyState('No matching members', 'Try clearing search or picking another tier.'));
      return;
    }

    const presidents = list.filter((m) => resolveTier(m) === 1);
    const leadership = list.filter((m) => resolveTier(m) === 2);
    const secretaries = list.filter((m) => resolveTier(m) === 3);
    const generals = list.filter((m) => resolveTier(m) === 4);

    if (presidents.length) {
      bodyHost.append(el('div', { class: 'committee-tier-head' },
        el('strong', { style: 'font-size:14px;text-transform:uppercase;letter-spacing:0.06em;color:var(--primary);', text: 'Association President' }),
        el('span', { class: 'pill', text: 'Tier 01 · Head' })
      ));
      presidents.forEach((p) => {
        const meta = [p.department, p.district ? `${p.district} District` : ''].filter(Boolean).join(' · ');
        bodyHost.append(el('article', { class: 'committee-hero-president' },
          el('div', { class: 'committee-hero-avatar' },
            p.photoUrl ? el('img', { src: p.photoUrl, alt: p.fullName }) : initials(p.fullName)
          ),
          el('div', { style: 'display:grid;gap:6px;min-width:0;' },
            el('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;' },
              el('span', { class: 'committee-hero-badge', text: `★ ${p.position}` }),
              p.district ? el('span', { class: 'cover-pill dark', text: p.district }) : null
            ),
            el('h2', { text: p.fullName, style: 'font-size:25px;color:#fff;line-height:1.15;margin:0;' }),
            meta ? el('p', { style: 'font-size:13.5px;color:rgba(255,255,255,0.88);font-weight:700;margin:0;', text: meta }) : null,
            p.bio ? el('p', { style: 'font-size:13.5px;color:rgba(255,255,255,0.82);line-height:1.5;max-width:780px;margin:2px 0 4px;', text: p.bio }) : null,
            fullContactBar(p),
            canManage ? adminBar(p, onEdit, onDelete) : null
          )
        ));
      });
    }

    if (leadership.length) {
      bodyHost.append(el('div', { class: 'committee-tier-head' },
        el('strong', { style: 'font-size:14px;text-transform:uppercase;letter-spacing:0.06em;color:var(--ink);', text: 'Core Leadership · VP, GS & Treasurer' }),
        el('span', { class: 'pill info', text: `${leadership.length} Officers` })
      ));
      bodyHost.append(el('div', { class: 'smart-grid' }, leadership.map(memberCard)));
    }

    if (secretaries.length) {
      bodyHost.append(el('div', { class: 'committee-tier-head' },
        el('strong', { style: 'font-size:14px;text-transform:uppercase;letter-spacing:0.06em;color:var(--ink);', text: 'Executive Secretaries & Coordinators' }),
        el('span', { class: 'pill pastel-sage', text: `${secretaries.length} Roles` })
      ));
      bodyHost.append(el('div', { class: 'smart-grid', style: 'grid-template-columns:repeat(auto-fit,minmax(275px,1fr));' }, secretaries.map(memberCard)));
    }

    if (generals.length) {
      bodyHost.append(el('div', { class: 'committee-tier-head' },
        el('strong', { style: 'font-size:14px;text-transform:uppercase;letter-spacing:0.06em;color:var(--ink);', text: 'Executive Members & District Representatives' }),
        el('span', { class: 'pill', text: `${generals.length} Members` })
      ));
      bodyHost.append(el('div', { class: 'smart-grid', style: 'grid-template-columns:repeat(auto-fit,minmax(275px,1fr));' }, generals.map(memberCard)));
    }
  }

  paint();
}
