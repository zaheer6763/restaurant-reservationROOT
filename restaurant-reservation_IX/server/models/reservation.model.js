const mongoose = require('mongoose');
const { RESERVATION_STATUS } = require('../config/constants');
const { TIME_REGEX } = require('../utils/reservation.util');
const toJSON = require('./plugins/toJSON.plugin');

const reservationSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Customer is required'],
    },
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      required: [true, 'Table is required'],
    },
    reservationDate: {
      type: Date,
      required: [true, 'Reservation date is required'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      match: [TIME_REGEX, 'Start time must be in 24-hour "HH:mm" format'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      match: [TIME_REGEX, 'End time must be in 24-hour "HH:mm" format'],
      validate: {
        // Schema-level data integrity only (end must be after start).
        // Actual overlap/conflict detection against other reservations
        // lives in services/reservation.service.js — this check just
        // guards against a malformed document being saved directly.
        validator: function isAfterStart(value) {
          return !this.startTime || value > this.startTime;
        },
        message: 'End time must be after start time',
      },
    },
    guestCount: {
      type: Number,
      required: [true, 'Guest count is required'],
      min: [1, 'Guest count must be at least 1'],
      max: [50, 'Guest count must be at most 50'],
    },
    status: {
      type: String,
      enum: Object.values(RESERVATION_STATUS),
      default: RESERVATION_STATUS.PENDING,
    },
  },
  { timestamps: true }
);

reservationSchema.plugin(toJSON);

// Powers the availability/conflict-check queries in reservation.service.js
// (find a free table for a given date, or a customer's own overlapping bookings).
reservationSchema.index({ table: 1, reservationDate: 1, startTime: 1 });
reservationSchema.index({ customer: 1, reservationDate: 1 });

const Reservation = mongoose.model('Reservation', reservationSchema);

module.exports = Reservation;
