import clsx from 'clsx';

/**
 * Small className-merging helper. Wraps clsx so components can compose
 * conditional Tailwind classes without repeating ternary chains.
 * Usage: cn('px-4 py-2', isActive && 'bg-primary-600', className)
 */
export const cn = (...inputs) => clsx(...inputs);
