import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { User } from '../generated/prisma/client.js';

/** User KHÔNG có password: kiểu dùng cho mọi dữ liệu trả ra ngoài. */
export type SafeUser = Omit<User, 'password'>;

export interface CreateUserInput {
  fullName: string;
  email: string;
  /** Mật khẩu ĐÃ được hash (bcrypt) ở AuthService. */
  passwordHash: string;
}

/** Không lấy cột password từ database. */
const OMIT_PASSWORD = { password: true } as const;

/** Chuẩn hóa email: bỏ khoảng trắng 2 đầu + chữ thường, để "An@Gmail.com" và "an@gmail.com" là một. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Trả về user KÈM password hash. CHỈ dùng khi đăng nhập để so sánh mật khẩu,
   * không bao giờ trả kết quả này ra API.
   */
  findByEmailWithPassword(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email: normalizeEmail(email) },
    });
  }

  findById(id: number): Promise<SafeUser | null> {
    return this.prisma.user.findUnique({
      where: { id },
      omit: OMIT_PASSWORD,
    });
  }

  /** Tạo user mới (role mặc định STUDENT theo schema). Trùng email -> Prisma P2002 -> filter trả 409. */
  create(input: CreateUserInput): Promise<SafeUser> {
    return this.prisma.user.create({
      data: {
        fullName: input.fullName.trim(),
        email: normalizeEmail(input.email),
        password: input.passwordHash,
      },
      omit: OMIT_PASSWORD,
    });
  }
}
