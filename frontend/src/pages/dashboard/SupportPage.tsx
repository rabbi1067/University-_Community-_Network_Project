import { useCallback, useEffect, useState } from 'react';
import { HeartPulse, HelpingHand, Mail, MessageCircle, Phone, Plus, Users } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, readCached } from '../../lib/api';
import { BLOOD_GROUPS } from '../../lib/config';
import { formatDateTime, sortLatest } from '../../lib/media';
import { EmptyState, Modal, SkeletonCards, StatusPill } from '../../components/ui/UiPrimitives';
import type { BloodCallItem } from '../../lib/types';

interface HelpReq {
  id: string;
  title?: string;
  category?: string;
  description?: string;
  visibility?: string;
  status: string;
  requesterName?: string;
  createdAt?: string;
}

interface VolunteerCall {
  id: string;
  title: string;
  description?: string;
  location?: string;
  slots?: number;
  status: string;
  createdAt?: string;
}

export function SupportPage() {
  const { hasPermission, hasRole } = useAuth();
  const { showToast } = useToast();
  const isWelfareAdmin = hasRole('SUPER_ADMIN') || hasRole('CENTRAL_ADMIN') || hasPermission('WELFARE_MANAGE');

  const [tab, setTab] = useState<'blood' | 'help' | 'volunteers'>('blood');
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [bloodCalls, setBloodCalls] = useState<BloodCallItem[]>(() => sortLatest(readCached<BloodCallItem[]>('/blood-requests/active') || []));
  const [helpRequests, setHelpRequests] = useState<HelpReq[]>(() => sortLatest(readCached<HelpReq[]>('/me/help-requests') || []));
  const [communityHelp, setCommunityHelp] = useState<HelpReq[]>(() => sortLatest(readCached<HelpReq[]>('/help-requests/community') || []));
  const [volunteers, setVolunteers] = useState<VolunteerCall[]>(() => sortLatest(readCached<VolunteerCall[]>('/volunteer-calls') || []));
  const [loading, setLoading] = useState(() => !readCached('/blood-requests/active'));

  const [bloodModal, setBloodModal] = useState(false);
  const [bg, setBg] = useState('O+');
  const [hospital, setHospital] = useState('');
  const [location, setLocation] = useState('Dhaka');
  const [contactPhone, setContactPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [helpModal, setHelpModal] = useState(false);
  const [helpTitle, setHelpTitle] = useState('');
  const [helpCat, setHelpCat] = useState('Financial');
  const [helpVis, setHelpVis] = useState('PRIVATE');
  const [helpDesc, setHelpDesc] = useState('');

  const [volModal, setVolModal] = useState(false);
  const [volTitle, setVolTitle] = useState('');
  const [volLoc, setVolLoc] = useState('');
  const [volDesc, setVolDesc] = useState('');

  const loadAll = useCallback(async () => {
    const [b, mh, ch, vc] = await Promise.allSettled([
      api.get<BloodCallItem[]>('/blood-requests/active'),
      api.get<HelpReq[]>('/me/help-requests'),
      api.get<HelpReq[]>('/help-requests/community'),
      api.get<VolunteerCall[]>('/volunteer-calls'),
    ]);
    if (b.status === 'fulfilled') setBloodCalls(sortLatest(Array.isArray(b.value) ? b.value : []));
    if (mh.status === 'fulfilled') setHelpRequests(sortLatest(Array.isArray(mh.value) ? mh.value : []));
    if (ch.status === 'fulfilled') setCommunityHelp(sortLatest(Array.isArray(ch.value) ? ch.value : []));
    if (vc.status === 'fulfilled') setVolunteers(sortLatest(Array.isArray(vc.value) ? vc.value : []));
    setLoading(false);
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const filteredBlood = bloodCalls.filter((c) => groupFilter === 'ALL' || c.bloodGroup === groupFilter);

  const createBloodCall = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/blood-requests', {
        bloodGroup: bg,
        hospital: hospital.trim(),
        coarseLocation: location.trim(),
        contactPhone: contactPhone.trim(),
        notes: notes.trim(),
      });
      showToast('Urgent blood call published.');
      setBloodModal(false); setHospital(''); setContactPhone(''); setNotes('');
      loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Failed to publish blood call.', true);
    }
  };

  const respondDonor = async (c: BloodCallItem) => {
    try {
      await api.post(`/blood-requests/${c.id}/respond`, { message: 'Ready to donate' });
      showToast(`Donor response logged for ${c.bloodGroup} at ${c.hospital}.`);
      loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Could not respond.', true);
    }
  };

  const createHelp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/help-requests', {
        title: helpTitle.trim(),
        category: helpCat,
        visibility: helpVis,
        description: helpDesc.trim(),
      });
      showToast('Help request submitted.');
      setHelpModal(false); setHelpTitle(''); setHelpDesc('');
      loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Could not submit request.', true);
    }
  };

  const offerHelp = async (id: string) => {
    try {
      await api.post(`/help-requests/${id}/offer`, { message: 'I would like to assist.' });
      showToast('Offer to help sent.');
      loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Action failed.', true);
    }
  };

  const reviewHelp = async (id: string, action: 'verify' | 'reject') => {
    try {
      await api.post(`/help-requests/${id}/${action}`, { note: `Reviewed via dashboard` });
      showToast(`Request ${action === 'verify' ? 'verified' : 'rejected'}.`);
      loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Action failed.', true);
    }
  };

  const createVolunteer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/volunteer-calls', { title: volTitle.trim(), location: volLoc.trim(), description: volDesc.trim() });
      showToast('Volunteer call created.');
      setVolModal(false); setVolTitle(''); setVolLoc(''); setVolDesc('');
      loadAll();
    } catch (err: any) {
      showToast(err?.message || 'Could not create call.', true);
    }
  };

  const applyVolunteer = async (id: string) => {
    try {
      await api.post(`/volunteer-calls/${id}/apply`, { note: 'Applying to volunteer' });
      showToast('Application submitted!');
    } catch (err: any) {
      showToast(err?.message || 'Application failed.', true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Blood & Student Support</h1>
          <p className="text-sm text-[var(--muted)]">Emergency donor network, confidential welfare helpdesk, and volunteer coordination.</p>
        </div>
        <button
          type="button"
          onClick={() => (tab === 'blood' ? setBloodModal(true) : tab === 'help' ? setHelpModal(true) : setVolModal(true))}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white accent-gradient hover:brightness-110 transition"
        >
          <Plus className="w-4 h-4" />
          {tab === 'blood' ? 'New Blood Call' : tab === 'help' ? 'Request Help' : 'New Volunteer Call'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {([
          ['blood', 'Blood Calls', HeartPulse, bloodCalls.length],
          ['help', 'Help Center', HelpingHand, helpRequests.length + communityHelp.length],
          ['volunteers', 'Volunteers', Users, volunteers.length],
        ] as const).map(([key, label, Icon, count]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition ${
              tab === key ? 'accent-gradient text-white' : 'glass-card text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Icon className="w-4 h-4" /> {label} ({count})
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonCards count={6} height="h-48" />
      ) : tab === 'blood' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {['ALL', ...BLOOD_GROUPS].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroupFilter(g)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                  groupFilter === g ? 'bg-rose-600 text-white' : 'glass-card text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {g === 'ALL' ? 'All Groups' : g}
              </button>
            ))}
          </div>
          {filteredBlood.length === 0 ? (
            <EmptyState title="No active blood requests" subtitle="Urgent donor calls will appear here immediately." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBlood.map((c) => {
                const phone = (c.contactPhone || '').replace(/\D/g, '');
                const wa = phone.startsWith('01') ? `88${phone}` : phone;
                return (
                  <article key={c.id} className="glass-card rounded-2xl p-4 space-y-3 border-l-4 border-l-rose-500">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-3 py-1 rounded-xl text-base font-extrabold bg-rose-500/15 text-rose-400">
                        {c.bloodGroup}
                      </span>
                      <StatusPill status={c.status} />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-[var(--ink)]">{c.hospital}</h3>
                      <p className="text-xs text-[var(--muted)]">{c.coarseLocation || 'Dhaka'} · {formatDateTime(c.neededBy || c.createdAt)}</p>
                      {c.notes && <p className="text-xs text-[var(--muted)] mt-1">{c.notes}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--line)]">
                      <button
                        type="button"
                        onClick={() => respondDonor(c)}
                        className="flex-1 px-3 py-2 rounded-xl text-xs font-extrabold text-white bg-gradient-to-r from-rose-600 to-red-600 hover:brightness-110 transition"
                      >
                        I Can Donate
                      </button>
                      {phone && (
                        <a href={`tel:${phone}`} title="Call" className="w-8 h-8 rounded-lg border border-[var(--line)] grid place-items-center text-[var(--primary)] hover:bg-[var(--primary-soft)]">
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {wa && (
                        <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" title="WhatsApp" className="w-8 h-8 rounded-lg border border-[var(--line)] grid place-items-center text-emerald-400 hover:bg-[var(--primary-soft)]">
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {c.contactEmail && (
                        <a href={`mailto:${c.contactEmail}`} title="Email" className="w-8 h-8 rounded-lg border border-[var(--line)] grid place-items-center text-[var(--info)] hover:bg-[var(--info-soft)]">
                          <Mail className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : tab === 'help' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section className="space-y-3">
            <h2 className="text-base font-extrabold">Private / My Help Requests</h2>
            {helpRequests.length === 0 ? (
              <EmptyState title="No personal help requests" subtitle="Submit confidential financial or academic assistance requests." />
            ) : helpRequests.map((r) => (
              <div key={r.id} className="glass-card rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold">{r.title || r.category || 'Help Request'}</span>
                  <StatusPill status={r.status} />
                </div>
                <p className="text-xs text-[var(--muted)]">{r.description}</p>
                {isWelfareAdmin && r.status === 'PENDING' && (
                  <div className="flex gap-2 pt-1">
                    <button type="button" onClick={() => reviewHelp(r.id, 'verify')} className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[var(--primary-soft)] text-[var(--primary)]">Verify</button>
                    <button type="button" onClick={() => reviewHelp(r.id, 'reject')} className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[var(--danger-soft)] text-[var(--danger)]">Reject</button>
                  </div>
                )}
              </div>
            ))}
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-extrabold">Community Assistance Queue</h2>
            {communityHelp.length === 0 ? (
              <EmptyState title="No public community requests" />
            ) : communityHelp.map((r) => (
              <div key={r.id} className="glass-card rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold">{r.title || r.category}</span>
                  <StatusPill status={r.status} />
                </div>
                <p className="text-xs text-[var(--muted)]">{r.description}</p>
                <button type="button" onClick={() => offerHelp(r.id)} className="px-3 py-1.5 rounded-lg text-xs font-extrabold text-white accent-gradient">
                  Offer Support
                </button>
              </div>
            ))}
          </section>
        </div>
      ) : (
        volunteers.length === 0 ? (
          <EmptyState title="No open volunteer calls" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {volunteers.map((v) => (
              <article key={v.id} className="glass-card rounded-2xl p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--primary)]">{v.location || 'SEU Campus'}</span>
                  <StatusPill status={v.status} />
                </div>
                <h3 className="text-base font-extrabold text-[var(--ink)]">{v.title}</h3>
                <p className="text-xs text-[var(--muted)]">{v.description}</p>
                <button type="button" onClick={() => applyVolunteer(v.id)} className="mt-auto pt-2 px-4 py-2 rounded-xl text-xs font-extrabold text-white accent-gradient">
                  Apply as Volunteer
                </button>
              </article>
            ))}
          </div>
        )
      )}

      <Modal open={bloodModal} onClose={() => setBloodModal(false)} title="Publish Urgent Blood Call">
        <form onSubmit={createBloodCall} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <select value={bg} onChange={(e) => setBg(e.target.value)} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
              {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
            <input required value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="Phone (017...)" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          </div>
          <input required value={hospital} onChange={(e) => setHospital(e.target.value)} placeholder="Hospital name" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <input required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Area / location" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Patient info / units needed" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBloodModal(false)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white bg-gradient-to-r from-rose-600 to-red-600">Publish Call</button>
          </div>
        </form>
      </Modal>

      <Modal open={helpModal} onClose={() => setHelpModal(false)} title="Submit Help Request">
        <form onSubmit={createHelp} className="space-y-3">
          <input required value={helpTitle} onChange={(e) => setHelpTitle(e.target.value)} placeholder="Subject" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="grid grid-cols-2 gap-3">
            <select value={helpCat} onChange={(e) => setHelpCat(e.target.value)} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
              {['Financial', 'Academic', 'Medical', 'Housing', 'Other'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={helpVis} onChange={(e) => setHelpVis(e.target.value)} className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]">
              <option value="PRIVATE">Private (Admin only)</option>
              <option value="COMMUNITY">Community Queue</option>
            </select>
          </div>
          <textarea required rows={3} value={helpDesc} onChange={(e) => setHelpDesc(e.target.value)} placeholder="Explain what support is needed..." className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setHelpModal(false)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Submit</button>
          </div>
        </form>
      </Modal>

      <Modal open={volModal} onClose={() => setVolModal(false)} title="Create Volunteer Call">
        <form onSubmit={createVolunteer} className="space-y-3">
          <input required value={volTitle} onChange={(e) => setVolTitle(e.target.value)} placeholder="Volunteer drive title" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <input required value={volLoc} onChange={(e) => setVolLoc(e.target.value)} placeholder="Location" className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <textarea required rows={3} value={volDesc} onChange={(e) => setVolDesc(e.target.value)} placeholder="Tasks and schedule..." className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setVolModal(false)} className="px-4 py-2 rounded-xl text-sm font-bold border border-[var(--line)]">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-sm font-extrabold text-white accent-gradient">Publish</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
