import type { Metadata } from "next";
import Link from "next/link";
import {
  ChevronRight,
  PackageOpen,
  SquarePen,
} from "lucide-react";
import { PostCard } from "@/components/posts/post-card";
import { PostKindIcon } from "@/components/posts/post-kind-icon";
import { getCurrentUser } from "@/lib/auth/session";
import { getPosts } from "@/lib/posts/server";
import type { PostItem, PostKind } from "@/lib/posts/types";

export const metadata: Metadata = {
  title: "찾아요와 찾았어요 게시판",
  description: "KAIST 교내에서 잃어버리거나 발견한 물건을 확인해 보세요.",
};

type BoardProps = {
  kind: PostKind;
  posts: PostItem[];
  totalCount: number;
  isSignedIn: boolean;
};

function Board({ kind, posts, totalCount, isSignedIn }: BoardProps) {
  const isLost = kind === "lost";
  const title = isLost ? "찾아요" : "찾았어요";
  const newPostPath = `/posts/new?kind=${kind}`;
  const writeHref = isSignedIn
    ? newPostPath
    : `/login?next=${encodeURIComponent(newPostPath)}`;

  return (
    <section
      className={`board-panel board-panel-${kind}`}
      aria-labelledby={`${kind}-board-title`}
    >
      <header className="board-panel-header">
        <Link href={`/posts/${kind}`} className="board-panel-heading">
          <span className="board-panel-icon" aria-hidden="true">
            <PostKindIcon kind={kind} className="size-[18px]" />
          </span>
          <h2 id={`${kind}-board-title`}>{title}</h2>
          <span className="board-post-count">{totalCount}</span>
          <ChevronRight className="board-heading-arrow" aria-hidden="true" />
        </Link>
        <Link
          href={writeHref}
          className="board-write-link"
          aria-label={`${title} 글 쓰기`}
          title={`${title} 글 쓰기`}
        >
          <SquarePen aria-hidden="true" />
        </Link>
      </header>

      {posts.length ? (
        <div className="board-post-list">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      ) : (
        <div className="board-empty">
          <PackageOpen className="size-6" strokeWidth={1.5} aria-hidden="true" />
          <p>{title} 글이 아직 없어요.</p>
        </div>
      )}
    </section>
  );
}

export default async function PostsPage() {
  const [lostPosts, foundPosts, user] = await Promise.all([
    getPosts({ kind: "lost", limit: 6 }),
    getPosts({ kind: "found", limit: 6 }),
    getCurrentUser(),
  ]);

  return (
    <div className="boards-page">
      <header className="boards-topbar container-shell">
        <h1>게시글 모음</h1>
      </header>

      <div className="dual-board-grid container-shell">
        <Board
          kind="lost"
          posts={lostPosts.posts}
          totalCount={lostPosts.totalCount}
          isSignedIn={Boolean(user)}
        />
        <Board
          kind="found"
          posts={foundPosts.posts}
          totalCount={foundPosts.totalCount}
          isSignedIn={Boolean(user)}
        />
      </div>
    </div>
  );
}
