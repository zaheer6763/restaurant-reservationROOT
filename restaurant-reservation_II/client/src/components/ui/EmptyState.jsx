import { Link } from 'react-router-dom';

/**
 * Reusable "nothing here yet" placeholder. Usage:
 *   <EmptyState title="No reservations yet" description="..." actionLabel="Book one" actionTo="/book" />
 */
const EmptyState = ({ title, description, actionLabel, actionTo }) => (
  <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 bg-white px-6 py-12 text-center dark:border-gray-700 dark:bg-gray-800">
    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
    {description && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{description}</p>}
    {actionLabel && actionTo && (
      <Link
        to={actionTo}
        className="mt-4 inline-flex items-center rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-700"
      >
        {actionLabel}
      </Link>
    )}
  </div>
);

export default EmptyState;
