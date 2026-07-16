import { Link } from 'react-router-dom';

const StatCard = ({ label, count, linkTo, linkLabel = 'View all' }) => (
  <div className="rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</h3>
    <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">{count}</p>
    {linkTo && (
      <Link
        to={linkTo}
        className="mt-3 inline-block text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
      >
        {linkLabel} →
      </Link>
    )}
  </div>
);

export default StatCard;
