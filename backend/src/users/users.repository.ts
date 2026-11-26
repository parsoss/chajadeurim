import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AppUser } from './user.js';

const userSelect = {
  id: true,
  email: true,
  nickname: true,
  emailVerified: true,
} as const;

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(
    email: string,
    nickname: string,
    passwordHash: string,
  ): Promise<AppUser> {
    return this.prisma.user.create({
      data: {
        email: normalizeEmail(email),
        nickname: normalizeNickname(nickname),
        passwordHash,
      },
      select: userSelect,
    });
  }

  findById(id: string): Promise<AppUser | null> {
    return this.prisma.user.findUnique({ where: { id }, select: userSelect });
  }

  findByEmail(email: string): Promise<AppUser | null> {
    return this.prisma.user.findUnique({
      where: { email: normalizeEmail(email) },
      select: userSelect,
    });
  }

  async findCredentials(
    email: string,
  ): Promise<{ user: AppUser; passwordHash: string } | null> {
    const row = await this.prisma.user.findUnique({
      where: { email: normalizeEmail(email) },
      select: { ...userSelect, passwordHash: true },
    });
    if (!row) return null;
    const { passwordHash, ...user } = row;
    return { user, passwordHash };
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({ where: { id }, data: { passwordHash } });
  }

  updateNickname(id: string, nickname: string): Promise<AppUser> {
    return this.prisma.user.update({
      where: { id },
      data: { nickname: normalizeNickname(nickname) },
      select: userSelect,
    });
  }

  async isNicknameAvailable(
    nickname: string,
    excludeUserId?: string,
  ): Promise<boolean> {
    const user = await this.prisma.user.findFirst({
      where: {
        nickname: normalizeNickname(nickname),
        ...(excludeUserId ? { id: { not: excludeUserId } } : {}),
      },
      select: { id: true },
    });
    return !user;
  }

  async delete(id: string): Promise<string[]> {
    return this.prisma.$transaction(async (transaction) => {
      const images = await transaction.postImage.findMany({
        where: { post: { authorId: id } },
        select: { storagePath: true },
      });
      await transaction.user.delete({ where: { id } });
      return images.map((image) => image.storagePath);
    });
  }

  async markEmailVerified(id: string, email: string): Promise<boolean> {
    const result = await this.prisma.user.updateMany({
      where: { id, email: normalizeEmail(email) },
      data: { emailVerified: true },
    });
    return result.count === 1;
  }
}

function normalizeEmail(email: string): string {
  return email.trim().normalize('NFC').toLowerCase();
}

function normalizeNickname(nickname: string): string {
  return nickname.trim().normalize('NFC');
}
