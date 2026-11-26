import { BoardArchive } from "@/components/posts/board-archive";
import { getCurrentUser } from "@/lib/auth/session";
import { parseBoardFilters } from "@/lib/posts/filters";
import { getPostCategories, getPosts } from "@/lib/posts/server";
import type { PostKind } from "@/lib/posts/types";

type SearchParams = Record<string, string | string[] | undefined>;

export async function PostArchivePage({
  kind,
  searchParams,
}: {
  kind: PostKind;
  searchParams: Promise<SearchParams>;
}) {
  const [query, categories, user] = await Promise.all([
    searchParams,
    getPostCategories(),
    getCurrentUser(),
  ]);
  const filters = parseBoardFilters(query, categories);
  const result = await getPosts({
    kind,
    categoryId: filters.categoryId,
    status: filters.status,
    sort: filters.sort,
    query: filters.query,
    page: filters.page,
    limit: 20,
  });

  return (
    <BoardArchive
      kind={kind}
      posts={result.posts}
      page={result.page}
      pageCount={result.pageCount}
      categories={categories}
      filters={filters}
      isSignedIn={Boolean(user)}
    />
  );
}
