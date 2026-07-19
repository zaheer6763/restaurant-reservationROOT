import { cn } from '@utils/cn';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Renders a month grid (Sun-Sat columns) for `year`/`month` (0-indexed
 * month, matching JS Date conventions). `countsByDate` maps
 * "YYYY-MM-DD" -> reservation count for that day. Clicking a day with
 * at least one reservation calls onDayClick(dateString).
 */
const MonthCalendar = ({ year, month, countsByDate, onDayClick }) => {
  const firstOfMonth = new Date(Date.UTC(year, month, 1));
  const startWeekday = firstOfMonth.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  const todayStr = new Date().toISOString().split('T')[0];

  const cells = [];
  for (let i = 0; i < startWeekday; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({ day, dateStr, count: countsByDate.get(dateStr) || 0 });
  }

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50 text-xs font-medium text-gray-500 dark:border-gray-800 dark:bg-gray-800/60 dark:text-gray-400">
        {WEEKDAY_LABELS.map((label) => (
          <div key={label} className="px-2 py-2 text-center">
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {cells.map((cell, i) =>
          cell === null ? (
            // eslint-disable-next-line react/no-array-index-key
            <div key={`empty-${i}`} className="border-b border-r border-gray-100 dark:border-gray-800" />
          ) : (
            <button
              key={cell.dateStr}
              type="button"
              disabled={cell.count === 0}
              onClick={() => onDayClick(cell.dateStr)}
              className={cn(
                'flex h-20 flex-col items-start gap-1 border-b border-r border-gray-100 p-2 text-left transition-colors dark:border-gray-800',
                cell.count > 0
                  ? 'cursor-pointer hover:bg-primary-50 dark:hover:bg-primary-900/20'
                  : 'cursor-default',
                cell.dateStr === todayStr && 'bg-primary-50/60 dark:bg-primary-900/10'
              )}
            >
              <span
                className={cn(
                  'text-sm',
                  cell.dateStr === todayStr
                    ? 'font-bold text-primary-700 dark:text-primary-400'
                    : 'text-gray-700 dark:text-gray-300'
                )}
              >
                {cell.day}
              </span>
              {cell.count > 0 && (
                <span className="inline-flex items-center rounded-full bg-primary-100 px-1.5 py-0.5 text-[10px] font-medium text-primary-700 dark:bg-primary-900/40 dark:text-primary-300">
                  {cell.count} booking{cell.count > 1 ? 's' : ''}
                </span>
              )}
            </button>
          )
        )}
      </div>
    </div>
  );
};

export default MonthCalendar;
