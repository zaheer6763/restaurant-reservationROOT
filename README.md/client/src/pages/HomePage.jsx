import { Link } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { ROLES } from '@utils/roles';
import Button from '@components/ui/Button';

const HomePage = () => {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="flex flex-col items-center py-12 text-center">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 sm:text-4xl">
        Book a table in seconds
      </h1>
      <p className="mt-3 max-w-lg text-gray-600 dark:text-gray-400">
        Pick a date, time, and party size — we&apos;ll automatically find and reserve the
        right table for you. Every reservation runs for 90 minutes.
      </p>

      <div className="mt-6 flex gap-3">
        {isAuthenticated ? (
          <Link to={user?.role === ROLES.ADMIN ? '/admin' : '/book'}>
            <Button>{user?.role === ROLES.ADMIN ? 'Go to dashboard' : 'Book a reservation'}</Button>
          </Link>
        ) : (
          <>
            <Link to="/register">
              <Button>Get started</Button>
            </Link>
            <Link to="/login">
              <Button variant="secondary">Log in</Button>
            </Link>
          </>
        )}
      </div>
    </div>
  );
};

export default HomePage;
