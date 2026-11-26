import type { PostCategory, PostSort, PostStatus } from "@/lib/posts/types";

export type BoardFilters = {
  query: string;
  categoryId?: string;
  status?: PostStatus;
  sort: PostSort;
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseBoardFilters(
  searchParams: SearchParams,
  categories: PostCategory[],
): BoardFilters {
  const query = (first(searchParams.q) ?? "").trim().slice(0, 100);
  const rawCategoryId = first(searchParams.categoryId);
  const rawStatus = first(searchParams.status);
  const rawSort = first(searchParams.sort);
  const rawPage = Number(first(searchParams.page));
  const categoryId = categories.some(
    (category) => category.id === rawCategoryId,
  )
    ? rawCategoryId
    : undefined;
  const status =
    rawStatus === "open" || rawStatus === "resolved"
      ? rawStatus
      : undefined;
  const sort = rawSort === "recommended" ? "recommended" : "latest";

  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  return { query, categoryId, status, sort, page };
}
