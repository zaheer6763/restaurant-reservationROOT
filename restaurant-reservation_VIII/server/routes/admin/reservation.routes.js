const { Router } = require('express');
const handleValidation = require('../../middlewares/handleValidation');
const {
  listReservationsValidator,
  exportReservationsValidator,
  updateReservationValidator,
  reservationIdValidator,
} = require('../../validators/admin/reservation.validator');
const {
  listReservations,
  updateReservation,
  cancelReservation,
  exportReservations,
} = require('../../controllers/admin/reservation.controller');

const router = Router();

// IMPORTANT: /export must be registered before /:id, or Express would
// try to match "export" as a reservation id and fail validation instead.
router.get('/export', exportReservationsValidator, handleValidation, exportReservations);
router.get('/', listReservationsValidator, handleValidation, listReservations);
router.patch('/:id', updateReservationValidator, handleValidation, updateReservation);
router.delete('/:id', reservationIdValidator, handleValidation, cancelReservation);

module.exports = router;
