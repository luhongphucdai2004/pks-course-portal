const VN_TIME_ZONE = 'Asia/Ho_Chi_Minh';

const vnDateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: VN_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Định dạng ngày thành "YYYY-MM-DD" theo giờ Việt Nam (UTC+7).
 * Vd: 2026-12-18T17:30:00Z (UTC) -> "2026-12-19" vì ở VN đã là 00:30 ngày 19.
 * Ngày không hợp lệ -> ném RangeError.
 */
export function formatDateVN(date: Date | string): string {
  const parts = vnDateFormatter.formatToParts(new Date(date));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;

  return `${get('year')}-${get('month')}-${get('day')}`;
}
