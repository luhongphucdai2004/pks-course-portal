import { z } from 'zod';

/**
 * Danh sách biến môi trường app cần, kèm kiểu dữ liệu và giá trị mặc định.
 * Thiếu biến bắt buộc hoặc sai kiểu -> app dừng ngay khi khởi động.
 */
const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters long'),
  JWT_EXPIRES_IN: z.string().default('1d'),
  FRONTEND_URL: z.url().default('http://localhost:5173'),
});

export type Env = z.infer<typeof envSchema>;

/** Dùng cho option `validate` của ConfigModule. */
export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment variables:\n${details}`);
  }

  return result.data;
}
