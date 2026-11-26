import "server-only";

import { apiRequest } from "@/lib/api/server";
import { getCurrentSession } from "@/lib/auth/session";
import type {
  PostCategory,
  PostItem,
  PostKind,
  PostPage,
  PostRecommendationState,
  PostSort,
  PostStatus,
} from "@/lib/posts/types";

export async function getPostCategories(): Promise<PostCategory[]> {
  const response = await apiRequest("/posts/categories");
  if (!response.ok) throw new Error("게시글 카테고리를 불러오지 못했습니다.");
  const payload = (await response.json()) as { categories?: PostCategory[] };
  if (!Array.isArray(payload.categories))
    throw new Error("게시글 카테고리 응답이 올바르지 않습니다.");
  return payload.categories;
}

export async function getPosts(filters: {
  kind?: PostKind;
  categoryId?: string;
  status?: PostStatus;
  sort?: PostSort;
  query?: string;
  page?: number;
  limit?: number;
}): Promise<PostPage> {
  const query = new URLSearchParams();
  if (filters.kind) query.set("kind", filters.kind);
  if (filters.categoryId) query.set("categoryId", filters.categoryId);
  if (filters.status) query.set("status", filters.status);
  if (filters.sort) query.set("sort", filters.sort);
  if (filters.query) query.set("q", filters.query);
  if (filters.page) query.set("page", String(filters.page));
  if (filters.limit) query.set("limit", String(filters.limit));
  const suffix = query.size ? `?${query.toString()}` : "";
  const response = await apiRequest(`/posts${suffix}`);
  if (!response.ok) throw new Error("게시글을 불러오지 못했습니다.");
  const payload = (await response.json()) as Partial<PostPage>;
  if (
    !Array.isArray(payload.posts) ||
    typeof payload.totalCount !== "number" ||
    typeof payload.page !== "number" ||
    typeof payload.pageCount !== "number"
  )
    throw new Error("게시글 응답이 올바르지 않습니다.");
  return payload as PostPage;
}

export async function getMyPosts(): Promise<PostItem[]> {
  const session = await getCurrentSession();
  if (!session) throw new Error("로그인이 필요합니다.");
  const response = await apiRequest("/posts/mine", {
    headers: { Cookie: session.cookie },
  });
  if (!response.ok) throw new Error("내 게시글을 불러오지 못했습니다.");
  const payload = (await response.json()) as { posts?: PostItem[] };
  if (!Array.isArray(payload.posts))
    throw new Error("내 게시글 응답이 올바르지 않습니다.");
  return payload.posts;
}

export async function getPost(id: string): Promise<PostItem | null> {
  const response = await apiRequest(`/posts/${encodeURIComponent(id)}`);
  if (response.status === 404 || response.status === 400) return null;
  if (!response.ok) throw new Error("게시글을 불러오지 못했습니다.");
  const payload = (await response.json()) as { post?: PostItem };
  return payload.post ?? null;
}

export async function getPostRecommendation(
  id: string,
): Promise<PostRecommendationState | null> {
  const session = await getCurrentSession();
  if (!session) return null;

  const response = await apiRequest(
    `/posts/${encodeURIComponent(id)}/recommendation`,
    { headers: { Cookie: session.cookie } },
  );
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw new Error("추천 정보를 불러오지 못했습니다.");

  const payload = (await response.json()) as {
    recommendation?: PostRecommendationState;
  };
  const recommendation = payload.recommendation;
  if (
    !recommendation ||
    typeof recommendation.count !== "number" ||
    typeof recommendation.recommended !== "boolean"
  ) {
    throw new Error("추천 정보 응답이 올바르지 않습니다.");
  }
  return recommendation;
}
