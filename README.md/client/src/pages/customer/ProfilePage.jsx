import { useAuth } from '@hooks/useAuth';

const ProfilePage = () => {
  const { user } = useAuth();

  return (
    <div className="max-w-md">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Profile</h1>

      <div className="mt-6 flex flex-col gap-4 rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Name</p>
          <p className="mt-1 text-gray-900 dark:text-gray-100">{user?.name}</p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Email</p>
          <p className="mt-1 text-gray-900 dark:text-gray-100">{user?.email}</p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Role</p>
          <p className="mt-1 capitalize text-gray-900 dark:text-gray-100">{user?.role}</p>
        </div>
        {user?.createdAt && (
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Member since
            </p>
            <p className="mt-1 text-gray-900 dark:text-gray-100">
              {new Date(user.createdAt).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>
        )}
      </div>

      <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
        Profile editing isn&apos;t available yet — reach out if you need something updated.
      </p>
    </div>
  );
};

export default ProfilePage;
