import { useEffect, useState } from 'react';
import { Camera, HeartPulse, Lock, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api } from '../../lib/api';
import { BLOOD_GROUPS, SEU_DEPARTMENTS } from '../../lib/config';
import { DIVISION_DISTRICTS } from '../../lib/demo-data.js';
import { initials, normalizeBdPhone, uploadImageFile } from '../../lib/media';
import { StatusPill } from '../../components/ui/UiPrimitives';

export function ProfilePage() {
  const { me, refreshMe } = useAuth();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [departmentName, setDepartmentName] = useState('CSE');
  const [batchLabel, setBatchLabel] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [presentAddress, setPresentAddress] = useState('');
  const [division, setDivision] = useState('dhaka');
  const [district, setDistrict] = useState(DIVISION_DISTRICTS.dhaka[0]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [bloodStats, setBloodStats] = useState<{ donations?: number; responses?: number }>({});

  useEffect(() => {
    if (!me) return;
    setDisplayName(me.displayName || '');
    setPhone(me.phone || '');
    setDepartmentName(me.departmentName || 'CSE');
    setBatchLabel(me.batchLabel || '');
    setBloodGroup(me.bloodGroup || '');
    setPresentAddress(me.presentAddress || '');
    const slug = (me.primaryAssociationName || 'dhaka').toLowerCase().split(/\s+/)[0];
    if (DIVISION_DISTRICTS[slug]) {
      setDivision(slug);
      setDistrict(me.homeDistrict || DIVISION_DISTRICTS[slug][0]);
    }
    api.get('/me/blood-stats').then((d) => setBloodStats(d || {})).catch(() => {});
  }, [me]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = normalizeBdPhone(phone);
    if (phone && !cleanPhone) {
      showToast('Enter a valid 11-digit BD phone number (013–019).', true);
      return;
    }
    setSaving(true);
    try {
      await api.patch('/me/profile', {
        displayName: displayName.trim(),
        phone: cleanPhone || undefined,
        departmentName,
        batchLabel: batchLabel.trim(),
        bloodGroup: bloodGroup || undefined,
        presentAddress: presentAddress.trim(),
        homeDistrict: district,
        associationSlug: division,
      });
      await refreshMe();
      showToast('Profile saved successfully!');
    } catch (err: any) {
      showToast(err?.message || 'Could not update profile.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleAvatar = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file, 'avatars');
      await api.put('/me/avatar', { avatarUrl: url });
      await refreshMe();
      showToast('Profile photo updated.');
    } catch (err: any) {
      showToast(err?.message || 'Avatar upload failed.', true);
    } finally {
      setUploading(false);
    }
  };

  const removeAvatar = async () => {
    try {
      await api.del('/me/avatar');
      await refreshMe();
      showToast('Profile photo removed.');
    } catch (err: any) {
      showToast(err?.message || 'Could not remove photo.', true);
    }
  };

  if (!me) return null;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="font-display text-3xl font-bold">My Profile</h1>
        <p className="text-sm text-[var(--muted)]">Update your contact, blood group, and present address. Email changes are managed by Super/Central Admin.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Identity summary */}
        <aside className="glass-card rounded-2xl p-5 flex flex-col items-center text-center gap-3">
          <div className="relative">
            {me.avatarUrl ? (
              <img src={me.avatarUrl} alt={me.displayName} className="w-24 h-24 rounded-full object-cover border-2 border-emerald-400/50" />
            ) : (
              <div className="w-24 h-24 rounded-full accent-gradient text-white text-2xl font-extrabold grid place-items-center">
                {initials(me.displayName)}
              </div>
            )}
            <label className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full accent-gradient text-white grid place-items-center cursor-pointer shadow-lg hover:scale-105 transition">
              <Camera className="w-4 h-4" />
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleAvatar(e.target.files?.[0])} />
            </label>
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[var(--ink)]">{me.displayName}</h2>
            <p className="text-xs text-[var(--muted)]">{me.email}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-1.5">
            {(me.roles || ['STUDENT']).map((r) => <StatusPill key={r} status="ACTIVE" label={r.replaceAll('_', ' ')} />)}
            <StatusPill status={me.verificationStatus} />
          </div>
          {me.avatarUrl && (
            <button type="button" onClick={removeAvatar} disabled={uploading} className="inline-flex items-center gap-1 text-xs font-bold text-[var(--danger)] hover:underline">
              <Trash2 className="w-3.5 h-3.5" /> Remove Photo
            </button>
          )}
          <div className="w-full pt-3 mt-1 border-t border-[var(--line)] grid grid-cols-2 gap-2">
            <div className="rounded-xl p-2.5 bg-[var(--surface-alt)]">
              <HeartPulse className="w-4 h-4 text-rose-400 mx-auto" />
              <p className="text-lg font-extrabold mt-0.5">{bloodStats.donations || 0}</p>
              <p className="text-[10px] font-bold text-[var(--muted)] uppercase">Donations</p>
            </div>
            <div className="rounded-xl p-2.5 bg-[var(--surface-alt)]">
              <p className="text-lg font-extrabold text-rose-400">{me.bloodGroup || '—'}</p>
              <p className="text-[10px] font-bold text-[var(--muted)] uppercase">Blood Group</p>
            </div>
          </div>
        </aside>

        {/* Edit form */}
        <form onSubmit={handleSave} className="glass-card rounded-2xl p-5 md:col-span-2 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[var(--muted)] mb-1">Full Name</label>
              <input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
            </div>
            <div>
              <label className="flex items-center gap-1 text-xs font-bold text-[var(--muted)] mb-1">
                Email <Lock className="w-3 h-3" /> (Admin-only)
              </label>
              <input disabled value={me.email} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--surface-alt)] border border-[var(--line)] text-[var(--muted)] cursor-not-allowed" />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--muted)] mb-1">Phone (BD) *</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="017XXXXXXXX" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--muted)] mb-1">Blood Group *</label>
              <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
                <option value="">Select blood group</option>
                {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--muted)] mb-1">Department</label>
              <select value={departmentName} onChange={(e) => setDepartmentName(e.target.value)} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
                {SEU_DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--muted)] mb-1">Batch</label>
              <input value={batchLabel} onChange={(e) => setBatchLabel(e.target.value)} placeholder="e.g., 65th" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--muted)] mb-1">Division</label>
              <select
                value={division}
                onChange={(e) => {
                  const d = e.target.value;
                  setDivision(d);
                  setDistrict(DIVISION_DISTRICTS[d]?.[0] || '');
                }}
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
              >
                {Object.keys(DIVISION_DISTRICTS).map((d) => <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--muted)] mb-1">Home District</label>
              <select value={district} onChange={(e) => setDistrict(e.target.value)} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
                {(DIVISION_DISTRICTS[division] || []).map((dist) => <option key={dist} value={dist}>{dist}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-[var(--muted)] mb-1">Present Address *</label>
            <textarea rows={2} value={presentAddress} onChange={(e) => setPresentAddress(e.target.value)} placeholder="Full present address in Dhaka..." className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold text-white accent-gradient hover:brightness-110 disabled:opacity-50 transition"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
