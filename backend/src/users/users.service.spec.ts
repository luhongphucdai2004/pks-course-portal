import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService, normalizeEmail } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;
  const prisma = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  };

  const safeUser = {
    id: 1,
    fullName: 'Nguyễn Văn An',
    email: 'an@gmail.com',
    role: 'STUDENT' as const,
    createdAt: new Date('2026-12-19T00:00:00Z'),
    updatedAt: new Date('2026-12-19T00:00:00Z'),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(UsersService);
  });

  describe('normalizeEmail', () => {
    it('trims spaces and lowercases the email', () => {
      expect(normalizeEmail('  An@Gmail.COM ')).toBe('an@gmail.com');
    });
  });

  describe('findByEmailWithPassword', () => {
    it('searches by the normalized email and keeps the password hash', async () => {
      prisma.user.findUnique.mockResolvedValue({ ...safeUser, password: '$2b$10$hash' });

      const user = await service.findByEmailWithPassword(' An@Gmail.com ');

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'an@gmail.com' },
      });
      expect(user?.password).toBe('$2b$10$hash');
    });

    it('returns null when no user has this email', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.findByEmailWithPassword('none@gmail.com')).resolves.toBeNull();
    });
  });

  describe('findById', () => {
    it('asks the database to leave out the password', async () => {
      prisma.user.findUnique.mockResolvedValue(safeUser);

      const user = await service.findById(1);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        omit: { password: true },
      });
      expect(user).toEqual(safeUser);
    });

    it('returns null when the user does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.findById(999)).resolves.toBeNull();
    });
  });

  describe('create', () => {
    it('saves the normalized email and the hash, and leaves out the password', async () => {
      prisma.user.create.mockResolvedValue(safeUser);

      const user = await service.create({
        fullName: '  Nguyễn Văn An ',
        email: 'An@Gmail.com',
        passwordHash: '$2b$10$hash',
      });

      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          fullName: 'Nguyễn Văn An',
          email: 'an@gmail.com',
          password: '$2b$10$hash',
        },
        omit: { password: true },
      });
      expect(user).not.toHaveProperty('password');
    });
  });
});
