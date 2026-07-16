import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import { bookReservationSchema } from '@utils/reservationSchemas';
import { useBookReservation } from '@hooks/useReservations';
import FormInput from '@components/ui/FormInput';
import Button from '@components/ui/Button';

const todayDateString = () => new Date().toISOString().split('T')[0];

const BookReservationPage = () => {
  const navigate = useNavigate();
  const bookMutation = useBookReservation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(bookReservationSchema),
    defaultValues: { reservationDate: '', startTime: '', guestCount: 2 },
  });

  const onSubmit = (values) => {
    bookMutation.mutate(values, {
      onSuccess: (reservation) => {
        toast.success(
          `Table ${reservation.table.tableNumber} booked for ${values.startTime} on ${values.reservationDate}!`
        );
        navigate('/reservations');
      },
      onError: (err) => {
        toast.error(err.message || 'Could not book that reservation');
      },
    });
  };

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Book a Reservation</h1>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        Pick a date, time, and party size — we&apos;ll automatically find and assign the
        right table. Every reservation runs for 90 minutes.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-4" noValidate>
        <FormInput
          id="reservationDate"
          type="date"
          label="Date"
          min={todayDateString()}
          error={errors.reservationDate?.message}
          {...register('reservationDate')}
        />
        <FormInput
          id="startTime"
          type="time"
          label="Start time"
          error={errors.startTime?.message}
          {...register('startTime')}
        />
        <FormInput
          id="guestCount"
          type="number"
          label="Party size"
          min={1}
          max={50}
          error={errors.guestCount?.message}
          {...register('guestCount')}
        />

        <Button type="submit" disabled={bookMutation.isPending} className="w-full">
          {bookMutation.isPending ? 'Booking…' : 'Book table'}
        </Button>
      </form>
    </div>
  );
};

export default BookReservationPage;
