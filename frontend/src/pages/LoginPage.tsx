import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Eye, EyeOff, Loader2 } from 'lucide-react';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { api } from '../lib/api';
import { normalizeBdPhone } from '../lib/media';
import { DEMO_ACCOUNTS, DIVISION_DISTRICTS, isDemoAllowed, setDemoRoleKey } from '../lib/demo-data.js';
import { useToast } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';

type AuthView = 'login' | 'register' | 'forgot' | 'reset';

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.83z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.27a12 12 0 0 0 0 10.8l4.01-3.1z" />
      <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.6l4.01 3.1C6.23 6.86 8.88 4.75 12 4.75z" />
    </svg>
  );
}

const INPUT_CLS =
  'w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition';

export function LoginPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { refreshMe } = useAuth();

  const initialMode = (params.get('mode') || 'login') as AuthView;
  const [view, setView] = useState<AuthView>(['login', 'register', 'forgot', 'reset'].includes(initialMode) ? initialMode : 'login');
  const [heroUrl, setHeroUrl] = useState('/assets/ucn-campus-login.jpg');
  const [busy, setBusy] = useState(false);

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  // Register state
  const divKeys = Object.keys(DIVISION_DISTRICTS);
  const preAssoc = (params.get('assoc') || '').toLowerCase();
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [divisionSlug, setDivisionSlug] = useState(divKeys.includes(preAssoc) ? preAssoc : 'dhaka');
  const [district, setDistrict] = useState(DIVISION_DISTRICTS[divKeys.includes(preAssoc) ? preAssoc : 'dhaka'][0] || '');
  const [upazila, setUpazila] = useState('');
  const [regPw, setRegPw] = useState('');
  const [regPw2, setRegPw2] = useState('');
  const [showRegPw, setShowRegPw] = useState(false);

  // Forgot / Reset
  const [forgotEmail, setForgotEmail] = useState('');
  const [demoToken, setDemoToken] = useState('');
  const [resetToken, setResetToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    setDistrict(DIVISION_DISTRICTS[divisionSlug]?.[0] || '');
  }, [divisionSlug]);

  useEffect(() => {
    fetch('/api/v1/public/site-settings', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const u = String(d?.loginHeroImageUrl || '').trim();
        if (u && (u.startsWith('https://') || u.startsWith('data:image/'))) setHeroUrl(u);
      })
      .catch(() => { /* keep static CDN artwork */ });
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await api.post('/auth/login', { email: email.trim().toLowerCase(), password });
      setDemoRoleKey(null);
      await refreshMe();
      showToast('Signed in successfully!');
      navigate('/dashboard');
    } catch (err: any) {
      showToast(err?.message || 'Sign in failed. Please check your credentials.', true);
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = normalizeBdPhone(phone);
    if (!cleanPhone) { showToast('Enter a valid 11-digit BD phone number (013–019).', true); return; }
    if (regPw !== regPw2) { showToast('Passwords do not match.', true); return; }
    setBusy(true);
    try {
      const res = await api.post('/auth/register', {
        displayName: displayName.trim(),
        phone: cleanPhone,
        email: regEmail.trim().toLowerCase(),
        divisionSlug,
        district,
        upazila: upazila.trim(),
        password: regPw,
      });
      showToast(res?.message || 'Account created! Join request sent to your division admin.');
      setView('login');
      setEmail(regEmail.trim().toLowerCase());
    } catch (err: any) {
      showToast(err?.message || 'Registration failed.', true);
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.post('/auth/password/forgot', { email: forgotEmail.trim().toLowerCase() });
      showToast(res?.message || 'If an account matches, reset instructions have been sent.');
      if (res?.demoResetToken) setDemoToken(res.demoResetToken);
    } catch (err: any) {
      showToast(err?.message || 'Could not process reset request.', true);
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.post('/auth/password/reset', { token: resetToken.trim(), newPassword });
      showToast(res?.message || 'Password updated! Please sign in.');
      setView('login');
    } catch (err: any) {
      showToast(err?.message || 'Invalid or expired reset token.', true);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = () => {
    if (isDemoAllowed()) {
      setDemoRoleKey('google_student');
      refreshMe().then(() => {
        showToast('Signed in with Google (Demo). Complete phone, division, blood group & address within 7 days.');
        navigate('/dashboard');
      });
      return;
    }
    showToast('Configure GOOGLE_CLIENT_ID on the server to enable Google OAuth.', true);
  };

  const pickDemo = async (key: string, label: string) => {
    setDemoRoleKey(key);
    await refreshMe();
    showToast(`Signed in as ${label} (Demo Sandbox)`);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 pb-24 lg:pb-10">
        <div className="w-full max-w-[1000px] space-y-4">
          <div className="glass-card rounded-3xl overflow-hidden grid lg:grid-cols-[0.96fr_1.04fr] shadow-2xl">
            {/* Left Bright Visual Campus Showcase */}
            <section className="relative min-h-[260px] lg:min-h-[560px] overflow-hidden bg-emerald-950 flex flex-col justify-end p-7">
              <img
                src={heroUrl}
                alt="Southeast University students collaborating on campus"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                className="absolute inset-0 w-full h-full object-cover object-[center_28%] brightness-105 contrast-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-emerald-950/95 via-emerald-950/30 to-transparent"
              />
              <div className="relative z-10 text-white">
                <span className="text-[11px] font-extrabold tracking-[0.16em] uppercase text-emerald-200">
                  Southeast University
                </span>
                <h2 className="font-display text-3xl font-semibold leading-tight mt-1.5">
                  One campus. Eight divisions.
                </h2>
                <ul className="hidden lg:grid gap-2 mt-4 text-sm font-semibold text-emerald-50/90">
                  {[
                    'Verified division associations & committees',
                    'Blood calls, events, welfare & housing',
                    'Jobs, mentorship, research & alumni directory',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-emerald-400/25 text-emerald-200 grid place-items-center shrink-0">
                        <Check className="w-3 h-3" />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Right Auth Form Panel */}
            <section className="p-7 sm:p-9 flex flex-col justify-center">
              {view === 'login' && (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <h2 className="font-display text-3xl font-semibold text-[var(--ink)]">Sign in to UCN</h2>
                    <p className="text-sm text-[var(--muted)] mt-1">Enter your email and password to continue.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[var(--muted)] mb-1.5">Email Address</label>
                    <input
                      required
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@seu.edu.bd"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[var(--muted)] mb-1.5">Password</label>
                    <div className="relative">
                      <input
                        required
                        type={showPw ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className={`${INPUT_CLS} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw((v) => !v)}
                        aria-label={showPw ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--ink)]"
                      >
                        {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-end -mt-1">
                    <button type="button" onClick={() => setView('forgot')} className="text-xs font-bold text-[var(--primary)] hover:underline">
                      Forgot password?
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 rounded-xl text-sm font-extrabold text-white accent-gradient shadow-lg shadow-emerald-900/25 hover:brightness-110 disabled:opacity-75 transition inline-flex items-center justify-center gap-2"
                  >
                    {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                    {busy ? 'Signing in...' : 'Sign in'}
                  </button>
                  <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
                    <span className="flex-1 h-px bg-[var(--line)]" />OR<span className="flex-1 h-px bg-[var(--line)]" />
                  </div>
                  <button
                    type="button"
                    onClick={handleGoogle}
                    className="w-full py-2.5 rounded-xl text-sm font-bold border border-[var(--line)] bg-[var(--surface-alt)] text-[var(--ink)] hover:border-[var(--primary)] transition inline-flex items-center justify-center gap-2.5"
                  >
                    <GoogleG /> Continue with Google
                  </button>
                  <p className="text-center text-xs text-[var(--muted)] pt-1">
                    New to UCN?{' '}
                    <button type="button" onClick={() => setView('register')} className="font-extrabold text-[var(--primary)] hover:underline">
                      Create student account
                    </button>
                  </p>
                </form>
              )}

              {view === 'register' && (
                <form onSubmit={handleRegister} className="space-y-3.5">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">Create Student Account</h2>
                    <p className="text-xs text-[var(--muted)] mt-0.5">Select your home division and district to send one verified join request.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[var(--muted)] mb-1">Full Name</label>
                    <input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. Farhana Islam" className={INPUT_CLS} />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[var(--muted)] mb-1">Phone Number</label>
                      <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" className={INPUT_CLS} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[var(--muted)] mb-1">Email Address</label>
                      <input required type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="you@seu.edu.bd" className={INPUT_CLS} />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[var(--muted)] mb-1">Home Division</label>
                      <select value={divisionSlug} onChange={(e) => setDivisionSlug(e.target.value)} className={INPUT_CLS}>
                        {divKeys.map((slug) => (
                          <option key={slug} value={slug}>{slug.charAt(0).toUpperCase() + slug.slice(1)} Division</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[var(--muted)] mb-1">Home District</label>
                      <select value={district} onChange={(e) => setDistrict(e.target.value)} className={INPUT_CLS}>
                        {(DIVISION_DISTRICTS[divisionSlug] || []).map((d) => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[var(--muted)] mb-1">Upazila / Thana (Optional)</label>
                    <input value={upazila} onChange={(e) => setUpazila(e.target.value)} placeholder="e.g. Naogaon Sadar / Sreepur" className={INPUT_CLS} />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[var(--muted)] mb-1">Password</label>
                      <div className="relative">
                        <input required minLength={8} type={showRegPw ? 'text' : 'password'} value={regPw} onChange={(e) => setRegPw(e.target.value)} placeholder="Min 8 chars" className={`${INPUT_CLS} pr-9`} />
                        <button type="button" onClick={() => setShowRegPw((v) => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)]">
                          {showRegPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[var(--muted)] mb-1">Confirm Password</label>
                      <input required minLength={8} type={showRegPw ? 'text' : 'password'} value={regPw2} onChange={(e) => setRegPw2(e.target.value)} placeholder="Re-enter" className={INPUT_CLS} />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 rounded-xl text-sm font-extrabold text-white accent-gradient hover:brightness-110 transition inline-flex items-center justify-center gap-2"
                  >
                    {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                    {busy ? 'Creating...' : 'Create account & Send Request'}
                  </button>
                  <p className="text-center text-xs text-[var(--muted)]">
                    Already have an account?{' '}
                    <button type="button" onClick={() => setView('login')} className="font-extrabold text-[var(--primary)] hover:underline">Sign in</button>
                  </p>
                </form>
              )}

              {view === 'forgot' && (
                <form onSubmit={handleForgot} className="space-y-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">Reset your password</h2>
                    <p className="text-sm text-[var(--muted)] mt-1">Enter your registered email to receive a reset token.</p>
                  </div>
                  <input required type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} placeholder="you@seu.edu.bd" className={INPUT_CLS} />
                  <button type="submit" disabled={busy} className="w-full py-2.5 rounded-xl text-sm font-extrabold text-white accent-gradient">
                    {busy ? 'Sending...' : 'Send reset link'}
                  </button>
                  {demoToken && (
                    <div className="rounded-xl bg-[var(--warn-soft)] text-[var(--warn)] p-3 text-xs space-y-2">
                      <p className="font-bold">Demo Reset Token:</p>
                      <code className="block font-extrabold">{demoToken}</code>
                      <button type="button" onClick={() => { setResetToken(demoToken); setView('reset'); }} className="font-extrabold underline">
                        Use token to reset →
                      </button>
                    </div>
                  )}
                  <div className="flex justify-between text-xs font-bold text-[var(--primary)]">
                    <button type="button" onClick={() => setView('login')}>← Back to sign in</button>
                    <button type="button" onClick={() => setView('reset')}>Have a token?</button>
                  </div>
                </form>
              )}

              {view === 'reset' && (
                <form onSubmit={handleReset} className="space-y-4">
                  <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">Set a new password</h2>
                  <input required value={resetToken} onChange={(e) => setResetToken(e.target.value)} placeholder="Paste reset token" className={INPUT_CLS} />
                  <input required minLength={8} type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (min 8 characters)" className={INPUT_CLS} />
                  <button type="submit" disabled={busy} className="w-full py-2.5 rounded-xl text-sm font-extrabold text-white accent-gradient">
                    {busy ? 'Updating...' : 'Update password'}
                  </button>
                  <button type="button" onClick={() => setView('login')} className="text-xs font-bold text-[var(--primary)]">← Back to sign in</button>
                </form>
              )}
            </section>
          </div>

          {/* Interactive Demo Role Switch (in-memory sandbox — resets cleanly on refresh/logout!) */}
          {isDemoAllowed() && (
            <section className="glass-card rounded-2xl p-4 border-dashed">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <strong className="text-xs font-extrabold text-[var(--ink)]">Interactive Demo · Quick Role Switch</strong>
                <span className="rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold bg-[var(--warn-soft)] text-[var(--warn)]">
                  Resets on Refresh / Logout
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.key}
                    type="button"
                    onClick={() => pickDemo(acc.key, acc.label)}
                    className="text-left rounded-xl p-2.5 bg-[var(--surface-alt)] border border-[var(--line)] hover:border-[var(--primary)] hover:bg-[var(--primary-soft)] transition"
                  >
                    <div className="text-xs font-extrabold text-[var(--ink)] truncate">{acc.label}</div>
                    <div className="text-[10.5px] text-[var(--muted)] truncate mt-0.5">{acc.subtitle}</div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
