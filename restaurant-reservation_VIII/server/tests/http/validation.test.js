const request = require('supertest');
const app = require('../../app');

/**
 * These hit the real Express app's validation middleware — they don't
 * need a database because express-validator + handleValidation reject
 * malformed input BEFORE any controller (and therefore any DB call)
 * runs. That makes this suite fully runnable without MongoDB.
 */
describe('Validation Errors', () => {
  describe('POST /api/auth/register', () => {
    it('rejects a missing name', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'jo@example.com', password: 'longenough1' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(Array.isArray(res.body.errors)).toBe(true);
      expect(res.body.errors.some((e) => e.field === 'name')).toBe(true);
    });

    it('rejects an invalid email format', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Jo Smith', email: 'not-an-email', password: 'longenough1' });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === 'email')).toBe(true);
    });

    it('rejects a password shorter than 8 characters', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Jo Smith', email: 'jo@example.com', password: 'short' });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === 'password')).toBe(true);
    });

    it('rejects a password with no digit', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Jo Smith', email: 'jo@example.com', password: 'nodigitshere' });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === 'password')).toBe(true);
    });

    it('reports ALL field errors at once, not just the first', async () => {
      const res = await request(app).post('/api/auth/register').send({});

      expect(res.status).toBe(400);
      const fields = res.body.errors.map((e) => e.field);
      expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
    });

    it('response body has no statusCode field (matches the required API format)', async () => {
      const res = await request(app).post('/api/auth/register').send({});
      expect(res.body).not.toHaveProperty('statusCode');
      expect(res.body).toHaveProperty('success', false);
      expect(res.body).toHaveProperty('message');
      expect(res.body).toHaveProperty('errors');
    });
  });

  describe('POST /api/auth/login', () => {
    it('rejects a missing email', async () => {
      const res = await request(app).post('/api/auth/login').send({ password: 'whatever1' });
      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === 'email')).toBe(true);
    });

    it('rejects a missing password', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: 'jo@example.com' });
      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === 'password')).toBe(true);
    });

    it('rejects a malformed email even with a password present', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'not-an-email', password: 'whatever1' });
      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /api/reservations/:id — middleware ordering', () => {
    it('checks authentication before route-level id validation (protect is mounted via router.use, ahead of validators)', async () => {
      const res = await request(app).delete('/api/reservations/not-a-valid-id');
      expect(res.status).toBe(401);
    });
  });
});
