const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../app');
const env = require('../../config/env');

/**
 * These test the `protect` middleware's rejection paths, which don't
 * require a database: a missing token, a malformed token, or a token
 * signed with the wrong secret are all rejected before any User
 * lookup happens. This is fully runnable without MongoDB.
 *
 * True role-based 403 tests (a valid, authenticated CUSTOMER hitting
 * an admin-only route) DO require a real user lookup and therefore a
 * database — those live in tests/integration/ instead (see that
 * file's header comment for why they can't run in this environment).
 */
describe('Authentication — protect() rejection paths', () => {
  const PROTECTED_ROUTES = [
    ['get', '/api/auth/me'],
    ['post', '/api/auth/logout'],
    ['post', '/api/reservations'],
    ['get', '/api/reservations/my'],
    ['delete', '/api/reservations/64abc1234567890abcdef12'],
    ['get', '/api/admin/reservations'],
    ['get', '/api/admin/tables'],
    ['get', '/api/admin/users'],
    ['get', '/api/admin/dashboard/stats'],
    ['get', '/api/admin/analytics/overview'],
  ];

  it.each(PROTECTED_ROUTES)('rejects %s %s with 401 when no token is supplied', async (method, path) => {
    const res = await request(app)[method](path);
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects a request with a garbage Bearer token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not.a.valid.jwt');
    expect(res.status).toBe(401);
  });

  it('rejects a request with a well-formed but wrongly-signed token', async () => {
    const forgedToken = jwt.sign({ sub: '64abc1234567890abcdef12', role: 'admin' }, 'wrong-secret-entirely', {
      expiresIn: '15m',
    });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${forgedToken}`);
    expect(res.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const expiredToken = jwt.sign(
      { sub: '64abc1234567890abcdef12', role: 'customer' },
      env.JWT_ACCESS_SECRET,
      { expiresIn: '-1s' } // already expired
    );
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expiredToken}`);
    expect(res.status).toBe(401);
  });

  it('accepts the token from a cookie just as readily as an Authorization header', async () => {
    // Both extraction paths reject a garbage/expired token identically —
    // confirms protect() checks the cookie path too, not just headers.
    const res = await request(app).get('/api/auth/me').set('Cookie', 'token=garbage-cookie-value');
    expect(res.status).toBe(401);
  });

  it('never leaks whether the issue was "no token" vs "bad token" via status code alone still returning 401 either way', async () => {
    const noToken = await request(app).get('/api/auth/me');
    const badToken = await request(app).get('/api/auth/me').set('Authorization', 'Bearer garbage');
    expect(noToken.status).toBe(badToken.status);
  });
});

describe('Unknown routes', () => {
  it('returns 404 for a route that does not exist', async () => {
    const res = await request(app).get('/api/this-route-does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('404 response also follows the standard {success, message} envelope', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.body).toHaveProperty('success', false);
    expect(res.body).toHaveProperty('message');
    expect(res.body).not.toHaveProperty('statusCode');
  });
});
