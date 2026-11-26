import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createPostFormSchema,
  localDateTimeToIso,
  updatePostFormSchema,
} from "../../src/lib/posts/validation";
import { parseBoardFilters } from "../../src/lib/posts/filters";
import { toLocalDateTimeInput } from "../../src/lib/posts/photo-metadata";
import type { PostItem } from "../../src/lib/posts/types";

const validPost = {
  kind: "lost",
  categoryId: "electronics",
  title: "검은색 무선 이어폰을 잃어버렸어요",
  description: "중앙도서관에서 마지막으로 사용했습니다.",
  locationName: "중앙도서관 1층",
  happenedAt: "2026-11-15T12:30",
};

test("게시글 입력값을 검사하고 텍스트 앞뒤 공백을 제거한다", () => {
  const parsed = createPostFormSchema.parse({
    ...validPost,
    title: `  ${validPost.title}  `,
  });
  assert.equal(parsed.title, validPost.title);
  assert.equal(
    createPostFormSchema.safeParse({ ...validPost, kind: "unknown" }).success,
    false,
  );
  assert.equal(
    createPostFormSchema.safeParse({ ...validPost, categoryId: "../other" })
      .success,
    false,
  );
});
test("발생 시각을 모르면 날짜 없이 게시글을 등록할 수 있다", () => {
  assert.equal(
    createPostFormSchema.safeParse({
      ...validPost,
      happenedAt: "",
      happenedAtUnknown: "on",
    }).success,
    true,
  );
  assert.equal(
    createPostFormSchema.safeParse({ ...validPost, happenedAt: "" }).success,
    false,
  );
});

test("캠퍼스 현지 시각을 API용 ISO 시각으로 변환한다", () => {
  assert.equal(
    localDateTimeToIso("2026-11-15T12:30"),
    "2026-11-15T03:30:00.000Z",
  );
});

test("사진 촬영 시각을 날짜와 시간 입력 형식으로 변환한다", () => {
  assert.equal(
    toLocalDateTimeInput(new Date(2026, 10, 23, 9, 7, 45)),
    "2026-11-23T09:07",
  );
});

test("게시글 수정에는 게시글 ID와 진행 상태가 필요하다", () => {
  const update = {
    ...validPost,
    postId: "2bcdbcc0-4c72-49df-a658-4aa2305c0976",
    status: "resolved",
  };
  assert.equal(updatePostFormSchema.safeParse(update).success, true);
  assert.equal(
    updatePostFormSchema.safeParse({ ...update, status: "deleted" }).success,
    false,
  );
});

const boardPosts: PostItem[] = [
  {
    id: "lost-open",
    kind: "lost",
    status: "open",
    title: "파란색 텀블러를 찾습니다",
    description: "도서관에서 잃어버렸습니다.",
    locationName: "중앙도서관",
    latitude: null,
    longitude: null,
    happenedAt: "2026-11-17T03:30:00.000Z",
    createdAt: "2026-11-17T03:30:00.000Z",
    updatedAt: "2026-11-17T03:30:00.000Z",
    recommendationCount: 0,
    author: { id: "author-1", nickname: "minjoo" },
    category: { id: "etc", name: "기타" },
    images: [],
  },
  {
    id: "lost-resolved",
    kind: "lost",
    status: "resolved",
    title: "검은색 지갑을 찾았어요",
    description: "학생회관에서 찾았습니다.",
    locationName: "학생회관",
    latitude: null,
    longitude: null,
    happenedAt: "2026-11-16T03:30:00.000Z",
    createdAt: "2026-11-16T03:30:00.000Z",
    updatedAt: "2026-11-16T03:30:00.000Z",
    recommendationCount: 0,
    author: { id: "author-2", nickname: "sparcs" },
    category: { id: "wallet", name: "지갑" },
    images: [],
  },
];

test("게시판 검색어, 카테고리, 상태, 정렬과 페이지를 함께 해석한다", () => {
  const categories = boardPosts.map((post) => post.category);
  const filters = parseBoardFilters(
    {
      q: "학생회관",
      categoryId: "wallet",
      status: "resolved",
      sort: "recommended",
      page: "3",
    },
    categories,
  );

  assert.deepEqual(filters, {
    query: "학생회관",
    categoryId: "wallet",
    status: "resolved",
    sort: "recommended",
    page: 3,
  });
});

test("존재하지 않는 카테고리와 상태는 게시판 필터에서 무시한다", () => {
  assert.deepEqual(
    parseBoardFilters(
      { categoryId: "unknown", status: "unknown" },
      boardPosts.map((post) => post.category),
    ),
    {
      query: "",
      categoryId: undefined,
      status: undefined,
      sort: "latest",
      page: 1,
    },
  );
});
