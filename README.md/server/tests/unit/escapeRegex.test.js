const escapeRegex = require('../../utils/escapeRegex');

describe('escapeRegex', () => {
  it('escapes regex metacharacters so they are treated literally', () => {
    const escaped = escapeRegex('a.b*c');
    const regex = new RegExp(escaped);
    expect(regex.test('a.b*c')).toBe(true);
    expect(regex.test('axbyc')).toBe(false); // would match if "." and "*" weren't escaped
  });

  it('escapes parentheses used for grouping', () => {
    const escaped = escapeRegex('(admin)');
    const regex = new RegExp(escaped);
    expect(regex.test('(admin)')).toBe(true);
    expect(regex.test('admin')).toBe(false);
  });

  it('leaves plain alphanumeric search terms unchanged', () => {
    expect(escapeRegex('alice smith')).toBe('alice smith');
  });

  it('escapes a string that looks like it is trying to break out of the pattern', () => {
    const malicious = '.*';
    const escaped = escapeRegex(malicious);
    const regex = new RegExp(escaped);
    // Without escaping, ".*" would match everything; escaped, it only
    // matches the literal two-character string ".*"
    expect(regex.test('anything at all')).toBe(false);
    expect(regex.test('.*')).toBe(true);
  });
});
