import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import type {
  ApiErrorResponse,
  FieldError,
} from '../interfaces/api-error.interface.js';
import { mapPrismaError } from './prisma-error.mapper.js';

export const INTERNAL_ERROR_MESSAGE = 'Lỗi hệ thống, vui lòng thử lại sau';
export const INVALID_JSON_MESSAGE = 'Body JSON không hợp lệ';

/**
 * Chuyển một lỗi bất kỳ thành cấu trúc lỗi chung.
 * Tách thành hàm riêng để dễ viết unit test.
 */
export function buildErrorResponse(exception: unknown): ApiErrorResponse {
  if (!(exception instanceof HttpException)) {
    // Lỗi Prisma dự đoán được (trùng, vi phạm ràng buộc, mất kết nối...) -> status + câu tiếng Việt
    const prismaError = mapPrismaError(exception);
    if (prismaError) {
      return { success: false, ...prismaError, errors: [] };
    }
    return {
      success: false,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: INTERNAL_ERROR_MESSAGE, // không gửi chi tiết lỗi nội bộ ra ngoài
      errors: [],
    };
  }

  const statusCode = exception.getStatus();

  // Express gắn lỗi gốc vào `cause` khi body không phải JSON hợp lệ
  if (isJsonParseError(exception)) {
    return { success: false, statusCode, message: INVALID_JSON_MESSAGE, errors: [] };
  }

  const body = exception.getResponse();

  let message: string;
  let errors: FieldError[] = [];

  if (typeof body === 'string') {
    message = body;
  } else {
    const { message: rawMessage, errors: rawErrors } = body as {
      message?: string | string[];
      errors?: unknown;
    };
    message = Array.isArray(rawMessage)
      ? rawMessage.join('; ')
      : (rawMessage ?? exception.message);
    if (Array.isArray(rawErrors)) {
      errors = rawErrors as FieldError[];
    }
  }

  return { success: false, statusCode, message: translateMessage(statusCode, message), errors };
}

function isJsonParseError(exception: HttpException): boolean {
  const cause = exception.cause as { type?: string } | undefined;
  return cause?.type === 'entity.parse.failed';
}

/** Đổi câu tiếng Anh mặc định của NestJS khi gọi sai URL sang tiếng Việt. */
function translateMessage(statusCode: number, message: string): string {
  // NestJS: "Cannot GET /api/abc"
  const routeNotFound = /^Cannot (\w+) (.+)$/.exec(message);
  if (statusCode === 404 && routeNotFound) {
    return `Không tìm thấy đường dẫn ${routeNotFound[1]} ${routeNotFound[2]}`;
  }
  return message;
}

/** Bắt MỌI lỗi (kể cả lỗi không phải HttpException) và trả về cấu trúc lỗi chung. */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const errorBody = buildErrorResponse(exception);

    if (errorBody.statusCode >= 500) {
      // Chi tiết lỗi chỉ ghi vào log của server
      this.logger.error(exception instanceof Error ? exception.stack : exception);
    }

    response.status(errorBody.statusCode).json(errorBody);
  }
}
