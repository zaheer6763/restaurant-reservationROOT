import { forwardRef } from 'react';
import { cn } from '@utils/cn';

/**
 * Reusable text input for React Hook Form fields. Forwards its ref so
 * it works with RHF's `register()`. Shows a label and, if present, a
 * field-level validation error underneath.
 */
const FormInput = forwardRef(({ label, error, className, id, ...props }, ref) => {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        className={cn(
          'rounded-md border px-3 py-2 text-sm shadow-sm transition-colors',
          'bg-white text-gray-900 dark:bg-gray-800 dark:text-gray-100',
          'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500',
          error ? 'border-red-400' : 'border-gray-300 dark:border-gray-700',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
});

FormInput.displayName = 'FormInput';

export default FormInput;
