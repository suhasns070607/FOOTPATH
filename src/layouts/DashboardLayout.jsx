import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  User,
  MapPin,
  Trophy,
  Wrench,
  BarChart3,
  Building2,
  Users,
  FileWarning,
  History,
  Menu,
  X,
  LogOut,
  Globe,
  Home,
} from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const ROLE_LINKS = {
  citizen: [
    { to: '/citizen', labelKey: 'dashboard', icon: LayoutDashboard, end: true },
    { to: '/citizen/report', labelKey: 'reportIssue', icon: PlusCircle },
    { to: '/citizen/reports', labelKey: 'myReports', icon: ClipboardList },
    { to: '/citizen/profile', labelKey: 'profile', icon: User },
    { to: '/map', labelKey: 'map', icon: MapPin, divider: true },
    { to: '/leaderboard', labelKey: 'leaderboard', icon: Trophy },
  ],
  official: [
    { to: '/official', labelKey: 'dashboard', icon: LayoutDashboard, end: true },
    { to: '/official/issues', labelKey: 'assignedIssues', icon: Wrench },
    { to: '/map', labelKey: 'map', icon: MapPin, divider: true },
    { to: '/leaderboard', labelKey: 'leaderboard', icon: Trophy },
  ],
  admin: [
    { to: '/admin', labelKey: 'analytics', icon: BarChart3, end: true },
    { to: '/admin/wards', labelKey: 'wards', icon: Building2 },
    { to: '/admin/users', labelKey: 'users', icon: Users },
    { to: '/admin/issues', labelKey: 'allIssues', icon: FileWarning },
    { to: '/admin/audit-logs', labelKey: 'auditLog', icon: History },
    { to: '/leaderboard', labelKey: 'leaderboard', icon: Trophy, divider: true },
    { to: '/map', labelKey: 'map', icon: MapPin },
  ],
};

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { lang, toggleLanguage, t } = useLanguage();
  const navigate = useNavigate();

  const links = ROLE_LINKS[user?.role] || ROLE_LINKS.citizen;

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const SidebarContent = ({ onNavigate }) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2.5 px-5 border-b border-slate-200">
        <Link to="/" className="flex items-center gap-2.5" onClick={onNavigate}>
          <Logo className="h-8 w-8" />
          <div className="leading-tight">
            <span className="block text-sm font-extrabold text-slate-900">{t.brand}</span>
            <span className="block text-[11px] font-medium capitalize text-brand-700">
              {user?.role} Portal
            </span>
          </div>
        </Link>
      </div>

      <nav aria-label="Sidebar navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {links.map((item) => {
          const Icon = item.icon;
          const label = t.nav[item.labelKey] || item.labelKey;
          return (
            <div key={item.to}>
              {item.divider && <div className="my-3 border-t border-slate-200" />}
              <NavLink
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-50 text-brand-800 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-800">
            {user?.name?.charAt(0) || 'U'}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          {t.nav.logout}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white z-30">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative flex w-64 max-w-xs flex-col bg-white shadow-xl">
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-3 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setSidebarOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="lg:hidden flex items-center gap-2">
              <Logo className="h-7 w-7" />
              <span className="text-sm font-bold text-slate-900">{t.brand}</span>
            </Link>
            <span className="hidden sm:inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
              {user?.role} workspace
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Globe className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              {lang === 'en' ? 'ಕನ್ನಡ' : 'English'}
            </button>
            <Link
              to="/"
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Public Site
            </Link>
          </div>
        </header>

        <main
          className={`flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto ${
            user?.role === 'citizen' ? 'pb-24 lg:pb-8' : ''
          }`}
        >
          <Outlet />
        </main>
      </div>

      {/* Citizen Mobile Bottom Nav */}
      {user?.role === 'citizen' && (
        <nav
          aria-label="Citizen mobile bottom navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white grid grid-cols-5 h-16"
        >
          <NavLink
            to="/citizen"
            end
            className={({ isActive }) =>
              `flex flex-col items-center justify-center text-[11px] font-medium ${
                isActive ? 'text-brand-700 font-semibold' : 'text-slate-500'
              }`
            }
          >
            <Home className="h-5 w-5 mb-0.5" />
            Home
          </NavLink>
          <NavLink
            to="/citizen/report"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center text-[11px] font-medium ${
                isActive ? 'text-brand-700 font-semibold' : 'text-slate-500'
              }`
            }
          >
            <PlusCircle className="h-5 w-5 mb-0.5" />
            Report
          </NavLink>
          <NavLink
            to="/citizen/reports"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center text-[11px] font-medium ${
                isActive ? 'text-brand-700 font-semibold' : 'text-slate-500'
              }`
            }
          >
            <ClipboardList className="h-5 w-5 mb-0.5" />
            Reports
          </NavLink>
          <NavLink
            to="/map"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center text-[11px] font-medium ${
                isActive ? 'text-brand-700 font-semibold' : 'text-slate-500'
              }`
            }
          >
            <MapPin className="h-5 w-5 mb-0.5" />
            Map
          </NavLink>
          <NavLink
            to="/citizen/profile"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center text-[11px] font-medium ${
                isActive ? 'text-brand-700 font-semibold' : 'text-slate-500'
              }`
            }
          >
            <User className="h-5 w-5 mb-0.5" />
            Profile
          </NavLink>
        </nav>
      )}
    </div>
  );
}
