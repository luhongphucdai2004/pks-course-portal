import { formatDateVN } from './date.util.js';

describe('formatDateVN', () => {
  it('formats a date as YYYY-MM-DD', () => {
    expect(formatDateVN(new Date('2026-03-05T03:00:00Z'))).toBe('2026-03-05');
  });

  it('uses Vietnam time (UTC+7): 17:30 UTC is already the next day in Vietnam', () => {
    expect(formatDateVN(new Date('2026-12-18T17:30:00Z'))).toBe('2026-12-19');
  });

  it('keeps the same day just before midnight in Vietnam (16:59 UTC = 23:59 VN)', () => {
    expect(formatDateVN(new Date('2026-12-18T16:59:59Z'))).toBe('2026-12-18');
  });

  it('accepts an ISO string', () => {
    expect(formatDateVN('2026-01-01T00:00:00Z')).toBe('2026-01-01');
  });

  it('throws on an invalid date', () => {
    expect(() => formatDateVN('not-a-date')).toThrow(RangeError);
  });
});
