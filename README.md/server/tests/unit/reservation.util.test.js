const {
  parseTimeToMinutes,
  minutesToTime,
  computeEndTime,
  normalizeDateOnly,
  isOverlapping,
  isPastDateTime,
  formatTimeUTC,
  RESERVATION_DURATION_MINUTES,
  TIME_REGEX,
} = require('../../utils/reservation.util');

describe('reservation.util', () => {
  describe('RESERVATION_DURATION_MINUTES', () => {
    it('is fixed at 90 minutes, per spec', () => {
      expect(RESERVATION_DURATION_MINUTES).toBe(90);
    });
  });

  describe('parseTimeToMinutes / minutesToTime', () => {
    it('converts "00:00" to 0 minutes', () => {
      expect(parseTimeToMinutes('00:00')).toBe(0);
    });

    it('converts "18:30" to 1110 minutes', () => {
      expect(parseTimeToMinutes('18:30')).toBe(1110);
    });

    it('round-trips minutesToTime(parseTimeToMinutes(x)) === x', () => {
      ['00:00', '09:05', '13:45', '23:59'].forEach((time) => {
        expect(minutesToTime(parseTimeToMinutes(time))).toBe(time);
      });
    });

    it('pads single-digit hours/minutes with a leading zero', () => {
      expect(minutesToTime(65)).toBe('01:05');
    });
  });

  describe('computeEndTime', () => {
    it('adds exactly 90 minutes to the start time', () => {
      expect(computeEndTime('18:00')).toBe('19:30');
      expect(computeEndTime('00:00')).toBe('01:30');
    });

    it('returns null when the 90-minute window would roll into the next day', () => {
      expect(computeEndTime('22:31')).toBeNull();
      expect(computeEndTime('23:00')).toBeNull();
      expect(computeEndTime('23:59')).toBeNull();
    });

    it('treats exactly midnight (24:00) as also invalid, not a wraparound', () => {
      // 22:30 + 90min = 24:00 exactly -> still rejected, the boundary is inclusive
      expect(computeEndTime('22:30')).toBeNull();
    });

    it('the last valid start time is 22:29 (ends at 23:59)', () => {
      expect(computeEndTime('22:29')).toBe('23:59');
    });
  });

  describe('TIME_REGEX', () => {
    it.each(['00:00', '09:05', '18:30', '23:59'])('accepts valid 24-hour time "%s"', (time) => {
      expect(TIME_REGEX.test(time)).toBe(true);
    });

    it.each(['24:00', '9:00', '18:60', '18:5', 'noon', '', '18:00:00'])(
      'rejects invalid time "%s"',
      (time) => {
        expect(TIME_REGEX.test(time)).toBe(false);
      }
    );
  });

  describe('normalizeDateOnly', () => {
    it('strips the time component, returning UTC midnight', () => {
      const result = normalizeDateOnly('2026-08-01T15:45:00Z');
      expect(result.toISOString()).toBe('2026-08-01T00:00:00.000Z');
    });

    it('handles a date-only string the same way', () => {
      const result = normalizeDateOnly('2026-08-01');
      expect(result.toISOString()).toBe('2026-08-01T00:00:00.000Z');
    });

    it('returns null for an unparseable date', () => {
      expect(normalizeDateOnly('not-a-date')).toBeNull();
    });

    it('two different times on the same day normalize to the same instant', () => {
      const a = normalizeDateOnly('2026-08-01T01:00:00Z');
      const b = normalizeDateOnly('2026-08-01T23:00:00Z');
      expect(a.getTime()).toBe(b.getTime());
    });
  });

  describe('isOverlapping — exact spec rule: existingStart < newEnd AND newStart < existingEnd', () => {
    it('detects a partial overlap', () => {
      expect(isOverlapping('18:00', '19:30', '18:30', '20:00')).toBe(true);
    });

    it('treats back-to-back slots (touching endpoints) as NOT overlapping', () => {
      expect(isOverlapping('18:00', '19:30', '19:30', '21:00')).toBe(false);
    });

    it('treats a slot ending exactly when another starts as NOT overlapping', () => {
      expect(isOverlapping('18:00', '19:30', '16:00', '18:00')).toBe(false);
    });

    it('detects the new slot fully inside the existing slot', () => {
      expect(isOverlapping('18:00', '19:30', '18:15', '19:00')).toBe(true);
    });

    it('detects the existing slot fully inside the new slot', () => {
      expect(isOverlapping('18:15', '19:00', '18:00', '19:30')).toBe(true);
    });

    it('detects identical slots as overlapping', () => {
      expect(isOverlapping('18:00', '19:30', '18:00', '19:30')).toBe(true);
    });

    it('detects two disjoint slots as NOT overlapping', () => {
      expect(isOverlapping('12:00', '13:30', '18:00', '19:30')).toBe(false);
    });
  });

  describe('isPastDateTime', () => {
    const today = normalizeDateOnly(new Date());

    it('a date before today is always past', () => {
      const yesterday = new Date(today);
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);
      expect(isPastDateTime(yesterday, '10:00')).toBe(true);
    });

    it('a date after today is never past, regardless of time', () => {
      const tomorrow = new Date(today);
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
      expect(isPastDateTime(tomorrow, '00:01')).toBe(false);
    });

    it('today at 00:00 is in the past (unless run at exactly midnight)', () => {
      expect(isPastDateTime(today, '00:00')).toBe(true);
    });

    it('today at 23:59 is not yet past (unless run at 23:59)', () => {
      const now = new Date();
      if (now.getUTCHours() === 23 && now.getUTCMinutes() === 59) {
        return; // avoid a flaky assertion in the exact edge-of-day minute
      }
      expect(isPastDateTime(today, '23:59')).toBe(false);
    });
  });

  describe('formatTimeUTC', () => {
    it('formats a Date as zero-padded "HH:mm" in UTC', () => {
      const date = new Date(Date.UTC(2026, 0, 1, 9, 5));
      expect(formatTimeUTC(date)).toBe('09:05');
    });

    it('pads both hours and minutes independently', () => {
      const date = new Date(Date.UTC(2026, 0, 1, 0, 0));
      expect(formatTimeUTC(date)).toBe('00:00');
    });
  });
});
