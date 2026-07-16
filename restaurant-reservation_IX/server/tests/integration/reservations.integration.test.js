/**
 * INTEGRATION TESTS — see tests/integration/auth.integration.test.js
 * for the full explanation of why this requires a real (in-memory)
 * MongoDB and could not be executed in the sandbox this project was
 * built in. Every scenario here has an equivalent, already-passing
 * mocked test in tests/services/reservation.service.test.js.
 */
const request = require('supertest');
const app = require('../../app');
const Table = require('../../models/table.model');
const { connectTestDB, disconnectTestDB, clearTestDB } = require('../helpers/testDb');

beforeAll(async () => {
  await connectTestDB();
});

afterEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await disconnectTestDB();
});

/** Registers a user and returns their session cookie. */
const registerAndLogin = async (email) => {
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'longenough1' });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'longenough1' });
  return res.headers['set-cookie'];
};

const seedStandardTables = async () => {
  await Table.create([
    { tableNumber: 1, capacity: 2 },
    { tableNumber: 2, capacity: 4 },
    { tableNumber: 3, capacity: 4 },
    { tableNumber: 4, capacity: 6 },
    { tableNumber: 5, capacity: 8 },
  ]);
};

describe('Reservation integration — creation, table assignment, conflicts, double booking', () => {
  it('books a reservation and assigns the smallest suitable table', async () => {
    await seedStandardTables();
    const cookie = await registerAndLogin('customer1@example.com');

    const res = await request(app)
      .post('/api/reservations')
      .set('Cookie', cookie)
      .send({ reservationDate: '2027-06-01', startTime: '18:00', guestCount: 2 });

    expect(res.status).toBe(201);
    expect(res.body.data.reservation.table.tableNumber).toBe(1); // smallest table with capacity >= 2
    expect(res.body.data.reservation.endTime).toBe('19:30'); // 90-minute duration
    expect(res.body.data.reservation.status).toBe('pending');
  });

  it("assigns a larger table when the party exceeds the smallest table's capacity", async () => {
    await seedStandardTables();
    const cookie = await registerAndLogin('customer1@example.com');

    const res = await request(app)
      .post('/api/reservations')
      .set('Cookie', cookie)
      .send({ reservationDate: '2027-06-01', startTime: '18:00', guestCount: 5 });

    expect(res.status).toBe(201);
    expect(res.body.data.reservation.table.capacity).toBeGreaterThanOrEqual(5);
    expect(res.body.data.reservation.table.tableNumber).toBe(4); // smallest table with capacity >= 5
  });

  it('prevents double booking: the same customer cannot hold two overlapping reservations', async () => {
    await seedStandardTables();
    const cookie = await registerAndLogin('customer1@example.com');

    await request(app)
      .post('/api/reservations')
      .set('Cookie', cookie)
      .send({ reservationDate: '2027-06-01', startTime: '18:00', guestCount: 2 });

    const res = await request(app)
      .post('/api/reservations')
      .set('Cookie', cookie)
      .send({ reservationDate: '2027-06-01', startTime: '18:30', guestCount: 2 }); // overlaps

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already have a reservation/i);
  });

  it('detects table-level conflicts: a second customer at an overlapping time gets a different table', async () => {
    await seedStandardTables();
    const cookieA = await registerAndLogin('customerA@example.com');
    const cookieB = await registerAndLogin('customerB@example.com');

    const resA = await request(app)
      .post('/api/reservations')
      .set('Cookie', cookieA)
      .send({ reservationDate: '2027-06-01', startTime: '18:00', guestCount: 2 });

    const resB = await request(app)
      .post('/api/reservations')
      .set('Cookie', cookieB)
      .send({ reservationDate: '2027-06-01', startTime: '18:30', guestCount: 2 }); // overlaps resA's slot

    expect(resA.body.data.reservation.table.tableNumber).toBe(1);
    expect(resB.status).toBe(201);
    expect(resB.body.data.reservation.table.tableNumber).not.toBe(1); // Table 1 was busy
  });

  it('rejects a booking when every capacity-sufficient table is genuinely full', async () => {
    // Only seed a single table with capacity 2
    await Table.create({ tableNumber: 1, capacity: 2 });
    const cookieA = await registerAndLogin('customerA@example.com');
    const cookieB = await registerAndLogin('customerB@example.com');

    await request(app)
      .post('/api/reservations')
      .set('Cookie', cookieA)
      .send({ reservationDate: '2027-06-01', startTime: '18:00', guestCount: 2 });

    const res = await request(app)
      .post('/api/reservations')
      .set('Cookie', cookieB)
      .send({ reservationDate: '2027-06-01', startTime: '18:30', guestCount: 2 });

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/no tables are available/i);
  });

  it('a customer can view only their own reservations via GET /my', async () => {
    await seedStandardTables();
    const cookieA = await registerAndLogin('customerA@example.com');
    const cookieB = await registerAndLogin('customerB@example.com');

    await request(app)
      .post('/api/reservations')
      .set('Cookie', cookieA)
      .send({ reservationDate: '2027-06-01', startTime: '18:00', guestCount: 2 });
    await request(app)
      .post('/api/reservations')
      .set('Cookie', cookieB)
      .send({ reservationDate: '2027-06-01', startTime: '12:00', guestCount: 2 });

    const res = await request(app).get('/api/reservations/my').set('Cookie', cookieA);
    expect(res.status).toBe(200);
    expect(res.body.data.reservations).toHaveLength(1);
    expect(res.body.data.reservations[0].startTime).toBe('18:00');
  });

  it('a customer can cancel their own reservation, and it frees the table for reuse', async () => {
    await seedStandardTables();
    const cookieA = await registerAndLogin('customerA@example.com');
    const cookieB = await registerAndLogin('customerB@example.com');

    const bookRes = await request(app)
      .post('/api/reservations')
      .set('Cookie', cookieA)
      .send({ reservationDate: '2027-06-01', startTime: '18:00', guestCount: 2 });
    const reservationId = bookRes.body.data.reservation.id;

    const cancelRes = await request(app)
      .delete(`/api/reservations/${reservationId}`)
      .set('Cookie', cookieA);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.reservation.status).toBe('cancelled');

    // Table 1 should be free again for a new booking at the same slot
    const secondBooking = await request(app)
      .post('/api/reservations')
      .set('Cookie', cookieB)
      .send({ reservationDate: '2027-06-01', startTime: '18:00', guestCount: 2 });
    expect(secondBooking.status).toBe(201);
    expect(secondBooking.body.data.reservation.table.tableNumber).toBe(1);
  });

  it("a customer cannot cancel another customer's reservation", async () => {
    await seedStandardTables();
    const cookieA = await registerAndLogin('customerA@example.com');
    const cookieB = await registerAndLogin('customerB@example.com');

    const bookRes = await request(app)
      .post('/api/reservations')
      .set('Cookie', cookieA)
      .send({ reservationDate: '2027-06-01', startTime: '18:00', guestCount: 2 });
    const reservationId = bookRes.body.data.reservation.id;

    const res = await request(app).delete(`/api/reservations/${reservationId}`).set('Cookie', cookieB);
    expect(res.status).toBe(403);
  });
});
