const crypto = require('crypto');

/**
 * Attaches a short request ID to every request (req.id), echoes it back
 * as an X-Request-Id response header, and honors an inbound X-Request-Id
 * if the client/proxy already set one — so a single request can be
 * traced across load balancer, app, and log aggregator without relying
 * on timestamp-guessing. Assigned before Morgan/Winston log anything,
 * so every log line for a request can be correlated by this ID.
 */
const requestId = (req, res, next) => {
  req.id = req.headers['x-request-id'] || crypto.randomUUID();
  res.setHeader('X-Request-Id', req.id);
  next();
};

module.exports = requestId;
