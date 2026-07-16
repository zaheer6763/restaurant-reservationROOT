import { createBrowserRouter, RouterProvider } from 'react-router-dom';

import PublicLayout from '@layouts/PublicLayout';
import DashboardLayout from '@layouts/DashboardLayout';
import ProtectedRoute from './ProtectedRoute';
import AdminRoute from './AdminRoute';
import CustomerRoute from './CustomerRoute';

import HomePage from '@pages/HomePage';
import NotFoundPage from '@pages/NotFoundPage';
import LoginPage from '@pages/auth/LoginPage';
import RegisterPage from '@pages/auth/RegisterPage';

import CustomerDashboardPage from '@pages/customer/DashboardPage';
import BookReservationPage from '@pages/customer/BookReservationPage';
import MyReservationsPage from '@pages/customer/MyReservationsPage';
import ProfilePage from '@pages/customer/ProfilePage';

import AdminDashboardPage from '@pages/admin/DashboardPage';
import AdminReservationsPage from '@pages/admin/ReservationsPage';
import AdminCalendarPage from '@pages/admin/CalendarPage';
import AdminAnalyticsPage from '@pages/admin/AnalyticsPage';
import AdminTablesPage from '@pages/admin/TablesPage';
import AdminUsersPage from '@pages/admin/UsersPage';

/**
 * Central route tree. Every page in the app is registered here so the
 * whole app's structure is visible at a glance — mirrors the backend's
 * `routes/index.js` aggregator pattern for consistency across stacks.
 */
const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      // { path: '/restaurants', element: <RestaurantsPage /> },
    ],
  },
  {
    // Any authenticated user (admin or customer)
    element: <ProtectedRoute />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          // Role-specific sub-trees — each guard redirects away if the
          // logged-in user's role doesn't match.
          {
            element: <AdminRoute />,
            children: [
              { path: '/admin', element: <AdminDashboardPage /> },
              { path: '/admin/reservations', element: <AdminReservationsPage /> },
              { path: '/admin/calendar', element: <AdminCalendarPage /> },
              { path: '/admin/analytics', element: <AdminAnalyticsPage /> },
              { path: '/admin/tables', element: <AdminTablesPage /> },
              { path: '/admin/users', element: <AdminUsersPage /> },
            ],
          },
          {
            element: <CustomerRoute />,
            children: [
              { path: '/dashboard', element: <CustomerDashboardPage /> },
              { path: '/book', element: <BookReservationPage /> },
              { path: '/reservations', element: <MyReservationsPage /> },
              { path: '/profile', element: <ProfilePage /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);

const AppRoutes = () => <RouterProvider router={router} />;

export default AppRoutes;
