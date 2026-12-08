import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Globe,
  LogOut,
  LayoutDashboard,
  Home,
  PlusCircle,
  ClipboardList,
  MapPin,
  User,
} from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const { lang, toggleLanguage, t } = useLanguage();
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'official'
      ? '/official'
      : '/citizen';

  const navItems = [
    { to: '/', label: t.nav.home, end: true },
    { to: '/leaderboard', label: t.nav.leaderboard },
    { to: '/map', label: t.nav.map },
    { to: '/about', label: t.nav.about },
  ];

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 focus:outline-none">
            <Logo className="h-9 w-9" />
            <div className="leading-tight">
              <span className="block text-base font-extrabold tracking-tight text-slate-900">
                {t.brand}
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-slate-500">
                {t.tagline}
              </span>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-50 text-brand-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label="Toggle language between English and Kannada"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Globe className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              {lang === 'en' ? 'ಕನ್ನಡ' : 'English'}
            </button>

            {isAuthenticated ? (
              <>
                <Link to={dashboardPath}>
                  <Button variant="primary" size="sm">
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    {t.nav.dashboard}
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  {t.nav.logout}
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    {t.nav.login}
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    {t.nav.register}
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label="Toggle language"
              className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700"
            >
              {lang === 'en' ? 'ಕನ್ನಡ' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-brand-50 text-brand-700 font-semibold' : 'text-slate-700'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              {isAuthenticated ? (
                <>
                  <Link to={dashboardPath} onClick={() => setMobileOpen(false)}>
                    <Button variant="primary" className="w-full">
                      {t.nav.dashboard}
                    </Button>
                  </Link>
                  <Button variant="secondary" onClick={handleLogout} className="w-full">
                    {t.nav.logout}
                  </Button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="secondary" className="w-full">
                      {t.nav.login}
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    <Button variant="primary" className="w-full">
                      {t.nav.register}
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className={`flex-1 ${user?.role === 'citizen' ? 'pb-20 md:pb-0' : ''}`}>
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white py-8 text-sm text-slate-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Logo className="h-6 w-6" />
            <span className="font-semibold text-slate-800">FootpathScore Bengaluru</span>
            <span>· Open Civic Walkability Index</span>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <Link to="/about" className="hover:text-brand-700">
              Scoring Formula
            </Link>
            <Link to="/leaderboard" className="hover:text-brand-700">
              BBMP Ward Rankings
            </Link>
            <Link to="/map" className="hover:text-brand-700">
              Live Map
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile bottom bar when logged in as citizen */}
      {user?.role === 'citizen' && (
        <nav
          aria-label="Citizen quick navigation"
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
