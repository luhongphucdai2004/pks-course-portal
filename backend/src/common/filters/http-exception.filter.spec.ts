import {
  ArgumentsHost,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  HttpExceptionFilter,
  INTERNAL_ERROR_MESSAGE,
  INVALID_JSON_MESSAGE,
  buildErrorResponse,
} from './http-exception.filter.js';

describe('buildErrorResponse', () => {
  it('keeps the status and message of a Nest exception', () => {
    expect(
      buildErrorResponse(new ConflictException('Email đã tồn tại')),
    ).toEqual({
      success: false,
      statusCode: 409,
      message: 'Email đã tồn tại',
      errors: [],
    });
  });

  it('keeps the field errors produced by the validation pipe', () => {
    const exception = new BadRequestException({
      message: 'Dữ liệu không hợp lệ',
      errors: [{ field: 'email', message: 'Email không hợp lệ' }],
    });

    expect(buildErrorResponse(exception)).toEqual({
      success: false,
      statusCode: 400,
      message: 'Dữ liệu không hợp lệ',
      errors: [{ field: 'email', message: 'Email không hợp lệ' }],
    });
  });

  it('joins an array message into one string', () => {
    const exception = new BadRequestException(['a is wrong', 'b is wrong']);

    expect(buildErrorResponse(exception).message).toBe('a is wrong; b is wrong');
  });

  it('translates the default "Cannot GET /x" 404 into Vietnamese', () => {
    expect(
      buildErrorResponse(new NotFoundException('Cannot GET /api/abc')),
    ).toMatchObject({
      statusCode: 404,
      message: 'Không tìm thấy đường dẫn GET /api/abc',
    });
  });

  it('translates a malformed JSON body error (from Express) into Vietnamese', () => {
    const cause = Object.assign(new SyntaxError('Unexpected end of JSON input'), {
      type: 'entity.parse.failed',
    });
    const exception = new BadRequestException('Unexpected end of JSON input', { cause });

    expect(buildErrorResponse(exception)).toEqual({
      success: false,
      statusCode: 400,
      message: INVALID_JSON_MESSAGE,
      errors: [],
    });
  });

  it('keeps a custom message that mentions JSON untouched', () => {
    expect(
      buildErrorResponse(new BadRequestException('File JSON thiếu trường name'))
        .message,
    ).toBe('File JSON thiếu trường name');
  });

  it('keeps a custom 404 message untouched', () => {
    expect(
      buildErrorResponse(new NotFoundException('Không tìm thấy khóa học'))
        .message,
    ).toBe('Không tìm thấy khóa học');
  });

  it('uses the default message when none is given', () => {
    expect(buildErrorResponse(new ForbiddenException())).toMatchObject({
      statusCode: 403,
      message: 'Forbidden',
    });
  });

  it('turns an unknown error into a 500 without leaking details', () => {
    const body = buildErrorResponse(new Error('connection string leaked'));

    expect(body).toEqual({
      success: false,
      statusCode: 500,
      message: INTERNAL_ERROR_MESSAGE,
      errors: [],
    });
    expect(JSON.stringify(body)).not.toContain('leaked');
  });
});

describe('HttpExceptionFilter', () => {
  function createHost() {
    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };
    const host = {
      switchToHttp: () => ({ getResponse: () => response }),
    } as unknown as ArgumentsHost;
    return { host, response };
  }

  it('writes the status code and the error body to the response', () => {
    const { host, response } = createHost();

    new HttpExceptionFilter().catch(new NotFoundException('Không tìm thấy'), host);

    expect(response.status).toHaveBeenCalledWith(404);
    expect(response.json).toHaveBeenCalledWith({
      success: false,
      statusCode: 404,
      message: 'Không tìm thấy',
      errors: [],
    });
  });

  it('answers 500 for an unknown error', () => {
    const { host, response } = createHost();
    const filter = new HttpExceptionFilter();
    // Ẩn log lỗi trong lúc chạy test
    vi.spyOn(filter['logger'], 'error').mockImplementation(() => undefined);

    filter.catch(new Error('boom'), host);

    expect(response.status).toHaveBeenCalledWith(500);
  });
});
