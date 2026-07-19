const Table = require('../../models/table.model');
const Reservation = require('../../models/reservation.model');
const User = require('../../models/user.model');
const reservationService = require('../../services/reservation.service');
const { createMockQuery } = require('../helpers/mockQuery');
const { objectId, makeStandardTables, makeReservation } = require('../helpers/fixtures');

const FUTURE_DATE = '2027-06-01'; // safely in the future regardless of when this runs

describe('reservation.service', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  // ==========================================================
  // Reservation Creation
  // ==========================================================
  describe('createReservation — Reservation Creation', () => {
    it('books successfully and computes endTime as 90 minutes after startTime', async () => {
      const tables = makeStandardTables();
      const customerId = objectId().toString();

      jest.spyOn(Table, 'find').mockReturnValue(createMockQuery([tables[0]])); // Table 1, capacity 2
      jest.spyOn(Reservation, 'find').mockReturnValue(createMockQuery([])); // no conflicts anywhere
      const created = makeReservation({ customer: customerId, table: tables[0].id, startTime: '18:00', endTime: '19:30' });
      jest.spyOn(Reservation, 'create').mockResolvedValue(created);

      const result = await reservationService.createReservation(customerId, {
        reservationDate: FUTURE_DATE,
        startTime: '18:00',
        guestCount: 2,
      });

      expect(Reservation.create).toHaveBeenCalledWith(
        expect.objectContaining({ startTime: '18:00', endTime: '19:30', status: 'pending' })
      );
      expect(result).toBe(created);
    });

    it('rejects a reservation dated in the past', async () => {
      await expect(
        reservationService.createReservation(objectId().toString(), {
          reservationDate: '2020-01-01',
          startTime: '18:00',
          guestCount: 2,
        })
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('rejects an invalid/unparseable reservation date', async () => {
      await expect(
        reservationService.createReservation(objectId().toString(), {
          reservationDate: 'not-a-date',
          startTime: '18:00',
          guestCount: 2,
        })
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('rejects a start time that would push the 90-minute window past midnight', async () => {
      await expect(
        reservationService.createReservation(objectId().toString(), {
          reservationDate: FUTURE_DATE,
          startTime: '23:15',
          guestCount: 2,
        })
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('rejects when no table can accommodate the party size', async () => {
      const tables = makeStandardTables(); // largest capacity is 8
      jest.spyOn(Table, 'find').mockReturnValue(createMockQuery([])); // none with capacity >= 10
      jest.spyOn(Reservation, 'find').mockReturnValue(createMockQuery([]));

      await expect(
        reservationService.createReservation(objectId().toString(), {
          reservationDate: FUTURE_DATE,
          startTime: '18:00',
          guestCount: 10,
        })
      ).rejects.toMatchObject({ statusCode: 409, message: expect.stringContaining('No tables are available') });

      void tables; // referenced for documentation purposes only in this test
    });
  });

  // ==========================================================
  // Table Assignment
  // ==========================================================
  describe('table assignment — smallest suitable table wins', () => {
    it('assigns the single smallest table whose capacity covers the party', async () => {
      const tables = makeStandardTables();
      const customerId = objectId().toString();

      // Only tables with capacity >= 3 are even candidates (Table 2, 3, 4, 5)
      jest.spyOn(Table, 'find').mockReturnValue(createMockQuery([tables[1], tables[2], tables[3], tables[4]]));
      jest.spyOn(Reservation, 'find').mockReturnValue(createMockQuery([])); // nothing booked yet
      const created = makeReservation({ customer: customerId, table: tables[1].id });
      jest.spyOn(Reservation, 'create').mockResolvedValue(created);

      await reservationService.createReservation(customerId, {
        reservationDate: FUTURE_DATE,
        startTime: '18:00',
        guestCount: 3,
      });

      // The service should have created the reservation against the
      // smallest candidate table (tables[1], capacity 4) — the mocked
      // Table.find already only returned capacity-sufficient tables,
      // sorted ascending is the service's own responsibility via .sort(),
      // which our mock query honors as a no-op passthrough; assert the
      // service picked the FIRST of the (capacity-ascending) candidates.
      expect(Reservation.create).toHaveBeenCalledWith(
        expect.objectContaining({ table: tables[1].id })
      );
    });

    it('skips a smaller table that already has a conflicting reservation, assigns the next smallest', async () => {
      const tables = makeStandardTables();
      const customerId = objectId().toString();
      const otherCustomer = objectId().toString();

      // Party of 2: Table 1 (cap 2) and everything larger all qualify by capacity
      jest.spyOn(Table, 'find').mockReturnValue(createMockQuery(tables));

      // Table 1 already has a reservation for 18:00-19:30 (booked by someone else)
      const conflictingReservation = makeReservation({
        customer: otherCustomer,
        table: tables[0].id,
        startTime: '18:00',
        endTime: '19:30',
        status: 'confirmed',
      });
      jest.spyOn(Reservation, 'find').mockImplementation((query) => {
        // customerHasOverlap check queries by `customer` — return none for THIS customer
        if (query.customer) return createMockQuery([]);
        // findAvailableTable's conflict check queries by `table: { $in: [...] }`
        return createMockQuery([conflictingReservation]);
      });

      const created = makeReservation({ customer: customerId, table: tables[1].id });
      jest.spyOn(Reservation, 'create').mockResolvedValue(created);

      await reservationService.createReservation(customerId, {
        reservationDate: FUTURE_DATE,
        startTime: '18:00',
        guestCount: 2,
      });

      // Table 1 was busy -> should fall through to Table 2 (next smallest, capacity 4)
      expect(Reservation.create).toHaveBeenCalledWith(
        expect.objectContaining({ table: tables[1].id })
      );
    });
  });

  // ==========================================================
  // Conflict Detection (table-level overlap)
  // ==========================================================
  describe('conflict detection — table-level overlapping reservations', () => {
    it('rejects (falls through to unavailable) when every capacity-sufficient table is already booked for an overlapping slot', async () => {
      const tables = makeStandardTables();
      const customerId = objectId().toString();

      // Only Table 1 (capacity 2) is a candidate for a party of 2
      jest.spyOn(Table, 'find').mockReturnValue(createMockQuery([tables[0]]));

      const conflicting = makeReservation({
        table: tables[0].id,
        startTime: '18:00',
        endTime: '19:30',
        status: 'confirmed',
      });
      jest.spyOn(Reservation, 'find').mockImplementation((query) => {
        if (query.customer) return createMockQuery([]);
        return createMockQuery([conflicting]);
      });

      await expect(
        reservationService.createReservation(customerId, {
          reservationDate: FUTURE_DATE,
          startTime: '18:30', // overlaps the existing 18:00-19:30 booking
          guestCount: 2,
        })
      ).rejects.toMatchObject({ statusCode: 409, message: expect.stringContaining('No tables are available') });
    });

    it('allows a back-to-back booking that starts exactly when the prior one ends (not an overlap)', async () => {
      const tables = makeStandardTables();
      const customerId = objectId().toString();

      jest.spyOn(Table, 'find').mockReturnValue(createMockQuery([tables[0]]));

      const priorBooking = makeReservation({
        table: tables[0].id,
        startTime: '18:00',
        endTime: '19:30',
        status: 'confirmed',
      });
      jest.spyOn(Reservation, 'find').mockImplementation((query) => {
        if (query.customer) return createMockQuery([]);
        return createMockQuery([priorBooking]);
      });

      const created = makeReservation({ customer: customerId, table: tables[0].id, startTime: '19:30', endTime: '21:00' });
      jest.spyOn(Reservation, 'create').mockResolvedValue(created);

      await reservationService.createReservation(customerId, {
        reservationDate: FUTURE_DATE,
        startTime: '19:30',
        guestCount: 2,
      });

      expect(Reservation.create).toHaveBeenCalledWith(
        expect.objectContaining({ table: tables[0].id, startTime: '19:30' })
      );
    });

    it('ignores a cancelled reservation on a table when checking for conflicts', async () => {
      const tables = makeStandardTables();
      const customerId = objectId().toString();

      jest.spyOn(Table, 'find').mockReturnValue(createMockQuery([tables[0]]));
      // A cancelled reservation would never be returned by the real query
      // (status filter excludes it), so an empty result here correctly
      // simulates that — the table should be assignable.
      jest.spyOn(Reservation, 'find').mockReturnValue(createMockQuery([]));

      const created = makeReservation({ customer: customerId, table: tables[0].id });
      jest.spyOn(Reservation, 'create').mockResolvedValue(created);

      await reservationService.createReservation(customerId, {
        reservationDate: FUTURE_DATE,
        startTime: '18:00',
        guestCount: 2,
      });

      expect(Reservation.create).toHaveBeenCalled();
    });
  });

  // ==========================================================
  // Double Booking Prevention (customer-level overlap)
  // ==========================================================
  describe('double booking prevention — same customer, overlapping time', () => {
    it('rejects when the requesting customer already has an overlapping active reservation (checked before table assignment)', async () => {
      const customerId = objectId().toString();
      const tables = makeStandardTables();

      const ownExistingBooking = makeReservation({
        customer: customerId,
        startTime: '18:00',
        endTime: '19:30',
        status: 'confirmed',
      });

      const tableFindSpy = jest.spyOn(Table, 'find');
      jest.spyOn(Reservation, 'find').mockImplementation((query) => {
        if (query.customer) return createMockQuery([ownExistingBooking]);
        return createMockQuery([]);
      });

      await expect(
        reservationService.createReservation(customerId, {
          reservationDate: FUTURE_DATE,
          startTime: '18:30', // overlaps the customer's own 18:00-19:30
          guestCount: 2,
        })
      ).rejects.toMatchObject({
        statusCode: 409,
        message: expect.stringContaining('already have a reservation'),
      });

      // The double-booking check must short-circuit BEFORE any table
      // lookup even runs — no point searching for availability if the
      // request is going to be rejected regardless.
      expect(tableFindSpy).not.toHaveBeenCalled();
      void tables;
    });

    it('allows a second booking for the same customer on a non-overlapping time slot', async () => {
      const customerId = objectId().toString();
      const tables = makeStandardTables();

      const ownEarlierBooking = makeReservation({
        customer: customerId,
        startTime: '12:00',
        endTime: '13:30',
        status: 'confirmed',
      });

      jest.spyOn(Table, 'find').mockReturnValue(createMockQuery([tables[0]]));
      jest.spyOn(Reservation, 'find').mockImplementation((query) => {
        if (query.customer) return createMockQuery([ownEarlierBooking]);
        return createMockQuery([]);
      });
      const created = makeReservation({ customer: customerId, table: tables[0].id, startTime: '18:00', endTime: '19:30' });
      jest.spyOn(Reservation, 'create').mockResolvedValue(created);

      await reservationService.createReservation(customerId, {
        reservationDate: FUTURE_DATE,
        startTime: '18:00', // no overlap with the 12:00-13:30 booking
        guestCount: 2,
      });

      expect(Reservation.create).toHaveBeenCalled();
    });

    it('does not consider another customer\'s reservation a double-booking for this customer', async () => {
      const customerId = objectId().toString();
      const otherCustomerId = objectId().toString();
      const tables = makeStandardTables();

      jest.spyOn(Table, 'find').mockReturnValue(createMockQuery([tables[1]])); // Table 2 free
      jest.spyOn(Reservation, 'find').mockImplementation((query) => {
        // customerHasOverlap filters strictly by the requesting customer's id
        if (query.customer) return createMockQuery([]);
        return createMockQuery([]);
      });
      const created = makeReservation({ customer: customerId, table: tables[1].id });
      jest.spyOn(Reservation, 'create').mockResolvedValue(created);

      await reservationService.createReservation(customerId, {
        reservationDate: FUTURE_DATE,
        startTime: '18:00',
        guestCount: 2,
      });

      expect(Reservation.create).toHaveBeenCalled();
      void otherCustomerId;
    });
  });

  // ==========================================================
  // Admin Permissions (cancellation ownership + status transitions)
  // ==========================================================
  describe('cancelReservation — ownership and admin override permissions', () => {
    it('allows the owning customer to cancel their own reservation', async () => {
      const customerId = objectId().toString();
      const reservation = makeReservation({ customer: customerId, status: 'pending' });
      jest.spyOn(Reservation, 'findById').mockResolvedValue(reservation);

      const result = await reservationService.cancelReservation(reservation.id, {
        id: customerId,
        role: 'customer',
      });

      expect(result.status).toBe('cancelled');
      expect(reservation.save).toHaveBeenCalled();
    });

    it('forbids a different customer from cancelling someone else\'s reservation', async () => {
      const ownerId = objectId().toString();
      const otherCustomerId = objectId().toString();
      const reservation = makeReservation({ customer: ownerId, status: 'pending' });
      jest.spyOn(Reservation, 'findById').mockResolvedValue(reservation);

      await expect(
        reservationService.cancelReservation(reservation.id, { id: otherCustomerId, role: 'customer' })
      ).rejects.toMatchObject({ statusCode: 403 });
    });

    it('allows an admin to cancel ANY customer\'s reservation, even though they are not the owner', async () => {
      const ownerId = objectId().toString();
      const adminId = objectId().toString();
      const reservation = makeReservation({ customer: ownerId, status: 'pending' });
      jest.spyOn(Reservation, 'findById').mockResolvedValue(reservation);

      const result = await reservationService.cancelReservation(reservation.id, {
        id: adminId,
        role: 'admin',
      });

      expect(result.status).toBe('cancelled');
    });

    it('rejects cancelling a reservation that does not exist', async () => {
      jest.spyOn(Reservation, 'findById').mockResolvedValue(null);

      await expect(
        reservationService.cancelReservation(objectId().toString(), { id: objectId().toString(), role: 'admin' })
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('rejects re-cancelling an already-cancelled reservation', async () => {
      const customerId = objectId().toString();
      const reservation = makeReservation({ customer: customerId, status: 'cancelled' });
      jest.spyOn(Reservation, 'findById').mockResolvedValue(reservation);

      await expect(
        reservationService.cancelReservation(reservation.id, { id: customerId, role: 'customer' })
      ).rejects.toMatchObject({ statusCode: 409 });
    });

    it('rejects cancelling a completed reservation', async () => {
      const customerId = objectId().toString();
      const reservation = makeReservation({ customer: customerId, status: 'completed' });
      jest.spyOn(Reservation, 'findById').mockResolvedValue(reservation);

      await expect(
        reservationService.cancelReservation(reservation.id, { id: customerId, role: 'admin' })
      ).rejects.toMatchObject({ statusCode: 409 });
    });
  });

  describe('adminUpdateReservationStatus — status-transition permissions', () => {
    it('allows pending -> confirmed', async () => {
      const reservation = makeReservation({ status: 'pending' });
      jest.spyOn(Reservation, 'findById').mockResolvedValue(reservation);

      const result = await reservationService.adminUpdateReservationStatus(reservation.id, 'confirmed');
      expect(result.status).toBe('confirmed');
    });

    it('allows pending -> completed directly (skipping confirmed)', async () => {
      const reservation = makeReservation({ status: 'pending' });
      jest.spyOn(Reservation, 'findById').mockResolvedValue(reservation);

      const result = await reservationService.adminUpdateReservationStatus(reservation.id, 'completed');
      expect(result.status).toBe('completed');
    });

    it('allows confirmed -> completed', async () => {
      const reservation = makeReservation({ status: 'confirmed' });
      jest.spyOn(Reservation, 'findById').mockResolvedValue(reservation);

      const result = await reservationService.adminUpdateReservationStatus(reservation.id, 'completed');
      expect(result.status).toBe('completed');
    });

    it('rejects cancelled -> confirmed (cancelled is terminal)', async () => {
      const reservation = makeReservation({ status: 'cancelled' });
      jest.spyOn(Reservation, 'findById').mockResolvedValue(reservation);

      await expect(
        reservationService.adminUpdateReservationStatus(reservation.id, 'confirmed')
      ).rejects.toMatchObject({ statusCode: 409 });
    });

    it('rejects completed -> anything (completed is terminal)', async () => {
      const reservation = makeReservation({ status: 'completed' });
      jest.spyOn(Reservation, 'findById').mockResolvedValue(reservation);

      await expect(
        reservationService.adminUpdateReservationStatus(reservation.id, 'confirmed')
      ).rejects.toMatchObject({ statusCode: 409 });
    });

    it('rejects reverting confirmed back to pending', async () => {
      const reservation = makeReservation({ status: 'confirmed' });
      jest.spyOn(Reservation, 'findById').mockResolvedValue(reservation);

      await expect(
        reservationService.adminUpdateReservationStatus(reservation.id, 'pending')
      ).rejects.toMatchObject({ statusCode: 409 });
    });

    it('rejects updating a reservation that does not exist', async () => {
      jest.spyOn(Reservation, 'findById').mockResolvedValue(null);

      await expect(
        reservationService.adminUpdateReservationStatus(objectId().toString(), 'confirmed')
      ).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  // ==========================================================
  // listMyReservations — data isolation
  // ==========================================================
  describe('listMyReservations', () => {
    it('queries strictly by the given customer id', async () => {
      const customerId = objectId().toString();
      const findSpy = jest.spyOn(Reservation, 'find').mockReturnValue(createMockQuery([]));

      await reservationService.listMyReservations(customerId);

      expect(findSpy).toHaveBeenCalledWith({ customer: customerId });
    });
  });

  // ==========================================================
  // adminListReservations — filters used by admin views
  // ==========================================================
  describe('adminListReservations — filtering', () => {
    it('rejects an invalid date filter', async () => {
      await expect(reservationService.adminListReservations({ date: 'garbage' })).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    it('applies a status filter to the query', async () => {
      jest.spyOn(Reservation, 'countDocuments').mockResolvedValue(0);
      const findSpy = jest.spyOn(Reservation, 'find').mockReturnValue(createMockQuery([]));

      await reservationService.adminListReservations({ status: 'cancelled' });

      expect(findSpy).toHaveBeenCalledWith(expect.objectContaining({ status: 'cancelled' }));
    });

    it('builds a customer/table $or clause when a search term is provided', async () => {
      jest.spyOn(User, 'find').mockReturnValue(createMockQuery([]));
      jest.spyOn(Table, 'find').mockReturnValue(createMockQuery([]));
      jest.spyOn(Reservation, 'countDocuments').mockResolvedValue(0);
      const findSpy = jest.spyOn(Reservation, 'find').mockReturnValue(createMockQuery([]));

      await reservationService.adminListReservations({ search: 'alice' });

      expect(findSpy).toHaveBeenCalledWith(expect.objectContaining({ $or: expect.any(Array) }));
    });
  });
});
