import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { Authenticate, CurrentUser, Public } from '@nestjs/authentication';
import { FileInterceptor } from '@nestjs/platform-express';
import type { AppUser } from '../users/user.js';
import {
  createPostSchema,
  listPostsSchema,
  postIdSchema,
  updatePostSchema,
  updatePostStatusSchema,
  type CreatePostDto,
  type ListPostsDto,
  type UpdatePostDto,
  type UpdatePostStatusDto,
} from './posts.schemas.js';
import { PostsService } from './posts.service.js';
import type { UploadedImage } from './uploads.service.js';

@Controller('posts')
export class PostsController {
  constructor(private readonly posts: PostsService) {}

  @Public()
  @Get('categories')
  async categories() {
    return { categories: await this.posts.categories() };
  }

  @Authenticate({ verifiedEmail: true })
  @Get('mine')
  async mine(@CurrentUser() user: AppUser) {
    return { posts: await this.posts.listByAuthor(user.id) };
  }

  @Public()
  @Get()
  async list(@Query({ schema: listPostsSchema }) query: ListPostsDto) {
    return this.posts.list(query);
  }

  @Authenticate({ verifiedEmail: true })
  @Get(':id/recommendation')
  async recommendationState(
    @CurrentUser() user: AppUser,
    @Param('id', { schema: postIdSchema }) id: string,
  ) {
    return {
      recommendation: await this.posts.recommendationState(id, user.id),
    };
  }

  @Authenticate({ verifiedEmail: true })
  @Post(':id/recommendation')
  @HttpCode(200)
  async toggleRecommendation(
    @CurrentUser() user: AppUser,
    @Param('id', { schema: postIdSchema }) id: string,
  ) {
    return {
      recommendation: await this.posts.toggleRecommendation(id, user.id),
    };
  }

  @Authenticate({ verifiedEmail: true })
  @Post(':id/images')
  @HttpCode(201)
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: 8 * 1024 * 1024, files: 1 },
    }),
  )
  async addImage(
    @CurrentUser() user: AppUser,
    @Param('id', { schema: postIdSchema }) id: string,
    @UploadedFile() file: UploadedImage | undefined,
  ) {
    return { image: await this.posts.addImage(id, user.id, file) };
  }

  @Authenticate({ verifiedEmail: true })
  @Delete(':id/images/:imageId')
  @HttpCode(204)
  async deleteImage(
    @CurrentUser() user: AppUser,
    @Param('id', { schema: postIdSchema }) id: string,
    @Param('imageId', { schema: postIdSchema }) imageId: string,
  ): Promise<void> {
    await this.posts.deleteImage(id, imageId, user.id);
  }

  @Public()
  @Get(':id')
  async findById(@Param('id', { schema: postIdSchema }) id: string) {
    return { post: await this.posts.findById(id) };
  }

  @Authenticate({ verifiedEmail: true })
  @Post()
  @HttpCode(201)
  async create(
    @CurrentUser() user: AppUser,
    @Body({ schema: createPostSchema }) body: CreatePostDto,
  ) {
    return { post: await this.posts.create(user.id, body) };
  }

  @Authenticate({ verifiedEmail: true })
  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: AppUser,
    @Param('id', { schema: postIdSchema }) id: string,
    @Body({ schema: updatePostStatusSchema }) body: UpdatePostStatusDto,
  ) {
    return { post: await this.posts.updateStatus(id, user.id, body) };
  }

  @Authenticate({ verifiedEmail: true })
  @Patch(':id')
  async update(
    @CurrentUser() user: AppUser,
    @Param('id', { schema: postIdSchema }) id: string,
    @Body({ schema: updatePostSchema }) body: UpdatePostDto,
  ) {
    return { post: await this.posts.update(id, user.id, body) };
  }

  @Authenticate({ verifiedEmail: true })
  @Delete(':id')
  @HttpCode(204)
  async delete(
    @CurrentUser() user: AppUser,
    @Param('id', { schema: postIdSchema }) id: string,
  ): Promise<void> {
    await this.posts.delete(id, user.id);
  }
}
