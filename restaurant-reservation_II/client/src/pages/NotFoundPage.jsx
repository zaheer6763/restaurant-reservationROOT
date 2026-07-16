import { Link } from 'react-router-dom';

const NotFoundPage = () => {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <h1 className="text-6xl font-bold text-primary-600">404</h1>
      <p className="mt-4 text-gray-600 dark:text-gray-400">Page not found.</p>
      <Link to="/" className="mt-6 text-primary-600 hover:underline dark:text-primary-400">
        Back to home
      </Link>
    </div>
  );
};

export default NotFoundPage;
