import { Link } from 'react-router-dom';
import Button from '@components/ui/Button';

const BookNewReservationCard = () => (
  <div className="flex flex-col justify-between rounded-lg border border-primary-200 bg-primary-50 p-5 dark:border-primary-900 dark:bg-primary-900/20">
    <div>
      <h3 className="text-sm font-medium text-primary-700 dark:text-primary-300">
        Ready for your next visit?
      </h3>
      <p className="mt-1 text-sm text-primary-600 dark:text-primary-400">
        Book a new table in under a minute.
      </p>
    </div>
    <Link to="/book" className="mt-4">
      <Button className="w-full">Book New Reservation</Button>
    </Link>
  </div>
);

export default BookNewReservationCard;
