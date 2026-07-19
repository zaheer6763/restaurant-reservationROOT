const ApiError = require('../utils/ApiError');

/**
 * Generic request validator. Pass a Zod schema shaped like:
 *   { body: z.object({...}), params: z.object({...}), query: z.object({...}) }
 * Only the keys you provide are validated/replaced; others pass through untouched.
 *
 * Usage: router.post('/', validate(createReservationSchema), controller.create)
 */
const validate = (schema) => (req, res, next) => {
  const toValidate = ['body', 'params', 'query'].filter((key) => schema[key]);

  const errors = [];

  toValidate.forEach((key) => {
    const result = schema[key].safeParse(req[key]);
    if (!result.success) {
      result.error.issues.forEach((issue) => {
        errors.push({ field: `${key}.${issue.path.join('.')}`, message: issue.message });
      });
    } else {
      req[key] = result.data;
    }
  });

  if (errors.length > 0) {
    return next(ApiError.badRequest('Validation failed', errors));
  }

  return next();
};

module.exports = validate;
