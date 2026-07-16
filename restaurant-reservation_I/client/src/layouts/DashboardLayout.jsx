import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '@hooks/useAuth';
import { ROLES } from '@utils/roles';
import { cn } from '@utils/cn';
import Button from '@components/ui/Button';

const CUSTOMER_NAV_LINKS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/book', label: 'Book Reservation' },
  { to: '/reservations', label: 'My Reservations' },
  { to: '/profile', label: 'Profile' },
];

const ADMIN_NAV_LINKS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/reservations', label: 'Reservations' },
  { to: '/admin/tables', label: 'Tables' },
  { to: '/admin/users', label: 'Users' },
];

const navLinkClasses = ({ isActive }) =>
  cn(
    'rounded-md px-3 py-2 text-sm font-medium transition-colors',
    isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-700 hover:bg-gray-50 hover:text-primary-600'
  );

/**
 * Layout wrapper for authenticated dashboard views. Sidebar on desktop,
 * horizontal scrollable top bar on mobile — same nav links either way.
 */
const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navLinks = user?.role === ROLES.ADMIN ? ADMIN_NAV_LINKS : CUSTOMER_NAV_LINKS;

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col sm:flex-row">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 flex-col justify-between border-r border-gray-200 bg-white p-4 sm:flex">
        <div>
          <Link to="/" className="text-lg font-semibold text-primary-600">
            Restaurant Reservation
          </Link>
          <nav className="mt-6 flex flex-col gap-1">
            {navLinks.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClasses}>
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="border-t border-gray-200 pt-4">
          <p className="truncate text-xs text-gray-500">{user?.email}</p>
          <Button variant="secondary" onClick={handleLogout} className="mt-2 w-full">
            Log out
          </Button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="flex flex-col gap-3 border-b border-gray-200 bg-white p-4 sm:hidden">
        <div className="flex items-center justify-between">
          <Link to="/" className="text-base font-semibold text-primary-600">
            Restaurant Reservation
          </Link>
          <Button variant="secondary" onClick={handleLogout}>
            Log out
          </Button>
        </div>
        <nav className="flex gap-1 overflow-x-auto">
          {navLinks.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClasses}>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="flex-1 p-4 sm:p-8">
        <Outlet />
      </main>
    </div>
  );
};

export default DashboardLayout;
