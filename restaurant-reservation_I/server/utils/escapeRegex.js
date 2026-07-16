/**
 * Escapes regex special characters in user-supplied search input before
 * building a RegExp from it. Without this, a search string containing
 * characters like `.*`, `(`, or `\` could break the query or, in a
 * worst case, be crafted to cause pathological backtracking.
 */
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = escapeRegex;
