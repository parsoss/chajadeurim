import { z } from 'zod';

const postKindSchema = z.enum(['lost', 'found']);
const postStatusSchema = z.enum(['open', 'resolved']);
const postSortSchema = z.enum(['latest', 'recommended']);
const categoryIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(32)
  .regex(/^[a-z0-9-]+$/);

export const createPostSchema = z
  .object({
    kind: postKindSchema,
    categoryId: categoryIdSchema,
    title: z.string().trim().min(1).max(100),
    description: z.string().trim().min(1).max(5000),
    locationName: z.string().trim().min(1).max(100),
    happenedAt: z.iso.datetime({ offset: true }).nullable(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
  })
  .refine(
    (value) =>
      (value.latitude === undefined) === (value.longitude === undefined),
    { message: '위도와 경도는 함께 입력해야 합니다.' },
  )
  .strict();

export const updatePostSchema = createPostSchema.safeExtend({
  status: postStatusSchema,
});

export const updatePostStatusSchema = z
  .object({ status: postStatusSchema })
  .strict();

export const listPostsSchema = z
  .object({
    kind: postKindSchema.optional(),
    categoryId: categoryIdSchema.optional(),
    status: postStatusSchema.optional(),
    sort: postSortSchema.default('latest'),
    q: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    limit: z.coerce.number().int().min(1).max(60).default(20),
  })
  .strict();

export const postIdSchema = z.uuid();

export type CreatePostDto = z.infer<typeof createPostSchema>;
export type UpdatePostDto = z.infer<typeof updatePostSchema>;
export type UpdatePostStatusDto = z.infer<typeof updatePostStatusSchema>;
export type ListPostsDto = z.infer<typeof listPostsSchema>;
