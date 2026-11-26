import Link from "next/link";
import {
  ArrowLeft,
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
  PackageOpen,
  Search,
  SlidersHorizontal,
  SquarePen,
} from "lucide-react";
import { PostCard } from "@/components/posts/post-card";
import type { BoardFilters } from "@/lib/posts/filters";
import type { PostCategory, PostItem, PostKind } from "@/lib/posts/types";

type BoardArchiveProps = {
  kind: PostKind;
  posts: PostItem[];
  categories: PostCategory[];
  filters: BoardFilters;
  isSignedIn: boolean;
  page: number;
  pageCount: number;
};

export function BoardArchive({
  kind,
  posts,
  categories,
  filters,
  isSignedIn,
  page,
  pageCount,
}: BoardArchiveProps) {
  const isLost = kind === "lost";
  const title = isLost ? "찾아요" : "찾았어요";
  const otherKind = isLost ? "found" : "lost";
  const otherTitle = isLost ? "찾았어요" : "찾아요";
  const newPostPath = `/posts/new?kind=${kind}`;
  const writeHref = isSignedIn
    ? newPostPath
    : `/login?next=${encodeURIComponent(newPostPath)}`;
  const hasFilters = Boolean(
    filters.query ||
    filters.categoryId ||
    filters.status ||
    filters.sort !== "latest",
  );
  const pageHref = (targetPage: number) => {
    const query = new URLSearchParams();
    if (filters.query) query.set("q", filters.query);
    if (filters.categoryId) query.set("categoryId", filters.categoryId);
    if (filters.status) query.set("status", filters.status);
    if (filters.sort !== "latest") query.set("sort", filters.sort);
    if (targetPage > 1) query.set("page", String(targetPage));
    const suffix = query.size ? `?${query.toString()}` : "";
    return `/posts/${kind}${suffix}`;
  };
  const visiblePageCount = Math.max(0, Math.min(5, pageCount));
  const firstVisiblePage = Math.max(1, Math.min(page - 2, pageCount - 4));
  const visiblePages = Array.from(
    { length: visiblePageCount },
    (_, index) => firstVisiblePage + index,
  );

  return (
    <div className="boards-page">
      <div className="board-archive-shell container-shell">
        <Link href="/posts" className="post-back-link">
          <ArrowLeft className="size-4" aria-hidden="true" />
          게시글 모음
        </Link>

        <header className="board-archive-header">
          <div className="board-archive-heading">
            <h1>{title}</h1>
            <Link href={`/posts/${otherKind}`} className="board-archive-switch">
              <ArrowRightLeft aria-hidden="true" />
              {otherTitle}
            </Link>
            <Link
              href={writeHref}
              className="board-archive-write"
              aria-label={`${title} 게시글 글쓰기`}
            >
              <SquarePen className="size-4" aria-hidden="true" />
              글쓰기
            </Link>
          </div>
        </header>

        <form method="get" className="board-filter-bar" role="search">
          <label className="board-search-field">
            <span className="sr-only">게시글 검색</span>
            <Search aria-hidden="true" />
            <input
              type="search"
              name="q"
              defaultValue={filters.query}
              maxLength={100}
              placeholder="제목, 장소, 작성자 검색"
            />
          </label>

          <label className="board-filter-field">
            <span className="sr-only">카테고리</span>
            <select name="categoryId" defaultValue={filters.categoryId ?? ""}>
              <option value="">전체 카테고리</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className="board-filter-field">
            <span className="sr-only">진행 상태</span>
            <select name="status" defaultValue={filters.status ?? ""}>
              <option value="">전체 상태</option>
              <option value="open">
                {isLost ? "찾고 있음" : "주인 찾는 중"}
              </option>
              <option value="resolved">
                {isLost ? "이미 찾음" : "전달 완료"}
              </option>
            </select>
          </label>

          <label className="board-filter-field board-sort-field">
            <span className="sr-only">정렬 순서</span>
            <select name="sort" defaultValue={filters.sort}>
              <option value="latest">최신순</option>
              <option value="recommended">추천순</option>
            </select>
          </label>

          <button type="submit" className="board-filter-submit">
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            적용
          </button>

          {hasFilters ? (
            <Link href={`/posts/${kind}`} className="board-filter-reset">
              초기화
            </Link>
          ) : null}
        </form>

        {posts.length ? (
          <>
            <section
              className={`board-panel board-panel-${kind} board-archive-panel`}
              aria-label={`${title} 게시글`}
            >
              <div className="board-archive-list">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            </section>
            {pageCount > 1 ? (
              <nav className="board-pagination" aria-label="게시글 페이지">
                {page > 1 ? (
                  <Link href={pageHref(page - 1)} aria-label="이전 페이지">
                    <ChevronLeft aria-hidden="true" />
                  </Link>
                ) : (
                  <span aria-hidden="true">
                    <ChevronLeft />
                  </span>
                )}
                {visiblePages.map((pageNumber) => (
                  <Link
                    key={pageNumber}
                    href={pageHref(pageNumber)}
                    aria-current={pageNumber === page ? "page" : undefined}
                  >
                    {pageNumber}
                  </Link>
                ))}
                {page < pageCount ? (
                  <Link href={pageHref(page + 1)} aria-label="다음 페이지">
                    <ChevronRight aria-hidden="true" />
                  </Link>
                ) : (
                  <span aria-hidden="true">
                    <ChevronRight />
                  </span>
                )}
              </nav>
            ) : null}
          </>
        ) : (
          <div className="board-empty board-archive-empty">
            <PackageOpen
              className="size-7"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <p>
              {hasFilters
                ? "조건에 맞는 게시글이 없어요."
                : `${title} 글이 아직 없어요.`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
