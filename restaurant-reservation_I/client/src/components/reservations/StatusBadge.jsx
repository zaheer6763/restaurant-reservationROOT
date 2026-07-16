import { cn } from '@utils/cn';

const STATUS_STYLES = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  cancelled: 'bg-red-100 text-red-800',
  completed: 'bg-green-100 text-green-800',
};

const StatusBadge = ({ status }) => (
  <span
    className={cn(
      'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize',
      STATUS_STYLES[status] || 'bg-gray-100 text-gray-800'
    )}
  >
    {status}
  </span>
);

export default StatusBadge;
