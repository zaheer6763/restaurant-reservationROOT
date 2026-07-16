const { Router } = require('express');
const { protect } = require('../middlewares/auth');
const handleValidation = require('../middlewares/handleValidation');
const { bookingLimiter } = require('../middlewares/rateLimiter');
const {
  createReservationValidator,
  cancelReservationValidator,
} = require('../validators/reservation.validator');
const {
  bookReservation,
  getMyReservations,
  cancelReservation,
} = require('../controllers/reservation.controller');

const router = Router();

// Every reservation route requires a logged-in user. Not restricted to
// the CUSTOMER role specifically — an admin booking/managing a table on
// a walk-in's behalf hits the same endpoints, with the same "my
// reservations" semantics (their own bookings only).
router.use(protect);

router.post('/', bookingLimiter, createReservationValidator, handleValidation, bookReservation);
router.get('/my', getMyReservations);
router.delete('/:id', cancelReservationValidator, handleValidation, cancelReservation);

module.exports = router;
