const mongoose = require('mongoose');

const objectId = () => new mongoose.Types.ObjectId();

/** The standard 5-table layout from the Phase 2 seed, as fixtures. */
const makeStandardTables = () => {
  const layout = [
    { tableNumber: 1, capacity: 2 },
    { tableNumber: 2, capacity: 4 },
    { tableNumber: 3, capacity: 4 },
    { tableNumber: 4, capacity: 6 },
    { tableNumber: 5, capacity: 8 },
  ];
  return layout.map(({ tableNumber, capacity }) => {
    const id = objectId();
    return { _id: id, id: id.toString(), tableNumber, capacity, status: 'active' };
  });
};

const makeUser = (overrides = {}) => {
  const id = objectId();
  return {
    _id: id,
    id: id.toString(),
    name: 'Test User',
    email: 'test@example.com',
    role: 'customer',
    createdAt: new Date('2026-01-01'),
    ...overrides,
  };
};

/**
 * A fake reservation document, with the save()/populate() methods the
 * service layer calls on documents returned from Reservation.create()
 * or Reservation.findById().
 */
const makeReservation = (overrides = {}) => {
  const id = objectId();
  const doc = {
    _id: id,
    id: id.toString(),
    customer: objectId().toString(),
    table: objectId().toString(),
    reservationDate: new Date('2027-06-01T00:00:00.000Z'),
    startTime: '18:00',
    endTime: '19:30',
    guestCount: 2,
    status: 'pending',
    createdAt: new Date(),
    ...overrides,
  };
  doc.save = jest.fn().mockResolvedValue(doc);
  doc.populate = jest.fn().mockResolvedValue(doc);
  return doc;
};

module.exports = { objectId, makeStandardTables, makeUser, makeReservation };
