import 'dotenv/config';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL이 필요합니다.');

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

const categories = [
  { id: 'electronics', name: '전자기기', sortOrder: 1 },
  { id: 'wallet', name: '지갑 및 카드', sortOrder: 2 },
  { id: 'clothing', name: '의류 및 잡화', sortOrder: 3 },
  { id: 'bag', name: '가방', sortOrder: 4 },
  { id: 'keys', name: '열쇠', sortOrder: 5 },
  { id: 'books', name: '책 및 문구', sortOrder: 6 },
  { id: 'other', name: '기타', sortOrder: 7 },
];

await prisma.category.createMany({ data: categories, skipDuplicates: true });

const demoPassword =
  process.env.SEED_DEMO_PASSWORD ??
  (process.env.NODE_ENV === 'production' ? undefined : 'ChajaDemo2026!');

if (demoPassword) {
  const demoAccounts = [
    { email: 'chaja.demo01@kaist.ac.kr', nickname: 'amet' },
    { email: 'chaja.demo02@kaist.ac.kr', nickname: 'thread' },
    { email: 'chaja.demo03@kaist.ac.kr', nickname: 'kwon' },
    { email: 'chaja.demo04@kaist.ac.kr', nickname: 'parso' },
    { email: 'chaja.demo05@kaist.ac.kr', nickname: 'kwabang' },
    { email: 'chaja.demo06@kaist.ac.kr', nickname: 'cheese' },
    { email: 'chaja.demo07@kaist.ac.kr', nickname: 'gb' },
    { email: 'chaja.demo08@kaist.ac.kr', nickname: 'sunny' },
    { email: 'chaja.demo09@kaist.ac.kr', nickname: 'woo' },
  ] as const;
  const passwordHasher = new PasswordHasher({ logN: 10 });
  const demoUsers: Array<{ id: string }> = [];

  for (const account of demoAccounts) {
    const passwordHash = await passwordHasher.hash(demoPassword);
    const user = await prisma.user.upsert({
      where: { email: account.email },
      create: {
        ...account,
        passwordHash,
        emailVerified: true,
      },
      update: {
        nickname: account.nickname,
        passwordHash,
        emailVerified: true,
      },
      select: { id: true },
    });
    demoUsers.push(user);
  }

  const legacySampleUser = await prisma.user.findUnique({
    where: { email: 'sample-posts@kaist.ac.kr' },
    select: { id: true },
  });
  const managedAuthorIds = new Set([
    ...demoUsers.map((user) => user.id),
    ...(legacySampleUser ? [legacySampleUser.id] : []),
  ]);

  for (let number = 1; number <= 12; number += 1) {
    const suffix = String(number).padStart(12, '0');
    const assignments = [
      {
        postId: `10000000-0000-4000-8000-${suffix}`,
        user: demoUsers[(number - 1) % demoUsers.length]!,
      },
      {
        postId: `20000000-0000-4000-8000-${suffix}`,
        user: demoUsers[number % demoUsers.length]!,
      },
    ];

    for (const { postId, user } of assignments) {
      const post = await prisma.post.findUnique({
        where: { id: postId },
        select: { authorId: true },
      });
      if (
        !post ||
        post.authorId === user.id ||
        !managedAuthorIds.has(post.authorId)
      ) {
        continue;
      }

      await prisma.$transaction(async (transaction) => {
        await transaction.post.update({
          where: { id: postId },
          data: { authorId: user.id },
        });
        await transaction.message.updateMany({
          where: {
            senderId: post.authorId,
            room: { postId },
          },
          data: { senderId: user.id },
        });
      });
    }
  }

  if (legacySampleUser) {
    const remaining = await prisma.user.findUnique({
      where: { id: legacySampleUser.id },
      select: {
        _count: {
          select: {
            posts: true,
            messages: true,
            ownedRooms: true,
            requestedRooms: true,
          },
        },
      },
    });
    if (
      remaining &&
      Object.values(remaining._count).every((count) => count === 0)
    ) {
      await prisma.user.delete({ where: { id: legacySampleUser.id } });
    }
  }
}

await prisma.$disconnect();
