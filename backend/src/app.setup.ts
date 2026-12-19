import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './config/env.validation.js';

/**
 * Cấu hình dùng chung cho app thật (main.ts) và test e2e,
 * để test chạy giống hệt app thật.
 */
export function configureApp(app: INestApplication): void {
  const config = app.get(ConfigService<Env, true>);

  app.setGlobalPrefix('api');

  app.enableCors({
    origin: config.get('FRONTEND_URL', { infer: true }),
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // bỏ các field không khai báo trong DTO
      forbidNonWhitelisted: true, // gửi field lạ -> báo lỗi 400
      transform: true, // chuyển body/query thành instance của DTO (vd "1" -> 1)
    }),
  );
}
