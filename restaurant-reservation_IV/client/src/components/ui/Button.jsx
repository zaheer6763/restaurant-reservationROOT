import { cn } from '@utils/cn';

/**
 * Example primitive component — demonstrates the pattern for
 * src/components/ui/*: small, reusable, style-only components with no
 * business logic. Feature components (ReservationCard, RestaurantForm,
 * etc.) will be added under src/components/<feature>/ in later phases.
 */
const VARIANTS = {
  primary: 'bg-primary-600 text-white hover:bg-primary-700',
  secondary:
    'bg-gray-100 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};

const Button = ({ variant = 'primary', className, children, ...props }) => {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
        VARIANTS[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
