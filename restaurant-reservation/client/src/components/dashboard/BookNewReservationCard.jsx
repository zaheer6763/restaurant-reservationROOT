import { Link } from 'react-router-dom';
import Button from '@components/ui/Button';

const BookNewReservationCard = () => (
  <div className="flex flex-col justify-between rounded-lg border border-primary-200 bg-primary-50 p-5">
    <div>
      <h3 className="text-sm font-medium text-primary-700">Ready for your next visit?</h3>
      <p className="mt-1 text-sm text-primary-600">Book a new table in under a minute.</p>
    </div>
    <Link to="/book" className="mt-4">
      <Button className="w-full">Book New Reservation</Button>
    </Link>
  </div>
);

export default BookNewReservationCard;
