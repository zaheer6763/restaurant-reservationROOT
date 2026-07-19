import { cn } from '@utils/cn';

/**
 * Generic pulsing placeholder block for loading states. Usage:
 *   <Skeleton className="h-20 w-full" />
 */
const Skeleton = ({ className }) => (
  <div className={cn('animate-pulse rounded-lg bg-gray-200 dark:bg-gray-700', className)} />
);

export default Skeleton;
