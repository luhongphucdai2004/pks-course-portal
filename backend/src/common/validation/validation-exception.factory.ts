import { BadRequestException, ValidationError } from '@nestjs/common';
import type { FieldError } from '../interfaces/api-error.interface.js';

export const VALIDATION_FAILED_MESSAGE = 'Dữ liệu không hợp lệ';

/**
 * Chuyển cây lỗi của class-validator thành danh sách phẳng [{ field, message }].
 * Object lồng nhau dùng dấu chấm: "address.city", mảng: "items.0.name".
 */
export function flattenValidationErrors(
  errors: ValidationError[],
  parentPath = '',
): FieldError[] {
  return errors.flatMap((error) => {
    const field = parentPath ? `${parentPath}.${error.property}` : error.property;

    const ownErrors = Object.entries(error.constraints ?? {}).map(
      ([constraint, message]) => ({
        field,
        // Lỗi "gửi field lạ" (forbidNonWhitelisted) mặc định là tiếng Anh -> đổi sang tiếng Việt
        message:
          constraint === 'whitelistValidation'
            ? `Trường "${field}" không được phép gửi lên`
            : message,
      }),
    );

    return [...ownErrors, ...flattenValidationErrors(error.children ?? [], field)];
  });
}

/** Dùng cho option `exceptionFactory` của ValidationPipe. */
export function validationExceptionFactory(
  errors: ValidationError[],
): BadRequestException {
  return new BadRequestException({
    message: VALIDATION_FAILED_MESSAGE,
    errors: flattenValidationErrors(errors),
  });
}
