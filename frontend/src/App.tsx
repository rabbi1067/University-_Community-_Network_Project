import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { LoginPage } from './pages/LoginPage';
import { DashboardLayout } from './components/layout/DashboardLayout';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);
  return null;
}

// Lazy-load dashboard modules so public pages stay ultra-fast
const OverviewPage = lazy(() => import('./pages/dashboard/OverviewPage').then((m) => ({ default: m.OverviewPage })));
const AssociationsPage = lazy(() => import('./pages/dashboard/AssociationsPage').then((m) => ({ default: m.AssociationsPage })));
const ActivitiesPage = lazy(() => import('./pages/dashboard/ActivitiesPage').then((m) => ({ default: m.ActivitiesPage })));
const BlogPage = lazy(() => import('./pages/dashboard/BlogPage').then((m) => ({ default: m.BlogPage })));
const CommunityPage = lazy(() => import('./pages/dashboard/CommunityPage').then((m) => ({ default: m.CommunityPage })));
const SupportPage = lazy(() => import('./pages/dashboard/SupportPage').then((m) => ({ default: m.SupportPage })));
const ServicesPage = lazy(() => import('./pages/dashboard/ServicesPage').then((m) => ({ default: m.ServicesPage })));
const AlumniPage = lazy(() => import('./pages/dashboard/AlumniPage').then((m) => ({ default: m.AlumniPage })));
const NoticesPage = lazy(() => import('./pages/dashboard/NoticesPage').then((m) => ({ default: m.NoticesPage })));
const ProfilePage = lazy(() => import('./pages/dashboard/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const MembersPage = lazy(() => import('./pages/dashboard/MembersPage').then((m) => ({ default: m.MembersPage })));
const CommitteePage = lazy(() => import('./pages/dashboard/CommitteePage').then((m) => ({ default: m.CommitteePage })));
const VerificationsPage = lazy(() => import('./pages/dashboard/VerificationsPage').then((m) => ({ default: m.VerificationsPage })));
const UsersPage = lazy(() => import('./pages/dashboard/UsersPage').then((m) => ({ default: m.UsersPage })));
const FinancePage = lazy(() => import('./pages/dashboard/FinancePage').then((m) => ({ default: m.FinancePage })));
const AuditLogsPage = lazy(() => import('./pages/dashboard/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage })));

function PageLoader() {
  return (
    <div className="py-20 flex items-center justify-center">
      <div className="glass-card rounded-2xl px-5 py-3 flex items-center gap-2.5 text-xs font-bold text-[var(--muted)]">
        <span className="w-3.5 h-3.5 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
        Loading module...
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/index.html" element={<Navigate to="/" replace />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/explore.html" element={<Navigate to="/explore" replace />} />
          <Route path="/explore/:slug" element={<ExplorePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/login.html" element={<Navigate to="/login" replace />} />
          <Route path="/dashboard.html" element={<Navigate to="/dashboard" replace />} />

          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="associations" element={<AssociationsPage />} />
            <Route path="activities" element={<ActivitiesPage />} />
            <Route path="blog" element={<BlogPage />} />
            <Route path="community" element={<CommunityPage />} />
            <Route path="support" element={<SupportPage />} />
            <Route path="services" element={<ServicesPage />} />
            <Route path="alumni" element={<AlumniPage />} />
            <Route path="notices" element={<NoticesPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="members" element={<MembersPage />} />
            <Route path="committee" element={<CommitteePage />} />
            <Route path="verifications" element={<VerificationsPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="finance" element={<FinancePage />} />
            <Route path="audit-logs" element={<AuditLogsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
