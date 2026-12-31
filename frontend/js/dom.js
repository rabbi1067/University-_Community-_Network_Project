// XSS-Safe DOM helpers (uses textContent / createElement — never raw innerHTML with API data)

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = String(value);
    else if (key === 'dataset') {
      for (const [dk, dv] of Object.entries(value)) node.dataset[dk] = String(dv);
    } else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (value === true) {
      node.setAttribute(key, '');
    } else {
      node.setAttribute(key, String(value));
    }
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

export function showToast(message, isError = false) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const text = String(message || '').trim();
  if (!text) return;
  // Deduplicate identical active toasts so double-clicks never stack duplicates
  const existing = [...region.children].find((node) => node.dataset.msg === text);
  if (existing) {
    existing.classList.remove('toast-pulse');
    void existing.offsetWidth;
    existing.classList.add('toast-pulse');
    return;
  }
  const badge = el('span', { class: 'toast-ico', 'aria-hidden': 'true', text: isError ? '!' : '✓' });
  const item = el('div', {
    class: isError ? 'toast error' : 'toast success',
    role: isError ? 'alert' : 'status',
    dataset: { msg: text },
  }, badge, el('span', { text }));
  region.append(item);
  setTimeout(() => {
    item.classList.add('toast-out');
    setTimeout(() => item.remove(), 220);
  }, 3600);
}

export function emptyState(title, subtitle) {
  return el('div', { class: 'empty-state' },
    el('h3', { text: title }),
    el('p', { class: 'small muted', text: subtitle })
  );
}

export function statusPill(status) {
  const s = String(status || '').toUpperCase();
  const variant =
    ['ACTIVE', 'APPROVED', 'VERIFIED', 'PUBLISHED', 'OPEN', 'RESOLVED', 'CONFIRMED'].includes(s) ? '' :
    ['PENDING', 'UNDER_REVIEW', 'REVIEW', 'ONBOARDING', 'SUBMITTED', 'WAITLISTED', 'CLAIM_PENDING'].includes(s) ? 'warn' :
    ['REJECTED', 'SUSPENDED', 'CANCELLED', 'CLOSED', 'REMOVED', 'ARCHIVED'].includes(s) ? 'danger' : 'info';
  return el('span', { class: variant ? `pill ${variant}` : 'pill', text: s.replaceAll('_', ' ') });
}

export function pageHeader(title, subtitle, ...actions) {
  return el('div', { class: 'section-head' },
    el('div', {},
      el('h2', { text: title }),
      subtitle ? el('p', { text: subtitle }) : null
    ),
    actions.length ? el('div', { class: 'row-actions' }, ...actions) : null
  );
}

export function dataTable(headers, rows) {
  if (!rows.length) {
    return emptyState('No records found', 'Records will appear here once available from the backend API.');
  }
  return el('div', { class: 'table-wrap' },
    el('table', {},
      el('thead', {},
        el('tr', {}, headers.map((h) => el('th', { text: h })))
      ),
      el('tbody', {}, rows)
    )
  );
}

/**
 * Production-grade type-DELETE confirmation modal (GitHub / Stripe pattern).
 * Confirm button stays disabled until the user types "DELETE" (case-insensitive).
 * Optional requireReason adds an audit-log reason textarea.
 */
export function confirmDeleteModal({ title, description, requireReason = false, confirmLabel = 'Confirm Delete', onConfirm }) {
  const dlg = document.getElementById('modal-host');
  const body = document.getElementById('modal-content');
  if (!dlg || !body) return;
  clear(body);

  const confirmBtn = el('button', {
    class: 'btn btn-danger',
    type: 'submit',
    disabled: true,
    text: confirmLabel,
    style: 'opacity:0.5;cursor:not-allowed;',
  });
  const confirmInput = el('input', {
    type: 'text',
    name: 'confirmWord',
    autocomplete: 'off',
    spellcheck: 'false',
    placeholder: 'Type DELETE to confirm',
    style: 'border-color:var(--danger);font-weight:700;letter-spacing:0.04em;',
  });
  const reasonInput = requireReason
    ? el('textarea', { name: 'reason', rows: 2, required: true, placeholder: 'Reason for deleting (audit logged)...' })
    : null;

  confirmInput.addEventListener('input', () => {
    const ok = confirmInput.value.trim().toUpperCase() === 'DELETE';
    confirmBtn.disabled = !ok;
    confirmBtn.style.opacity = ok ? '1' : '0.5';
    confirmBtn.style.cursor = ok ? 'pointer' : 'not-allowed';
  });

  const form = el('form', { class: 'form-grid' },
    el('div', { style: 'display:grid;gap:6px;' },
      el('h3', { style: 'color:var(--danger);', text: title || 'Confirm Permanent Delete' }),
      el('p', { class: 'small muted', text: description || 'This action cannot be undone. All linked records will be updated accordingly.' })
    ),
    reasonInput ? el('div', { class: 'field' }, el('label', { text: 'Audit Reason' }), reasonInput) : null,
    el('div', { class: 'field' },
      el('label', {}, 'Type ', el('strong', { style: 'color:var(--danger);', text: 'DELETE' }), ' to unlock confirmation:'),
      confirmInput
    ),
    el('div', { class: 'row-actions', style: 'justify-content:flex-end;margin-top:4px;' },
      el('button', { class: 'btn btn-outline', type: 'button', text: 'Cancel', onClick: () => dlg.close() }),
      confirmBtn
    )
  );

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (confirmInput.value.trim().toUpperCase() !== 'DELETE') return;
    const reason = reasonInput ? reasonInput.value.trim() : '';
    confirmBtn.disabled = true;
    confirmBtn.textContent = 'Deleting...';
    try {
      await onConfirm?.(reason);
      dlg.close();
    } catch (err) {
      confirmBtn.disabled = false;
      confirmBtn.textContent = confirmLabel;
      showToast(err?.message || 'Delete failed.', true);
    }
  });

  body.append(form);
  dlg.showModal();
  setTimeout(() => confirmInput.focus(), 40);
}
