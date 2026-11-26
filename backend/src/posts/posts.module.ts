import { Module } from '@nestjs/common';
import { PostsController } from './posts.controller.js';
import { PostsRepository } from './posts.repository.js';
import { PostsService } from './posts.service.js';
import { UploadsController } from './uploads.controller.js';
import { UploadsService } from './uploads.service.js';

@Module({
  controllers: [PostsController, UploadsController],
  providers: [PostsRepository, PostsService, UploadsService],
  exports: [UploadsService],
})
export class PostsModule {}
