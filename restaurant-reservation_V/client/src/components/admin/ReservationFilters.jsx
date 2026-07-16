import FormInput from '@components/ui/FormInput';
import Button from '@components/ui/Button';

/**
 * Controlled filter bar. The parent owns the filter state (so it can
 * pass it straight into useAdminReservations' query key) — this
 * component just renders the inputs and reports changes upward.
 */
const ReservationFilters = ({ filters, onChange, onClear }) => {
  const hasActiveFilters = Boolean(filters.date || filters.status || filters.search);

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:flex-row sm:items-end sm:gap-4">
      <div className="flex-1">
        <FormInput
          id="filter-date"
          type="date"
          label="Date"
          value={filters.date || ''}
          onChange={(e) => onChange({ ...filters, date: e.target.value })}
        />
      </div>

      <div className="flex-1">
        <label htmlFor="filter-status" className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Status
        </label>
        <select
          id="filter-status"
          className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          value={filters.status || ''}
          onChange={(e) => onChange({ ...filters, status: e.target.value })}
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="flex-[2]">
        <FormInput
          id="filter-search"
          type="text"
          label="Search"
          placeholder="Customer name, email, or table number"
          value={filters.search || ''}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
        />
      </div>

      {hasActiveFilters && (
        <Button type="button" variant="secondary" onClick={onClear}>
          Clear filters
        </Button>
      )}
    </div>
  );
};

export default ReservationFilters;
