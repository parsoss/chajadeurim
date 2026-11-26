import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ChatsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findPost(postId: string) {
    return this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true },
    });
  }

  createOrFind(postId: string, ownerId: string, requesterId: string) {
    return this.prisma.chatRoom.upsert({
      where: { postId_requesterId: { postId, requesterId } },
      create: { postId, ownerId, requesterId },
      update: {},
      select: { id: true },
    });
  }

  list(userId: string) {
    return this.prisma.chatRoom.findMany({
      where: { OR: [{ ownerId: userId }, { requesterId: userId }] },
      select: {
        id: true,
        createdAt: true,
        post: { select: { id: true, title: true, kind: true } },
        owner: { select: { id: true, nickname: true } },
        requester: { select: { id: true, nickname: true } },
        ownerUnreadCount: true,
        requesterUnreadCount: true,
        messages: {
          select: { body: true, createdAt: true },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async unreadCount(userId: string): Promise<number> {
    const rooms = await this.prisma.chatRoom.findMany({
      where: { OR: [{ ownerId: userId }, { requesterId: userId }] },
      select: {
        ownerId: true,
        ownerUnreadCount: true,
        requesterUnreadCount: true,
      },
    });
    return rooms.reduce(
      (total, room) =>
        total +
        (room.ownerId === userId
          ? room.ownerUnreadCount
          : room.requesterUnreadCount),
      0,
    );
  }

  findForMember(roomId: string, userId: string) {
    return this.prisma.chatRoom.findFirst({
      where: {
        id: roomId,
        OR: [{ ownerId: userId }, { requesterId: userId }],
      },
      select: {
        id: true,
        post: { select: { id: true, title: true } },
        owner: { select: { id: true, nickname: true } },
        requester: { select: { id: true, nickname: true } },
      },
    });
  }

  messages(roomId: string) {
    return this.prisma.message.findMany({
      where: { roomId },
      select: {
        id: true,
        body: true,
        createdAt: true,
        sender: { select: { id: true, nickname: true } },
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 200,
    });
  }

  async markRead(roomId: string, userIsOwner: boolean): Promise<void> {
    await this.prisma.chatRoom.update({
      where: { id: roomId },
      data: userIsOwner ? { ownerUnreadCount: 0 } : { requesterUnreadCount: 0 },
    });
  }

  createMessage(roomId: string, senderId: string, body: string) {
    return this.prisma.$transaction(async (transaction) => {
      const room = await transaction.chatRoom.findUnique({
        where: { id: roomId },
        select: { ownerId: true, requesterId: true },
      });
      if (
        !room ||
        (senderId !== room.ownerId && senderId !== room.requesterId)
      ) {
        return null;
      }

      const message = await transaction.message.create({
        data: { roomId, senderId, body },
        select: {
          id: true,
          body: true,
          createdAt: true,
          sender: { select: { id: true, nickname: true } },
        },
      });
      await transaction.chatRoom.update({
        where: { id: roomId },
        data:
          senderId === room.ownerId
            ? { requesterUnreadCount: { increment: 1 } }
            : { ownerUnreadCount: { increment: 1 } },
      });
      return message;
    });
  }
}
