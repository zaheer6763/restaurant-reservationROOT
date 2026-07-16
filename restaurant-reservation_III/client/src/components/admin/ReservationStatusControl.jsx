import Button from '@components/ui/Button';

/**
 * Mirrors the backend's VALID_STATUS_TRANSITIONS map (see
 * server/services/reservation.service.js) so the buttons shown here
 * never offer a transition the API would reject.
 *
 * "Cancel" is deliberately NOT one of these buttons — the spec lists
 * "Update Reservation" and "Cancel Reservation" as two distinct admin
 * features, and the backend has two distinct endpoints for them
 * (PATCH status vs DELETE). This component only renders the
 * PATCH-based confirm/complete transitions; cancellation is handled
 * by a separate always-visible Cancel button in the parent page.
 */
const FORWARD_TRANSITIONS = {
  pending: ['confirmed', 'completed'],
  confirmed: ['completed'],
  cancelled: [],
  completed: [],
};

const TRANSITION_LABELS = {
  confirmed: 'Confirm',
  completed: 'Mark completed',
};

const ReservationStatusControl = ({ reservation, onUpdateStatus, isUpdating }) => {
  const options = FORWARD_TRANSITIONS[reservation.status] || [];

  if (options.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((status) => (
        <Button
          key={status}
          type="button"
          variant="secondary"
          disabled={isUpdating}
          onClick={() => onUpdateStatus(status)}
        >
          {TRANSITION_LABELS[status]}
        </Button>
      ))}
    </div>
  );
};

export default ReservationStatusControl;
