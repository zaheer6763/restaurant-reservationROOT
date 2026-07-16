import { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

import { useAnalyticsOverview } from '@hooks/useAnalytics';
import Skeleton from '@components/ui/Skeleton';
import Button from '@components/ui/Button';
import { useTheme } from '@context/ThemeContext';

const DAY_OPTIONS = [7, 14, 30];

const OCCUPANCY_COLORS = ['#ea580c', '#e5e7eb']; // primary-600, gray-200
const OCCUPANCY_COLORS_DARK = ['#fb923c', '#374151']; // primary-400, gray-700

const AdminAnalyticsPage = () => {
  const [days, setDays] = useState(7);
  const { data, isLoading, isError } = useAnalyticsOverview(days);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const axisColor = isDark ? '#9ca3af' : '#6b7280';
  const gridColor = isDark ? '#374151' : '#e5e7eb';
  const tooltipStyle = isDark
    ? { backgroundColor: '#1f2937', border: '1px solid #374151', color: '#f3f4f6' }
    : { backgroundColor: '#ffffff', border: '1px solid #e5e7eb' };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Analytics</h1>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        Occupancy is a live snapshot of this exact moment; trends show booking volume over
        time.
      </p>

      {isLoading && (
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      )}

      {isError && (
        <p className="mt-6 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
          Couldn&apos;t load analytics right now. Please try refreshing the page.
        </p>
      )}

      {!isLoading && !isError && (
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Occupancy donut */}
          <div className="rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Current Occupancy
            </h2>
            <div className="relative mx-auto mt-2 h-56 w-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Occupied', value: data.occupiedTables },
                      { name: 'Available', value: Math.max(data.activeTables - data.occupiedTables, 0) },
                    ]}
                    dataKey="value"
                    innerRadius="70%"
                    outerRadius="100%"
                    startAngle={90}
                    endAngle={-270}
                  >
                    {(isDark ? OCCUPANCY_COLORS_DARK : OCCUPANCY_COLORS).map((color) => (
                      <Cell key={color} fill={color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                  {data.occupancyPercentage}%
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">occupied</span>
              </div>
            </div>
            <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
              {data.occupiedTables} of {data.activeTables} active tables occupied right now
            </p>
          </div>

          {/* Reservation trends */}
          <div className="rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Reservation Trends
              </h2>
              <div className="flex gap-1">
                {DAY_OPTIONS.map((option) => (
                  <Button
                    key={option}
                    type="button"
                    variant={days === option ? 'primary' : 'secondary'}
                    onClick={() => setDays(option)}
                    className="px-2 py-1 text-xs"
                  >
                    {option}d
                  </Button>
                ))}
              </div>
            </div>

            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.trends}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis
                    dataKey="date"
                    stroke={axisColor}
                    fontSize={12}
                    tickFormatter={(value) => value.slice(5)} // "MM-DD"
                  />
                  <YAxis stroke={axisColor} fontSize={12} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="#ea580c"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    name="Reservations"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Cancelled reservations are excluded — this tracks actual booking volume.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAnalyticsPage;
