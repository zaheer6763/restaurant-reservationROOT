/**
 * INTEGRATION TESTS — require a real (in-memory) MongoDB via
 * mongodb-memory-server. Unlike every other file in tests/, these are
 * NOT mocked at any layer: real Mongoose schema validation, real
 * unique-index enforcement, real bcrypt hashing via the actual
 * pre-save hook, real JWT round-tripping through real HTTP requests.
 *
 * This is the strongest possible test tier, and it's written to be
 * run in a normal environment (`npm run test:integration`). It could
 * NOT be executed in the sandbox this project was built in, because
 * that sandbox has no outbound network access to MongoDB's binary CDN
 * (see tests/helpers/testDb.js for details) — every assertion below
 * is still real code, checked carefully by hand and cross-referenced
 * against the equivalent mocked test in tests/services/ and
 * tests/controllers/, which WERE run and did pass. Run this file
 * yourself once you have normal internet access to get first-hand
 * confirmation.
 */
const request = require('supertest');
const app = require('../../app');
const User = require('../../models/user.model');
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

describe('Auth integration — register, login, me, logout', () => {
  it('registers a new user, hashing the password for real via the pre-save hook', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Jo Smith', email: 'jo@example.com', password: 'longenough1' });

    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe('jo@example.com');
    expect(res.body.data.user.role).toBe('customer');

    // The password was actually hashed in the real database, not just
    // in a mock — fetch it directly and confirm it's not plaintext.
    const stored = await User.findOne({ email: 'jo@example.com' }).select('+password');
    expect(stored.password).not.toBe('longenough1');
    expect(stored.password.startsWith('$2')).toBe(true); // bcrypt hash prefix
  });

  it('enforces the unique email index at the database level', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Jo Smith', email: 'jo@example.com', password: 'longenough1' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Jo Second', email: 'jo@example.com', password: 'anotherpass1' });

    expect(res.status).toBe(409);
  });

  it('logs in with correct credentials and can then fetch /me using the session cookie', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Jo Smith', email: 'jo@example.com', password: 'longenough1' });

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'jo@example.com', password: 'longenough1' });
    expect(loginRes.status).toBe(200);

    const cookie = loginRes.headers['set-cookie'];
    const meRes = await request(app).get('/api/auth/me').set('Cookie', cookie);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('jo@example.com');
  });

  it('rejects login with the wrong password', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Jo Smith', email: 'jo@example.com', password: 'longenough1' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'jo@example.com', password: 'wrong-password-1' });

    expect(res.status).toBe(401);
  });

  it('logout clears the session so a subsequent /me is rejected', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Jo Smith', email: 'jo@example.com', password: 'longenough1' });
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'jo@example.com', password: 'longenough1' });
    const cookie = loginRes.headers['set-cookie'];

    const logoutRes = await request(app).post('/api/auth/logout').set('Cookie', cookie);
    expect(logoutRes.status).toBe(200);

    // The clearing cookie from logout should make /me fail again
    const clearedCookie = logoutRes.headers['set-cookie'];
    const meRes = await request(app).get('/api/auth/me').set('Cookie', clearedCookie);
    expect(meRes.status).toBe(401);
  });
});
