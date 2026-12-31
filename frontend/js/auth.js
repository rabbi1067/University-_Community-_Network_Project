// Auth Portal Controller (login.html)
// Clean Sign in / Register / Forgot / Reset — errors pop up cleanly as top-right toast notifications!
import { api } from './api.js';
import { el, clear, showToast } from './dom.js';
import { icon } from './icons.js';
import { DEMO_ACCOUNTS, DIVISION_DISTRICTS, isDemoAllowed, setDemoRoleKey } from './demo-data.js';
import { initTheme } from './theme.js';

initTheme();

const host = document.getElementById('auth-form-host');
const msg = document.getElementById('auth-message');
const demoList = document.getElementById('demo-role-list');
const demoStrip = document.getElementById('demo-preview-strip');

// Override static Login hero artwork if Admin sets a live URL in DB site_settings
(async () => {
  const existingImg = document.querySelector('.auth-hero-img');
  if (existingImg) {
    existingImg.addEventListener('error', () => { existingImg.style.display = 'none'; }, { once: true });
  }
  const visual = document.querySelector('.auth-brand-visual');
  if (!visual) return;
  try {
    const res = await fetch('/api/v1/public/site-settings', { credentials: 'include' });
    if (!res.ok) return;
    const data = await res.json();
    const url = String(data?.loginHeroImageUrl || '').trim();
    if (url && (url.startsWith('https://') || url.startsWith('data:image/'))) {
      if (existingImg) {
        existingImg.style.display = '';
        existingImg.src = url;
      } else {
        const img = el('img', {
          class: 'auth-hero-img',
          src: url,
          alt: 'Southeast University students collaborating on campus',
        });
        img.addEventListener('error', () => img.remove(), { once: true });
        visual.prepend(img);
      }
    }
  } catch {
    // Keep built-in campus artwork when backend is waking up or no override is set in DB
  }
})();

// Render compact role chooser ONLY on localhost / preview (strictly hidden on Render/prod!)
if (demoList && demoStrip && isDemoAllowed()) {
  demoStrip.classList.remove('hidden');
  for (const acc of DEMO_ACCOUNTS) {
    demoList.append(
      el('button', {
        class: 'demo-chip',
        type: 'button',
        onClick: () => {
          setDemoRoleKey(acc.key);
          showToast(`Signed in as ${acc.label} (Demo)`);
          location.href = 'dashboard.html';
        },
      },
        el('strong', { text: acc.label }),
        el('small', { text: acc.subtitle })
      )
    );
  }
}

function normalizePhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length === 13) digits = digits.slice(2);
  return /^01[3-9][0-9]{8}$/.test(digits) ? digits : null;
}

function field(label, name, type = 'text', extra = {}) {
  const attrs = { ...extra };
  delete attrs.hint;
  return el('div', { class: 'field' },
    el('label', { for: `auth-${name}`, text: label }),
    el('input', { id: `auth-${name}`, name, type, required: attrs.required !== false, ...attrs })
  );
}

function passwordField(label, name, extra = {}) {
  const input = el('input', {
    id: `auth-${name}`,
    name,
    type: 'password',
    required: true,
    ...extra,
  });
  const toggle = el('button', {
    class: 'pw-toggle',
    type: 'button',
    'aria-label': 'Show password',
    'aria-pressed': 'false',
    title: 'Show password',
  }, icon('eye'));

  toggle.addEventListener('click', () => {
    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    toggle.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
    toggle.setAttribute('aria-pressed', String(!showing));
    toggle.setAttribute('title', showing ? 'Show password' : 'Hide password');
    clear(toggle);
    toggle.append(icon(showing ? 'eye' : 'eyeOff'));
    input.focus();
  });

  return el('div', { class: 'field' },
    el('label', { for: `auth-${name}`, text: label }),
    el('div', { class: 'password-wrap' }, input, toggle)
  );
}

function googleGIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '18');
  svg.setAttribute('height', '18');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const paths = [
    ['#4285F4', 'M23.5 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.83z'],
    ['#34A853', 'M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24z'],
    ['#FBBC05', 'M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.27a12 12 0 0 0 0 10.8l4.01-3.1z'],
    ['#EA4335', 'M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.6l4.01 3.1C6.23 6.86 8.88 4.75 12 4.75z'],
  ];
  for (const [fill, d] of paths) {
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('fill', fill);
    p.setAttribute('d', d);
    svg.append(p);
  }
  return svg;
}

function buildGoogleButton() {
  return el('button', {
    class: 'btn btn-outline',
    type: 'button',
    style: 'width:100%;display:flex;align-items:center;justify-content:center;gap:10px;font-weight:700;',
    onClick: () => {
      if (isDemoAllowed()) {
        setDemoRoleKey('google_student');
        showToast('Signed in with Google (Demo). Add phone, division, blood group & address within 7 days.');
        location.href = 'dashboard.html';
        return;
      }
      showToast('Google Sign-In is ready — configure GOOGLE_CLIENT_ID on the server to enable OAuth.', true);
    },
  }, googleGIcon(), el('span', { text: 'Continue with Google' }));
}

function setBtnLoading(btn, loading, busyText, idleText) {
  if (!btn) return;
  btn.disabled = loading;
  btn.classList.toggle('is-loading', loading);
  clear(btn);
  if (loading) {
    btn.append(el('span', { class: 'btn-spinner', 'aria-hidden': 'true' }), el('span', { text: busyText }));
  } else {
    btn.textContent = idleText;
  }
}

function render(view) {
  msg?.classList.add('hidden');
  clear(host);
  const topSignIn = document.getElementById('nav-signin-btn');
  if (topSignIn) {
    const isSignIn = view === 'login' || view === 'forgot' || view === 'reset';
    topSignIn.classList.toggle('active', isSignIn);
    topSignIn.setAttribute('aria-current', isSignIn ? 'page' : 'false');
  }

  if (view === 'login') {
    const submitBtn = el('button', { class: 'btn', type: 'submit', text: 'Sign in', style: 'width:100%;' });
    const form = el('form', { class: 'form-grid' },
      el('div', {},
        el('h2', { text: 'Sign in to UCN' }),
        el('p', { class: 'small muted', text: 'Enter your email and password to continue.', style: 'margin-top:4px;' })
      ),
      field('Email Address', 'email', 'email', { placeholder: 'you@seu.edu.bd', autocomplete: 'email' }),
      passwordField('Password', 'password', { placeholder: 'Enter your password', autocomplete: 'current-password' }),
      el('div', { style: 'display:flex;justify-content:flex-end;margin-top:-6px;' },
        el('button', { class: 'link small', type: 'button', text: 'Forgot password?', onClick: () => render('forgot') })
      ),
      submitBtn,
      el('div', { class: 'auth-divider', text: 'OR' }),
      buildGoogleButton(),
      el('div', { class: 'auth-divider', text: 'New to UCN?' }),
      el('button', { class: 'btn btn-outline', type: 'button', text: 'Create account', style: 'width:100%;', onClick: () => render('register') })
    );
    let busy = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      busy = true;
      setBtnLoading(submitBtn, true, 'Signing in...', 'Sign in');
      try {
        await api.post('/auth/login', Object.fromEntries(new FormData(form)));
        setDemoRoleKey(null);
        showToast('Signed in successfully!');
        setTimeout(() => { location.href = 'dashboard.html'; }, 250);
      } catch (err) {
        setBtnLoading(submitBtn, false, 'Signing in...', 'Sign in');
        busy = false;
        showToast(err.message || 'Sign in failed. Please check your credentials.', true);
      }
    });
    host.append(form);
  } else if (view === 'register') {
    const preselectSlug = (new URLSearchParams(location.search).get('assoc') || '').toLowerCase();
    const divKeys = Object.keys(DIVISION_DISTRICTS);
    const initialDiv = divKeys.includes(preselectSlug) ? preselectSlug : 'dhaka';
    const labelOf = (slug) => slug.charAt(0).toUpperCase() + slug.slice(1) + ' Division';
    const assocLabelOf = (slug) => slug.charAt(0).toUpperCase() + slug.slice(1) + ' Association';

    const divisionSelect = el('select', { id: 'auth-divisionSlug', name: 'divisionSlug', required: true },
      divKeys.map((slug) => el('option', { value: slug, selected: slug === initialDiv, text: labelOf(slug) }))
    );
    const districtSelect = el('select', { id: 'auth-district', name: 'district', required: true });

    function syncDistricts() {
      const slug = divisionSelect.value;
      const districts = DIVISION_DISTRICTS[slug] || [];
      clear(districtSelect);
      districts.forEach((d) => districtSelect.append(el('option', { value: d, text: d })));
    }
    divisionSelect.addEventListener('change', syncDistricts);
    syncDistricts();

    const form = el('form', { class: 'form-grid' },
      el('div', {},
        el('h2', { text: 'Create account' }),
        el('p', { class: 'small muted', text: 'Select your home division and district to get started.', style: 'margin-top:4px;' })
      ),
      field('Full Name', 'displayName', 'text', { placeholder: 'e.g. Farhana Islam', autocomplete: 'name' }),
      el('div', { class: 'form-row-2' },
        field('Phone Number', 'phone', 'tel', { placeholder: '01XXXXXXXXX', autocomplete: 'tel', inputmode: 'tel' }),
        field('Email Address', 'email', 'email', { placeholder: 'you@seu.edu.bd', autocomplete: 'email' })
      ),
      el('div', { class: 'form-row-2' },
        el('div', { class: 'field' }, el('label', { for: 'auth-divisionSlug', text: 'Home Division' }), divisionSelect),
        el('div', { class: 'field' }, el('label', { for: 'auth-district', text: 'Home District' }), districtSelect)
      ),
      field('Upazila / Thana (Optional)', 'upazila', 'text', { placeholder: 'e.g. Naogaon Sadar / Sreepur', required: false }),
      el('div', { class: 'form-row-2' },
        passwordField('Password', 'password', { placeholder: 'Min 8 characters', minlength: 8, autocomplete: 'new-password' }),
        passwordField('Confirm Password', 'confirmPassword', { placeholder: 'Re-enter password', minlength: 8, autocomplete: 'new-password' })
      ),
      el('button', { class: 'btn', type: 'submit', text: 'Create account & Send Request', style: 'width:100%;margin-top:4px;' }),
      el('div', { class: 'auth-divider', text: 'OR' }),
      buildGoogleButton(),
      el('div', { class: 'auth-links', style: 'justify-content:center;' },
        el('span', { class: 'muted', text: 'Already have an account?' }),
        el('button', { class: 'link', type: 'button', text: 'Sign in', onClick: () => render('login') })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      const cleanPhone = normalizePhone(data.phone);
      if (!cleanPhone) {
        showToast('Enter a valid 11-digit BD phone number (013–019).', true);
        return;
      }
      if (data.password !== data.confirmPassword) {
        showToast('Passwords do not match.', true);
        return;
      }
      try {
        const res = await api.post('/auth/register', {
          displayName: data.displayName.trim(),
          phone: cleanPhone,
          email: data.email.trim().toLowerCase(),
          divisionSlug: data.divisionSlug,
          district: data.district,
          upazila: (data.upazila || '').trim(),
          password: data.password,
        });
        showToast(res?.message || `Account created! Request sent to ${assocLabelOf(data.divisionSlug)} Admin.`);
        form.reset();
        render('login');
      } catch (err) {
        showToast(err.message, true);
      }
    });
    host.append(form);
  } else if (view === 'forgot') {
    const form = el('form', { class: 'form-grid' },
      el('div', {},
        el('h2', { text: 'Reset your password' }),
        el('p', { class: 'small muted', text: 'Enter your email to receive a reset link.', style: 'margin-top:4px;' })
      ),
      field('Email Address', 'email', 'email', { placeholder: 'you@seu.edu.bd' }),
      el('button', { class: 'btn', type: 'submit', text: 'Send reset link', style: 'width:100%;' }),
      el('div', { class: 'auth-links' },
        el('button', { class: 'link', type: 'button', text: '← Back to sign in', onClick: () => render('login') }),
        el('button', { class: 'link', type: 'button', text: 'Have a reset token?', onClick: () => render('reset') })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api.post('/auth/password/forgot', Object.fromEntries(new FormData(form)));
        showToast(res?.message || 'Reset link sent if email exists.');
        if (res?.demoResetToken) {
          const note = el('div', { class: 'banner warn', style: 'margin-top:10px;display:grid;gap:6px;' },
            el('strong', { class: 'small', text: 'Local Demo Reset Token (no email server):' }),
            el('code', { style: 'font-size:13px;font-weight:800;', text: res.demoResetToken }),
            el('button', {
              class: 'btn btn-sm', type: 'button', text: 'Use Token to Reset Password →',
              onClick: () => {
                history.replaceState(null, '', `login.html?token=${encodeURIComponent(res.demoResetToken)}#reset`);
                render('reset');
              },
            })
          );
          form.append(note);
        }
      } catch (err) {
        showToast(err.message, true);
      }
    });
    host.append(form);
  } else {
    const token = new URLSearchParams(location.search).get('token') || '';
    const form = el('form', { class: 'form-grid' },
      el('h2', { text: 'Set a new password' }),
      field('Reset Token', 'token', 'text', { value: token, placeholder: 'Paste token from email' }),
      passwordField('New Password', 'newPassword', { minlength: 8, placeholder: 'Minimum 8 characters', autocomplete: 'new-password' }),
      el('button', { class: 'btn', type: 'submit', text: 'Update password', style: 'width:100%;' }),
      el('div', { class: 'auth-links' },
        el('button', { class: 'link', type: 'button', text: '← Back to sign in', onClick: () => render('login') })
      )
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api.post('/auth/password/reset', Object.fromEntries(new FormData(form)));
        showToast(res?.message || 'Password updated!');
      } catch (err) {
        showToast(err.message, true);
      }
    });
    host.append(form);
  }
}

const pickView = () => {
  const h = (location.hash || '#login').slice(1);
  return ['login', 'register', 'forgot', 'reset'].includes(h) ? h : 'login';
};
window.addEventListener('hashchange', () => render(pickView()));
render(pickView());
