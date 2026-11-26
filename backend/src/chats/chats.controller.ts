import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { Authenticate, CurrentUser } from '@nestjs/authentication';
import type { AppUser } from '../users/user.js';
import {
  chatIdSchema,
  createChatSchema,
  createMessageSchema,
  type CreateChatDto,
  type CreateMessageDto,
} from './chats.schemas.js';
import { ChatsService } from './chats.service.js';

@Authenticate({ verifiedEmail: true })
@Controller('chats')
export class ChatsController {
  constructor(private readonly chats: ChatsService) {}

  @Post()
  @HttpCode(201)
  async open(
    @CurrentUser() user: AppUser,
    @Body({ schema: createChatSchema }) body: CreateChatDto,
  ) {
    return { room: await this.chats.open(body.postId, user.id) };
  }

  @Get()
  async list(@CurrentUser() user: AppUser) {
    return { rooms: await this.chats.list(user.id) };
  }

  @Get('unread-count')
  async unreadCount(@CurrentUser() user: AppUser) {
    return { count: await this.chats.unreadCount(user.id) };
  }

  @Get(':id')
  async room(
    @CurrentUser() user: AppUser,
    @Param('id', { schema: chatIdSchema }) id: string,
  ) {
    return { room: await this.chats.room(id, user.id) };
  }

  @Post(':id/messages')
  @HttpCode(201)
  async send(
    @CurrentUser() user: AppUser,
    @Param('id', { schema: chatIdSchema }) id: string,
    @Body({ schema: createMessageSchema }) body: CreateMessageDto,
  ) {
    return { message: await this.chats.send(id, user.id, body) };
  }
}
