import {
  createPostSchema,
  listPostsSchema,
  postIdSchema,
  updatePostSchema,
  updatePostStatusSchema,
} from './posts.schemas.js';

describe('post schemas', () => {
  const post = {
    kind: 'lost',
    categoryId: 'electronics',
    title: '검은색 무선 이어폰을 잃어버렸어요',
    description: '어은동에서 캠퍼스로 이동하던 중 잃어버렸습니다.',
    locationName: '정문 근처',
    happenedAt: '2026-11-15T12:30:00+09:00',
  };

  it('accepts a valid post and trims text fields', () => {
    expect(
      createPostSchema.parse({ ...post, title: `  ${post.title}  ` }).title,
    ).toBe(post.title);
    expect(
      createPostSchema.safeParse({
        ...post,
        latitude: 36.3698,
        longitude: 127.3624,
      }).success,
    ).toBe(true);
    expect(
      createPostSchema.safeParse({ ...post, latitude: 36.3698 }).success,
    ).toBe(false);
    expect(
      createPostSchema.safeParse({ ...post, happenedAt: null }).success,
    ).toBe(true);
  });

  it('rejects invalid kinds, categories and local datetimes without offsets', () => {
    expect(
      createPostSchema.safeParse({ ...post, kind: 'missing' }).success,
    ).toBe(false);
    expect(
      createPostSchema.safeParse({ ...post, categoryId: '../other' }).success,
    ).toBe(false);
    expect(
      createPostSchema.safeParse({ ...post, happenedAt: '2026-11-15T12:30' })
        .success,
    ).toBe(false);
  });

  it('validates list filters and UUID route parameters', () => {
    expect(
      listPostsSchema.safeParse({
        kind: 'found',
        status: 'open',
        sort: 'recommended',
      }).success,
    ).toBe(true);
    expect(listPostsSchema.safeParse({ status: 'deleted' }).success).toBe(
      false,
    );
    expect(
      listPostsSchema.parse({ q: '이어폰', page: '2', limit: '20' }),
    ).toMatchObject({ q: '이어폰', page: 2, limit: 20 });
    expect(listPostsSchema.safeParse({ page: '0' }).success).toBe(false);
    expect(listPostsSchema.safeParse({ sort: 'popular' }).success).toBe(false);
    expect(
      postIdSchema.safeParse('2bcdbcc0-4c72-49df-a658-4aa2305c0976').success,
    ).toBe(true);
  });

  it('requires a valid status when updating a post', () => {
    expect(
      updatePostSchema.safeParse({ ...post, status: 'resolved' }).success,
    ).toBe(true);
    expect(updatePostSchema.safeParse(post).success).toBe(false);
    expect(
      updatePostSchema.safeParse({ ...post, status: 'deleted' }).success,
    ).toBe(false);
    expect(
      updatePostStatusSchema.safeParse({ status: 'resolved' }).success,
    ).toBe(true);
    expect(
      updatePostStatusSchema.safeParse({ status: 'resolved', title: 'extra' })
        .success,
    ).toBe(false);
  });
});
