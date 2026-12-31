// Finance & Treasury Dashboard ↔ backend: edu.ucn.finance
// • Tracks Total Treasury Balance, Approved Donations, Sponsorships, Expenses & Pending Queue
// • Per-Event & Per-Campaign Breakdown showing exactly how much each initiative raised/spent
// • Strict maker-checker verification (no self-approval) with Approve / Reject reason modal
// • Full filters: Search, Association (Super Admin / Central), Kind, Status
import { el, clear, pageHeader, statusPill, emptyState } from '../dom.js';

export async function mount(container, { api, associationId, me, hasPermission, toast, signal }) {
  const isGlobal = hasPermission('ASSOCIATION_MANAGE') || hasPermission('ROLE_MANAGE');
  const canApprove = hasPermission('FINANCE_APPROVE');

  let ledger = [];
  let associations = [];
  let events = [];
  let campaigns = [];

  let assocFilter = associationId && associationId !== 'ALL' ? associationId : 'ALL';
  let kindFilter = 'ALL';
  let statusFilter = 'ALL';
  let query = '';

  const addBtn = el('button', { class: 'btn btn-sm', type: 'button', text: '+ Record Entry', onClick: openRecordModal });
  container.append(pageHeader('Finance & Treasury', 'Donations, sponsorships, expenses, and peer verification.', addBtn));

  const kpiHost = el('div', { class: 'smart-grid', style: 'grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin-bottom:18px;' });
  const breakdownHost = el('section', { class: 'card', style: 'margin-bottom:18px;' });

  const assocSelect = isGlobal
    ? el('select', { class: 'scope-select', 'aria-label': 'Filter by association', onChange: (e) => { assocFilter = e.target.value; paint(); } },
        el('option', { value: 'ALL', text: 'All Divisions' })
      )
    : null;

  const filterBar = el('div', { class: 'card', style: 'padding:12px 14px;display:grid;gap:10px;margin-bottom:16px;' },
    el('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;align-items:center;' },
      el('input', {
        type: 'search',
        placeholder: 'Search donor, sponsor, event, campaign, TrxID, or reference...',
        style: 'flex:1;min-width:220px;padding:9px 13px;border-radius:10px;border:1px solid var(--line);background:var(--bg);',
        onInput: (e) => { query = e.target.value; paint(); },
      }),
      assocSelect,
      el('select', {
        class: 'scope-select', 'aria-label': 'Filter by status',
        onChange: (e) => { statusFilter = e.target.value; paint(); },
      },
        el('option', { value: 'ALL', text: 'All Statuses' }),
        el('option', { value: 'SUBMITTED', text: 'Pending Verification' }),
        el('option', { value: 'APPROVED', text: 'Approved' }),
        el('option', { value: 'REJECTED', text: 'Rejected' })
      )
    ),
    el('div', { class: 'tag-scroll-row' },
      [
        { k: 'ALL', l: 'All Entries' },
        { k: 'DONATION', l: 'Donations' },
        { k: 'SPONSORSHIP', l: 'Sponsorships' },
        { k: 'EXPENSE', l: 'Expenses' },
      ].map((t) => el('button', {
        class: t.k === kindFilter ? 'tab-btn active' : 'tab-btn',
        type: 'button', dataset: { k: t.k }, text: t.l,
        style: 'padding:5px 13px;font-size:12px;',
        onClick: () => {
          kindFilter = t.k;
          filterBar.querySelectorAll('[data-k]').forEach((b) => b.classList.toggle('active', b.dataset.k === kindFilter));
          paint();
        },
      }))
    )
  );

  const listHost = el('section', { class: 'card' });
  container.append(kpiHost, breakdownHost, filterBar, listHost);

  function openRecordModal() {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);

    const targetSelect = el('select', { name: 'targetKey' },
      el('option', { value: 'GENERAL||General Association Treasury', text: 'General Association Treasury' }),
      ...campaigns.map((c) => el('option', { value: `CAMPAIGN|${c.id}|${c.title}`, text: `Campaign: ${c.title}` })),
      ...events.map((ev) => el('option', { value: `EVENT|${ev.id}|${ev.title}`, text: `Event: ${ev.title}` }))
    );

    const form = el('form', { class: 'form-grid' },
      el('h3', { text: 'Record Financial Entry' }),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' },
          el('label', { text: 'Entry Type' }),
          el('select', { name: 'kind' },
            el('option', { value: 'DONATION', text: 'Donation' }),
            el('option', { value: 'SPONSORSHIP', text: 'Sponsorship' }),
            el('option', { value: 'EXPENSE', text: 'Expense' })
          )
        ),
        el('div', { class: 'field' },
          el('label', { text: 'Association' }),
          el('select', { name: 'associationId' },
            associations.map((a) => el('option', { value: a.id, selected: a.id === (associationId && associationId !== 'ALL' ? associationId : me?.associations?.[0]?.id), text: a.name }))
          )
        )
      ),
      el('div', { class: 'field' }, el('label', { text: 'Linked Event / Campaign' }), targetSelect),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Amount (BDT)' }), el('input', { name: 'amount', type: 'number', min: 1, step: '0.01', required: true, placeholder: 'e.g. 5000' })),
        el('div', { class: 'field' }, el('label', { text: 'Payment Method' }), el('select', { name: 'paymentMethod' }, ['bKash', 'Nagad', 'Bank', 'Cash', 'Rocket'].map((m) => el('option', { value: m, text: m }))))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { text: 'Receipt / Reference #' }), el('input', { name: 'receiptReference', required: true, placeholder: 'e.g. RCP-2026-0190' })),
        el('div', { class: 'field' }, el('label', { text: 'TrxID / Voucher #' }), el('input', { name: 'txnId', placeholder: 'e.g. BKS-90881A' }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Donor / Sponsor Name' }), el('input', { name: 'donorName', placeholder: 'e.g. TechNova BD Ltd / Alumni Batch 52' })),
      el('div', { class: 'field' }, el('label', { text: 'Description / Note' }), el('input', { name: 'note', required: true, placeholder: 'e.g. Winter relief blankets or stage sponsorship' })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn', type: 'submit', text: 'Submit for Verification' })
      )
    );

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      const [targetType, targetId, targetTitle] = String(d.targetKey || 'GENERAL||General Association Treasury').split('|');
      const endpoint = d.kind === 'SPONSORSHIP' ? '/finance/sponsorships' : (d.kind === 'EXPENSE' ? '/finance/expenses' : '/finance/donations');
      try {
        await api.post(endpoint, {
          associationId: d.associationId,
          targetType,
          targetId: targetId || null,
          targetTitle,
          donorName: d.donorName || undefined,
          paymentMethod: d.paymentMethod,
          txnId: d.txnId,
          amount: Number(d.amount),
          receiptReference: d.receiptReference,
          note: d.note,
        });
        toast(`${d.kind} submitted for maker-checker verification`);
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function openRejectModal(item) {
    const dlg = document.getElementById('modal-host');
    const body = document.getElementById('modal-content');
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Reject ${item.reference}?` }),
      el('p', { class: 'small muted', text: `৳${Number(item.amount || 0).toLocaleString()} · ${item.targetTitle || item.note}` }),
      el('div', { class: 'field' }, el('label', { text: 'Rejection Reason' }), el('textarea', { name: 'reason', rows: 2, required: true, placeholder: 'e.g. TrxID mismatch or missing receipt...' })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
        el('button', { class: 'btn btn-danger', type: 'submit', text: 'Confirm Reject' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post(`/finance/${item.id}/reject`, Object.fromEntries(new FormData(form)));
        toast('Entry rejected and logged');
        dlg.close();
        load();
      } catch (err) { toast(err.message, true); }
    });
    body.append(form);
    dlg.showModal();
  }

  function paint() {
    const scoped = ledger.filter((x) => assocFilter === 'ALL' || x.associationId === assocFilter);

    const sum = (pred) => scoped.filter(pred).reduce((a, b) => a + Number(b.amount || 0), 0);
    const approvedDonations = sum((x) => x.kind === 'DONATION' && x.status === 'APPROVED');
    const approvedSponsors = sum((x) => x.kind === 'SPONSORSHIP' && x.status === 'APPROVED');
    const approvedExpenses = sum((x) => x.kind === 'EXPENSE' && x.status === 'APPROVED');
    const balance = approvedDonations + approvedSponsors - approvedExpenses;
    const pendingList = scoped.filter((x) => x.status === 'SUBMITTED');
    const pendingTotal = pendingList.reduce((a, b) => a + Number(b.amount || 0), 0);

    clear(kpiHost);
    kpiHost.append(
      kpiCard(`৳${balance.toLocaleString()}`, 'Total Treasury Balance', 'pastel-sage', `After ৳${approvedExpenses.toLocaleString()} expenses`),
      kpiCard(`৳${approvedDonations.toLocaleString()}`, 'Verified Donations', 'pastel-sky', `${scoped.filter((x) => x.kind === 'DONATION' && x.status === 'APPROVED').length} approved`),
      kpiCard(`৳${approvedSponsors.toLocaleString()}`, 'Event Sponsorships', 'pastel-lavender', `${scoped.filter((x) => x.kind === 'SPONSORSHIP' && x.status === 'APPROVED').length} sponsors`),
      kpiCard(`৳${pendingTotal.toLocaleString()}`, 'Pending Verification', 'pastel-gold', `${pendingList.length} waiting review`)
    );

    // Per-Event / Per-Campaign Breakdown
    const byTarget = new Map();
    scoped.forEach((x) => {
      const key = `${x.targetType || 'GENERAL'}|${x.targetTitle || 'General Association Treasury'}`;
      if (!byTarget.has(key)) byTarget.set(key, { type: x.targetType || 'GENERAL', title: x.targetTitle || 'General Association Treasury', raised: 0, sponsored: 0, pending: 0, spent: 0 });
      const b = byTarget.get(key);
      const amt = Number(x.amount || 0);
      if (x.status === 'APPROVED') {
        if (x.kind === 'DONATION') b.raised += amt;
        else if (x.kind === 'SPONSORSHIP') b.sponsored += amt;
        else if (x.kind === 'EXPENSE') b.spent += amt;
      } else if (x.status === 'SUBMITTED' && x.kind !== 'EXPENSE') {
        b.pending += amt;
      }
    });

    clear(breakdownHost);
    breakdownHost.append(
      el('div', { style: 'display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:12px;' },
        el('h3', { text: 'Breakdown by Event & Campaign', style: 'font-size:17px;' }),
        el('small', { class: 'muted', text: 'Verified income, sponsorships, pending pledges & expenses' })
      )
    );
    if (!byTarget.size) {
      breakdownHost.append(el('p', { class: 'small muted', text: 'No entries for this scope yet.' }));
    } else {
      const maxIn = Math.max(1, ...[...byTarget.values()].map((b) => b.raised + b.sponsored + b.pending));
      breakdownHost.append(el('div', { class: 'smart-grid', style: 'grid-template-columns:repeat(auto-fit,minmax(265px,1fr));gap:12px;' },
        [...byTarget.values()].map((b) => {
          const totalIn = b.raised + b.sponsored;
          const pct = Math.min(100, Math.round((totalIn / maxIn) * 100));
          const tint = b.type === 'CAMPAIGN' ? 'pastel-sage' : b.type === 'EVENT' ? 'pastel-sky' : 'pastel-lavender';
          return el('div', { class: `card ${tint}`, style: 'border-color:transparent;padding:14px;display:grid;gap:7px;' },
            el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:6px;' },
              el('span', { class: 'pill', style: 'background:rgba(255,255,255,0.78);color:inherit;font-size:10px;', text: b.type }),
              el('strong', { style: 'font-size:16px;', text: `৳${totalIn.toLocaleString()}` })
            ),
            el('strong', { style: 'font-size:14px;line-height:1.25;', text: b.title }),
            el('div', { style: 'height:6px;border-radius:999px;background:rgba(255,255,255,0.65);overflow:hidden;' },
              el('div', { style: `height:100%;width:${pct}%;background:currentColor;opacity:0.75;border-radius:999px;` })
            ),
            el('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;font-size:11.5px;opacity:0.88;' },
              el('span', { text: `Donated: ৳${b.raised.toLocaleString()}` }),
              b.sponsored > 0 ? el('span', { text: `Sponsored: ৳${b.sponsored.toLocaleString()}` }) : null,
              b.pending > 0 ? el('span', { text: `Pending: ৳${b.pending.toLocaleString()}` }) : null,
              b.spent > 0 ? el('span', { text: `Spent: ৳${b.spent.toLocaleString()}` }) : null
            )
          );
        })
      ));
    }

    // Filtered Ledger List
    const q = query.trim().toLowerCase();
    const list = scoped.filter((x) => {
      const okK = kindFilter === 'ALL' || x.kind === kindFilter;
      const okS = statusFilter === 'ALL' || x.status === statusFilter;
      const okQ = !q || `${x.donorName || ''} ${x.targetTitle || ''} ${x.reference || ''} ${x.txnId || ''} ${x.note || ''} ${x.associationName || ''} ${x.paymentMethod || ''}`.toLowerCase().includes(q);
      return okK && okS && okQ;
    });

    clear(listHost);
    listHost.append(el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;' },
      el('h3', { text: `Ledger & Verification Queue (${list.length})`, style: 'font-size:17px;' }),
      el('small', { class: 'muted', text: 'Maker-checker enforced: submitter cannot approve own entry' })
    ));

    if (!list.length) {
      listHost.append(emptyState('No matching finance records', 'Try clearing search or changing filters.'));
      return;
    }

    listHost.append(el('div', { class: 'stack', style: 'gap:10px;' }, list.map((item) => {
      const isMine = me?.userId && item.submittedBy === me.userId;
      const kindCls = item.kind === 'SPONSORSHIP' ? 'pill pastel-lavender' : item.kind === 'DONATION' ? 'pill' : 'pill warn';
      const amtColor = item.kind === 'EXPENSE' ? 'var(--danger)' : 'var(--primary)';

      return el('div', { class: 'donor-contact-card', style: 'align-items:center;' },
        el('div', { style: 'min-width:0;flex:1;display:grid;gap:4px;' },
          el('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;' },
            el('span', { class: kindCls, text: item.kind }),
            statusPill(item.status),
            el('span', { class: 'pill info', text: item.associationName || 'Central' }),
            item.paymentMethod ? el('span', { class: 'small muted', text: `${item.paymentMethod}${item.txnId ? ` · ${item.txnId}` : ''}` }) : null,
            el('span', { class: 'small muted', text: item.reference })
          ),
          el('div', { style: 'display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;' },
            el('strong', { style: `font-size:17px;color:${amtColor};`, text: `${item.kind === 'EXPENSE' ? '−' : '+'}৳${Number(item.amount || 0).toLocaleString()}` }),
            el('strong', { class: 'small', text: item.targetTitle || 'General Treasury' })
          ),
          el('small', { class: 'muted', text: `${item.donorName && item.donorName !== '—' ? `${item.donorName} · ` : ''}${item.note || ''} · By ${item.submittedByName || 'Member'}` }),
          item.rejectReason ? el('small', { style: 'color:var(--danger);font-weight:700;', text: `Rejected: ${item.rejectReason}` }) : null
        ),
        item.status === 'SUBMITTED' && canApprove
          ? el('div', { class: 'row-actions', style: 'flex:none;' },
              el('button', {
                class: 'btn btn-sm', type: 'button',
                text: isMine ? 'Peer Review Required' : 'Approve ✓',
                disabled: isMine,
                onClick: async () => {
                  try { await api.post(`/finance/${item.id}/approve`, {}); toast('Verified & approved!'); load(); }
                  catch (e) { toast(e.message, true); }
                },
              }),
              !isMine ? el('button', {
                class: 'btn btn-danger btn-sm', type: 'button', text: 'Reject',
                onClick: () => openRejectModal(item),
              }) : null
            )
          : null
      );
    })));
  }

  async function load() {
    try {
      const qs = !isGlobal && associationId && associationId !== 'ALL' ? `?associationId=${associationId}` : '';
      const [ledRes, assocRes, evRes, cpRes] = await Promise.all([
        api.get(`/finance/ledger${qs}`, { signal }).then((x) => x || []),
        api.get('/public/associations', { signal }).then((x) => x || []).catch(() => []),
        api.get('/public/events', { signal }).then((x) => x || []).catch(() => []),
        api.get('/public/campaigns', { signal }).then((x) => x || []).catch(() => []),
      ]);
      ledger = ledRes;
      associations = assocRes;
      events = evRes;
      campaigns = cpRes;
      if (assocSelect && assocSelect.options.length <= 1) {
        associations.forEach((a) => assocSelect.append(el('option', { value: a.id, selected: a.id === assocFilter, text: a.name })));
      }
      paint();
    } catch (err) {
      clear(listHost);
      listHost.append(emptyState('Could not load finance ledger', err.message));
    }
  }

  await load();
}

function kpiCard(value, label, tint, sub = '') {
  return el('div', { class: `card ${tint}`, style: 'border-color:transparent;padding:16px;display:grid;gap:2px;' },
    el('small', { style: 'font-weight:700;opacity:0.85;', text: label }),
    el('div', { style: 'font-family:var(--font-display);font-size:25px;font-weight:700;', text: value }),
    sub ? el('small', { style: 'opacity:0.78;font-size:11.5px;', text: sub }) : null
  );
}
