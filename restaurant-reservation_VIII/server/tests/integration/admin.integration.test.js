/**
 * INTEGRATION TESTS — see tests/integration/auth.integration.test.js
 * for the full explanation of why this requires a real (in-memory)
 * MongoDB and could not be executed in the sandbox this project was
 * built in.
 *
 * This file specifically covers the one thing that genuinely cannot
 * be tested without a real database: true role-based 403 Authorization
 * checks. A mocked User model can simulate "this user has role X", but
 * the actual `protect` middleware re-fetches the user from the
 * database on every request by design (see middlewares/auth.js) —
 * so proving a CUSTOMER really gets 403 on an admin route, and a real
 * ADMIN really gets 200, requires a real user actually persisted and
 * actually re-fetched.
 */
const request = require('supertest');
const app = require('../../app');
const User = require('../../models/user.model');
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

const registerAndLogin = async (email) => {
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'longenough1' });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'longenough1' });
  return res.headers['set-cookie'];
};

/** Creates a real admin user directly (bypassing /register, which always assigns customer). */
const createAdminAndLogin = async (email) => {
  await User.create({ name: 'Admin User', email, password: 'longenough1', role: 'admin' });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'longenough1' });
  return res.headers['set-cookie'];
};

describe('Admin authorization — role-gated access', () => {
  it('rejects a logged-in CUSTOMER hitting an admin-only route with 403', async () => {
    const customerCookie = await registerAndLogin('customer@example.com');

    const res = await request(app).get('/api/admin/tables').set('Cookie', customerCookie);
    expect(res.status).toBe(403);
  });

  it('allows a logged-in ADMIN to access admin-only routes', async () => {
    const adminCookie = await createAdminAndLogin('admin@example.com');

    const res = await request(app).get('/api/admin/tables').set('Cookie', adminCookie);
    expect(res.status).toBe(200);
  });

  it('public registration can never create an admin account, even if role is sent in the body', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Sneaky', email: 'sneaky@example.com', password: 'longenough1', role: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('customer'); // never admin, regardless of what was sent

    const cookie = res.headers['set-cookie'];
    const adminAttempt = await request(app).get('/api/admin/tables').set('Cookie', cookie);
    expect(adminAttempt.status).toBe(403);
  });

  it('the same authorization rule applies consistently across every admin sub-resource', async () => {
    const customerCookie = await registerAndLogin('customer@example.com');

    const routes = ['/api/admin/reservations', '/api/admin/tables', '/api/admin/users', '/api/admin/dashboard/stats', '/api/admin/analytics/overview'];
    for (const route of routes) {
      // eslint-disable-next-line no-await-in-loop
      const res = await request(app).get(route).set('Cookie', customerCookie);
      expect(res.status).toBe(403);
    }
  });
});

describe('Admin permissions — managing other customers\' reservations', () => {
  it('an admin can cancel a reservation belonging to a different customer', async () => {
    await Table.create({ tableNumber: 1, capacity: 2 });
    const customerCookie = await registerAndLogin('customer@example.com');
    const adminCookie = await createAdminAndLogin('admin@example.com');

    const bookRes = await request(app)
      .post('/api/reservations')
      .set('Cookie', customerCookie)
      .send({ reservationDate: '2027-06-01', startTime: '18:00', guestCount: 2 });
    const reservationId = bookRes.body.data.reservation.id;

    const cancelRes = await request(app)
      .delete(`/api/admin/reservations/${reservationId}`)
      .set('Cookie', adminCookie);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.reservation.status).toBe('cancelled');
  });

  it('an admin can update a reservation\'s status (confirm it)', async () => {
    await Table.create({ tableNumber: 1, capacity: 2 });
    const customerCookie = await registerAndLogin('customer@example.com');
    const adminCookie = await createAdminAndLogin('admin@example.com');

    const bookRes = await request(app)
      .post('/api/reservations')
      .set('Cookie', customerCookie)
      .send({ reservationDate: '2027-06-01', startTime: '18:00', guestCount: 2 });
    const reservationId = bookRes.body.data.reservation.id;

    const updateRes = await request(app)
      .patch(`/api/admin/reservations/${reservationId}`)
      .set('Cookie', adminCookie)
      .send({ status: 'confirmed' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.reservation.status).toBe('confirmed');
  });

  it('an admin sees ALL customers\' reservations via GET /api/admin/reservations, not just their own', async () => {
    await Table.create([
      { tableNumber: 1, capacity: 2 },
      { tableNumber: 2, capacity: 4 },
    ]);
    const cookieA = await registerAndLogin('customerA@example.com');
    const cookieB = await registerAndLogin('customerB@example.com');
    const adminCookie = await createAdminAndLogin('admin@example.com');

    await request(app)
      .post('/api/reservations')
      .set('Cookie', cookieA)
      .send({ reservationDate: '2027-06-01', startTime: '18:00', guestCount: 2 });
    await request(app)
      .post('/api/reservations')
      .set('Cookie', cookieB)
      .send({ reservationDate: '2027-06-01', startTime: '12:00', guestCount: 2 });

    const res = await request(app).get('/api/admin/reservations').set('Cookie', adminCookie);
    expect(res.status).toBe(200);
    expect(res.body.data.reservations.length).toBe(2);
  });
});
