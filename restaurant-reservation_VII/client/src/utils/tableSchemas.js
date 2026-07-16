import { z } from 'zod';

export const tableFormSchema = z.object({
  tableNumber: z.coerce
    .number({ invalid_type_error: 'Table number is required' })
    .int('Table number must be a whole number')
    .min(1, 'Table number must be at least 1'),

  capacity: z.coerce
    .number({ invalid_type_error: 'Capacity is required' })
    .int('Capacity must be a whole number')
    .min(1, 'Capacity must be at least 1')
    .max(50, 'Capacity must be at most 50'),

  status: z.enum(['active', 'inactive']),
});
