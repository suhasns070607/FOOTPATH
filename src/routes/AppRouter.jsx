import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import ProtectedRoute from './ProtectedRoute';

const LandingPage = lazy(() => import('../pages/public/LandingPage'));
const LeaderboardPage = lazy(() => import('../pages/public/LeaderboardPage'));
const WardDetailPage = lazy(() => import('../pages/public/WardDetailPage'));
const IssueMapPage = lazy(() => import('../pages/public/IssueMapPage'));
const IssueDetailPage = lazy(() => import('../pages/public/IssueDetailPage'));
const LoginPage = lazy(() => import('../pages/public/LoginPage'));
const RegisterPage = lazy(() => import('../pages/public/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('../pages/public/ForgotPasswordPage'));
const AboutPage = lazy(() => import('../pages/public/AboutPage'));
const ForbiddenPage = lazy(() => import('../pages/public/ForbiddenPage'));
const NotFoundPage = lazy(() => import('../pages/public/NotFoundPage'));

const CitizenDashboard = lazy(() => import('../pages/citizen/CitizenDashboard'));
const ReportIssuePage = lazy(() => import('../pages/citizen/ReportIssuePage'));
const MyReportsPage = lazy(() => import('../pages/citizen/MyReportsPage'));
const ProfilePage = lazy(() => import('../pages/citizen/ProfilePage'));

const OfficialDashboard = lazy(() => import('../pages/official/OfficialDashboard'));
const AssignedIssuesPage = lazy(() => import('../pages/official/AssignedIssuesPage'));
const ResolveIssuePage = lazy(() => import('../pages/official/ResolveIssuePage'));

const AdminAnalyticsPage = lazy(() => import('../pages/admin/AdminAnalyticsPage'));
const ManageWardsPage = lazy(() => import('../pages/admin/ManageWardsPage'));
const ManageUsersPage = lazy(() => import('../pages/admin/ManageUsersPage'));
const AdminIssuesPage = lazy(() => import('../pages/admin/AdminIssuesPage'));
const AuditLogPage = lazy(() => import('../pages/admin/AuditLogPage'));

function RouteLoader() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="h-9 w-9 rounded-full border-4 border-brand-200 border-t-brand-600 animate-spin" />
    </div>
  );
}

export default function AppRouter() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/wards/:wardId" element={<WardDetailPage />} />
          <Route path="/map" element={<IssueMapPage />} />
          <Route path="/issues/:issueId" element={<IssueDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/403" element={<ForbiddenPage />} />
        </Route>

        {/* Citizen Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={['citizen']} />}>
          <Route path="/citizen" element={<DashboardLayout />}>
            <Route index element={<CitizenDashboard />} />
            <Route path="report" element={<ReportIssuePage />} />
            <Route path="reports" element={<MyReportsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* Official Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={['official']} />}>
          <Route path="/official" element={<DashboardLayout />}>
            <Route index element={<OfficialDashboard />} />
            <Route path="issues" element={<AssignedIssuesPage />} />
            <Route path="issues/:issueId" element={<ResolveIssuePage />} />
          </Route>
        </Route>

        {/* Admin Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<DashboardLayout />}>
            <Route index element={<AdminAnalyticsPage />} />
            <Route path="wards" element={<ManageWardsPage />} />
            <Route path="users" element={<ManageUsersPage />} />
            <Route path="issues" element={<AdminIssuesPage />} />
            <Route path="audit-logs" element={<AuditLogPage />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
