import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgeCheck,
  MessageCircle,
  PackageOpen,
  PencilLine,
  SquarePen,
} from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { AccountSettings } from "@/components/account/account-settings";
import { PostCard } from "@/components/posts/post-card";
import { buttonVariants } from "@/components/ui/button";
import { getMyPosts } from "@/lib/posts/server";
import { getPostStatusLabel } from "@/lib/posts/types";

export const metadata: Metadata = { title: "내 계정" };

export default async function AccountPage() {
  const user = await requireUser();
  const posts = await getMyPosts();
  return (
    <div className="container-shell account-shell">
      <h1 className="auth-heading">내 계정</h1>
      <p className="mt-4 text-sm leading-7 text-muted-foreground">
        인증된 KAIST 계정 정보입니다.
      </p>
      <section
        className="account-card px-6 py-3 sm:px-8"
        aria-label="내 계정 정보"
      >
        <dl>
          <div className="account-row">
            <dt>닉네임</dt>
            <dd className="font-medium">
              {user.nickname}
            </dd>
          </div>
          <div className="account-row">
            <dt>학교 이메일</dt>
            <dd className="break-all font-medium">{user.email}</dd>
          </div>
          <div className="account-row">
            <dt>인증 상태</dt>
            <dd className="flex items-center gap-1.5 font-medium text-primary">
              <BadgeCheck className="size-4" aria-hidden="true" />
              이메일 인증 완료
            </dd>
          </div>
        </dl>
      </section>
      <section className="account-posts" aria-labelledby="my-posts-title">
        <header>
          <div>
            <h2 id="my-posts-title">내 게시글</h2>
            <p>작성한 게시글 {posts.length}개</p>
          </div>
          <Link
            href="/posts/new"
            className={buttonVariants({
              variant: "ghost",
              size: "sm",
              className: "account-new-post-link",
            })}
          >
            <SquarePen aria-hidden="true" />
            새 게시글
          </Link>
        </header>
        {posts.length ? (
          <div className="account-post-list">
            {posts.map((post) => (
              <div className="account-post-row" key={post.id}>
                <PostCard post={post} />
                <Link
                  href={`/posts/${post.id}/edit`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                  aria-label={`${post.title} 관리`}
                >
                  <PencilLine aria-hidden="true" />
                  {getPostStatusLabel(post.kind, post.status)}
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="account-post-empty">
            <PackageOpen aria-hidden="true" />
            <p>작성한 게시글이 아직 없어요.</p>
          </div>
        )}
      </section>
      <AccountSettings nickname={user.nickname} />
      <div className="mt-7 flex flex-wrap items-center justify-between gap-5">
        <Link href="/chats" className={buttonVariants({ variant: "outline" })}>
          <MessageCircle aria-hidden="true" />
          내 채팅
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/posts" className={buttonVariants({ variant: "outline" })}>
            게시글 모음
          </Link>
          <SignOutButton />
        </div>
      </div>
    </div>
  );
}
