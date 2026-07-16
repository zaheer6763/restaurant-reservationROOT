/**
 * Builds Mongoose skip/limit values and a response-friendly meta object
 * from validated pagination query params ({ page, limit }).
 */
const getPagination = ({ page = 1, limit = 20 }) => {
  const skip = (page - 1) * limit;
  return { skip, limit };
};

const buildPaginationMeta = ({ page = 1, limit = 20, total = 0 }) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit) || 0,
  hasNextPage: page * limit < total,
  hasPrevPage: page > 1,
});

module.exports = { getPagination, buildPaginationMeta };
