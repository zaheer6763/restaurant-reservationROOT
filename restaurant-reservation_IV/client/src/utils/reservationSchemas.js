import { z } from 'zod';

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Today's date as "YYYY-MM-DD", for comparing against the picked date. */
const todayDateString = () => new Date().toISOString().split('T')[0];

export const bookReservationSchema = z.object({
  reservationDate: z
    .string()
    .min(1, 'Please select a date')
    .refine((value) => value >= todayDateString(), 'Date cannot be in the past'),

  startTime: z
    .string()
    .min(1, 'Please select a time')
    .regex(TIME_REGEX, 'Please select a valid time'),

  guestCount: z.coerce
    .number({ invalid_type_error: 'Party size is required' })
    .int('Party size must be a whole number')
    .min(1, 'At least 1 guest is required')
    .max(50, 'Maximum 50 guests'),
});
