import ProtectedRoute from './ProtectedRoute';
import { ROLES } from '@utils/roles';

/**
 * Restricts nested routes to authenticated users with the CUSTOMER role.
 */
const CustomerRoute = () => <ProtectedRoute allowedRoles={[ROLES.CUSTOMER]} />;

export default CustomerRoute;
