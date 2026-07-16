import { Link, Outlet, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '@hooks/useAuth';
import { ROLES } from '@utils/roles';
import Button from '@components/ui/Button';
import DarkModeToggle from '@components/ui/DarkModeToggle';

/**
 * Layout wrapper for public-facing pages (home, login, register,
 * browse restaurants). Header adapts based on auth state.
 */
const PublicLayout = () => {
  const { isAuthenticated, isLoading, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link to="/" className="text-lg font-semibold text-primary-600">
            Restaurant Reservation
          </Link>

          <nav className="flex items-center gap-4 text-sm">
            {!isLoading && isAuthenticated && (
              <>
                <Link
                  to={user?.role === ROLES.ADMIN ? '/admin' : '/dashboard'}
                  className="text-gray-700 hover:text-primary-600 dark:text-gray-300"
                >
                  Dashboard
                </Link>
                <span className="hidden text-gray-500 dark:text-gray-400 sm:inline">
                  Hi, {user?.name}
                </span>
                <Button variant="secondary" onClick={handleLogout}>
                  Log out
                </Button>
              </>
            )}

            {!isLoading && !isAuthenticated && (
              <>
                <Link to="/login" className="text-gray-700 hover:text-primary-600 dark:text-gray-300">
                  Log in
                </Link>
                <Link to="/register">
                  <Button variant="primary">Sign up</Button>
                </Link>
              </>
            )}

            <DarkModeToggle />
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-gray-200 py-6 text-center text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
        © {new Date().getFullYear()} Restaurant Reservation System
      </footer>
    </div>
  );
};

export default PublicLayout;
