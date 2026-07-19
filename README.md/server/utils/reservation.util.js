/**
 * Pure, DB-free helpers for reservation date/time math. Kept separate
 * from the model and service so the core rules (duration, overlap,
 * time format) live in exactly one place and can be unit-tested in
 * isolation.
 */

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/; // 24-hour "HH:mm"

/**
 * Fixed reservation length, per spec. Not configurable per-booking —
 * every reservation occupies exactly this many minutes.
 */
const RESERVATION_DURATION_MINUTES = 90;

const parseTimeToMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const minutesToTime = (totalMinutes) => {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

/**
 * Computes the reservation's end time from its start time using the
 * fixed 90-minute duration. Returns null if that would roll past
 * midnight (a single reservation can't span two calendar days here).
 */
const computeEndTime = (startTime) => {
  const endMinutes = parseTimeToMinutes(startTime) + RESERVATION_DURATION_MINUTES;
  if (endMinutes >= 24 * 60) return null;
  return minutesToTime(endMinutes);
};

/**
 * Strips the time component off a date, normalized to UTC midnight, so
 * reservationDate can be compared/queried by exact equality instead of
 * a day-range query. Returns null for an unparseable input.
 */
const normalizeDateOnly = (dateInput) => {
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
};

/**
 * The exact overlap rule from the spec:
 *   existingStart < newEnd AND newStart < existingEnd
 * Works directly on zero-padded "HH:mm" strings since lexicographic
 * comparison matches chronological order for that format.
 */
const isOverlapping = (existingStart, existingEnd, newStart, newEnd) => {
  return existingStart < newEnd && newStart < existingEnd;
};

/**
 * True if the given (already-normalized) date + start time has
 * already passed, relative to the server's current UTC time.
 */
const isPastDateTime = (normalizedDate, startTime) => {
  const now = new Date();
  const today = normalizeDateOnly(now);

  if (normalizedDate < today) return true;
  if (normalizedDate.getTime() > today.getTime()) return false;

  const nowMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  return parseTimeToMinutes(startTime) <= nowMinutes;
};

/**
 * The current time of day as "HH:mm", in UTC — used to determine
 * whether a reservation's window contains "right now" (e.g. the admin
 * dashboard's occupied-tables count).
 */
const formatTimeUTC = (date) => {
  const hours = String(date.getUTCHours()).padStart(2, '0');
  const minutes = String(date.getUTCMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

module.exports = {
  TIME_REGEX,
  RESERVATION_DURATION_MINUTES,
  parseTimeToMinutes,
  minutesToTime,
  computeEndTime,
  normalizeDateOnly,
  isOverlapping,
  isPastDateTime,
  formatTimeUTC,
};
