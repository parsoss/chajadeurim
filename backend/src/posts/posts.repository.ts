import { Injectable } from '@nestjs/common';
import { PostKind, PostStatus, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreatePostDto,
  ListPostsDto,
  UpdatePostDto,
  UpdatePostStatusDto,
} from './posts.schemas.js';

const postSelect = {
  id: true,
  kind: true,
  status: true,
  title: true,
  description: true,
  locationName: true,
  latitude: true,
  longitude: true,
  happenedAt: true,
  createdAt: true,
  updatedAt: true,
  author: { select: { id: true, nickname: true } },
  category: { select: { id: true, name: true } },
  images: {
    select: {
      id: true,
      storagePath: true,
      capturedAt: true,
      exifLatitude: true,
      exifLongitude: true,
    },
    orderBy: { sortOrder: 'asc' },
    take: 5,
  },
  _count: { select: { recommendations: true } },
} satisfies Prisma.PostSelect;

export type PostRow = Prisma.PostGetPayload<{ select: typeof postSelect }>;

@Injectable()
export class PostsRepository {
  constructor(private readonly prisma: PrismaService) {}

  categories() {
    return this.prisma.category.findMany({
      select: { id: true, name: true },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    });
  }

  async categoryExists(id: string): Promise<boolean> {
    const category = await this.prisma.category.findUnique({
      where: { id },
      select: { id: true },
    });
    return Boolean(category);
  }

  async list(
    filters: ListPostsDto,
  ): Promise<{ posts: PostRow[]; totalCount: number }> {
    const where = {
      ...(filters.kind ? { kind: toPostKind(filters.kind) } : {}),
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters.status ? { status: toPostStatus(filters.status) } : {}),
      ...(filters.q
        ? {
            OR: [
              { title: { contains: filters.q, mode: 'insensitive' as const } },
              {
                description: {
                  contains: filters.q,
                  mode: 'insensitive' as const,
                },
              },
              {
                locationName: {
                  contains: filters.q,
                  mode: 'insensitive' as const,
                },
              },
              {
                author: {
                  nickname: {
                    contains: filters.q,
                    mode: 'insensitive' as const,
                  },
                },
              },
            ],
          }
        : {}),
    } satisfies Prisma.PostWhereInput;
    const orderBy: Prisma.PostOrderByWithRelationInput[] =
      filters.sort === 'recommended'
        ? [
            { recommendations: { _count: 'desc' } },
            { createdAt: 'desc' },
            { id: 'desc' },
          ]
        : [{ createdAt: 'desc' }, { id: 'desc' }];
    const [posts, totalCount] = await this.prisma.$transaction([
      this.prisma.post.findMany({
        where,
        select: postSelect,
        orderBy,
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
      this.prisma.post.count({ where }),
    ]);
    return { posts, totalCount };
  }

  listByAuthor(authorId: string): Promise<PostRow[]> {
    return this.prisma.post.findMany({
      where: { authorId },
      select: postSelect,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 60,
    });
  }

  findById(id: string): Promise<PostRow | null> {
    return this.prisma.post.findUnique({ where: { id }, select: postSelect });
  }

  async ownedImageSortOrders(
    id: string,
    authorId: string,
  ): Promise<number[] | null> {
    const post = await this.prisma.post.findUnique({
      where: { id_authorId: { id, authorId } },
      select: {
        images: {
          select: { sortOrder: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
    return post?.images.map((image) => image.sortOrder) ?? null;
  }

  addImage(
    postId: string,
    data: {
      storagePath: string;
      capturedAt: Date | null;
      exifLatitude: number | null;
      exifLongitude: number | null;
    },
    sortOrder: number,
  ) {
    return this.prisma.postImage.create({
      data: { postId, sortOrder, ...data },
      select: {
        id: true,
        storagePath: true,
        capturedAt: true,
        exifLatitude: true,
        exifLongitude: true,
      },
    });
  }

  findOwnedImage(postId: string, imageId: string, authorId: string) {
    return this.prisma.postImage.findFirst({
      where: { id: imageId, postId, post: { authorId } },
      select: { id: true, storagePath: true },
    });
  }

  async deleteImage(id: string): Promise<void> {
    await this.prisma.postImage.delete({ where: { id } });
  }

  ownedImagePaths(postId: string, authorId: string): Promise<string[]> {
    return this.prisma.postImage
      .findMany({
        where: { postId, post: { authorId } },
        select: { storagePath: true },
      })
      .then((images) => images.map((image) => image.storagePath));
  }

  async recommendationState(postId: string, userId: string) {
    const [post, recommendation] = await Promise.all([
      this.prisma.post.findUnique({
        where: { id: postId },
        select: { _count: { select: { recommendations: true } } },
      }),
      this.prisma.postRecommendation.findUnique({
        where: { postId_userId: { postId, userId } },
        select: { userId: true },
      }),
    ]);

    if (!post) return null;
    return {
      count: post._count.recommendations,
      recommended: Boolean(recommendation),
    };
  }

  toggleRecommendation(postId: string, userId: string) {
    return this.prisma.$transaction(async (transaction) => {
      const post = await transaction.post.findUnique({
        where: { id: postId },
        select: { id: true },
      });
      if (!post) return null;

      const existing = await transaction.postRecommendation.findUnique({
        where: { postId_userId: { postId, userId } },
        select: { userId: true },
      });

      if (existing) {
        await transaction.postRecommendation.delete({
          where: { postId_userId: { postId, userId } },
        });
      } else {
        await transaction.postRecommendation.create({
          data: { postId, userId },
        });
      }

      return {
        count: await transaction.postRecommendation.count({
          where: { postId },
        }),
        recommended: !existing,
      };
    });
  }

  create(authorId: string, input: CreatePostDto): Promise<PostRow> {
    return this.prisma.post.create({
      data: {
        authorId,
        kind: toPostKind(input.kind),
        categoryId: input.categoryId,
        title: input.title,
        description: input.description,
        locationName: input.locationName,
        latitude: input.latitude,
        longitude: input.longitude,
        happenedAt: input.happenedAt ? new Date(input.happenedAt) : null,
      },
      select: postSelect,
    });
  }

  updateOwned(
    id: string,
    authorId: string,
    input: UpdatePostDto,
  ): Promise<PostRow | null> {
    return this.prisma.$transaction(async (transaction) => {
      const current = await transaction.post.findFirst({
        where: { id, authorId },
        select: { status: true },
      });
      if (!current) return null;

      return transaction.post.update({
        where: { id },
        data: {
          kind: toPostKind(input.kind),
          status: toPostStatus(input.status),
          categoryId: input.categoryId,
          title: input.title,
          description: input.description,
          locationName: input.locationName,
          latitude: input.latitude ?? null,
          longitude: input.longitude ?? null,
          happenedAt: input.happenedAt ? new Date(input.happenedAt) : null,
          resolvedAt:
            input.status === 'open'
              ? null
              : current.status === PostStatus.OPEN
                ? new Date()
                : undefined,
        },
        select: postSelect,
      });
    });
  }

  updateStatusOwned(
    id: string,
    authorId: string,
    status: UpdatePostStatusDto['status'],
  ): Promise<PostRow | null> {
    return this.prisma.$transaction(async (transaction) => {
      const current = await transaction.post.findFirst({
        where: { id, authorId },
        select: { status: true },
      });
      if (!current) return null;

      return transaction.post.update({
        where: { id },
        data: {
          status: toPostStatus(status),
          resolvedAt:
            status === 'open'
              ? null
              : current.status === PostStatus.OPEN
                ? new Date()
                : undefined,
        },
        select: postSelect,
      });
    });
  }

  async deleteOwned(id: string, authorId: string): Promise<boolean> {
    const result = await this.prisma.post.deleteMany({
      where: { id, authorId },
    });
    return result.count === 1;
  }
}

function toPostKind(kind: CreatePostDto['kind']): PostKind {
  return kind === 'lost' ? PostKind.LOST : PostKind.FOUND;
}

function toPostStatus(status: NonNullable<ListPostsDto['status']>): PostStatus {
  return status === 'open' ? PostStatus.OPEN : PostStatus.RESOLVED;
}
