import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';

/**
 * Wraps routes that require authentication. Redirects to /login if
 * no user is present. Role-based restriction can be layered on top
 * via an `allowedRoles` prop (see AdminRoute / CustomerRoute).
 *
 * Waits for the initial session check (AuthContext's GET /me on
 * mount) to finish before deciding to redirect — otherwise a logged-in
 * user with a valid cookie would get bounced to /login for a split
 * second on every page refresh, before their session loads.
 */
const ProtectedRoute = ({ allowedRoles }) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-500">Loading…</div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
