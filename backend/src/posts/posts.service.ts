import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PostKind, PostStatus } from '../generated/prisma/client.js';
import type {
  CreatePostDto,
  ListPostsDto,
  UpdatePostDto,
  UpdatePostStatusDto,
} from './posts.schemas.js';
import { PostsRepository, type PostRow } from './posts.repository.js';
import { UploadsService, type UploadedImage } from './uploads.service.js';

@Injectable()
export class PostsService {
  constructor(
    private readonly posts: PostsRepository,
    private readonly uploads: UploadsService,
  ) {}

  categories() {
    return this.posts.categories();
  }

  async list(filters: ListPostsDto) {
    const result = await this.posts.list(filters);
    return {
      posts: result.posts.map(serializePost),
      totalCount: result.totalCount,
      page: filters.page,
      pageCount: Math.ceil(result.totalCount / filters.limit),
    };
  }

  async listByAuthor(authorId: string) {
    return (await this.posts.listByAuthor(authorId)).map(serializePost);
  }

  async findById(id: string) {
    const post = await this.posts.findById(id);
    if (!post) {
      throw new NotFoundException({
        code: 'POST_NOT_FOUND',
        message: '게시글을 찾을 수 없습니다.',
      });
    }
    return serializePost(post);
  }

  async recommendationState(postId: string, userId: string) {
    const state = await this.posts.recommendationState(postId, userId);
    if (!state) this.throwPostNotFound();
    return state;
  }

  async toggleRecommendation(postId: string, userId: string) {
    const state = await this.posts.toggleRecommendation(postId, userId);
    if (!state) this.throwPostNotFound();
    return state;
  }

  async create(authorId: string, input: CreatePostDto) {
    await this.ensureCategory(input.categoryId);
    return serializePost(await this.posts.create(authorId, input));
  }

  async update(id: string, authorId: string, input: UpdatePostDto) {
    await this.ensureCategory(input.categoryId);
    const post = await this.posts.updateOwned(id, authorId, input);
    if (!post) this.throwPostNotFound();
    return serializePost(post);
  }

  async updateStatus(id: string, authorId: string, input: UpdatePostStatusDto) {
    const post = await this.posts.updateStatusOwned(id, authorId, input.status);
    if (!post) this.throwPostNotFound();
    return serializePost(post);
  }

  async delete(id: string, authorId: string): Promise<void> {
    const paths = await this.posts.ownedImagePaths(id, authorId);
    if (!(await this.posts.deleteOwned(id, authorId))) this.throwPostNotFound();
    await Promise.allSettled(paths.map((path) => this.uploads.remove(path)));
  }

  async addImage(
    postId: string,
    authorId: string,
    file: UploadedImage | undefined,
  ) {
    if (!file) {
      throw new BadRequestException({
        code: 'IMAGE_REQUIRED',
        message: '업로드할 이미지를 선택해 주세요.',
      });
    }
    const sortOrders = await this.posts.ownedImageSortOrders(postId, authorId);
    if (!sortOrders) this.throwPostNotFound();
    if (sortOrders.length >= 5) {
      throw new BadRequestException({
        code: 'IMAGE_LIMIT',
        message: '이미지는 최대 5장까지 등록할 수 있습니다.',
      });
    }
    const sortOrder = [0, 1, 2, 3, 4].find(
      (candidate) => !sortOrders.includes(candidate),
    );
    if (sortOrder === undefined) throw new BadRequestException();

    const stored = await this.uploads.store(file);
    try {
      return await this.posts.addImage(postId, stored, sortOrder);
    } catch (error) {
      await this.uploads.remove(stored.storagePath);
      throw error;
    }
  }

  async deleteImage(
    postId: string,
    imageId: string,
    authorId: string,
  ): Promise<void> {
    const image = await this.posts.findOwnedImage(postId, imageId, authorId);
    if (!image) this.throwPostNotFound();
    await this.posts.deleteImage(image.id);
    await this.uploads.remove(image.storagePath);
  }

  private async ensureCategory(categoryId: string): Promise<void> {
    if (await this.posts.categoryExists(categoryId)) return;
    throw new BadRequestException({
      code: 'INVALID_CATEGORY',
      message: '선택한 카테고리를 확인해 주세요.',
    });
  }

  private throwPostNotFound(): never {
    throw new NotFoundException({
      code: 'POST_NOT_FOUND',
      message: '게시글을 찾을 수 없습니다.',
    });
  }
}

function serializePost(post: PostRow) {
  const { _count, ...data } = post;
  return {
    ...data,
    kind: post.kind === PostKind.LOST ? ('lost' as const) : ('found' as const),
    status:
      post.status === PostStatus.OPEN
        ? ('open' as const)
        : ('resolved' as const),
    happenedAt: post.happenedAt?.toISOString() ?? null,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
    recommendationCount: _count.recommendations,
  };
}
