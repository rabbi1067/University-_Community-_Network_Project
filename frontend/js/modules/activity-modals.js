// Shared Rich Detail & Donate Modals for Campaigns and Events (DRY + SRP)
// Reused by campaigns.js, events.js, associations.js, explore.js, and public.js!
import { el, clear, statusPill } from '../dom.js';
import { campaignCover, eventCover } from '../icons.js';
import { coverMedia } from '../media.js';

export function openCampaignDetailModal(c, idx, { api = null, associationId = null, toast = null, onChanged = null, dialogId = 'modal-host', contentId = 'modal-content', isPublic = false } = {}) {
  const dlg = document.getElementById(dialogId);
  const body = contentId ? document.getElementById(contentId) : dlg;
  if (!dlg || !body) return;
  const pct = Math.max(0, Math.min(100, Number(c.progress || 0)));

  function renderDetails() {
    clear(body);
    body.append(el('div', { class: 'stack' },
      el('div', { style: 'height:152px;border-radius:14px;overflow:hidden;' }, coverMedia(c.coverImageUrl, campaignCover(idx))),
      el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;' },
        el('span', { class: 'pill info', text: c.scope || 'CENTRAL' }),
        el('span', { class: 'pill', text: c.category || 'Welfare' }),
        statusPill(c.status || 'PUBLISHED')
      ),
      el('h3', { text: c.title, style: 'font-size:21px;' }),
      el('div', { style: 'display:grid;gap:6px;padding:12px 14px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--line);' },
        el('div', { style: 'display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:700;' },
          el('span', { text: c.raised || `${pct}% goal reached` }),
          el('span', { style: 'color:var(--primary);', text: `${pct}%` })
        ),
        el('div', { class: 'progress', style: 'margin:0;' }, el('span', { style: `width:${pct}%` }))
      ),
      c.objectives ? el('div', {},
        el('strong', { class: 'small', text: 'Why We Are Running This Campaign' }),
        el('p', { class: 'small muted', style: 'margin-top:3px;line-height:1.55;', text: c.objectives })
      ) : null,
      c.serviceArea ? el('div', {},
        el('strong', { class: 'small', text: 'Target Area & Beneficiaries' }),
        el('p', { class: 'small muted', style: 'margin-top:3px;', text: c.serviceArea })
      ) : null,
      c.donationInfo ? el('div', { class: 'banner ok', style: 'margin:0;padding:10px 12px;' },
        el('strong', { class: 'small', text: 'How to Support / Donate: ' }),
        el('span', { class: 'small', text: c.donationInfo })
      ) : null,
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;margin-top:6px;flex-wrap:wrap;' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Close', onClick: () => dlg.close() }),
        isPublic
          ? el('a', { class: 'btn btn-sm', href: 'login.html', text: 'Sign in to Donate / Join →' })
          : el('div', { class: 'row-actions', style: 'gap:6px;' },
              el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Participate', onClick: async () => {
                try {
                  await api.post(`/campaigns/${c.id}/participants`, { note: 'Joined from campaign details' });
                  toast?.('Participation request sent!');
                  onChanged?.();
                } catch (e) { toast?.(e.message, true); }
              }}),
              el('button', { class: 'btn btn-sm', type: 'button', text: 'Donate / Pledge', onClick: renderDonateForm })
            )
      )
    ));
  }

  function renderDonateForm() {
    clear(body);
    const form = el('form', { class: 'form-grid' },
      el('h3', { text: `Donate / Sponsor — ${c.title}` }),
      el('p', { class: 'small muted', text: 'Recorded in the Finance Ledger for Treasurer/Admin verification.' }),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' },
          el('label', { text: 'Contribution Type' }),
          el('select', { name: 'entryKind' },
            el('option', { value: 'DONATION', text: 'Donation' }),
            el('option', { value: 'SPONSORSHIP', text: 'Sponsorship' })
          )
        ),
        el('div', { class: 'field' }, el('label', { text: 'Amount (BDT)' }), el('input', { name: 'amount', type: 'number', min: 50, value: '500', required: true }))
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' },
          el('label', { text: 'Payment Method' }),
          el('select', { name: 'paymentMethod' }, ['bKash', 'Nagad', 'Rocket', 'Bank', 'Cash'].map((m) => el('option', { value: m, text: m })))
        ),
        el('div', { class: 'field' }, el('label', { text: 'TrxID / Reference #' }), el('input', { name: 'receiptReference', placeholder: 'e.g. BKS-98421', required: true }))
      ),
      el('div', { class: 'field' }, el('label', { text: 'Donor / Sponsor Name' }), el('input', { name: 'donorName', placeholder: 'Your name or company (optional)' })),
      el('div', { class: 'field' }, el('label', { text: 'Note (Optional)' }), el('textarea', { name: 'note', rows: 2, placeholder: `Support for ${c.title}` })),
      el('div', { class: 'row-actions', style: 'justify-content:flex-end;' },
        el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: '← Back', onClick: renderDetails }),
        el('button', { class: 'btn btn-sm', type: 'submit', text: 'Submit Donation' })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      const endpoint = d.entryKind === 'SPONSORSHIP' ? '/finance/sponsorships' : '/finance/donations';
      try {
        await api.post(endpoint, {
          associationId: associationId && associationId !== 'ALL' ? associationId : null,
          targetType: 'CAMPAIGN',
          targetId: c.id,
          targetTitle: c.title,
          donorName: d.donorName || undefined,
          paymentMethod: d.paymentMethod,
          txnId: d.receiptReference,
          amount: Number(d.amount),
          receiptReference: d.receiptReference,
          note: d.note || `${d.entryKind === 'SPONSORSHIP' ? 'Sponsorship' : 'Donation'} for ${c.title}`,
        });
        toast?.('Contribution submitted for Treasurer/Admin verification! Thank you.');
        dlg.close();
        onChanged?.();
      } catch (err) { toast?.(err.message, true); }
    });
    body.append(form);
  }

  renderDetails();
  dlg.showModal();
}

export function openEventDetailModal(ev, idx, { isAlumni = false, onRegister = null, dialogId = 'modal-host', contentId = 'modal-content', isPublic = false } = {}) {
  const dlg = document.getElementById(dialogId);
  const body = contentId ? document.getElementById(contentId) : dlg;
  if (!dlg || !body) return;
  const cap = Number(ev.capacity || 100);
  const reg = Number(ev.registeredCount || 0);
  const pct = cap > 0 ? Math.min(100, Math.round((reg / cap) * 100)) : 0;

  clear(body);
  body.append(el('div', { class: 'stack' },
    el('div', { style: 'height:152px;border-radius:14px;overflow:hidden;' }, coverMedia(ev.coverImageUrl, eventCover(idx))),
    el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;' },
      statusPill(ev.status || 'PUBLISHED'),
      el('span', { class: 'pill info', text: new Date(ev.startsAt).toLocaleDateString() })
    ),
    el('h3', { text: ev.title, style: 'font-size:21px;' }),
    el('p', { class: 'small muted', text: `Venue: ${ev.venue}` }),
    el('div', { style: 'display:grid;gap:5px;padding:10px 12px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--line);' },
      el('div', { style: 'display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;' },
        el('span', { text: `${reg} / ${cap} seats filled` }),
        el('span', { style: 'color:var(--primary);', text: `${Math.max(0, cap - reg)} left` })
      ),
      el('div', { class: 'progress', style: 'margin:0;' }, el('span', { style: `width:${pct}%` }))
    ),
    ev.description ? el('div', {},
      el('strong', { class: 'small', text: 'About This Event' }),
      el('p', { class: 'small muted', style: 'margin-top:3px;line-height:1.55;', text: ev.description })
    ) : null,
    ev.guests ? el('div', {},
      el('strong', { class: 'small', text: 'Honored Guests & Speakers' }),
      el('p', { class: 'small muted', style: 'margin-top:3px;', text: ev.guests })
    ) : null,
    ev.highlights ? el('div', { class: 'banner ok', style: 'margin:0;padding:10px 12px;' },
      el('strong', { class: 'small', text: 'What to Expect: ' }),
      el('span', { class: 'small', text: ev.highlights })
    ) : null,
    el('div', { class: 'row-actions', style: 'justify-content:flex-end;margin-top:6px;' },
      el('button', { class: 'btn btn-outline btn-sm', type: 'button', text: 'Close', onClick: () => dlg.close() }),
      isPublic
        ? el('a', { class: 'btn btn-sm', href: 'login.html#register', text: 'Sign in to Register →' })
        : isAlumni
          ? el('span', { class: 'pill info', text: 'Alumni View Only' })
          : onRegister
            ? el('button', { class: 'btn btn-sm', type: 'button', text: 'Register Now', onClick: () => { dlg.close(); onRegister(ev); } })
            : null
    )
  ));
  dlg.showModal();
}
