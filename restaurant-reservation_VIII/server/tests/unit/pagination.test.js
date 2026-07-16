const { getPagination, buildPaginationMeta } = require('../../utils/pagination');

describe('pagination utils', () => {
  describe('getPagination', () => {
    it('page 1 has no skip', () => {
      expect(getPagination({ page: 1, limit: 20 })).toEqual({ skip: 0, limit: 20 });
    });

    it('computes skip correctly for later pages', () => {
      expect(getPagination({ page: 3, limit: 10 })).toEqual({ skip: 20, limit: 10 });
    });

    it('defaults to page 1, limit 20 when not provided', () => {
      expect(getPagination({})).toEqual({ skip: 0, limit: 20 });
    });
  });

  describe('buildPaginationMeta', () => {
    it('computes totalPages as ceil(total / limit)', () => {
      const meta = buildPaginationMeta({ page: 1, limit: 20, total: 45 });
      expect(meta.totalPages).toBe(3);
    });

    it('page 1 of many has hasNextPage but not hasPrevPage', () => {
      const meta = buildPaginationMeta({ page: 1, limit: 20, total: 45 });
      expect(meta.hasNextPage).toBe(true);
      expect(meta.hasPrevPage).toBe(false);
    });

    it('the last page has hasPrevPage but not hasNextPage', () => {
      const meta = buildPaginationMeta({ page: 3, limit: 20, total: 45 });
      expect(meta.hasNextPage).toBe(false);
      expect(meta.hasPrevPage).toBe(true);
    });

    it('a middle page has both hasNextPage and hasPrevPage', () => {
      const meta = buildPaginationMeta({ page: 2, limit: 20, total: 45 });
      expect(meta.hasNextPage).toBe(true);
      expect(meta.hasPrevPage).toBe(true);
    });

    it('zero total results in zero totalPages, not NaN or Infinity', () => {
      const meta = buildPaginationMeta({ page: 1, limit: 20, total: 0 });
      expect(meta.totalPages).toBe(0);
    });
  });
});
