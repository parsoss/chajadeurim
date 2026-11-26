import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type EmailTokenPurpose,
  type EmailTokenRecord,
  type EmailTokenStore,
  type MfaState,
  type SessionRecord,
  type SessionStore,
} from '@nestjs/authentication';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';

const MAX_PENDING_EMAIL_TOKENS = 100_000;

@Injectable()
export class PrismaAuthenticationStore
  implements SessionStore, EmailTokenStore
{
  constructor(
    private readonly prisma: PrismaService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this, emailTokens: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const row = await this.prisma.session.findUnique({ where: { id } });
    return row ? toSessionRecord(row) : undefined;
  }

  async createSession(record: SessionRecord): Promise<void> {
    await this.prisma.session.create({
      data: {
        id: record.id,
        userId: record.userId,
        createdAt: record.createdAt,
        expiresAt: record.expiresAt,
        lastActiveAt: record.lastActiveAt,
        mfa: record.mfa,
        metadata: record.metadata as Prisma.InputJsonValue | undefined,
      },
    });
    await this.prisma.session.deleteMany({
      where: { expiresAt: { lte: record.createdAt } },
    });
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    await this.prisma.session.updateMany({
      where: { id, lastActiveAt: { lt: lastActiveAt } },
      data: { lastActiveAt },
    });
  }

  async deleteSession(id: string): Promise<boolean> {
    const deleted = await this.prisma.session.deleteMany({ where: { id } });
    return deleted.count === 1;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const rows = await this.prisma.session.findMany({ where: { userId } });
    return rows.map(toSessionRecord);
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { userId } });
  }

  async saveEmailToken(record: EmailTokenRecord): Promise<void> {
    await this.prisma.emailToken.create({
      data: {
        id: record.id,
        purpose: record.purpose,
        userId: record.userId,
        email: record.email,
        fingerprint: record.fingerprint,
        createdAt: record.createdAt,
        expiresAt: record.expiresAt,
      },
    });
    await this.prisma.emailToken.deleteMany({
      where: { expiresAt: { lte: record.createdAt } },
    });
    await this.prisma.$executeRaw`
      DELETE FROM "email_tokens"
      WHERE "id" IN (
        SELECT "id" FROM "email_tokens"
        ORDER BY "expires_at" DESC
        OFFSET ${MAX_PENDING_EMAIL_TOKENS}
      )
    `;
  }

  async consumeEmailToken(
    id: string,
    purpose: EmailTokenPurpose,
  ): Promise<EmailTokenRecord | undefined> {
    const rows = await this.prisma.$queryRaw<EmailTokenRecord[]>`
      DELETE FROM "email_tokens"
      WHERE "id" = ${id} AND "purpose" = ${purpose}
      RETURNING
        "id",
        "purpose",
        "user_id" AS "userId",
        "email",
        "fingerprint",
        "created_at" AS "createdAt",
        "expires_at" AS "expiresAt"
    `;
    return rows[0] ? withoutNulls(rows[0]) : undefined;
  }

  async deleteUserEmailTokens(
    userId: string,
    purpose: EmailTokenPurpose,
  ): Promise<void> {
    await this.prisma.emailToken.deleteMany({ where: { userId, purpose } });
  }
}

type SessionRow = {
  id: string;
  userId: string;
  createdAt: Date;
  expiresAt: Date;
  lastActiveAt: Date;
  mfa: string | null;
  metadata: unknown;
};

function toSessionRecord(row: SessionRow): SessionRecord {
  const metadata =
    row.metadata &&
    typeof row.metadata === 'object' &&
    !Array.isArray(row.metadata)
      ? (row.metadata as Record<string, unknown>)
      : undefined;
  return {
    id: row.id,
    userId: row.userId,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
    lastActiveAt: row.lastActiveAt,
    ...(row.mfa ? { mfa: row.mfa as MfaState } : {}),
    ...(metadata ? { metadata } : {}),
  };
}

function withoutNulls<T extends object>(row: T): T {
  return Object.fromEntries(
    Object.entries(row).filter(([, value]) => value !== null),
  ) as T;
}
