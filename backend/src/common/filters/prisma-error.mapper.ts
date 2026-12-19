import { HttpStatus } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';

export interface MappedPrismaError {
  statusCode: number;
  message: string;
}

/** Thông tin lỗi gốc do driver adapter (pg) gắn vào `meta.driverAdapterError.cause`. */
interface DriverErrorCause {
  kind?: string;
  originalCode?: string;
  code?: string;
  message?: string;
  originalMessage?: string;
  constraint?: { index?: string; fields?: string[] };
}

export const DB_UNAVAILABLE_MESSAGE =
  'Không kết nối được cơ sở dữ liệu, vui lòng thử lại sau';
export const UNKNOWN_CHECK_MESSAGE = 'Dữ liệu vi phạm ràng buộc của hệ thống';

/** Câu lỗi cho từng ràng buộc UNIQUE (theo tên index trong migration). */
const UNIQUE_MESSAGES: Record<string, string> = {
  users_email_key: 'Email đã được sử dụng',
  enrollments_user_id_course_id_key: 'Bạn đã ghi danh khóa học này',
};

/** Câu lỗi cho từng ràng buộc CHECK (tên đặt trong file migration init). */
const CHECK_MESSAGES: Record<string, MappedPrismaError> = {
  courses_enrolled_count_within_capacity_check: {
    statusCode: HttpStatus.CONFLICT,
    message: 'Số học viên ghi danh không được vượt quá sĩ số tối đa của khóa học',
  },
  courses_capacity_positive_check: {
    statusCode: HttpStatus.BAD_REQUEST,
    message: 'Sĩ số tối đa phải lớn hơn 0',
  },
  courses_fee_non_negative_check: {
    statusCode: HttpStatus.BAD_REQUEST,
    message: 'Học phí không được âm',
  },
  courses_enrolled_count_non_negative_check: {
    statusCode: HttpStatus.CONFLICT,
    message: 'Số học viên đã ghi danh không hợp lệ',
  },
};

/** Mã Postgres: vi phạm CHECK constraint. */
const PG_CHECK_VIOLATION = '23514';
/** Mã Postgres khi kết nối bị server đóng (vd Neon khởi động lại / ngắt kết nối nhàn rỗi). */
const PG_CONNECTION_CODES = new Set(['57P01', '57P02', '57P03', '08000', '08003', '08006']);
/** Mã Prisma liên quan tới kết nối / quá tải / transaction hết hạn. */
const PRISMA_UNAVAILABLE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024', 'P2028', 'P2037']);

const BAD_REQUEST_CODES: Record<string, string> = {
  P2000: 'Giá trị nhập vào quá dài',
  P2007: 'Giá trị nhập vào không đúng định dạng',
  P2011: 'Thiếu giá trị bắt buộc',
  P2020: 'Giá trị nhập vào vượt quá giới hạn cho phép',
};

/**
 * Chuyển lỗi Prisma DỰ ĐOÁN ĐƯỢC thành { statusCode, message } tiếng Việt.
 * Trả về null nếu không phải lỗi Prisma hoặc là lỗi không lường trước
 * (khi đó exception filter trả 500 và ghi log, vì đó thường là bug).
 */
export function mapPrismaError(exception: unknown): MappedPrismaError | null {
  if (exception instanceof Prisma.PrismaClientInitializationError) {
    return { statusCode: HttpStatus.SERVICE_UNAVAILABLE, message: DB_UNAVAILABLE_MESSAGE };
  }

  if (!(exception instanceof Prisma.PrismaClientKnownRequestError)) {
    return null;
  }

  const cause = getDriverCause(exception);
  const pgCode = cause?.originalCode ?? cause?.code;

  switch (exception.code) {
    case 'P2002':
      return { statusCode: HttpStatus.CONFLICT, message: uniqueMessage(cause) };
    case 'P2003':
      return {
        statusCode: HttpStatus.CONFLICT,
        message: 'Không thể thực hiện vì dữ liệu đang được sử dụng ở nơi khác',
      };
    case 'P2025':
      return { statusCode: HttpStatus.NOT_FOUND, message: 'Không tìm thấy dữ liệu' };
  }

  if (BAD_REQUEST_CODES[exception.code]) {
    return { statusCode: HttpStatus.BAD_REQUEST, message: BAD_REQUEST_CODES[exception.code] };
  }

  // Prisma 7 không có mã riêng cho CHECK: lỗi rơi vào P2039 (hoặc P2010 với raw query),
  // mã gốc 23514 và tên ràng buộc nằm trong driverAdapterError.cause.
  if (pgCode === PG_CHECK_VIOLATION) {
    const constraint = checkConstraintName(cause);
    const known = constraint ? CHECK_MESSAGES[constraint] : undefined;
    return known ?? { statusCode: HttpStatus.BAD_REQUEST, message: UNKNOWN_CHECK_MESSAGE };
  }

  if (
    PRISMA_UNAVAILABLE_CODES.has(exception.code) ||
    (pgCode && PG_CONNECTION_CODES.has(pgCode))
  ) {
    return { statusCode: HttpStatus.SERVICE_UNAVAILABLE, message: DB_UNAVAILABLE_MESSAGE };
  }

  return null;
}

function getDriverCause(
  exception: Prisma.PrismaClientKnownRequestError,
): DriverErrorCause | undefined {
  const driverError = exception.meta?.driverAdapterError as
    | { cause?: DriverErrorCause }
    | undefined;
  return driverError?.cause;
}

function uniqueMessage(cause: DriverErrorCause | undefined): string {
  const index = cause?.constraint?.index;
  if (index && UNIQUE_MESSAGES[index]) {
    return UNIQUE_MESSAGES[index];
  }
  const fields = cause?.constraint?.fields ?? [];
  if (fields.includes('email')) {
    return UNIQUE_MESSAGES.users_email_key;
  }
  if (fields.includes('user_id') && fields.includes('course_id')) {
    return UNIQUE_MESSAGES.enrollments_user_id_course_id_key;
  }
  return 'Dữ liệu đã tồn tại';
}

/** Lấy tên ràng buộc từ câu lỗi Postgres: ... violates check constraint "ten_rang_buoc" */
function checkConstraintName(cause: DriverErrorCause | undefined): string | undefined {
  const text = cause?.originalMessage ?? cause?.message ?? '';
  return /check constraint "([^"]+)"/.exec(text)?.[1];
}
