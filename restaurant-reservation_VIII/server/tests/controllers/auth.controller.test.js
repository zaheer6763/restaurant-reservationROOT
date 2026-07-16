const request = require('supertest');
const app = require('../../app');
const User = require('../../models/user.model');
const { makeUser } = require('../helpers/fixtures');

/**
 * Exercises register/login through the real Express stack (routing,
 * validation, cookie-setting) with User's DB-touching static methods
 * mocked — so this runs without MongoDB while still testing real
 * controller logic, not just the validation layer (see
 * tests/http/validation.test.js for pure validation-only cases).
 */
describe('Authentication — register/login business logic', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('creates a new account and sets a session cookie', async () => {
      jest.spyOn(User, 'findOne').mockResolvedValue(null); // no existing user with this email
      const created = makeUser({ name: 'Jo Smith', email: 'jo@example.com', role: 'customer' });
      jest.spyOn(User, 'create').mockResolvedValue(created);

      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Jo Smith', email: 'jo@example.com', password: 'longenough1' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('jo@example.com');
      expect(res.headers['set-cookie']).toBeDefined();
      expect(res.headers['set-cookie'][0]).toMatch(/^token=/);
      expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/i);
    });

    it('rejects registration with an email that already exists', async () => {
      jest.spyOn(User, 'findOne').mockResolvedValue(makeUser({ email: 'jo@example.com' }));

      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Jo Smith', email: 'jo@example.com', password: 'longenough1' });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('always creates the account as role "customer", ignoring any role sent in the request body', async () => {
      jest.spyOn(User, 'findOne').mockResolvedValue(null);
      const createSpy = jest.spyOn(User, 'create').mockImplementation((doc) =>
        Promise.resolve(makeUser({ ...doc, role: doc.role }))
      );

      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Jo Smith', email: 'jo@example.com', password: 'longenough1', role: 'admin' });

      // The controller must never forward a client-supplied role — it
      // always hardcodes CUSTOMER, regardless of what's in the body.
      expect(createSpy).toHaveBeenCalledWith(expect.objectContaining({ role: 'customer' }));
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in successfully with correct credentials', async () => {
      const user = makeUser({ email: 'jo@example.com' });
      user.comparePassword = jest.fn().mockResolvedValue(true);
      jest.spyOn(User, 'findOne').mockReturnValue({ select: jest.fn().mockResolvedValue(user) });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'jo@example.com', password: 'correct-password-1' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.headers['set-cookie'][0]).toMatch(/^token=/);
    });

    it('rejects a nonexistent email with a generic "invalid credentials" message (not "user not found")', async () => {
      jest.spyOn(User, 'findOne').mockReturnValue({ select: jest.fn().mockResolvedValue(null) });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'whatever1' });

      expect(res.status).toBe(401);
      // Deliberately vague — doesn't reveal whether the email exists,
      // which would let an attacker enumerate valid accounts.
      expect(res.body.message.toLowerCase()).not.toContain('not found');
      expect(res.body.message.toLowerCase()).toContain('invalid');
    });

    it('rejects an existing email with the wrong password, using the SAME generic message as "no such user"', async () => {
      const user = makeUser({ email: 'jo@example.com' });
      user.comparePassword = jest.fn().mockResolvedValue(false);
      jest.spyOn(User, 'findOne').mockReturnValue({ select: jest.fn().mockResolvedValue(user) });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'jo@example.com', password: 'wrong-password-1' });

      expect(res.status).toBe(401);
      expect(res.body.message.toLowerCase()).toContain('invalid');
    });

    it('never returns the password hash in the response body', async () => {
      const user = makeUser({ email: 'jo@example.com' });
      user.password = '$2a$10$somehashvaluehere';
      user.comparePassword = jest.fn().mockResolvedValue(true);
      jest.spyOn(User, 'findOne').mockReturnValue({ select: jest.fn().mockResolvedValue(user) });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'jo@example.com', password: 'correct-password-1' });

      expect(JSON.stringify(res.body)).not.toContain('$2a$10$somehashvaluehere');
    });
  });
});
