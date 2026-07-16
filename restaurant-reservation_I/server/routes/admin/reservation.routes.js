const { Router } = require('express');
const handleValidation = require('../../middlewares/handleValidation');
const {
  listReservationsValidator,
  updateReservationValidator,
  reservationIdValidator,
} = require('../../validators/admin/reservation.validator');
const {
  listReservations,
  updateReservation,
  cancelReservation,
} = require('../../controllers/admin/reservation.controller');

const router = Router();

router.get('/', listReservationsValidator, handleValidation, listReservations);
router.patch('/:id', updateReservationValidator, handleValidation, updateReservation);
router.delete('/:id', reservationIdValidator, handleValidation, cancelReservation);

module.exports = router;
