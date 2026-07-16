const mongoose = require('mongoose');
const Reservation = require('../../models/reservation.model');

const validDoc = () => ({
  customer: new mongoose.Types.ObjectId(),
  table: new mongoose.Types.ObjectId(),
  reservationDate: new Date('2027-06-01'),
  startTime: '18:00',
  endTime: '19:30',
  guestCount: 2,
});

describe('Reservation model', () => {
  it('requires customer, table, reservationDate, startTime, endTime, and guestCount', () => {
    const reservation = new Reservation({});
    const err = reservation.validateSync();
    expect(err.errors.customer).toBeDefined();
    expect(err.errors.table).toBeDefined();
    expect(err.errors.reservationDate).toBeDefined();
    expect(err.errors.startTime).toBeDefined();
    expect(err.errors.endTime).toBeDefined();
    expect(err.errors.guestCount).toBeDefined();
  });

  it('rejects a malformed startTime', () => {
    const reservation = new Reservation({ ...validDoc(), startTime: '9am' });
    const err = reservation.validateSync();
    expect(err.errors.startTime).toBeDefined();
  });

  it('rejects a malformed endTime', () => {
    const reservation = new Reservation({ ...validDoc(), endTime: '25:00' });
    const err = reservation.validateSync();
    expect(err.errors.endTime).toBeDefined();
  });

  it('rejects endTime that is not after startTime', () => {
    const reservation = new Reservation({ ...validDoc(), startTime: '19:30', endTime: '18:00' });
    const err = reservation.validateSync();
    expect(err.errors.endTime).toBeDefined();
  });

  it('rejects equal startTime and endTime', () => {
    const reservation = new Reservation({ ...validDoc(), startTime: '18:00', endTime: '18:00' });
    const err = reservation.validateSync();
    expect(err.errors.endTime).toBeDefined();
  });

  it('rejects a guestCount below 1', () => {
    const reservation = new Reservation({ ...validDoc(), guestCount: 0 });
    const err = reservation.validateSync();
    expect(err.errors.guestCount).toBeDefined();
  });

  it('rejects an invalid status', () => {
    const reservation = new Reservation({ ...validDoc(), status: 'seated' });
    const err = reservation.validateSync();
    expect(err.errors.status).toBeDefined();
  });

  it('accepts a fully valid document', () => {
    const reservation = new Reservation(validDoc());
    expect(reservation.validateSync()).toBeUndefined();
  });

  it('defaults status to "pending"', () => {
    const reservation = new Reservation(validDoc());
    expect(reservation.status).toBe('pending');
  });

  it('toJSON exposes "id" instead of "_id", and no "__v"', () => {
    const reservation = new Reservation(validDoc());
    const json = reservation.toJSON();
    expect(json).toHaveProperty('id');
    expect(json).not.toHaveProperty('_id');
    expect(json).not.toHaveProperty('__v');
  });
});
