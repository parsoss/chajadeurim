import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  ExternalLink,
  MapPin,
  PencilLine,
  Tag,
  UserRound,
} from "lucide-react";
import { RecommendationButton } from "@/components/posts/recommendation-button";
import { PostStatusButton } from "@/components/posts/post-status-button";
import { PostKindIcon } from "@/components/posts/post-kind-icon";
import { ChatButton } from "@/components/chats/chat-button";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { getPost, getPostRecommendation } from "@/lib/posts/server";
import { getLocalPostImagePath } from "@/lib/posts/images";
import { getPostStatusLabel, POST_KIND_LABEL } from "@/lib/posts/types";

export const metadata: Metadata = { title: "게시글 상세" };

const dateTime = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export default async function PostDetailPage({
  params,
}: PageProps<"/posts/[id]">) {
  const { id } = await params;
  const [post, user] = await Promise.all([getPost(id), getCurrentUser()]);
  if (!post) notFound();
  const recommendation = user ? await getPostRecommendation(id) : null;
  const image = getLocalPostImagePath(post.images[0]?.storagePath);

  return (
    <div className="post-detail-page">
      <article className="container-shell post-detail-shell">
        <Link href="/posts" className="post-back-link">
          <ArrowLeft className="size-4" aria-hidden="true" />
          게시글 목록
        </Link>

        <div className="post-detail-grid">
          <div className="post-detail-media">
            <div
              className={`post-detail-visual post-detail-visual-${post.kind}`}
            >
              {image ? (
                <Image
                  src={image}
                  alt={`${post.title} 대표 이미지`}
                  fill
                  sizes="(max-width: 767px) 100vw, 44vw"
                  className="post-detail-image"
                />
              ) : (
                <>
                  <PostKindIcon kind={post.kind} className="size-16" />
                  <span>{post.category.name}</span>
                </>
              )}
            </div>
            {post.images.length > 1 ? (
              <div className="post-detail-thumbnails">
                {post.images.slice(1).map((postImage, index) => {
                  const source = getLocalPostImagePath(postImage.storagePath);
                  return source ? (
                    <div key={postImage.id}>
                      <Image
                        src={source}
                        alt={`${post.title} 추가 이미지 ${index + 2}`}
                        fill
                        sizes="120px"
                      />
                    </div>
                  ) : null;
                })}
              </div>
            ) : null}
          </div>

          <div className="post-detail-content">
            <div className="post-detail-toolbar">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`post-kind-badge post-kind-${post.kind}`}>
                  {POST_KIND_LABEL[post.kind]}
                </span>
                <span className="post-detail-status">
                  {getPostStatusLabel(post.kind, post.status)}
                </span>
                {user?.id === post.author.id ? (
                  <PostStatusButton
                    postId={post.id}
                    kind={post.kind}
                    status={post.status}
                  />
                ) : null}
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                {user?.id === post.author.id ? (
                  <Link
                    href={`/posts/${post.id}/edit`}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                    })}
                  >
                    <PencilLine aria-hidden="true" />
                    수정
                  </Link>
                ) : null}
                {user && user.id !== post.author.id ? (
                  <ChatButton postId={post.id} />
                ) : null}
                <RecommendationButton
                  postId={post.id}
                  count={recommendation?.count ?? post.recommendationCount}
                  recommended={recommendation?.recommended ?? false}
                  isSignedIn={Boolean(user)}
                />
              </div>
            </div>
            <h1>{post.title}</h1>
            <p className="post-description">{post.description}</p>

            <dl className="post-info-list">
              <div>
                <dt>
                  <Tag className="size-4" aria-hidden="true" />카테고리
                </dt>
                <dd>{post.category.name}</dd>
              </div>
              <div>
                <dt>
                  <MapPin className="size-4" aria-hidden="true" />장소
                </dt>
                <dd>{post.locationName}</dd>
              </div>
              <div>
                <dt>
                  <CalendarDays className="size-4" aria-hidden="true" />발생 시각
                </dt>
                <dd>
                  {post.happenedAt
                    ? dateTime.format(new Date(post.happenedAt))
                    : "발생 시각 모름"}
                </dd>
              </div>
              <div>
                <dt>
                  <UserRound className="size-4" aria-hidden="true" />작성자
                </dt>
                <dd>{post.author.nickname}</dd>
              </div>
            </dl>

            {post.latitude !== null && post.longitude !== null ? (
              <a
                href={`https://map.kakao.com/link/map/${encodeURIComponent(post.locationName)},${post.latitude},${post.longitude}`}
                target="_blank"
                rel="noreferrer"
                className="post-map-link"
              >
                <MapPin aria-hidden="true" />
                카카오 지도에서 위치 보기
                <ExternalLink aria-hidden="true" />
              </a>
            ) : null}

            <p className="post-created-at">
              <Clock3 className="size-3.5" aria-hidden="true" />
              {dateTime.format(new Date(post.createdAt))} 등록
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}
