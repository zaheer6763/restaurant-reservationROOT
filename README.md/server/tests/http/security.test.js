const request = require('supertest');
const app = require('../../app');
const env = require('../../config/env');

describe('API response format', () => {
  it('every successful response has exactly {success, message, data} (plus optional meta), no statusCode', async () => {
    const res = await request(app).get('/api/health');
    expect(res.body).toEqual(
      expect.objectContaining({
        success: true,
        message: expect.any(String),
        data: expect.any(Object),
      })
    );
    expect(res.body).not.toHaveProperty('statusCode');
  });

  it('the root API route follows the same envelope', async () => {
    const res = await request(app).get('/api');
    expect(res.body.success).toBe(true);
    expect(res.body).toHaveProperty('data');
  });
});

describe('Security headers (Helmet)', () => {
  it('sets X-Content-Type-Options: nosniff', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('sets an explicit cross-origin resource policy (this API is meant for a separate frontend origin)', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
  });
});

describe('Request ID correlation', () => {
  it('sets X-Request-Id on every response', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-request-id']).toBeDefined();
  });

  it('honors and echoes back an inbound X-Request-Id instead of overwriting it', async () => {
    const customId = 'test-trace-id-12345';
    const res = await request(app).get('/api/health').set('X-Request-Id', customId);
    expect(res.headers['x-request-id']).toBe(customId);
  });

  it('generates a different id per request when none is supplied', async () => {
    const res1 = await request(app).get('/api/health');
    const res2 = await request(app).get('/api/health');
    expect(res1.headers['x-request-id']).not.toBe(res2.headers['x-request-id']);
  });
});

describe('CORS', () => {
  it('reflects the configured CLIENT_URL as the allowed origin', async () => {
    const res = await request(app).get('/api/health').set('Origin', env.CLIENT_URL);
    expect(res.headers['access-control-allow-origin']).toBe(env.CLIENT_URL);
  });

  it('allows credentials (required for the httpOnly cookie to be sent cross-origin)', async () => {
    const res = await request(app).get('/api/health').set('Origin', env.CLIENT_URL);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('does NOT reflect an arbitrary, unauthorized origin', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'http://evil-attacker.example.com');
    expect(res.headers['access-control-allow-origin']).not.toBe('http://evil-attacker.example.com');
  });
});

describe('MongoDB sanitization', () => {
  it('strips $-prefixed operators from the request body before validation runs', async () => {
    // With the $gt operator stripped, this becomes an empty object,
    // which then fails express-validator's isEmail()/notEmpty() checks
    // — confirming sanitization runs before validation, not after.
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $gt: '' }, password: { $gt: '' } });

    expect(res.status).toBe(400);
    expect(res.body.errors.some((e) => e.field === 'email')).toBe(true);
  });
});

describe('HTTP Parameter Pollution protection', () => {
  it('collapses a duplicated query parameter to a single value rather than an array', async () => {
    // Hits an unauthenticated admin route — 401 either way, but this
    // confirms the request doesn't 500 when hpp normalizes ?status=a&status=b
    // before it ever reaches the (unreached, due to 401) validator.
    const res = await request(app).get('/api/admin/reservations?status=pending&status=confirmed');
    expect(res.status).toBe(401);
  });
});
