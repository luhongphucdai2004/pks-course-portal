import { Prisma } from '../../generated/prisma/client.js';
import {
  DB_UNAVAILABLE_MESSAGE,
  UNKNOWN_CHECK_MESSAGE,
  mapPrismaError,
} from './prisma-error.mapper.js';
import { buildErrorResponse } from './http-exception.filter.js';

/** Tạo lỗi Prisma giống hệt hình dạng thật (đã kiểm tra trên Neon với Prisma 7.10.1 + adapter-pg). */
function prismaError(code: string, cause?: Record<string, unknown>) {
  return new Prisma.PrismaClientKnownRequestError('prisma error', {
    code,
    clientVersion: '7.10.1',
    meta: cause ? { modelName: 'Course', driverAdapterError: { cause } } : undefined,
  });
}

function checkViolation(constraint: string) {
  const message = `new row for relation "courses" violates check constraint "${constraint}"`;
  return prismaError('P2039', {
    kind: 'postgres',
    originalCode: '23514',
    code: '23514',
    originalMessage: message,
    message,
  });
}

describe('mapPrismaError', () => {
  describe('unique violations (P2002)', () => {
    it('maps a duplicate email to 409', () => {
      const error = prismaError('P2002', {
        kind: 'UniqueConstraintViolation',
        originalCode: '23505',
        constraint: { index: 'users_email_key' },
      });
      expect(mapPrismaError(error)).toEqual({ statusCode: 409, message: 'Email đã được sử dụng' });
    });

    it('maps a duplicate enrollment to 409', () => {
      const error = prismaError('P2002', {
        kind: 'UniqueConstraintViolation',
        originalCode: '23505',
        constraint: { index: 'enrollments_user_id_course_id_key' },
      });
      expect(mapPrismaError(error)).toEqual({
        statusCode: 409,
        message: 'Bạn đã ghi danh khóa học này',
      });
    });

    it('recognises the constraint from its fields too', () => {
      const error = prismaError('P2002', { constraint: { fields: ['email'] } });
      expect(mapPrismaError(error)?.message).toBe('Email đã được sử dụng');
    });

    it('uses a generic message for another unique constraint', () => {
      const error = prismaError('P2002', { constraint: { index: 'other_key' } });
      expect(mapPrismaError(error)).toEqual({ statusCode: 409, message: 'Dữ liệu đã tồn tại' });
    });
  });

  it('maps a foreign key / restrict violation (P2003) to 409', () => {
    const error = prismaError('P2003', {
      kind: 'RestrictViolation',
      originalCode: '23001',
      constraint: { index: 'enrollments_course_id_fkey' },
    });
    expect(mapPrismaError(error)).toEqual({
      statusCode: 409,
      message: 'Không thể thực hiện vì dữ liệu đang được sử dụng ở nơi khác',
    });
  });

  it('maps a missing record (P2025) to 404', () => {
    expect(mapPrismaError(prismaError('P2025'))).toEqual({
      statusCode: 404,
      message: 'Không tìm thấy dữ liệu',
    });
  });

  it.each([
    ['P2000', 'Giá trị nhập vào quá dài'],
    ['P2007', 'Giá trị nhập vào không đúng định dạng'],
    ['P2011', 'Thiếu giá trị bắt buộc'],
    ['P2020', 'Giá trị nhập vào vượt quá giới hạn cho phép'],
  ])('maps invalid data (%s) to 400', (code, message) => {
    expect(mapPrismaError(prismaError(code))).toEqual({ statusCode: 400, message });
  });

  describe('CHECK constraint violations (Postgres 23514)', () => {
    it.each([
      [
        'courses_enrolled_count_within_capacity_check',
        409,
        'Số học viên ghi danh không được vượt quá sĩ số tối đa của khóa học',
      ],
      ['courses_capacity_positive_check', 400, 'Sĩ số tối đa phải lớn hơn 0'],
      ['courses_fee_non_negative_check', 400, 'Học phí không được âm'],
      ['courses_enrolled_count_non_negative_check', 409, 'Số học viên đã ghi danh không hợp lệ'],
    ])('maps %s to %i', (constraint, statusCode, message) => {
      expect(mapPrismaError(checkViolation(constraint))).toEqual({ statusCode, message });
    });

    it('maps an unknown CHECK constraint to 400 with a generic message', () => {
      expect(mapPrismaError(checkViolation('some_new_check'))).toEqual({
        statusCode: 400,
        message: UNKNOWN_CHECK_MESSAGE,
      });
    });

    it('also works when the error comes from a raw query (P2010)', () => {
      const error = prismaError('P2010', {
        originalCode: '23514',
        originalMessage: 'violates check constraint "courses_fee_non_negative_check"',
      });
      expect(mapPrismaError(error)?.message).toBe('Học phí không được âm');
    });
  });

  describe('database unavailable', () => {
    it.each(['P1001', 'P1017', 'P2024', 'P2028'])('maps %s to 503', (code) => {
      expect(mapPrismaError(prismaError(code))).toEqual({
        statusCode: 503,
        message: DB_UNAVAILABLE_MESSAGE,
      });
    });

    it('maps a connection terminated by the server (Postgres 57P01) to 503', () => {
      const error = prismaError('P2039', {
        kind: 'postgres',
        originalCode: '57P01',
        originalMessage: 'terminating connection due to administrator command',
      });
      expect(mapPrismaError(error)?.statusCode).toBe(503);
    });

    it('maps an initialization error to 503', () => {
      const error = new Prisma.PrismaClientInitializationError("Can't reach database", '7.10.1');
      expect(mapPrismaError(error)?.statusCode).toBe(503);
    });
  });

  describe('not mapped (filter answers 500 and logs it)', () => {
    it('returns null for an unexpected Prisma error', () => {
      const error = prismaError('P2039', { originalCode: '42P01', originalMessage: 'relation does not exist' });
      expect(mapPrismaError(error)).toBeNull();
    });

    it('returns null for a non-Prisma error', () => {
      expect(mapPrismaError(new Error('boom'))).toBeNull();
    });
  });
});

describe('buildErrorResponse with Prisma errors', () => {
  it('returns the shared error format for a CHECK violation (not a 500)', () => {
    expect(buildErrorResponse(checkViolation('courses_capacity_positive_check'))).toEqual({
      success: false,
      statusCode: 400,
      message: 'Sĩ số tối đa phải lớn hơn 0',
      errors: [],
    });
  });

  it('still answers 500 for an unexpected Prisma error', () => {
    const error = prismaError('P2039', { originalCode: '42P01' });
    expect(buildErrorResponse(error).statusCode).toBe(500);
  });
});
