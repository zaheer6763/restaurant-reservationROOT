import ProtectedRoute from './ProtectedRoute';
import { ROLES } from '@utils/roles';

/**
 * Restricts nested routes to authenticated users with the ADMIN role.
 * Thin wrapper around ProtectedRoute so route trees stay declarative:
 *   <Route element={<AdminRoute />}>...</Route>
 */
const AdminRoute = () => <ProtectedRoute allowedRoles={[ROLES.ADMIN]} />;

export default AdminRoute;
