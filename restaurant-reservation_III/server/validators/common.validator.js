const { z } = require('zod');

/**
 * Generic, reusable validation building blocks shared across resource
 * validators. These are structural (Mongo ObjectId shape, pagination
 * query params) — not tied to any business domain.
 */

const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

const paginationQuery = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  sort: z.string().optional(),
});

const idParam = z.object({
  id: objectId,
});

module.exports = { objectId, paginationQuery, idParam };
