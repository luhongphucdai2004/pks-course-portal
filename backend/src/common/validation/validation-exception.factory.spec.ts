import { BadRequestException } from '@nestjs/common';
import { Type } from 'class-transformer';
import { plainToInstance } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  MinLength,
  ValidateNested,
  validate,
} from 'class-validator';
import {
  VALIDATION_FAILED_MESSAGE,
  flattenValidationErrors,
  validationExceptionFactory,
} from './validation-exception.factory.js';

class AddressDto {
  @IsNotEmpty({ message: 'Thành phố không được để trống' })
  city: string;
}

class SampleDto {
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email: string;

  @MinLength(6, { message: 'Mật khẩu tối thiểu 6 ký tự' })
  password: string;

  @ValidateNested()
  @Type(() => AddressDto)
  address: AddressDto;
}

async function validateSample(plain: object) {
  return validate(plainToInstance(SampleDto, plain), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
}

describe('validation exception factory', () => {
  it('flattens errors into { field, message } items', async () => {
    const errors = await validateSample({
      email: 'abc',
      password: '123',
      address: { city: 'Hà Nội' },
    });

    expect(flattenValidationErrors(errors)).toEqual([
      { field: 'email', message: 'Email không hợp lệ' },
      { field: 'password', message: 'Mật khẩu tối thiểu 6 ký tự' },
    ]);
  });

  it('uses a dotted path for nested objects', async () => {
    const errors = await validateSample({
      email: 'a@b.com',
      password: '123456',
      address: { city: '' },
    });

    expect(flattenValidationErrors(errors)).toEqual([
      { field: 'address.city', message: 'Thành phố không được để trống' },
    ]);
  });

  it('translates the unknown-field error into Vietnamese', async () => {
    const errors = await validateSample({
      email: 'a@b.com',
      password: '123456',
      address: { city: 'Huế' },
      role: 'ADMIN',
    });

    expect(flattenValidationErrors(errors)).toEqual([
      { field: 'role', message: 'Trường "role" không được phép gửi lên' },
    ]);
  });

  it('returns a BadRequestException carrying the message and errors', async () => {
    const errors = await validateSample({
      email: 'abc',
      password: '123456',
      address: { city: 'Huế' },
    });

    const exception = validationExceptionFactory(errors);

    expect(exception).toBeInstanceOf(BadRequestException);
    expect(exception.getResponse()).toEqual({
      message: VALIDATION_FAILED_MESSAGE,
      errors: [{ field: 'email', message: 'Email không hợp lệ' }],
    });
  });
});
