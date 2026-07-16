import { useSearchParams } from 'react-router-dom';
import { useAdminUsers } from '@hooks/useAdminUsers';
import { useDebouncedValue } from '@hooks/useDebouncedValue';
import FormInput from '@components/ui/FormInput';
import Skeleton from '@components/ui/Skeleton';
import EmptyState from '@components/ui/EmptyState';
import Pagination from '@components/ui/Pagination';

const ROLE_STYLES = {
  admin: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
  customer: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
};

const AdminUsersPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('search') || '';
  const role = searchParams.get('role') || '';
  const page = Number(searchParams.get('page')) || 1;

  const debouncedSearch = useDebouncedValue(search, 400);
  const { data, isLoading, isError } = useAdminUsers({ search: debouncedSearch, role, page, limit: 10 });

  const updateParams = (next) => {
    const params = new URLSearchParams();
    if (next.search) params.set('search', next.search);
    if (next.role) params.set('role', next.role);
    setSearchParams(params);
  };

  const setPage = (nextPage) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', String(nextPage));
    setSearchParams(params);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Users</h1>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        All registered accounts. Read-only for now — role changes aren&apos;t supported yet.
      </p>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
        <div className="flex-1">
          <FormInput
            id="user-search"
            type="text"
            label="Search"
            placeholder="Name or email"
            value={search}
            onChange={(e) => updateParams({ search: e.target.value, role })}
          />
        </div>
        <div className="sm:w-48">
          <label htmlFor="role-filter" className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Role
          </label>
          <select
            id="role-filter"
            className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            value={role}
            onChange={(e) => updateParams({ search, role: e.target.value })}
          >
            <option value="">All roles</option>
            <option value="admin">Admin</option>
            <option value="customer">Customer</option>
          </select>
        </div>
      </div>

      <div className="mt-6">
        {isLoading && (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        )}

        {isError && (
          <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
            Couldn&apos;t load users right now. Please try refreshing the page.
          </p>
        )}

        {!isLoading && !isError && data.users.length === 0 && <EmptyState title="No users match these filters" />}

        {!isLoading && !isError && data.users.length > 0 && (
          <>
            <div className="overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
              <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                <thead className="bg-gray-50 dark:bg-gray-800/60">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-500 dark:text-gray-400">Name</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500 dark:text-gray-400">Email</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500 dark:text-gray-400">Role</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500 dark:text-gray-400">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {data.users.map((user) => (
                    <tr key={user.id}>
                      <td className="px-4 py-3 text-gray-900 dark:text-gray-100">{user.name}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{user.email}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${ROLE_STYLES[user.role] || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'}`}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4">
              <Pagination meta={data.meta} onPageChange={setPage} />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AdminUsersPage;
