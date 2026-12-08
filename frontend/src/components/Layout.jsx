import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { CalendarDays, LayoutDashboard, Plus, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { resolveAssetUrl } from '../api/axios.js';

export default function Layout() {
  const { organization, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-zinc-900 text-white'
        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
    }`;

  return (
    <div className="min-h-screen bg-stone-50 text-zinc-900">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link to="/dashboard" className="flex items-center gap-2 font-semibold tracking-tight text-zinc-900">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-700 text-xs font-bold text-white">
                EM
              </span>
              <span>EventMint</span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              <NavLink to="/dashboard" className={navLinkClass}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </NavLink>
              <NavLink to="/events/new" className={navLinkClass}>
                <CalendarDays className="h-4 w-4" />
                Create Event
              </NavLink>
            </nav>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              to="/events/new"
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800 transition-colors"
            >
              <Plus className="h-4 w-4" />
              New Event
            </Link>

            <div className="flex items-center gap-2.5 border-l border-zinc-200 pl-3">
              {organization?.logoUrl ? (
                <img
                  src={resolveAssetUrl(organization.logoUrl)}
                  alt={organization.name}
                  className="h-7 w-7 rounded-full border border-zinc-200 object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-200 text-xs font-semibold text-zinc-700">
                  {organization?.name?.charAt(0)?.toUpperCase() || 'O'}
                </div>
              )}
              <span className="max-w-[160px] truncate text-sm font-medium text-zinc-700">
                {organization?.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-md p-1.5 text-zinc-600 hover:bg-zinc-100 md:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-zinc-200 bg-white px-4 py-3 md:hidden">
            <div className="mb-3 flex items-center gap-2.5 pb-2 border-b border-zinc-100">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-200 text-xs font-semibold text-zinc-700">
                {organization?.name?.charAt(0)?.toUpperCase() || 'O'}
              </div>
              <span className="text-sm font-medium text-zinc-800">{organization?.name}</span>
            </div>
            <nav className="flex flex-col gap-1">
              <NavLink
                to="/dashboard"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </NavLink>
              <NavLink
                to="/events/new"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <CalendarDays className="h-4 w-4" />
                Create Event
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-1 flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </nav>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
