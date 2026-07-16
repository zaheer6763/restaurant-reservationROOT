const User = require('../models/user.model');
const { ROLES } = require('../config/constants');
const logger = require('../utils/logger');

/**
 * Creates a default admin account from env vars, if one doesn't
 * already exist. This is the ONLY way an admin account gets created —
 * the public /register endpoint always assigns the CUSTOMER role, on
 * purpose, so a request body can never self-escalate to admin.
 */
const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || 'Admin';

  if (!email || !password) {
    logger.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set — skipping admin seed.');
    return;
  }

  const existing = await User.findOne({ email });
  if (existing) {
    logger.info(`Admin account already exists (${email}) — skipping.`);
    return;
  }

  await User.create({ name, email, password, role: ROLES.ADMIN });
  logger.info(`Admin account created: ${email}`);
};

module.exports = seedAdmin;
