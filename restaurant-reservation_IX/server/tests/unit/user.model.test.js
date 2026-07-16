const bcrypt = require('bcryptjs');
const User = require('../../models/user.model');

describe('User model', () => {
  describe('schema validation', () => {
    it('rejects an invalid email format', () => {
      const user = new User({ name: 'Jo', email: 'not-an-email', password: 'longenough1' });
      const err = user.validateSync();
      expect(err.errors.email).toBeDefined();
    });

    it('rejects a password shorter than 8 characters', () => {
      const user = new User({ name: 'Jo', email: 'jo@example.com', password: 'short' });
      const err = user.validateSync();
      expect(err.errors.password).toBeDefined();
    });

    it('rejects a name shorter than 2 characters', () => {
      const user = new User({ name: 'J', email: 'jo@example.com', password: 'longenough1' });
      const err = user.validateSync();
      expect(err.errors.name).toBeDefined();
    });

    it('rejects an invalid role', () => {
      const user = new User({
        name: 'Jo Smith',
        email: 'jo@example.com',
        password: 'longenough1',
        role: 'superadmin',
      });
      const err = user.validateSync();
      expect(err.errors.role).toBeDefined();
    });

    it('accepts a fully valid document', () => {
      const user = new User({ name: 'Jo Smith', email: 'jo@example.com', password: 'longenough1' });
      expect(user.validateSync()).toBeUndefined();
    });

    it('defaults role to "customer"', () => {
      const user = new User({ name: 'Jo Smith', email: 'jo@example.com', password: 'longenough1' });
      expect(user.role).toBe('customer');
    });

    it('lowercases and trims the email', () => {
      const user = new User({
        name: 'Jo Smith',
        email: '  JO@EXAMPLE.COM  ',
        password: 'longenough1',
      });
      expect(user.email).toBe('jo@example.com');
    });
  });

  describe('toJSON output shape', () => {
    it('never includes the password field, even if it was selected', () => {
      const user = new User({ name: 'Jo Smith', email: 'jo@example.com', password: 'longenough1' });
      const json = user.toJSON();
      expect(json).not.toHaveProperty('password');
    });

    it('exposes "id" instead of "_id", and no "__v"', () => {
      const user = new User({ name: 'Jo Smith', email: 'jo@example.com', password: 'longenough1' });
      const json = user.toJSON();
      expect(json).toHaveProperty('id');
      expect(json).not.toHaveProperty('_id');
      expect(json).not.toHaveProperty('__v');
    });
  });

  describe('comparePassword', () => {
    it('returns true for the correct password against its hash', async () => {
      const user = new User({ name: 'Jo Smith', email: 'jo@example.com', password: 'irrelevant1' });
      // Bypass the pre-save hook (which only runs on an actual .save()
      // against a real DB connection) by assigning a real bcrypt hash
      // directly — this isolates comparePassword() as the unit under test.
      user.password = await bcrypt.hash('correct-horse-1', 10);

      await expect(user.comparePassword('correct-horse-1')).resolves.toBe(true);
    });

    it('returns false for an incorrect password', async () => {
      const user = new User({ name: 'Jo Smith', email: 'jo@example.com', password: 'irrelevant1' });
      user.password = await bcrypt.hash('correct-horse-1', 10);

      await expect(user.comparePassword('wrong-password-1')).resolves.toBe(false);
    });

    it('is case-sensitive', async () => {
      const user = new User({ name: 'Jo Smith', email: 'jo@example.com', password: 'irrelevant1' });
      user.password = await bcrypt.hash('CaseSensitive1', 10);

      await expect(user.comparePassword('casesensitive1')).resolves.toBe(false);
    });
  });
});
