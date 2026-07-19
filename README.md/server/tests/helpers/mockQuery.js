/**
 * Builds a chainable mock resembling a Mongoose Query object: each
 * chain method (sort, select, populate, skip, limit) returns the same
 * mock object (so calls can be chained in any order/combination, just
 * like the real thing), and awaiting the mock resolves to `results` —
 * mirroring how Mongoose Query objects are thenable.
 *
 * Usage: Table.find.mockReturnValue(createMockQuery([tableA, tableB]))
 */
const createMockQuery = (results) => {
  const query = {
    sort: jest.fn(() => query),
    select: jest.fn(() => query),
    populate: jest.fn(() => query),
    skip: jest.fn(() => query),
    limit: jest.fn(() => query),
    then: (resolve, reject) => Promise.resolve(results).then(resolve, reject),
    catch: (reject) => Promise.resolve(results).catch(reject),
  };
  return query;
};

module.exports = { createMockQuery };
