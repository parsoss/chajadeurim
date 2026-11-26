import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreateMessageDto } from './chats.schemas.js';
import { ChatsRepository } from './chats.repository.js';

@Injectable()
export class ChatsService {
  constructor(private readonly chats: ChatsRepository) {}

  async open(postId: string, requesterId: string) {
    const post = await this.chats.findPost(postId);
    if (!post) throw new NotFoundException('게시글을 찾을 수 없습니다.');
    if (post.authorId === requesterId) {
      throw new BadRequestException('내 게시글에는 채팅을 요청할 수 없습니다.');
    }
    return this.chats.createOrFind(post.id, post.authorId, requesterId);
  }

  async list(userId: string) {
    const rooms = await this.chats.list(userId);
    return rooms.map(({ ownerUnreadCount, requesterUnreadCount, ...room }) => ({
      ...room,
      unreadCount:
        room.owner.id === userId ? ownerUnreadCount : requesterUnreadCount,
    }));
  }

  unreadCount(userId: string) {
    return this.chats.unreadCount(userId);
  }

  async room(roomId: string, userId: string) {
    const room = await this.chats.findForMember(roomId, userId);
    if (!room) throw new NotFoundException('채팅방을 찾을 수 없습니다.');
    await this.chats.markRead(roomId, room.owner.id === userId);
    return { ...room, messages: await this.chats.messages(roomId) };
  }

  async send(roomId: string, senderId: string, input: CreateMessageDto) {
    const message = await this.chats.createMessage(
      roomId,
      senderId,
      input.body,
    );
    if (!message) throw new NotFoundException('채팅방을 찾을 수 없습니다.');
    return message;
  }
}
