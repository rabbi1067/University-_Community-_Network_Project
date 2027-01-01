import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  DollarSign,
  Globe,
  GraduationCap,
  HeartPulse,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { StatusPill } from '../ui/UiPrimitives';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import { api, readCached } from '../../lib/api';
import { BLOOD_GROUPS } from '../../lib/config';
import { DIVISION_DISTRICTS, isDemoActive } from '../../lib/demo-data.js';
import { initials, normalizeBdPhone } from '../../lib/media';
import type { Association } from '../../lib/types';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
  show: boolean;
  end?: boolean;
}

export function DashboardLayout() {
  const { me, loading, associationId, setAssociationId, refreshMe, logout, hasPermission, hasRole } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [associations, setAssociations] = useState<Association[]>(() => readCached<Association[]>('/public/associations') || []);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [gateBusy, setGateBusy] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Onboarding gate fields (applies to ALL roles including Admin/Super Admin)
  const [gateName, setGateName] = useState('');
  const [gatePhone, setGatePhone] = useState('');
  const [gateDept, setGateDept] = useState('');
  const [gateDivision, setGateDivision] = useState('dhaka');
  const [gateDistrict, setGateDistrict] = useState(DIVISION_DISTRICTS.dhaka[0]);
  const [gateUpazila, setGateUpazila] = useState('');
  const [gateBlood, setGateBlood] = useState('');
  const [gateAddress, setGateAddress] = useState('');

  useEffect(() => {
    if (!me && !loading) {
      refreshMe().then((res) => {
        if (!res) navigate('/login', { replace: true });
      });
    }
  }, [me, loading, refreshMe, navigate]);

  useEffect(() => {
    api.get<Association[]>('/public/associations')
      .then((res) => setAssociations(Array.isArray(res) ? res : []))
      .catch(() => {});
  }, [me?.userId]);

  useEffect(() => {
    if (!me) return;
    setGateName(me.displayName || '');
    setGatePhone(me.phone || '');
    setGateDept(me.departmentName || '');
    setGateUpazila(me.homeUpazila || '');
    setGateBlood(me.bloodGroup || '');
    setGateAddress(me.presentAddress || '');
    const slug = (me.primaryAssociationName || 'dhaka').toLowerCase().split(/\s+/)[0];
    if (DIVISION_DISTRICTS[slug]) {
      setGateDivision(slug);
      setGateDistrict(me.homeDistrict || DIVISION_DISTRICTS[slug][0]);
    } else if (me.homeDistrict) {
      setGateDistrict(me.homeDistrict);
    }
  }, [me]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => { setSidebarOpen(false); setProfileMenuOpen(false); }, [location.pathname]);

  const isGlobal = hasRole('SUPER_ADMIN') || hasRole('CENTRAL_ADMIN');
  const canManageUsers = isGlobal || hasPermission('USER_MANAGE');
  const canVerify = isGlobal || hasPermission('VERIFICATION_DECIDE');
  const canMembers = isGlobal || hasPermission('MEMBERS_READ') || hasPermission('MEMBERS_DECIDE') || hasRole('ASSOCIATION_ADMIN');
  const canCommittee = isGlobal || hasPermission('COMMITTEE_MANAGE') || hasRole('ASSOCIATION_ADMIN');
  const canFinance = isGlobal || hasPermission('FINANCE_MANAGE') || hasPermission('FINANCE_APPROVE') || hasRole('TREASURER');
  const canAudit = isGlobal || hasPermission('AUDIT_READ');

  const navGroups: Array<{ title: string; items: NavItem[] }> = useMemo(() => [
    {
      title: 'Workspace',
      items: [
        { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300', show: true, end: true },
        { to: '/dashboard/associations', label: 'Associations', icon: Building2, tone: 'bg-teal-500/15 text-teal-700 dark:text-teal-300', show: true },
        { to: '/dashboard/activities', label: 'Activities', icon: CalendarDays, tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300', show: true },
        { to: '/dashboard/blog', label: 'Memories & Blog', icon: BookOpen, tone: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300', show: true },
        { to: '/dashboard/community', label: 'Community Feed', icon: Sparkles, tone: 'bg-violet-500/15 text-violet-700 dark:text-violet-300', show: true },
      ],
    },
    {
      title: 'Campus Services',
      items: [
        { to: '/dashboard/support', label: 'Blood & Support', icon: HeartPulse, tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300', show: true },
        { to: '/dashboard/services', label: 'Career & Services', icon: GraduationCap, tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300', show: true },
        { to: '/dashboard/alumni', label: 'Alumni Network', icon: Award, tone: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300', show: true },
        { to: '/dashboard/notices', label: 'Notices', icon: Bell, tone: 'bg-orange-500/15 text-orange-700 dark:text-orange-300', show: true },
      ],
    },
    {
      title: 'Governance',
      items: [
        { to: '/dashboard/members', label: 'Members', icon: Users, tone: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300', show: canMembers },
        { to: '/dashboard/committee', label: 'Committee', icon: UserCheck, tone: 'bg-teal-500/15 text-teal-700 dark:text-teal-300', show: canCommittee },
        { to: '/dashboard/verifications', label: 'Verifications', icon: ClipboardCheck, tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300', show: canVerify },
        { to: '/dashboard/users', label: 'User Management', icon: ShieldCheck, tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300', show: canManageUsers },
        { to: '/dashboard/finance', label: 'Finance Ledger', icon: DollarSign, tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300', show: canFinance },
        { to: '/dashboard/audit-logs', label: 'Audit Logs', icon: Activity, tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300', show: canAudit },
      ],
    },
  ], [canMembers, canCommittee, canVerify, canManageUsers, canFinance, canAudit]);

  const primaryRole = (me?.roles?.[0] || 'STUDENT').replaceAll('_', ' ');
  const assocLabel = me?.primaryAssociationName || (isGlobal ? 'University-wide' : 'Unassigned');

  // Mandatory 7-day profile completion applies to EVERY role (users & admins alike)
  const showProfileLock = Boolean(me && !me.demoMode && me.profileGateLocked && location.pathname !== '/dashboard/profile');
  const showProfileWarn = Boolean(me && !me.demoMode && me.profileIncomplete && !me.profileGateLocked);

  const handleCompleteGate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = gateName.trim() || me?.displayName || '';
    const cleanPhone = normalizeBdPhone(gatePhone);
    if (!cleanName) { showToast('Please enter your full name.', true); return; }
    if (!cleanPhone) { showToast('Enter a valid 11-digit BD phone number.', true); return; }
    if (!gateBlood) { showToast('Please select your blood group.', true); return; }
    if (gateAddress.trim().length < 6) { showToast('Please enter your present address.', true); return; }
    setGateBusy(true);
    try {
      await api.patch('/me/profile', {
        displayName: cleanName,
        phone: cleanPhone,
        departmentName: gateDept.trim() || undefined,
        batchLabel: me?.batchLabel || undefined,
        divisionSlug: gateDivision,
        district: gateDistrict,
        upazila: gateUpazila.trim() || undefined,
        bloodGroup: gateBlood,
        presentAddress: gateAddress.trim(),
      });
      await refreshMe();
      showToast('Profile completed! Full access unlocked.');
    } catch (err: any) {
      showToast(err?.message || 'Could not update profile.', true);
    } finally {
      setGateBusy(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast('Signed out successfully.');
    navigate('/login');
  };

  if (!me) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass-card rounded-2xl px-6 py-5 flex items-center gap-3 text-sm font-bold text-[var(--muted)]">
          <span className="w-4 h-4 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
          Loading workspace...
        </div>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3.5 py-4 border-b border-[var(--line)] overflow-hidden">
        <BrandLogo to="/" subtitle="Dashboard" compact />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[var(--muted)] hover:bg-[var(--surface-alt)]"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Top sidebar profile card — single clean entry point to My Profile */}
      <div className="p-3 border-b border-[var(--line)]">
        <button
          type="button"
          onClick={() => navigate('/dashboard/profile')}
          className="w-full flex items-center gap-3 rounded-2xl p-2.5 bg-gradient-to-br from-emerald-500/[0.12] via-[var(--surface)] to-teal-500/[0.08] border border-emerald-600/20 dark:border-emerald-400/20 hover:border-emerald-500/45 transition text-left shadow-sm"
        >
          {me.avatarUrl ? (
            <img src={me.avatarUrl} alt={me.displayName} className="w-10 h-10 rounded-full object-cover shrink-0 border border-emerald-400/40" />
          ) : (
            <div className="w-10 h-10 rounded-full accent-gradient text-white grid place-items-center text-sm font-extrabold shrink-0 shadow-md shadow-emerald-900/25">
              {initials(me.displayName)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-[var(--ink)] truncate">{me.displayName}</p>
            <p className="text-[11px] text-[var(--muted)] truncate">{me.email}</p>
            <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-700 text-white dark:bg-emerald-500/20 dark:text-emerald-300">
              {primaryRole}
            </span>
          </div>
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-4">
        {navGroups.map((group) => {
          const visible = group.items.filter((i) => i.show);
          if (!visible.length) return null;
          return (
            <div key={group.title}>
              <p className="px-2.5 mb-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[var(--muted)]">
                {group.title}
              </p>
              <div className="space-y-1">
                {visible.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-bold transition-all ${
                          isActive
                            ? 'accent-gradient text-white shadow-md shadow-emerald-900/25'
                            : 'text-[var(--ink)]/85 hover:text-[var(--ink)] hover:bg-[var(--surface-alt)]/80'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            className={`w-7 h-7 rounded-lg grid place-items-center shrink-0 transition ${
                              isActive ? 'bg-white/20 text-white' : item.tone
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                          <span className="truncate">{item.label}</span>
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[var(--line)] space-y-2">
        <Link
          to="/"
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)] transition"
        >
          <Globe className="w-4 h-4" /> Public Portal
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[var(--danger)] hover:bg-[var(--danger-soft)] transition"
        >
          <LogOut className="w-4 h-4" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col sticky top-0 h-screen sidebar-surface z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full glass-card bg-[var(--surface-solid)] rounded-none z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky topbar */}
        <header className="sticky top-0 z-20 glass-card border-x-0 border-t-0 rounded-none px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-xl border border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface-alt)]"
            >
              <Menu className="w-4 h-4" />
            </button>

            {isDemoActive() && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-500/15 text-amber-400 border border-amber-500/30 whitespace-nowrap">
                Demo Sandbox · Resets on Refresh
              </span>
            )}

            <select
              value={associationId}
              onChange={(e) => setAssociationId(e.target.value)}
              aria-label="Association Scope"
              className="max-w-[200px] sm:max-w-[240px] rounded-xl px-3 py-1.5 text-xs font-bold bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              {isGlobal && <option value="ALL">All 8 Divisions</option>}
              {(isGlobal ? associations : (me.scopedAssociations || associations.filter((a) => a.id === me.primaryAssociationId))).map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
              {!isGlobal && !me.scopedAssociations?.length && !me.primaryAssociationId && (
                <option value="ALL">{assocLabel}</option>
              )}
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="w-9 h-9 rounded-xl border border-[var(--line)] grid place-items-center text-[var(--ink)] hover:bg-[var(--surface-alt)] transition"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Profile Dropdown Menu */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-xl pl-1.5 pr-2.5 py-1 border border-[var(--line)] hover:border-emerald-500/40 bg-[var(--surface-alt)] transition"
              >
                {me.avatarUrl ? (
                  <img src={me.avatarUrl} alt={me.displayName} className="w-7 h-7 rounded-full object-cover" />
                ) : (
                  <span className="w-7 h-7 rounded-full accent-gradient text-white text-xs font-extrabold grid place-items-center">
                    {initials(me.displayName)}
                  </span>
                )}
                <span className="hidden md:block text-xs font-bold text-[var(--ink)] max-w-[120px] truncate">{me.displayName}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--muted)]" />
              </button>

              {profileMenuOpen && (
                <div role="menu" aria-label="Profile menu" className="animate-modal absolute right-0 mt-2 w-64 glass-card bg-[var(--surface-solid)] rounded-2xl p-2 z-50">
                  <div className="px-3 py-2.5 border-b border-[var(--line)] mb-1">
                    <p className="text-sm font-extrabold text-[var(--ink)] truncate">{me.displayName}</p>
                    <p className="text-xs text-[var(--muted)] truncate">{me.email}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <StatusPill status="ACTIVE" label={primaryRole} />
                      <StatusPill status="INFO" label={assocLabel} />
                    </div>
                  </div>
                  <Link
                    role="menuitem"
                    to="/dashboard/profile"
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-bold text-[var(--ink)] hover:bg-[var(--surface-alt)] transition"
                  >
                    <UserCircle2 className="w-4 h-4 text-[var(--muted)]" /> My Profile
                  </Link>
                  <Link
                    role="menuitem"
                    to="/dashboard/notices"
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-bold text-[var(--ink)] hover:bg-[var(--surface-alt)] transition"
                  >
                    <Bell className="w-4 h-4 text-[var(--muted)]" /> Notices
                  </Link>
                  <button
                    role="menuitem"
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-bold text-[var(--danger)] hover:bg-[var(--danger-soft)] transition mt-1"
                  >
                    <LogOut className="w-4 h-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Soft reminder banner before 7-day lock */}
        {showProfileWarn && (
          <div className="mx-4 sm:mx-6 mt-4 rounded-2xl px-4 py-3 bg-[var(--warn-soft)] border border-amber-500/30 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2.5 font-bold text-[var(--warn)]">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                Please add your Blood Group & Present Address ({me.profileDaysRemaining ?? 5} days remaining before required lock).
              </span>
            </div>
            <Link
              to="/dashboard/profile"
              className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-amber-500 text-slate-950 hover:brightness-110 transition"
            >
              Complete Profile
            </Link>
          </div>
        )}

        <main className="flex-1 py-4 sm:py-5 px-3 sm:px-5 lg:px-6 pb-24 lg:pb-8 w-full min-h-[calc(100vh-4rem)]">
          <div key={location.pathname} className="page-enter">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile app-like bottom navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 glass-card border-x-0 border-b-0 rounded-none px-2 py-2 flex items-center justify-around">
        {[
          { to: '/dashboard', label: 'Home', icon: Home, end: true },
          { to: '/dashboard/activities', label: 'Events', icon: CalendarDays },
          { to: '/dashboard/blog', label: 'Blog', icon: BookOpen },
          { to: '/dashboard/support', label: 'Blood', icon: HeartPulse },
          { to: '/dashboard/profile', label: 'Profile', icon: UserCircle2 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-extrabold transition ${
                  isActive ? 'text-[var(--primary)] bg-[var(--primary-soft)]' : 'text-[var(--muted)]'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      {/* 7-day mandatory onboarding gate */}
      {showProfileLock && (
        <div className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="animate-modal glass-card bg-[var(--surface-solid)] w-full max-w-lg rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-[var(--warn-soft)] text-[var(--warn)] grid place-items-center">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[var(--ink)]">Complete Your Profile</h2>
                <p className="text-xs text-[var(--muted)]">Required for emergency blood coordination & association verification.</p>
              </div>
            </div>
            <form onSubmit={handleCompleteGate} className="space-y-3 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[var(--muted)] mb-1">Full Name *</label>
                  <input
                    required
                    value={gateName}
                    onChange={(e) => setGateName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--muted)] mb-1">Department</label>
                  <input
                    value={gateDept}
                    onChange={(e) => setGateDept(e.target.value)}
                    placeholder="e.g. CSE, BBA, EEE"
                    className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[var(--muted)] mb-1">Phone (BD) *</label>
                  <input
                    required
                    value={gatePhone}
                    onChange={(e) => setGatePhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--muted)] mb-1">Blood Group *</label>
                  <select
                    required
                    value={gateBlood}
                    onChange={(e) => setGateBlood(e.target.value)}
                    className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
                  >
                    <option value="">Select blood group</option>
                    {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[var(--muted)] mb-1">Home Division *</label>
                  <select
                    value={gateDivision}
                    onChange={(e) => {
                      const d = e.target.value;
                      setGateDivision(d);
                      setGateDistrict(DIVISION_DISTRICTS[d]?.[0] || '');
                    }}
                    className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
                  >
                    {Object.keys(DIVISION_DISTRICTS).map((d) => (
                      <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--muted)] mb-1">Home District *</label>
                  <select
                    value={gateDistrict}
                    onChange={(e) => setGateDistrict(e.target.value)}
                    className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
                  >
                    {(DIVISION_DISTRICTS[gateDivision] || []).map((dist) => (
                      <option key={dist} value={dist}>{dist}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--muted)] mb-1">Upazila / Thana</label>
                  <input
                    value={gateUpazila}
                    onChange={(e) => setGateUpazila(e.target.value)}
                    placeholder="e.g. Savar"
                    className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--muted)] mb-1">Present Address *</label>
                <textarea
                  required
                  rows={2}
                  value={gateAddress}
                  onChange={(e) => setGateAddress(e.target.value)}
                  placeholder="House, road, area in Dhaka..."
                  className="w-full rounded-xl px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)]"
                />
              </div>
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs font-bold text-[var(--muted)] hover:text-[var(--danger)] transition"
                >
                  Sign out
                </button>
                <button
                  type="submit"
                  disabled={gateBusy}
                  className="px-5 py-2.5 rounded-xl text-sm font-extrabold text-white accent-gradient hover:brightness-110 disabled:opacity-50 transition"
                >
                  {gateBusy ? 'Saving...' : 'Save & Continue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
