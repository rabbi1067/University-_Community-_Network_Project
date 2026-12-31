// Profile module — Mandatory Blood Group & Present Address (7-day grace period for ALL roles!)
// Email remains strictly fixed for non-admins. Saving unlocks the full workspace immediately.
import { el, clear, pageHeader, statusPill } from '../dom.js';
import { pickImageFile } from '../media.js';
import { SEU_DEPARTMENTS } from '../config.js';
import { DIVISION_DISTRICTS } from '../demo-data.js';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function initials(name) {
  return String(name || 'U').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

export async function mount(container, { api, me, toast, signal }) {
  container.append(pageHeader('My Profile', 'Photo, blood group, and present address.'));

  let bloodStats = { respondedCount: 0, bloodGroup: me?.bloodGroup || '—' };
  try {
    const res = await api.get('/me/blood-stats', { signal });
    if (res) bloodStats = res;
  } catch { /* ignore */ }

  // Prominent compliance banner when Blood Group or Present Address is missing
  if (me?.profileRequired) {
    container.append(el('div', { class: 'banner danger', style: 'font-weight:700;' },
      el('strong', { text: 'Action Required: ' }),
      el('span', { text: 'Your 7-day grace period has ended. Please add your Blood Group and Present Address below to unlock the workspace.' })
    ));
  } else if (me && me.profileComplete === false) {
    const days = Number(me.profileGraceDaysLeft ?? 7);
    container.append(el('div', { class: 'banner warn' },
      el('strong', { text: `Reminder (${days} day${days === 1 ? '' : 's'} left): ` }),
      el('span', { text: 'Blood Group and Present Address are mandatory for all profiles. Add them before the 7-day deadline to keep full access.' })
    ));
  }

  const avatarSlot = el('div');

  function paintAvatar() {
    clear(avatarSlot);
    if (me?.avatarUrl && (me.avatarUrl.startsWith('data:image/') || me.avatarUrl.startsWith('https://'))) {
      avatarSlot.append(
        el('div', { class: 'avatar lg has-photo', style: 'margin:0 auto 12px;' },
          el('img', { class: 'avatar-img', src: me.avatarUrl, alt: me.displayName || 'Profile photo' })
        )
      );
    } else {
      avatarSlot.append(el('div', { class: 'avatar lg', text: initials(me?.displayName), style: 'margin:0 auto 12px;' }));
    }
  }

  const removePhotoBtn = el('button', {
    class: 'btn btn-outline btn-sm', type: 'button', text: 'Remove Photo',
    onClick: async () => {
      try {
        await api.del('/me/avatar');
        if (me) me.avatarUrl = null;
        paintAvatar();
        removePhotoBtn.classList.add('hidden');
        window.dispatchEvent(new Event('ucn-profile-updated'));
        toast('Profile photo removed');
      } catch (err) { toast(err.message, true); }
    },
  });
  if (!me?.avatarUrl) removePhotoBtn.classList.add('hidden');

  const uploadPhotoBtn = el('button', {
    class: 'btn btn-sm', type: 'button', text: 'Upload Photo',
    onClick: () => {
      pickImageFile(async (dataUrl) => {
        try {
          await api.put('/me/avatar', { avatarUrl: dataUrl });
          if (me) me.avatarUrl = dataUrl;
          paintAvatar();
          removePhotoBtn.classList.remove('hidden');
          window.dispatchEvent(new Event('ucn-profile-updated'));
          toast('Profile photo updated!');
        } catch (err) { toast(err.message, true); }
      }, (msg) => toast(msg, true));
    },
  });

  paintAvatar();

  const summary = el('aside', { class: 'profile-summary' },
    avatarSlot,
    el('h3', { text: me?.displayName || 'UCN Member' }),
    el('p', { class: 'small muted', text: me?.email || '', style: 'margin-top:2px;word-break:break-all;' }),
    el('div', { style: 'margin-top:10px;display:flex;gap:6px;justify-content:center;flex-wrap:wrap;' },
      statusPill(me?.verificationStatus || 'UNDER_REVIEW'),
      el('span', {
        class: me?.profileComplete ? 'pill' : (me?.profileRequired ? 'pill danger' : 'pill warn'),
        text: me?.profileComplete ? 'Profile Complete ✓' : (me?.profileRequired ? 'Overdue' : `${me?.profileGraceDaysLeft ?? 7}d Left`),
      })
    ),
    el('div', { class: 'row-actions', style: 'justify-content:center;margin-top:14px;' },
      uploadPhotoBtn, removePhotoBtn
    ),
    el('p', { class: 'lock-note', text: 'PNG, JPEG, or WebP · Max 5 MB', style: 'margin-top:6px;' }),
    el('div', { class: 'card pastel-rose', style: 'margin-top:14px;padding:12px;border-color:transparent;text-align:center;' },
      el('strong', { text: `${me?.bloodGroup || '—'} · ${bloodStats.respondedCount} Response${bloodStats.respondedCount === 1 ? '' : 's'}`, style: 'display:block;font-size:15px;' }),
      el('small', { text: bloodStats.respondedCount >= 5 ? 'Level: Hero Donor' : bloodStats.respondedCount >= 2 ? 'Level: Active Lifesaver' : bloodStats.respondedCount >= 1 ? 'Level: Rising Donor' : 'Level: Ready to Help' })
    ),
    el('div', { class: 'profile-meta-list' },
      el('div', { class: 'profile-meta-row' }, el('span', { text: 'Blood Group' }), el('strong', { text: me?.bloodGroup || 'Missing' })),
      el('div', { class: 'profile-meta-row' }, el('span', { text: 'Address' }), el('strong', { style: 'text-align:right;max-width:165px;word-break:break-word;', text: me?.presentAddress || 'Missing' })),
      el('div', { class: 'profile-meta-row' }, el('span', { text: 'Phone' }), el('strong', { text: me?.phone || '—' })),
      el('div', { class: 'profile-meta-row' }, el('span', { text: 'Association' }), el('strong', { text: me?.associations?.[0]?.name || 'None yet' }))
    ),
    el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:12px;' },
      (me?.roles || ['STUDENT']).map((r) => el('span', { class: r.includes('ADMIN') ? 'pill danger' : 'pill info', text: r.replaceAll('_', ' ') }))
    )
  );

  const needsDivision = !(me?.roles || []).some((r) => r === 'SUPER_ADMIN' || r === 'CENTRAL_ADMIN')
    && (!me?.associations || me.associations.length === 0);
  const divKeys = Object.keys(DIVISION_DISTRICTS);
  const divisionSelect = el('select', { id: 'prof-div', name: 'divisionSlug', required: needsDivision },
    el('option', { value: '', text: 'Select your division' }),
    divKeys.map((slug) => el('option', { value: slug, selected: me?.associations?.[0]?.slug === slug, text: `${slug.charAt(0).toUpperCase()}${slug.slice(1)} Association` }))
  );
  const districtSelect = el('select', { id: 'prof-dist', name: 'district', required: needsDivision },
    el('option', { value: '', text: 'Select district' })
  );
  function syncProfDistricts() {
    const slug = divisionSelect.value;
    const list = DIVISION_DISTRICTS[slug] || [];
    clear(districtSelect);
    districtSelect.append(el('option', { value: '', text: 'Select district' }));
    list.forEach((d) => districtSelect.append(el('option', { value: d, selected: me?.homeDistrict === d, text: d })));
  }
  divisionSelect.addEventListener('change', syncProfDistricts);
  syncProfDistricts();

  const form = el('form', { class: 'card form-grid' },
    el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;' },
      el('h3', { text: 'Personal Information' }),
      el('span', { class: 'pill danger', text: needsDivision ? 'Phone, Division, Blood & Address Required' : 'Blood Group & Address Required' })
    ),
    el('div', { class: 'field' },
      el('label', { for: 'prof-email', text: 'University Email (Fixed)' }),
      el('input', { id: 'prof-email', type: 'email', value: me?.email || '', readonly: true, disabled: true }),
      el('span', { class: 'lock-note', text: 'Only an Admin or Super Admin can update your email address.' })
    ),
    el('div', { class: 'form-row-2' },
      el('div', { class: 'field' },
        el('label', { for: 'prof-name', text: 'Display Name' }),
        el('input', { id: 'prof-name', name: 'displayName', value: me?.displayName || '', required: true })
      ),
      el('div', { class: 'field' },
        el('label', { for: 'prof-phone', text: 'Phone Number *' }),
        el('input', { id: 'prof-phone', name: 'phone', value: me?.phone || '', placeholder: '01XXXXXXXXX', required: true })
      )
    ),
    needsDivision ? el('div', { class: 'form-row-2' },
      el('div', { class: 'field' },
        el('label', { for: 'prof-div', text: 'Home Division Association *' }),
        divisionSelect
      ),
      el('div', { class: 'field' },
        el('label', { for: 'prof-dist', text: 'Home District *' }),
        districtSelect
      )
    ) : null,
    el('div', { class: 'form-row-2' },
      el('div', { class: 'field' },
        el('label', { for: 'prof-blood', text: 'Blood Group *' }),
        el('select', { id: 'prof-blood', name: 'bloodGroup', required: true },
          el('option', { value: '', text: 'Select blood group' }),
          BLOOD_GROUPS.map((bg) => el('option', { value: bg, selected: me?.bloodGroup === bg, text: bg }))
        )
      ),
      el('div', { class: 'field' },
        el('label', { for: 'prof-dept', text: 'Department' }),
        el('select', { id: 'prof-dept', name: 'departmentName' },
          el('option', { value: '', text: 'Select department' }),
          SEU_DEPARTMENTS.map((d) => el('option', { value: d, selected: me?.departmentName === d, text: d }))
        )
      )
    ),
    el('div', { class: 'form-row-2' },
      el('div', { class: 'field' },
        el('label', { for: 'prof-batch', text: 'Batch' }),
        el('input', { id: 'prof-batch', name: 'batchLabel', value: me?.batchLabel || '', placeholder: 'e.g. Batch 63' })
      ),
      el('div', { class: 'field' },
        el('label', { for: 'prof-addr', text: 'Present Address *' }),
        el('input', { id: 'prof-addr', name: 'presentAddress', value: me?.presentAddress || '', placeholder: 'e.g. House 14, Road 7, Tejgaon, Dhaka', required: true, minlength: 5 })
      )
    ),
    el('div', { style: 'display:flex;justify-content:flex-end;' },
      el('button', { class: 'btn', type: 'submit', text: me?.profileRequired ? 'Save & Unlock Workspace' : 'Save Changes' })
    )
  );

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    try {
      const wasLocked = Boolean(me?.profileRequired);
      const updated = await api.patch('/me/profile', d);
      if (me) {
        Object.assign(me, {
          displayName: d.displayName || me.displayName,
          phone: d.phone || me.phone,
          bloodGroup: d.bloodGroup,
          presentAddress: d.presentAddress,
          departmentName: d.departmentName,
          batchLabel: d.batchLabel,
          profileComplete: true,
          profileGraceDaysLeft: 0,
          profileRequired: false,
          ...(updated || {}),
        });
      }
      window.dispatchEvent(new Event('ucn-profile-updated'));
      toast(wasLocked ? 'Profile completed! Full workspace unlocked.' : 'Profile updated! Blood group & address saved.');
      if (wasLocked) location.hash = 'overview';
      else {
        clear(container);
        await mount(container, { api, me, toast, signal });
      }
    } catch (err) { toast(err.message, true); }
  });

  container.append(el('div', { class: 'profile-grid' }, summary, form));
}
