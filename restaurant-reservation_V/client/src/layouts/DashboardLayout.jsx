import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '@hooks/useAuth';
import { ROLES } from '@utils/roles';
import { cn } from '@utils/cn';
import Button from '@components/ui/Button';
import DarkModeToggle from '@components/ui/DarkModeToggle';

const CUSTOMER_NAV_LINKS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/book', label: 'Book Reservation' },
  { to: '/reservations', label: 'My Reservations' },
  { to: '/profile', label: 'Profile' },
];

const ADMIN_NAV_LINKS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/reservations', label: 'Reservations' },
  { to: '/admin/calendar', label: 'Calendar' },
  { to: '/admin/analytics', label: 'Analytics' },
  { to: '/admin/tables', label: 'Tables' },
  { to: '/admin/users', label: 'Users' },
];

const navLinkClasses = ({ isActive }) =>
  cn(
    'rounded-md px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
      : 'text-gray-700 hover:bg-gray-50 hover:text-primary-600 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-primary-400'
  );

/**
 * Layout wrapper for authenticated dashboard views. Fixed sidebar on
 * desktop; on mobile, a hamburger button opens a proper slide-in
 * drawer (not just a horizontally-scrolling top bar) — same nav
 * links either way, no separate mobile page tree to maintain.
 */
const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navLinks = user?.role === ROLES.ADMIN ? ADMIN_NAV_LINKS : CUSTOMER_NAV_LINKS;

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/');
  };

  const SidebarContent = ({ onNavigate }) => (
    <>
      <div>
        <Link to="/" className="text-lg font-semibold text-primary-600">
          Restaurant Reservation
        </Link>
        <nav className="mt-6 flex flex-col gap-1">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={navLinkClasses}
              onClick={onNavigate}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="border-t border-gray-200 pt-4 dark:border-gray-800">
        <p className="truncate text-xs text-gray-500 dark:text-gray-400">{user?.email}</p>
        <div className="mt-2 flex items-center gap-2">
          <Button variant="secondary" onClick={handleLogout} className="flex-1">
            Log out
          </Button>
          <DarkModeToggle />
        </div>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen flex-col sm:flex-row">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 flex-col justify-between border-r border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:flex">
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <header className="flex items-center justify-between border-b border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          className="rounded-md p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
          </svg>
        </button>
        <Link to="/" className="text-base font-semibold text-primary-600">
          Restaurant Reservation
        </Link>
        <DarkModeToggle />
      </header>

      {/* Mobile slide-in drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex sm:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative flex w-72 flex-col justify-between bg-white p-4 shadow-xl dark:bg-gray-900">
            <SidebarContent onNavigate={() => setDrawerOpen(false)} />
          </aside>
        </div>
      )}

      <main className="flex-1 p-4 sm:p-8">
        <Outlet />
      </main>
    </div>
  );
};

export default DashboardLayout;
